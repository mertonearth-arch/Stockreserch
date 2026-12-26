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
  catalysts: [
    { date: '2026-11-01', headline: 'Signs $1,200M contract', impact: 'capex $50B, free cash flow -$20B', source: 'see https://example.com/a; other' },
    { date: '2026-11-11', headline: 'Q3: revenue $2.0B, +40% YoY' },
  ],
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

check('tension is the freshness of the weaker side, and sinks day by day', () => {
  const at = (today) => read(cited(), {}, today).items[0];
  // 121 days from full to nothing: the citation is 30 days old, the live figure 20.
  assert.strictEqual(at('2026-12-01').tension, 1 - 30 / 121);
  assert.strictEqual(at('2026-12-01').weaker, 'a');
  assert.strictEqual(at('2026-12-01').thesis.fresh, 1 - 20 / 121);
  assert.ok(at('2027-01-01').tension < at('2026-12-01').tension);
  assert.ok(at('2027-03-01').tension > 0);
  assert.strictEqual(at('2027-03-02').tension, 0);
});

check('a fresher catalyst raises the tension, a dropped fact lowers it', () => {
  const newer = { catalysts: record().catalysts.concat({ date: '2026-11-30', headline: 'Signs $1,200M contract again' }) };
  assert.ok(read(cited({ date: '2026-11-30' }), newer).items[0].tension > read(cited()).items[0].tension);
  const c = config(cited());
  c.contradictions[0].antithesis.facts.push(cited({ date: '2026-11-02' }));
  assert.strictEqual(X.evaluate(c, [record()], '2026-12-01').items[0].tension, (1 - 30 / 121) / 2);
});

check('a live figure is dated by a catalyst that states exactly it', () => {
  const dated = (headline) => read(cited(), { catalysts: [record().catalysts[0], { date: '2026-11-20', headline: headline }] });
  assert.strictEqual(dated('revenue +40% YoY').items[0].thesis.facts[0].when, '2026-11-20');
  assert.strictEqual(dated('revenue +40.3% YoY').items[0].thesis.facts[0].when, '2026-11-20', 'same figure, more decimals');
  assert.strictEqual(dated('revenue +40.6% YoY').items[0].thesis.fresh, 0.5, 'rounds to another figure');
  ['revenue +140% YoY', 'revenue +3.40% YoY', 'margin 40%'].forEach((h) => {
    const r = dated(h);
    assert.strictEqual(r.items[0].thesis.fresh, 0.5, h);
    assert.ok(/counted as half fresh/.test(r.problems[0]), h);
  });
});

check('a source that says it was not verified is flagged', () => {
  const cat = (source) => ({ catalysts: [Object.assign({}, record().catalysts[0], { source: source }), record().catalysts[1]] });
  const flag = (source) => read(cited(), cat(source)).items[0].antithesis.facts[0].unverified;
  assert.strictEqual(flag('https://example.com/a; not independently verified against the release'), true);
  assert.strictEqual(flag('https://example.com/a'), false);
});

check('outside money above what the model can take is reported', () => {
  const c = config(cited());
  c.outsideMoney = Object.assign({}, c.outsideMoney, { capex: 20, shortfall: 50 });
  assert.ok(X.evaluate(c, [record()], '2026-12-01').problems.some((p) => /above 95%/.test(p)));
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
