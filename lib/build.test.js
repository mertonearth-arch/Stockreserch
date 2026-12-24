'use strict';
// Builds the dashboard from the real data and checks that the page is whole and
// that no figure on it is impossible. A figure can still be possible and wrong.
// Run: node lib/build.test.js
const assert = require('assert');
const cp = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const C = require('./cadence');

let pass = 0;
const check = (name, fn) => { fn(); pass++; console.log('  ok  ' + name); };

// Everything runs on a copy: `build` overwrites dashboard.html, and running the
// tests must not change a file that the next pass commits.
const ROOT = path.resolve(__dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cadence-desk-'));
process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
['bin', 'lib', 'data', 'runs', 'sectors.json', 'watchlist.json'].forEach((p) => {
  fs.cpSync(path.join(ROOT, p), path.join(tmp, p), { recursive: true });
});
const research = (...args) => {
  const r = cp.spawnSync(process.execPath, [path.join(tmp, 'bin', 'research.js')].concat(args), { encoding: 'utf8' });
  assert.strictEqual(r.status, 0, '"research.js ' + args.join(' ') + '" crashed:\n' + r.stderr);
};
const recordFile = (name) => path.join(tmp, 'data', name);
const readRecord = (name) => {
  try { return JSON.parse(fs.readFileSync(recordFile(name), 'utf8')); }
  catch (e) { throw new Error('data/' + name + ': ' + e.message); }
};

// Made-up names among the real ones: one only just added, with no figures, price
// or catalysts; one archived; and one with text that once broke the page.
const MADE_UP = {
  'TEST-NEW': {},
  'TEST-ARCHIVED': { tier: 'archived' },
  'TEST-ODD': { catalysts: [{ date: '2026-11-09/2026-11-11', headline: 'Raised US$"1M" at $$2 a share' }] },
  'TEST-PRICED': { price: { last: 12.5, changePct: -3, asOf: '2026-08-14' },
    history: [{ date: '2026-08-14', run: 'pm', quiet: true, changes: ['cash updated'], tier: 'daily', from: 'daily' }] },
  'TEST-UNDATED': { price: { last: 12.5 } },
};

// What a figure can be: a percentage for short interest, whole dollars and shares
// for the rest, so one given in millions is too small. Wide on purpose, because a
// figure that is only unusual must not stop the page from being published.
const between = (low, high) => (n) => n >= low && n <= high;
const POSSIBLE = {
  shortInterest: between(0, 200),
  marketCap: between(1e4, 1e13),
  float: between(1e4, 1e11),
  sharesOutstanding: between(1e4, 1e11),
  cash: (n) => n === 0 || between(1e4, 1e13)(n),
  debt: (n) => n === 0 || between(1e3, 1e13)(n),
};
function impossible(rec) {
  const found = [];
  const test = (what, v, ok) => {
    if (v !== null && v !== undefined && !(typeof v === 'number' && ok(v))) found.push(rec.ticker + ' ' + what + ': ' + v);
  };
  const f = rec.fundamentals || {};
  Object.keys(POSSIBLE).forEach((k) => {
    const v = f[k] && typeof f[k] === 'object' ? f[k].value : f[k];
    test(k, v, POSSIBLE[k]);
  });
  const px = rec.price || {};
  test('price', px.last, (n) => n > 0);
  test('session move', px.changePct, (n) => n > -100);
  // The engine keeps the latest price, so a date ahead would hold out against real ones.
  const day = C.daySpan(px.asOf);
  if (day && rec.lastPass && day.first > rec.lastPass.date) found.push(rec.ticker + ' price dated after the pass: ' + px.asOf);
  return found;
}

let records;
let page;

check('every record in data/ can be read', () => {
  records = fs.readdirSync(path.join(tmp, 'data')).filter((f) => f.endsWith('.json')).map(readRecord);
  assert.ok(records.length > 0, 'data/ is empty');
});

check('the dashboard builds without crashing', () => {
  research('add', Object.keys(MADE_UP).join(','));
  Object.keys(MADE_UP).forEach((t) => {
    const rec = Object.assign(readRecord(t + '.json'), MADE_UP[t]);
    fs.writeFileSync(recordFile(t + '.json'), JSON.stringify(rec));
    records.push(rec);
  });
  research('build');
  page = fs.readFileSync(path.join(tmp, 'dashboard.html'), 'utf8');
});

check('every name is on the page exactly once', () => {
  const find = (html, re) => Array.from(html.matchAll(re), (m) => m[1]).sort();
  const tickers = (archived) => records.filter((r) => (r.tier === 'archived') === archived).map((r) => r.ticker).sort();
  const archive = (page.match(/<p class="archived-list">(.*?)<\/p>/) || ['', ''])[1];
  assert.deepStrictEqual(find(page, /data-ticker="([^"]*)"/g), tickers(false));
  assert.deepStrictEqual(find(archive, /class="dtk">([^<]*)</g), tickers(true));
});

check('the panels above the list are there', () => {
  ['delta', 'heat'].forEach((id) => assert.ok(page.includes('id="' + id + '"'), 'panel "' + id + '" is missing'));
});

check('every price has its date next to it', () => {
  const cell = (r) => page.split('data-ticker="' + r.ticker + '"')[1].match(/<span class="c-px">(.*?)<span class="c-stats">/)[1];
  const priced = records.filter((r) => r.tier !== 'archived' && r.price && typeof r.price.last === 'number');
  const undated = priced.filter((r) => !/>(\d{4}-\d{2}(-\d{2})?|no date)</.test(cell(r)));
  assert.deepStrictEqual(undated.map((r) => r.ticker), []);
  const text = (t) => cell({ ticker: t }).replace(/<[^>]*>/g, ' ').trim().replace(/\s+/g, ' ');
  assert.strictEqual(text('TEST-PRICED'), '12.50 -3.0% 2026-08-14');
  assert.strictEqual(text('TEST-UNDATED'), '12.50 no date');
});

// A quiet pass can still have saved a figure or an old event.
check('a quiet pass says what it saved', () => {
  const details = page.split('data-ticker="TEST-PRICED"')[1].split('data-ticker="')[0];
  assert.ok(details.includes('nothing new &middot; cash updated<'), 'a figure was changed without the page saying so');
});

// Regression: 17 names had a share count saved as short interest, which is shown as
// a percentage, so the page read "333700000.0%".
check('no figure is impossible', () => {
  const wrong = { ticker: 'X', lastPass: { date: '2026-08-28' }, price: { last: 0, changePct: -100, asOf: '2027-08-28' },
    fundamentals: { shortInterest: { value: 333700000 }, marketCap: { value: 4.52 }, float: 1e12, cash: { value: '1B' }, debt: { value: 382 } } };
  assert.strictEqual(impossible(wrong).length, 8, 'this check no longer notices a wrong figure');
  assert.deepStrictEqual(records.flatMap(impossible), []);
});

// Regression: a catalyst dated with a range got the age "NaNmo", a filing saved
// as an object instead of text read "[object Object]", and a dollar sign before
// a quote put "{{GROUPS}}" in the middle of the headline.
check('no broken values, and headlines come out as written', () => {
  const broken = Array.from(page.matchAll(/\bNaN|>[+-]?(undefined|null)\b|\[object Object\]|\{\{/g), (m) => {
    const row = Array.from(page.slice(0, m.index).matchAll(/data-ticker="([^"]*)"/g)).pop();
    return (row ? row[1] : 'above the list') + ': ' + page.slice(Math.max(0, m.index - 60), m.index + 20);
  });
  assert.deepStrictEqual(broken, []);
  assert.ok(page.includes('Raised US$&quot;1M&quot; at $$2 a share'), 'a headline with dollar signs was changed');
});

check('the script on the page is valid JavaScript', () => {
  const scripts = Array.from(page.matchAll(/<script>(.*?)<\/script>/gs), (m) => m[1]);
  assert.ok(scripts.length > 0, 'no script found');
  scripts.forEach((code) => new vm.Script(code));
});

console.log('\n' + pass + ' checks passed');
