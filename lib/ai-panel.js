'use strict';
// The AI-loop panel: five contradictions read from the records on file, and a
// what-if simulation of the loop they sit in. Everything drawn here comes from
// lib/contradictions.js (facts) and lib/singularity.js (model). It writes
// nothing back and has no influence on tiers or cadence.

const fs = require('fs');
const path = require('path');
const X = require('./contradictions');
const M = require('./singularity');

const inline = (file) => fs.readFileSync(path.join(__dirname, file), 'utf8').replace(/<\/script/gi, '<\\/script');
// On the edge, where the outcome is undecided. One heir each: nothing is solved for
// good, only moved. Five eyes: one for each contradiction of today.
const START = { phi: 0.98, resolve: 0.25, heirs: 1, holder: M.HOLDER, eyes: 5, gaze: 'even', quicken: 0 };
const EYES = [1, 2, 3, 4, 5, 7, 10, 15, 20, 30, 50, 100, null]; // stops on the slider; null sees everything

const MAP_RUNS = 60;

const EXPLAIN = {
  alpha: 'capability gained from extra compute (elasticity)',
  beta: 'revenue gained from extra capability (elasticity)',
  lag: 'years before revenue catches up with capability',
  delta: 'share of compute that wears out per year',
  repay: 'share of outside money repaid per year',
  beliefHeal: 'years for belief to recover after a break',
  breakYears: 'years until a contradiction at half tension breaks, at today’s pace',
  spread: 'how unsure that is, drawn afresh for every history',
  cascade: 'most tension one break passes on, shared by the others',
  papered: 'tension left behind when a break is papered over',
  scar: 'how much harder it hits next time if papered over',
  groundGrowth: 'yearly growth of power, permits and grid',
  hit: 'size of the losses in a break',
  capYears: 'years the world waits after the break that caps building',
  capGrowth: 'yearly compute growth allowed under that cap',
  view: 'years to come into view, or to fade from it (the desk’s own 120 days)',
  years: 'years simulated',
};

function prepare(records, config, today) {
  const read = X.evaluate(config, records, today);
  const anchor = {
    growthPct: read.anchor.growthPct === null ? M.DEFAULT_ANCHOR.growthPct : read.anchor.growthPct,
    outsideShare: read.anchor.outsideShare === null ? M.DEFAULT_ANCHOR.outsideShare : read.anchor.outsideShare,
  };
  return { read: read, opts: { anchor: anchor, tension: read.tension } };
}

function factItem(f, esc) {
  const when = f.when ? '<time>' + esc(f.when) + '</time>' : '';
  const src = f.source
    ? '<a href="' + esc(f.source) + '" target="_blank" rel="noopener noreferrer">source</a>' : '';
  const flag = (f.disputed ? '<span class="ai-flag">sources disagree</span>' : '') +
    (f.unverified ? '<span class="ai-flag">not verified at the source</span>' : '') +
    (f.holds ? '' : '<span class="ai-flag">lapsed</span>');
  return '<li' + (f.holds ? '' : ' class="off"') + '><span class="dtk">' + esc(f.ticker) + '</span> ' + esc(f.text) +
    '<span class="ai-src">' + when + src + flag + '</span></li>';
}

function pole(p, esc) {
  return '<div class="ai-pole"><h4>' + esc(p.label) + '</h4><ul>' +
    (p.facts.length ? p.facts.map((f) => factItem(f, esc)).join('') : '<li class="off">Nothing on file supports this now.</li>') +
    '</ul></div>';
}

function render(input, esc) {
  const { read, opts } = prepare(input.records, input.config, input.today);
  read.problems.forEach((p) => console.warn('ai-chain: ' + p));

  const start = Object.assign({}, opts, START);
  const map = M.phaseMap(start, MAP_RUNS);
  const base = M.edge(start, 100);
  const sens = M.sensitivity(start, 100);
  const pct = (x) => Math.round(100 * x) + '%';
  const loopCloses = 1 - M.ASSUME.alpha * M.ASSUME.beta;

  const data = JSON.stringify({ map: map, mapRuns: MAP_RUNS, eyes: EYES, opts: opts, start: START, loopCloses: loopCloses,
    names: read.items.reduce((o, i) => { o[i.id] = i.name; return o; }, {}) }).replace(/</g, '\\u003c');

  const rows = read.items.map((i) =>
    '<article class="ai-con"><div class="ai-con-head"><h3>' + esc(i.name) + '</h3>' +
      '<span class="ai-state' + (i.open ? ' open' : '') + '">' + (i.open ? 'open' : 'slack') + '</span>' +
      '<div class="ai-ten"><b><i style="width:' + pct(i.tension) + '"></i></b><span>tension ' + pct(i.tension) + '</span></div>' +
      '<p>' + (i.open ? 'Set by its weaker side, “' + esc(i.weaker) + '”.' : 'Nothing recent on file holds up “' + esc(i.weaker) + '”, so it sleeps until another one leaves it as an heir.') + '</p>' +
      '<p>Charged by ' + esc(M.KINDS[i.id].charge) + '. When it breaks, <span data-hit="' + esc(i.id) + '">' + esc(M.KINDS[i.id].hit) + '</span>.</p>' +
      '<p class="ai-hold" data-hold="' + esc(i.id) + '"></p></div>' +
      pole(i.thesis, esc) + pole(i.antithesis, esc) + '</article>').join('');

  const shift = (v) => {
    const d = v - base;
    return Math.abs(d) < 0.015 ? 'no change' : v > 1.58 ? 'never crosses' : (d > 0 ? '+' : '−') + Math.abs(d).toFixed(2);
  };
  const assumptions = sens.map((s) => '<tr><td>' + esc(EXPLAIN[s.key]) + '</td><td class="n">' + s.value + '</td>' +
    '<td class="n">' + shift(s.low) + '</td><td class="n">' + shift(s.high) + '</td></tr>').join('');

  const phis = M.axis(M.GRID.phi), cols = phis.map((p, i) => i).filter((i) => i % 4 === 0);
  const mapTable = '<tr><th>Resolved</th>' + cols.map((i) => '<th class="n">φ ' + phis[i].toFixed(1) + '</th>').join('') + '</tr>' +
    M.axis(M.GRID.resolve).map((q, r) => '<tr><td>' + Math.round(q * 100) + '%</td>' +
      cols.map((i) => '<td class="n">' + map[r][i] + '%</td>').join('') + '</tr>').reverse().join('');

  const outside = read.anchor.outsideShare === null
    ? 'No usable figure on file, so the model assumes ' + Math.round(opts.anchor.outsideShare * 100) + '%.'
    : esc(read.anchor.outsideText) + ', so about ' + Math.round(opts.anchor.outsideShare * 100) + '% came from outside. One company stands in for the whole chain.' +
      (opts.anchor.outsideShare > 0.95 ? ' The model takes it as 95%.' : '');
  const growth = read.anchor.growthPct === null
    ? 'No usable figure on file, so the model assumes +' + opts.anchor.growthPct + '% a year.'
    : 'Median revenue growth across ' + read.anchor.names + ' names in the AI chain: +' + Math.round(read.anchor.growthPct) + '% a year.';

  return '<style>' + CSS + '</style>' +
  '<section class="panel ai" id="ai-loop">' +
    '<div class="panel-head"><h2>The AI loop and its contradictions</h2>' +
    '<p class="panel-sub">A what-if model, not a forecast. Capability earns revenue, revenue buys compute, compute builds capability. ' +
      'Five contradictions charge up while the loop runs, and then they break. One that is papered over comes back harder; one that is resolved may leave an heir. ' +
      'The horizon is where capability doubles faster than this desk can make its daily pass.</p></div>' +
    '<p class="ai-read" id="ai-read" aria-live="polite"></p>' +
    '<div class="ai-grid">' +
      '<div><h3>Where the horizon lies</h3>' +
        '<p class="ai-cap" id="ai-map-cap">Share of histories that cross it within ' + M.ASSUME.years + ' years, for every mix of the first two dials. Click to move.</p>' +
        '<svg id="ai-map" role="img" aria-label="Map of the share of simulated histories that cross the horizon. The sliders below set the same two values."></svg>' +
        '<div class="ai-scale"><span>0%</span><i></i><span>100% cross</span></div>' +
        '<label for="ai-phi">Self-building, φ <output id="ai-phi-o"></output><small>how much of each gain goes into making the next one</small></label>' +
        '<input type="range" id="ai-phi" min="' + M.GRID.phi[0] + '" max="' + M.GRID.phi[1] + '" step="0.01">' +
        '<label for="ai-res">Resolved <output id="ai-res-o"></output><small>share of the breaks in view that are resolved, not papered over</small></label>' +
        '<input type="range" id="ai-res" min="0" max="1" step="0.01">' +
        '<label for="ai-heirs">Heirs <output id="ai-heirs-o"></output><small>new contradictions opened by each one resolved: 0 is solved for good, 1 is moved, 2 is a hydra</small></label>' +
        '<input type="range" id="ai-heirs" min="0" max="2" step="0.1">' +
      '</div>' +
      '<div><h3>Histories at this setting</h3>' +
        '<p class="ai-cap">How long capability takes to double. Higher is faster. A sudden jump is a building cap lifting: the revenue that piled up under it buys compute all at once.</p>' +
        '<svg id="ai-paths" role="img" aria-label="Simulated histories: doubling time of capability over fifteen years, against the desk’s monthly, weekly and daily passes."></svg>' +
        '<div class="ai-key"><span><i class="k-one"></i>one history</span><span><i class="k-dot"></i>break, resolved</span><span><i class="k-dot hollow"></i>papered over</span>' +
          '<span><i class="k-bare"></i>no contradictions</span><button type="button" id="ai-next">Show another history</button></div>' +
        '<div class="ai-bar" id="ai-bar"></div><ul class="ai-out" id="ai-out"></ul>' +
        '<h3 class="ai-eye-h">The eyes on it</h3>' +
        '<p class="ai-cap">Only a contradiction in view can be resolved. One that nobody looks at fades from view in about ' + input.config.maxAgeDays + ' days, as facts do on this desk, and a new one takes as long to come into it.</p>' +
        '<div class="ai-eyes"><div>' +
          '<label for="ai-eyes">Eyes <output id="ai-eyes-o"></output><small>contradictions that can be kept in view at once</small></label>' +
          '<input type="range" id="ai-eyes" min="0" max="' + (EYES.length - 1) + '" step="1">' +
        '</div><div>' +
          '<label for="ai-quicken">Quickening <output id="ai-quicken-o"></output><small>how much of the loop’s speed-up the eyes get too</small></label>' +
          '<input type="range" id="ai-quicken" min="0" max="1" step="0.05">' +
        '</div><div class="ai-gaze"><label for="ai-gaze">With too few eyes, look first at</label><select id="ai-gaze">' +
          '<option value="even">all of them, a little each</option><option value="loudest">the one closest to breaking</option>' +
          '<option value="newest">the newest</option><option value="oldest">the oldest</option></select></div></div>' +
      '</div>' +
    '</div>' +
    '<h3 class="ai-h">The five contradictions, as they stand on file</h3>' +
    '<p class="ai-cap">Both sides are true at once. A fact lapses after ' + input.config.maxAgeDays + ' days, and a contradiction with an empty side goes slack. ' +
      'Tension is how fresh the weaker side is: 100% for news from today, nothing once it has lapsed. It sets how fast the contradiction loads in the simulation. ' +
      'The last line under each says what the simulation does with that kind gone, so that heirs are born as one of the others.</p>' +
    '<p class="ai-key-line" id="ai-key-line" aria-live="polite"></p>' +
    '<div class="ai-wait"><label for="ai-holder">Which break makes the world wait?</label><select id="ai-holder">' +
      read.items.map((i) => '<option value="' + esc(i.id) + '">' + esc(i.name) + '</option>').join('') + '</select>' +
      '<p>Four breaks are losses, and a loop that speeds up grows losses back. One is a wait, and waiting is never won back. ' +
      'Which one it is was chosen for the model, not found by it. Move it, and the power to hold the loop back moves with it.</p></div>' +
    '<div class="ai-cons">' + rows + '</div>' +
    '<details class="ai-more"><summary>What is observed, what is assumed</summary>' +
      '<div class="ai-more-grid"><div>' +
        '<h4>Observed</h4><p>' + growth + '</p><p>' + outside + '</p>' +
        '<p>The tension of each contradiction comes from the dates of its facts. It measures this file, not the world: a chain nobody looks at goes quiet here, whatever happens out there.</p>' +
        '<p>The sources themselves disagree in ' + read.sourceConflicts + ' places across the chain. Those are kept, not settled.</p>' +
        '<h4>Two thresholds</h4><p>If revenue followed capability at once, the loop would close on itself at φ ' + loopCloses.toFixed(1) +
          ' and run to infinity. Any delay at all, however short, moves that point to φ 1. Between the two, growth never becomes infinite, but it still outruns any fixed schedule of looking. The horizon can come without a singularity.</p><p>The map only looks ' + M.ASSUME.years + ' years ahead. With more years its edge moves left, as long as some breaks are resolved.</p>' +
        '<h4>The map as a table</h4><div class="scroll"><table class="mini">' + mapTable + '</table></div>' +
      '</div><div>' +
        '<h4>Assumed</h4><p>Today’s tensions are held for all ' + M.ASSUME.years + ' years, and an heir takes over the tension of the one it came from. Which kind it becomes is drawn blind.</p>' +
        '<p>None of the values below are measured. At ' + Math.round(START.resolve * 100) + '% resolved, one heir each and ' + START.eyes + ' eyes, half of all histories cross at φ ' + base.toFixed(2) +
          '. The last two columns show how far that point moves if the assumption is halved or raised by half.</p>' +
        '<div class="scroll"><table class="mini"><thead><tr><th>Assumption</th><th class="n">Value</th><th class="n">Halved</th><th class="n">Up by half</th></tr></thead><tbody>' + assumptions + '</tbody></table></div>' +
      '</div></div></details>' +
    '<div class="ai-tip" id="ai-tip" hidden></div>' +
  '</section>' +
  '<script>(function(){var module={exports:{}};\n' + inline('singularity.js') + '\nwindow.CadenceLoop=module.exports;})();</script>' +
  '<script>window.CadenceLoopData=' + data + ';</script>' +
  '<script>' + inline('ai-panel.client.js') + '</script>';
}

const CSS = `
.ai{position:relative}
.ai h3{font-size:15px;font-weight:600}
.ai .ai-h{margin-top:30px;font-size:17px}
.ai-cap{margin:3px 0 10px;font-size:12.5px;color:var(--ink-3);max-width:78ch}
.ai-read{font-family:var(--cond);font-size:21px;line-height:1.35;font-weight:500;margin:16px 0 20px;max-width:62ch;text-wrap:pretty;min-height:2.7em}
.ai-read b{font-weight:700}
.ai-grid{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:32px}
.ai svg{display:block;width:100%;overflow:visible}
.ai svg text{font-family:var(--sans);font-size:12px;fill:var(--ink-3)}
.ai svg text.strong{fill:var(--ink);font-weight:600}
#ai-map{height:270px;cursor:crosshair;touch-action:pan-y}
#ai-paths{height:330px;touch-action:pan-y}
.ai-scale{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--ink-3);margin:8px 0 14px}
.ai-scale i{width:110px;height:8px;border-radius:1px;background:linear-gradient(90deg,var(--surface-2),var(--accent));border:1px solid var(--line-soft)}
.ai label{display:block;font-weight:600;font-size:13px;margin-top:10px}
.ai label output{font-family:var(--mono);margin-left:5px}
.ai label small{display:block;font-weight:400;font-size:12px;color:var(--ink-3)}
.ai input[type=range]{width:100%;height:32px;margin:0;accent-color:var(--accent);cursor:pointer}
.ai-key{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center;font-size:12px;color:var(--ink-3);margin:8px 0 16px}
.ai-key span{display:inline-flex;align-items:center;gap:6px}
.ai-key i{display:inline-block}
.k-one{width:18px;height:2px;background:var(--ink)}
.k-bare{width:18px;border-top:2px dashed var(--ink-3)}
.k-dot{width:9px;height:9px;border-radius:50%;background:var(--ink);border:2px solid var(--ink)}
.k-dot.hollow{background:var(--surface)}
.ai-key button{font:inherit;font-size:12.5px;margin-left:auto;padding:6px 12px;cursor:pointer;color:var(--ink);
  background:var(--surface-2);border:1px solid var(--line);border-radius:2px}
.ai-key button:hover{border-color:var(--accent-line)}
.ai-bar{display:flex;gap:2px;height:18px}
.ai-bar i{border-radius:1px;min-width:0}
.o-horizon{background:var(--accent)}.o-faster{background:var(--ink-3)}.o-slower{background:var(--ink-4);opacity:.55}.o-broken{background:var(--down)}
.ai-out{list-style:none;margin:10px 0 0;padding:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.ai-out li{font-size:12px;color:var(--ink-3);line-height:1.35}
.ai-out b{display:flex;align-items:center;gap:6px;font-size:17px;color:var(--ink);font-weight:600}
.ai-out b i{width:9px;height:9px;border-radius:1px}
.ai-con{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr) minmax(0,1fr);gap:10px 28px;padding:16px 0;border-top:1px solid var(--line)}
.ai-con-head h3{display:inline;font-size:16px}
.ai-con-head p{margin:5px 0 8px;font-size:12.5px;color:var(--ink-2);max-width:46ch}
.ai-state{font-size:12px;color:var(--ink-3);border:1px solid var(--line);border-radius:2px;padding:0 6px;margin-left:8px}
.ai-state.open{color:var(--accent);border-color:var(--accent-line);background:var(--accent-soft)}
.ai-ten{display:flex;align-items:center;gap:9px;margin:8px 0 2px;font-size:12px;color:var(--ink-2)}
.ai-ten b{display:block;width:110px;height:8px;background:var(--surface-2);border:1px solid var(--line-soft);border-radius:1px;overflow:hidden}
.ai-ten i{display:block;height:100%;background:var(--accent)}
.ai .ai-eye-h{margin-top:26px}
.ai-eyes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 28px}
.ai-gaze{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin-top:6px}
.ai .ai-gaze label{margin:0}
.ai-wait{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 12px;align-items:center;margin:0 0 20px}
.ai .ai-wait label{margin:0}
.ai-wait select,.ai-gaze select{font:inherit;font-size:13px;justify-self:start;max-width:100%;padding:6px 8px;color:var(--ink);background:var(--surface-2);border:1px solid var(--line);border-radius:2px}
.ai-wait p{grid-column:1/-1;margin:0;font-size:12.5px;color:var(--ink-3);max-width:78ch}
.ai-con-head .ai-hold{color:var(--ink);font-weight:500;min-height:1.5em}
.ai-key-line{font-family:var(--cond);font-size:18px;line-height:1.4;font-weight:500;margin:0 0 16px;max-width:66ch;text-wrap:pretty;min-height:2.8em}
.ai-pole h4{font-size:13.5px;font-weight:600;color:var(--ink)}
.ai-pole ul{list-style:none;margin:6px 0 0;padding:0;display:flex;flex-direction:column;gap:8px;font-size:13px;color:var(--ink-2)}
.ai-pole .off{opacity:.55}
.ai-src{display:flex;flex-wrap:wrap;gap:8px;font-size:12px;color:var(--ink-3);margin-top:2px}
.ai-src time{font-family:var(--mono);font-size:11.5px}
.ai-flag{color:var(--hot)}
.ai-more{border-top:1px solid var(--line);padding-top:14px}
.ai-more summary{cursor:pointer;font-weight:600;font-size:14px;padding:4px 0}
.ai-more-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:32px;margin-top:6px}
.ai-more h4{font-size:13.5px;font-weight:600;margin:14px 0 4px}
.ai-more p{margin:0 0 8px;font-size:13px;color:var(--ink-2);max-width:66ch}
.ai .scroll{overflow-x:auto}
.ai-more table.mini td,.ai-more table.mini th{padding-right:12px;text-transform:none;letter-spacing:0;font-size:12px;white-space:nowrap}
.ai-more table.mini td:first-child{font-family:var(--sans);white-space:normal;min-width:15ch}
.ai-more table.mini th.n{text-align:right}
.ai-tip{position:absolute;z-index:5;pointer-events:none;background:var(--ink);color:var(--ground);font-size:12px;line-height:1.4;padding:6px 9px;border-radius:3px;max-width:230px}
@media (max-width:900px){
  .ai-grid,.ai-more-grid{grid-template-columns:minmax(0,1fr);gap:26px}
  .ai-con{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
  .ai-con-head{grid-column:1/-1}
}
@media (max-width:560px){
  .ai-con{grid-template-columns:minmax(0,1fr)}
  .ai-out{grid-template-columns:repeat(2,minmax(0,1fr))}
  .ai-read{font-size:18px}
  .ai input[type=range]{height:44px}
  .ai-key button{min-height:44px;margin-left:0}
  .ai-wait{grid-template-columns:minmax(0,1fr)}
  .ai-wait select,.ai-gaze select{min-height:44px;font-size:16px}
  .ai-eyes{grid-template-columns:minmax(0,1fr)}
}`;

module.exports = { render, prepare, START, EYES };
