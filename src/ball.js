/*
 * ball.js - A BALL in the level (pure, no DOM; the user, 2026-12-16: the Crawler pitches a ball in front of her, its
 * flight and every bounce drawn ahead, she hits it with the bat). Game units: 1 u = 4 cm, y down; the level asked
 * through solid(x, y). Sources: docs/animation/SOURCES.md "The bat swing" ([M] measured, [D] our derivation).
 *
 * The ball flies under its gravity and bounces off the level: the surface's normal from the shared chord
 * (Rock.actor.surface.along, the bitmap's steps averaged), the speed into it times the restitution e out of it, the
 * speed along it less mu of it; slower out of it than BALL.roll0 it rolls along it (BALL.rollDec slows it) and stops
 * below BALL.stop. The bat sends it off at (1 + q) times the bat's speed plus q times its own (the collision
 * efficiency q: Nathan 2003 [S]). It turns (rot, rad; w, rad/s - the drawing's, the flight does not feel it): rolling
 * as it rolls, a bounce's grip on the surface taking half the way to that [D].
 *
 * API (Rock.ball):
 *   BALL: the defaults. create(x, y, vx, vy) -> a ball. step(b, dt, solid, P) -> its bounces this step [{ x, y, v }].
 *   path(b, T, dt, solid, P, maxB) -> { pts, bounces, rest }: where it would go (a copy stepped T s at dt, at most maxB
 *     bounces). pitch(from, to, T, g) -> [vx, vy]: the throw that reaches `to` T s later. exit(vBat, vBall, q) -> its
 *     speed off the bat.
 */
(function ballModule(Rock) {
  'use strict';
  const BALL = {
    r: 0.925,        // u: a baseball's 7.4 cm across [M] (the playground's seed pod sets its own)
    g: 245,          // u/s^2: 9.81 m/s^2
    e: 0.55,         // the restitution off the ground (a baseball on hard ground ~0.5 [D])
    mu: 0.15,        // the share of the speed along the surface lost at a bounce
    roll0: 12,       // u/s: slower out of the surface, it rolls along it
    rollDec: 40,     // u/s^2: the rolling's slowing (1.6 m/s^2)
    stop: 3,         // u/s: below it, it stops
    sub: 0.4,        // u: the most a sub-step moves it
    q: 0.2           // the collision efficiency off a wooden bat (Nathan 2003 [S])
  };
  const create = (x, y, vx, vy) => ({ x, y, vx, vy, px: x, py: y, t: 0, rolling: false, rest: false, bounces: 0 });

  function step(b, dt, solid, P) {
    P = P || BALL;
    const ev = [];
    if (b.rest || !(dt > 0)) return ev;
    b.t += dt;
    const n = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) + P.g * dt) * dt / P.sub)), h = dt / n;
    for (let i = 0; i < n && !b.rest; i++) {
      b.vy += P.g * h;
      if (b.rolling) { const s = Math.hypot(b.vx, b.vy), ns = Math.max(0, s - P.rollDec * h); if (s > 1e-9) { b.vx *= ns / s; b.vy *= ns / s; } }
      b.rot = (b.rot || 0) + (b.w || 0) * h;
      const nx = b.x + b.vx * h, ny = b.y + b.vy * h, sp = Math.hypot(b.vx, b.vy) || 1, u = [b.vx / sp, b.vy / sp];
      // (the ball, not its centre: its leading point, and falling its lowest)
      let hit = null, back = null;
      for (const d of b.vy > 0 ? [u, [0, 1]] : [u]) if (solid(nx + d[0] * P.r, ny + d[1] * P.r)) { hit = [nx + d[0] * P.r, ny + d[1] * P.r]; back = [-d[0], -d[1]]; break; }
      if (!hit && solid(nx, ny)) { hit = [nx, ny]; back = [-u[0], -u[1]]; }
      if (!hit) { b.x = nx; b.y = ny; if (b.rolling && !solid(nx, ny + P.r + 0.6)) b.rolling = false; continue; }
      // into the level: the surface back along the way in, its normal (toward where it came from)
      const S = Rock.actor.surface.along(solid, hit, back, 6, 6);
      let nrm = S && S.nrm ? S.nrm : back;
      if (nrm[0] * back[0] + nrm[1] * back[1] < 0.05) nrm = back;
      const vn = b.vx * nrm[0] + b.vy * nrm[1], tx = b.vx - vn * nrm[0], ty = b.vy - vn * nrm[1], out = vn < 0 ? -vn * P.e : 0;
      // (its turn rolling along the surface: the speed along it over the radius, clockwise on the screen - y down -
      // going with the surface's tangent n x z)
      const wRoll = (tx * -nrm[1] + ty * nrm[0]) / P.r;
      if (out < P.roll0) { b.vx = tx; b.vy = ty; b.rolling = true; b.w = wRoll; }
      else { b.vx = tx * (1 - P.mu) + nrm[0] * out; b.vy = ty * (1 - P.mu) + nrm[1] * out; b.rolling = false; b.bounces++; b.w = ((b.w || 0) + wRoll) / 2; ev.push({ x: hit[0], y: hit[1], v: -vn }); }
      // (out of the level by its radius along the normal; still in it - a corner -: back where it was)
      const q = S ? S.q : [b.x, b.y];
      let x = q[0] + nrm[0] * (P.r + 0.05), y = q[1] + nrm[1] * (P.r + 0.05);
      if (solid(x, y)) { x = b.x; y = b.y; }
      b.x = x; b.y = y;
      if (b.rolling && Math.hypot(b.vx, b.vy) < P.stop) { b.vx = b.vy = 0; b.w = 0; b.rest = true; }
    }
    return ev;
  }

  function path(b0, T, dt, solid, P, maxB) {
    const b = Object.assign({}, b0), pts = [[b.x, b.y]], bounces = [];
    for (let t = 0; t < T && !b.rest; t += dt) {
      for (const e of step(b, dt, solid, P)) bounces.push([e.x, e.y, pts.length]);
      pts.push([b.x, b.y]);
      if (maxB != null && bounces.length >= maxB) break;
    }
    return { pts, bounces, rest: b.rest ? [b.x, b.y] : null };
  }

  // the throw from `from` that is at `to` T s later under g (no level between)
  const pitch = (from, to, T, g) => [(to[0] - from[0]) / T, (to[1] - from[1] - 0.5 * g * T * T) / T];
  const exit = (vBat, vBall, q) => (1 + q) * vBat + q * vBall;

  Rock.ball = { BALL, create, step, path, pitch, exit };
  (Rock.modules = Rock.modules || {}).ball = ballModule;
})(globalThis.Rock = globalThis.Rock || {});
