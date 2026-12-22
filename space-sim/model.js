'use strict';
// space-sim: what actually limits how fast people can build things in space?
//
// Pure functions, no dependencies. The same file is loaded by the tests, by
// run.js and by the published page, so the numbers cannot drift apart.
//
//   1. Ascent      planar trajectory to orbit, solved for maximum payload
//   2. Shortcuts   space elevator, mass driver, launch site
//   3. Campaign    Monte Carlo of a whole build, with critical-path tracing
//   4. Money       launch share of cost, make-in-space vs bring-from-Earth

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SpaceSim = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const G0 = 9.80665;
  const MU = 3.986004418e14; // m3/s2
  const RE = 6378137; // m, equatorial
  const OMEGA = 7.2921159e-5; // rad/s
  const P0 = 101325;
  const DEG = Math.PI / 180;

  // ---------------------------------------------------------------- atmosphere
  // US Standard Atmosphere 1976 up to 86 km, isothermal above. The error above
  // 86 km is large in relative terms and irrelevant in absolute ones.
  const LAYERS = [
    // base altitude m, base temperature K, lapse K/m, base pressure Pa
    [0, 288.15, -0.0065, 101325],
    [11000, 216.65, 0, 22632.06],
    [20000, 216.65, 0.001, 5474.889],
    [32000, 228.65, 0.0028, 868.0187],
    [47000, 270.65, 0, 110.9063],
    [51000, 270.65, -0.0028, 66.93887],
    [71000, 214.65, -0.002, 3.95642],
    [84852, 186.946, 0, 0.3734],
  ];
  const GMR = 0.0341632; // g0*M/R, K/m

  function atmosphere(h) {
    if (h > 200e3) return { p: 0, rho: 0, a: 274 };
    const H = Math.max(0, (6356766 * h) / (6356766 + h));
    let i = LAYERS.length - 1;
    while (H < LAYERS[i][0]) i--;
    const [hb, tb, lapse, pb] = LAYERS[i];
    const T = tb + lapse * (H - hb);
    const p = lapse === 0
      ? pb * Math.exp((-GMR * (H - hb)) / tb)
      : pb * Math.pow(tb / T, GMR / lapse);
    return { p, rho: p / (287.053 * T), a: Math.sqrt(1.4 * 287.053 * T) };
  }

  // Generic slender-launcher drag curve. Drag is only 1-2 % of the budget for
  // a large rocket, so this does not need to be vehicle-specific.
  const CD = [[0, 0.3], [0.8, 0.32], [1.05, 0.5], [1.5, 0.45], [2, 0.38], [3, 0.28], [5, 0.22], [10, 0.2]];
  function dragCoefficient(M) {
    if (M >= 10) return 0.2;
    let i = 1;
    while (M > CD[i][0]) i++;
    const [m0, c0] = CD[i - 1], [m1, c1] = CD[i];
    return c0 + ((c1 - c0) * (M - m0)) / (m1 - m0);
  }

  // ------------------------------------------------------------------- ascent
  // Masses kg, thrust N, Isp s. `reserve` is first-stage propellant held back
  // to land the booster.
  const VEHICLES = {
    falcon9: {
      name: 'Falcon 9, expendable', diameter: 3.7, gMax: 5, latitude: 28.5, tKick: 12,
      s1: { dry: 25600, prop: 395700, reserve: 0, thrustSL: 7607e3, thrustVac: 8227e3, ispVac: 311 },
      s2: { dry: 3900, prop: 92670, thrustVac: 981e3, ispVac: 348 },
      coast: 8, fairing: 1900, fairingAfter: 45, published: 22800,
    },
    electron: {
      name: 'Electron', diameter: 1.2, gMax: 8, latitude: 39.3, tKick: 10,
      s1: { dry: 950, prop: 9250, reserve: 0, thrustSL: 190e3, thrustVac: 209.5e3, ispVac: 311 },
      s2: { dry: 250, prop: 2000, thrustVac: 25.8e3, ispVac: 343 },
      coast: 6, fairing: 44, fairingAfter: 30, published: 300,
    },
  };
  // Drone-ship recovery: entry burn 3 engines x 20 s, landing burn 1 x 30 s.
  VEHICLES.falcon9Reused = {
    ...VEHICLES.falcon9,
    name: 'Falcon 9, booster recovered at sea',
    s1: { ...VEHICLES.falcon9.s1, reserve: Math.round((90 * 7607e3) / 9 / (282 * G0)) },
    published: 17500,
  };

  const VERTICAL = 0, GRAVITY_TURN = 1, TANGENT = 2, HOLD = 3;

  // One trajectory. State is [r, vr, vt, m] in a planar inertial frame, launch
  // due east, atmosphere co-rotating.
  //   controls: kick (rad) or hold (rad, air launch), and upper-stage steering
  //   tan(theta) = a + b*tau
  function flyAscent(v, payload, controls, opts = {}) {
    const dt = opts.dt || 1;
    const wEff = OMEGA * Math.cos((opts.latitude ?? v.latitude) * DEG);
    const area = (Math.PI * v.diameter * v.diameter) / 4;
    const stats = { maxQ: 0, maxG: 0, minUpperAlt: Infinity };
    let t = 0;
    let s;
    const start = opts.airLaunch;
    const m0 = v.s1.dry + v.s1.prop + v.s2.dry + v.s2.prop + v.fairing + payload;
    if (start) {
      const r = RE + start.altitude;
      s = [r, start.speed * Math.sin(start.gamma), wEff * r + start.speed * Math.cos(start.gamma), m0];
    } else {
      s = [RE, 0, wEff * RE, m0];
    }

    const deriv = (x, eng, mode, tau, throttle) => {
      const [r, vr, vt, m] = x;
      const at = atmosphere(r - RE);
      const ut = vt - wEff * r;
      const u = Math.hypot(vr, ut);
      const q = 0.5 * at.rho * u * u;
      const D = u > 0 ? q * dragCoefficient(u / at.a) * area : 0;
      let T = 0, mdot = 0;
      if (eng) {
        mdot = (throttle * eng.thrustVac) / (eng.ispVac * G0);
        const lossSL = eng.thrustSL ? eng.thrustVac - eng.thrustSL : 0;
        T = throttle * eng.thrustVac - (lossSL * at.p) / P0;
      }
      let dr = 0, dh = 0; // unit thrust direction, radial and horizontal
      if (mode === VERTICAL) dr = 1;
      else if (mode === GRAVITY_TURN) { dr = vr / u; dh = ut / u; }
      else {
        const th = mode === HOLD ? controls.hold : Math.atan(controls.a + controls.b * tau);
        dr = Math.sin(th); dh = Math.cos(th);
      }
      const ex = u > 0 ? vr / u : 0, ey = u > 0 ? ut / u : 0;
      return {
        d: [
          vr,
          (vt * vt) / r - MU / (r * r) + (T * dr - D * ex) / m,
          (-vr * vt) / r + (T * dh - D * ey) / m,
          -mdot,
        ],
        q, g: T / m / G0,
      };
    };
    const add = (x, k, h) => [x[0] + h * k[0], x[1] + h * k[1], x[2] + h * k[2], x[3] + h * k[3]];
    const step = (h, eng, mode, tau, throttle) => {
      const k1 = deriv(s, eng, mode, tau, throttle);
      const k2 = deriv(add(s, k1.d, h / 2), eng, mode, tau + h / 2, throttle);
      const k3 = deriv(add(s, k2.d, h / 2), eng, mode, tau + h / 2, throttle);
      const k4 = deriv(add(s, k3.d, h), eng, mode, tau + h, throttle);
      s = s.map((x, i) => x + (h / 6) * (k1.d[i] + 2 * k2.d[i] + 2 * k3.d[i] + k4.d[i]));
      t += h;
      if (k1.q > stats.maxQ) stats.maxQ = k1.q;
      if (k1.g > stats.maxG) stats.maxG = k1.g;
    };
    const throttleFor = (eng) => Math.min(1, (v.gMax * s[3] * G0) / eng.thrustVac);
    // Burn until `prop` kg is gone or `maxTime` has passed. Returns what is left.
    const burn = (eng, prop, mode, tau0, maxTime = Infinity) => {
      let left = prop, tau = tau0, used = 0;
      while (left > 1e-6 && used < maxTime - 1e-9) {
        const th = throttleFor(eng);
        const mdot = (th * eng.thrustVac) / (eng.ispVac * G0);
        const h = Math.min(dt, left / mdot, maxTime - used);
        step(h, eng, mode, tau, th);
        left -= mdot * h; tau += h; used += h;
        if (mode === TANGENT) stats.minUpperAlt = Math.min(stats.minUpperAlt, s[0] - RE);
      }
      return { left, tau };
    };

    let left = v.s1.prop - v.s1.reserve;
    if (start) {
      left = burn(v.s1, left, HOLD, 0, start.holdTime).left;
    } else {
      left = burn(v.s1, left, VERTICAL, 0, v.tKick).left;
      const ut = s[2] - wEff * s[0];
      const u = Math.hypot(s[1], ut);
      s[1] = u * Math.cos(controls.kick);
      s[2] = wEff * s[0] + u * Math.sin(controls.kick);
    }
    burn(v.s1, left, GRAVITY_TURN, 0);
    stats.stagingSpeed = Math.hypot(s[1], s[2] - wEff * s[0]);
    stats.stagingAlt = s[0] - RE;
    s[3] -= v.s1.dry + v.s1.reserve;
    for (let c = 0; c < v.coast - 1e-9; c += dt) step(Math.min(dt, v.coast - c), null, VERTICAL, 0, 0);
    const mid = burn(v.s2, v.s2.prop, TANGENT, 0, v.fairingAfter);
    s[3] -= v.fairing;
    burn(v.s2, mid.left, TANGENT, mid.tau);
    return { r: s[0], vr: s[1], vt: s[2], m: s[3], t, ...stats };
  }

  function solve3(A, b) {
    const M = A.map((row, i) => [...row, b[i]]);
    for (let i = 0; i < 3; i++) {
      let p = i;
      for (let j = i + 1; j < 3; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j;
      [M[i], M[p]] = [M[p], M[i]];
      if (Math.abs(M[i][i]) < 1e-14) return null;
      for (let j = 0; j < 3; j++) {
        if (j === i) continue;
        const f = M[j][i] / M[i][i];
        for (let k = i; k < 4; k++) M[j][k] -= f * M[i][k];
      }
    }
    return M.map((row, i) => row[3] / row[i]);
  }

  // Newton solve: which payload, with which steering, uses the last drop of
  // propellant exactly at circular-orbit insertion?
  function solvePayload(v, first, guess, opts = {}) {
    const rT = RE + (opts.altitude || 200e3);
    const vT = Math.sqrt(MU / rT);
    const scale = [v.published, 1, 1e-2];
    const fly = (x) => flyAscent(v, x[0] * scale[0], { ...first, a: x[1] * scale[1], b: x[2] * scale[2] }, opts);
    const err = (f) => [(f.r - rT) / 1e5, f.vr / 100, (f.vt - vT) / 100];
    const norm = (e) => Math.hypot(...e);
    let x = guess.slice();
    let f = fly(x), e = err(f);
    for (let it = 0; it < 40; it++) {
      if (norm(e) < 1e-6) return { x, payload: x[0] * scale[0], flight: f };
      const J = [[], [], []];
      for (let k = 0; k < 3; k++) {
        const y = x.slice(); y[k] += 1e-4;
        const ek = err(fly(y));
        for (let i = 0; i < 3; i++) J[i][k] = (ek[i] - e[i]) / 1e-4;
      }
      const dx = solve3(J, e.map((q) => -q));
      if (!dx || dx.some((q) => !Number.isFinite(q))) return null;
      let lam = Math.min(1, 0.4 / Math.max(...dx.map(Math.abs), 1e-9));
      let moved = false;
      for (let ls = 0; ls < 12; ls++, lam /= 2) {
        const y = x.map((q, i) => q + lam * dx[i]);
        if (y[0] <= -0.5) continue;
        const fy = fly(y), ey = err(fy);
        if (ey.every(Number.isFinite) && norm(ey) < norm(e)) { x = y; f = fy; e = ey; moved = true; break; }
      }
      if (!moved) return null;
    }
    return null;
  }

  // Sweep the one remaining free parameter (pitch kick, or hold angle for an
  // air launch) and keep the best feasible trajectory.
  function maxPayload(v, opts = {}) {
    const key = opts.airLaunch ? 'hold' : 'kick';
    const [lo, hi, n] = opts.airLaunch ? [40, 75, 8] : [1, 6, 11];
    let guess = [0.9, 0.5, -0.12];
    let best = null;
    const tryAt = (deg, g) => {
      const sol = solvePayload(v, { [key]: deg * DEG }, g, opts) || solvePayload(v, { [key]: deg * DEG }, [0.9, 0.5, -0.12], opts);
      if (!sol || sol.flight.minUpperAlt < 60e3) return null;
      return { ...sol, deg };
    };
    for (let i = 0; i < n; i++) {
      const s = tryAt(lo + ((hi - lo) * i) / (n - 1), guess);
      if (!s) continue;
      guess = s.x;
      if (!best || s.payload > best.payload) best = s;
    }
    if (!best) return null;
    for (let w = (hi - lo) / (n - 1); w > 0.05; w /= 2) {
      for (const d of [best.deg - w / 2, best.deg + w / 2]) {
        const s = tryAt(d, best.x);
        if (s && s.payload > best.payload) best = s;
      }
    }
    return {
      payload: best.payload, timeToOrbit: best.flight.t, maxQ: best.flight.maxQ, maxG: best.flight.maxG,
      stagingSpeed: best.flight.stagingSpeed, stagingAlt: best.flight.stagingAlt,
      controls: { [key]: best.deg * DEG, a: best.x[1], b: best.x[2] * 1e-2 }, flight: best.flight,
    };
  }

  // ---------------------------------------------------------------- shortcuts
  // Work per kg to hang a cable from geostationary orbit to the ground.
  function elevatorPotential() {
    return MU / RE - 1.5 * Math.pow(MU * OMEGA, 2 / 3) + (OMEGA * RE) ** 2 / 2; // J/kg
  }
  // Cross-section at geostationary orbit / cross-section at the ground.
  const taperRatio = (strengthPa, density, safety = 1) => Math.exp((safety * density * elevatorPotential()) / strengthPa);
  const trackLength = (speed, gLoad) => (speed * speed) / (2 * gLoad * G0);
  const spinG = (speed, radius) => (speed * speed) / radius / G0;
  const rotationSpeed = (latDeg) => OMEGA * RE * Math.cos(latDeg * DEG);

  // Speed the rocket must supply to reach a circular orbit of the given
  // inclination, once the ground's own motion is counted. Infinity = not
  // reachable without a plane change.
  function siteSpeed(latDeg, incDeg, vOrbit = Math.sqrt(MU / (RE + 200e3))) {
    const sinAz = Math.cos(incDeg * DEG) / Math.cos(latDeg * DEG);
    if (Math.abs(sinAz) > 1 + 1e-9) return Infinity;
    const east = vOrbit * sinAz - rotationSpeed(latDeg);
    return Math.hypot(east, vOrbit * Math.sqrt(Math.max(0, 1 - sinAz * sinAz)));
  }

  const FIBRES = {
    kevlar: { strength: 3.6e9, density: 1440 },
    zylon: { strength: 5.8e9, density: 1560 },
    // Strongest nanotube fibre thicker than 1 micrometre; density assumed.
    cntFibre: { strength: 9.6e9, density: 1500 },
    // Bundles 10-100 nm across, centimetres long.
    cntBundle: { strength: 80e9, density: 1600 },
  };

  // ----------------------------------------------------------------- campaign
  function rng(seed) { // mulberry32
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let z = Math.imul(a ^ (a >>> 15), 1 | a);
      z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z;
      return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Mean-preserving lognormal, so adding noise does not bias the average.
  function noisy(mean, sigma, rand) {
    if (!sigma || !mean) return mean;
    const z = Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
    return mean * Math.exp(sigma * z - (sigma * sigma) / 2);
  }

  // Development -> production line -> launches -> joining in orbit. Every piece
  // waits for the piece before it at each station, so the finish date is set by
  // a critical path. Walking that path backwards says which station was the
  // bottleneck, in years, without anyone having to argue about it.
  function simulateBuild(c, rand = null) {
    const noise = rand ? 1 : 0;
    const r = rand || (() => 0.5);
    const pieces = Math.max(1, Math.ceil(c.massT / c.pieceT - 1e-9));
    const end = [], dur = [], kind = [], prev = []; // one entry per event
    const put = (d, k, p1 = -1, p2 = -1) => {
      let from = -1, at = 0;
      if (p1 >= 0 && end[p1] > at) { at = end[p1]; from = p1; }
      if (p2 >= 0 && end[p2] > at) { at = end[p2]; from = p2; }
      end.push(at + d); dur.push(d); kind.push(k); prev.push(from);
      return end.length - 1;
    };
    const dev = put(noisy(c.leadYears, noise * 0.3, r), 'development');
    let built = dev, pad = -1, joined = -1, flights = 0, lost = 0;
    let todo = pieces;
    const fpp = c.flightsPerPiece || 1;
    while (todo > 0) {
      built = put(noisy(c.pieceT / c.productionTperYear, noise * 0.2, r), 'production', built);
      let ok = true;
      for (let k = 0; k < fpp; k++) {
        // tankers may fly while the payload is still being built
        const waitsFor = k === fpp - 1 ? built : dev;
        pad = put(c.flightsPerYear === Infinity ? 0 : noisy(1 / c.flightsPerYear, noise * 0.4, r), 'launch', waitsFor, pad);
        flights++;
        const failed = rand ? r() > c.pSuccess : false;
        if (failed) {
          lost++;
          pad = put(noisy(c.standdownYears, 0.5, r), 'launch', pad);
          if (k === fpp - 1) ok = false; else k--; // a lost tanker is simply reflown
        }
      }
      if (!ok) continue; // the piece is gone: build another one
      joined = put(noisy(c.joinYears, noise * 0.3, r), 'assembly', pad, joined);
      todo--;
    }
    const path = { development: 0, production: 0, launch: 0, assembly: 0 };
    for (let i = joined; i >= 0; i = prev[i]) path[kind[i]] += dur[i];
    return { years: end[joined], path, flights, lost, pieces };
  }

  const quantile = (sorted, q) => {
    const i = (sorted.length - 1) * q, f = Math.floor(i);
    return sorted[f] + (sorted[Math.min(f + 1, sorted.length - 1)] - sorted[f]) * (i - f);
  };

  // Every simulated project gets its own seed, so two scenarios meet the same
  // luck and their difference is not drowned in noise.
  function runBuild(c, n = 1000, seed = 1) {
    const years = [], sum = { development: 0, production: 0, launch: 0, assembly: 0 };
    let flights = 0, pieces = 0;
    for (let i = 0; i < n; i++) {
      const s = simulateBuild(c, rng(seed * 1000003 + i));
      years.push(s.years); flights += s.flights; pieces = s.pieces;
      for (const k in sum) sum[k] += s.path[k];
    }
    years.sort((a, b) => a - b);
    const mean = years.reduce((a, b) => a + b, 0) / n;
    const share = {}, pathYears = {};
    for (const k in sum) { pathYears[k] = sum[k] / n; share[k] = sum[k] / n / mean; }
    return { p10: quantile(years, 0.1), p50: quantile(years, 0.5), p90: quantile(years, 0.9), mean, share, pathYears, flights: flights / n, pieces };
  }

  // Presets. `basis` says whether a number is an observation or my assumption.
  const ROCKETS = {
    shuttle: { payloadT: 16, fill: 0.625, flightsPerYear: 5.0, pSuccess: 0.983, standdownYears: 2.6, price: 1.5e9,
      basis: '10 t per ISS assembly flight (420 t / 42). 135 flights in 25.1 years outside the two groundings, 86 % of them to ISS, plus 0.4 a year from Russia = 5.0. Two losses, 2.6 years grounded each. $1.5B lifetime average per flight' },
    falcon9: { payloadT: 17.5, fill: 0.7, flightsPerYear: 20, pSuccess: 0.995, standdownYears: 0.1, price: 74e6,
      basis: 'List price $74M. 20 flights a year for one outside customer is an assumption' },
    starshipNow: { payloadT: 52, fill: 0.7, flightsPerYear: 9, pSuccess: 0.9, standdownYears: 0.3, price: 90e6,
      basis: '52 t is an estimate for Flight 15; three flights 28 Sep - 21 Dec 2026 is about 9 a year; $90M is the Starlab contract; 90 % reliability is an assumption' },
    starshipPlan: { payloadT: 100, fill: 0.7, flightsPerYear: 145, pSuccess: 0.99, standdownYears: 0.1, price: 10e6,
      basis: 'Promised, not demonstrated: 100 t, $10M a flight, and 145 flights a year (25 at Starbase and 44 at LC-39A approved, 76 at SLC-37 pending)' },
    teleporter: { payloadT: 100, fill: 0.7, flightsPerYear: Infinity, pSuccess: 1, standdownYears: 0, price: 0,
      basis: 'Thought experiment: launch is instant, free and never fails' },
  };
  const HARDWARE = {
    // The ISS went up at 33 t a year, but that was the Shuttle's pace: finished
    // parts queued in Florida (GAO-03-1107), the last truss segment for six years.
    bespoke: { leadYears: 8, productionTperYear: 70, costPerKg: 1e5,
      basis: 'Lead time as Axiom (2020 to 2028) and Starlab (2021 to 2029). Assumed twice the ISS pace of 33 t a year, which was set by the Shuttle. Cost from ISS total minus its Shuttle flights' },
    industrial: { leadYears: 6, productionTperYear: 300, costPerKg: 1e4,
      basis: 'Nobody does this today. Assumed midpoint between a space station and a Starlink satellite' },
    serial: { leadYears: 4.3, productionTperYear: 2000, costPerKg: 1e3,
      basis: 'Starlink: announced January 2015, first batch May 2019, roughly 2,000 t launched in 2025, $250k-1M per 800 kg satellite' },
  };
  const ASSEMBLY = {
    eva: { maxPieceT: 15, joinYears: 4.5 / 52, extraLead: 0,
      basis: 'ISS: 189 spacewalks for 42 assembly flights. One a week is about five times the real ISS pace' },
    docking: { maxPieceT: Infinity, joinYears: 7 / 365, extraLead: 0,
      basis: 'Finished modules that dock themselves, as Tiangong (docked within a day). One week per module is an assumption' },
    robots: { maxPieceT: Infinity, tonnesPerYear: 100, extraLead: 5, fill: 0.95,
      basis: 'Pure guess. The first robotic weld in open space is planned for March 2027' },
  };

  const PROJECTS = {
    tiangong: { massT: 66, flightsPerPiece: 1, basis: 'Three modules, 2021-2022' },
    iss: { massT: 420, flightsPerPiece: 1, basis: 'NASA: almost 419,600 kg when complete' },
    station: { massT: 1000, flightsPerPiece: 1, basis: 'Hypothetical' },
    moonBase: { massT: 100, flightsPerPiece: 11, basis: '10 tanker flights per lander; estimates run from 6 to 22' },
    solarPlant: { massT: 5900, flightsPerPiece: 13, basis: 'NASA 2024 reference design; 12 of 13 flights only carry propellant' },
  };

  function configure({ massT, rocket, hardware, assembly, flightsPerPiece = 1 }) {
    const R = typeof rocket === 'string' ? ROCKETS[rocket] : rocket;
    const H = typeof hardware === 'string' ? HARDWARE[hardware] : hardware;
    const A = typeof assembly === 'string' ? ASSEMBLY[assembly] : assembly;
    const pieceT = Math.min(R.payloadT * (A.fill || R.fill), A.maxPieceT, massT);
    return {
      massT, pieceT, flightsPerPiece,
      flightsPerYear: R.flightsPerYear, pSuccess: R.pSuccess, standdownYears: R.standdownYears, price: R.price,
      leadYears: H.leadYears + A.extraLead, productionTperYear: H.productionTperYear, costPerKg: H.costPerKg,
      joinYears: A.tonnesPerYear ? pieceT / A.tonnesPerYear : A.joinYears,
    };
  }

  function buildCost(c, flights) {
    const launch = flights * c.price;
    const hardware = c.massT * 1000 * c.costPerKg;
    return { launch, hardware, total: launch + hardware, launchShare: launch / (launch + hardware) };
  }

  // What buys the most time? The rocket gets ten times the flights, or perfect
  // reliability. Everything else only gets a doubling, so the comparison is
  // rigged in the rocket's favour.
  const LEVERS = {
    launch: (c) => ({ ...c, flightsPerYear: c.flightsPerYear * 10 }),
    reliability: (c) => ({ ...c, pSuccess: 1 }),
    development: (c) => ({ ...c, leadYears: c.leadYears / 2 }),
    production: (c) => ({ ...c, productionTperYear: c.productionTperYear * 2 }),
    assembly: (c) => ({ ...c, joinYears: c.joinYears / 2 }),
  };
  function leverRanking(c, n = 1000, seed = 1) {
    const base = runBuild(c, n, seed).mean;
    return Object.entries(LEVERS)
      .map(([key, f]) => ({ key, saved: base - runBuild(f(c), n, seed).mean }))
      .sort((a, b) => b.saved - a.saved);
  }

  // Mass (t) above which launching takes more than half of the whole project.
  // Infinity means it never does, up to 30,000 t.
  function launchCrossover(rocket, hardware, assembly, n = 60) {
    const launchLeads = (m) => runBuild(configure({ massT: m, rocket, hardware, assembly }), n, 11).share.launch > 0.5;
    let lo = 10, hi = 30000;
    if (!launchLeads(hi)) return Infinity;
    while (hi / lo > 1.03) { const mid = Math.sqrt(lo * hi); if (launchLeads(mid)) hi = mid; else lo = mid; }
    return hi;
  }

  // Are the conclusions hostage to my assumptions? Redraw every one of them
  // from a wide range and count how often launch is still the wrong lever.
  // These runs are noise-free, so nothing fails and reliability is not compared.
  function robustness({ massT, rocket, hardware, assembly, flightsPerPiece }, n = 2000, seed = 7) {
    const rand = rng(seed);
    const spread = (x, f) => x * Math.pow(f, 2 * rand() - 1); // log-uniform x/f .. x*f
    const wins = { launch: 0, development: 0, production: 0, assembly: 0 };
    const levers = Object.keys(wins);
    for (let i = 0; i < n; i++) {
      const c = configure({ massT, rocket, hardware, assembly, flightsPerPiece });
      c.flightsPerYear = spread(c.flightsPerYear, 3);
      c.pieceT = Math.min(massT, spread(c.pieceT, 1.5));
      c.leadYears = spread(c.leadYears, 2);
      c.productionTperYear = spread(c.productionTperYear, 3);
      c.joinYears = spread(c.joinYears, 3);
      const base = simulateBuild(c).years;
      let best = null, top = -1;
      for (const k of levers) {
        const saved = base - simulateBuild(LEVERS[k](c)).years;
        if (saved > top) { top = saved; best = k; }
      }
      wins[best]++;
    }
    for (const k in wins) wins[k] /= n;
    return wins;
  }

  // ------------------------------------------------------------------- money
  // Amdahl's law: speeding up only the launch-limited share of a project.
  const projectSpeedup = (launchShare, factor) => 1 / (1 - launchShare + launchShare / factor);

  const launchShareOfCost = (launchPerKg, hardwarePerKg) => launchPerKg / (launchPerKg + hardwarePerKg);

  // Launch price ($/kg to the destination) below which hauling finished
  // material from Earth beats making it on site.
  //   massKg needed, kappa = kg made per kg of plant per year, years of operation,
  //   plantPerKg = price of space-rated plant, opsPerYear = running cost
  function breakEvenLaunchPrice({ massKg, kappa, years, plantPerKg, opsPerYear, earthPerKg = 5 }) {
    const yieldPerPlantKg = kappa * years;
    if (yieldPerPlantKg <= 1) return Infinity;
    return (plantPerKg / yieldPerPlantKg + (opsPerYear * years) / massKg - earthPerKg) / (1 - 1 / yieldPerPlantKg);
  }

  return {
    G0, MU, RE, OMEGA,
    atmosphere, dragCoefficient, flyAscent, solvePayload, maxPayload, VEHICLES,
    elevatorPotential, taperRatio, trackLength, spinG, rotationSpeed, siteSpeed, FIBRES,
    rng, simulateBuild, runBuild, configure, buildCost, leverRanking, launchCrossover, robustness,
    PROJECTS, ROCKETS, HARDWARE, ASSEMBLY, LEVERS,
    projectSpeedup, launchShareOfCost, breakEvenLaunchPrice,
  };
});
