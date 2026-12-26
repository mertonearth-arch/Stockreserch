'use strict';
// What-if model of the AI loop: capability -> revenue -> compute -> capability,
// with contradictions that charge up as the loop runs and then break.
//
// This is a thought experiment, not a forecast. It reads two observed numbers
// (the chain's median revenue growth, and how much of its capex came from
// outside money) and one tension per contradiction, which is how fresh the facts
// behind its weaker side are. Everything else is an assumption listed in ASSUME.
// Nothing here is written back to data/ and nothing here touches a tier.
//
// No require() calls: the dashboard inlines this file verbatim, so the browser
// runs exactly the code the tests run.
//
// State is kept in logs (a = ln capability, c = ln compute, r = ln revenue),
// all zero today; time is in years.
//
//   a' = kappa * exp(alpha*c + (phi-1)*a)     capability builds on itself (phi)
//   r' = (beta*a - r) / lag                   the world pays, but late
//   c' = rho * exp(r-c) * (1+lambda*B) - delta  spending: earned + borrowed on belief B
//
// phi is the dial that matters. With no lag the loop closes on itself once
// phi + alpha*beta > 1. With ANY lag a finite-time singularity needs phi >= 1:
// whatever has to travel through the world can accelerate, but not to infinity
// in finite time. Between the two, growth is double-exponential — no infinity,
// yet it still outruns any fixed observation schedule. That crossing, not the
// infinity, is what this model calls the horizon.
//
// The contradictions are a population. One that is papered over stays and hits
// harder next time. One that is resolved is gone, but may leave heirs of another
// kind: that is the second reproduction number here, next to phi. Below one heir
// each they die out; above one, every solution leaves more to solve.
//
// Only what is in view can be resolved. The eyes are how many contradictions can
// be watched at once; one that nobody looks at fades from view, and a new one takes
// as long to come into it. The rest is papered over, unseen.

const DAY = 1 / 365;
const LN2 = Math.LN2;

const ASSUME = {
  alpha: 0.5,        // capability gained per unit of extra compute (elasticity)
  beta: 0.8,         // revenue gained per unit of extra capability (elasticity)
  lag: 1.2,          // years before revenue catches up with capability
  delta: 0.3,        // share of compute that wears out per year
  repay: 0.15,       // share of outside money repaid per year
  beliefHeal: 1.0,   // years for belief to recover after a break
  breakYears: 4,     // years for a contradiction at half tension to break, at today's pace
  spread: 0.5,       // how unsure that is (log-sd, drawn afresh per run)
  cascade: 0.6,      // most tension one break passes on, shared by all the others
  papered: 0.4,      // tension left when a break is papered over
  scar: 0.2,         // how much harder the same contradiction hits next time, if papered over
  groundGrowth: 0.15, // yearly growth of power, permits and grid
  hit: 1,            // size of the losses in a break (scales the ones in run)
  capYears: 1,       // years the world waits after the one break that caps building
  capGrowth: 0.1,    // yearly compute growth allowed under that cap
  view: 0.33,        // years to come into view or fade from it (the desk's own 120 days)
  years: 15,
};

// Fallbacks used only when the chain has no usable figures on file.
const DEFAULT_ANCHOR = { growthPct: 50, outsideShare: 0.4 };

// What feeds each contradiction, and what its break does. Four breaks are losses
// and one is a wait. Which one gets to be the wait is a casting choice, not a
// finding (opts.holder), and it decides which contradiction holds the loop back.
const KINDS = {
  promise:  { charge: 'capability running ahead of anyone paying for it', hit: 'orders are cancelled, belief falls' },
  burn:     { charge: 'outside money piling up against revenue',          hit: 'lenders stop, debt is written down' },
  scarcity: { charge: 'compute being built faster',                       hit: 'each dollar buys less compute' },
  ground:   { charge: 'compute outgrowing power, permits and grid',       hit: 'building is capped for a year' },
  faith:    { charge: 'growth surprising those who extrapolated it',      hit: 'belief falls' },
};
const HOLDER = 'ground';
// Where the eyes go when there are too few: the same to all, or fully to some first.
const GAZES = {
  even: null,
  loudest: (m, n) => n.x - m.x,
  newest: (m, n) => n.born - m.born,
  oldest: (m, n) => m.born - n.born,
};
const CROWD = 500;   // a guard on run time, reached only when nearly every break leaves two heirs

// The holder's break is the wait; the ground then takes the loss it gave up.
const blow = (kind, holder) => (kind === holder ? HOLDER : kind === HOLDER ? holder : kind);
const IDS = Object.keys(KINDS);
const OUTCOMES = ['horizon', 'faster', 'slower', 'broken'];

function rng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function gauss(u) { return Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()); }

// Constants that put the loop on a steady path today, growing at the observed rate.
// Something has to be earned for the loop to turn at all, so outside money is
// taken as 95% at most.
function calibrate(p, anchor) {
  const g = Math.log(1 + anchor.growthPct / 100);
  const outside = Math.min(0.95, Math.max(0, anchor.outsideShare));
  const lambda = outside / (1 - outside);
  const rho = (g + p.delta) / (1 + lambda);
  // Steady path: r' = g requires capability to already sit g*lag ahead of revenue.
  const kappa = g / p.beta;
  const debt0 = rho * lambda / (p.repay + g);
  return { g: g, lambda: lambda, rho: rho, kappa: kappa, gap0: g * p.lag, debt0: debt0 };
}

// One history. opts:
//   phi, resolve   the dials; heirs: contradictions opened by each resolved one (1)
//   tension        { id: 0..1 } from the files; a missing or zero one starts asleep
//   holder         which break makes the world wait ('ground')
//   eyes           contradictions that can be watched at once; null sees everything
//   gaze           where they look first when there are too few ('even', see GAZES)
//   quicken        share of the loop's speed-up that the eyes get too, 0 to 1 (0)
//   without        one contradiction left out entirely, as an heir too
//   contradictions false for the bare loop
//   anchor, assume, seed, trace; finer divides the time step, for the tests
function run(opts) {
  const p = Object.assign({}, ASSUME, opts.assume);
  const k = calibrate(p, opts.anchor || DEFAULT_ANCHOR);
  const phi = opts.phi;
  const q = opts.resolve;
  const live = opts.contradictions !== false;
  const heirs = opts.heirs === undefined ? 1 : opts.heirs;
  const holder = opts.holder || HOLDER;
  // With no outside money at all there is no contradiction about it either.
  const kinds = IDS.filter((id) => id !== opts.without && !(id === 'burn' && k.debt0 === 0));
  const u = rng(opts.seed || 1);
  const finer = opts.finer || 1;
  const groundPace = Math.max(k.g - p.groundGrowth, 0.05);
  const eyes = opts.eyes === undefined ? null : opts.eyes;
  const first = GAZES[opts.gaze || 'even'];
  const quicken = opts.quicken || 0;

  let a = 0, c = 0, r = 0, t = 0;
  let B = 1, debt = k.debt0, expected = k.g, price = 1;
  let capUntil = -1, groundLift = 0;

  // x is how loaded it is and breaks at 1; w is how fast it loads. Nobody knows
  // how loaded a contradiction is today, only that a fresh one can be further along.
  // seen is how much of it is in view, 0 to 1.
  let births = 0;
  const open = (id, tension, x) => ({ id: id, tension: tension, x: x, hard: 1, born: births++, seen: eyes === null ? 1 : 0,
    w: 2 * tension * Math.exp(p.spread * gauss(u)) / p.breakYears });
  let crowd = [];
  IDS.forEach((id) => {
    const tension = opts.tension ? opts.tension[id] || 0 : 0.5;
    const one = open(id, tension, tension * u());
    if (live && tension > 0 && kinds.indexOf(id) !== -1) crowd.push(one);
  });
  const today = crowd.length;
  if (eyes !== null) crowd.forEach((o) => { o.seen = Math.min(1, eyes / today); });

  const kappa = k.kappa, drive = {}, breaks = [];
  const blind = { monthly: null, weekly: null, daily: null };
  const path = opts.trace ? [] : null;
  let nextTrace = 0, lastTrace = 1, ga = kappa, steps = 0;

  while (t < p.years && steps++ < 60000 * finer) {
    ga = kappa * Math.exp(p.alpha * c + (phi - 1) * a);
    const doubling = LN2 / ga;
    if (blind.monthly === null && doubling < 28 * DAY) blind.monthly = t;
    if (blind.weekly === null && doubling < 7 * DAY) blind.weekly = t;
    if (path && (t >= nextTrace || Math.abs(Math.log(doubling / lastTrace)) > 0.07)) {
      path.push([t, doubling]); nextTrace = t + 1 / 24; lastTrace = doubling;
    }
    if (doubling < DAY) { blind.daily = t; break; }

    const capped = t < capUntil;
    const buys = k.rho * price * (1 + k.lambda * B);

    const gap = p.beta * a - r + k.gap0;             // promised minus paid
    const gr0 = gap / p.lag;
    let gc0 = buys * Math.exp(r - c) - p.delta;
    if (capped) gc0 = Math.min(gc0, p.capGrowth);

    // The step follows whichever moves fastest. When a building cap lifts, pent-up
    // revenue buys compute within days, long before capability has moved at all.
    const h = Math.min(1 / 26, 0.1 / ga, 0.2 / Math.abs(gc0)) / finer;

    // One Heun step: look ahead with the slopes from here, then average the two.
    const grown = 1 + h * gc0;                       // compute after the step, as a multiple
    const a1 = a + h * ga, r1 = r + h * gr0, c1 = c + Math.log(grown);
    const ga1 = kappa * Math.exp(p.alpha * c1 + (phi - 1) * a1);
    const gr = (gr0 + (p.beta * a1 - r1 + k.gap0) / p.lag) / 2;
    let gc1 = buys * Math.exp(r1 - c1) - p.delta;
    if (capped) gc1 = Math.min(gc1, p.capGrowth);

    a += h * (ga + ga1) / 2;
    r += h * gr;
    const dc = Math.log(1 + h * (gc0 + grown * gc1) / 2);
    c += dc;
    debt = (debt + h * k.rho * k.lambda * B) / (1 + h * (p.repay + gr));
    B += h * (1 - B) / p.beliefHeal;
    price += h * (1 - price) / 2;
    const surprise = gr - expected;
    expected += h * surprise;
    t += h;

    if (!live) continue;

    // Equal footing: at today's pace and half tension every kind charges from empty
    // to breaking in breakYears. Ground is the one that starts from nothing (compute
    // has not outgrown the grid yet) and so accelerates into it.
    drive.promise = gap / k.gap0;
    drive.burn = debt / (k.debt0 || 1);
    drive.scarcity = Math.max(0, dc / h + p.delta) / (k.g + p.delta);
    drive.ground = Math.max(0, c - p.groundGrowth * t - groundLift) / (groundPace * p.breakYears / 2);
    drive.faith = 1 + 2 * Math.abs(surprise) / k.g;
    if (eyes !== null) {
      const pace = quicken ? Math.max(1, Math.pow(ga / kappa, quicken)) : 1;
      const reach = eyes * pace, turn = 1 - Math.exp(-h * pace / p.view);
      const even = Math.min(1, reach / crowd.length);
      (first ? crowd.slice().sort(first) : crowd).forEach((o, i) => {
        const look = first ? Math.min(1, Math.max(0, reach - i)) : even;
        o.seen += (look - o.seen) * turn;
      });
    }
    let due = false;
    for (let i = 0; i < crowd.length; i++) {
      const o = crowd[i];
      o.x += h * o.w * drive[o.id];
      if (o.x >= 1) due = true;
    }
    if (!due) continue;

    const born = [];
    let pushed = 0;                          // tension passed on in this step, to everyone but its source
    crowd = crowd.filter((o) => {
      if (o.x < 1) return true;
      const solved = u() < q * o.seen;
      const over = Math.min(o.x - 1, 0.5);  // tension built up past the breaking point carries over
      const what = blow(o.id, holder);
      const f = Math.min(o.hard, 3) * (what === 'ground' ? p.capYears : p.hit);
      if (what === 'promise')  { c -= 0.2 * f;  B *= Math.pow(0.4, f); }
      if (what === 'burn')     { c -= 0.1 * f;  B *= Math.pow(0.15, f); debt *= 0.5; }
      if (what === 'scarcity') { price *= Math.pow(0.65, f); }
      if (what === 'ground')   { capUntil = Math.max(capUntil, t + f); }
      if (what === 'faith')    { B *= Math.pow(0.4, f); }
      const pass = p.cascade * u() / Math.max(1, crowd.length - 1);
      pushed += pass;
      const brk = { t: t, id: o.id, solved: solved, seen: o.seen, heirs: [] };
      breaks.push(brk);
      if (!solved) {
        o.x = p.papered + over - pass;
        o.hard += p.scar;
        return true;
      }
      if (o.id === 'ground') groundLift = c - p.groundGrowth * t;
      // Heirs are of another kind, drawn blind: the model has no view on which.
      const others = kinds.filter((id) => id !== o.id);
      for (let n = Math.floor(heirs) + (u() < heirs % 1 ? 1 : 0); n > 0 && others.length; n--) {
        born.push({ from: brk, heir: open(others[Math.floor(u() * others.length)], o.tension, 0) });
      }
      return false;
    });
    crowd.forEach((o) => { o.x += pushed; });
    for (let i = 0; i < born.length && crowd.length < CROWD; i++) {
      crowd.push(born[i].heir);
      born[i].from.heirs.push(born[i].heir.id);
    }
  }

  let outcome;
  if (blind.daily !== null) outcome = 'horizon';
  else if (c < 0) outcome = 'broken';                 // less compute standing than today
  else outcome = ga > k.kappa ? 'faster' : 'slower';
  if (path) path.push([t, LN2 / ga]);
  return { outcome: outcome, t: t, blind: blind, breaks: breaks, standing: crowd.length, inView: crowd.reduce((n, o) => n + o.seen, 0), path: path, doubling: LN2 / ga, a: a, c: c, r: r };
}

// What each contradiction holds back: the outcome shares with that one left out.
function knockout(opts, n) {
  const out = {};
  IDS.forEach((id) => { out[id] = ensemble(Object.assign({}, opts, { without: id, traced: 0 }), n).shares; });
  return out;
}

const median = (xs) => {
  if (!xs.length) return null;
  const s = xs.slice().sort((m, n) => m - n), i = s.length >> 1;
  return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2;
};

// Many histories at one setting of the dials. The first opts.traced keep their path.
function ensemble(opts, n) {
  const shares = {}, firstBreak = {}, when = [], counts = [], standing = [], inView = [], seen = [];
  OUTCOMES.forEach((o) => { shares[o] = 0; });
  IDS.forEach((id) => { firstBreak[id] = 0; });
  const runs = [];
  const bare = run(Object.assign({}, opts, { contradictions: false, seed: 1, trace: true }));
  for (let i = 0; i < n; i++) {
    const h = run(Object.assign({}, opts, { seed: (opts.seed || 1) * 7919 + i, trace: i < (opts.traced || 0) }));
    shares[h.outcome]++;
    if (h.breaks.length) firstBreak[h.breaks[0].id]++;
    if (h.outcome === 'horizon') when.push(h.t);
    counts.push(h.breaks.length);
    standing.push(h.standing);
    inView.push(h.inView);
    if (h.breaks.length) seen.push(h.breaks.reduce((n, b) => n + b.seen, 0) / h.breaks.length);
    runs.push(h);
  }
  const pct = (o) => { Object.keys(o).forEach((key) => { o[key] = o[key] / n; }); return o; };
  return {
    n: n, shares: pct(shares), firstBreak: pct(firstBreak),
    medianHorizon: median(when), medianBreaks: median(counts), medianStanding: median(standing),
    medianInView: median(inView), medianSeen: median(seen), bare: bare, runs: runs,
  };
}

// The phi at which half of all histories cross. Bisection on common seeds, so
// two calls differ only by what was changed between them.
function edge(opts, n) {
  let lo = 0.2, hi = 1.6;
  for (let k = 0; k < 8; k++) {
    const mid = (lo + hi) / 2;
    let hit = 0;
    // Stop as soon as the majority is settled either way.
    for (let i = 0; i < n && hit * 2 < n && (hit + n - i) * 2 >= n; i++) {
      if (run(Object.assign({}, opts, { phi: mid, seed: 5 + i })).outcome === 'horizon') hit++;
    }
    if (hit * 2 >= n) hi = mid; else lo = mid;
  }
  return (lo + hi) / 2;
}

// How far the edge moves when each assumption is halved, or raised by half.
function sensitivity(opts, n) {
  return Object.keys(ASSUME).map((key) => {
    const at = (f) => edge(Object.assign({}, opts, { assume: { [key]: ASSUME[key] * f } }), n);
    return { key: key, value: ASSUME[key], low: at(0.5), high: at(1.5) };
  });
}

// Share of runs that cross the horizon, over the whole dial plane.
const GRID = { phi: [0.4, 1.4, 21], resolve: [0, 1, 11] };
const axis = (g) => Array.from({ length: g[2] }, (_, i) => g[0] + (g[1] - g[0]) * i / (g[2] - 1));
function phaseCell(opts, phi, q, n) {
  let hit = 0;
  for (let i = 0; i < n; i++) {
    if (run(Object.assign({}, opts, { phi: phi, resolve: q, seed: 104729 + i })).outcome === 'horizon') hit++;
  }
  return Math.round(100 * hit / n);
}
const phaseMap = (opts, n) => axis(GRID.resolve).map((q) => axis(GRID.phi).map((phi) => phaseCell(opts, phi, q, n)));

module.exports = { ASSUME, DEFAULT_ANCHOR, KINDS, HOLDER, GAZES, blow, IDS, OUTCOMES, GRID, axis, calibrate, run, ensemble, knockout, edge, sensitivity, phaseCell, phaseMap };
