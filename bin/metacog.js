#!/usr/bin/env node
'use strict';
// CLI for the Metacognition Lab — separate from the desk's research passes.
//
//   node bin/metacog.js build                 writes metacog/lab.html and metacog/WHAT-WE-KNOW.md
//   node bin/metacog.js bank [--json]         audits which desk facts are clean enough to be answer keys
//   node bin/metacog.js score <export.json>   prints the Report for a record exported from the Lab
//   node bin/metacog.js power [0.55 0.6 ...]  calls needed to show a hit rate beats a coin flip
//   node bin/metacog.js kelly --stated 0.6 --true 0.55 [--odds 1]
//
// The Lab reads data/*.json and never writes to it: the desk records facts,
// the Lab records your judgments, and the two stay apart (RUNBOOK rule 1).

const fs = require('fs');
const path = require('path');
const S = require('../lib/state');
const M = require('../lib/metacog');
const B = require('../lib/metacog-bank');
const K = require('../metacog/knowledge');

const ROOT = path.join(__dirname, '..');
const OUT_HTML = path.join(ROOT, 'metacog', 'lab.html');
const OUT_MD = path.join(ROOT, 'metacog', 'WHAT-WE-KNOW.md');
const TEMPLATE = path.join(ROOT, 'lib', 'metacog.template.html');
const ENGINE = path.join(ROOT, 'lib', 'metacog.js');

const args = process.argv.slice(2);
const cmd = args[0];
const flag = (name, fallback) => {
  const i = args.indexOf('--' + name);
  return i === -1 || i === args.length - 1 ? fallback : args[i + 1];
};
const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (day, n) => iso(new Date(Date.parse(day + 'T12:00:00Z') + n * 86400000));
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const pct = (x, d) => (Number.isFinite(x) ? (x * 100).toFixed(d || 0) + '%' : '—');

// Forecastable events already on the desk, offered as starting points in the
// journal. Only strict ISO dates: "~2026-10-28" or "2026-12" are not dates.
function suggestions(records, today) {
  const out = [];
  const horizon = addDays(today, 100);
  for (const r of records) {
    const T = r.ticker;
    const who = (r.name || T) + ' (' + T + ')';
    const ne = r.fundamentals && r.fundamentals.nextEarnings;
    if (ne && ISO_DAY.test(ne.date || '') && ne.date >= today && ne.date <= horizon) {
      out.push({
        kind: 'earnings', ticker: T, date: ne.date, confirmed: !!ne.confirmed,
        label: T + ' reports ' + ne.date + (ne.confirmed ? '' : ' (est.)'),
        question: 'Will ' + who + ' close higher on the first session after its earnings report (' + ne.date + (ne.confirmed ? '' : ', date not confirmed') + ') than on the last session before it?',
        rule: 'YES if the first close after the report is above the last close before it. If the date moves, use the actual report; void if there is no report by ' + addDays(ne.date, 30) + '.',
        resolveBy: addDays(ne.date, 4),
        category: 'Earnings',
      });
    }
    const seen = new Set();
    for (const c of r.catalysts || []) {
      if (!ISO_DAY.test(c.date || '') || c.date < today || c.date > addDays(today, 365)) continue;
      if (!/compliance|delist/i.test((c.type || '') + ' ' + (c.headline || ''))) continue;
      if (seen.has(c.date)) continue;
      seen.add(c.date);
      const head = String(c.headline || '').replace(/^confirmed:\s*/i, '');
      out.push({
        kind: 'deadline', ticker: T, date: c.date, confirmed: true,
        label: T + ' deadline ' + c.date,
        question: 'Will ' + who + ' meet this by ' + c.date + ': ' + (head.length > 160 ? head.slice(0, 157) + '...' : head) + '?',
        rule: 'YES if the company or the exchange confirms it was met by ' + c.date + '. NO if a failure, delisting or hearing notice follows instead.',
        resolveBy: addDays(c.date, 7),
        category: 'Regulatory',
      });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 14);
}

function deskAsOf(records) {
  let day = '';
  for (const r of records) {
    const d = String(r.lastResearched || '').slice(0, 10);
    if (d > day) day = d;
  }
  return day || null;
}

// --- markdown --------------------------------------------------------------
function md(text) { return String(text).replace(/\|/g, '\\|'); }

function renderMarkdown() {
  const lines = [];
  const all = [];
  K.SECTIONS.forEach((sec) => sec.items.forEach((it) => all.push({ sec: sec, it: it })));
  lines.push('# What we know about metacognition', '');
  lines.push('_Generated from `metacog/knowledge.js` by `node bin/metacog.js build`; edit that file, not this one. Evidence checked ' + K.CHECKED + '. The same list is the Learn tab of the Metacognition Lab (`metacog/lab.html`)._', '');
  K.INTRO.forEach((p) => lines.push(p, ''));
  lines.push('## The list at a glance', '');
  lines.push('| # | Finding | Grade | Trained by |', '|---|---|---|---|');
  all.forEach((x, i) => lines.push('| ' + (i + 1) + ' | ' + md(x.it.claim) + ' | ' + x.it.grade + ' | ' + (x.it.tool ? K.TOOLS[x.it.tool] : '—') + ' |'));
  lines.push('', '## How the evidence is graded', '', '| Grade | Meaning |', '|---|---|');
  Object.keys(K.GRADES).forEach((g) => lines.push('| ' + g + ' | ' + md(K.GRADES[g]) + ' |'));
  lines.push('', '## The training loop', '');
  K.LOOP.forEach((p, i) => lines.push((i + 1) + '. ' + p));
  let n = 0;
  K.SECTIONS.forEach((sec) => {
    lines.push('', '## ' + sec.title);
    sec.items.forEach((it) => {
      n++;
      lines.push('', '### ' + n + '. ' + it.claim, '', '**Grade:** ' + it.grade + (it.tool ? ' · **Trained by:** ' + K.TOOLS[it.tool] : ''), '');
      lines.push(it.evidence, '', '**Against it:** ' + it.counter, '', '**For you:** ' + it.forYou, '');
      lines.push('Sources: ' + it.sources.map((s) => (s.url ? '[' + s.text + '](' + s.url + ')' : s.text)).join('; '));
    });
  });
  lines.push('', '## Limits of this list', '');
  K.LIMITS.forEach((p) => lines.push('- ' + p));
  lines.push('');
  return lines.join('\n');
}

// --- build -----------------------------------------------------------------
function cmdBuild() {
  const records = S.allTickers();
  const today = iso(new Date());
  const bank = B.deskFacts(records);
  const general = B.loadGeneral(B.GENERAL_FILE);
  const data = {
    builtAt: new Date().toISOString(),
    deskAsOf: deskAsOf(records),
    facts: bank.facts,
    deskSlots: records.length * B.FIELDS.length,
    general: general,
    suggestions: suggestions(records, today),
    tickers: records.filter((r) => r && r.ticker).map((r) => ({ t: r.ticker, n: r.name || r.ticker }))
      .sort((a, b) => a.t.localeCompare(b.t)),
    knowledge: { GRADES: K.GRADES, TOOLS: K.TOOLS, SECTIONS: K.SECTIONS, INTRO: K.INTRO, LIMITS: K.LIMITS, LOOP: K.LOOP, CHECKED: K.CHECKED },
  };
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  const engine = fs.readFileSync(ENGINE, 'utf8');
  if (/<\/script/i.test(engine)) throw new Error('engine source contains </script>');
  const tpl = fs.readFileSync(TEMPLATE, 'utf8');
  if (tpl.indexOf('/*__ENGINE__*/') === -1 || tpl.indexOf('/*__DATA__*/null') === -1) throw new Error('template placeholders missing');
  const html = tpl.replace('/*__ENGINE__*/', () => engine).replace('/*__DATA__*/null', () => json);
  fs.writeFileSync(OUT_HTML, html);
  fs.writeFileSync(OUT_MD, renderMarkdown());
  const items = K.SECTIONS.reduce((n, s) => n + s.items.length, 0);
  console.log('metacog/lab.html: ' + bank.facts.length + ' desk facts, ' + general.length + ' history items, ' +
    data.suggestions.length + ' suggestions, ' + items + ' findings (' + Math.round(html.length / 1024) + ' KB)');
  console.log('metacog/WHAT-WE-KNOW.md: ' + items + ' findings');
}

// --- bank audit ------------------------------------------------------------
function cmdBank() {
  const records = S.allTickers();
  const bank = B.deskFacts(records);
  const by = B.summarize(bank);
  if (args.indexOf('--json') !== -1) { console.log(JSON.stringify({ usable: by, rejected: bank.rejected }, null, 2)); return; }
  const slots = records.length * B.FIELDS.length;
  console.log('Desk answer key: ' + bank.facts.length + ' usable facts from ' + slots + ' field slots (' + pct(bank.facts.length / slots) + ')');
  console.log('A fact is used only with a value, a date and a source, no conflict on file naming its field, and no caveat note.\n');
  for (const F of B.FIELDS) {
    const rej = bank.rejected[F.key] || {};
    const why = Object.keys(rej).sort((a, b) => rej[b] - rej[a]).map((k) => k + ' ' + rej[k]).join(', ');
    console.log('  ' + F.label.padEnd(32) + String(by[F.key] || 0).padStart(4) + ' usable   rejected: ' + (why || 'none'));
  }
  const approx = bank.facts.filter((f) => f.approx).length;
  if (approx) console.log('\n  ' + approx + ' usable fact(s) are approximate (rebuilt from the old dashboard and not rewritten since).');
  console.log('\nGeneral bank: ' + B.loadGeneral(B.GENERAL_FILE).length + ' items');
}

// --- score -----------------------------------------------------------------
// A record is either the Lab's own export ({ forecasts, sessions }) or a folder
// of one-file-per-document JSON, as a Claude session's ArtifactData read with
// out_dir writes it (…/lab/forecasts/<id>.json, …/lab/sessions/<id>.json).
function loadRecord(target) {
  if (!fs.statSync(target).isDirectory()) return JSON.parse(fs.readFileSync(target, 'utf8'));
  const rec = { forecasts: [], sessions: [] };
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return walk(full);
    const kind = path.basename(dir);
    if (!e.name.endsWith('.json') || (kind !== 'forecasts' && kind !== 'sessions')) return;
    const doc = JSON.parse(fs.readFileSync(full, 'utf8'));
    const body = doc && doc.data && typeof doc.data === 'object' ? Object.assign({ id: doc.id }, doc.data) : doc;
    rec[kind].push(Object.assign({ id: path.basename(e.name, '.json') }, body));
  });
  walk(target);
  return rec;
}

function cmdScore() {
  const file = args[1];
  if (!file) { console.error('usage: metacog.js score <export.json | folder of per-document JSON>'); process.exit(1); }
  const rec = loadRecord(file);
  const s = M.summarizeRecord(rec, { today: flag('today', iso(new Date())) });
  const c = s.counts;
  console.log('Forecasts: ' + c.forecasts + ' (' + c.resolved + ' resolved, ' + c.open + ' open, ' + c.due + ' due, ' + c.voided + ' void)   Drill sessions: ' + c.sessions + '\n');
  s.verdict.forEach((l) => console.log('  ' + l));
  const j = s.journal;
  if (j.n) {
    console.log('\nJournal: Brier ' + j.brier.toFixed(3) + ' (always-50% scores 0.250)   log score ' + j.logBits.toFixed(2) + ' bits/forecast');
    console.log('  reliability ' + j.reliability.toFixed(4) + '   resolution ' + j.resolution.toFixed(4) + '   uncertainty ' + j.uncertainty.toFixed(4));
    console.log('  stated → happened:');
    j.bins.forEach((b) => console.log('    ' + pct(b.meanP).padStart(5) + ' → ' + pct(b.observed).padStart(5) + '   n=' + String(b.n).padEnd(4) + ' 95% CI ' + pct(b.lo) + '–' + pct(b.hi)));
    const d = j.directional;
    if (d.n) {
      console.log('  Directional hit rate ' + pct(d.hitRate) + ' over ' + d.n + ' calls (95% CI ' + pct(d.hitCI[0]) + '–' + pct(d.hitCI[1]) + '): ' +
        (d.hitCI[0] > 0.5 ? 'excludes 50%, so on direction alone, before costs, it beats a coin flip.' : 'includes 50%, so on direction alone it cannot be told apart from a coin flip.'));
      if (s.callsNeeded) console.log('  Planning: if your true rate is ' + pct(d.hitRate) + ', detecting it reliably takes about ' + s.callsNeeded + ' independent calls.');
    }
  }
  if (s.byCategory.length) {
    console.log('\nBy category:');
    s.byCategory.forEach((g) => console.log('  ' + g.category.padEnd(16) + 'n=' + String(g.n).padEnd(4) + ' Brier ' + g.brier.toFixed(3) + '   stated ' + pct(g.meanConfidence) + ' vs hit ' + pct(g.hitRate)));
  }
  const rr = s.rightReasons;
  if (rr.judged) console.log('\nRight for the stated reason: ' + rr.yes + ' of ' + rr.judged + ' judged correct calls (' + rr.partly + ' partly, ' + rr.no + ' no)');
  ['desk', 'general'].forEach((bank) => {
    const iv = s.intervals[bank], tc = s.twoChoice[bank];
    const name = bank === 'desk' ? 'Watchlist' : 'History';
    if (iv.n) console.log('\n' + name + ' intervals: ' + iv.hits + '/' + iv.n + ' inside (' + pct(iv.hitRate) + ', CI ' + pct(iv.hitCI[0]) + '–' + pct(iv.hitCI[1]) + ') at mean stated ' + pct(iv.meanLevel) + '   overprecision ' + (iv.overprecision.mean * 100).toFixed(0) + ' pts');
    if (tc.n) console.log(name + ' two-choice: ' + pct(tc.accuracy) + ' right at mean confidence ' + pct(tc.meanConfidence) + '   overconfidence ' + (tc.overconfidence.mean * 100).toFixed(0) + ' pts   sensitivity AUC ' + (Number.isFinite(tc.sensitivity.auc) ? tc.sensitivity.auc.toFixed(2) : '—'));
  });
}

function cmdPower() {
  const rates = args.slice(1).map(Number).filter((x) => x > 0.5 && x < 1);
  (rates.length ? rates : [0.52, 0.55, 0.6, 0.65, 0.7]).forEach((p) => {
    console.log('  hit rate ' + pct(p).padStart(4) + ' → ' + String(M.callsNeeded(p)).padStart(5) + ' independent calls (one-sided α 0.05, power 0.8)');
  });
}

function cmdKelly() {
  const stated = Number(flag('stated', 0.6)), truth = Number(flag('true', 0.55)), odds = Number(flag('odds', 1));
  const c = M.miscalibrationCost(stated, truth, odds);
  console.log('Believing ' + pct(stated) + ' when the truth is ' + pct(truth) + ' at ' + odds + ':1');
  console.log('  you stake ' + pct(c.fStated, 1) + ' (Kelly for the truth is ' + pct(c.fTrue, 1) + ', ' + (Number.isFinite(c.ratio) ? c.ratio.toFixed(2) + 'x' : 'no edge') + ')');
  console.log('  growth per bet: ' + (c.growthIfSizedRight * 100).toFixed(3) + '% sized right, ' + (c.growthAsSized * 100).toFixed(3) + '% as sized');
}

const COMMANDS = { build: cmdBuild, bank: cmdBank, score: cmdScore, power: cmdPower, kelly: cmdKelly };
if (!COMMANDS[cmd]) {
  console.error('usage: node bin/metacog.js build | bank [--json] | score <export.json> | power [rates...] | kelly --stated p --true p [--odds b]');
  process.exit(1);
}
COMMANDS[cmd]();
