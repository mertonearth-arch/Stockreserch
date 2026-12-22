#!/usr/bin/env node
'use strict';
// Runs every simulation, prints the results and writes results.json.
//   node space-sim/run.js
const fs = require('fs');
const path = require('path');
const S = require('./model');

const round = (x, d = 2) => (Number.isFinite(x) ? +x.toFixed(d) : null);
const out = {};

// 1. Trajectories
const V = S.VEHICLES;
// Air launch: dropped at 11 km and 230 m/s, nose 25 degrees up. How long to hold
// the climb angle before turning is a second free parameter, so sweep it too.
const airLaunched = (v) => [50, 70, 90, 110]
  .map((holdTime) => S.maxPayload(v, { airLaunch: { altitude: 11000, speed: 230, gamma: 25 * Math.PI / 180, holdTime } }))
  .filter(Boolean).sort((a, b) => b.payload - a.payload)[0];
const ascents = {
  falcon9: S.maxPayload(V.falcon9),
  falcon9Reused: S.maxPayload(V.falcon9Reused),
  electron: S.maxPayload(V.electron),
  electronAir: airLaunched(V.electron),
  falcon9Kourou: S.maxPayload(V.falcon9, { latitude: 5.2 }),
  falcon9Esrange: S.maxPayload(V.falcon9, { latitude: 67.9 }),
};
const published = { falcon9: V.falcon9.published, falcon9Reused: V.falcon9Reused.published, electron: V.electron.published };
out.ascent = {};
for (const [k, r] of Object.entries(ascents)) {
  out.ascent[k] = { payload: Math.round(r.payload), published: published[k] || null, seconds: Math.round(r.timeToOrbit),
    maxG: round(r.maxG, 1), maxQkPa: round(r.maxQ / 1000, 1), stagingSpeed: Math.round(r.stagingSpeed), controls: r.controls,
    end: { r: r.flight.r, vr: r.flight.vr, vt: r.flight.vt, m: r.flight.m, t: r.flight.t } };
}
const A = out.ascent;
console.log('Trajectories to 200 km');
for (const k in A) console.log(' ', k.padEnd(15), String(A[k].payload).padStart(6) + ' kg', A[k].published ? `(published ${A[k].published}, ${round((A[k].payload / A[k].published - 1) * 100, 1)} %)` : '', A[k].seconds + ' s');
out.airLaunchGain = round(A.electronAir.payload / A.electron.payload - 1, 3);
out.esrangeLoss = round(1 - A.falcon9Esrange.payload / A.falcon9.payload, 3);
out.kourouGain = round(A.falcon9Kourou.payload / A.falcon9.payload - 1, 3);
console.log(`  air launch ${out.airLaunchGain * 100} %, Esrange -${out.esrangeLoss * 100} %, Kourou +${out.kourouGain * 100} %`);

// 2. Shortcuts
out.elevator = Object.fromEntries(Object.entries(S.FIBRES).map(([k, f]) => [k, S.taperRatio(f.strength, f.density, 2)]));
out.elevatorTripDays = round(35786 / 200 / 24, 1); // at 200 km/h
out.track3gKm = Math.round(S.trackLength(7800, 3) / 1000);
out.track3gMoonKm = Math.round(S.trackLength(1680, 3) / 1000);
out.spinG = Math.round(S.spinG(2200, 45));
out.polar = { esrange: Math.round(S.siteSpeed(67.9, 97.4)), florida: Math.round(S.siteSpeed(28.5, 97.4)) };
console.log('\nShortcuts', JSON.stringify({ elevatorTaperSafety2: Object.fromEntries(Object.entries(out.elevator).map(([k, v]) => [k, v.toExponential(1)])), tripDays: out.elevatorTripDays, track3gKm: out.track3gKm, moonKm: out.track3gMoonKm, spinG: out.spinG, polar: out.polar }));

// 3. The ISS, replayed
const design = (Date.UTC(1998, 10, 20) - Date.UTC(1984, 0, 25)) / 31557600000;
const assembly = (Date.UTC(2011, 6, 21) - Date.UTC(1998, 10, 20)) / 31557600000;
const issShuttle = { ...S.configure({ massT: 420, rocket: 'shuttle', hardware: 'bespoke', assembly: 'eva' }), leadYears: 0, productionTperYear: 1e9 };
const hind = S.runBuild(issShuttle, 5000, 3);
out.iss = { design: round(design, 1), assembly: round(assembly, 1), total: round(design + assembly, 1), maxSpeedup: round(S.projectSpeedup(assembly / (design + assembly), Infinity)),
  hindcast: [round(hind.p10, 1), round(hind.p50, 1), round(hind.p90, 1)], daysOfSpaceX2025: Math.round((420 / 2330) * 365) };
// Counted from the 1993 redesign instead, the rocket was most of the wait.
const redesign = (Date.UTC(1998, 10, 20) - Date.UTC(1993, 2, 9)) / 31557600000;
out.iss.from1993 = { design: round(redesign, 1), total: round(redesign + assembly, 1), launchShare: round(assembly / (redesign + assembly)), maxSpeedup: round(S.projectSpeedup(assembly / (redesign + assembly), Infinity)) };
const whole = S.runBuild(S.configure({ massT: 420, rocket: 'shuttle', hardware: 'bespoke', assembly: 'eva' }), 2000, 3);
out.iss.wholeProjectSimulated = { p10: round(whole.p10, 1), p50: round(whole.p50, 1), p90: round(whole.p90, 1), launchShare: round(whole.share.launch) };
console.log('\nISS', JSON.stringify(out.iss));

// 4. Build something: every project, rocket and way of making hardware
out.builds = [];
console.log('\nBuilds (finished modules that dock themselves)');
for (const project of Object.keys(S.PROJECTS)) {
  const P = S.PROJECTS[project];
  for (const hardware of ['bespoke', 'industrial', 'serial']) {
    for (const rocket of ['falcon9', 'starshipNow', 'starshipPlan', 'teleporter']) {
      if (rocket === 'falcon9' && P.flightsPerPiece > 1) continue;
      const c = S.configure({ ...P, rocket, hardware, assembly: 'docking' });
      const r = S.runBuild(c, 500, 1), cost = S.buildCost(c, r.flights);
      out.builds.push({ project, hardware, rocket, p10: round(r.p10, 1), p50: round(r.p50, 1), p90: round(r.p90, 1), flights: Math.round(r.flights),
        share: Object.fromEntries(Object.entries(r.share).map(([k, v]) => [k, round(v)])), costB: round(cost.total / 1e9, 1), launchCostShare: round(cost.launchShare) });
      const b = out.builds[out.builds.length - 1];
      console.log(' ', project.padEnd(10), hardware.padEnd(10), rocket.padEnd(12), `${b.p50} y (${b.p10}-${b.p90})`.padEnd(24), `launch ${Math.round(b.share.launch * 100)} % of path`.padEnd(22), `$${b.costB}B, launch ${Math.round(b.launchCostShare * 100)} % of cost`);
    }
  }
}

// 5. Which lever, and does the answer survive being wrong about every input?
out.levers = {};
console.log('\nYears saved by each lever, Starship today');
for (const project of Object.keys(S.PROJECTS)) for (const hardware of ['bespoke', 'serial']) {
  const c = S.configure({ ...S.PROJECTS[project], rocket: 'starshipNow', hardware, assembly: 'docking' });
  const l = S.leverRanking(c, 300, 1);
  out.levers[project + '/' + hardware] = Object.fromEntries(l.map((x) => [x.key, round(x.saved, 1)]));
  console.log(' ', (project + '/' + hardware).padEnd(22), l.map((x) => x.key + ' ' + round(x.saved, 1)).join(', '));
}
out.robust = {};
console.log('\nBest lever in 2,000 redrawn worlds (launch gets x10, everything else x2)');
for (const project of Object.keys(S.PROJECTS)) for (const hardware of ['bespoke', 'serial']) {
  const w = S.robustness({ ...S.PROJECTS[project], rocket: 'starshipNow', hardware, assembly: 'docking' });
  out.robust[project + '/' + hardware] = Object.fromEntries(Object.entries(w).map(([k, v]) => [k, round(v, 3)]));
  console.log(' ', (project + '/' + hardware).padEnd(22), Object.entries(w).map(([k, v]) => k + ' ' + Math.round(v * 100) + ' %').join(', '));
}

// 6. How big must a project be before the rocket is the bottleneck?
out.crossover = {};
for (const hardware of ['bespoke', 'industrial', 'serial']) for (const rocket of ['falcon9', 'starshipNow']) {
  const m = S.launchCrossover(rocket, hardware, 'docking');
  out.crossover[hardware + '/' + rocket] = Number.isFinite(m) ? Math.round(m / 10) * 10 : null;
}
console.log('\nLaunching takes more than half the project above (t, null = never below 30,000 t):', JSON.stringify(out.crossover));

// 7. Money
const PRICE = { shuttle: 1.5e9 / 27500, falcon9: 74e6 / 17500, starshipNow: 90e6 / 52000, starshipPlan: 10e6 / 100000 };
out.pricePerKg = Object.fromEntries(Object.entries(PRICE).map(([k, v]) => [k, Math.round(v)]));
out.issHardwarePerKg = Math.round((100e9 - 37 * 1.5e9) / 420000);
out.breakEven = [100, 1000, 10000].map((t) => ({ t, price: Math.round(S.breakEvenLaunchPrice({ massKg: t * 1000, kappa: 5, years: 10, plantPerKg: 5e4, opsPerYear: 1e8 })) }));
console.log('$/kg', JSON.stringify(out.pricePerKg), 'ISS hardware', out.issHardwarePerKg, 'make-in-space break-even', JSON.stringify(out.breakEven));

fs.writeFileSync(path.join(__dirname, 'results.json'), JSON.stringify(out, null, 1) + '\n');
