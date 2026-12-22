'use strict';
// Tests against known physics, published rockets and what actually happened.
// Run: node space-sim/model.test.js
const assert = require('assert');
const S = require('./model');

let pass = 0;
const check = (name, fn) => { const note = fn(); pass++; console.log('  ok  ' + name + (note ? '  [' + note + ']' : '')); };
const near = (got, want, tol, what) => assert.ok(Math.abs(got / want - 1) <= tol, `${what}: got ${got}, want ${want} within ${tol * 100} %`);
const pc = (x) => (x > 0 ? '+' : '') + (x * 100).toFixed(1) + ' %';

console.log('Physics');
check('atmosphere matches US Standard Atmosphere 1976 tables', () => {
  for (const [h, p, rho] of [[0, 101325, 1.225], [11000, 22700, 0.3648], [20000, 5529.3, 0.08891], [30000, 1197, 0.01841], [50000, 79.78, 1.027e-3], [80000, 1.0525, 1.846e-5]]) {
    const a = S.atmosphere(h);
    near(a.p, p, 0.01, 'pressure at ' + h);
    near(a.rho, rho, 0.01, 'density at ' + h);
  }
});

check('integrator: a coasting orbit conserves energy and angular momentum', () => {
  // A vehicle whose engines are off is just a satellite. Fly one for 25 minutes.
  const r0 = S.RE + 400e3, v0 = Math.sqrt(S.MU / r0) * 1.02;
  const v = { diameter: 1, gMax: 1e9, latitude: 0, tKick: 0, coast: 1500, fairing: 0, fairingAfter: 0,
    s1: { dry: 0, prop: 0, reserve: 0, thrustVac: 1, ispVac: 300 }, s2: { dry: 100, prop: 0, thrustVac: 1, ispVac: 300 } };
  const f = S.flyAscent(v, 0, { hold: 0, a: 0, b: 0 }, { airLaunch: { altitude: 400e3, speed: v0 - S.OMEGA * r0, gamma: 0, holdTime: 0 } });
  const E = (r, vr, vt) => (vr * vr + vt * vt) / 2 - S.MU / r;
  near(E(f.r, f.vr, f.vt), E(r0, 0, v0), 1e-9, 'energy');
  near(f.r * f.vt, r0 * v0, 1e-9, 'angular momentum');
});

check('space elevator: 48.4 MJ/kg, and no real fibre survives a safety factor of two', () => {
  near(S.elevatorPotential() / 1e6, 48.4, 0.005, 'elevator potential');
  for (const k of ['kevlar', 'zylon', 'cntFibre']) {
    const f = S.FIBRES[k];
    assert.ok(S.taperRatio(f.strength, f.density, 2) > 1e6, k);
  }
  assert.ok(S.taperRatio(S.FIBRES.cntBundle.strength, S.FIBRES.cntBundle.density, 2) < 10);
});

check('launch site: due east from latitude = inclination saves exactly the ground speed', () => {
  const v = Math.sqrt(S.MU / (S.RE + 200e3));
  near(v - S.siteSpeed(28.5, 28.5), S.rotationSpeed(28.5), 1e-6, 'ground speed');
  assert.strictEqual(S.siteSpeed(67.9, 28.5), Infinity);
  assert.ok(S.siteSpeed(67.9, 97.4) < S.siteSpeed(28.5, 97.4), 'Esrange beats Florida to a polar orbit');
});

console.log('Published rockets (nothing in the model was tuned to these)');
for (const [k, tol] of [['falcon9', 0.15], ['falcon9Reused', 0.15], ['electron', 0.15]]) {
  check(S.VEHICLES[k].name, () => {
    const r = S.maxPayload(S.VEHICLES[k]);
    assert.ok(r, 'no trajectory found');
    near(r.payload, S.VEHICLES[k].published, tol, 'payload');
    const vc = Math.sqrt(S.MU / (S.RE + 200e3));
    assert.ok(Math.abs(r.flight.r - S.RE - 200e3) < 100 && Math.abs(r.flight.vr) < 0.1 && Math.abs(r.flight.vt - vc) < 0.1, 'not in the target orbit');
    return `${Math.round(r.payload)} kg vs ${S.VEHICLES[k].published} published, ${pc(r.payload / S.VEHICLES[k].published - 1)}`;
  });
}

check('time step: four times finer steps move the payload by less than 0.1 %', () => {
  const v = S.VEHICLES.falcon9, r = S.maxPayload(v);
  const fine = S.solvePayload(v, { kick: r.controls.kick }, [r.payload / v.published, r.controls.a, r.controls.b * 100], { dt: 0.25 });
  near(fine.payload, r.payload, 1e-3, 'payload');
  return pc(fine.payload / r.payload - 1);
});

console.log('Build campaign');
const iss = () => ({ ...S.configure({ massT: 420, rocket: 'shuttle', hardware: 'bespoke', assembly: 'eva' }), leadYears: 0, productionTperYear: 1e9 });
check('hindcast: ISS assembly, 12.6 years in reality, falls inside the simulated range', () => {
  const r = S.runBuild(iss(), 5000, 3);
  assert.ok(r.p10 < 12.6 && 12.6 < r.p90, `${r.p10} - ${r.p90}`);
  return `simulated ${r.p10.toFixed(1)}-${r.p90.toFixed(1)}, median ${r.p50.toFixed(1)}`;
});

check('the rocket was the ISS bottleneck, and is not for the same station today', () => {
  const share = (rocket, assembly) => S.runBuild(S.configure({ massT: 420, rocket, hardware: 'bespoke', assembly }), 1000, 3).share.launch;
  const then = share('shuttle', 'eva'), now = share('falcon9', 'docking');
  assert.ok(then > 0.4 && now < 0.05, `${then} ${now}`);
  return `launch is ${Math.round(then * 100)} % of the time with the Shuttle, ${Math.round(now * 100)} % with Falcon 9`;
});

check('hand-built, ISS size: ten times the launches is never the best lever, at a third or triple the factory rate', () => {
  for (const productionTperYear of [23, 70, 210]) {
    const w = S.robustness({ massT: 420, rocket: 'starshipNow', hardware: { ...S.HARDWARE.bespoke, productionTperYear }, assembly: 'docking' }, 1000);
    assert.ok(w.launch < 0.03, `${productionTperYear} t/yr: ${w.launch}`);
  }
});

check('without noise the finish date equals the hand calculation', () => {
  // 4 pieces: develop 2 y, build 1 y each, fly in 0.1 y, join in 0.05 y.
  const c = { massT: 40, pieceT: 10, flightsPerYear: 10, pSuccess: 1, standdownYears: 0, leadYears: 2, productionTperYear: 10, joinYears: 0.05 };
  const s = S.simulateBuild(c);
  near(s.years, 2 + 4 * 1 + 0.1 + 0.05, 1e-12, 'years');
  assert.deepStrictEqual(Object.values(s.path).map((x) => +x.toFixed(9)), [2, 4, 0.1, 0.05]);
});

check('the critical path always adds up to the whole project', () => {
  const rand = S.rng(5);
  for (const rocket of ['shuttle', 'falcon9', 'starshipNow', 'starshipPlan'])
    for (const hardware of ['bespoke', 'serial'])
      for (const assembly of ['eva', 'docking', 'robots'])
        for (const flightsPerPiece of [1, 11]) {
          const s = S.simulateBuild(S.configure({ massT: 500, rocket, hardware, assembly, flightsPerPiece }), rand);
          near(Object.values(s.path).reduce((a, b) => a + b, 0), s.years, 1e-9, [rocket, hardware, assembly].join());
        }
});

check('a better rocket never makes the project slower', () => {
  const c = S.configure({ massT: 1000, rocket: 'falcon9', hardware: 'industrial', assembly: 'docking' });
  let last = Infinity;
  for (const f of [2, 5, 20, 100, 1000, Infinity]) {
    const y = S.simulateBuild({ ...c, flightsPerYear: f }).years;
    assert.ok(y <= last + 1e-12); last = y;
  }
});

check('perfect rockets that are also instant save at least as much as rockets that are only perfect', () => {
  for (const project of ['iss', 'station', 'moonBase']) for (const hardware of ['bespoke', 'serial']) {
    const c = S.configure({ ...S.PROJECTS[project], rocket: 'starshipNow', hardware, assembly: 'docking' });
    const years = (x) => S.runBuild(x, 150, 1).mean;
    const perfect = years({ ...c, pSuccess: 1 }), teleporter = years({ ...c, pSuccess: 1, flightsPerYear: Infinity });
    assert.ok(teleporter <= perfect + 0.05 && perfect < years(c), `${project}/${hardware}: ${teleporter} ${perfect}`);
  }
});

check('same seed, same answer', () => {
  const c = S.configure({ massT: 420, rocket: 'starshipNow', hardware: 'bespoke', assembly: 'docking' });
  assert.strictEqual(S.runBuild(c, 200, 9).mean, S.runBuild(c, 200, 9).mean);
  assert.notStrictEqual(S.runBuild(c, 200, 9).mean, S.runBuild(c, 200, 10).mean);
});

console.log('Money');
check('launch share of cost is a plain ratio, and Amdahl caps the ISS at 1.85x', () => {
  near(S.launchShareOfCost(1000, 1000), 0.5, 1e-12, 'share');
  near(S.projectSpeedup(12.65 / 27.47, Infinity), 1.85, 0.005, 'ISS with a teleporter');
});
check('making things in space pays off later as launch gets cheaper, sooner at large scale', () => {
  const base = { kappa: 5, years: 10, plantPerKg: 5e4, opsPerYear: 1e8 };
  const prices = [1e5, 1e6, 1e7].map((massKg) => S.breakEvenLaunchPrice({ ...base, massKg }));
  assert.ok(prices[0] > prices[1] && prices[1] > prices[2]);
  // At the break-even price both options must cost the same.
  const L = prices[1], M = 1e6, plant = M / 50;
  near(M * (L + 5), plant * (L + 5e4) + 1e9, 1e-9, 'break-even');
});

console.log('\n' + pass + ' checks passed');
