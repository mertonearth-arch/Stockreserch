'use strict';
// Scoring engine for the Metacognition Lab. Pure functions, no I/O.
//
// Runs in node (tests, CLI) and in the browser (bin/metacog.js inlines this
// file into metacog/lab.html). Nothing here knows about the desk or the page.
//
// Two separate questions are scored throughout, because they are different
// skills and a single number hides which one is failing:
//   calibration    — when you say 70%, does it happen ~70% of the time?
//   discrimination — is your confidence higher on the calls you get right?
// A forecaster who always says the base rate is perfectly calibrated and
// useless; discrimination is the scarce skill, calibration the fixable one.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Metacog = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  // A 0% or 100% call that misses would cost infinite bits. Floor it so one
  // reckless call shows up as ~10 bits instead of breaking every average.
  const EPS = 0.001;
  const Z95 = 1.959964;

  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
  const isNum = (x) => typeof x === 'number' && Number.isFinite(x);

  function brier(p, o) { return (p - o) * (p - o); }
  function logBits(p, o) { return -Math.log2(clamp(o ? p : 1 - p, EPS, 1)); }

  // Inverse standard normal CDF (Acklam's rational approximation, |err| < 1.2e-9).
  function invNorm(p) {
    if (!(p > 0 && p < 1)) throw new RangeError('invNorm needs 0 < p < 1');
    const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
    const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
    const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    const lo = 0.02425, hi = 1 - lo;
    let q, r;
    if (p < lo) {
      q = Math.sqrt(-2 * Math.log(p));
      return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    if (p > hi) {
      q = Math.sqrt(-2 * Math.log(1 - p));
      return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    q = p - 0.5; r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }

  // Wilson score interval: honest error bars for a hit rate, even at n = 5.
  function wilson(k, n, z) {
    z = z || Z95;
    if (!n) return [0, 1];
    const ph = k / n, z2 = z * z, den = 1 + z2 / n;
    const centre = (ph + z2 / (2 * n)) / den;
    const half = (z * Math.sqrt(ph * (1 - ph) / n + z2 / (4 * n * n))) / den;
    return [Math.max(0, centre - half), Math.min(1, centre + half)];
  }

  // Mean of paired differences with a normal-approximation 95% CI.
  function meanCI(diffs) {
    const n = diffs.length;
    if (!n) return { mean: NaN, lo: NaN, hi: NaN, n: 0 };
    const m = mean(diffs);
    if (n < 2) return { mean: m, lo: -Infinity, hi: Infinity, n: n };
    const sd = Math.sqrt(diffs.reduce((s, x) => s + (x - m) * (x - m), 0) / (n - 1));
    const se = sd / Math.sqrt(n);
    return { mean: m, lo: m - Z95 * se, hi: m + Z95 * se, n: n };
  }

  // Area under the ROC curve: the probability that a randomly chosen positive
  // gets a higher score than a randomly chosen negative (ties count half).
  // 0.5 = the score carries no information; 1 = perfect separation.
  function auc(pos, neg) {
    const n1 = pos.length, n2 = neg.length;
    if (!n1 || !n2) return NaN;
    const all = pos.map((v) => [v, 1]).concat(neg.map((v) => [v, 0])).sort((x, y) => x[0] - y[0]);
    let rankSumPos = 0;
    for (let i = 0; i < all.length;) {
      let j = i;
      while (j + 1 < all.length && all[j + 1][0] === all[i][0]) j++;
      const avgRank = (i + j) / 2 + 1;
      for (let k = i; k <= j; k++) if (all[k][1]) rankSumPos += avgRank;
      i = j + 1;
    }
    return (rankSumPos - (n1 * (n1 + 1)) / 2) / (n1 * n2);
  }

  // Hanley & McNeil (1982) standard error of an AUC.
  function aucSE(A, n1, n2) {
    if (!isNum(A) || !n1 || !n2) return NaN;
    const q1 = A / (2 - A), q2 = (2 * A * A) / (1 + A);
    return Math.sqrt(Math.max(0, (A * (1 - A) + (n1 - 1) * (q1 - A * A) + (n2 - 1) * (q2 - A * A)) / (n1 * n2)));
  }

  function aucWithCI(pos, neg) {
    const A = auc(pos, neg);
    const se = aucSE(A, pos.length, neg.length);
    return { auc: A, se: se, lo: isNum(se) ? Math.max(0, A - Z95 * se) : NaN, hi: isNum(se) ? Math.min(1, A + Z95 * se) : NaN,
      nPos: pos.length, nNeg: neg.length };
  }

  // Nearest 10% bin, computed on whole percents: dividing floats by 0.1 would
  // put 75% in the 70% bin (0.75 / 0.1 = 7.4999...) but 55% in the 60% bin.
  // Halves round away from 50%, so 45% and 55% are treated symmetrically.
  function binOf(p) {
    const pct = Math.round(p * 100);
    const b = pct >= 50 ? Math.floor((pct + 5) / 10) * 10 : Math.ceil((pct - 5) / 10) * 10;
    return (b + 0) / 100;
  }

  // Calibration table. Each bin carries a Wilson interval so a bin holding
  // three forecasts cannot pass for evidence. Plot meanP, not the bin label.
  function calibrationBins(items) {
    const bins = new Map();
    for (const it of items) {
      const k = binOf(it.p);
      if (!bins.has(k)) bins.set(k, { bin: k, n: 0, sumP: 0, hits: 0 });
      const b = bins.get(k);
      b.n++; b.sumP += it.p; b.hits += it.o ? 1 : 0;
    }
    return Array.from(bins.values()).sort((a, b) => a.bin - b.bin).map((b) => {
      const ci = wilson(b.hits, b.n);
      return { bin: b.bin, n: b.n, meanP: b.sumP / b.n, observed: b.hits / b.n, lo: ci[0], hi: ci[1] };
    });
  }

  // Full-range probability forecasts: items are { p: 0..1, o: 0|1 }.
  // Returns Brier (with Murphy's reliability/resolution/uncertainty split),
  // log score in bits, discrimination (AUC), and an overconfidence measure on
  // the directional calls (p != 0.5).
  function scoreBinary(items) {
    const xs = (items || []).filter((it) => isNum(it.p) && (it.o === 0 || it.o === 1));
    const n = xs.length;
    if (!n) return { n: 0 };
    const baseRate = mean(xs.map((it) => it.o));
    const bs = mean(xs.map((it) => brier(it.p, it.o)));
    const bins = calibrationBins(xs);
    let rel = 0, res = 0;
    for (const b of bins) {
      rel += b.n * (b.meanP - b.observed) * (b.meanP - b.observed);
      res += b.n * (b.observed - baseRate) * (b.observed - baseRate);
    }
    rel /= n; res /= n;
    const unc = baseRate * (1 - baseRate);

    // Skill against "always say 50%" (0.25) — a fair, pre-registered benchmark.
    // Skill against the in-sample base rate is also shown, but it is flattering
    // to the benchmark: nobody knew the base rate in advance.
    const vsCoin = meanCI(xs.map((it) => 0.25 - brier(it.p, it.o)));

    const dir = xs.filter((it) => it.p !== 0.5).map((it) => {
      const c = it.p > 0.5 ? it.p : 1 - it.p;
      const correct = (it.p > 0.5) === (it.o === 1) ? 1 : 0;
      return { c: c, correct: correct };
    });
    const overconf = meanCI(dir.map((d) => d.c - d.correct));

    return {
      n: n,
      baseRate: baseRate,
      meanP: mean(xs.map((it) => it.p)),
      brier: bs,
      reliability: rel,
      resolution: res,
      uncertainty: unc,
      withinBin: bs - (rel - res + unc),
      skillVsCoin: vsCoin,
      skillVsBaseRate: unc > 0 ? 1 - bs / unc : NaN,
      logBits: mean(xs.map((it) => logBits(it.p, it.o))),
      certaintyMisses: xs.filter((it) => (it.p >= 0.999 && it.o === 0) || (it.p <= 0.001 && it.o === 1)).length,
      bins: bins,
      discrimination: aucWithCI(xs.filter((it) => it.o === 1).map((it) => it.p), xs.filter((it) => it.o === 0).map((it) => it.p)),
      directional: {
        n: dir.length,
        meanConfidence: mean(dir.map((d) => d.c)),
        hitRate: mean(dir.map((d) => d.correct)),
        hitCI: wilson(dir.reduce((s, d) => s + d.correct, 0), dir.length),
        overconfidence: overconf,
      },
    };
  }

  // Two-choice questions with confidence 50..100%: items are { c: 0.5..1, correct: bool }.
  // Type-2 AUC asks whether confidence separates your right answers from your
  // wrong ones — metacognitive sensitivity, independent of how often you're right.
  function scoreHalfRange(items) {
    const xs = (items || []).filter((it) => isNum(it.c)).map((it) => ({ c: clamp(it.c, 0.5, 1), o: it.correct ? 1 : 0 }));
    const n = xs.length;
    if (!n) return { n: 0 };
    const accuracy = mean(xs.map((x) => x.o));
    return {
      n: n,
      accuracy: accuracy,
      accuracyCI: wilson(xs.reduce((s, x) => s + x.o, 0), n),
      meanConfidence: mean(xs.map((x) => x.c)),
      overconfidence: meanCI(xs.map((x) => x.c - x.o)),
      brier: mean(xs.map((x) => brier(x.c, x.o))),
      logBits: mean(xs.map((x) => logBits(x.c, x.o))),
      bins: calibrationBins(xs.map((x) => ({ p: x.c, o: x.o }))),
      sensitivity: aucWithCI(xs.filter((x) => x.o === 1).map((x) => x.c), xs.filter((x) => x.o === 0).map((x) => x.c)),
    };
  }

  // Position of a value on an item's scale. Ratio quantities (market cap, cash,
  // price) are compared in log space, so being 2x high and 2x low cost the same.
  function onScale(v, scale) { return scale === 'log' ? Math.log(v) : v; }

  // Interval estimates: items are { lo, hi, truth, level: 0..1, scale: 'log'|'linear',
  // best?, best2? }. Overprecision = stated level minus hit rate.
  function scoreIntervals(items) {
    const xs = (items || []).filter((it) => isNum(it.lo) && isNum(it.hi) && isNum(it.truth) && isNum(it.level) && it.lo <= it.hi &&
      (it.scale !== 'log' || (it.lo > 0 && it.truth > 0)));
    const n = xs.length;
    if (!n) return { n: 0 };
    const hit = (it) => (it.truth >= it.lo && it.truth <= it.hi ? 1 : 0);

    const levels = {};
    for (const it of xs) {
      const key = Math.round(it.level * 100);
      (levels[key] = levels[key] || []).push(it);
    }
    const byLevel = Object.keys(levels).map(Number).sort((a, b) => a - b).map((key) => {
      const group = levels[key];
      const hits = group.reduce((s, it) => s + hit(it), 0);
      const ci = wilson(hits, group.length);
      return { level: key / 100, n: group.length, hits: hits, hitRate: hits / group.length, lo: ci[0], hi: ci[1] };
    });

    // How far outside do the misses land, in multiples of the interval's own width?
    // 0.1 = just clipped the edge; 3 = the interval was nowhere near.
    const severities = [];
    let pointMisses = 0;
    for (const it of xs) {
      if (hit(it)) continue;
      const lo = onScale(it.lo, it.scale), hi = onScale(it.hi, it.scale), t = onScale(it.truth, it.scale);
      const width = hi - lo;
      if (width <= 0) { pointMisses++; continue; }
      severities.push((t > hi ? t - hi : lo - t) / width);
    }
    severities.sort((a, b) => a - b);

    // Inner crowd: does averaging your two best guesses beat your first one?
    const pairs = xs.filter((it) => isNum(it.best) && isNum(it.best2) && (it.scale !== 'log' || (it.best > 0 && it.best2 > 0)));
    let crowd = null;
    if (pairs.length) {
      const err = (v, it) => Math.abs(onScale(v, it.scale) - onScale(it.truth, it.scale));
      const avgOf = (it) => (it.scale === 'log' ? Math.sqrt(it.best * it.best2) : (it.best + it.best2) / 2);
      const first = pairs.map((it) => err(it.best, it));
      const second = pairs.map((it) => err(it.best2, it));
      const avg = pairs.map((it) => err(avgOf(it), it));
      crowd = {
        n: pairs.length,
        meanFirstError: mean(first),
        meanSecondError: mean(second),
        meanAverageError: mean(avg),
        averageBeatFirst: pairs.filter((it, i) => avg[i] < first[i]).length / pairs.length,
      };
    }

    const hits = xs.reduce((s, it) => s + hit(it), 0);
    return {
      n: n,
      hits: hits,
      hitRate: hits / n,
      hitCI: wilson(hits, n),
      meanLevel: mean(xs.map((it) => it.level)),
      overprecision: meanCI(xs.map((it) => it.level - hit(it))),
      byLevel: byLevel,
      missSeverityMedian: severities.length ? severities[Math.floor((severities.length - 1) / 2)] : null,
      pointMisses: pointMisses,
      innerCrowd: crowd,
    };
  }

  // Independent binary calls needed to show a hit rate p1 beats p0 with a
  // one-sided binomial test at the given alpha and power (normal approximation).
  function callsNeeded(p1, opts) {
    opts = opts || {};
    const p0 = isNum(opts.p0) ? opts.p0 : 0.5, alpha = opts.alpha || 0.05, power = opts.power || 0.8;
    if (!(p1 > p0 && p1 < 1)) return Infinity;
    const za = invNorm(1 - alpha), zb = invNorm(power);
    const num = za * Math.sqrt(p0 * (1 - p0)) + zb * Math.sqrt(p1 * (1 - p1));
    return Math.ceil((num / (p1 - p0)) * (num / (p1 - p0)));
  }

  // Kelly for a bet that wins b per 1 risked with probability p.
  function kellyFraction(p, b) { return p - (1 - p) / b; }
  // Expected log growth per bet when staking fraction f.
  function logGrowth(p, f, b) {
    if (f <= 0) return 0;
    if (f >= 1) return -Infinity;
    return p * Math.log(1 + b * f) + (1 - p) * Math.log(1 - f);
  }

  // What believing statedP costs when the truth is trueP: you size to the Kelly
  // of your belief, but compound at the truth.
  function miscalibrationCost(statedP, trueP, b) {
    b = b || 1;
    const fStated = Math.max(0, kellyFraction(statedP, b));
    const fTrue = Math.max(0, kellyFraction(trueP, b));
    return {
      fStated: fStated,
      fTrue: fTrue,
      ratio: fTrue > 0 ? fStated / fTrue : Infinity,
      growthIfSizedRight: logGrowth(trueP, fTrue, b),
      growthAsSized: logGrowth(trueP, fStated, b),
    };
  }

  // Plain-language reading of a scoreBinary() result that refuses to claim
  // more than the sample supports. Each line carries a tone for display:
  // good | warn | bad | info.
  function verdictLines(s) {
    const out = [];
    const say = (tone, text) => out.push({ tone: tone, text: text });
    const r = (x) => Math.round(x * 100);
    if (!s || !s.n) { say('info', 'No resolved forecasts yet.'); return out; }
    if (s.n < 20) {
      say('info', s.n + ' resolved forecast' + (s.n === 1 ? '' : 's') + ': too few to say anything about your calibration or skill. The numbers below are noise until about 30–50.');
      return out;
    }
    const dir = s.directional, oc = dir.overconfidence;
    if (dir.n >= 20 && isNum(oc.lo)) {
      const gap = r(oc.mean) + ' pts, 95% CI ' + r(oc.lo) + ' to ' + r(oc.hi);
      if (oc.lo > 0) say('bad', 'Overconfident: your directional calls average ' + r(dir.meanConfidence) + '% confidence but hit ' + r(dir.hitRate) + '% (gap ' + gap + ').');
      else if (oc.hi < 0) say('warn', 'Underconfident: you hit ' + r(dir.hitRate) + '% while stating ' + r(dir.meanConfidence) + '% (gap ' + gap + '). You can afford to be more decisive on these.');
      else say('info', 'No detectable miscalibration at this sample size (gap ' + gap + '). That is not the same as being calibrated.');
    }
    const d = s.discrimination;
    if (d.nPos >= 5 && d.nNeg >= 5 && isNum(d.lo)) {
      const ci = 'AUC ' + d.auc.toFixed(2) + ', CI ' + d.lo.toFixed(2) + '–' + d.hi.toFixed(2);
      if (d.lo > 0.5) say('good', 'Your probabilities do separate what happened from what did not (' + ci + '). That is the skill worth having.');
      else if (d.hi < 0.5) say('bad', 'Your probabilities point the wrong way: the events you rated likelier happened less often (' + ci + '). Something in how you judge these calls is systematically off.');
      else say('warn', 'No evidence yet that your probabilities separate outcomes (' + ci + ' includes 0.5). Until it does, do not size positions by conviction.');
    } else {
      say('info', 'Discrimination needs at least 5 events that happened and 5 that did not.');
    }
    const v = s.skillVsCoin;
    if (isNum(v.lo)) {
      if (v.lo > 0) say('good', 'Brier score beats always saying 50% (by ' + v.mean.toFixed(3) + ', CI ' + v.lo.toFixed(3) + ' to ' + v.hi.toFixed(3) + ').');
      else if (v.hi < 0) say('bad', 'Brier score is worse than always saying 50%: saying 50% to everything would have scored better.');
      else say('info', 'Brier score is not distinguishable from always saying 50% yet.');
    }
    if (s.certaintyMisses) say('bad', s.certaintyMisses + ' forecast' + (s.certaintyMisses === 1 ? ' was' : 's were') + ' 0% or 100% and wrong. Certainty is a claim you can only lose.');
    return out;
  }

  function verdict(s) { return verdictLines(s).map((l) => l.text); }

  // Everything the Report shows, from a raw record { forecasts, sessions } as
  // the Lab stores it. Shared by the page and `node bin/metacog.js score` so the
  // two can never disagree.
  function summarizeRecord(rec, opts) {
    opts = opts || {};
    const today = opts.today || new Date().toISOString().slice(0, 10);
    const forecasts = (rec && rec.forecasts) || [];
    const sessions = (rec && rec.sessions) || [];

    const resolved = forecasts.filter((f) => f && f.status === 'resolved' && (f.outcome === 0 || f.outcome === 1) && isNum(f.p));
    const asItem = (f) => ({ p: f.p, o: f.outcome });
    const journal = scoreBinary(resolved.map(asItem));

    const groups = {};
    for (const f of resolved) (groups[f.category || 'Other'] = groups[f.category || 'Other'] || []).push(f);
    const byCategory = Object.keys(groups).sort().map((cat) => {
      const s = scoreBinary(groups[cat].map(asItem));
      return { category: cat, n: s.n, brier: s.brier, hitRate: s.directional.hitRate, meanConfidence: s.directional.meanConfidence,
        overconfidence: s.directional.overconfidence.mean };
    });

    // Of the calls that came out right, how many came out right for the reason
    // given? A win whose stated mechanism never happened was luck.
    const correct = resolved.filter((f) => f.p !== 0.5 && (f.p > 0.5) === (f.outcome === 1));
    const judged = correct.filter((f) => f.mechanism === 'yes' || f.mechanism === 'partly' || f.mechanism === 'no');
    const rightReasons = {
      correctCalls: correct.length,
      judged: judged.length,
      yes: judged.filter((f) => f.mechanism === 'yes').length,
      partly: judged.filter((f) => f.mechanism === 'partly').length,
      no: judged.filter((f) => f.mechanism === 'no').length,
    };

    const banks = ['desk', 'general'];
    const iv = { desk: [], general: [] }, hr = { desk: [], general: [] };
    for (const s of sessions) {
      if (!s || !Array.isArray(s.items) || banks.indexOf(s.bank) === -1) continue;
      for (const it of s.items) {
        if (s.mode === 'interval') iv[s.bank].push(it);
        else if (s.mode === 'twochoice') hr[s.bank].push(it);
      }
    }
    const trend = sessions.filter((s) => s && Array.isArray(s.items) && s.items.length)
      .slice().sort((a, b) => String(a.startedAt).localeCompare(String(b.startedAt)))
      .map((s) => {
        const sc = s.mode === 'interval' ? scoreIntervals(s.items) : scoreHalfRange(s.items);
        return { id: s.id, startedAt: s.startedAt, mode: s.mode, bank: s.bank, n: sc.n,
          gap: s.mode === 'interval' ? (sc.overprecision ? sc.overprecision.mean : NaN) : (sc.overconfidence ? sc.overconfidence.mean : NaN) };
      });

    const dir = journal.n ? journal.directional : null;
    return {
      today: today,
      counts: {
        forecasts: forecasts.length,
        open: forecasts.filter((f) => f && f.status === 'open').length,
        due: forecasts.filter((f) => f && f.status === 'open' && f.resolveBy && f.resolveBy < today).length,
        resolved: resolved.length,
        voided: forecasts.filter((f) => f && f.status === 'void').length,
        sessions: sessions.length,
      },
      journal: journal,
      verdict: verdict(journal),
      verdictLines: verdictLines(journal),
      byCategory: byCategory,
      decisions: scoreBinary(resolved.filter((f) => f.decision).map(asItem)),
      rightReasons: rightReasons,
      intervals: { desk: scoreIntervals(iv.desk), general: scoreIntervals(iv.general) },
      twoChoice: { desk: scoreHalfRange(hr.desk), general: scoreHalfRange(hr.general) },
      trend: trend,
      callsNeeded: dir && dir.n && dir.hitRate > 0.5 ? callsNeeded(Math.min(dir.hitRate, 0.99)) : null,
    };
  }

  return {
    EPS: EPS, brier: brier, logBits: logBits, invNorm: invNorm, wilson: wilson, meanCI: meanCI,
    auc: auc, aucSE: aucSE, aucWithCI: aucWithCI, binOf: binOf, calibrationBins: calibrationBins,
    scoreBinary: scoreBinary, scoreHalfRange: scoreHalfRange, scoreIntervals: scoreIntervals,
    callsNeeded: callsNeeded, kellyFraction: kellyFraction, logGrowth: logGrowth,
    miscalibrationCost: miscalibrationCost, verdict: verdict, verdictLines: verdictLines, summarizeRecord: summarizeRecord,
  };
});
