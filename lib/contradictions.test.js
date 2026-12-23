'use strict';
// Run: node lib/contradictions.test.js
const assert = require('assert');
const X = require('./contradictions');
const S = require('./state');
const M = require('./singularity');

let pass = 0;
const check = (name, fn) => { fn(); pass++; console.log('  ok  ' + name); };

const record = (over) => Object.assign({
  ticker: 'AAA', conflicts: [],
  fundamentals: { growth: { metric: 'revenue YoY', period: 'Q3', pct: 40 } },
  catalysts: [{ date: '2026-11-01', headline: 'Signs $1,200M contract', impact: 'capex $50B, free cash flow -$20B', source: 'see https://example.com/a; other' }],
}, over);
const cited = (over) => Object.assign({ ticker: 'AAA', date: '2026-11-01', match: '$1,200M contract', text: 'AAA signs a $1,200M contract' }, over);
const config = (fact) => ({
  chain: ['AAA'], maxAgeDays: 120,
  outsideMoney: { ticker: 'AAA', date: '2026-11-01', match: 'contract', capex: 50, shortfall: 20, text: 'capex $50B, short $20B' },
  contradictions: [{ id: 'promise', name: 'P',
    thesis: { label: 't', facts: [{ ticker: 'AAA', live: 'growth', over: 0, text: 'AAA revenue {pct} YoY' }] },
    antithesis: { label: 'a', facts: [fact] } }],
});
const read = (fact, rec, today) => X.evaluate(config(fact), [record(rec)], today || '2026-12-01');

check('two standing poles make an open contradiction, with its source', () => {
  const r = read(cited());
  assert.deepStrictEqual(r.open, ['promise']);
  assert.deepStrictEqual(r.problems, []);
  assert.strictEqual(r.items[0].thesis.facts[0].text, 'AAA revenue +40% YoY');
  assert.strictEqual(r.items[0].antithesis.facts[0].source, 'https://example.com/a');
});

check('a figure the catalyst does not contain drops the fact', () => {
  const r = read(cited({ text: 'AAA signs a $1,300M contract' }));
  assert.deepStrictEqual(r.open, []);
  assert.ok(/figure 1300 is not in the cited catalyst/.test(r.problems[0]), r.problems[0]);
});

check('a fact with no dated catalyst behind it is dropped', () => {
  assert.ok(/no catalyst dated 2026-11-02/.test(read(cited({ date: '2026-11-02' })).problems[0]));
  assert.ok(/not on the watchlist/.test(read(cited({ ticker: 'ZZZ' })).problems[0]));
});

check('an old fact lapses and the contradiction goes slack', () => {
  assert.deepStrictEqual(read(cited(), {}, '2027-03-01').open, ['promise']); // day 120
  const r = read(cited(), {}, '2027-03-02');
  assert.deepStrictEqual(r.open, []);
  assert.strictEqual(r.items[0].antithesis.facts[0].holds, false);
  assert.deepStrictEqual(r.problems, []); // lapsing is normal, not an error
});

check('a live fact follows the fundamentals', () => {
  const shrinking = { fundamentals: { growth: { metric: 'revenue YoY', period: 'Q3', pct: -5 } } };
  assert.deepStrictEqual(read(cited(), shrinking).open, []);
});

check('the anchors are read from file, and left empty when there is nothing to read', () => {
  const a = read(cited()).anchor;
  assert.strictEqual(a.growthPct, 40);
  assert.strictEqual(a.outsideShare, 0.4);
  const none = read(cited(), { catalysts: [], fundamentals: {} }).anchor;
  assert.strictEqual(none.growthPct, null);
  assert.strictEqual(none.outsideShare, null);
});

check('every fact in ai-chain.json resolves against the records on file', () => {
  const c = S.loadAiChain();
  assert.deepStrictEqual(c.contradictions.map((i) => i.id), M.IDS);
  // Dated to the newest cited fact, so this checks sourcing and not the calendar.
  const dates = [];
  c.contradictions.forEach((i) => [i.thesis, i.antithesis].forEach((p) => p.facts.forEach((f) => { if (f.date) dates.push(f.date); })));
  assert.deepStrictEqual(X.evaluate(c, S.allTickers(), dates.sort().pop()).problems, []);
});

console.log('\n' + pass + ' checks passed');
