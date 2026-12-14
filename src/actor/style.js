/*
 * actor/style.js - the STYLE LAYER on top of the measured motion (pure, no DOM): expressiveness for an action
 * platformer without touching the contacts. docs/animation/research_report.md "Springs can add follow-through" and
 * notes/expressiveness_secondary.md: follow-through and overlapping action from damped springs (Lasseter 1987; Neff &
 * Fiume 2002 tension, 2003 succession), exaggeration as amplitude scaling (Neff & Fiume 2003 "amplitude"; values [D]).
 *
 * apply(rig, pose, st, dt, opts) -> pose with the upper body's joint parameters passed through springs
 *   - EXAGGERATION: every upper-body joint's deviation from the base pose x (1 + 0.3 level): bigger arm swing, trunk
 *     counter-rotation, lean (the joint limits still clamp in Rock.actor.rig.fk)
 *   - FOLLOW-THROUGH / SUCCESSION: each upper-body joint parameter follows its target through a damped spring; the
 *     frequency falls along the chain (spine 7 Hz ... hand 4 Hz [D]), so the motion travels outward with a small delay
 *     (succession), and the damping ratio falls with the level (0 -> 0.9, 0.5 -> 0.55, 1 -> 0.35: natural ... cartoon;
 *     0.5-0.7 is the range the expressiveness notes give for wrists and props [D]), so it overshoots and settles
 *   - HAIR: the mohawk's crest bends against the body's horizontal acceleration through an underdamped spring
 *     (pose.hairBend, degrees; drawn by Rock.actor.project)
 *   The legs, the pelvis and the root are not touched: the feet stay exactly where the generators put them.
 *   opts = { level (0 = measured motion, 1 = cartoon; default STYLE.level), base (joint parameters of the rest pose) }
 * STYLE = { level, freq, ... }
 */
(function actorStyleModule(Rock) {
  'use strict';
  const STYLE = {
    level: 0.5,                                   // the user's choice pending; 0.5 = moderate action style (recommended)
    freq: { spine1: 7, spine2: 6.5, spine3: 6, neck: 5.5, head: 5, clavicle: 6, upperarm: 5, forearm: 4.5, hand: 4 },
    zeta: [[0, 0.9], [0.5, 0.55], [1, 0.35]],
    exaggerate: 0.3,                              // deviation scale at level 1
    hair: { freq: 3, zeta: 0.3, gain: 2.5, max: 35 }   // deg of bend per m/s^2 of acceleration, + = backward [D]
  };
  const lerpTab = (tab, v) => { if (v <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (v <= tab[i][0]) { const [a, A] = tab[i - 1], [b, B] = tab[i]; return A + (B - A) * (v - a) / (b - a); } return tab[tab.length - 1][1]; };
  const nameOf = id => id.replace(/_[RL]$/, '');

  // one damped spring step (semi-implicit Euler in sub-steps of <= 4 ms)
  function spring(x, v, target, f, z, dt) {
    const w = 2 * Math.PI * f, n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
    for (let i = 0; i < n; i++) { v += (w * w * (target - x) - 2 * z * w * v) * h; x += v * h; }
    return [x, v];
  }

  function apply(rig, pose, st, dt, opts) {
    opts = opts || {};
    const level = opts.level != null ? opts.level : STYLE.level, base = opts.base || {}, zeta = lerpTab(STYLE.zeta, level);
    const ex = 1 + STYLE.exaggerate * level, j = Object.assign({}, pose.j);
    st.j = st.j || {}; st.jv = st.jv || {};
    for (const b of rig.bones) {
      const f = STYLE.freq[nameOf(b.id)];
      if (!f || !b.dof) continue;
      const t = (j[b.id] || [0, 0, 0]), b0 = base[b.id] || [0, 0, 0], tgt = t.map((x, k) => b0[k] + (x - b0[k]) * ex);
      if (!st.j[b.id] || !(dt > 0)) { st.j[b.id] = tgt.slice(); st.jv[b.id] = [0, 0, 0]; j[b.id] = tgt; continue; }
      const x = st.j[b.id], v = st.jv[b.id];
      for (let k = 0; k < 3; k++) { const r = spring(x[k], v[k], tgt[k], f, zeta, Math.min(dt, 0.1)); x[k] = r[0]; v[k] = r[1]; }
      j[b.id] = x.slice();
    }
    // hair: bends back when the body accelerates forward (the root's horizontal acceleration, m/s^2)
    const H = STYLE.hair, S = rig.S, rx = pose.root ? pose.root[0] : 0;
    let bend = st.hair || 0, bv = st.hairV || 0;
    if (dt > 0 && st.rx != null) {
      const vel = (rx - st.rx) / dt / S / 100, acc = st.rvel != null ? (vel - st.rvel) / dt : 0;
      st.rvel = vel;
      const dir = Math.cos((pose.yaw || 0) * Math.PI / 180) >= 0 ? 1 : -1;
      const target = Math.max(-H.max, Math.min(H.max, H.gain * acc * dir * (1 + level)));   // + = bent back
      [bend, bv] = spring(bend, bv, target, H.freq, H.zeta, Math.min(dt, 0.1));
    }
    st.rx = rx; st.hair = bend; st.hairV = bv;
    const out = Object.assign({}, pose, { j, hairBend: bend });
    // (the springs lag the wrist behind the arm: the bat would swing through the head again - the carry's clearance last)
    const M = Rock.actor.motion;
    if (M && M.batClear) M.batClear(rig, out, { cheat: opts.cheat || { pelvis: 10, chest: 20, head: 25 } });
    return out;
  }

  function selfTest() {
    const R = Rock.actor.rig, rig = R.build(R.DEFAULT), res = [], ok = (name, c, info) => res.push({ name, ok: !!c, info: info || '' });
    // follow-through: the arm's target jumps forward and stops; the sprung joint overshoots at the moderate level and
    // (nearly) not at level 0
    const over = level => { const st = {}, base = R.POSES.stand; let peak = -1e9;
      for (let i = 0; i < 240; i++) { const tgt = i < 10 ? 0 : 40, j = Object.assign({}, base, { upperarm_R: [tgt, 8, 0] });
        const p = apply(rig, { j, root: [0, 0, 0], yaw: 0 }, st, 1 / 120, { level, base: {} }); peak = Math.max(peak, p.j.upperarm_R[0]); }
      return peak / (40 * (1 + STYLE.exaggerate * level)) - 1; };
    const o0 = over(0), o5 = over(0.5), o1 = over(1);
    ok('style: follow-through grows with the level', o0 < 0.01 && o5 > 0.05 && o1 > o5, 'overshoot ' + (o0 * 100).toFixed(1) + ' / ' + (o5 * 100).toFixed(1) + ' / ' + (o1 * 100).toFixed(1) + ' % at levels 0 / 0.5 / 1');
    // succession: after a step of the whole upper body, the hand settles later than the spine
    const st = {}, t90 = {};
    for (let i = 0; i < 240; i++) { const a = i < 10 ? 0 : 20, j = { spine2: [a, 0, 0], hand_R: [a, 0, 0] };
      const p = apply(rig, { j, root: [0, 0, 0], yaw: 0 }, st, 1 / 120, { level: 0, base: {} });
      for (const id of ['spine2', 'hand_R']) if (t90[id] == null && p.j[id][0] >= 0.9 * 20) t90[id] = (i - 10) / 120; }
    ok('style: succession (spine before hand)', t90.spine2 < t90.hand_R, '90 % at ' + (t90.spine2 * 1000).toFixed(0) + ' / ' + (t90.hand_R * 1000).toFixed(0) + ' ms');
    return res;
  }

  Rock.actor = Rock.actor || {};
  Rock.actor.style = { STYLE, apply, selfTest };
  (Rock.modules = Rock.modules || {}).actorStyle = actorStyleModule;
})(globalThis.Rock = globalThis.Rock || {});
