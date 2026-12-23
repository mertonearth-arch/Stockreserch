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
  [[0.95, 0.25], [1, 0], [1.1, 0]].forEach((d) => {
    const o = { phi: d[0], resolve: d[1], anchor: anchor };
    const coarse = M.ensemble(o, 300).shares, fine = M.ensemble(Object.assign({ finer: 8 }, o), 300).shares;
    M.OUTCOMES.forEach((k) => near(coarse[k], fine[k], 0.1, 'phi ' + d[0] + ' ' + k));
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
  assert.ok(at(0.95, 0) <= at(0.95, 0.25) && at(0.95, 0.25) <= at(0.95, 0.6));
});

check('a contradiction left out never breaks', () => {
  M.IDS.forEach((id) => {
    const h = M.run({ phi: 1, resolve: 0.2, anchor: anchor, without: id });
    assert.ok(h.breaks.length > 0 && h.breaks.every((b) => b.id !== id), id);
  });
});

console.log('\n' + pass + ' checks passed');
