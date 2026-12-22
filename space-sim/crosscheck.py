#!/usr/bin/env python3
"""Independent check of the rocket trajectories in results.json.

Re-flies the three real rockets with SciPy's DOP853 integrator at a relative
tolerance of 1e-10. Written from the equations of motion and shares no code with
model.js, so a mistake in one of them shows up as a disagreement.

Needs numpy and scipy. Run after run.js:  python3 space-sim/crosscheck.py
"""
import json
import math
import sys
from pathlib import Path

import numpy as np
from scipy.integrate import solve_ivp

MU, RE, OMEGA, G0, P0 = 3.986004418e14, 6378137.0, 7.2921159e-5, 9.80665, 101325.0

# US Standard Atmosphere 1976: base altitude, temperature, lapse rate, pressure
ATM = [(0, 288.15, -0.0065, 101325), (11e3, 216.65, 0, 22632.06), (20e3, 216.65, 0.001, 5474.889),
       (32e3, 228.65, 0.0028, 868.0187), (47e3, 270.65, 0, 110.9063), (51e3, 270.65, -0.0028, 66.93887),
       (71e3, 214.65, -0.002, 3.95642), (84852, 186.946, 0, 0.3734)]

# thrust N, Isp s, masses kg
FALCON9 = dict(diameter=3.7, g_max=5, latitude=28.5, vertical=12, coast=8, fairing=1900, fairing_after=45, reserve=0,
               s1=dict(dry=25600, prop=395700, sea=7607e3, vac=8227e3, isp=311), s2=dict(dry=3900, prop=92670, vac=981e3, isp=348))
ROCKETS = {
    'falcon9': FALCON9,
    'falcon9Reused': {**FALCON9, 'reserve': round(90 * 7607e3 / 9 / (282 * G0))},
    'electron': dict(diameter=1.2, g_max=8, latitude=39.3, vertical=10, coast=6, fairing=44, fairing_after=30, reserve=0,
                     s1=dict(dry=950, prop=9250, sea=190e3, vac=209.5e3, isp=311), s2=dict(dry=250, prop=2000, vac=25.8e3, isp=343)),
}


def air(h):
    """Pressure, density and speed of sound at altitude h."""
    if h > 200e3:
        return 0.0, 0.0, 274.0
    geo = max(0.0, 6356766 * h / (6356766 + h))
    base, temp, lapse, press = [row for row in ATM if geo >= row[0]][-1]
    t = temp + lapse * (geo - base)
    p = press * math.exp(-0.0341632 * (geo - base) / temp) if lapse == 0 else press * (temp / t) ** (0.0341632 / lapse)
    return p, p / (287.053 * t), math.sqrt(1.4 * 287.053 * t)


def drag_coefficient(mach):
    return float(np.interp(mach, [0, 0.8, 1.05, 1.5, 2, 3, 5, 10], [0.3, 0.32, 0.5, 0.45, 0.38, 0.28, 0.22, 0.2]))


def fly(v, payload, kick, a, b):
    """State is [radius, radial speed, tangential speed, mass] in a frame that does not rotate."""
    spin = OMEGA * math.cos(math.radians(v['latitude']))
    area = math.pi * v['diameter'] ** 2 / 4
    s1, s2 = v['s1'], v['s2']

    def rhs(t, y, mode, vac, sea, isp, t0):
        r, vr, vt, m = y
        p, rho, sound = air(r - RE)
        ut = vt - spin * r
        u = math.hypot(vr, ut)
        drag = 0.5 * rho * u * u * drag_coefficient(u / sound) * area if u > 0 else 0.0
        throttle = min(1, v['g_max'] * m * G0 / vac) if vac else 0.0
        thrust = throttle * vac - (vac - sea) * p / P0
        if mode == 'vertical':
            up, along = 1.0, 0.0
        elif mode == 'gravity turn':
            up, along = vr / u, ut / u
        else:
            angle = math.atan(a + b * (t - t0))
            up, along = math.sin(angle), math.cos(angle)
        ex, ey = (vr / u, ut / u) if u > 0 else (0.0, 0.0)
        return [vr,
                vt * vt / r - MU / r ** 2 + (thrust * up - drag * ex) / m,
                -vr * vt / r + (thrust * along - drag * ey) / m,
                -throttle * vac / (isp * G0)]

    def segment(y, t, args, until=None, down_to=None):
        stop = None
        if down_to is not None:
            stop = lambda _t, state, *_: state[3] - down_to
            stop.terminal = True
        s = solve_ivp(rhs, (t, until or t + 2000), y, method='DOP853', rtol=1e-10, atol=1e-8, args=args, events=stop, max_step=1.0)
        return list(s.y[:, -1]), s.t[-1]

    first = (s1['vac'], s1['sea'], s1['isp'], 0.0)
    m0 = s1['dry'] + s1['prop'] + s2['dry'] + s2['prop'] + v['fairing'] + payload
    y, t = segment([RE, 0.0, spin * RE, m0], 0.0, ('vertical', *first), until=v['vertical'])
    u = math.hypot(y[1], y[2] - spin * y[0])
    y[1], y[2] = u * math.cos(kick), spin * y[0] + u * math.sin(kick)
    y, t = segment(y, t, ('gravity turn', *first), down_to=m0 - (s1['prop'] - v['reserve']))
    y[3] -= s1['dry'] + v['reserve']
    y, t = segment(y, t, ('vertical', 0.0, 0.0, 1.0, 0.0), until=t + v['coast'])
    second = ('steered', s2['vac'], s2['vac'], s2['isp'], t)
    y, t = segment(y, t, second, until=t + v['fairing_after'])
    y[3] -= v['fairing']
    return segment(y, t, second, down_to=s2['dry'] + payload)


def main():
    results = json.loads((Path(__file__).parent / 'results.json').read_text())
    orbit = math.sqrt(MU / (RE + 200e3))
    agrees = True
    for name, v in ROCKETS.items():
        run = results['ascent'][name]
        c = run['controls']
        payload = run['end']['m'] - v['s2']['dry']
        y, t = fly(v, payload, c['kick'], c['a'], c['b'])
        height, radial, along = y[0] - RE - 200e3, y[1], y[2] - orbit
        agrees &= abs(height) < 1000 and abs(radial) < 5 and abs(along) < 5
        print(f'{name:14s} {payload:7.0f} kg  off by {height:+7.1f} m, {radial:+.2f} m/s radial, {along:+.2f} m/s along track')
    print('AGREES' if agrees else 'DISAGREES', '(limit 1 km and 5 m/s)')
    return 0 if agrees else 1


if __name__ == '__main__':
    sys.exit(main())
