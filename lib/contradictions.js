'use strict';
// Reads ai-chain.json against the records on file.
//
// A contradiction is two poles that are both true at once. Each pole rests on
// facts, and a fact is either LIVE (read from fundamentals, re-read every build)
// or CITED (must match a dated catalyst on file, and lapses with age). When one
// pole has no standing fact left the contradiction is slack, not open.
//
// The tension of a contradiction is how fresh its weaker side is: 1 for news from
// today, sinking to 0 as facts age out. It is a measure of the file, not of the
// world, so a chain nobody looks at goes quiet here whatever happens out there.
//
// Same rule as the rest of the desk: never invent a number. Every figure in a
// cited fact has to appear in the catalyst it cites, or the fact is dropped.

const { daysSince } = require('./cadence');

const figures = (s) => String(s || '').replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?/g) || [];
const signed = (n) => (n > 0 ? '+' : '') + (Number.isInteger(n) ? n : n.toFixed(1)) + '%';

function findCatalyst(rec, fact) {
  return ((rec && rec.catalysts) || []).find((c) => c.date === fact.date &&
    String(c.headline).indexOf(fact.match) !== -1) || null;
}

// The figures in a fact's text that its source does not contain.
function unsupported(fact, catalyst) {
  const have = figures(catalyst.headline + ' ' + (catalyst.impact || '') + ' ' + catalyst.date);
  return figures(fact.text).filter((n) => have.indexOf(n) === -1);
}

// Whether a headline states this growth figure. A record may say 168.2 where the
// headline said 168, so the two are compared at the coarser one's precision.
function states(headline, pct) {
  const decimals = (n) => (String(n).split('.')[1] || '').length;
  return (String(headline).replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?(?=% YoY)/g) || []).some((n) => {
    const d = Math.min(decimals(n), decimals(pct));
    return Number(n).toFixed(d) === Math.abs(pct).toFixed(d);
  });
}

// The day a live figure became known: the first catalyst inside the window that
// states it, or the last one before that.
function knownSince(rec, pct, ctx) {
  const dates = (rec.catalysts || []).filter((c) => states(c.headline, pct))
    .map((c) => c.date).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
  return dates.find((d) => daysSince(d, ctx.today) <= ctx.maxAge) || dates.pop() || null;
}

// 1 on the day, just above 0 on the last day the fact stands, 0 after that.
const freshness = (date, ctx) => Math.min(1, Math.max(0, 1 - daysSince(date, ctx.today) / (ctx.maxAge + 1)));

function readFact(fact, byTicker, ctx) {
  const rec = byTicker[fact.ticker];
  const drop = (why) => { ctx.problems.push(fact.ticker + ': ' + why); return null; };
  if (!rec) return drop('not on the watchlist');
  const disputed = !!fact.disputes && (rec.conflicts || []).some((c) =>
    String((c && c.field) || c).toLowerCase().indexOf(fact.disputes) !== -1);

  if (fact.live) {
    const g = (rec.fundamentals || {})[fact.live];
    if (!g || typeof g.pct !== 'number' || !/^revenue YoY/i.test(g.metric || '')) return drop('no live revenue growth on file');
    const since = knownSince(rec, g.pct, ctx);
    if (!since) ctx.problems.push(fact.ticker + ': no catalyst dates the ' + g.pct + '% growth figure, counted as half fresh');
    const fresh = g.pct > fact.over ? (since ? freshness(since, ctx) : 0.5) : 0;
    return { ticker: fact.ticker, text: fact.text.replace('{pct}', signed(g.pct)), when: since || g.period || null,
      source: null, fresh: fresh, holds: fresh > 0, disputed: disputed, unverified: false };
  }

  const cat = findCatalyst(rec, fact);
  if (!cat) return drop('no catalyst dated ' + fact.date + ' matching "' + fact.match + '"');
  const bad = unsupported(fact, cat);
  if (bad.length) return drop('figure ' + bad.join(', ') + ' is not in the cited catalyst');
  // Some records hold two links in one field, or a description instead of a link.
  const link = String(cat.source || '').match(/https?:\/\/[^\s;]+/);
  const fresh = freshness(cat.date, ctx);
  return { ticker: fact.ticker, text: fact.text, when: cat.date, source: link ? link[0] : null,
    fresh: fresh, holds: fresh > 0, disputed: disputed,
    unverified: /not independently (re-)?verified/i.test(cat.headline + ' ' + (cat.source || '')) };
}

function readPole(pole, byTicker, ctx) {
  const facts = pole.facts.map((f) => readFact(f, byTicker, ctx)).filter(Boolean);
  // Averaged over the facts the side is meant to have, so a dropped one weakens it.
  const fresh = facts.reduce((n, f) => n + f.fresh, 0) / Math.max(1, pole.facts.length);
  return { label: pole.label, facts: facts, fresh: fresh, holds: fresh > 0 };
}

// The two observed numbers the simulation starts from.
function readAnchor(config, byTicker, ctx) {
  const growth = config.chain.map((t) => byTicker[t]).filter(Boolean)
    .map((r) => (r.fundamentals || {}).growth)
    .filter((g) => g && typeof g.pct === 'number' && /^revenue YoY/i.test(g.metric || ''))
    .map((g) => g.pct).sort((a, b) => a - b);
  const mid = growth.length >> 1;
  const med = !growth.length ? null : growth.length % 2 ? growth[mid] : (growth[mid - 1] + growth[mid]) / 2;

  const o = config.outsideMoney;
  const cat = o && findCatalyst(byTicker[o.ticker], o);
  const sound = cat && !unsupported({ text: o.text + ' ' + o.capex + ' ' + o.shortfall }, cat).length;
  if (!sound) ctx.problems.push('outside-money anchor: source not on file, using the default');
  else if (o.shortfall > 0.95 * o.capex) ctx.problems.push('outside-money anchor: above 95%, the model takes it as 95%');
  // The model needs a growing chain to calibrate against.
  if (med === null || med <= 0) ctx.problems.push('growth anchor: no positive median, using the default');
  return {
    growthPct: med !== null && med > 0 ? med : null, names: growth.length,
    outsideShare: sound ? o.shortfall / o.capex : null, outsideText: sound ? o.text : null,
  };
}

function evaluate(config, records, today) {
  const byTicker = {};
  records.forEach((r) => { byTicker[r.ticker] = r; });
  const ctx = { today: today, maxAge: config.maxAgeDays, problems: [] };
  const items = config.contradictions.map((c) => {
    const thesis = readPole(c.thesis, byTicker, ctx);
    const antithesis = readPole(c.antithesis, byTicker, ctx);
    const weaker = thesis.fresh <= antithesis.fresh ? thesis : antithesis;
    return { id: c.id, name: c.name, thesis: thesis, antithesis: antithesis,
      open: weaker.holds, tension: weaker.fresh, weaker: weaker.label };
  });
  return {
    items: items,
    open: items.filter((i) => i.open).map((i) => i.id),
    tension: items.reduce((o, i) => { o[i.id] = i.tension; return o; }, {}),
    anchor: readAnchor(config, byTicker, ctx),
    sourceConflicts: config.chain.reduce((n, t) => n + ((byTicker[t] && byTicker[t].conflicts) || []).length, 0),
    problems: ctx.problems,
  };
}

module.exports = { evaluate, unsupported, figures };
