'use strict';
// What-if model of the AI loop: capability -> revenue -> compute -> capability,
// with contradictions that charge up as the loop runs and then break.
//
// This is a thought experiment, not a forecast. It reads two observed numbers
// (the chain's median revenue growth, and how much of its capex came from
// outside money) and everything else is an assumption listed in ASSUME.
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

const DAY = 1 / 365;
const LN2 = Math.LN2;

const ASSUME = {
  alpha: 0.5,        // capability gained per unit of extra compute (elasticity)
  beta: 0.8,         // revenue gained per unit of extra capability (elasticity)
  lag: 1.2,          // years before revenue catches up with capability
  delta: 0.3,        // share of compute that wears out per year
  repay: 0.15,       // share of outside money repaid per year
  beliefHeal: 1.0,   // years for belief to recover after a break
  breakYears: 4,     // at today's pace each contradiction would break in this many years
  spread: 0.5,       // how unsure that is (log-sd, drawn afresh per run)
  cascade: 0.15,     // most tension one break can push onto each of the others
  papered: 0.4,      // tension left when a break is papered over
  scar: 0.2,         // how much harder the same contradiction hits next time, if papered over
  lift: 0.5,         // charging speed after a contradiction is resolved
  teach: 0.05,       // gain in capability speed from one resolved contradiction
  groundGrowth: 0.15, // yearly growth of power, permits and grid
  hit: 1,            // damage done by a break, on all but the ground (scales the losses in run)
  capYears: 1,       // years building is capped when the ground breaks
  capGrowth: 0.1,    // yearly compute growth allowed under that cap
  years: 15,
};

// Fallbacks used only when the chain has no usable figures on file.
const DEFAULT_ANCHOR = { growthPct: 50, outsideShare: 0.4 };

// What each contradiction damages when it breaks. `charge` is what feeds it.
const KINDS = {
  promise:  { charge: 'capability running ahead of anyone paying for it', hit: 'orders are cancelled, belief falls' },
  burn:     { charge: 'outside money piling up against revenue',          hit: 'lenders stop, debt is written down' },
  scarcity: { charge: 'compute being built faster',                       hit: 'each dollar buys less compute' },
  ground:   { charge: 'compute outgrowing power, permits and grid',       hit: 'building is capped for a year' },
  faith:    { charge: 'growth surprising those who extrapolated it',      hit: 'belief falls' },
};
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
function calibrate(p, anchor) {
  const g = Math.log(1 + anchor.growthPct / 100);
  const lambda = anchor.outsideShare / (1 - anchor.outsideShare);
  const rho = (g + p.delta) / (1 + lambda);
  // Steady path: r' = g requires capability to already sit g*lag ahead of revenue.
  const kappa = g / p.beta;
  const debt0 = rho * lambda / (p.repay + g);
  return { g: g, lambda: lambda, rho: rho, kappa: kappa, gap0: g * p.lag, debt0: debt0 };
}

// One history. opts: { phi, resolve, seed, contradictions, open, anchor, assume,
// without, trace, finer }
// without names one contradiction to leave out entirely: it neither charges nor breaks.
// finer divides the time step, so a test can check that the step is small enough.
function run(opts) {
  const p = Object.assign({}, ASSUME, opts.assume);
  const k = calibrate(p, opts.anchor || DEFAULT_ANCHOR);
  const phi = opts.phi;
  const q = opts.resolve;
  const live = opts.contradictions !== false;
  const open = opts.open || IDS;
  const u = rng(opts.seed || 1);
  const finer = opts.finer || 1;
  const groundPace = Math.max(k.g - p.groundGrowth, 0.05);

  let a = 0, c = 0, r = 0, t = 0;
  let B = 1, debt = k.debt0, expected = k.g, kappa = k.kappa, price = 1;
  let capUntil = -1, groundLift = 0;

  // An open contradiction starts somewhere between empty and about to break:
  // nobody knows how loaded it is. One that is slack on file starts empty.
  const x = {}, w = {}, hard = {};
  IDS.forEach((id) => {
    hard[id] = 1;
    const load = u(), strength = Math.exp(p.spread * gauss(u));
    x[id] = open.indexOf(id) === -1 ? 0 : load;
    w[id] = strength / p.breakYears;
  });

  const breaks = [];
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

    // Equal footing: at today's pace every one of the five charges from empty to
    // breaking in breakYears. Ground is the one that starts from nothing (compute
    // has not outgrown the grid yet) and so accelerates into it.
    x.promise  += h * w.promise * gap / k.gap0;
    x.burn     += h * w.burn * debt / k.debt0;
    x.scarcity += h * w.scarcity * Math.max(0, dc / h + p.delta) / (k.g + p.delta);
    x.ground   += h * w.ground * Math.max(0, c - p.groundGrowth * t - groundLift) / (groundPace * p.breakYears / 2);
    x.faith    += h * w.faith * (1 + 2 * Math.abs(surprise) / k.g);

    for (let i = 0; i < IDS.length; i++) {
      const id = IDS[i];
      if (x[id] < 1 || id === opts.without) continue;
      const solved = u() < q;
      const over = Math.min(x[id] - 1, 0.5);  // tension built up past the breaking point carries over
      const f = Math.min(hard[id], 3) * (id === 'ground' ? p.capYears : p.hit);
      if (id === 'promise')  { c -= 0.2 * f;  B *= Math.pow(0.4, f); }
      if (id === 'burn')     { c -= 0.1 * f;  B *= Math.pow(0.15, f); debt *= 0.5; }
      if (id === 'scarcity') { price *= Math.pow(0.65, f); }
      if (id === 'ground')   { capUntil = t + f; }
      if (id === 'faith')    { B *= Math.pow(0.4, f); }
      if (solved) {
        x[id] = over;
        hard[id] = 1;
        w[id] *= p.lift;
        kappa *= 1 + p.teach;
        if (id === 'ground') groundLift = c - p.groundGrowth * t;
      } else {
        x[id] = p.papered + over;
        hard[id] += p.scar;
      }
      IDS.forEach((o) => { if (o !== id) x[o] += p.cascade * u(); });
      breaks.push({ t: t, id: id, solved: solved });
    }
  }

  let outcome;
  if (blind.daily !== null) outcome = 'horizon';
  else if (c < 0) outcome = 'broken';                 // less compute standing than today
  else outcome = ga > k.kappa ? 'faster' : 'slower';
  if (path) path.push([t, LN2 / ga]);
  return { outcome: outcome, t: t, blind: blind, breaks: breaks, path: path, doubling: LN2 / ga, a: a, c: c, r: r };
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
  const shares = {}, firstBreak = {}, when = [], counts = [];
  OUTCOMES.forEach((o) => { shares[o] = 0; });
  IDS.forEach((id) => { firstBreak[id] = 0; });
  const runs = [];
  const bare = run(Object.assign({}, opts, { contradictions: false, seed: 1, trace: true }));
  let beat = 0;
  for (let i = 0; i < n; i++) {
    const h = run(Object.assign({}, opts, { seed: (opts.seed || 1) * 7919 + i, trace: i < (opts.traced || 0) }));
    shares[h.outcome]++;
    if (h.breaks.length) firstBreak[h.breaks[0].id]++;
    if (h.outcome === 'horizon') when.push(h.t);
    counts.push(h.breaks.length);
    // "Beat" = the run with contradictions got further than the frictionless loop.
    if (bare.outcome === 'horizon' ? (h.outcome === 'horizon' && h.t < bare.t) : h.a > bare.a || h.outcome === 'horizon') beat++;
    runs.push(h);
  }
  const pct = (o) => { Object.keys(o).forEach((key) => { o[key] = o[key] / n; }); return o; };
  return {
    n: n, shares: pct(shares), firstBreak: pct(firstBreak),
    medianHorizon: median(when), medianBreaks: median(counts), beat: beat / n, bare: bare, runs: runs,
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
const GRID = { phi: [0.2, 1.2, 21], resolve: [0, 1, 11] };
const axis = (g) => Array.from({ length: g[2] }, (_, i) => g[0] + (g[1] - g[0]) * i / (g[2] - 1));
function phaseMap(opts, n) {
  return axis(GRID.resolve).map((q) => axis(GRID.phi).map((phi) => {
    let hit = 0;
    for (let i = 0; i < n; i++) {
      if (run(Object.assign({}, opts, { phi: phi, resolve: q, seed: 104729 + i })).outcome === 'horizon') hit++;
    }
    return Math.round(100 * hit / n);
  }));
}

module.exports = { ASSUME, DEFAULT_ANCHOR, KINDS, IDS, OUTCOMES, GRID, axis, calibrate, run, ensemble, knockout, edge, sensitivity, phaseMap };
