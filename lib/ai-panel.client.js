// Browser half of the AI-loop panel. Runs the same lib/singularity.js the tests run.
(function () {
  var M = window.CadenceLoop, D = window.CadenceLoopData;
  var $ = function (id) { return document.getElementById(id); };
  var DAY = 1 / 365, RUNS = 300, SHOWN = 60;
  var s = { phi: D.start.phi, resolve: D.start.resolve }, pick = 0, E = null;
  try {
    var kept = JSON.parse(localStorage.getItem('cadence-ai-loop'));
    if (kept && kept.phi >= 0.2 && kept.phi <= 1.2 && kept.resolve >= 0 && kept.resolve <= 1) s = { phi: kept.phi, resolve: kept.resolve };
  } catch (e) {}

  var LABEL = {
    horizon: 'pass the horizon', faster: 'still speeding up after 15 years',
    slower: 'slower than today', broken: 'less compute standing than today'
  };
  var pct = function (x) { return Math.round(100 * x) + '%'; };
  function span(y) {
    if (y >= 1.95) return (y >= 10 ? Math.round(y) : y.toFixed(1)) + ' years';
    if (y >= 60 * DAY) return Math.round(y * 12) + ' months';
    var d = y / DAY;
    return d >= 1.95 ? Math.round(d) + ' days' : 'a day';
  }

  // --- tooltip ---
  var tip = $('ai-tip'), panel = $('ai-loop');
  function showTip(ev, lines) {
    tip.textContent = '';
    lines.forEach(function (l, i) { if (i) tip.appendChild(document.createElement('br')); tip.appendChild(document.createTextNode(l)); });
    tip.hidden = false;
    var box = panel.getBoundingClientRect(), x = ev.clientX - box.left + 14;
    if (x + tip.offsetWidth > box.width - 8) x = ev.clientX - box.left - tip.offsetWidth - 14;
    tip.style.left = Math.max(8, x) + 'px';
    tip.style.top = (ev.clientY - box.top - tip.offsetHeight - 10) + 'px';
  }
  function hideTip() { tip.hidden = true; }

  // --- phase map ---
  var phis = M.axis(M.GRID.phi), qs = M.axis(M.GRID.resolve), mg = null;
  function drawMap() {
    var el = $('ai-map'), W = el.clientWidth, H = el.clientHeight;
    if (!W) return;
    var L = 40, T = 20, R = 2, B = 36, cw = (W - L - R) / phis.length, ch = (H - T - B) / qs.length;
    var dp = phis[1] - phis[0], dq = qs[1] - qs[0];
    var X = function (p) { return L + ((p - phis[0]) / dp + 0.5) * cw; };
    var Y = function (q) { return H - B - ((q - qs[0]) / dq + 0.5) * ch; };
    mg = { L: L, B: B, H: H, cw: cw, ch: ch, dp: dp, dq: dq };
    var o = '';
    D.map.forEach(function (row, r) {
      row.forEach(function (v, c) {
        o += '<rect x="' + (L + c * cw).toFixed(1) + '" y="' + (H - B - (r + 1) * ch).toFixed(1) + '" width="' + (cw - 1).toFixed(1) +
          '" height="' + (ch - 1).toFixed(1) + '" fill="var(--surface-2)"/>';
        if (v) o += '<rect x="' + (L + c * cw).toFixed(1) + '" y="' + (H - B - (r + 1) * ch).toFixed(1) + '" width="' + (cw - 1).toFixed(1) +
          '" height="' + (ch - 1).toFixed(1) + '" fill="var(--accent)" fill-opacity="' + (v / 100).toFixed(2) + '"/>';
      });
    });
    [[D.loopCloses, 'the loop closes'], [1, 'singularity']].forEach(function (m) {
      o += '<line x1="' + X(m[0]) + '" x2="' + X(m[0]) + '" y1="' + (T - 4) + '" y2="' + (H - B) + '" stroke="var(--ink-2)" stroke-width="1.5" stroke-dasharray="6 4"/>' +
        '<text x="' + X(m[0]) + '" y="11" text-anchor="middle">' + m[1] + '</text>';
    });
    [0, 0.5, 1].forEach(function (q) { o += '<text x="' + (L - 7) + '" y="' + (Y(q) + 4) + '" text-anchor="end">' + pct(q) + '</text>'; });
    [0.2, 0.4, 0.6, 0.8, 1, 1.2].forEach(function (p) { o += '<text x="' + X(p) + '" y="' + (H - B + 15) + '" text-anchor="middle">' + p.toFixed(1) + '</text>'; });
    o += '<text x="' + ((L + W) / 2) + '" y="' + (H - 3) + '" text-anchor="middle">self-building, φ</text>';
    o += '<circle cx="' + X(s.phi) + '" cy="' + Y(s.resolve) + '" r="8" fill="var(--ink)" stroke="var(--surface)" stroke-width="3"/>';
    el.innerHTML = o;
  }
  function mapAt(ev) {
    var b = $('ai-map').getBoundingClientRect();
    var p = phis[0] + ((ev.clientX - b.left - mg.L) / mg.cw - 0.5) * mg.dp;
    var q = qs[0] + ((mg.H - mg.B - (ev.clientY - b.top)) / mg.ch - 0.5) * mg.dq;
    return { phi: Math.min(1.2, Math.max(0.2, Math.round(p * 100) / 100)), resolve: Math.min(1, Math.max(0, Math.round(q * 100) / 100)) };
  }

  // --- histories ---
  var pg = null;
  function drawPaths() {
    var el = $('ai-paths'), W = el.clientWidth, H = el.clientHeight;
    if (!W || !E) return;
    var L = 58, T = 24, R = 8, B = 36, years = M.ASSUME.years, top = 0.0019, bottom = 10;
    var X = function (t) { return L + (W - L - R) * t / years; };
    var span01 = Math.log(bottom / top);
    var Y = function (d) { return T + (H - T - B) * Math.log(Math.min(bottom, Math.max(top, d)) / top) / span01; };
    pg = { X: X, L: L, R: R, W: W, years: years };
    var line = function (p) { return 'M' + p.map(function (q) { return X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1); }).join('L'); };
    var o = '<rect x="' + L + '" y="0" width="' + (W - L - R) + '" height="' + Y(DAY) + '" fill="var(--accent-soft)"/>' +
      '<text class="strong" x="' + (L + 8) + '" y="16">past the horizon</text>';
    [[10, '10 years'], [1, '1 year'], [28 * DAY, '28 days'], [7 * DAY, '7 days'], [DAY, '1 day']].forEach(function (g) {
      o += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(g[0]) + '" y2="' + Y(g[0]) + '" stroke="var(--line)"/>' +
        '<text x="' + (L - 7) + '" y="' + (Y(g[0]) + 4) + '" text-anchor="end">' + g[1] + '</text>';
    });
    E.runs.slice(0, SHOWN).forEach(function (h, i) {
      if (i === pick) return;
      var hit = h.outcome === 'horizon';
      o += '<path d="' + line(h.path) + '" fill="none" stroke="var(' + (hit ? '--accent' : '--ink-4') + ')" stroke-width="1" stroke-opacity="' + (hit ? 0.45 : 0.4) + '"/>';
    });
    o += '<path d="' + line(E.bare.path) + '" fill="none" stroke="var(--ink-3)" stroke-width="2" stroke-dasharray="6 4"/>';
    [[28 * DAY, 'the monthly pass goes blind'], [7 * DAY, 'the weekly pass goes blind'], [DAY, 'the daily pass goes blind']].forEach(function (g) {
      o += '<text x="' + (L + 8) + '" y="' + (Y(g[0]) + 15) + '" stroke="var(--surface)" stroke-width="4" paint-order="stroke">' + g[1] + '</text>';
    });
    var h = E.runs[pick];
    o += '<path d="' + line(h.path) + '" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/>';
    h.breaks.forEach(function (b) {
      var near = h.path.reduce(function (m, p) { return Math.abs(p[0] - b.t) < Math.abs(m[0] - b.t) ? p : m; });
      o += '<circle cx="' + X(b.t).toFixed(1) + '" cy="' + Y(near[1]).toFixed(1) + '" r="4" fill="var(' + (b.solved ? '--ink' : '--surface') + ')" stroke="var(--ink)" stroke-width="1.5"/>';
    });
    [0, 5, 10, 15].forEach(function (y) {
      o += '<text x="' + X(y) + '" y="' + (H - B + 17) + '" text-anchor="' + (y === 15 ? 'end' : 'middle') + '">' + (y ? y : 'today') + '</text>';
    });
    o += '<text x="' + ((L + W) / 2) + '" y="' + (H - 3) + '" text-anchor="middle">years from today</text>';
    el.innerHTML = o;
  }

  // --- numbers ---
  function drawNumbers() {
    var sh = E.shares, read = $('ai-read');
    var lead = sh.horizon >= 0.005
      ? '<b>' + pct(sh.horizon) + '</b> of ' + E.n + ' simulated histories pass the horizon, typically after <b>' + E.medianHorizon.toFixed(1) + ' years</b>. '
      : 'None of ' + E.n + ' simulated histories pass the horizon within 15 years. ';
    // "Beat" compares each history with the same loop run without contradictions.
    var slow = 1 - E.beat;
    var tail = slow > 0.95 ? 'The contradictions slow the loop in nearly every one.'
      : slow < 0.05 ? 'The contradictions speed the loop up in nearly every one: resolving them teaches more than breaking them costs.'
      : 'The contradictions slow the loop in ' + pct(slow) + ' of them and speed it up in the rest.';
    if (sh.horizon > 0.1 && sh.broken > 0.1 && sh.faster + sh.slower < 0.1) {
      tail = 'Almost nothing ends in between: the loop passes the horizon or it collapses.';
    }
    read.innerHTML = lead + 'A typical history breaks ' + Math.round(E.medianBreaks) + ' times. ' + tail;
    $('ai-bar').innerHTML = M.OUTCOMES.map(function (k) { return sh[k] ? '<i class="o-' + k + '" style="flex:' + sh[k] + '"></i>' : ''; }).join('');
    $('ai-out').innerHTML = M.OUTCOMES.map(function (k) { return '<li><b><i class="o-' + k + '"></i>' + pct(sh[k]) + '</b>' + LABEL[k] + '</li>'; }).join('');
    $('ai-phi').value = s.phi; $('ai-res').value = s.resolve;
    $('ai-phi-o').textContent = s.phi.toFixed(2); $('ai-res-o').textContent = pct(s.resolve);
  }

  // What each contradiction holds back: the same histories run without it. Five more
  // ensembles, so it waits until the dials rest and yields between them.
  var NOISE = 0.06, resting = null;
  function drawHolds() {
    clearTimeout(resting);
    var base = E.shares.horizon, held = [], i = 0;
    var cell = function (id) { return document.querySelector('[data-hold="' + id + '"]'); };
    M.IDS.forEach(function (id) { if (cell(id)) cell(id).textContent = '\u00a0'; });
    $('ai-key-line').textContent = '';
    (function next(wait) {
      resting = setTimeout(function () {
        if (i === M.IDS.length) {
          var best = Math.max.apply(null, held.map(function (k) { return k.share; }));
          var top = held.filter(function (k) { return k.share > best - NOISE / 2; }).map(function (k) { return '“' + D.names[k.id] + '”'; });
          $('ai-key-line').textContent = top.length
            ? top.join(' and ') + (top.length > 1 ? ' hold' : ' holds') + ' the loop back the most here. Without ' + (top.length > 2 ? 'any one of them, about ' : top.length > 1 ? 'either one, about ' : 'it, ') +
              pct(best) + ' would pass the horizon instead of ' + pct(base) + '.'
            : 'No single contradiction decides the outcome here. Take any one away and about as many histories pass the horizon.';
          return;
        }
        var id = M.IDS[i++];
        var share = M.ensemble({ phi: s.phi, resolve: s.resolve, anchor: D.opts.anchor, open: D.opts.open, without: id }, RUNS).shares.horizon;
        if (cell(id)) cell(id).textContent = Math.abs(share - base) < NOISE ? 'Without it: about the same share passes.' : 'Without it: ' + pct(share) + ' pass, not ' + pct(base) + '.';
        if (share - base >= NOISE) held.push({ id: id, share: share });
        next(0);
      }, wait);
    })(300);
  }

  function leading() {
    var k = M.OUTCOMES.reduce(function (m, o) { return E.shares[o] > E.shares[m] ? o : m; });
    for (var i = 0; i < SHOWN; i++) if (E.runs[i].outcome === k) return i;
    return 0;
  }
  function simulate() {
    E = M.ensemble({ phi: s.phi, resolve: s.resolve, anchor: D.opts.anchor, open: D.opts.open, traced: SHOWN }, RUNS);
    pick = leading();
    drawNumbers(); drawMap(); drawPaths(); drawHolds();
    try { localStorage.setItem('cadence-ai-loop', JSON.stringify(s)); } catch (e) {}
  }
  var queued = false;
  function set(next) {
    s = { phi: next.phi === undefined ? s.phi : next.phi, resolve: next.resolve === undefined ? s.resolve : next.resolve };
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; simulate(); });
  }

  $('ai-phi').addEventListener('input', function () { set({ phi: +this.value }); });
  $('ai-res').addEventListener('input', function () { set({ resolve: +this.value }); });
  $('ai-next').addEventListener('click', function () { pick = (pick + 1) % SHOWN; drawPaths(); });
  var map = $('ai-map');
  map.addEventListener('click', function (ev) { set(mapAt(ev)); });
  map.addEventListener('pointermove', function (ev) {
    if (!mg) return;
    var at = mapAt(ev);
    if (ev.pointerType === 'mouse' && ev.buttons & 1) set(at);
    var c = Math.round((at.phi - phis[0]) / mg.dp), r = Math.round((at.resolve - qs[0]) / mg.dq);
    showTip(ev, [D.map[r][c] + '% cross the horizon', 'φ ' + phis[c].toFixed(2) + ', ' + pct(qs[r]) + ' resolved']);
  });
  map.addEventListener('pointerleave', hideTip);
  var paths = $('ai-paths');
  paths.addEventListener('pointermove', function (ev) {
    if (!pg || !E) return;
    var x = ev.clientX - paths.getBoundingClientRect().left, h = E.runs[pick];
    var t = (x - pg.L) / (pg.W - pg.L - pg.R) * pg.years;
    if (t < 0 || t > pg.years) { hideTip(); return; }
    var p = h.path.reduce(function (m, q) { return Math.abs(q[0] - t) < Math.abs(m[0] - t) ? q : m; });
    var lines = ['Year ' + p[0].toFixed(1) + ': doubles in ' + span(p[1])];
    var b = h.breaks.filter(function (k) { return Math.abs(pg.X(k.t) - x) < 7; })
      .sort(function (m, n) { return Math.abs(pg.X(m.t) - x) - Math.abs(pg.X(n.t) - x); })[0];
    if (b) lines.push('“' + D.names[b.id] + '” breaks, ' + (b.solved ? 'resolved' : 'papered over'));
    showTip(ev, lines);
  });
  paths.addEventListener('pointerleave', hideTip);

  simulate();
  var ro = new ResizeObserver(function () { drawMap(); drawPaths(); });
  ro.observe(map); ro.observe(paths);
})();
