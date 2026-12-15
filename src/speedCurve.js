/*
 * speedCurve.js - the player's ground speed over time (run, walk), edited in the "Speed curve" card (curve.js).
 *
 *   speeding up from 0:   v(t) = V · A(t / Ta)                      0 <= t <= Ta      (A: 0 -> 1)
 *   cruising:             v(t) = V                                                     (V: the run or walk speed)
 *   slowing down:         v(t) = V · D((t - t0) / Td)               t0 <= t <= t0 + Td (D: 1 -> 0)
 *
 * A and D are cubic Beziers in the unit square (curve.js). The default shape is the sprint start's exponential
 * (Furusawa, Hill & Parkinson 1927; the model used for sprint acceleration since): v = V (1 - e^(-t/tau)), here
 * normalized to reach V at Ta: A(u) = (1 - e^(-k u)) / (1 - e^(-k)), k = Ta / tau the sharpness (k -> 0: a straight
 * line, a constant acceleration). The stop mirrors it: D(u) = (e^(-k u) - e^(-k)) / (1 - e^(-k)) - the hardest
 * braking at once, easing into the stand. (The walk's default; the run's is the user's own, 2026-12-15: an S-shaped
 * speed-up, and the stop's braking eased in.)
 *
 * The physics keeps no clock: a change of input mid-way (let go while speeding up, a turn-around, walk -> run) goes
 * on from where the current speed lies on the curve - u = A^-1(v / V), then v = V A(u + dt / Ta) - so the curve holds
 * for every start, and walk -> run starts the run's curve at the walk speed's point.
 */
(function speedCurve() {
  'use strict';
  const C = window.Curve, STORE = 'playerAnim.speedCurve.v1';

  // the exponential as a Bezier (its end tangents; P1 shortened to stay in the square)
  function expCurve(k, falling) {
    const e = Math.exp(-k), s0 = k / (1 - e), s1 = k * e / (1 - e), h = Math.min(1 / 3, 1 / s0);
    return falling ? [h, 1 - h * s0, 2 / 3, s1 / 3] : [h, h * s0, 2 / 3, 1 - s1 / 3];
  }
  const PRESETS = {
    linear: { label: 'Linear', title: 'constant acceleration', fn: f => (f ? [1 / 3, 2 / 3, 2 / 3, 1 / 3] : [1 / 3, 1 / 3, 2 / 3, 2 / 3]) },
    exp2: { label: 'Exp 2', title: 'exponential, k = 2', fn: f => expCurve(2, f) },
    exp4: { label: 'Exp 4', title: 'exponential, k = 4', fn: f => expCurve(4, f) },
    exp8: { label: 'Exp 8', title: 'exponential, k = 8: very abrupt', fn: f => expCurve(8, f) },
    smooth: { label: 'S', title: 'slow - fast - slow', fn: f => (f ? [0.42, 1, 0.58, 0] : [0.42, 0, 0.58, 1]) } };
  const DEFAULTS = () => ({
    // (the run: the user's, 2026-12-15 - a speed-up slow, fast, slow over 0.24 s; the stop's start eased)
    run: { ta: 0.24, td: 0.14, a: [0.42, 0, 0.424, 1], d: [0.485, 0.074, 2 / 3, 0.052] },
    walk: { ta: 0.15, td: 0.1, a: expCurve(3, false), d: expCurve(3, true) } });

  let prof = DEFAULTS();
  try { const sv = JSON.parse(localStorage.getItem(STORE)); if (sv) for (const g of ['run', 'walk']) Object.assign(prof[g], sv[g] || {}); } catch (e) { /* none */ }
  const tabs = {};
  function rebuild() { for (const g of ['run', 'walk']) tabs[g] = { a: C.table(prof[g].a, false), d: C.table(prof[g].d, true) }; }
  rebuild();
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(prof)); } catch (e) { /* private mode */ } };

  // the ground speed one step on: v the signed speed now, target the signed speed wanted (0, ±walk, ±run), speeds
  // { run, walk } (u/s), walking: the gait pressed. Faster than the run (off a slope) it comes down at the run's
  // average braking rate.
  const state = { gait: 'run', kind: 'idle', u: 0, v: 0 };
  function step(v, target, dt, speeds, walking) {
    const s = Math.sign(v) || Math.sign(target), a = Math.abs(v);
    const want = target * s > 0 ? Math.abs(target) : 0;   // (a turn-around: down to 0 first)
    let out = a;
    if (a < want - 1e-6) {
      const g = walking ? 'walk' : 'run', V = speeds[g], T = tabs[g].a;
      const u = Math.min(1, C.inv(T, a / V) + dt / Math.max(1e-4, prof[g].ta));
      out = Math.min(want, V * C.at(T, u));
      if (out <= a) out = Math.min(want, a + 1e-3);   // (a flat spot of the curve: it still moves on)
      Object.assign(state, { gait: g, kind: 'acc', u });
    } else if (a > want + 1e-6) {
      const g = a > speeds.walk + 1e-6 ? 'run' : 'walk', V = speeds[g], P = prof[g], T = tabs[g].d;
      let u;
      if (a > V) { out = Math.max(want, a - V / Math.max(1e-4, P.td) * dt); u = 0; }
      else { u = Math.min(1, C.inv(T, a / V) + dt / Math.max(1e-4, P.td)); out = Math.max(want, V * C.at(T, u)); if (out >= a) out = Math.max(want, a - 1e-3); }
      Object.assign(state, { gait: g, kind: 'dec', u });
    } else Object.assign(state, { gait: walking ? 'walk' : 'run', kind: want > 0 ? 'cruise' : 'idle', u: 0 });
    state.v = out;
    return s * out;
  }

  // the editor: getSpeed / setSpeed(gait, m/s) - the physics' own run / walk parameter
  const GAP = 0.3;
  function editor(host, getSpeed, setSpeed) {
    return C.editor(host, {
      tabs: [{ key: 'run', label: 'Run', color: '#e0a030' }, { key: 'walk', label: 'Walk', color: '#5fb8d8' }],
      prof: () => prof, k1: 'ta', k2: 'td', gap: GAP, tables: k => tabs[k],
      getY: getSpeed, setY: setSpeed, yUnit: 'm/s', yMin: 0.3, yRound: 0.1, yMax: () => 12,
      names: { t1: 'Ta', t2: 'Td', y: 'V', a: 'speed-up', d: 'stop' }, presets: PRESETS,
      onChange: () => { rebuild(); save(); }, onDefaults: () => { prof = DEFAULTS(); },
      live: () => {
        if (state.kind === 'idle') return null;
        const P = prof[state.gait], t = state.kind === 'acc' ? state.u * P.ta : state.kind === 'dec' ? P.ta + GAP + state.u * P.td : P.ta + GAP / 2;
        return { key: state.gait, t, y: state.v / 25 };
      } });
  }

  window.SpeedCurve = { step, editor, state, get profiles() { return prof; }, tabs, expCurve };
})();
