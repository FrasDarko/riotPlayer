/*
 * actor/math.js - vector and quaternion maths for the player skeleton (pure, no DOM).
 *
 * Conventions (docs/animation/PLAN.md, research_report.md "Quaternions store, the exponential map moves"):
 *   vectors  [x, y, z]
 *   quaternions [x, y, z, w], unit length; q * v * q^-1 rotates v; mul(a, b) applies b first, then a
 *   rotation vectors (exponential map, Grassia 1998): axis * angle (radians), used for joint parameters, limits and
 *   (later) IK offsets and springs
 *   swing-twist (Dobrowolski 2015): q = swing * twist, twist = the rotation about a given unit axis
 *
 * API (Rock.actor.math): V = { add, sub, scale, dot, cross, len, norm, lerp, madd }, Q = { id, axisAngle, mul, conj,
 *   rotate, norm, nlerp, slerp, exp, log, twistAngle, swingTwist, rotX, rotY, rotZ }
 */
(function actorMathModule(Rock) {
  'use strict';
  const V = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    scale: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    madd: (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],   // a + b * s
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: a => Math.hypot(a[0], a[1], a[2]),
    norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
  };
  const Q = {
    id: () => [0, 0, 0, 1],
    axisAngle(ax, a) { const s = Math.sin(a / 2); return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(a / 2)]; },
    rotX: a => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)],
    rotY: a => [0, Math.sin(a / 2), 0, Math.cos(a / 2)],
    rotZ: a => [0, 0, Math.sin(a / 2), Math.cos(a / 2)],
    mul(a, b) {
      return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
        a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
        a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
        a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
    },
    conj: q => [-q[0], -q[1], -q[2], q[3]],
    // v + 2w (u x v) + 2 u x (u x v), u = vector part
    rotate(q, v) {
      const tx = 2 * (q[1] * v[2] - q[2] * v[1]), ty = 2 * (q[2] * v[0] - q[0] * v[2]), tz = 2 * (q[0] * v[1] - q[1] * v[0]);
      return [v[0] + q[3] * tx + q[1] * tz - q[2] * ty, v[1] + q[3] * ty + q[2] * tx - q[0] * tz, v[2] + q[3] * tz + q[0] * ty - q[1] * tx];
    },
    norm(q) { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; },
    // normalised lerp on the same hemisphere (q and -q are one rotation)
    nlerp(a, b, t) {
      const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1;
      return Q.norm([a[0] + (s * b[0] - a[0]) * t, a[1] + (s * b[1] - a[1]) * t, a[2] + (s * b[2] - a[2]) * t, a[3] + (s * b[3] - a[3]) * t]);
    },
    slerp(a, b, t) {   // Shoemake 1985
      let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1;
      if (d < 0) { d = -d; s = -1; }
      if (d > 0.9995) return Q.nlerp(a, b, t);
      const th = Math.acos(d), k0 = Math.sin((1 - t) * th) / Math.sin(th), k1 = s * Math.sin(t * th) / Math.sin(th);
      return [a[0] * k0 + b[0] * k1, a[1] * k0 + b[1] * k1, a[2] * k0 + b[2] * k1, a[3] * k0 + b[3] * k1];
    },
    // exponential map: rotation vector -> quaternion (sin(th/2)/th = 1/2 - th^2/48 + ... near 0)
    exp(v) {
      const th = Math.hypot(v[0], v[1], v[2]), k = th < 1e-4 ? 0.5 - th * th / 48 : Math.sin(th / 2) / th;
      return [v[0] * k, v[1] * k, v[2] * k, Math.cos(th / 2)];
    },
    // logarithm: quaternion -> rotation vector of the shortest rotation
    log(q) {
      const s = q[3] < 0 ? -1 : 1, x = q[0] * s, y = q[1] * s, z = q[2] * s, w = q[3] * s, n = Math.hypot(x, y, z);
      if (n < 1e-9) return [2 * x, 2 * y, 2 * z];
      const k = 2 * Math.atan2(n, w) / n;
      return [x * k, y * k, z * k];
    },
    // signed angle of the twist of q about the unit axis u, in (-pi, pi]
    twistAngle(q, u) {
      const p = q[0] * u[0] + q[1] * u[1] + q[2] * u[2];
      let a = 2 * Math.atan2(p, q[3]);
      if (a > Math.PI) a -= 2 * Math.PI; else if (a <= -Math.PI) a += 2 * Math.PI;
      return a;
    },
    // q = swing * twist; twist about the unit axis u (undefined at a 180 deg swing: twist = identity there)
    swingTwist(q, u) {
      const p = q[0] * u[0] + q[1] * u[1] + q[2] * u[2];
      let tw = [u[0] * p, u[1] * p, u[2] * p, q[3]];
      const l = Math.hypot(tw[0], tw[1], tw[2], tw[3]);
      tw = l < 1e-9 ? [0, 0, 0, 1] : [tw[0] / l, tw[1] / l, tw[2] / l, tw[3] / l];
      return { swing: Q.mul(q, Q.conj(tw)), twist: tw };
    }
  };
  Rock.actor = Rock.actor || {};
  Rock.actor.math = { V, Q };
  (Rock.modules = Rock.modules || {}).actorMath = actorMathModule;
})(globalThis.Rock = globalThis.Rock || {});
