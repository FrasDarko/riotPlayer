/*
 * climbRhythm.js - the climb's speed set by the limbs' rhythm (the user, 2026-12-14: not a constant speed - the body
 * moves as the legs push it), edited in the "Climb rhythm" card.
 *
 * THE LIMBS' CLOCK: the cycle's phase phi (0..1, two steps: the right foot touches down at 0, the left at 1/2)
 * advances in time:  dphi/dt = f = 1 / Tc  (Tc: the cycle's time at the average speed). Each foot stands for the
 * first `duty` of its own cycle and swings for the rest (the bat's stab follows the left foot by SLOPE.handLead).
 *
 * THE BODY'S SPEED along the slope, a function of the phase - one push per step:
 *   v(phi) = V · r(tau),   tau = 2 phi mod 1 (0: a foot's touchdown, 1: the other's)
 *   r(tau) = m + (1 - m) · b(tau) / b̄,    b(tau) = exp(kappa (cos 2 pi (tau - c) - 1)),   b̄ = mean of b = e^-kappa I0(kappa)
 * b is the von Mises bump (a smooth periodic pulse): c places the push in the step, kappa its sharpness (0: a cosine,
 * 10: a short kick), m the share of the average speed between the pushes (1: a constant speed, 0: she stops between
 * them - a rest step). The mean of r is 1 for any c, kappa, m, so V is the average speed exactly; the peak is
 * m + (1 - m) / b̄. One cycle covers V Tc of slope; the body's share of it from phase a to b is the integral of r -
 * the animation lands each foot where the body will be at its touchdown (M.slope's `cyc`).
 * [D] the default: the push through the stance of the foot that touched down, fastest at its toe-off (c 0.4: the
 * stance is 2 duty of the step), slowest at the touchdown - running's along-the-track speed, lost after the touchdown
 * and won back in the push (Cavagna et al. 1976), here against gravity along the slope; slower, with both feet down
 * part of the step, the body rises in the single stance as on stairs (the pull-up, McFadyen & Winter 1988): move c
 * there. Keep the push inside the stance band of the lanes.
 *
 * Off the average speed (the run's momentum carrying her up, or speeding up from a stop: the base speed u, followed by
 * the physics) the steps are longer and quicker both: the cycle's length V Tc sqrt(u / V) (at least 0.3 of it).
 * Where the leg has less room than a stance needs (steep ground: M.slope's st.room) the steps shorten and come
 * quicker - the speed the one set, the planted feet never dragged.
 */
(function climbRhythm() {
  'use strict';
  const STORE = 'playerAnim.climbRhythm.v2', N = 256;   // (v2: the relaxed climb's defaults)
  // (relaxed - the user, 2026-12-14: two steps a second of 50 cm at 1 m/s, both feet down a part of each step)
  const DEFAULTS = () => ({ tc: 1, duty: 0.58, c: 0.45, m: 0.55, k: 1.2 });
  const PRESETS = {
    bound: { label: 'Bound', title: 'the push through the stance, fastest at the toe-off, slowest at the touchdown', p: { c: 0.4, m: 0.5, k: 1.5 } },
    relaxed: { label: 'Relaxed', title: 'the default: an easy push in the single stance', p: { c: 0.45, m: 0.55, k: 1.2 } },
    smooth: { label: 'Smooth', title: 'a gentle surge', p: { c: 0.45, m: 0.75, k: 1 } },
    rest: { label: 'Rest step', title: 'a short push after the touchdown, nearly still between: the mountaineer\'s rest step', p: { c: 0.25, m: 0.08, k: 6 } },
    even: { label: 'Even', title: 'a constant speed', p: { m: 1 } } };
  let P = DEFAULTS();
  try { const sv = JSON.parse(localStorage.getItem(STORE)); if (sv) Object.assign(P, sv); } catch (e) { /* none */ }
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(P)); } catch (e) { /* private mode */ } };

  // r over one step on a grid, its cumulative (the step's distance share, 0 -> 1) and the bump's mean
  const rS = new Float64Array(N + 1), cS = new Float64Array(N + 1);
  let bMean = 1;
  const bump = (tau, c, k) => Math.exp(k * (Math.cos(2 * Math.PI * (tau - c)) - 1));
  const meanOf = k => { let s = 0; for (let i = 0; i < N; i++) s += bump(i / N, 0, k); return s / N; };
  function rebuild() {
    bMean = meanOf(P.k);
    for (let i = 0; i <= N; i++) rS[i] = P.m + (1 - P.m) * bump(i / N, P.c, P.k) / bMean;
    cS[0] = 0; for (let i = 1; i <= N; i++) cS[i] = cS[i - 1] + (rS[i - 1] + rS[i]) / 2 / N;
    const tot = cS[N]; for (let i = 0; i <= N; i++) cS[i] /= tot;
  }
  rebuild();
  const grid = (A, t) => { const x = t * N, i = Math.max(0, Math.min(N - 1, Math.floor(x))), f = x - i; return A[i] + (A[i + 1] - A[i]) * f; };
  const wrap = x => x - Math.floor(x);
  // the speed's share of the average at the cycle's phase phi
  const r = phi => grid(rS, wrap(2 * phi));
  // the cycle's distance covered from phase 0 to x (any x: whole cycles count 1)
  const cum = x => { const n = Math.floor(2 * x), t = 2 * x - n; return (n + grid(cS, t)) / 2; };
  // ... from phase phi over dp of phase (the share of a cycle's length)
  const ahead = (phi, dp) => cum(phi + dp) - cum(phi);
  // the phase (0..1) by which the share s of the cycle is covered from phase 0
  function phaseAt(s) {
    let lo = 0, hi = 1;
    for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (cum(mid) < s) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }
  const peak = () => P.m + (1 - P.m) / bMean;
  // the push at phase phi: 1 at the speed's peak, 0 at the average, below it between the pushes (0 for an even speed)
  const push = phi => { const pk = peak(); return pk > 1 + 1e-3 ? (r(phi) - 1) / (pk - 1) : 0; };
  const trough = () => P.m + (1 - P.m) * Math.exp(-2 * P.k) / bMean;
  // the cycle at the base speed u (m/s), the average V (m/s): its length (cm) and frequency (1/s) - with `room` (cm, the
  // leg's room on the slope: M.slope's st.room) a stance covers at most room - 16 cm (its margins: 2 at the bottom,
  // SLOPE.topGap at the top, 2 to spare): the steps shorten and come quicker, the speed the one set (the user,
  // 2026-12-15: the climbing speed edited), the planted feet never dragged
  function cycle(u, V, room) {
    V = Math.max(0.05, V); u = Math.max(0, u);
    const L0 = 100 * V * P.tc * Math.max(0.3, Math.sqrt(u / V));
    const Lc = room != null ? Math.min(L0, Math.max(15, room - 16) / Math.max(0.05, ahead(0, P.duty))) : L0;
    return { Lc, f: u * 100 / Lc };
  }

  // ------------------------------------------------------------ the editor
  // a cycle over time: the speed (the average dashed), the touchdowns; below, the swings of the feet and the bat (the
  // foot's speed in its swing: the minimum-jerk bell). Drag: the average's square (V), the cycle's end (Tc), the peak
  // (when in the step, how high: kappa), the trough (m), the swing's start (duty). getV / setV: m/s (the physics' climb);
  // live() -> { phi, v } | null
  function editor(host, getV, setV, live, handLead) {
    host.innerHTML =
      '<canvas style="width:100%;height:200px;display:block;touch-action:none;cursor:crosshair"></canvas>' +
      '<div class="row">' + Object.keys(PRESETS).map(k => '<button data-p="' + k + '" title="' + PRESETS[k].title + '">' + PRESETS[k].label + '</button>').join('') +
      '<button class="cr-def" style="margin-left:auto">Defaults</button></div>';
    const cv = host.querySelector('canvas'), ctx = cv.getContext('2d');
    let drag = null, span = 1, ymax = 10;
    const LANES = ['R foot', 'L foot', 'bat'], laneH = 11;
    const fit = () => { span = P.tc * 1.18; ymax = Math.max(2, Math.ceil(getV() * peak() * 1.15)); };
    fit();
    const geo = () => { const w = cv.clientWidth, h = cv.clientHeight, L = 40, R = 8, Tp = 8, B = 18 + LANES.length * (laneH + 3) + 4;
      return { w, h, L, B, X: t => L + (t / span) * (w - L - R), Y: v => h - B - (v / ymax) * (h - Tp - B),
        T: px => (px - L) / (w - L - R) * span, V: py => (h - B - py) / (h - Tp - B) * ymax, lane: i => h - 18 - (LANES.length - i) * (laneH + 3) }; };
    // the handles' places (chart units: s, m/s)
    const hp = () => { const V = getV(), half = P.tc / 2;
      return { avg: [P.tc, V], tc: [P.tc, 0], peak: [P.c * half, V * peak()], trough: [wrap(P.c + 0.5) * half, V * trough()], duty: [P.duty * P.tc, null] }; };
    // a limb's swing share of the cycle at phase phi (its own phase: phi + off): -1 standing, else 0..1 through its swing
    const swingU = (phi, off) => { const p = wrap(phi + off); return p < P.duty ? -1 : (p - P.duty) / (1 - P.duty); };
    function draw() {
      const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
      if (!w) return;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      const G = geo(), V = getV(), H = hp(), ys = ymax > 12 ? 4 : ymax > 6 ? 2 : 1, ts = span > 2 ? 0.5 : span > 1 ? 0.2 : 0.1;
      ctx.font = '10px system-ui'; ctx.fillStyle = '#6f848e'; ctx.strokeStyle = '#26343d'; ctx.lineWidth = 1; ctx.beginPath();
      for (let v = 0; v <= ymax + 1e-9; v += ys) { ctx.moveTo(G.X(0), G.Y(v)); ctx.lineTo(G.X(span), G.Y(v)); if (v < ymax - ys / 2) ctx.fillText(v, 4, G.Y(v) + 3); }
      for (let t = 0; t <= span + 1e-9; t += ts) { ctx.moveTo(G.X(t), G.Y(0)); ctx.lineTo(G.X(t), G.Y(ymax)); ctx.fillText(t.toFixed(1), G.X(t) - 6, h - 5); }
      ctx.stroke(); ctx.fillText('m/s', 4, 10); ctx.fillText('s', w - 12, h - 5);
      // the touchdowns (R at 0 and Tc, L at Tc/2)
      ctx.strokeStyle = '#3d525e'; ctx.setLineDash([2, 3]); ctx.beginPath();
      for (const t of [0, P.tc / 2, P.tc]) { ctx.moveTo(G.X(t), G.Y(ymax)); ctx.lineTo(G.X(t), G.lane(LANES.length - 1) + laneH); }
      ctx.stroke();
      // the average
      ctx.strokeStyle = '#8fa4ae'; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(G.X(0), G.Y(V)); ctx.lineTo(G.X(P.tc), G.Y(V)); ctx.stroke(); ctx.setLineDash([]);
      // the speed over the cycle (and on into the next, faint)
      for (const [t0, t1, col, lw] of [[0, P.tc, '#e07a5f', 2.2], [P.tc, span, '#5a4a48', 1.4]]) {
        ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
        for (let i = 0; i <= 160; i++) { const t = t0 + (t1 - t0) * i / 160, X = G.X(t), Y = G.Y(V * r(t / P.tc)); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }
        ctx.stroke();
      }
      // the lanes: the swings, the foot's speed in them (the minimum-jerk bell, 30 u^2 (1-u)^2)
      const offs = [0, 0.5, 0.5 + (handLead || 0)];
      LANES.forEach((nm, i) => {
        const y0 = G.lane(i);
        ctx.fillStyle = '#22303a'; ctx.fillRect(G.X(0), y0, G.X(P.tc) - G.X(0), laneH);
        ctx.fillStyle = i === 2 ? '#c9a46a' : '#7fb0c8'; ctx.globalAlpha = 0.85; ctx.beginPath();
        let open = false;
        for (let k = 0; k <= 200; k++) {
          const t = P.tc * k / 200, u = swingU(t / P.tc, offs[i]), X = G.X(t);
          if (u >= 0) { const b = 30 * u * u * (1 - u) * (1 - u) / 1.875; if (!open) { ctx.moveTo(X, y0 + laneH); open = true; } ctx.lineTo(X, y0 + laneH - laneH * (0.25 + 0.75 * b)); }
          else if (open) { ctx.lineTo(X, y0 + laneH); ctx.closePath(); open = false; }
        }
        if (open) { ctx.lineTo(G.X(P.tc), y0 + laneH); ctx.closePath(); }
        ctx.fill(); ctx.globalAlpha = 1;
        ctx.fillStyle = '#8fa4ae'; ctx.fillText(nm, 2, y0 + 9);
      });
      // the handles
      const sq = (p, c) => { ctx.fillStyle = c; ctx.fillRect(G.X(p[0]) - 5, G.Y(p[1]) - 5, 10, 10); };
      const dot = p => { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(G.X(p[0]), G.Y(p[1]), 4.5, 0, 7); ctx.fill(); };
      sq(H.avg, '#8fa4ae'); sq(H.tc, '#e07a5f'); dot(H.peak); dot(H.trough);
      const dx = G.X(H.duty[0]), dy = G.lane(0);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(dx - 2, dy - 2, 4, laneH + 4);
      ctx.fillStyle = '#8fa4ae';
      ctx.fillText('avg ' + V.toFixed(1) + ' m/s', G.X(P.tc) + 8 > G.w - 60 ? G.X(P.tc) - 66 : G.X(P.tc) + 8, G.Y(V) - 6);
      ctx.fillText('Tc ' + P.tc.toFixed(2) + ' s · step ' + (V * P.tc / 2).toFixed(2) + ' m · stance ' + Math.round(P.duty * 100) + '%', G.X(0) + 4, G.Y(0) - 4);
      const L = live && live();
      if (L) { const t = wrap(L.phi) * P.tc; ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.arc(G.X(t), G.Y(Math.min(ymax, L.v)), 4, 0, 7); ctx.fill();
        ctx.fillRect(G.X(t) - 0.5, G.lane(0), 1, LANES.length * (laneH + 3)); }
    }
    // kappa for a peak (r's top, > 1): the peak grows with kappa - bisection
    function kappaFor(pk) {
      let lo = 0.01, hi = 40;
      for (let i = 0; i < 40; i++) { const mid = Math.sqrt(lo * hi); if (P.m + (1 - P.m) / meanOf(mid) < pk) lo = mid; else hi = mid; }
      return Math.sqrt(lo * hi);
    }
    cv.addEventListener('pointerdown', e => {
      const G = geo(), rc = cv.getBoundingClientRect(), mx = e.clientX - rc.left, my = e.clientY - rc.top, H = hp();
      let best = null, bd = 144;
      for (const k of ['avg', 'tc', 'peak', 'trough']) { const d = (G.X(H[k][0]) - mx) ** 2 + (G.Y(H[k][1]) - my) ** 2; if (d < bd) { bd = d; best = k; } }
      const dd = (G.X(H.duty[0]) - mx) ** 2 + (my < G.lane(0) - 3 || my > G.lane(LANES.length - 1) + laneH + 3 ? 1e9 : 0);
      if (dd < bd) best = 'duty';
      if (!best) return;
      drag = best; cv.setPointerCapture(e.pointerId); e.preventDefault();
    });
    cv.addEventListener('pointermove', e => {
      if (!drag) return;
      const G = geo(), rc = cv.getBoundingClientRect(), t = G.T(e.clientX - rc.left), v = G.V(e.clientY - rc.top), V = getV();
      if (drag === 'avg') setV(Math.max(0.3, Math.min(ymax, Math.round(v * 10) / 10)));
      else if (drag === 'tc') P.tc = Math.max(0.15, Math.round(t * 100) / 100);
      else if (drag === 'peak') { P.c = Math.max(0, Math.min(0.999, t / (P.tc / 2))); if (P.m < 1) P.k = kappaFor(Math.max(1.02, v / V)); }
      else if (drag === 'trough') { const q = Math.exp(-2 * P.k) / bMean; P.m = Math.max(0, Math.min(1, (v / V - q) / (1 - q))); }
      else if (drag === 'duty') P.duty = Math.max(0.08, Math.min(0.92, Math.round(t / P.tc * 100) / 100));
      rebuild(); save(); draw();
    });
    const up = () => { if (drag) { drag = null; fit(); draw(); } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    for (const b of host.querySelectorAll('[data-p]')) b.onclick = () => { Object.assign(P, PRESETS[b.dataset.p].p); rebuild(); save(); fit(); draw(); };
    host.querySelector('.cr-def').onclick = () => { P = DEFAULTS(); rebuild(); save(); fit(); draw(); };
    draw();
    return { draw, refresh: () => { fit(); draw(); } };
  }

  window.ClimbRhythm = { r, push, cum, ahead, phaseAt, cycle, editor, peak, trough, get params() { return P; } };
})();
