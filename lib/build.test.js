'use strict';
// Builds the dashboard from the real data and checks that the page is whole.
// It does not check that any figure is right. Run: node lib/build.test.js
const assert = require('assert');
const cp = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');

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
};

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
