/*
 * actor/ik.js - inverse kinematics for the player skeleton (pure, no DOM). research_report.md "Analytic limbs":
 * an analytic two-bone solver (law of cosines) with a pole vector in body space (Tolani et al. 2000; the pole in the
 * pelvis frame does not flip in saltos or cartwheels [D]).
 *
 * twoBone(rig, r, upperId, lowerId, target, pole, bendSign) -> { qUpper, qLower } local quaternions for the two bones (thigh +
 *   shank, upper arm + forearm) so that the lower bone's end reaches `target` (world), the middle joint bending toward
 *   `pole` (a world direction). bendSign: +1 when the middle joint moves to the bones' local +x (the knee), -1 when
 *   it moves to -x (the elbow: the forearm flexes forward, the elbow points back). The target is clamped to the reachable shell. The hinge axis of the lower bone is the
 *   upper bone's local z, as in the rig (knee and elbow flex about z).
 * reach(H, target, T, L, pole, opt) -> { knee, end, u, pole, dist }: the two-bone geometry alone, any skeleton (her limbs
 *   through twoBone, the Crawler's legs): from H, bones T and L, the end toward `target` clamped to [opt.dmin, opt.dmax],
 *   the middle joint toward `pole`; dist the target's distance (unclamped). opt.dirIfNone(), opt.poleIfNone(): the
 *   reach's direction at the root itself, the pole along the reach. opt.soft: a band inside each limit - a target
 *   nearer a limit than it comes in exponentially, so the middle joint straightens (or folds) without a snap (Nicholas,
 *   soft IK; her legs' own softReach in motion.js, the Crawler's legs here).
 * orient(rig, r, id, Rworld) -> the local quaternion that gives bone `id` the world rotation Rworld under its parent
 * fromBasis(x, y, z) -> quaternion of the rotation whose columns are the unit vectors x, y, z
 */
(function actorIkModule(Rock) {
  'use strict';
  const { V, Q } = Rock.actor.math;

  function fromBasis(x, y, z) {   // Shepperd's method
    const m00 = x[0], m11 = y[1], m22 = z[2], tr = m00 + m11 + m22;
    let q;
    if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, 0.25 * s]; }
    else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; q = [0.25 * s, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
    else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; q = [(y[0] + x[1]) / s, 0.25 * s, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
    else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, 0.25 * s, (x[1] - y[0]) / s]; }
    return Q.norm(q);
  }
  const parentR = (rig, r, id) => { const b = rig.by[id]; return b.parentIndex >= 0 ? r.bones[b.parentIndex].R : r.Rw; };
  const orient = (rig, r, id, Rw) => Q.mul(Q.conj(parentR(rig, r, id)), Rw);

  function reach(H, target, T, L, pole, opt) {
    const dmin = opt.dmin, dmax = opt.dmax;
    let d = V.sub(target, H), dl = V.len(d);
    const dist = dl;
    if (dl < 1e-9) { d = opt.dirIfNone ? opt.dirIfNone() : [0, -1, 0]; dl = dmin; }
    const u = V.scale(d, 1 / dl);
    if (opt.soft > 0) { const s = Math.min(opt.soft, 0.5 * (dmax - dmin)), d0 = dmax - s, d1 = dmin + s;
      if (dl > d0) dl = d0 + s * (1 - Math.exp(-(dl - d0) / s)); else if (dl < d1) dl = d1 - s * (1 - Math.exp(-(d1 - dl) / s)); }
    dl = Math.max(dmin, Math.min(dmax, dl));
    // the bend plane: the pole made orthogonal to the reach direction
    let pp = V.sub(pole, V.scale(u, V.dot(pole, u)));
    if (V.len(pp) < 1e-6) pp = opt.poleIfNone ? opt.poleIfNone() : [1, 0, 0];
    pp = V.norm(pp);
    const cosH = Math.max(-1, Math.min(1, (T * T + dl * dl - L * L) / (2 * T * dl))), sinH = Math.sqrt(1 - cosH * cosH);
    return { knee: V.add(H, V.add(V.scale(u, T * cosH), V.scale(pp, T * sinH))), end: V.madd(H, u, dl), u, pole: pp, dist };
  }

  function twoBone(rig, r, upperId, lowerId, target, pole, bendSign) {
    const bs = bendSign == null ? 1 : bendSign;
    const S = r.S, up = rig.by[upperId], lo = rig.by[lowerId];
    const T = V.len(lo.at) * S, L = V.len(lo.to) * S, H = r.by[upperId].p;
    const g = reach(H, target, T, L, pole, { dmin: Math.abs(T - L) + 1e-4 * S, dmax: (T + L) * (1 - 1e-6),
      dirIfNone: () => Q.rotate(r.by[upperId].R, [0, -1, 0]), poleIfNone: () => Q.rotate(r.by[upperId].R, [1, 0, 0]) });
    const K = g.knee, A = g.end, pp = g.pole;
    // bone frames: local -y along the bone, local x toward the bend side (forward for the knee), z = x cross y; the
    // lower bone keeps the upper bone's z (the hinge axis)
    const yU = V.norm(V.sub(H, K)), pb = V.scale(pp, bs), xU = V.norm(V.sub(pb, V.scale(yU, V.dot(pb, yU)))), zU = V.cross(xU, yU);
    const yL = V.norm(V.sub(K, A)), xL = V.norm(V.cross(yL, zU)), zL = V.cross(xL, yL);
    // (the knee bends backward and the elbow forward: the side of the bend is set by the pole, the hinge sign by the rig)
    const RU = fromBasis(xU, yU, zU), RL = fromBasis(xL, yL, zL);
    // the upper bone's frame: its rest direction is (0, -1, 0) in its own frame; the rotation maps local y to yU etc.
    const qU = Q.mul(Q.conj(parentR(rig, r, upperId)), RU);
    const qL = Q.mul(Q.conj(RU), RL);
    return { qUpper: qU, qLower: qL, knee: K, end: A };
  }

  Rock.actor = Rock.actor || {};
  Rock.actor.ik = { reach, twoBone, orient, fromBasis };
  (Rock.modules = Rock.modules || {}).actorIk = actorIkModule;
})(globalThis.Rock = globalThis.Rock || {});
