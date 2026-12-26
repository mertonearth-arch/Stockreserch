'use strict';
// Run: node lib/singularity.test.js
const assert = require('assert');
const M = require('./singularity');

let pass = 0;
const check = (name, fn) => { fn(); pass++; console.log('  ok  ' + name); };
const anchor = { growthPct: 60, outsideShare: 0.42 };
const near = (got, want, tol, what) => assert.ok(Math.abs(got - want) <= tol, what + ': got ' + got + ', want ' + want + ' within ' + tol);

check('today is a steady path growing at the observed rate', () => {
  // On the zero-lag threshold phi = 1 - alpha*beta, growth neither speeds up nor slows.
  const phi = 1 - M.ASSUME.alpha * M.ASSUME.beta;
  const h = M.run({ phi: phi, resolve: 0, contradictions: false, anchor: anchor, assume: { years: 5 } });
  const g = Math.log(1.6);
  near(h.c / h.t, g, 0.01, 'compute growth');
  near(h.r / h.t, g, 0.01, 'revenue growth');
  near(h.a / h.t, g / M.ASSUME.beta, 0.01, 'capability growth');
});

check('blow-up time matches the closed form when capability feeds only on itself', () => {
  // alpha = 0 gives a' = kappa*exp((phi-1)*a), which diverges at 1/(kappa*(phi-1)).
  [1.1, 1.3].forEach((phi) => {
    const o = { phi: phi, resolve: 0, contradictions: false, anchor: anchor, assume: { alpha: 0, years: 40 } };
    const kappa = M.calibrate(M.ASSUME, anchor).kappa;
    // The run stops where doubling takes a day, which is this much before the pole.
    const left = Math.LN2 ** -1 / 365 / (phi - 1);
    near(M.run(o).t, 1 / (kappa * (phi - 1)) - left, 0.05, 'phi ' + phi);
  });
});

check('with a lag, only phi >= 1 collapses in finite time', () => {
  // The year at which capability first doubles within this many days.
  const cross = (phi, days) => {
    const o = { phi: phi, resolve: 0, contradictions: false, anchor: anchor, trace: true, assume: { years: 60 } };
    const path = M.run(o).path;
    return path.find((p) => p[1] < days / 365)[0];
  };
  // Two fourfold speed-ups in a row: 28 to 7 days, then 4.2 to 1.05.
  const week = (phi) => cross(phi, 7) - cross(phi, 28);
  const day = (phi) => cross(phi, 1.05) - cross(phi, 4.2);
  // On the way to a finite-time collapse each takes a small fraction of the one
  // before. Below the threshold the time shrinks only slowly, so it never runs out.
  assert.ok(day(1.1) / week(1.1) < 0.45, 'above: ' + day(1.1) / week(1.1));
  assert.ok(day(0.8) / week(0.8) > 0.6, 'below: ' + day(0.8) / week(0.8));
});

check('results do not depend on the time step', () => {
  // The last one ends with a hundred or so contradictions pushing on each other.
  [[0.98, 0.25, 1], [1, 0, 1], [1.3, 0, 1], [1.05, 0.5, 2]].forEach((d) => {
    const o = { phi: d[0], resolve: d[1], heirs: d[2], anchor: anchor };
    const coarse = M.ensemble(o, 300).shares, fine = M.ensemble(Object.assign({ finer: 6 }, o), 300).shares;
    M.OUTCOMES.forEach((k) => near(coarse[k], fine[k], 0.1, 'phi ' + d[0] + ', heirs ' + d[2] + ' ' + k));
  });
});

check('the same seed gives the same history, another seed another', () => {
  const o = { phi: 0.95, resolve: 0.25, anchor: anchor };
  const a = M.run(Object.assign({ seed: 7 }, o)), b = M.run(Object.assign({ seed: 7 }, o)), c = M.run(Object.assign({ seed: 8 }, o));
  assert.deepStrictEqual(a, b);
  assert.notDeepStrictEqual(a.breaks, c.breaks);
});

check('outcome shares add up, and the first break is always one of the five', () => {
  const e = M.ensemble({ phi: 0.95, resolve: 0.25, anchor: anchor }, 200);
  near(M.OUTCOMES.reduce((n, k) => n + e.shares[k], 0), 1, 1e-9, 'shares');
  near(M.IDS.reduce((n, k) => n + e.firstBreak[k], 0), 1, 1e-9, 'first breaks');
});

check('more self-building and more resolving never push the horizon away', () => {
  const at = (phi, resolve) => M.ensemble({ phi: phi, resolve: resolve, anchor: anchor }, 200).shares.horizon;
  assert.ok(at(0.8, 0.25) <= at(0.95, 0.25) && at(0.95, 0.25) <= at(1.1, 0.25));
  assert.ok(at(0.98, 0) <= at(0.98, 0.25) && at(0.98, 0.25) <= at(0.98, 0.6));
});

check('a contradiction left out never breaks', () => {
  M.IDS.forEach((id) => {
    const h = M.run({ phi: 1, resolve: 0.2, anchor: anchor, without: id });
    assert.ok(h.breaks.length > 0 && h.breaks.every((b) => b.id !== id && b.heirs.indexOf(id) === -1), id);
  });
});

const all = (v) => M.IDS.reduce((o, id) => { o[id] = v; return o; }, {});

check('fresher facts hold the loop back, and an empty file holds back nothing', () => {
  const at = (v) => M.ensemble({ phi: 0.98, resolve: 0.25, anchor: anchor, tension: all(v) }, 300);
  const share = [0, 0.25, 0.5, 1].map((v) => at(v).shares.horizon);
  assert.ok(share[0] > share[1] && share[1] > share[2] && share[2] > share[3], share.join(' '));
  const quiet = M.run({ phi: 0.98, resolve: 0.25, anchor: anchor, tension: {} });
  const bare = M.run({ phi: 0.98, resolve: 0.25, anchor: anchor, contradictions: false });
  assert.strictEqual(quiet.breaks.length, 0);
  assert.strictEqual(quiet.t, bare.t);
});

check('a sleeping contradiction can only enter as an heir', () => {
  const tension = Object.assign(all(0.8), { ground: 0 });
  let born = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const h = M.run({ phi: 0.9, resolve: 0.5, anchor: anchor, tension: tension, seed: seed });
    const first = h.breaks.findIndex((b) => b.id === 'ground');
    if (first === -1) continue;
    born++;
    assert.ok(h.breaks.slice(0, first).some((b) => b.heirs.indexOf('ground') !== -1), 'seed ' + seed);
  }
  assert.ok(born > 0, 'ground never entered');
});

check('heirs decide whether the crowd dies out, holds steady or swarms', () => {
  const o = { phi: 0.9, resolve: 0.5, anchor: anchor };
  for (let seed = 1; seed <= 40; seed++) {
    [0, 0.5, 1, 2].forEach((heirs) => {
      const h = M.run(Object.assign({ seed: seed, heirs: heirs }, o));
      const solved = h.breaks.filter((b) => b.solved);
      const born = h.breaks.reduce((n, b) => n + b.heirs.length, 0);
      assert.strictEqual(h.standing, M.IDS.length - solved.length + born);
      if (heirs % 1 === 0) assert.strictEqual(born, heirs * solved.length);
      assert.ok(h.breaks.every((b) => b.heirs.indexOf(b.id) === -1), 'an heir is of another kind');
    });
  }
  const left = [0.5, 1, 2].map((heirs) => M.ensemble(Object.assign({ heirs: heirs }, o), 100).medianStanding);
  assert.ok(left[0] < 5 && left[1] === 5 && left[2] > 20, left.join(' '));
});

check('the break that makes the world wait is the one that holds, whichever it is', () => {
  M.IDS.forEach((holder) => {
    const o = { phi: 0.98, resolve: 0.25, anchor: anchor, holder: holder };
    const k = M.knockout(o, 200);
    M.IDS.forEach((id) => assert.ok(id === holder || k[holder].horizon > k[id].horizon, holder + ' against ' + id));
  });
  assert.strictEqual(M.blow('faith', 'faith'), 'ground');
  assert.strictEqual(M.blow('ground', 'faith'), 'faith');
  assert.strictEqual(M.blow('burn', 'faith'), 'burn');
});

check('only what is in view can be resolved', () => {
  const o = { phi: 0.98, resolve: 1, heirs: 1.5, anchor: anchor };
  for (let seed = 1; seed <= 20; seed++) {
    assert.ok(M.run(Object.assign({ seed: seed, eyes: 0 }, o)).breaks.every((b) => !b.solved), 'no eyes');
    assert.ok(M.run(Object.assign({ seed: seed, eyes: null }, o)).breaks.every((b) => b.solved && b.seen === 1), 'eyes on everything');
    Object.keys(M.GAZES).forEach((gaze) => [0, 1].forEach((quicken) => {
      const h = M.run(Object.assign({ seed: seed, eyes: 3, gaze: gaze, quicken: quicken }, o));
      assert.ok(h.breaks.every((b) => b.seen >= 0 && b.seen <= 1), gaze);
    }));
  }
  const share = [0, 1, 3, 5].map((eyes) => M.ensemble(Object.assign({}, o, { heirs: 1, resolve: 0.5, eyes: eyes }), 300).shares.horizon);
  assert.ok(share[0] < share[1] && share[1] < share[2] && share[2] < share[3], share.join(' '));
});

check('with too few eyes it matters where they look, and whether they quicken', () => {
  const at = (more) => M.ensemble(Object.assign({ phi: 1.05, resolve: 1, heirs: 1.5, eyes: 10, anchor: anchor, tension: all(0.75) }, more), 200).shares.horizon;
  // Against a growing crowd: catch the newborn, never queue them.
  assert.ok(at({ gaze: 'newest' }) > at({ gaze: 'even' }) + 0.1 && at({ gaze: 'even' }) > at({ gaze: 'oldest' }) + 0.1);
  // Against a steady one with a single eye: the one about to break.
  const one = { phi: 0.98, heirs: 1, eyes: 1 };
  assert.ok(at(Object.assign({ gaze: 'loudest' }, one)) > at(Object.assign({ gaze: 'newest' }, one)) + 0.2);
  assert.ok(at({ eyes: 5, quicken: 1 }) > at({ eyes: 5, quicken: 0 }) + 0.2);
});

check('any share of outside money gives a finite history', () => {
  const at = (share) => M.ensemble({ phi: 0.98, resolve: 0.25, anchor: { growthPct: 60, outsideShare: share } }, 60);
  [0, 0.95, 1, 1.4].forEach((share) => {
    const e = at(share);
    assert.ok(e.runs.every((h) => [h.a, h.c, h.r, h.t].every(Number.isFinite)), 'share ' + share);
    assert.ok(e.medianBreaks < 200, share + ' breaks ' + e.medianBreaks);
  });
  // No outside money, no contradiction about it, not even as an heir.
  assert.strictEqual(at(0).runs.reduce((n, h) => n + h.breaks.filter((b) => b.id === 'burn').length, 0), 0);
  assert.deepStrictEqual(at(1).shares, at(0.95).shares);
});

console.log('\n' + pass + ' checks passed');
