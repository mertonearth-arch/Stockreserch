'use strict';
// Assertions for the metacognition scoring engine. Run: node lib/metacog.test.js
const assert = require('assert');
const M = require('./metacog');

let pass = 0;
const check = (name, fn) => { fn(); pass++; console.log('  ok  ' + name); };
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= (tol || 1e-9), (msg || '') + ' expected ' + b + ', got ' + a);
const repeat = (n, x) => Array.from({ length: n }, () => Object.assign({}, x));

check('Brier and log score basics, with a finite floor for certainty', () => {
  near(M.brier(0.7, 1), 0.09);
  near(M.brier(0.7, 0), 0.49);
  near(M.logBits(0.5, 1), 1);
  near(M.logBits(1, 0), -Math.log2(M.EPS));
  assert.ok(Number.isFinite(M.logBits(0, 1)));
});

check('inverse normal matches known quantiles', () => {
  near(M.invNorm(0.975), 1.959964, 1e-6);
  near(M.invNorm(0.5), 0, 1e-12);
  near(M.invNorm(0.01), -2.326348, 1e-6);
  near(M.invNorm(0.8), 0.841621, 1e-6);
});

check('Wilson interval: 8 of 10 is 0.490..0.943, empty is 0..1', () => {
  const [lo, hi] = M.wilson(8, 10);
  near(lo, 0.4902, 1e-4); near(hi, 0.9433, 1e-4);
  assert.deepStrictEqual(M.wilson(0, 0), [0, 1]);
});

check('AUC: perfect, reversed, uninformative, and ties count half', () => {
  near(M.auc([0.9, 0.8], [0.2, 0.1]), 1);
  near(M.auc([0.1, 0.2], [0.8, 0.9]), 0);
  near(M.auc([0.5, 0.5], [0.5, 0.5]), 0.5);
  near(M.auc([1, 2], [2, 3]), 0.125);
});

check('bins round to whole 10% steps symmetrically around 50%', () => {
  const cases = [[0.75, 0.8], [0.55, 0.6], [0.45, 0.4], [0.25, 0.2], [0.05, 0], [0.95, 1], [0.5, 0.5], [0.99, 1], [0.46, 0.5], [0.06, 0.1], [0.04, 0]];
  for (const [p, bin] of cases) near(M.binOf(p), bin, 1e-12, 'binOf(' + p + ')');
  assert.strictEqual(Object.is(M.binOf(0.04), -0), false);
});

check('Murphy decomposition is exact when forecasts sit on bin values', () => {
  const items = [].concat(
    repeat(6, { p: 0.8, o: 1 }), repeat(4, { p: 0.8, o: 0 }),
    repeat(1, { p: 0.2, o: 1 }), repeat(9, { p: 0.2, o: 0 }));
  const s = M.scoreBinary(items);
  near(s.withinBin, 0, 1e-12);
  near(s.reliability - s.resolution + s.uncertainty, s.brier, 1e-12);
  near(s.reliability, 0.5 * (0.2 * 0.2) + 0.5 * (0.1 * 0.1), 1e-12);
});

check('a base-rate forecaster is perfectly calibrated and has zero skill', () => {
  // Says 30% every time; it happens 30% of the time. Calibration cannot tell
  // this apart from skill — discrimination can.
  const items = [].concat(repeat(30, { p: 0.3, o: 1 }), repeat(70, { p: 0.3, o: 0 }));
  const s = M.scoreBinary(items);
  near(s.reliability, 0, 1e-12);
  near(s.resolution, 0, 1e-12);
  near(s.discrimination.auc, 0.5);
  assert.ok(M.verdict(s).some((l) => /No evidence yet that your probabilities separate outcomes/.test(l)));
});

check('a 90%-confident forecaster who hits 60% is flagged overconfident', () => {
  const items = [].concat(repeat(36, { p: 0.9, o: 1 }), repeat(24, { p: 0.9, o: 0 }));
  const s = M.scoreBinary(items);
  near(s.directional.overconfidence.mean, 0.3, 1e-12);
  assert.ok(s.directional.overconfidence.lo > 0);
  assert.ok(M.verdict(s).some((l) => /^Overconfident/.test(l)));
});

check('directional calls fold the low side: 10% on a NO is a 90% hit', () => {
  const s = M.scoreBinary([{ p: 0.1, o: 0 }, { p: 0.2, o: 1 }]);
  near(s.directional.meanConfidence, 0.85);
  near(s.directional.hitRate, 0.5);
});

check('discrimination is detected when confidence tracks outcomes', () => {
  const items = [].concat(repeat(20, { p: 0.8, o: 1 }), repeat(5, { p: 0.8, o: 0 }), repeat(5, { p: 0.2, o: 1 }), repeat(20, { p: 0.2, o: 0 }));
  const s = M.scoreBinary(items);
  assert.ok(s.discrimination.lo > 0.5, 'AUC CI should exclude 0.5');
  assert.ok(s.skillVsCoin.lo > 0, 'should beat always-50%');
});

check('verdict refuses to judge fewer than 20 forecasts', () => {
  const v = M.verdict(M.scoreBinary(repeat(5, { p: 0.9, o: 1 })));
  assert.strictEqual(v.length, 1);
  assert.ok(/too few/.test(v[0]));
});

check('half-range: 90% confidence at 60% accuracy is 30 pts overconfident, no sensitivity', () => {
  const items = [].concat(repeat(6, { c: 0.9, correct: true }), repeat(4, { c: 0.9, correct: false }));
  const s = M.scoreHalfRange(items);
  near(s.accuracy, 0.6);
  near(s.overconfidence.mean, 0.3, 1e-12);
  near(s.sensitivity.auc, 0.5);
});

check('half-range sensitivity rewards confidence that tracks correctness', () => {
  const items = [].concat(repeat(8, { c: 0.9, correct: true }), repeat(2, { c: 0.6, correct: false }));
  near(M.scoreHalfRange(items).sensitivity.auc, 1);
});

check('intervals: 4 of 10 at 80% is 40 pts of overprecision', () => {
  const hitItem = { lo: 10, hi: 20, truth: 15, level: 0.8, scale: 'linear' };
  const missItem = { lo: 10, hi: 20, truth: 30, level: 0.8, scale: 'linear' };
  const s = M.scoreIntervals([].concat(repeat(4, hitItem), repeat(6, missItem)));
  near(s.hitRate, 0.4);
  near(s.overprecision.mean, 0.4, 1e-12);
  near(s.missSeverityMedian, 1); // truth sits one full width beyond the upper bound
  assert.strictEqual(s.byLevel.length, 1);
});

check('intervals on a log scale: 2x high and 2x low are equally far', () => {
  const s = M.scoreIntervals([
    { lo: 100, hi: 200, truth: 400, level: 0.8, scale: 'log' },
    { lo: 100, hi: 200, truth: 50, level: 0.8, scale: 'log' },
  ]);
  near(s.missSeverityMedian, 1, 1e-12);
});

check('inner crowd: geometric mean of 2x-high and 2x-low guesses lands on the truth', () => {
  const s = M.scoreIntervals([{ lo: 50, hi: 500, truth: 100, level: 0.8, scale: 'log', best: 200, best2: 50 }]);
  near(s.innerCrowd.meanAverageError, 0, 1e-12);
  near(s.innerCrowd.averageBeatFirst, 1);
});

check('calls needed to prove a hit rate beats a coin flip', () => {
  assert.strictEqual(M.callsNeeded(0.55), 617);
  assert.strictEqual(M.callsNeeded(0.60), 153);
  assert.strictEqual(M.callsNeeded(0.52), 3863);
  assert.strictEqual(M.callsNeeded(0.5), Infinity);
});

check('Kelly: believing 60% when the truth is 55% doubles the bet and kills the growth', () => {
  near(M.kellyFraction(0.55, 1), 0.1, 1e-12);
  const c = M.miscalibrationCost(0.60, 0.55, 1);
  near(c.ratio, 2, 1e-12);
  near(c.growthIfSizedRight, 0.005008, 1e-6);
  assert.ok(c.growthAsSized < 0, 'growth at 2x Kelly should be slightly negative');
  assert.ok(M.miscalibrationCost(0.65, 0.55, 1).growthAsSized < -0.015);
});

check('summarizeRecord: counts, journal, right-for-right-reasons and drills by bank', () => {
  const f = (p, outcome, extra) => Object.assign({ status: 'resolved', p: p, outcome: outcome, category: 'Earnings' }, extra || {});
  const rec = {
    forecasts: [
      f(0.8, 1, { mechanism: 'yes', decision: true }), f(0.7, 1, { mechanism: 'no' }), f(0.9, 0), f(0.2, 0, { category: 'Price level', mechanism: 'partly' }),
      { status: 'open', p: 0.6, resolveBy: '2026-11-01' }, { status: 'open', p: 0.6, resolveBy: '2027-01-01' }, { status: 'void', p: 0.5 },
    ],
    sessions: [
      { id: 's1', startedAt: '2026-11-28T10:00:00Z', mode: 'interval', bank: 'desk', items: [
        { lo: 1, hi: 2, truth: 1.5, level: 0.8, scale: 'linear' }, { lo: 1, hi: 2, truth: 5, level: 0.8, scale: 'linear' }] },
      { id: 's2', startedAt: '2026-11-28T11:00:00Z', mode: 'twochoice', bank: 'general', items: [{ c: 0.9, correct: true }, { c: 0.6, correct: false }] },
      { id: 'junk', mode: 'interval', bank: 'nowhere', items: [{ lo: 1, hi: 2, truth: 1, level: 0.5, scale: 'linear' }] },
    ],
  };
  const s = M.summarizeRecord(rec, { today: '2026-11-28' });
  assert.deepStrictEqual(s.counts, { forecasts: 7, open: 2, due: 1, resolved: 4, voided: 1, sessions: 3 });
  assert.strictEqual(s.journal.n, 4);
  assert.deepStrictEqual(s.rightReasons, { correctCalls: 3, judged: 3, yes: 1, partly: 1, no: 1 });
  assert.strictEqual(s.decisions.n, 1);
  assert.strictEqual(s.intervals.desk.n, 2);
  near(s.intervals.desk.hitRate, 0.5);
  assert.strictEqual(s.intervals.general.n, 0);
  assert.strictEqual(s.twoChoice.general.n, 2);
  near(s.twoChoice.general.sensitivity.auc, 1);
  assert.strictEqual(s.trend.length, 3);
  assert.strictEqual(s.byCategory.map((c) => c.category).join(','), 'Earnings,Price level');
});

check('summarizeRecord survives an empty or missing record', () => {
  const s = M.summarizeRecord(null, { today: '2026-11-28' });
  assert.strictEqual(s.journal.n, 0);
  assert.strictEqual(s.callsNeeded, null);
  assert.deepStrictEqual(s.verdict, ['No resolved forecasts yet.']);
});

check('verdict flags confidence that points the wrong way', () => {
  // Says 80% on things that mostly do not happen and 20% on things that do.
  const items = [].concat(repeat(4, { p: 0.8, o: 1 }), repeat(16, { p: 0.8, o: 0 }), repeat(16, { p: 0.2, o: 1 }), repeat(4, { p: 0.2, o: 0 }));
  const lines = M.verdictLines(M.scoreBinary(items));
  assert.ok(lines.some((l) => l.tone === 'bad' && /point the wrong way/.test(l.text)));
  assert.ok(!lines.some((l) => /includes 0\.5/.test(l.text)));
});

console.log('\n' + pass + ' passed');
