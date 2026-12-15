/*
 * actor/surface.js - the level's surface as the characters ask for it (pure, no DOM). The level is a 2D profile asked
 * through solid(x, y) (game units, y down); both characters share these questions: her feet and her climb (the
 * playground's surfaceAt is line() along the vertical), the Crawler's feet on floors, walls and ceilings and its guide.
 *
 * API (Rock.actor.surface):
 *   line(solid, p, n, up, down) -> [x, y] | null: the surface on the line through p along the unit normal n - inside
 *     the level out along n (at most `up`), outside in along -n (at most `down`), in 0.5 u steps, then halved four
 *     times (1/32 u). Along the vertical (n = [0, -1]) it is the old surfaceAt to the bit.
 *   along(solid, p, n, up, down) -> { q, nrm, kink } | null: line() and two more 1.5 u to either side: the surface's
 *     point, its normal from their chord (the bitmap's steps averaged) and its bend there (u: a step's corner, an edge).
 *   ray(solid, p, d, len) -> the distance to the level along the unit direction d (0 inside it), or null within len.
 *   leave(solid, p, d, len) -> from inside the level, the distance along d to where it leaves it (0 outside), or null.
 *   arc(solid, c, r, a0, sweep, step) -> { q, d } | null: the first point of the level met along the arc of radius r
 *     about c from the angle a0 (rad, screen: x right, y down) turning by `sweep` (signed) in chords of `step` - the
 *     level round a convex edge (the procedural spiders' arc cast); d the chord's way at the hit (the radius to its
 *     start meeting the level: where it meets it).
 */
(function actorSurfaceModule(Rock) {
  'use strict';
  function line(solid, p, n, up, down) {
    const step = 0.5, sx = n[0] * step, sy = n[1] * step;
    let a, b, x = p[0], y = p[1];
    if (solid(x, y)) {
      for (let k = 0; solid(x + sx, y + sy); k++) { if (k * step >= up) return null; x += sx; y += sy; }
      a = [x + sx, y + sy]; b = [x, y];
    } else {
      for (let k = 0; !solid(x - sx, y - sy); k++) { if (k * step >= down) return null; x -= sx; y -= sy; }
      a = [x, y]; b = [x - sx, y - sy];
    }
    for (let i = 0; i < 4; i++) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (solid(m[0], m[1])) b = m; else a = m; }
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  }
  function along(solid, p, n, up, down) {
    const q = line(solid, p, n, up, down);
    if (!q) return null;
    const t = [-n[1], n[0]], qa = line(solid, [p[0] - t[0] * 1.5, p[1] - t[1] * 1.5], n, up + 3, down + 3), qb = line(solid, [p[0] + t[0] * 1.5, p[1] + t[1] * 1.5], n, up + 3, down + 3);
    if (!qa || !qb) return { q, nrm: n.slice(), kink: Infinity };
    // (the heights along n of the three; the chord's normal, toward n)
    const h = r => (r[0] - p[0]) * n[0] + (r[1] - p[1]) * n[1], h0 = h(q), ha = h(qa), hb = h(qb), sl = (hb - ha) / 3, l = Math.hypot(1, sl);
    return { q, nrm: [(n[0] - t[0] * sl) / l, (n[1] - t[1] * sl) / l], kink: Math.abs(ha + hb - 2 * h0) };
  }
  function ray(solid, p, d, len) {
    if (solid(p[0], p[1])) return 0;
    let a = 0;
    for (let s = 0.5; s <= len; s += 0.5) {
      if (solid(p[0] + d[0] * s, p[1] + d[1] * s)) {
        let lo = a, hi = s; for (let k = 0; k < 4; k++) { const m = (lo + hi) / 2; if (solid(p[0] + d[0] * m, p[1] + d[1] * m)) hi = m; else lo = m; }
        return (lo + hi) / 2;
      }
      a = s;
    }
    return null;
  }
  function leave(solid, p, d, len) {
    if (!solid(p[0], p[1])) return 0;
    let a = 0;
    for (let s = 0.5; s <= len; s += 0.5) {
      if (!solid(p[0] + d[0] * s, p[1] + d[1] * s)) {
        let lo = a, hi = s; for (let k = 0; k < 4; k++) { const m = (lo + hi) / 2; if (solid(p[0] + d[0] * m, p[1] + d[1] * m)) lo = m; else hi = m; }
        return hi;
      }
      a = s;
    }
    return null;
  }
  function arc(solid, c, r, a0, sweep, step) {
    const n = Math.max(1, Math.ceil(Math.abs(sweep) / step)), da = sweep / n;
    let a = [c[0] + r * Math.cos(a0), c[1] + r * Math.sin(a0)];
    // (its start inside the level or behind it - the radius to it meets the level: there; from under a slab, the arc
    // started over it and met its top)
    { const d = [Math.cos(a0), Math.sin(a0)], h = ray(solid, c, d, r); if (h != null) return h > 0 ? { q: [c[0] + d[0] * h, c[1] + d[1] * h], d } : null; }
    for (let k = 1; k <= n; k++) {
      const th = a0 + da * k, b = [c[0] + r * Math.cos(th), c[1] + r * Math.sin(th)], L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      const h = ray(solid, a, d, L);
      if (h != null) return { q: [a[0] + d[0] * h, a[1] + d[1] * h], d };
      a = b;
    }
    return null;
  }
  Rock.actor = Rock.actor || {};
  Rock.actor.surface = { line, along, ray, leave, arc };
  (Rock.modules = Rock.modules || {}).actorSurface = actorSurfaceModule;
})(globalThis.Rock = globalThis.Rock || {});
