'use strict';
// Question banks for the Metacognition Lab drills.
//
//   desk    — facts already on file in data/*.json. A drill is only as honest as
//             its answer key, and the desk's data is noisy (unreconciled source
//             conflicts, values carried forward, figures rebuilt from a rounded
//             dashboard), so the filters below are deliberately harsh: a fact is
//             used only when it has a value, a date and a source, no conflict on
//             file names its field, and no caveat note hangs off it.
//   general — metacog/general-items.json: finance history and stable reference
//             numbers, for comparing your calibration outside the watchlist.
//
// Every rejection is counted by reason, so `node bin/metacog.js bank` doubles as
// an audit of how much of the desk's data is clean enough to grade anyone on.

const fs = require('fs');
const path = require('path');

const NOT_A_COMPANY = /Leveraged ETFs & warrants/i;

// Notes that mean "this number is fine": anything else attached to a value is a
// caveat, and a caveated value is not an answer key.
const BENIGN_NOTE = /^(consistent|roughly consistent|unchanged)\b/i;
// Prices carry notes about search effort ("no newer quote located"); those are
// about the pass, not the quote. These, though, are about the quote itself:
const BAD_PRICE_NOTE = /conflict|disagree|inconsisten|reverse split|implausible|undated|stale|unverified|not verified/i;

const FIELDS = [
  { key: 'marketCap', hist: 'marketCap', label: 'Market cap', unit: 'usd', scale: 'log', pairable: true, conflict: /market\s*cap|valuation/i,
    get: (r) => r.fundamentals && r.fundamentals.marketCap },
  { key: 'cash', hist: 'cash', label: 'Cash', unit: 'usd', scale: 'log', pairable: true, conflict: /\bcash\b|liquidity/i,
    get: (r) => r.fundamentals && r.fundamentals.cash },
  { key: 'debt', hist: 'debt', label: 'Total debt', unit: 'usd', scale: 'log', pairable: true, conflict: /\bdebt\b|borrowing|\bnotes?\b|convertible/i,
    get: (r) => r.fundamentals && r.fundamentals.debt },
  { key: 'sharesOutstanding', hist: 'sharesOutstanding', label: 'Shares outstanding', unit: 'shares', scale: 'log', pairable: false, conflict: /shares?\s*outstanding|share count|\bshares\b/i,
    get: (r) => r.fundamentals && r.fundamentals.sharesOutstanding },
  { key: 'float', hist: 'float', label: 'Float', unit: 'shares', scale: 'log', pairable: false, conflict: /\bfloat\b/i,
    get: (r) => r.fundamentals && r.fundamentals.float },
  { key: 'peTrailing', hist: 'pe', label: 'Trailing P/E', unit: 'x', scale: 'log', pairable: true, conflict: /p\/e|\bpe\b|earnings multiple/i,
    get: (r) => {
      const pe = r.fundamentals && r.fundamentals.pe;
      return pe ? { value: pe.trailing, asOf: pe.asOf, source: pe.source || (pe.note && /^per\s/i.test(pe.note) ? pe.note : null), note: pe.note && !/^per\s[^;]*$/i.test(pe.note) ? pe.note : null } : null;
    } },
  { key: 'revenueGrowth', hist: 'growth', label: 'Revenue growth, year over year', unit: 'pct', scale: 'linear', pairable: true, conflict: /revenue|growth|net sales/i,
    get: (r) => {
      const g = r.fundamentals && r.fundamentals.growth;
      if (!g || !/^(revenue|net sales) yoy\b/i.test(String(g.metric || '').trim())) return null;
      // Growth has no asOf of its own; the period label is its date.
      return { value: g.pct, asOf: g.period || null, source: g.source || 'company report (period ' + (g.period || '?') + ')', note: g.note || null, period: g.period };
    } },
  { key: 'price', hist: null, label: 'Last close on file', unit: 'usd_px', scale: 'log', pairable: false, conflict: /\bprice\b|\bclose\b|\bquote\b|reverse split/i,
    get: (r) => (r.price ? { value: r.price.last, asOf: r.price.asOf, source: r.price.source, note: r.price.note, isPrice: true } : null) },
];

function recoveredOn(r) {
  return r.recoveredFrom && r.recoveredFrom.recoveredOn ? String(r.recoveredFrom.recoveredOn).slice(0, 10) : null;
}

// True when a pass after the dashboard recovery actually rewrote this field.
// The engine logs "<field> updated" whenever a fundamentals value changes.
function rewrittenSince(r, histKey, day) {
  return (r.history || []).some((h) => h && h.date >= day && (h.changes || []).indexOf(histKey + ' updated') !== -1);
}

function conflictText(r) {
  return (r.conflicts || []).map((c) => (typeof c === 'string' ? c : JSON.stringify(c))).join(' \n ');
}

// Returns { facts, rejected } where rejected counts reasons per field.
function deskFacts(records) {
  const facts = [];
  const rejected = {};
  const reject = (field, reason) => {
    rejected[field] = rejected[field] || {};
    rejected[field][reason] = (rejected[field][reason] || 0) + 1;
  };
  for (const r of records) {
    if (!r || !r.ticker) continue;
    if (NOT_A_COMPANY.test(r.theme || '')) continue;
    const conflicts = conflictText(r);
    const rec = recoveredOn(r);
    for (const F of FIELDS) {
      const v = F.get(r);
      if (!v || v.value == null) { reject(F.key, 'no value'); continue; }
      if (typeof v.value !== 'number' || !Number.isFinite(v.value)) { reject(F.key, 'not a number'); continue; }
      if (F.scale === 'log' && v.value <= 0) { reject(F.key, 'zero or negative'); continue; }
      if (!v.asOf) { reject(F.key, 'no date'); continue; }
      if (!v.source) { reject(F.key, 'no source'); continue; }
      if (F.conflict.test(conflicts)) { reject(F.key, 'conflict on file'); continue; }
      if (v.note) {
        if (v.isPrice ? BAD_PRICE_NOTE.test(v.note) : !BENIGN_NOTE.test(v.note)) { reject(F.key, 'caveat note'); continue; }
      }
      // Records rebuilt from the old dashboard carry figures back-converted from
      // its rounded K/M/B/T display ("$4.51T"). Unless a later pass rewrote the
      // field, the value is approximate: fine for an interval, but say so.
      // (An asOf date cannot tell: cash is dated by its balance-sheet date, not
      // by when it was researched.) Prices were never shown in K/M/B/T form.
      const approx = !!(rec && F.hist && !rewrittenSince(r, F.hist, rec));
      facts.push({
        id: r.ticker + ':' + F.key,
        ticker: r.ticker,
        name: r.name || r.ticker,
        theme: r.theme || null,
        field: F.key,
        label: F.label,
        unit: F.unit,
        scale: F.scale,
        pairable: F.pairable,
        value: v.value,
        asOf: v.asOf,
        period: v.period || null,
        source: String(v.source).slice(0, 160),
        approx: approx,
      });
    }
  }
  return { facts: facts, rejected: rejected };
}

function loadGeneral(file) {
  const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const it of doc.items) {
    if (!it.id || !it.q || typeof it.value !== 'number' || !it.unit || !it.scale) throw new Error('bad general item: ' + JSON.stringify(it));
    if (it.scale === 'log' && it.value <= 0) throw new Error('log-scale item must be positive: ' + it.id);
  }
  return doc.items;
}

function summarize(bank) {
  const byField = {};
  for (const f of bank.facts) byField[f.field] = (byField[f.field] || 0) + 1;
  return byField;
}

module.exports = { FIELDS: FIELDS, deskFacts: deskFacts, loadGeneral: loadGeneral, summarize: summarize,
  GENERAL_FILE: path.join(__dirname, '..', 'metacog', 'general-items.json') };
