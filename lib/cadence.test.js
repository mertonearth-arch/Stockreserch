'use strict';
// Minimal assertions for the tier ladder. Run: node lib/cadence.test.js
const assert = require('assert');
const c = require('./cadence');

// Pin passes to a known trading day: the holiday guard deliberately refuses to
// bank a quiet pass on a day with no session, and the suite must not depend on
// whatever weekday it happens to be run. Offset every other date from this one
// too: earnings set from Date.now() left the pin window on 2026-09-07.
const TRADING = '2026-08-28';

let pass = 0;
const check = (name, fn) => { fn(); pass++; console.log('  ok  ' + name); };

check('new ticker starts daily and is due immediately', () => {
  const r = c.newRecord('TEST');
  assert.strictEqual(r.tier, 'daily');
  assert.strictEqual(c.isDue(r, { run: 'pm', today: TRADING }).due, true);
});

check('three quiet full passes demote daily -> weekly', () => {
  let r = c.newRecord('QUIET');
  for (let i = 0; i < 3; i++) r = c.applyPass(r, { fundamentals: {} }, { run: 'pm', today: TRADING }).record;
  assert.strictEqual(r.tier, 'weekly');
  assert.strictEqual(r.quietRuns, 0);
});

check('nine quiet full passes walk daily -> weekly -> monthly -> archived', () => {
  let r = c.newRecord('DEAD');
  const seen = [];
  for (let i = 0; i < 9; i++) { r = c.applyPass(r, { fundamentals: {} }, { run: 'pm', today: TRADING }).record; seen.push(r.tier); }
  assert.deepStrictEqual(seen, ['daily', 'daily', 'weekly', 'weekly', 'weekly', 'monthly', 'monthly', 'monthly', 'archived']);
});

check('a new catalyst promotes straight back to daily', () => {
  let r = c.newRecord('WAKE');
  for (let i = 0; i < 6; i++) r = c.applyPass(r, { fundamentals: {} }, { run: 'pm', today: TRADING }).record;
  assert.strictEqual(r.tier, 'monthly');
  const today = TRADING;
  const out = c.applyPass(r, { catalysts: [{ date: today, headline: 'Signs $40M contract', type: 'contract' }] }, { run: 'pm', today: TRADING });
  assert.strictEqual(out.record.tier, 'daily');
  assert.strictEqual(out.quiet, false);
  assert.strictEqual(out.record.quietRuns, 0);
});

check('an AM delta pass never demotes', () => {
  let r = c.newRecord('AMONLY');
  for (let i = 0; i < 20; i++) r = c.applyPass(r, { fundamentals: {} }, { run: 'am', today: TRADING }).record;
  assert.strictEqual(r.tier, 'daily');
  assert.strictEqual(r.quietRuns, 0);
});

check('upcoming earnings pin a monthly ticker to the due list', () => {
  let r = c.newRecord('EARN');
  for (let i = 0; i < 6; i++) r = c.applyPass(r, { fundamentals: {} }, { run: 'pm', today: TRADING }).record;
  assert.strictEqual(r.tier, 'monthly');
  const soon = new Date(Date.parse(TRADING) + 5 * 86400000).toISOString().slice(0, 10);
  r.fundamentals.nextEarnings = { date: soon, confirmed: true };
  const d = c.isDue(r, { run: 'pm', today: TRADING });
  assert.strictEqual(d.due, true);
  assert.ok(d.reasons.some((x) => x.indexOf('earnings') === 0), 'earnings reason present');
});

check('weekly ticker is not due 3 days after its last pass', () => {
  const back = (n) => new Date(Date.parse(TRADING + 'T12:00:00Z') - n * 86400000).toISOString();
  const r = c.newRecord('WEEKLY');
  r.tier = 'weekly';
  r.lastResearched = back(3);
  assert.strictEqual(c.isDue(r, { run: 'pm', today: TRADING }).due, false);
  r.lastResearched = back(8);
  assert.strictEqual(c.isDue(r, { run: 'pm', today: TRADING }).due, true);
});

check('an 8%+ session move counts as an event, 4% does not', () => {
  const r = c.newRecord('MOVE');
  assert.strictEqual(c.classifyPass(r, { price: { changePct: 12.4 } }).quiet, false);
  assert.strictEqual(c.classifyPass(r, { price: { changePct: 4.1 } }).quiet, true);
});

check('re-reporting the same catalyst is quiet, not a new event', () => {
  let r = c.newRecord('DUPE');
  const cat = [{ date: '2026-08-20', headline: 'Same old news', type: 'pr' }];
  r = c.applyPass(r, { catalysts: cat }, { run: 'pm', today: TRADING }).record;
  assert.strictEqual(r.catalysts.length, 1);
  const second = c.applyPass(r, { catalysts: cat }, { run: 'pm', today: TRADING });
  assert.strictEqual(second.quiet, true);
  assert.strictEqual(second.record.catalysts.length, 1);
});

// Regression: on 2026-08-31 a light AM pass emitted empty conflicts/filings
// arrays as boilerplate and erased five researched conflicts and a pending
// filing across eight tickers. A delta pass must only ever add.
check('an AM pass cannot erase conflicts or filings it never investigated', () => {
  const r = c.newRecord('DELTA');
  r.conflicts = ['Move size: +34% per one source, +14.75% on the close'];
  r.pendingFilings = ['Private placement — closing 2026-08-31'];

  const out = c.applyPass(r, { conflicts: [], pendingFilings: [] }, { run: 'am', today: TRADING });
  assert.deepStrictEqual(out.record.conflicts, r.conflicts, 'conflicts survive an AM pass');
  assert.deepStrictEqual(out.record.pendingFilings, r.pendingFilings, 'filings survive an AM pass');
  assert.ok(!out.changes.some((x) => x.indexOf('conflict') !== -1), 'no phantom "conflict resolved"');

  // Omitting the fields entirely must also be safe.
  const out2 = c.applyPass(r, { fundamentals: {} }, { run: 'am', today: TRADING });
  assert.deepStrictEqual(out2.record.conflicts, r.conflicts);
  assert.deepStrictEqual(out2.record.pendingFilings, r.pendingFilings);
});

check('an AM pass can still ADD a conflict or filing', () => {
  const r = c.newRecord('ADDING');
  r.conflicts = ['old one'];
  const out = c.applyPass(r, { conflicts: ['old one', 'new one'], pendingFilings: ['8-K'] },
    { run: 'am', today: TRADING });
  assert.deepStrictEqual(out.record.conflicts, ['old one', 'new one']);
  assert.deepStrictEqual(out.record.pendingFilings, ['8-K']);
});

check('a full PM pass CAN clear a genuinely resolved conflict', () => {
  const r = c.newRecord('RESOLVED');
  r.conflicts = ['beat and raise but sold off, unexplained'];
  const out = c.applyPass(r, { conflicts: [] }, { run: 'pm', today: TRADING });
  assert.deepStrictEqual(out.record.conflicts, []);
  assert.ok(out.changes.indexOf('conflict resolved') !== -1);
});

check('archived tickers stay off the due list until something wakes them', () => {
  const r = c.newRecord('GONE');
  r.tier = 'archived';
  r.lastResearched = new Date(Date.parse(TRADING) - 400 * 86400000).toISOString();
  assert.strictEqual(c.isDue(r, { run: 'pm', today: TRADING }).due, false);
  assert.strictEqual(c.isDue(r, { run: 'pm', today: TRADING, moversToday: ['GONE'] }).due, true);
});

// What counts as new. On 2026-12-23 all 24 weekly names went back to daily, most of
// them because a pass had found old news again and worded it differently.
const day = (n) => new Date(Date.parse(TRADING) + n * 86400000).toISOString().slice(0, 10);
// A weekly name whose last full look was a week ago, with a glance by an AM pass since.
const known = (extra) => Object.assign(c.newRecord('KNOWN'), {
  tier: 'weekly',
  history: [{ date: day(-1), run: 'am' }, { date: day(-7), run: 'pm' }],
  catalysts: [{ date: day(-20), headline: 'Signs $40M contract' }],
}, extra);
const look = (rec, result) => c.applyPass(rec, result, { run: 'pm', today: TRADING });
const event = (date, headline) => ({ catalysts: [{ date: date, headline: headline || 'Something happened' }] });

check('old news in new words is saved, but does not count as new', () => {
  const out = look(known({ fundamentals: { cash: { value: 100 } }, conflicts: ['Two dates for Q2'] }), Object.assign(
    event(day(-20), 'Contract worth $40M signed'), { fundamentals: { cash: { value: 101 } }, conflicts: ['Q2 has two dates'] }));
  assert.deepStrictEqual(out.changes, ['1 older or scheduled catalyst(s)', 'cash updated', 'conflicts updated']);
  assert.strictEqual(out.quiet, true);
  assert.strictEqual(out.record.tier, 'weekly');
  assert.strictEqual(out.record.quietRuns, 1);
  assert.strictEqual(out.record.catalysts.length, 2);
  assert.strictEqual(out.record.fundamentals.cash.value, 101);
  assert.deepStrictEqual(out.record.conflicts, ['Q2 has two dates']);
});

check('anything dated since the last full pass is new, AM passes aside', () => {
  // Another event from the same day is on file, so this one cannot pass as missed instead.
  const beside = (date) => look(known(event(date, 'Something else')), event(date)).quiet;
  assert.deepStrictEqual([-8, -7, -4, 0].map((n) => beside(day(n))), [true, false, false, false]);
  assert.strictEqual(look(known(), event(day(-7) + '/' + day(-6))).quiet, false, 'a range');
  assert.strictEqual(look(known(), event(TRADING.slice(0, 7))).quiet, false, 'this month');
  assert.strictEqual(look(known(), event('2026-07')).quiet, true, 'last month');
});

check('a recent event that earlier passes missed is new too', () => {
  assert.strictEqual(look(known(), event(day(-10))).quiet, false);
  assert.strictEqual(look(known({ catalysts: event(day(-9)).catalysts }), event(day(-10), 'Reworded')).quiet, true);
  assert.strictEqual(look(known(), event(day(-16))).quiet, true, 'too old');
});

check('on a first look everything is new', () => {
  assert.strictEqual(look(c.newRecord('FIRST'), event('2025-01-15')).quiet, false);
  assert.strictEqual(look(c.newRecord('FIRST'), { fundamentals: { cash: { value: 100 } } }).quiet, false);
});

check('a scheduled catalyst waits for its day and does not hide a fresh one', () => {
  const ahead = event(day(30), 'Trial readout');
  assert.strictEqual(look(known(), ahead).record.tier, 'weekly');
  assert.strictEqual(c.isDue(look(known(), ahead).record, { run: 'pm', today: day(30) }).reasons[0], 'fresh catalyst ' + day(30));
  const both = known({ catalysts: ahead.catalysts.concat(event(TRADING).catalysts) });
  assert.deepStrictEqual(c.promotionReasons(both, { today: TRADING }), ['fresh catalyst ' + TRADING]);
});

check('a big move counts while it is recent, not for as long as the price is on file', () => {
  const moved = (asOf) => ({ price: { last: 10, changePct: 12.4, asOf: asOf } });
  const pins = (asOf) => c.promotionReasons(known(moved(asOf)), { today: TRADING }).length;
  assert.deepStrictEqual([day(0), day(-4), day(-5), null, undefined].map(pins), [1, 1, 0, 0, 0]);
  assert.strictEqual(look(known(), moved(day(-3))).quiet, false);
  assert.strictEqual(look(known(), moved(day(-8))).quiet, true);
});

check('a filing counts once', () => {
  const filing = (text) => look(known({ pendingFilings: ['Proxy ' + day(-3)] }), { pendingFilings: [text] }).quiet;
  assert.strictEqual(filing('Proxy ' + day(-3)), true, 'already on file');
  assert.strictEqual(filing('Proxy ' + day(-30)), true, 'older than the last full pass');
  assert.strictEqual(filing('Proxy ' + day(-2)), false);
  assert.strictEqual(filing('Proxy, date not found'), false);
});

// Regression: on 2026-12-23 a pass put a price from 26 November over one from 16 December.
check('an older price never replaces a newer one', () => {
  const after = (onFile, found) => look(known({ price: onFile }), { price: found }).record.price.last;
  assert.strictEqual(after({ last: 65.55, asOf: day(-2) }, { last: 51.07, asOf: day(-20) }), 65.55);
  assert.strictEqual(after({ last: 65.55, asOf: day(-2) }, { last: 51.07, asOf: day(-2) }), 51.07, 'a correction');
  assert.strictEqual(after({ last: null, asOf: day(-2) }, { last: 51.07, asOf: day(-20) }), 51.07, 'nothing to protect');
  assert.strictEqual(after({ last: 65.55, asOf: day(365) }, { last: 51.07, asOf: day(-2) }), 51.07, 'a date ahead is wrong');
});

console.log('\n' + pass + ' checks passed');
