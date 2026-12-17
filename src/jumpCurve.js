/*
 * jumpCurve.js - the jump's height over time (the jump, the double jump), edited in the "Jump curve" card (curve.js).
 *
 *   the rise:   h(t) = H · U(t / Tu)                0 <= t <= Tu        (U: 0 -> 1; h above the take-off)
 *   the fall:   h(t) = H' · F((t - Tu) / Tf')       Tu <= t <= Tu + Tf' (F: 1 -> 0; back to the take-off's height)
 *   below it:   the physics' gravity, from the curve's last speed, up to the fall speed's cap
 *
 * U and F are cubic Beziers in the unit square (curve.js). The parabola preset is the ballistic one - U(u) = 1 - (1-u)^2,
 * F(u) = 1 - u^2, a Bezier exactly: U's handles (1/3, 2/3), (2/3, 1) - the same jump as constant gravity
 * g = 2 H / Tu^2 with the take-off speed 2 H / Tu. The default (the user, 2026-12-15): the Snappy rise and the Hang
 * fall.
 *
 * RELEASED EARLY (a lower jump): the rest of the rise is shrunk - from the moment of the release its time by c and its
 * height by c^2 (c: the physics' `cut`, "Release keeps"), so the speed drops to c of what it was and the apex comes
 * sooner and lower; for the parabola that is exactly the ballistic jump with its speed cut to c. A fall from a lower
 * apex H' takes Tf' = Tf sqrt(H' / H) (as a free fall would), with F's shape. A head against a ceiling: the fall from
 * there. The curve drives the box's vertical speed (vy = -dh/dt), so collisions stay the physics'.
 */
(function jumpCurve() {
  'use strict';
  const C = window.Curve, STORE = 'playerAnim.jumpCurve.v2', STORE1 = 'playerAnim.jumpCurve.v1', M = 25;
  // her height (m), the rig's stature: the jumps' heights are factors of it, H = k x her height
  const STATURE = ((window.Rock && Rock.actor && Rock.actor.rig) ? Rock.actor.rig.DEFAULT.stature : 175) / 100;
  const PARA = f => (f ? [1 / 3, 1, 2 / 3, 2 / 3] : [1 / 3, 2 / 3, 2 / 3, 1]);
  const PRESETS = {
    para: { label: 'Parabola', title: 'constant gravity: the physical jump', fn: PARA },
    hang: { label: 'Hang', title: 'a long float at the top', fn: f => (f ? [0.6, 1, 0.85, 0.45] : [0.12, 0.62, 0.4, 1]) },
    snap: { label: 'Snappy', title: 'fast off the ground, a short top, a hard fall', fn: f => (f ? [0.3, 1, 0.55, 0.15] : [0.08, 0.7, 0.45, 1]) },
    linear: { label: 'Linear', title: 'constant speed up and down', fn: f => (f ? [1 / 3, 2 / 3, 2 / 3, 1 / 3] : [1 / 3, 1 / 3, 2 / 3, 2 / 3]) } };
  // (the old physics: take-off 720 / 640 u/s under 2200 u/s^2 - 4.71 m in 0.33 s, the double jump 3.72 m in 0.29 s)
  // (the shapes: the user's, 2026-12-15 - the Snappy rise and the Hang fall)
  // (the heights - the user, 2026-12-17: the jump 3.5 m, the double jump 1.7 m, as factors of her height: 2 and 0.97 of
  // 1.75 m (1.70 m). Their times kept: timed as a real jump - the landings and the double jump's salto are by them)
  const withH = P => { for (const k of ['jump', 'double']) P[k].h = P[k].k * STATURE; return P; };
  const DEFAULTS = () => withH({
    jump: { k: 2, tu: 0.33, tf: 0.33, a: PRESETS.snap.fn(false), d: PRESETS.hang.fn(true) },
    double: { k: 0.97, tu: 0.29, tf: 0.29, a: PRESETS.snap.fn(false), d: PRESETS.hang.fn(true) } });

  let prof = DEFAULTS();
  // (saved: as it was left; saved before the heights were factors (v1) - its shapes only, the heights and times anew)
  try { const sv = JSON.parse(localStorage.getItem(STORE));
    if (sv) for (const k of ['jump', 'double']) { const o = sv[k] || {}; for (const f of ['k', 'tu', 'tf', 'a', 'd']) if (o[f] != null) prof[k][f] = o[f]; }
    else { const s1 = JSON.parse(localStorage.getItem(STORE1)); if (s1) for (const k of ['jump', 'double']) { const o = s1[k] || {}; for (const f of ['a', 'd']) if (o[f]) prof[k][f] = o[f]; } }
    withH(prof); } catch (e) { /* none */ }
  const tabs = {};
  function rebuild() { for (const k of ['jump', 'double']) tabs[k] = { a: C.table(prof[k].a, false), d: C.table(prof[k].d, true) }; }
  rebuild();
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(prof)); } catch (e) { /* private mode */ } };

  // ------------------------------------------------------------ a jump's state (units: u, s; h up)
  // { kind, ph: 'rise' | 'fall' | 'free', u, rate (du/dt), base, scale (the rise: h = base + scale H U(u)), Ha (the
  // fall's apex), h, cut, vEnd }
  function start(kind) {
    const P = prof[kind];
    return { kind, ph: 'rise', u: 0, rate: 1 / Math.max(0.02, P.tu), base: 0, scale: 1, H: P.h * M, Ha: 0, h: 0, cut: false, vEnd: 0 };
  }
  const heightOf = J => J.ph === 'rise' ? J.base + J.scale * J.H * C.at(tabs[J.kind].a, J.u) : J.ph === 'fall' ? J.Ha * C.at(tabs[J.kind].d, J.u) : J.h;
  function toFall(J, Ha, u0) {
    J.ph = 'fall'; J.Ha = Math.max(0, Ha); J.u = u0 || 0;
    J.rate = 1 / Math.max(0.02, prof[J.kind].tf * Math.sqrt(Math.max(1e-3, J.Ha / J.H)));
    if (J.Ha <= 0.01) J.ph = 'free';
  }
  // one step: the vertical speed (y down) that follows the curve over dt, or null once the curve is over (gravity)
  function vy(J, dt) {
    if (J.ph === 'free') return null;
    const h0 = J.h;
    let rest = dt;
    if (J.ph === 'rise') {
      const du = J.rate * rest;
      if (J.u + du < 1) { J.u += du; rest = 0; }
      else { rest -= (1 - J.u) / J.rate; J.u = 1; toFall(J, heightOf(J)); }
    }
    if (J.ph === 'fall' && rest > 0) {
      const du = J.rate * rest, T = tabs[J.kind].d;
      if (J.u + du < 1) { J.u += du; rest = 0; }
      else {
        rest -= (1 - J.u) / J.rate;
        // (the speed it ends with: the curve's last slope - below the take-off's height the box falls on from it)
        J.vEnd = J.Ha * J.rate * (C.at(T, 0.995) - C.at(T, 1)) / 0.005;
        J.ph = 'free'; J.u = 1; J.h = -J.vEnd * rest;
        return (h0 - J.h) / dt;
      }
    }
    J.h = heightOf(J);
    return (h0 - J.h) / dt;
  }
  // the jump key let go: the rest of the rise shrunk (time x c, height x c^2), once
  function release(J, c) {
    if (J.ph !== 'rise' || J.cut || !(c < 1)) return;
    J.cut = true; c = Math.max(0.05, c);
    J.scale *= c * c; J.base = J.h - J.scale * J.H * C.at(tabs[J.kind].a, J.u); J.rate /= c;
  }
  // the head against a ceiling: the fall from here
  function bump(J) { if (J.ph === 'rise') toFall(J, J.h); }
  // a stepper for the prediction (the animation's landing): a copy of J, (dt) -> vy or null
  function predictor(J) { const c = Object.assign({}, J); return dt => vy(c, dt); }
  // the whole flight to the take-off's height, held (releaseAt null) or let go at releaseAt s, with the gravity after
  // (for the chart and the physics card): [[t, h m], ...], apex m, the landing speed there (m/s)
  function simulate(kind, releaseAt, c) {
    const J = start(kind), dt = 1 / 240, out = [[0, 0]];
    let t = 0, apex = 0;
    for (let i = 0; i < 2400 && J.ph !== 'free'; i++) {
      if (releaseAt != null && t >= releaseAt) release(J, c);
      vy(J, dt); t += dt; apex = Math.max(apex, J.h); out.push([t, J.h / M]);
    }
    return { pts: out, apex: apex / M, vLand: J.vEnd / M, t };
  }

  // ------------------------------------------------------------ the editor (the tap jump dashed: let go at once)
  function editor(host, getCut, getJ, after) {
    return C.editor(host, {
      tabs: [{ key: 'jump', label: 'Jump', color: '#9ad46a' }, { key: 'double', label: 'Double', color: '#c78ae0' }],
      prof: () => prof, k1: 'tu', k2: 'tf', gap: 0, tables: k => tabs[k],
      getY: k => prof[k].h, setY: (k, v) => { prof[k].k = v / STATURE; prof[k].h = v; }, yUnit: 'm', yMin: 0.1, yRound: 0.05,
      yMax: () => Math.max(2, Math.ceil(Math.max(prof.jump.h, prof.double.h) * 1.25)),
      names: { t1: 'Tu', t2: 'Tf', y: 'H', a: 'rise', d: 'fall' }, presets: PRESETS,
      onChange: () => { rebuild(); save(); }, onDefaults: () => { prof = DEFAULTS(); }, after,
      extra: (ctx, G, k) => {
        const s = simulate(k, 0, getCut());
        ctx.strokeStyle = '#6f848e'; ctx.lineWidth = 1.2; ctx.setLineDash([4, 3]); ctx.beginPath();
        s.pts.forEach((p, i) => (i ? ctx.lineTo(G.X(p[0]), G.Y(p[1])) : ctx.moveTo(G.X(p[0]), G.Y(p[1])))); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#6f848e'; ctx.fillText('tap ' + s.apex.toFixed(2) + ' m', G.X(s.t * 0.5) - 16, G.Y(s.apex) - 5);
      },
      live: () => {
        const J = getJ(); if (!J || J.ph === 'free') return null;
        const P = prof[J.kind];
        return { key: J.kind, t: J.ph === 'rise' ? J.u * P.tu : P.tu + J.u * P.tf * Math.sqrt(Math.max(1e-3, J.Ha / J.H)), y: J.h / M };
      } });
  }

  window.JumpCurve = { start, vy, release, bump, predictor, simulate, editor, STATURE, get profiles() { return prof; } };
})();
