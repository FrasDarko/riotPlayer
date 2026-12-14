/*
 * curve.js - the editable two-part curves (the ground speed: speedCurve.js; the jump: jumpCurve.js).
 *
 * A curve is a quantity over time in two parts, each a cubic Bezier in the unit square (the same kind as CSS easing):
 *   B(s) = (1-s)^3 P0 + 3 (1-s)^2 s P1 + 3 (1-s) s^2 P2 + s^3 P3,  B = (time fraction, value fraction)
 *   the rising part A: P0 = (0, 0), P3 = (1, 1);   the falling part D: P0 = (0, 1), P3 = (1, 0)
 * P1 and P2 the handles [x1, y1, x2, y2], kept in the square. Then both coordinates are monotonic in s (the Bernstein
 * derivative stays >= 0: (y1 - y2)^2 <= y1 (1 - y2) on the square), so each part is a function of time with an inverse.
 * Scaled: the rise over T1 up to Y, the fall over T2 from Y; between them a constant `gap` (the speed's cruise).
 */
(function curve() {
  'use strict';
  const N = 256;
  // a lookup table of B(s): xs rising, ys rising (A) or falling (D)
  function table(c, falling) {
    const y0 = falling ? 1 : 0, y3 = 1 - y0, xs = new Float64Array(N + 1), ys = new Float64Array(N + 1);
    for (let i = 0; i <= N; i++) {
      const s = i / N, m = 1 - s, b1 = 3 * m * m * s, b2 = 3 * m * s * s, b3 = s * s * s;
      xs[i] = b1 * c[0] + b2 * c[2] + b3;
      ys[i] = m * m * m * y0 + b1 * c[1] + b2 * c[3] + b3 * y3;
    }
    return { xs, ys, falling };
  }
  // the value at q of the column `to`, where the column `from` (monotonic, rising when sign > 0) passes q
  function lookup(from, to, q, sign) {
    let lo = 0, hi = N;
    if (sign * (q - from[0]) <= 0) return to[0];
    if (sign * (q - from[N]) >= 0) return to[N];
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (sign * (from[mid] - q) < 0) lo = mid; else hi = mid; }
    const d = from[hi] - from[lo], f = d ? (q - from[lo]) / d : 0;
    return to[lo] + (to[hi] - to[lo]) * f;
  }
  const at = (T, u) => lookup(T.xs, T.ys, u, 1);                     // the value fraction at time fraction u
  const inv = (T, y) => lookup(T.ys, T.xs, y, T.falling ? -1 : 1);   // the time fraction where it is y

  // ------------------------------------------------------------ the editor
  // editor(host, o): a canvas in `host` with every tab's curve (the edited one bright, with its handles).
  // o: tabs [{ key, label, color }], prof() -> { key: { [k1]: T1 s, [k2]: T2 s, a: [4], d: [4] } }, k1, k2, gap (s),
  //    tables(key) -> { a, d }, getY(key) / setY(key, v) (the top value in chart units), yUnit, yMin, yRound,
  //    yMax(), names { t1, t2, y, a, d }, presets { id: { label, title, fn(falling) -> [4] } }, onChange(),
  //    onDefaults(), after() (after any edit), extra(ctx, G, key) (more drawing), live() -> { key, t, y } | null (the player's point)
  // -> { draw, refresh }
  function editor(host, o) {
    host.innerHTML =
      '<div class="row">' + o.tabs.map((t, i) => '<button data-g="' + t.key + '"' + (i ? '' : ' class="on"') + '>' + t.label + '</button>').join('') +
      '<span style="margin-left:auto;color:#8fa4ae">shape: <b class="cv-ph"></b></span></div>' +
      '<canvas style="width:100%;height:180px;display:block;touch-action:none;cursor:crosshair"></canvas>' +
      '<div class="row">' + Object.keys(o.presets).map(k => '<button data-p="' + k + '" title="' + o.presets[k].title + '">' + o.presets[k].label + '</button>').join('') +
      '<button class="cv-def" style="margin-left:auto">Defaults</button></div>';
    const cv = host.querySelector('canvas'), ctx = cv.getContext('2d');
    let key = o.tabs[0].key, phase = 'a', drag = null, span = 1, ymax = 1;
    const fit = () => { const P = o.prof();
      span = Math.max(0.6, ...o.tabs.map(t => P[t.key][o.k1] + o.gap + P[t.key][o.k2])) * 1.25; ymax = o.yMax(); };
    fit();
    const geo = () => { const w = cv.clientWidth, h = cv.clientHeight, L = 28, R = 8, Tp = 8, B = 18;
      return { w, h, X: t => L + (t / span) * (w - L - R), Y: v => h - B - (v / ymax) * (h - Tp - B),
        T: px => (px - L) / (w - L - R) * span, V: py => (h - B - py) / (h - Tp - B) * ymax }; };
    // a tab's curve and handles, in chart units
    function pts(k) {
      const P = o.prof()[k], Y = o.getY(k), t1 = P[o.k1], t2 = t1 + o.gap, t3 = t2 + P[o.k2];
      return { P, Y, t1, t2, t3, a1: [P.a[0] * t1, P.a[1] * Y], a2: [P.a[2] * t1, P.a[3] * Y],
        d1: [t2 + P.d[0] * P[o.k2], P.d[1] * Y], d2: [t2 + P.d[2] * P[o.k2], P.d[3] * Y] };
    }
    function draw() {
      const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
      if (!w) return;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      const G = geo(), ys = ymax > 8 ? 2 : 1, ts = span > 2 ? 0.5 : span > 1 ? 0.2 : 0.1;
      ctx.font = '10px system-ui'; ctx.fillStyle = '#6f848e'; ctx.strokeStyle = '#26343d'; ctx.lineWidth = 1; ctx.beginPath();
      for (let v = 0; v <= ymax + 1e-9; v += ys) { ctx.moveTo(G.X(0), G.Y(v)); ctx.lineTo(G.X(span), G.Y(v)); if (v < ymax - ys / 2) ctx.fillText(v, 4, G.Y(v) + 3); }
      for (let t = 0; t <= span + 1e-9; t += ts) { ctx.moveTo(G.X(t), G.Y(0)); ctx.lineTo(G.X(t), G.Y(ymax)); ctx.fillText(t.toFixed(1), G.X(t) - 6, h - 5); }
      ctx.stroke(); ctx.fillText(o.yUnit, 4, 10); ctx.fillText('s', w - 12, h - 5);
      for (const t of o.tabs.filter(t => t.key !== key).concat(o.tabs.filter(t => t.key === key))) {
        const k = t.key, q = pts(k), T = o.tables(k), on = k === key;
        if (on && o.extra) o.extra(ctx, G, k);
        ctx.strokeStyle = on ? t.color : '#3d525e'; ctx.lineWidth = on ? 2.2 : 1.4; ctx.beginPath();
        for (let i = 0; i <= 80; i++) { const u = i / 80, X = G.X(u * q.t1), Y = G.Y(q.Y * at(T.a, u)); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }
        for (let i = 0; i <= 80; i++) { const u = i / 80; ctx.lineTo(G.X(q.t2 + u * q.P[o.k2]), G.Y(q.Y * at(T.d, u))); }
        ctx.stroke();
        if (!on) continue;
        // the handles: tangent lines, the shape points (round), the length / top points (square)
        ctx.strokeStyle = '#8fa4ae'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.beginPath();
        const seg = (a, b) => { ctx.moveTo(G.X(a[0]), G.Y(a[1])); ctx.lineTo(G.X(b[0]), G.Y(b[1])); };
        seg([0, 0], q.a1); seg([q.t1, q.Y], q.a2); seg([q.t2, q.Y], q.d1); seg([q.t3, 0], q.d2); ctx.stroke(); ctx.setLineDash([]);
        for (const [n, p] of [['a1', q.a1], ['a2', q.a2], ['d1', q.d1], ['d2', q.d2]]) {
          ctx.fillStyle = n[0] === phase ? '#ffffff' : '#9aabb2'; ctx.beginPath(); ctx.arc(G.X(p[0]), G.Y(p[1]), 4.5, 0, 7); ctx.fill(); }
        ctx.fillStyle = t.color;
        for (const p of [[q.t1, q.Y], [q.t3, 0]]) ctx.fillRect(G.X(p[0]) - 5, G.Y(p[1]) - 5, 10, 10);
        ctx.fillStyle = '#8fa4ae';
        ctx.fillText(o.names.t1 + ' ' + q.t1.toFixed(2) + ' s', G.X(q.t1 / 2) - 18, G.Y(0) - 4);
        { const tx = o.names.t2 + ' ' + q.P[o.k2].toFixed(2) + ' s', tw = ctx.measureText(tx).width; ctx.fillText(tx, Math.min(G.X(q.t3) + 8, G.w - tw - 2), G.Y(0) - 10); }
        ctx.fillText(o.names.y + ' ' + q.Y.toFixed(o.yRound < 0.1 ? 2 : 1), G.X(q.t1) + 8, G.Y(q.Y) - 6);
      }
      const L = o.live && o.live();
      if (L) { ctx.fillStyle = '#e8523f'; ctx.beginPath(); ctx.arc(G.X(L.t), G.Y(Math.max(-0.2, Math.min(ymax, L.y))), 4, 0, 7); ctx.fill(); }
    }
    const label = () => { host.querySelector('.cv-ph').textContent = o.names[phase]; };
    function changed() { o.onChange(); if (o.after) o.after(); label(); draw(); }
    // dragging: the nearest point within 12 px
    cv.addEventListener('pointerdown', e => {
      const G = geo(), r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, q = pts(key);
      let best = null, bd = 144;
      for (const [k, p] of [['a1', q.a1], ['a2', q.a2], ['d1', q.d1], ['d2', q.d2], ['top', [q.t1, q.Y]], ['end', [q.t3, 0]]]) {
        const d = (G.X(p[0]) - mx) ** 2 + (G.Y(p[1]) - my) ** 2; if (d < bd) { bd = d; best = k; } }
      if (!best) return;
      drag = best; phase = best[0] === 'a' || best === 'top' ? 'a' : 'd';
      cv.setPointerCapture(e.pointerId); label(); draw(); e.preventDefault();
    });
    cv.addEventListener('pointermove', e => {
      if (!drag) return;
      const G = geo(), r = cv.getBoundingClientRect(), t = G.T(e.clientX - r.left), v = G.V(e.clientY - r.top), q = pts(key), P = q.P;
      const c01 = x => Math.max(0, Math.min(1, x)), r2 = x => Math.round(x * 100) / 100;
      if (drag === 'top') { P[o.k1] = Math.max(0.02, r2(t)); o.setY(key, Math.max(o.yMin, Math.min(ymax, Math.round(v / o.yRound) * o.yRound))); }
      else if (drag === 'end') P[o.k2] = Math.max(0.02, r2(t - q.t2));
      else if (drag === 'a1') { P.a[0] = c01(t / q.t1); P.a[1] = c01(v / q.Y); }
      else if (drag === 'a2') { P.a[2] = c01(t / q.t1); P.a[3] = c01(v / q.Y); }
      else if (drag === 'd1') { P.d[0] = c01((t - q.t2) / P[o.k2]); P.d[1] = c01(v / q.Y); }
      else if (drag === 'd2') { P.d[2] = c01((t - q.t2) / P[o.k2]); P.d[3] = c01(v / q.Y); }
      changed();
    });
    const up = () => { if (drag) { drag = null; fit(); draw(); } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    for (const b of host.querySelectorAll('[data-g]')) b.onclick = () => {
      key = b.dataset.g; for (const x of host.querySelectorAll('[data-g]')) x.classList.toggle('on', x === b); draw(); };
    for (const b of host.querySelectorAll('[data-p]')) b.onclick = () => { o.prof()[key][phase] = o.presets[b.dataset.p].fn(phase === 'd'); changed(); };
    host.querySelector('.cv-def').onclick = () => { o.onDefaults(); fit(); changed(); };
    label(); draw();
    return { draw, refresh: () => { fit(); draw(); } };
  }

  window.Curve = { table, at, inv, editor };
})();
