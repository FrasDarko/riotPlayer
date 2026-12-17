/*
 * actor/motion.js - pose GENERATORS for the player skeleton (pure, no DOM; docs/animation/PLAN.md layer 2).
 * Phase 2a: IDLE (quiet standing). Every number of IDLE is sourced in docs/animation/notes/idle_standing_breathing.md
 * ([V] read in the source, [S] secondary, [D] our derivation); see IDLE's comments.
 *
 * idle(rig, t, opts) -> pose (for Rock.actor.rig.fk)
 *   t = time in seconds; opts = { base: joint parameters of the standing pose (default POSES.stand), yaw, x, y (the
 *   physics position: the feet, on the ground), exertion (0 = rested ... 1 = right after a sprint), amp (0..1, scales
 *   the idle motion, e.g. fading it out when she starts to move), state ({} kept between calls: breathing phase),
 *   cheat, seed, crouch (0 upright .. 1 crouched, eased by the caller: CROUCH) }
 *   The FEET STAY PLANTED: their ankles are anchored where the standing template puts them and the legs reach them
 *   with the two-bone IK (Rock.actor.ik), so the pelvis can sway and shift its weight while the soles stay on the ground.
 *   - breathing: b(t) in 0..1 (inspiration rising over the inspiratory share of the cycle, expiration falling); the
 *     chest cross-sections grow (pose.breath, used by Rock.actor.project), the clavicles rise, the chest extends a little
 *     and the neck compensates so the gaze stays level. Rate and depth follow `exertion`.
 *   - antero-posterior sway: the body leans about the ankles as an inverted pendulum (ankle strategy, Winter 1995)
 *   - weight shift: the pelvis moves over the loaded leg and drops on the unloaded side (hip load / unload strategy,
 *     Winter 1995; shifts at intervals, Duarte & Zatsiorsky 1999); the unloaded knee bends by itself through the IK,
 *     the spine bends back so the head stays over the feet.
 *   - crouched (CROUCH): the trunk leaned, the pelvis lower and back until the centre of mass is over the feet as
 *     upright, the knees over the toes, the heels rising past the ankle's limit; gait() takes inp.crouch the same way.
 * selfTest() -> [{ name, ok, info }]
 */
(function actorMotionModule(Rock) {
  'use strict';
  const { V, Q } = Rock.actor.math;
  const RIG = () => Rock.actor.rig, IK = () => Rock.actor.ik;

  // Sources: docs/animation/notes/idle_standing_breathing.md ([V] read in the source, [C] computed from a public data set,
  // [D] our derivation; [W] weak).
  const IDLE = {
    // breathing: women at rest 16.7 breaths/min with an inspiratory duty cycle of 0.41 (Mendes et al. 2020 [V]); 36/min at
    // the end of maximal exercise (Blackie et al. 1991 [V]); a deep breath moves the chest wall >3x a quiet one (Kaneko &
    // Horie [V abstract]) -> depthMax 3 [D]. Chest wall per quiet breath: upper chest 1.9 mm, lower rib cage 2.8 mm
    // antero-posterior, lateral rib cage 1.0 mm (Takashima et al. 2017, seated men [V]; women breathe more with the upper
    // rib cage, 43 vs 37 % - Mendes 2020 [V]) -> chestAP 0.25, chestLat 0.1 cm [D]. Thoracic kyphosis -5 deg at maximal
    // inspiration (Attali et al. 2019 [V]) x tidal / inspiratory capacity ~0.2 -> spineExt 1.0 deg [D]. No data for the
    // clavicles: 0.5 deg [D].
    breath: { rateRest: 16.7, rateMax: 36, inspShare: 0.41, depthMax: 3, chestAP: 0.25, chestLat: 0.1, clavicle: 0.5, spineExt: 1.0 },
    // antero-posterior sway: centre-of-mass rms 4.7 mm for women >= 168 cm (Santos & Duarte 2016 data set, our computation
    // [C]) = 0.28 deg of lean about the ankles at 175 cm; frequencies: median 0.20 Hz, 80 % of the power below 0.47 Hz [C]
    sway: { rms: 0.28, f1: 0.20, f2: 0.43 },
    // weight shifts: about two postural changes per minute in prolonged standing (Duarte & Zatsiorsky 2000 [V]) ->
    // interval 30 s; the load sits in two preferred modes, ~50/50 and ~90/10 with the free leg resting (Prado-Rico &
    // Duarte 2019 [V]), hip-shot ~37 % of the time [D] -> levels (-0.8 / 0.8 = 90/10 on the left / right leg, 0 = even;
    // 2 of 5 levels hip-shot); medio-lateral centre-of-pressure shifts ~22 mm (Duarte & Zatsiorsky 1999 [V]) -> pelvis
    // shift 2.5 cm x 0.8. Pelvic obliquity of relaxed standing: no measurement found, 3 deg [D, W]
    shift: { interval: 30, spread: 0.6, duration: 1.2, pelvis: 2.5, obliquity: 3, levels: [-0.8, 0, 0, 0, 0.8] },
    // exertion for breathing (the app's state, 0..1): rises while running faster than runSpeed x the controller's run
    // speed (reaching 1 after `rise` s [D]), recovers with the ventilation time constant after a sprint, ~92 s
    // (Glaister et al. 2012 [V])
    recovery: { runSpeed: 0.6, rise: 8, tau: 92 }
  };

  // deterministic hash in [0, 1)
  const h01 = (k, s) => { let x = Math.imul((k | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(s | 0, 0xc2b2ae35); x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 12; return (x >>> 0) / 4294967296; };
  const smooth = Rock.actor.math.ease.smooth;
  // the load on the legs over time: a step function between levels, switching once per cycle at a hashed moment
  function weight(t, P, seed) {
    const C = P.interval, lv = i => P.levels[Math.floor(h01(i, seed) * P.levels.length)];
    const ts = i => i * C + C * (0.5 - P.spread / 2 + P.spread * h01(i, seed + 7));
    let k = Math.floor(t / C);
    if (t < ts(k)) k--;
    return lv(k - 1) + (lv(k) - lv(k - 1)) * smooth((t - ts(k)) / P.duration);
  }
  // breathing value 0..1 from the phase (0..1)
  const breathAt = (ph, insp) => ph < insp ? smooth(ph / insp) : 1 - smooth((ph - insp) / (1 - insp));

  // THE STOP. The platformer stops in ~0.1 s, no time for braking steps; the body absorbs it instead: the pelvis drops
  // (the knees flex, as in a stop's last braking step), it moves behind the feet and the trunk leans back, then all of it
  // recovers. brakeAt(t, v) -> { drop (cm), back (cm), lean (deg, + forward) } at t s after the stop from v m/s, or null
  // when it is over. Amplitudes grow with the speed from a jog to a sprint; a fast rise and a ~0.4 s recovery [D] (no
  // data for a stop this abrupt; a sprinter's last braking step flexes the knee ~50-60 deg, the trunk upright or back).
  const BRAKE = { vFrom: 2.5, vFull: 7.5, drop: 16, back: 6, lean: -14, rise: 0.07, tau: 0.16, end: 0.9 };
  function brakeAt(t, v) {
    const B = BRAKE, a = Math.max(0, Math.min(1, (v - B.vFrom) / (B.vFull - B.vFrom)));
    if (!(a > 0) || t > B.end) return null;
    const k = t < B.rise ? smooth(t / B.rise) : Math.exp(-(t - B.rise) / B.tau) * (1 - smooth((t - B.end * 0.6) / (B.end * 0.4)));
    return { drop: B.drop * a * k, back: B.back * a * k, lean: B.lean * a * k };
  }
  // a lean of the trunk (deg, + forward) shared as in the gait: 30 % pelvis, 70 % spine, the neck keeps the head level
  function leanTrunk(add, l) { add('pelvis', 0, 0.3 * l); add('spine1', 0, 0.3 * l); add('spine2', 0, 0.25 * l); add('spine3', 0, 0.15 * l); add('neck', 0, -0.6 * l); }

  // CROUCHING (the user, 2026-12-17: she crouches and walks crouched). k (0 upright .. 1 crouched) is the app's, eased;
  // idle and gait take it (opts.crouch, inp.crouch). Its depth is the game's: her drawn top 134-136 cm against 180 cm
  // standing, under the physics' crouched box (132 cm) as the standing top is over its box [D]; its shape from walking
  // with bent hips and knees (SOURCES.md, "Crouching"):
  // - the trunk leans forward ~25 deg from the vertical with the hips and knees bent, ~35 with the trunk bent too, the
  //   pelvis tilted forward 11-22 deg more than upright (Johnson, O'Neill & Umberger 2021 [M]) -> lean 42 (deeper than
  //   their posture: her head under a low ceiling), the gait's split (30 % pelvis, 70 % spine, the neck taking back 0.6
  //   of it) [D];
  // - the pelvis `drop` cm lower, by smooth(k) (a knee near straight bends as the root of the drop: lowered in step
  //   with k, it started bending at once, 4 cm a frame at the knee). Standing: moved along the way she faces until her
  //   centre of mass is where it is upright over her feet (`balance` iterations) - 17 cm back over the heels. Walking:
  //   every key's foot where the upright key puts it under the hip, the hip `drop` lower and the foot `ahead` cm further
  //   forward (as standing), the thigh and shank from the two links - the keys stay one leg's path and the stance's
  //   reach is the upright one's. Hips to 93 deg and knees to 100 in stance, 123 in the swing: past the 69 and 92 of
  //   bent-hip bent-knee walking (Wang et al. 2003 [M]), as deep as her low head needs [D];
  // - the ankle more dorsiflexed through stance, still a heel strike (Johnson 2021 [M]): walking, the heel rises from
  //   GAIT.walk.dfMax + dfMax deg (15 -> 25: room left in the ankle's swing ellipse for the foot's turn); standing, from
  //   heel.df deg, softly over heel.soft deg, the foot turning about its ball (a deep squat on flat feet needs more than
  //   the ankle's 30 deg) [D];
  // - the steps a little shorter and quicker: stride -6 %, frequency +7 % from upright to the trunk bent (Grasso, Zago
  //   & Lacquaniti 2000 [W: via a secondary source]) -> stride x 0.94 at the same speed [D];
  // - wider steps: 0.14 -> 0.21 m (Johnson 2021, the bent posture with its trunk and pelvis pitching [M]) -> half +3.5 cm;
  // - the arms hang from the leaning shoulders (shoulder flexion ~ the trunk's lean, arm: share of it) with the elbows
  //   bent more (elbow, deg) [D].
  const CROUCH = {
    lean: 42, arm: 0.8, elbow: 20, width: 3.5, stride: 0.94,
    drop: 32, ahead: 17, dfMax: 10,              // cm, cm, deg (walking)
    balance: 3, heel: { df: 26, soft: 6 },       // (standing)
    depth: 1 };                                  // the shape's scale (the playground's crouch height sets it: crouchShape)
  // the crouch's shape at CROUCH.depth: the lean (and the arms hanging from it), the drop, the foot ahead, the elbows and
  // the ankle's dorsiflexion scaled together - shallower below 1, deeper above (the user, 2026-12-17: its height set)
  const crouchShape = () => { const C = CROUCH, d = C.depth;
    return Object.assign({}, C, { lean: C.lean * d, drop: C.drop * d, ahead: C.ahead * d, elbow: C.elbow * d, dfMax: C.dfMax * d }); };

  function idle(rig, t, opts) {
    opts = opts || {};
    const R = RIG(), P = Object.assign({}, IDLE, opts.params), S = rig.S, yaw = opts.yaw || 0, amp = opts.amp != null ? opts.amp : 1;
    const ex = Math.max(0, Math.min(1, opts.exertion || 0)), seed = opts.seed || 1, st = opts.state || {};
    const base = opts.base || R.POSES.stand, fo = { cheat: opts.cheat, rhythm: opts.rhythm };
    // template: the standing pose with its soles on the ground at (x, y)
    const tpl = R.ground(rig, { j: base, yaw }, opts.x || 0, opts.y || 0, fo), rt = R.fk(rig, tpl, fo);
    // the feet: where the standing template puts them, or (after walking) where they are (opts.anchors: world ankle
    // positions); opts.settle = { R | L: { from, t, dur } } moves a foot from `from` to its anchor in a short step
    const anchor = { R: rt.by.shank_R.e, L: rt.by.shank_L.e }, footR = { R: rt.by.foot_R.R, L: rt.by.foot_L.R }, down = { R: 1, L: 1 };
    if (opts.anchors) for (const s of ['R', 'L']) if (opts.anchors[s]) anchor[s] = opts.anchors[s];
    if (opts.settle) for (const s of ['R', 'L']) { const st2 = opts.settle[s];
      if (st2 && st2.t < st2.dur) { const u = smooth(st2.t / st2.dur), a2 = V.lerp(st2.from, anchor[s], u); anchor[s] = [a2[0], a2[1] - Math.sin(Math.PI * u) * 6 * rig.S, a2[2]]; down[s] = u; } }
    const fwd = Q.rotate(rt.Rw, [1, 0, 0]), right = Q.rotate(rt.Rw, [0, 0, 1]), hipH = (anchor.R[1] - rt.by.pelvis.p[1]) / S;
    // breathing: the phase advances with the rate (kept in state so the rate can change smoothly)
    const B = P.breath, rate = B.rateRest + (B.rateMax - B.rateRest) * ex, depth = 1 + (B.depthMax - 1) * ex;
    const dt = st.t != null ? Math.max(0, Math.min(0.25, t - st.t)) : 0;
    st.phase = ((st.phase || 0) + dt * rate / 60) % 1; st.t = t;
    const b = breathAt(st.phase, B.inspShare) * depth * amp;
    // sway and weight
    const sw = P.sway, th = amp * sw.rms * Math.SQRT2 * 0.5 * (Math.sin(2 * Math.PI * sw.f1 * t + 1.3 * seed) + Math.sin(2 * Math.PI * sw.f2 * t + 0.7 * seed));
    const w = amp * weight(t, P.shift, seed);
    const j = JSON.parse(JSON.stringify(base)), add = (id, i, v) => { const a = j[id] = (j[id] || [0, 0, 0]).slice(); a[i] += v; };
    add('pelvis', 0, th); add('pelvis', 1, -w * P.shift.obliquity);
    // the spine bends back over the loaded leg so the head stays above the feet (righting)
    add('spine1', 1, 0.6 * w * P.shift.obliquity); add('spine2', 1, 0.3 * w * P.shift.obliquity); add('neck', 1, 0.1 * w * P.shift.obliquity);
    // breathing: chest extension, clavicles up, the neck keeps the head level
    add('spine3', 0, -b * B.spineExt); add('neck', 0, b * B.spineExt);
    add('clavicle_R', 0, b * B.clavicle); add('clavicle_L', 0, b * B.clavicle);
    // pelvis: over the loaded leg, and forward with the lean (rotation about the ankles)
    let root = V.madd(tpl.root, right, w * P.shift.pelvis * S);   // (let: lowered below if a leg cannot reach)
    root = V.madd(root, fwd, hipH * Math.sin(th * Math.PI / 180) * S);
    // a stop's absorption (opts.brake from brakeAt): the pelvis lower and behind the feet, the trunk leaning back
    const bk = opts.brake;
    if (bk) { root = V.madd([root[0], root[1] + bk.drop * S, root[2]], fwd, -bk.back * S); leanTrunk(add, bk.lean); }
    // the legs of a pose: the pelvis drops until both legs reach their ankles (the loaded leg straightens, as in relaxed
    // standing; its hip rises with the obliquity and the lean); they reach the anchored ankles, knees toward the front
    // (crouched, toward the way the foot points: the knee over the toes [D]); the feet keep the template's world
    // orientation - unless the ankle would dorsiflex past CROUCH.heel: then the heel rises, the foot turning about its
    // ball with the toes flat on the ground (from 6 deg before it, softly; the angle kept from the last frame and
    // corrected once a call: the heel's rise lifts the ankle and stands the shank up [D]); a foot still stepping to its
    // place (opts.settle) turns about its ankle at first, about its ball as it comes down - from the walk its ankle is
    // where it was drawn, the ball's turn had moved it 12 cm in a frame
    const ck = Math.max(0, Math.min(1, opts.crouch || 0)), up = [0, -1, 0], d2r = Math.PI / 180;
    const footF = {}, pole = {}, ballF = {};
    for (const s of ['R', 'L']) { const f = Q.rotate(footR[s], [1, 0, 0]), fh = V.norm(V.sub(f, V.scale(up, V.dot(f, up))));
      footF[s] = fh; pole[s] = ck > 0 ? V.norm(V.lerp(fwd, fh, ck)) : fwd;
      const bp = rig.desc.points.ball[1]; ballF[s] = V.add(rig.by['toes_' + s].at, s === 'L' ? [bp[0], bp[1], -bp[2]] : bp); }
    const HL = CROUCH.heel, soft = x => x <= -HL.soft ? 0 : x >= HL.soft ? x : (x + HL.soft) * (x + HL.soft) / (4 * HL.soft);
    const legs = ps => {
      let r1 = R.fk(rig, ps, fo);
      for (let it = 0; it < 3; it++) {
        let ex = 0;
        for (const s of ['R', 'L']) {
          const sh = rig.by['shank_' + s], reach = (V.len(sh.at) + V.len(sh.to)) * S * 0.9985;
          ex = Math.max(ex, V.len(V.sub(anchor[s], r1.by['thigh_' + s].p)) - reach);
        }
        if (ex <= 0) break;
        ps.root = [ps.root[0], ps.root[1] + ex * 1.05, ps.root[2]];
        r1 = R.fk(rig, ps, fo);
      }
      const solve = ph => { const out = {};
        for (const s of ['R', 'L']) {
          const fR = ph[s] > 0 ? Q.mul(footR[s], Q.rotZ(-ph[s] * d2r)) : footR[s];
          const anc = ph[s] > 0 ? V.madd(anchor[s], V.sub(Q.rotate(footR[s], ballF[s]), Q.rotate(fR, ballF[s])), S * down[s]) : anchor[s];
          const ik = out[s] = IK().twoBone(rig, r1, 'thigh_' + s, 'shank_' + s, anc, pole[s], 1);
          ps.q['thigh_' + s] = ik.qUpper; ps.q['shank_' + s] = ik.qLower;
          const Rth = Q.mul(r1.by.pelvis.R, ik.qUpper), Rsh = Q.mul(Rth, ik.qLower);
          ps.q['foot_' + s] = Q.mul(Q.conj(Rsh), fR);
        }
        return out; };
      const ph0 = st.heel || { R: 0, L: 0 }, ik0 = solve(ph0), ph = {};
      for (const s of ['R', 'L']) { const kv = V.sub(ik0[s].knee, ik0[s].end);
        ph[s] = soft(Math.atan2(V.dot(kv, footF[s]), V.dot(kv, up)) / d2r - HL.df); }
      if (ph.R !== ph0.R || ph.L !== ph0.L) solve(ph);
      if (ph.R > 0 || ph.L > 0) { ps.j = Object.assign({}, ps.j);
        for (const s of ['R', 'L']) if (ph[s] > 0) { const t0 = ps.j['toes_' + s] || [0, 0, 0]; ps.j['toes_' + s] = [t0[0] + ph[s], t0[1], t0[2]]; } }
      ps.heel = ph;
      return ps;
    };
    const keep = p => { st.heel = p.heel; delete p.heel; return p; };
    if (!(ck > 0)) { st.crouchB = 0; return keep(legs({ j, q: {}, root, yaw, breath: b })); }
    // CROUCHED (CROUCH): the trunk leaned, the arms hanging from it with the elbows bent, the pelvis lower; then moved
    // along the way she faces until her centre of mass is where it is upright this frame, over the same feet (the
    // difference is the crouch's alone - none as k goes to 0). The pelvis lowers by smooth(k): near straight a knee
    // bends as the root of the drop - lowered in step with k, it started bending at once, 4 cm a frame at the knee [D]
    const C = crouchShape(), up0 = legs({ j: Object.assign({}, j), q: {}, root: root.slice(), yaw, breath: b }), fwdC = V.dot(R.fk(rig, up0, fo).com, fwd);
    leanTrunk(add, C.lean * ck);
    for (const s of ['R', 'L']) { add('upperarm_' + s, 0, C.arm * C.lean * ck); add('forearm_' + s, 0, C.elbow * ck); }
    const rootC = [root[0], root[1] + C.drop * smooth(ck) * S, root[2]];
    let bsh = st.crouchB || 0, pose = null;
    for (let it = 0; it < C.balance; it++) {
      pose = legs({ j, q: {}, root: V.madd(rootC, fwd, bsh), yaw, breath: b });
      const err = V.dot(R.fk(rig, pose, fo).com, fwd) - fwdC;
      if (Math.abs(err) < 0.02 * S) break;
      bsh -= err / 0.8;
      if (it === C.balance - 1) pose = legs({ j, q: {}, root: V.madd(rootC, fwd, bsh), yaw, breath: b });
    }
    st.crouchB = bsh;
    return keep(pose);
  }

  // ---------------------------------------------------------------- phase 2b: GAIT (walk and run on flat ground)
  // Numbers: docs/animation/notes/locomotion_turning.md and research_report.md ("One phase variable carries the gait").
  // [M] measured / stated in a source, [W] weak or secondary, [D] our derivation or estimate.
  const GAIT = {
    H: 1.75,                                   // stature (m), for Bruderlin & Calvert's normalisation
    // walk -> run at 2.1 m/s, back at 1.9 (Froude 0.5; Thorstensson & Roberthson 1987, Hreljac 1993, Kram 1997 [M])
    switchUp: 2.1, switchDown: 1.9,
    // Joint angles from docs/animation/notes/gait_joint_angles.md: Novacheck 1998 (walk 1.2, run 3.2, sprint 3.9 m/s,
    // digitised [M]) and Chatzilazaridis 2024 (female sprinters, 7.8 m/s [M]). The lab hip angle is the thigh against a
    // pelvis tilted forward ~11 deg in standing, so the thigh's angle from the vertical = hip - pelvic tilt [D]; our rig's
    // pelvis rest is the standing posture, so our pelvis tilts by (lab tilt - 11.4) [D].
    // At initial contact [thigh, shank] angles from the vertical (forward +) [D from M]: walk 1.2 hip 35, knee 10, tilt 12
    // -> [23, 13]; run 3.2 hip 49, knee 32, tilt 21.8 -> [27.2, -4.8]; sprint 3.9 hip 48, knee 26, tilt 22 -> [26, 0];
    // female sprint 7.8: leg 14 deg ahead, knee 31 -> [29.1, -1.9]. The ankle lands T sin(thigh) + L sin(shank) ahead
    // of the hip.
    // Peak swing knee flexion [thigh from vertical, knee, at share of swing] [D from M]: walk hip 22, knee 60, tilt 11,
    // 72 % -> [11, 60, 0.26]; run hip 36, knee 89, tilt 18.6, 66 % -> [17.4, 89, 0.44]; sprint 3.9 hip 41, knee 106,
    // tilt 19.6 -> [21.4, 106, 0.46]; female sprint 7.8: knee 146 (thigh 25 [D]) -> [25, 146, 0.42]. The ankle's peak
    // lift follows from it.
    walk: {
      // step frequency (steps/min) = sqrt(60 v / (0.004 H)) ~ 92.6 sqrt(v) (Bruderlin & Calvert 1989 [M]);
      // stance share = 0.5 + (29.08 - 0.16 sf) / 100 (their double-support relation [M]; 0.62 at 1.2-1.4 m/s, Novacheck
      // 1998 and Moissenet 2019 [M])
      k: 0.004,
      ic: [[1.2, [23, 13]]], swingPeak: [[1.2, [11, 60, 0.26]]],
      // mid-stance (30 %: hip 10, knee 9, tilt 12) and toe-off (62 %: hip 2.5, knee 42, tilt 10.4), Novacheck [D from M]
      ms: [[1.2, [-2, -11, 0.48]]], to: [[1.2, [-7.9, -49.9]]], dutyMeasured: 0.62,
      // WALKING KEY ANGLES FROM SPEED (Moissenet, Leboeuf & Armand 2019 regressions, female, 25 y, BMI 21.2, leg 0.92 m;
      // values at 1.4 m/s and slopes per m/s [D from M]): hip at foot strike 27.7 (+6.8), hip at foot off -4.6 (-9.9),
      // knee at foot off 34.8 (-4.1), swing knee peak 55.3 (+7.2) at 72.6 % (-2.5), foot off at 62.3 % (-7.3);
      // mid-stance hip 3.2 at 30.9 %; knee at strike ~0 (the regression's -2.5 is an artefact) -> 2, at mid-stance ~3 [D];
      // the hip angles are against the lab pelvis, ~11 deg forward in walking (Novacheck 1998 [M]) -> thigh = hip - 11;
      // the thigh at the swing knee peak: Novacheck's 11 at 1.2 m/s plus the hip swing slope +4.6 [D]
      moissenet: { v0: 1.4, tilt: 11, fs: [27.7, 6.8], fo: [-4.6, -9.9], kneeFS: 2, kneeFO: [34.8, -4.1], msHip: 3.2, msKnee: 3,
        msAt: 0.496, swingKnee: [55.3, 7.2], swingAt: [0.726, -0.025], swingThigh: [11, 4.6], foTiming: [0.623, -0.073] },
      tilt: 0,                                 // pelvic tilt above standing: walking ~10-12 deg lab = standing [M, D]
      // WALKING UPPER BODY (docs/animation/notes/walking_fullbody.md):
      // pelvis rotation range (women) 11 deg at 0.40 m/s -> 19 at 1.47 (Yang [W, thesis]) -> amplitudes 5.5 -> 9.5, most
      // forward on the leading-leg side at ~4 % of the cycle (Huthwelker 2023 [M]); obliquity range 9.4 deg in women
      // (Smith 2002 [S]) -> amplitude 4.7, the trailing side lower in loading response (0-10 %, Molina-Rueda 2014 [M])
      pelvisYaw: [[0.4, 5.5], [1.47, 9.5], [2.5, 11]], yawPhase: 0.04, obliquity: 4.7, oblPhase: 0.05,
      // the thorax turns against the pelvis in space: 6.9 deg in space, 13.7 relative to the pelvis at 1.2 m/s (Chung 2010
      // [M]) -> thorax in space ~0.37 x the pelvis, opposite [D]; most of the twist mid-thoracic (Huthwelker [M])
      thoraxSpace: 0.37,
      // arms (women, 1.27 m/s overground, Kahn 2019 [M]): shoulder flexion mean 4, range 24.5; elbow mean 12, range 28;
      // the shoulder range +6 deg per m/s (25 -> 30 from 1.17 to 2.0 m/s, men, Kim 2025 [M])
      armMean: 4, armAmp: [[0.5, 9], [1.27, 12.25], [2.0, 15]], elbow: 12, elbowAmp: 14,
      stepWidth: 6, toeOut: 6,                 // half the distance between the ankles (cm) and toe-out (deg) [D]
      strikePitch: [[1, 20]],                  // foot pitch at heel strike (toes up), women 20-29 y: 20 deg (Altman & Davis 2012 via the note [M])
      toeOffPitch: [[1, 70]],                  // foot pitch at toe-off: ~70 deg [M]
      toeMax: 42,                              // toe (first MTP) extension in walking ~42 deg [S]
      heelRocker: 0.1,                         // foot flat at 6.2 % of the cycle = 0.1 of stance (Moissenet 2019 female [D from M])
      heelOff: 0.5,                            // scheduled heel rise from this share of stance; it starts earlier when the ankle reaches its limit
      swingPlantar: 16,                        // ankle plantarflexion at toe-off, relaxing to neutral by mid-swing (Novacheck: -16 at TO [M])
      dfMax: 15                                // the heel rises when the ankle reaches this dorsiflexion: walking peak +12 to +14.7 (Novacheck, Moissenet [M])
    },
    run: {
      // stride frequency (Hz) vs speed: 1.40 at 3.2-4.1 m/s (Cavanagh & Kram 1989 [W]), 1.95 at 8 m/s (Nilsson &
      // Thorstensson 1987 [M]), 2.17 at 9.5 m/s (from 0.11 s contacts, Weyand et al. 2010 [M] -> [D]); 1.35 at 2 m/s [D]
      freq: [[2.0, 1.35], [3.65, 1.40], [8.0, 1.95], [9.5, 2.17], [12, 2.45]],
      // stance share: 0.39 at 3.2, 0.365 at 3.9, ~0.22 at 8-9 m/s (Novacheck 1998 [M]); 0.42 at 2 m/s [D]
      // (0.22 at 7.8 m/s: female sprinters, 0.11 s contacts at 4.0 steps/s - Chatzilazaridis 2024 [M])
      duty: [[2.0, 0.42], [3.2, 0.39], [3.9, 0.365], [7.8, 0.22], [9.5, 0.22]],
      // pelvic tilt above standing: ~20 deg lab at 3.2, ~22 at 3.9 (Novacheck [M]) minus 11.4 standing [D]; further
      // forward with speed [M qualitative] -> 12 at 9 m/s [D]
      tilt: [[2.0, 6], [3.2, 8.6], [3.9, 10.4], [9.0, 12]],
      ic: [[3.2, [27.2, -4.8]], [3.9, [26, 0]], [7.8, [29.1, -1.9]]],
      // mid-stance [thigh, shank, at share of stance] and toe-off [thigh, shank] [D from M]: run 3.2 (14 %: hip 36, knee
      // 44.8, tilt 21; TO 39 %: hip -3.7, knee 25, tilt 21), sprint 3.9 (12.5 %: hip 32, knee 39.5, tilt 22.9; TO: hip
      // -6.5, knee 22, tilt 23.8), female sprint 7.8 (knee 41 at mid-stance with the leg vertical; take-off leg 35 deg
      // behind, knee 26)
      ms: [[3.2, [15, -29.8, 0.36]], [3.9, [9.1, -30.4, 0.34]], [7.8, [19.9, -21.1, 0.5]]],
      to: [[3.2, [-24.7, -49.7]], [3.9, [-30.3, -52.3]], [7.8, [-22.4, -48.4]]],
      swingPeak: [[3.2, [17.4, 89, 0.44]], [3.9, [21.4, 106, 0.46]], [7.8, [25, 146, 0.42]]],
      // SWING KEYS after the peak knee flexion [share of swing, thigh, shank] (Novacheck 1998 [D from M]): run 3.2 - ankle
      // swing max 75 % (hip 52, knee 73, tilt 20.7), hip swing max 82 % (hip 55.3, knee ~50, tilt 21.3: the KNEE DRIVE),
      // terminal swing 95 % (hip 48.8, knee 21.9, tilt 19.1); sprint 3.9 - hip max 81 % (64.6, ~62, 21.9), late swing 90 %
      // (59, ~39, 20.4), pre-contact 98 % (47, ~28, 19.4); 7.8 m/s: no time-resolved data - the 3.9 shape with a higher
      // knee drive [D]
      // KNEE DRIVE above 3.9 m/s: peak thigh flexion 0.102 v + 0.273 rad (Clark et al. 2020, 40 runners, 20 F [M]),
      // women 2-4 deg below the pooled line: 53.2 deg at 7.06, 60.6 at 8.06 m/s (fast women [M]) -> 59 at 7.8, 66 at
      // 9.5 [D]; at ~78-82 % of the stride (Clark: ~75-80 %; Novacheck 81-82 % [M]) -> ~0.72 of the swing [D]; the knee
      // there ~70 deg [D]; then the thigh sweeps back to the contact angle ("whip from the hip", Clark [M]) while the
      // knee extends to its contact flexion (31 deg, Chatzilazaridis [M]) - the foot comes down onto the ground [D]
      swingKeys: [[3.2, [[0.59, 31.3, -41.7], [0.70, 34.0, -16.0], [0.92, 29.7, 7.8]]],
        [3.9, [[0.70, 42.7, -19.3], [0.84, 38.6, -0.4], [0.97, 27.6, -0.4]]],
        [7.8, [[0.72, 59, -11], [0.86, 44, -14], [0.95, 35, -6]]],
        [9.5, [[0.73, 66, -8], [0.87, 48, -12], [0.95, 37, -5]]]],
      // female runners, 2.8 / 3.3 / 3.9 m/s: pelvis rotation range 14.2 / 15.8 / 17.0 deg, obliquity ~14-16.5
      // (Kovse et al. 2025 [M]) -> amplitudes (half ranges); the swing side most forward at mid-swing (~70 % from its
      // contact) and turning back by contact (Novacheck 1998 [M]; peak lumbo-pelvic rotation before foot strike in
      // running, Saunders 2005 [W])
      pelvisYaw: [[2.8, 7.1], [3.9, 8.5], [9.5, 10]], yawPhase: 0.7, obliquity: 7.5, oblPhase: 0.05,
      // SHOULDERS: shoulder-girdle yaw 23.75 deg at 3 m/s, 17.5 with 1.2 kg per arm (Pontzer et al. 2009 [M]; taken as
      // the range: walking's 8.1 matches Chung's walking thorax range) -> with both arms loaded +-8.7 [D] (her own:
      // GAIT.load, by what her hands hold - the bat alone +-10.3);
      // the opposite shoulder most forward when the swing leg is most forward (Novacheck [M]), ~80-100 % from the
      // contact, the shoulders ~74-94 deg behind the pelvis (Pontzer [M]) -> phase 0.9 [D]; the head turns 0.26 x the
      // shoulders (6.1 / 23.75, Pontzer [M])
      thoraxPhase: 0.9, headShare: 0.26,
      // ARMS: elbow mean 92 deg at 2.9-3.2 m/s (Yegian et al. 2019 [M]); the arm most forward at the other foot's contact
      // (Yegian [M]: as now); the elbow is most flexed with the arm forward and starts to extend there (Yegian [M]),
      // opening in the backswing: +-10 at a jog [D] up to an elbow range of 67-84 deg at top speed (Mann & Herman 1985
      // [W, via Macadam 2018]) -> +-38 at 9.5 [D]; shoulder range
      // 50 + 13 (v - 5) deg between ~50 at 4-6 m/s (Lockie 2003 [W]) and 118-135 at ~10 m/s (Mann & Herman [W]), at
      // least 25 at a jog [D] -> amplitudes; centred a little behind (+45 / -51 in a start, Otsuka 2016 [M]) -> -3
      armAmp: [[2.0, 12.5], [3.0, 12.5], [5.0, 25], [7.0, 38], [9.5, 54]], armMean: -3, elbow: 92,
      elbowAmp: [[2.0, 8], [3.0, 10], [9.5, 38]],
      // centre-of-mass excursion (cm), women: sacrum 8.25 / 6.97 / 5.60 at 2.49 / 3.25 / 3.81 m/s (Cejudo-Alba 2026 [M]);
      // ~6 at 7.8 m/s (female sprinters, Chatzilazaridis 2024 [D]) - the self test's reference
      bob: [[2.49, 8.25], [3.25, 6.97], [3.81, 5.6], [7.8, 6]],
      stepWidth: 3, toeOut: 4,                   // [D]
      // foot pitch at contact: heel strike ~15 deg at 3.2 m/s (rearfoot strike > 8 deg, Altman & Davis [M]; Novacheck:
      // heel contact at 3.2, forefoot at 3.9 [M]); toes down at elite sprint speed (ankle -8 to -10 at contact [M, W])
      strikePitch: [[2.0, 15], [3.2, 15], [3.9, -2], [8.0, -8]],
      toeOffPitch: [[2.0, 60], [9.5, 70]],       // [D]
      clear: 6,                                  // swing clearance (cm), gone at the contact [D]
      toeMax: 45,                                // sprint MTP range 38-47 deg (Lake & Smith 2016 [M])
      heelRocker: 0.13, heelOff: 0.35,           // [D]
      swingPlantar: 17,                          // ankle -17 at toe-off (Novacheck 3.2 [M])
      dfMax: 30,                                 // running mid-stance dorsiflexion +29.8 (Novacheck 3.2 [M])
      // steady trunk lean (deg from standing): 10.3 more flexed than standing at 2.8-3.3 m/s (Folland et al. 2017, 97
      // runners, 47 F [M]); top speed: 9-11 at contact, 6-7 at toe-off (Bissas / Paradisis 2019 [M]), upper trunk 14,
      // lower 5 (Nagahara 2014 [M]) -> 9 [D]; a pitch wave of +-2.75 deg twice per stride (range 5.5, Folland [M]), most
      // flexed at mid-stance [D]
      lean: [[2.0, 8], [3.0, 10.3], [9.5, 9]], trunkWave: 2.75
    },
    // LOADS (notes/running_fullbody.md 8b-5, our computation): the arm's inertia about the shoulder, the elbow at 92 deg,
    // is ~0.2 kg m^2 (armI; de Leva, 65 kg); an item held at the grip, gripD 0.44 m from it, adds m gripD^2 + its own I -
    // a 1 kg bottle doubles it, the bat adds 0.3-0.4. 1.2 kg per arm at the elbow (+0.075 kg m^2, +40 %) cut the shoulder
    // yaw by 26 % (Pontzer et al. 2009 [M]). An arm swings x 1 / (1 + dI / (k armI)) of the free swing: k = 3 gives the
    // bottle arm 0.75 and the bat arm 0.62 (batArm: 0.6, the bat's own) [D]; at speed (drive) it takes back `drive` of what
    // the load took (the bottle: 0.85) [D]. The empty hand swings freely, 1 (the user, 2026-12-16: the left hand empty).
    // The thorax's yaw: free +-11.9 (yawFree, Pontzer's 23.75 range), both arms loaded +-8.75 (yawLoaded, his 17.5),
    // each loaded arm (dI from loadedI, Pontzer's load, on) half the difference - the bat alone +-10.3 [D]
    batArm: 0.6, load: { armI: 0.2, gripD: 0.44, k: 3, drive: 0.4, yawFree: 11.9, yawLoaded: 8.75, loadedI: 0.075 },
    // the bat arm at speed (the user, 2026-12-14: at a sprint the bat swung round her head; then: the arm calmer, so the
    // bat does not swing much, and a little lower; then: the most stretched position of that - back, the elbow open - as
    // the middle, a bigger swing about it): from v[0] to v[1] m/s the bat arm swings x swing (the elbow's swing x
    // elSwing) about armMean (shoulder flexion) with the elbow at `elbow` - at 9.5 m/s +-20 deg about -17 -, a little out
    // (abd); the forearm's twist and the wrist's flexion (twist, flex) [D]; followed in tau s. aim (null: off - the user,
    // 2026-12-14: left for later): the barrel hung down and forward from the fist (batAim: aim - the shares of back and
    // out; rate deg/s), the bat turned in the fingers for it (regrip deg about the palm's normal: 180, the reverse grip,
    // still across the palm); pose.gripK says how far
    batLow: { v: [4.5, 7.5], tau: 0.25, armMean: -17, swing: 0.55, abd: 8, elbow: 68, elSwing: 0.5, twist: 0, flex: 20, aim: null, rate: 1500, regrip: -180 },
    // DRIVE (the user, 2026-12-14: a faster run must not play the same motion faster - bigger, more aggressive motion):
    // from v[0] to v[1] m/s (smoothly; k 0..1) on top of the measured values: the trunk leans further forward (lean,
    // deg) and pitches more with each stance (trunkWave), the pelvis and the shoulders turn more (pelvis, thorax: deg of
    // amplitude), the arms swing harder (arm x the amplitude, centred armMean deg further back - the fist
    // stays below the face -, elbow x the elbow's swing, a loaded left arm's share up by GAIT.load.drive), the knee drives higher (knee: deg more thigh flexion at the drive key, half at the next), the head goes
    // down and forward with the trunk (neck: deg the neck gives up of keeping it level) [D]
    drive: { v: [2.5, 8], lean: 12, trunkWave: 1.75, pelvis: 4, thorax: 8, arm: 0.15, armMean: -5, elbow: 0.2, knee: 12, neck: 5 },
    pelvisIn: 0.2,   // s: a start from a drawn pose (a landing, standing) takes the pelvis's angles into the gait's [D]
    // acceleration lean: the foot-to-centre-of-mass line leans atan(a / g) (Kugler & Janshen 2010: push direction vs
    // lean r = 0.93 [M]; a standing start's first stance 25.5 deg vs atan 27, Otsuka 2016 [M]); the trunk leans ~1.8 x
    // that, the hips being flexed (45-73 vs 25-29 deg in the first steps, Nagahara 2014, Otsuka [M] -> [D]). A standing
    // start's 49 deg (Standing & Maulder 2017 [M]) comes with the whole body inclined over feet placed behind it; our
    // gait leans the trunk only, and at 49 that read as the body folding into the ground (user, 2026-12-11) -> the
    // whole trunk lean at most 30 running and 20 walking until the legs take part [D]; braking at most 15 back (no data:
    // upright to slightly back, notes/running_fullbody.md 8b-8 [D]). The lean follows its target through a critically
    // damped spring (leanOmega 1/s: ~0.15 s to two thirds) - a game's near-instant start does not fold the trunk in
    // one frame [D]
    accTau: 0.15, accTrunk: 1.8, leanFwd: [20, 30], leanBack: 15, leanOmega: 14,
    // TERRAIN (phase 2c): the footprint is searched along the travel direction, nearest first (shifts, cm), for a place
    // where heel and ball are both on the ground, the slope between them is at most maxSlope and nothing under the
    // foot (mid-foot, toe tip) stands out above that line by more than bump (cm). The stance foot lies on that line
    // (Johansen 2009: feet aligned with the ground below them). The swing foot's floor is an envelope (envelopeAt):
    // ground near a sole point (up to reach cm ahead and behind, on a world grid every every cm) counts as k cm lower
    // per cm away, so a riser becomes a steep ramp the foot rises along instead of a wall it jumps over, and an edge a
    // ramp it goes down instead of a drop; a footprint that would already be under that envelope (a toe at the foot of
    // a riser, a heel at the foot of a drop) is not taken. maxSlope: the ankle's 30 deg dorsiflexion minus a margin
    // for the shank's own inclination [D]; the shifts, the bump and the envelope [D]
    foothold: { shifts: [0, 4, -4, 8, -8, 12, -12, 16, -16, 20, -20], maxSlope: 25, bump: 1.5, drop: 1.5, k: 1.2, reach: 24, every: 2 },
    // the swing's first part (its fraction) in which the ankle and the toes leave the angles the stance ended with
    liftBlend: 0.2,
    // the swing ankle's fastest turn (deg/s) [D]
    swingRelRate: 600,
    // the swing's following of its predicted footprint's shift (1/s) [D]
    predOmega: 40,
    // the pelvis lowered to reach a foot rises again with this spring when the foot lets go (1/s) [D]
    lowerOmega: 40,
    levelOmega: 18   // the walking support level's spring (1/s; settles in ~0.3 s) [D]
  };
  // the envelope of the ground near world x (GAIT.foothold): the highest of the ground at x and of the ground at the
  // points of a fixed world grid within reach, each lowered by k x its distance (y down: the smallest g + k |dx|).
  // The grid is fixed in the world so the swing floor and the footprint test see the same samples.
  // (and the window's two ends, the ground there between the grid's points: the least of a continuous function over a
  // moving interval is continuous - with the grid's points only, each point that came into reach on a slope steeper
  // than k raised the floor at once: in front of a 68 deg slope the swing ankle jumped 1.6 cm in a frame)
  function envelopeAt(S, probe, x) {
    const F = GAIT.foothold, step = F.every * S, R = F.reach * S, g0 = probe(x);
    let m = g0 == null ? Infinity : g0;
    for (let i = Math.ceil((x - R) / step), i1 = Math.floor((x + R) / step); i <= i1; i++) {
      const xi = i * step, g = probe(xi); if (g != null) m = Math.min(m, g + F.k * Math.abs(xi - x));
    }
    for (const xe of [x - R, x + R]) { const i = Math.floor(xe / step), ga = probe(i * step), gb = probe((i + 1) * step);
      if (ga != null && gb != null) m = Math.min(m, ga + (gb - ga) * (xe / step - i) + F.k * R); }
    return m;
  }
  // the footprint for a heel whose nominal position is hx: { x, y, slope (deg, toes up +) }. probe(x) -> the ground's y
  // below x (y down) or null; fixed: no search (a foot that is already standing there). A place is good when heel and
  // ball are on the ground, the slope between them is at most maxSlope and the foot lying on that line (heel, mid-foot,
  // ball, toe tip) is nowhere below the envelope by more than bump - no bump under the foot, no riser just ahead of the
  // toes, no drop just behind the heel: the swing that ends there and the one that starts there stay above the envelope
  // - and the mid-foot and the toe tip have ground at most drop below them (the toes push off there).
  // (prefer: the shift to try first - the one taken last frame: a prediction that moves with the speed swapped
  // between shifts frame to frame on uneven ground, and its swing foot with it) -> { x, y, slope, o (the shift) }
  function footholdAt(S, dir, probe, hx, fixed, fallbackY, prefer) {
    const F = GAIT.foothold, at = (h, d) => probe(h + dir * d * S);
    for (const o of fixed ? [0] : prefer != null ? [prefer].concat(F.shifts.filter(o => o !== prefer)) : F.shifts) {
      const h = hx + dir * o * S, gh = at(h, 0), gb = at(h, 18.4);
      if (gh == null || gb == null) continue;
      const sl = Math.atan2(gh - gb, 18.4 * S) * 180 / Math.PI;
      if (Math.abs(sl) > F.maxSlope) continue;
      const line = d => gh + (gb - gh) * d / 18.4;
      if (!fixed && [0, 9, 18.4, 26.3].some(d => envelopeAt(S, probe, h + dir * d * S) < line(d) - F.bump * S)) continue;
      // (the toes push off: ground under the mid-foot and the toe tip, not an overhang)
      if (!fixed && [9, 26.3].some(d => { const g = at(h, d); return g == null || g > line(d) + F.drop * S; })) continue;
      return { x: h, y: gh, slope: sl, o };
    }
    // nowhere good (steeper than maxSlope, or no place without an edge): at the nominal place, the foot's slope clamped
    // to maxSlope, resting on whichever of heel, mid-foot, ball and toe tip meets the ground first (y down: the line's
    // heel height is the smallest g(d) + tan(slope) d)
    const gs = [0, 9, 18.4, 26.3].map(d => [d, at(hx, d)]).filter(([, g]) => g != null);
    if (!gs.length) return { x: hx, y: fallbackY, slope: 0 };
    const g0 = at(hx, 0), g1 = at(hx, 18.4), raw = g0 != null && g1 != null ? Math.atan2(g0 - g1, 18.4 * S) * 180 / Math.PI : 0;
    const sl = Math.max(-F.maxSlope, Math.min(F.maxSlope, raw)), tn = Math.tan(sl * Math.PI / 180);
    return { x: hx, y: Math.min(...gs.map(([d, g]) => g + tn * d * S)), slope: sl };
  }
  const lerpTab = (tab, v) => { if (v <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (v <= tab[i][0]) { const [a, A] = tab[i - 1], [b, B] = tab[i]; return A + (B - A) * (v - a) / (b - a); } return tab[tab.length - 1][1]; };
  const lerpVec = (tab, v) => { if (v <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (v <= tab[i][0]) { const [a, A] = tab[i - 1], [b, B] = tab[i], t = (v - a) / (b - a); return A.map((x, k) => x + (B[k] - x) * t); } return tab[tab.length - 1][1]; };
  // smooth interpolation through keys [[u, a, b], ...] (u ascending): cubic Hermite with finite-difference tangents
  // (velocity continuous through every key - no stop at the keys, unlike segment-wise easing)
  function hermiteKeys(K, u) {
    const n = K.length;
    if (u <= K[0][0]) return [K[0][1], K[0][2]];
    if (u >= K[n - 1][0]) return [K[n - 1][1], K[n - 1][2]];
    let i = 0;
    while (i < n - 2 && u > K[i + 1][0]) i++;
    const t0 = K[i][0], t1 = K[i + 1][0], h = t1 - t0, t = (u - t0) / h;
    const tan = (j, c) => { const a = K[Math.max(0, j - 1)], b = K[Math.min(n - 1, j + 1)]; return (b[c] - a[c]) / Math.max(1e-6, b[0] - a[0]); };
    const h00 = 2 * t * t * t - 3 * t * t + 1, h10 = t * t * t - 2 * t * t + t, h01 = -2 * t * t * t + 3 * t * t, h11 = t * t * t - t * t;
    return [1, 2].map(c => h00 * K[i][c] + h10 * h * tan(i, c) + h01 * K[i + 1][c] + h11 * h * tan(i + 1, c));
  }
  const lerpKeys = (tab, v) => { if (v <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (v <= tab[i][0]) { const [a, A] = tab[i - 1], [b, B] = tab[i], t = (v - a) / (b - a); return A.map((k, j) => k.map((x, c) => x + (B[j][c] - x) * t)); } return tab[tab.length - 1][1]; };
  // walking key angles at speed v from the Moissenet regressions (see GAIT.walk.moissenet): [thigh, shank] from the
  // vertical at contact, mid-stance (+ its share of the stance) and toe-off, and the swing knee peak [thigh, knee, share]
  function walkAngles(v) {
    const M = GAIT.walk.moissenet, d = v - M.v0, at = c => c[0] + c[1] * d, fo = at(M.foTiming);
    const ic = at(M.fs) - M.tilt, to = at(M.fo) - M.tilt, ms = M.msHip - M.tilt, sw = at(M.swingThigh);
    // late swing: the hip's swing maximum 28.6 deg (+4.6 per m/s) at 87.6 % (Moissenet [M]), the knee ~12 there (between
    // Novacheck's 20 at 87 % and Moissenet's 7.9 at 90.7 % [D])
    const late = at([28.6, 4.6]) - M.tilt, uLate = Math.max(0.5, Math.min(0.97, (0.876 - fo) / (1 - fo)));
    return { late: [uLate, late, late - 12], ic: [ic, ic - M.kneeFS], ms: [ms, ms - M.msKnee, M.msAt], to: [to, to - at(M.kneeFO)],
      sp: [sw, at(M.swingKnee), Math.max(0.05, Math.min(0.95, (at(M.swingAt) - fo) / (1 - fo)))], duty: fo };
  }
  // gait parameters at speed v (m/s) and mode: stride frequency (Hz), stride length (m), stance share
  function gaitParams(v, run) {
    const G = GAIT;
    if (!run) {
      // cadence: Bruderlin & Calvert; stance share: Moissenet's foot-off timing (female) [M]
      const sf = Math.sqrt(60 * Math.max(v, 0.05) / (G.walk.k * G.H)), fs = sf / 120;
      return { fs, L: v / fs, duty: Math.max(0.52, Math.min(0.8, walkAngles(v).duty)), sf };
    }
    const fs = lerpTab(G.run.freq, v);
    return { fs, L: v / fs, duty: lerpTab(G.run.duty, v), sf: fs * 120 };
  }

  // gait(rig, st, input) -> pose. Stateful (st): gait phase, mode, footprints. input = { x, y (the physics position:
  // feet on the ground), vx (world units/s), dt (s), yaw, cheat, base (upper-body joint parameters) }.
  // The phase advances with the DISTANCE travelled (phase += |dx| / stride length): the planted foot stays where it
  // landed; the next footprint is predicted from the current speed every frame (Johansen 2009) until the foot lands.
  // ---- per-mode setup (pure): everything the gait needs at speed v for walking (run false) or running (run true)
  const rot2 = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  // (ck: crouched, 0..1 - CROUCH: walking only; the stride shorter at the same speed; every key's foot where the
  // upright key puts it under the hip, the hip `drop` lower and the foot `ahead` further forward: the thigh and shank
  // from the two links, the knee forward - the keys stay one leg's path, the stance's reach the same, the pelvis as
  // high at contact as at toe-off (added to the keys' angles instead, the pelvis rose 24 cm through a stance and fell
  // back at the next contact) [D])
  function modeSetup(rig, v, run, ck) {
    const G = GAIT, W = run ? G.run : G.walk, S = rig.S, d2r = Math.PI / 180;
    const C = !run && ck > 0 ? crouchShape() : null, gp0 = gaitParams(v, run), cs = C ? 1 + (C.stride - 1) * ck : 1;
    const gp = C ? Object.assign({}, gp0, { fs: gp0.fs / cs, L: gp0.L * cs, sf: gp0.sf / cs }) : gp0;
    const val = x => typeof x === 'number' ? x : lerpTab(x, v);
    const T = V.len(rig.by.shank_R.at), Lsh = V.len(rig.by.shank_R.to), Lu = gp.L * 100 * S;
    // ([thigh, shank], deg from the vertical, forward +: the foot's place under the hip (cm), moved, and the two links
    // to it)
    const low = a2 => { if (!C) return a2;
      const x = T * Math.sin(a2[0] * d2r) + Lsh * Math.sin(a2[1] * d2r) + C.ahead * smooth(ck), y = T * Math.cos(a2[0] * d2r) + Lsh * Math.cos(a2[1] * d2r) - C.drop * smooth(ck);
      const d = Math.max(Math.abs(T - Lsh) + 1e-3, Math.min(T + Lsh - 1e-3, Math.hypot(x, y))), b0 = Math.atan2(x, y) / d2r;
      const aT = Math.acos((T * T + d * d - Lsh * Lsh) / (2 * T * d)) / d2r, aL = Math.acos((Lsh * Lsh + d * d - T * T) / (2 * Lsh * d)) / d2r;
      return [b0 + aT, b0 - aL]; };
    const WA = run ? null : walkAngles(v);
    let ic = WA ? WA.ic.slice() : lerpVec(W.ic, v), toA = WA ? WA.to.slice() : lerpVec(W.to, v);
    const ms1 = WA ? WA.ms : lerpVec(W.ms, v), sp = WA ? WA.sp : lerpVec(W.swingPeak, v);
    const alpha = val(W.strikePitch), toeOff = val(W.toeOffPitch), toeMax = W.toeMax;
    // (a forefoot strike turns about the first MTP joint, 2 cm above the sole: ankle = MTP + rot (-12.4, 4.7))
    const strikeRel = alpha >= 0 ? rot2(6, 6.7, alpha * d2r) : (r2 => [r2[0], 2 + r2[1]])(rot2(-12.4, 4.7, alpha * d2r));
    // the ankle's advance as the foot rolls from its strike pose to its toe-off pose (cm, relative to the heel's flat
    // ground position)
    const ankleAtTO = toeOff <= toeMax ? 18.4 + rot2(-12.4, 4.7, -toeOff * d2r)[0] : 26.3 + rot2(-7.9, 2, -(toeOff - toeMax) * d2r)[0] + rot2(-12.4, 4.7, -toeOff * d2r)[0];
    const ankleAtIC = alpha >= 0 ? strikeRel[0] : 18.4 + strikeRel[0], roll = (ankleAtTO - ankleAtIC) * S;
    // STANCE: the measured stance share x the stride fixes the body's travel in stance; the contact / mid-stance /
    // toe-off thigh angles are scaled by one factor k (the knee flexion kept) so the leg's excursion plus the foot's roll
    // covers it [D]: the measured shape, its amplitude following the speed (k by bisection)
    const Dmeas = gp.duty * Lu, scaleA = (a2, k) => [a2[0] * k, a2[0] * k - (a2[0] - a2[1])];
    const reachOf = k => { const i2 = scaleA(ic, k), t2 = scaleA(toA, k);
      return (T * (Math.sin(i2[0] * d2r) - Math.sin(t2[0] * d2r)) + Lsh * (Math.sin(i2[1] * d2r) - Math.sin(t2[1] * d2r))) * S + roll; };
    let klo = 0.4, khi = 2.0;
    for (let it = 0; it < 30; it++) { const km = (klo + khi) / 2; if (reachOf(km) < Dmeas) klo = km; else khi = km; }
    const kAng = (klo + khi) / 2;
    const icS = scaleA(ic, kAng);   // (upright: the swing keys' shift below)
    ic = low(icS); toA = low(scaleA(toA, kAng));
    const msA = low([ms1[0] * kAng, ms1[0] * kAng - (ms1[0] - ms1[1])]).concat([ms1[2]]);
    const spL = low([sp[0], sp[0] - sp[1]]), spC = C ? [spL[0], spL[0] - spL[1], sp[2]] : sp;
    const ahead = (T * Math.sin(ic[0] * d2r) + Lsh * Math.sin(ic[1] * d2r)) * S, behind = -(T * Math.sin(toA[0] * d2r) + Lsh * Math.sin(toA[1] * d2r)) * S;
    const duty = Math.max(0.15, Math.min(0.75, (ahead + behind + roll) / Lu));
    // swing keys after the peak knee flexion (walk: the hip's swing maximum; run: knee drive and terminal swing)
    // (the keys lead to the measured contact pose; the contact pose was scaled with the stance above, so the keys move
    // with it, more toward the contact - no lurch onto a contact angle the keys did not lead to [D])
    const icRaw = WA ? WA.ic : lerpVec(W.ic, v), dI = [icS[0] - icRaw[0], icS[1] - icRaw[1]];
    // (the drive, GAIT.drive: running only)
    const D = G.drive, dk = run ? smooth((v - D.v[0]) / (D.v[1] - D.v[0])) : 0;
    const keys = (WA ? [WA.late] : lerpKeys(W.swingKeys, v)).filter(k => k[0] > sp[2] + 0.02 && k[0] < 0.99)
      .map(([u, a, b], i) => { const w = Math.pow((u - sp[2]) / (1 - sp[2]), 2), kn = D.knee * dk * (i === 0 ? 1 : i === 1 ? 0.5 : 0);
        return [u].concat(low([a + dI[0] * w + kn, b + dI[1] * w])); });
    const cc = C ? ck : 0, Cc = C || CROUCH;
    return { run, fs: gp.fs, L: gp.L, Lu, duty, dutyMeas: gp.duty, sf: gp.sf, kAng, ic, toA, msA, sp: spC, keys, alpha, toeOff, toeMax,
      strikeRel, ahead, heelRocker: W.heelRocker, heelOff: W.heelOff, swingPlantar: W.swingPlantar, dfMax: W.dfMax + (C ? Cc.dfMax * ck : 0),
      stepWidth: W.stepWidth + Cc.width * cc, toeOut: W.toeOut, yawA: val(W.pelvisYaw) + D.pelvis * dk, obl: val(W.obliquity), tilt: val(W.tilt),
      tiltWave: run ? 2.75 : 1, armA: val(W.armAmp) * (1 + D.arm * dk), el: val(W.elbow) + Cc.elbow * cc, lean: (run ? val(W.lean) + D.lean * dk : 0) + Cc.lean * cc,
      trunkWave: (W.trunkWave || 0) + D.trunkWave * dk, drive: dk,
      yawPhase: W.yawPhase || 0, oblPhase: W.oblPhase || 0, armMean: (W.armMean || 0) + D.armMean * dk + Cc.arm * Cc.lean * cc, elAmp: val(W.elbowAmp || 0) * (1 + D.elbow * dk),
      // the thorax's rotation in space: walking against the pelvis (thoraxSpace x its rotation, opposite), running its
      // own wave; the head's share of it
      thA: run ? thoraxYaw(rig) + D.thorax * dk : W.thoraxSpace * val(W.pelvisYaw), thPhase: run ? W.thoraxPhase : (W.yawPhase || 0) + 0.5, headShare: W.headShare || 0 };
  }
  // WHAT THE HANDS HOLD (GAIT.load): the inertia an item adds about the shoulder (kg m^2), an arm's swing share (the bat's
  // own, batArm; any other item by its inertia; an empty hand 1; at speed - drive 0..1 - back by load.drive of the loss)
  // and the thorax's running yaw amplitude by the loaded arms
  const heldI = (rig, s) => { const it = RIG().held(rig.desc, 'hand_' + s), L = GAIT.load; return it ? it.mass * L.gripD * L.gripD + (it.I || 0) : 0; };
  function armShare(rig, s, drive) {
    const it = RIG().held(rig.desc, 'hand_' + s), L = GAIT.load;
    if (!it) return 1;
    const k = it === rig.desc.props.bat ? GAIT.batArm : 1 / (1 + heldI(rig, s) / (L.k * L.armI));
    return k + (1 - k) * L.drive * (drive || 0);
  }
  const thoraxYaw = rig => { const L = GAIT.load, n = ['R', 'L'].reduce((a, s) => a + Math.min(1, heldI(rig, s) / L.loadedI), 0); return L.yawFree - (L.yawFree - L.yawLoaded) * n / 2; };
  // the walking gait's cycle at v m/s -> { f (cycles/s), Lc (cm), duty (the setup's own stance share: the legs' reach
  // and the foot's roll over the stride) } - the climb's rhythm where the ground under her is nearly level (its foot,
  // its top: the playground's climb, M.slope's cyc)
  const GCYC = new WeakMap();
  function gaitCycle(rig, v) {
    const k = Math.round(Math.max(0.05, v) * 50) / 50;
    let m = GCYC.get(rig); if (!m) GCYC.set(rig, m = new Map());
    let c = m.get(k);
    if (!c) { const s = modeSetup(rig, k, false); c = { f: s.fs, Lc: s.L * 100, duty: s.duty, armA: s.armA, armMean: s.armMean, el: s.el, elAmp: s.elAmp }; m.set(k, c); }
    return c;
  }
  // the mix of two setups (numbers and number arrays; others from the nearer one)
  function mixSetup(A, B, k) {
    if (k <= 0) return A; if (k >= 1) return B;
    const o = {};
    for (const key in A) {
      const a = A[key], b = B[key];
      if (typeof a === 'number' && typeof b === 'number') o[key] = a + (b - a) * k;
      else if (Array.isArray(a) && Array.isArray(b) && a.length === b.length && typeof a[0] === 'number') o[key] = a.map((x, i) => x + (b[i] - x) * k);
      else o[key] = k < 0.5 ? a : b;
    }
    return o;
  }

  // gait(rig, st, input) -> pose. Stateful (st): gait phase, the walk / run mix, the feet. input = { x, y (the physics
  // position: feet on the ground), vx (world units/s), dt (s), yaw, cheat, base (upper-body joint parameters) }.
  // ROBUST TO SPEED CHANGES: the phase advances with the distance travelled (phase += |dx| / stride length); each leg has
  // its own state - a stance ends at toe-off (phase >= stance share), a swing ends at contact (the phase wraps) - so a
  // change of speed never turns a planted foot into a swinging one or back; the swing progresses from its own lift-off.
  // Walk and run are two setups mixed by st.runK; the target mode changes only at a foot contact (with hysteresis) and
  // the mix follows within one step. The planted foot stays where it landed; the next footprint is predicted from the
  // current speed every frame (Johansen 2009) until the foot lands.
  function gait(rig, st, inp) {
    const R = RIG(), G = GAIT, S = rig.S, yaw = inp.yaw || 0, dir = Math.cos(yaw * Math.PI / 180) >= 0 ? 1 : -1, d2r = Math.PI / 180;
    const vx = inp.vx || 0, v = Math.abs(vx) * 0.01 / S, dt = inp.dt || 0;   // world units -> m/s: 1 u = 1 / S cm
    if (st.runK == null) { st.runT = v > (G.switchUp + G.switchDown) / 2 ? 1 : 0; st.runK = st.runT; }
    // (each setup within its mode's range: the mix lasts a step, and a game's start reaches a sprint well within it - the
    // walk regressions at 9 m/s put the pelvis near the floor, a squat in every standing start)
    // (crouched - inp.crouch, 0..1, CROUCH -: the walk's setup bent)
    const ck = Math.max(0, Math.min(1, inp.crouch || 0));
    const Pw = modeSetup(rig, Math.min(v, G.switchUp + 0.4), false, ck), Pr = modeSetup(rig, Math.max(v, G.switchDown - 0.4), true);
    const P = mixSetup(Pw, Pr, st.runK), runK = st.runK, run = runK >= 0.5;
    const Lu = P.Lu, duty = P.duty;
    const dx = st.x != null ? inp.x - st.x : 0;
    st.x = inp.x;
    const dPh = Math.abs(dx) / Math.max(1e-6, Lu);
    st.phase = ((st.phase || 0) + dPh) % 1;
    st.runK = st.runT > st.runK ? Math.min(st.runT, st.runK + 2 * dPh) : Math.max(st.runT, st.runK - 2 * dPh);   // one step
    // filtered acceleration -> lean (Kugler & Janshen 2010)
    const ax = dt > 0 && st.vx != null ? (vx - st.vx) / dt : 0;
    st.vx = vx;
    st.acc = (st.acc || 0) + (ax - (st.acc || 0)) * (dt > 0 ? 1 - Math.exp(-dt / G.accTau) : 0);
    const g = 981 * S, fwdMax = G.leanFwd[0] + (G.leanFwd[1] - G.leanFwd[0]) * runK;
    const accLean = Math.max(-G.leanBack, Math.min(Math.max(0, fwdMax - P.lean), G.accTrunk * Math.atan(st.acc * dir / g) / d2r));
    const leanT = P.lean + accLean;
    if (st.lean == null || !(dt > 0)) { st.lean = leanT; st.leanV = 0; }
    else { const w0 = G.leanOmega, y0 = st.lean - leanT, c = st.leanV + w0 * y0, e = Math.exp(-w0 * dt); st.lean = leanT + (y0 + c * dt) * e; st.leanV = (c - w0 * (y0 + c * dt)) * e; }
    const bk = inp.brake, lean = st.lean + (bk ? bk.lean : 0);   // (a stop's absorption: brakeAt)
    // template: standing pose (upper body from base), for the ankle height and the facing frame
    const base = inp.base || R.POSES.stand, fo = { cheat: inp.cheat };
    const tpl = R.ground(rig, { j: base, yaw }, inp.x, inp.y, fo), rt = R.fk(rig, tpl, fo);
    const Rw = rt.Rw, fwd = Q.rotate(Rw, [1, 0, 0]), right = Q.rotate(Rw, [0, 0, 1]), up = Q.rotate(Rw, [0, 1, 0]);
    const ankleH = (inp.y - rt.by.shank_R.e[1]);               // ankle height above the ground when flat (world units)
    const T = V.len(rig.by.shank_R.at), Lsh = V.len(rig.by.shank_R.to);
    // TERRAIN (phase 2c). The gait knows nothing about the level: inp.ground(x, yNear) answers "the top of the ground
    // below world x, near the height yNear (y down)", or null where there is none, from whatever collision the game
    // has (a collider grid, tiles, polygons, platforms); without it the ground is flat at inp.y. Footprints and the
    // reference ground are stored without the air shift: in the air (inp.air) the gait's feet move with the body
    // (the jump is phase 3).
    if (!inp.air || st.gY == null) st.gY = inp.y;
    const yShift = inp.air ? inp.y - st.gY : 0;
    const cache = new Map(), probe = x => { if (inp.air || !inp.ground) return st.gY;
      const key = Math.round(x * 4 / S); if (cache.has(key)) return cache.get(key);   // (one query per 1/4 cm per frame)
      let g = inp.ground(key * S / 4, st.gY); g = g == null || !isFinite(g) ? null : g; cache.set(key, g); return g; };
    // (a footprint past a LEDGE - a drop of more than inp.stepDown between the box and it, walking the ground in 2 u
    // steps: the physics falls there, it does not step down - stays on the level she runs on, instead of the pelvis
    // sinking toward the floor below as she nears the edge (the user, 2026-12-14). A slope down is no ledge.)
    const dropMax = inp.stepDown != null ? inp.stepDown : Infinity, ledgeMemo = new Map();
    const ledgeBefore = hx => { if (!(dropMax < Infinity) || inp.air || !inp.ground) return false;
      const key = Math.round(hx); if (ledgeMemo.has(key)) return ledgeMemo.get(key);
      let yy = st.gY, res = false; const n = Math.ceil(Math.abs(hx - inp.x) / 2);
      for (let k = 1; k <= n && !res; k++) { const g = inp.ground(inp.x + (hx - inp.x) * k / n, yy); if (g == null || g - yy > dropMax) res = true; else yy = g; }
      ledgeMemo.set(key, res); return res; };
    const F = G.foothold, foothold = (hx, prefer) => ledgeBefore(hx + dir * 26 * S) ? { x: hx, y: st.gY, slope: 0 } : footholdAt(S, dir, probe, hx, false, st.gY, prefer);
    const holdFixed = hx => ledgeBefore(hx + dir * 26 * S) ? { x: hx, y: st.gY, slope: 0 } : footholdAt(S, dir, probe, hx, true, st.gY);
    const printOf = (s, fh) => ({ fp: V.add([fh.x, fh.y, 0], V.scale(right, (s === 'R' ? 1 : -1) * P.stepWidth * S)), slope: fh.slope });
    const footprint = (s, hx) => printOf(s, foothold(hx));
    const feet = st.feet || (st.feet = { R: {}, L: {} });
    const j = JSON.parse(JSON.stringify(base)), add = (id, i, a) => { const x = j[id] = (j[id] || [0, 0, 0]).slice(); x[i] += a; };
    const q = {}, targets = {}, pitch = {}, info = {};
    let stanceR = 0, stanceL = 0;
    // the foot in the facing frame (cm, from the ankle): heel contact (-6, -6.7), ball contact (12.4, -6.7), toe tip
    // (20.3, -6.7). Rotating the foot by a pitch a (toes up +) about a contact point P: ankle = P + rot(a) (ankle - P).
    const place = (Pt, rel, a) => { const r2 = rot2(rel[0], rel[1], a); return V.add(Pt, V.add(V.scale(fwd, r2[0] * S), V.scale(up, r2[1] * S))); };
    const SOLE = [[-6, -6.7], [12.4, -6.7], [20.3, -6.7]];
    // the lowest the ankle may be when the foot has pitch a (rad) and the ankle is at world x ax: every sole point on or
    // above the envelope of the ground ahead of it (GAIT.foothold)
    // (toes bent up by toe deg: the ball's pad and the tip turn about the first MTP joint, 2 cm above the sole)
    const toeSole = toe => { const b = rot2(0, -2, toe * d2r), t = rot2(7.9, -2, toe * d2r); return [SOLE[0], [12.4 + b[0], -4.7 + b[1]], [12.4 + t[0], -4.7 + t[1]]]; };
    const floorAt = (ax, a, toe) => { let m = Infinity;
      for (const [x0, y0] of toe ? toeSole(toe) : SOLE) { const r = rot2(x0, y0, a); m = Math.min(m, envelopeAt(S, probe, ax + dir * r[0] * S) + r[1] * S); }
      return m + yShift; };   // (no ground anywhere near: no floor)
    // a swing foot clears that floor by dorsiflexing first (the dorsiflexors lift the toes in the swing), up to the foot
    // dof's limit, and only then by raising the ankle: -> { y: the lowest the ankle may be, rel: the ankle angle used }
    // (shank: the shank's angle, rel0: the planned ankle angle, kb / pk: the blend into the world pitch pk before contact)
    // (fix: that ankle angle, the ankle only raised)
    const clearSwing = (s, ax, ay, shank, rel0, kb, pk, toe, fix) => {
      const lim = rig.by['foot_' + s].dof.a[3] - 2, lowFor = ra => floorAt(ax, ((1 - kb) * (shank + ra) + kb * pk) * d2r, toe);
      if (fix != null) return { y: lowFor(fix), rel: fix };
      const low = lowFor(rel0);
      if (ay <= low + 1e-4 || kb >= 1 || rel0 >= lim) return { y: low, rel: rel0 };
      // (the toes up lower the floor only while a point ahead of the ankle holds it - the heel holding it, they raise it:
      // the floor over the angle is one hump, its top found first (golden section); taken as lim, a foot over level
      // ground ahead of a slope snapped to 28 deg and its ankle up 1.8 cm in a frame as the path dipped 0.1 cm under)
      let a0 = rel0, a1 = lim;
      for (let k = 0; k < 16; k++) { const m0 = a1 - 0.618 * (a1 - a0), m1 = a0 + 0.618 * (a1 - a0); if (lowFor(m0) >= lowFor(m1)) a1 = m1; else a0 = m0; }
      let relP = (a0 + a1) / 2, lowP = lowFor(relP);
      if (low >= lowP) { relP = rel0; lowP = low; }
      if (lowFor(lim) > lowP) { relP = lim; lowP = lowFor(lim); }
      if (lowP < ay) return { y: lowP, rel: relP };
      let lo = rel0, hi = relP;
      for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; if (lowFor(m) >= ay) hi = m; else lo = m; }
      return { y: lowFor(hi), rel: hi };
    };
    const alpha = P.alpha, toeOff = P.toeOff;
    // the heel's flat position for a touchdown whose hip was at hx: the ankle lands at hx + ahead
    const heelFor = hx => alpha >= 0 ? hx + dir * (P.ahead - P.strikeRel[0] * S) : hx + dir * (P.ahead - P.strikeRel[0] * S - 18.4 * S);
    // stance: the contact rolls heel -> flat -> ball (about the first MTP joint) -> toe tip (Perry's rockers); the heel
    // rises by the larger of the scheduled rise and what the ankle's dorsiflexion limit demands
    // (on a slope the whole foot, its pivots and its pitch turn by the footprint's slope about the heel)
    const stanceFoot = (f, u, extra) => {
      const H0 = yShift ? [f.fp[0], f.fp[1] + yShift, f.fp[2]] : f.fp, sl = f.slope || 0, a1 = alpha > 0 && u < P.heelRocker ? alpha * (1 - smooth(u / P.heelRocker)) : 0;
      const sched = u < P.heelOff ? 0 : toeOff * smooth((u - P.heelOff) / (1 - P.heelOff));
      const fore = alpha < 0 ? -alpha * (1 - smooth(u / 0.3)) : 0;   // a forefoot strike lowers the heel over 30 % [D]
      // (the heel rocker's toes-up pitch counts as a negative heel rise: a heel rise the ankle demands - steep uphill -
      // takes it away first, then lifts the heel: the foot lands flat or on the forefoot)
      const th = Math.max(sched, extra || 0, fore) - a1, tm = P.toeMax;
      if (th < 0) return { ankle: place(H0, [6, 6.7], (sl - th) * d2r), pitch: sl - th, pivot: 'heel' };
      if (th > 0 && th <= tm) return { ankle: place(place(H0, [18.4, 2], sl * d2r), [-12.4, 4.7], (sl - th) * d2r), pitch: sl - th, toe: th, pivot: 'ball' };
      if (th > tm) {
        const tip = place(H0, [26.3, 0], sl * d2r), b = rot2(-7.9, 2, -(th - tm) * d2r), a = rot2(-12.4, 4.7, -th * d2r);
        return { ankle: place(tip, [b[0] + a[0], b[1] + a[1]], sl * d2r), pitch: sl - th, toe: tm, pivot: 'tip' };
      }
      return { ankle: place(H0, [6, 6.7], sl * d2r), pitch: sl, pivot: 'ball' };
    };
    // the feet: events per leg
    let touched = false;
    for (const s of ['R', 'L']) {
      const f = feet[s], p = (st.phase + (s === 'R' ? 0 : 0.5)) % 1, side = s === 'R' ? 1 : -1;
      const wrapped = f.p != null && p < f.p - 0.5;
      f.landed = false;
      if (f.stance == null) { f.stance = p < duty; f.pLo = duty; if (f.stance) { Object.assign(f, footprint(s, heelFor(inp.x - dir * p * Lu))); f.extra = 0; } }
      else if (f.stance && p >= duty && !wrapped) { f.stance = false; f.pLo = p; f.u0 = 0; }      // toe-off
      else if (!f.stance && wrapped) {                                                                  // contact
        // (on the place the swing ended on - its last prediction, as far as the swing followed it: searched again now,
        // the foothold could shift by 10 u and the foot jumped back that far at the contact)
        f.stance = true; f.extra = 0; touched = true; f.landed = true; f.loW = f.loOff = null;
        const xc = f.nomL != null && f.dxF != null ? f.nomL + f.dxF : null;
        Object.assign(f, f.pred ? printOf(s, xc == null || Math.abs(xc - f.pred.x) < 0.25 * S ? f.pred : holdFixed(xc)) : footprint(s, heelFor(inp.x - dir * p * Lu)));
        f.nomL = f.dxF = f.pyF = null;
      }
      f.p = p;
      let res;
      if (f.stance) {
        const u = Math.min(1, p / duty);
        res = stanceFoot(f, u, f.extra);
        if (s === 'R') stanceR = Math.sin(Math.PI * u); else stanceL = Math.sin(Math.PI * u);
        info[s] = { u };
      } else {
        // (f.u0: a swing that starts part way through - a leg already forward, out of the front aerial: from its own
        // angles at u0 on through the keys after it)
        const u0 = f.u0 || 0, u = p >= f.pLo ? Math.min(1, u0 + (1 - u0) * (p - f.pLo) / Math.max(1e-6, 1 - f.pLo)) : 1;
        // SWING, driven by the measured angles (thigh and shank from the vertical) through its keys, the walk and run
        // curves mixed: lift-off (the stance leg's last angles), the peak knee flexion, the knee drive, contact
        const a0 = f.loAng || P.ic;
        const curve = M => hermiteKeys([[u0, a0[0], a0[1]]].concat([[M.sp[2], M.sp[0], M.sp[0] - M.sp[1]]].concat(M.keys).filter(k => k[0] > u0 + 0.04), [[1, M.ic[0], M.ic[1]]]), u);
        const aw = curve(Pw), ar = curve(Pr), ang = [aw[0] + (ar[0] - aw[0]) * runK, aw[1] + (ar[1] - aw[1]) * runK];
        const pt = u < 0.5 ? -toeOff * (1 - smooth(u / 0.5)) : alpha * smooth((u - 0.5) / 0.5);
        res = { ankle: null, pitch: pt, ang, zoff: V.scale(right, side * P.stepWidth * S) };
        // the next footprint, predicted from the current speed every frame (Johansen 2009); the swing ends on it: its
        // search shift and its slope (the height: placeSwing)
        const nom = heelFor(inp.x + dir * (1 - p) * Lu), pr = foothold(nom, f.pred ? f.pred.o : null);
        f.pred = pr; res.pitch += pr.slope * smooth((u - 0.5) / 0.5);
        // (the shift followed by a critically damped spring: slowing down, the prediction sweeps back over uneven ground
        // and the place it finds - the shift from it - changes by 4-20 cm frame to frame)
        const dxT = (pr.x - nom) * smooth(u);
        if (f.dxF == null || !(dt > 0)) { f.dxF = dxT; f.dxV = 0; }
        else { const w0 = G.predOmega, y0 = f.dxF - dxT, c = f.dxV + w0 * y0, e = Math.exp(-w0 * dt); f.dxF = dxT + (y0 + c * dt) * e; f.dxV = (c - w0 * (y0 + c * dt)) * e; }
        // (its height too: walking onto a slope the prediction moved 15 u up in a frame, the swing ankle 31 cm)
        if (f.pyF == null || !(dt > 0)) { f.pyF = pr.y; f.pyV = 0; }
        else { const w0 = G.predOmega, y0 = f.pyF - pr.y, c = f.pyV + w0 * y0, e = Math.exp(-w0 * dt); f.pyF = pr.y + (y0 + c * dt) * e; f.pyV = (c - w0 * (y0 + c * dt)) * e; }
        f.nomL = nom; res.off = { dx: f.dxF };
        f.u = u; info[s] = { swing: res };
      }
      f.ankle = res.ankle; f.toe = res.toe || 0; f.pivot = f.stance ? res.pivot : null; targets[s] = res.ankle; pitch[s] = res.pitch;
    }
    // the mode switches only at a contact (hysteresis); the mix follows within one step
    if (touched) st.runT = st.runT ? (v > G.switchDown ? 1 : 0) : (v > G.switchUp ? 1 : 0);
    // (well outside a mode's range the switch does not wait for a contact: walking stops being valid above ~2.5 m/s)
    if (v > G.switchUp + 0.4) st.runT = 1; else if (v < G.switchDown - 0.4) st.runT = 0;
    // pelvis: rotation, obliquity, tilt, lean
    // pelvis rotation (most forward on the leading side just after contact) and obliquity (the trailing side lower in
    // loading response) as waves over the cycle
    const pR = st.phase, pyaw = P.yawA * Math.cos(2 * Math.PI * (pR - P.yawPhase)), obl = -P.obl * Math.cos(2 * Math.PI * (pR - P.oblPhase));
    const tiltWave = P.tiltWave * Math.cos(4 * Math.PI * pR);
    // (running: the trunk pitches twice per stride, most flexed at mid-stance)
    const trunkWave = P.trunkWave * Math.cos(4 * Math.PI * (pR - duty / 2));
    // (the lean: 30 % in the pelvis, 70 % in the spine [D] - a lean of the whole pelvis turns the hip sockets with it, and a
    // braking lean would then ask the hips for more extension than they have)
    add('pelvis', 0, 0.3 * lean + P.tilt + tiltWave); add('pelvis', 1, obl); add('pelvis', 2, pyaw);
    // (a start from a drawn pose - a landing, a start from standing -: the pelvis from the angles it had, into the gait's
    // over G.pelvisIn s - before the legs are solved, so a planted foot stays where it is; the back aerial lands upright
    // and a sprint's pelvis is ~19 deg forward, 7 deg oblique and 12 deg turned: the head moved 30 cm in one frame)
    if (st.pelFrom) {
      st.pelT = (st.pelT || 0) + dt; const u = Math.min(1, st.pelT / G.pelvisIn), w = u * u * (3 - 2 * u), a = st.pelFrom, b = j.pelvis || [0, 0, 0];
      j.pelvis = a.map((v, i) => v + (b[i] - v) * w); if (u >= 1) st.pelFrom = null;
    }
    add('spine1', 0, -(P.tilt + 0.84 * tiltWave) + 0.3 * lean); add('spine2', 0, 0.25 * lean + 0.6 * trunkWave); add('spine3', 0, 0.15 * lean + 0.4 * trunkWave);   // lumbar compensation (Schache 2002 [M]) + the trunk's lean
    add('spine1', 1, -0.5 * obl); add('spine2', 1, -0.3 * obl);
    // the thorax's rotation in space (walking: against the pelvis; running: its own wave behind the pelvis), the twist
    // relative to the pelvis mostly mid-thoracic; the neck takes it back but for the head's share
    const thYaw = P.thA * Math.cos(2 * Math.PI * (pR - P.thPhase)), tw = thYaw - pyaw;
    add('spine1', 2, 0.15 * tw); add('spine2', 2, 0.5 * tw); add('spine3', 2, 0.35 * tw);
    add('neck', 0, -0.6 * lean + G.drive.neck * P.drive); add('neck', 2, -(1 - P.headShare) * thYaw);
    // arms: 1:1 with the stride above 0.8 m/s (Wagenaar & van Emmerik 2000 [M]); the right arm forward with the left leg
    // (the elbow flexes more as the arm swings forward - walking: mean 12, range 28, Kahn 2019 [M]; running: ~92 - GAIT.run)
    // (the bat carried low at speed, GAIT.batLow: k from its speeds, followed in tau s - a start passes them in ~0.05 s)
    const BL = G.batLow, lowT = runK * smooth((v - BL.v[0]) / (BL.v[1] - BL.v[0]));
    st.batLow = st.batLow == null ? lowT : st.batLow + (lowT - st.batLow) * (1 - Math.exp(-dt / BL.tau));
    const lowK = st.batLow, mixL = (a, b) => a + (b - a) * lowK;
    const swingArm = (s, k, mean, el, elK) => { const c = Math.cos(2 * Math.PI * (pR + (s === 'R' ? 0.5 : 0)));
      add('upperarm_' + s, 0, mean + k * P.armA * c); const fa = j['forearm_' + s] || [0, 0, 0]; j['forearm_' + s] = [el + elK * k * P.elAmp * c, fa[1], fa[2]]; };
    const kR = G.batArm * mixL(1, BL.swing);
    swingArm('R', kR, mixL(P.armMean, BL.armMean), mixL(P.el, BL.elbow), mixL(1, BL.elSwing)); swingArm('L', armShare(rig, 'L', P.drive), P.armMean, P.el, 1);
    add('upperarm_R', 1, BL.abd * lowK); add('forearm_R', 2, BL.twist * lowK);
    // carrying the bat while running: the wrist flexes and deviates to the ulnar side so the barrel leans back instead of
    // standing straight up from the bent arm, and takes back most (0.7) of the forearm's swing so the heavy bat keeps
    // its lean instead of swinging over the head (no data; a carry pose [D])
    const cR = Math.cos(2 * Math.PI * (pR + 0.5));
    // (the bat's lean in the side view is the wrist's deviation - neutral grip - whose range is -30 ulnar .. +20 radial)
    add('hand_R', 0, mixL(20, BL.flex) * runK); add('hand_R', 1, Math.max(-30, Math.min(18, -25 + 0.7 * kR * (P.armA + P.elAmp * mixL(1, BL.elSwing)) * cR)) * runK);
    // PELVIS HEIGHT. Walking: from the measured stance-leg angles (contact -> mid-stance -> toe-off) above the rolling
    // foot, the lower of two stance legs. Running: a spring-mass runner - the measured contact pose, a dip to the
    // measured mid-stance pose, a rise to the height the toe-off pose reaches, then a ballistic flight (real g) to the
    // next contact. The two mixed by the walk / run mix [D]
    const legAt = (M, u) => { const m = M.msA[2];
      const A = u < m ? [0, 1].map(k => M.ic[k] + (M.msA[k] - M.ic[k]) * smooth(u / m)) : [0, 1].map(k => M.msA[k] + (M.toA[k] - M.msA[k]) * smooth((u - m) / (1 - m)));
      return (T * Math.cos(A[0] * d2r) + Lsh * Math.cos(A[1] * d2r)) * S; };
    // THE SUPPORT LEVEL the pelvis stands on: the line from the planted foot (the rear one when both are planted, the
    // last one in a flight) to the next footprint, at the body's position - parallel to a slope, a ramp across a step;
    // followed by a critically damped spring that also follows the line's slope (no lag along a slope; a jump of the
    // line - a new footprint - smoothed over ~0.3 s) [D]. Each leg's reach still limits the pelvis (lowerToReach).
    const mid = f => f.fp[0] + dir * 9 * S, stanceF = ['R', 'L'].filter(s => feet[s].stance);
    let A, B = null;
    if (stanceF.length === 2) {
      const [s1, s2] = (mid(feet.R) - mid(feet.L)) * dir < 0 ? ['R', 'L'] : ['L', 'R'];
      A = { x: mid(feet[s1]), y: feet[s1].fp[1] }; B = { x: mid(feet[s2]), y: feet[s2].fp[1] };
    } else {
      A = stanceF.length ? { x: mid(feet[stanceF[0]]), y: feet[stanceF[0]].fp[1] } : st.lastA || { x: inp.x, y: st.gY };
      const nx = ['R', 'L'].filter(s => !feet[s].stance && feet[s].pred).sort((a, b) => (feet[b].u || 0) - (feet[a].u || 0))[0];
      if (nx) B = { x: feet[nx].pred.x + dir * 9 * S, y: feet[nx].pred.y };
    }
    if (stanceF.length) st.lastA = A;
    let gT = A.y, vT = 0;
    if (B && (B.x - A.x) * dir > 1e-6) {
      const t = (inp.x - A.x) / (B.x - A.x);
      if (t >= 1) gT = B.y; else if (t > 0) { gT = A.y + (B.y - A.y) * t; vT = (B.y - A.y) / (B.x - A.x) * vx; }
    }
    if (st.gW == null || !(dt > 0)) { st.gW = gT; st.gWv = vT; }
    else {
      const w0 = G.levelOmega, y0 = st.gW - (gT - vT * dt), c = st.gWv - vT + w0 * y0, e = Math.exp(-w0 * dt);
      st.gW = gT + (y0 + c * dt) * e; st.gWv = vT + (c - w0 * (y0 + c * dt)) * e;
    }
    const gMix = st.gW, gR = gMix + yShift;
    let hipW = Infinity;
    // (each leg's height above its own ground; the ankle height of the scheduled foot roll, without the extra heel rise
    // of the dorsiflexion limit or the push-off: those follow the pelvis, they must not lift it - a feedback loop)
    // (on uneven ground - a footprint on a slope rolls its foot lower or higher - the difference to the same feet on
    // level ground is followed by the spring too: when the leg that set it lifts off, the pelvis moves over ~0.3 s
    // instead of jumping) [D]
    let hipLevel = Infinity;
    for (const s of ['R', 'L']) if (feet[s].stance) {
      const f = feet[s], fl = { fp: f.fp, slope: 0, extra: 0 };
      hipW = Math.min(hipW, legAt(P, info[s].u) + (f.fp[1] + yShift - stanceFoot(f, info[s].u, 0).ankle[1]));
      hipLevel = Math.min(hipLevel, legAt(P, info[s].u) + (f.fp[1] + yShift - stanceFoot(fl, info[s].u, 0).ankle[1]));
    }
    if (hipW === Infinity) hipW = hipLevel = st.lastHip != null ? st.lastHip : legAt(P, 0) + P.strikeRel[1] * S;
    else {
      const dH = hipW - hipLevel;
      if (st.dH == null || !(dt > 0)) { st.dH = dH; st.dHv = 0; }
      else { const w0 = G.levelOmega, y0 = st.dH - dH, c = st.dHv + w0 * y0, e = Math.exp(-w0 * dt); st.dH = dH + (y0 + c * dt) * e; st.dHv = (c - w0 * (y0 + c * dt)) * e; }
      hipW = hipLevel + st.dH;
    }
    // (a stance leg lifting off leaves the pelvis to the other leg's height: a trailing leg at its toe-off had held it
    // 6.4 cm lower, let go in one frame - seen slowed down, every step of a walk. The difference is let go by a
    // spring; a landing foot lowers it at once - its reach, lowerToReach) [D]
    { const key = stanceF.join('');
      if (key && st.hwKey && st.hwKey.length > key.length && st.hwRaw != null && dt > 0) st.hwOff = (st.hwOff || 0) + Math.min(0, st.hwRaw + (st.hwRawV || 0) * dt - hipW);
      if (key && key === st.hwKey && st.hwRaw != null && dt > 0) st.hwRawV = (hipW - st.hwRaw) / dt;
      st.hwRaw = key ? hipW : null; st.hwKey = key;
      if (st.hwOff && dt > 0) { const w0 = G.lowerOmega, y0 = st.hwOff, c = (st.hwOffV || 0) + w0 * y0, e = Math.exp(-w0 * dt); st.hwOff = (y0 + c * dt) * e; st.hwOffV = (c - w0 * (y0 + c * dt)) * e; }
      if (Math.abs(st.hwOff || 0) < 1e-5) st.hwOff = st.hwOffV = 0;
      hipW += st.hwOff || 0; }
    let hipH = hipW;
    if (runK > 0) {
      const tf = Math.max(1e-3, (0.5 - duty) / P.fs), qs = (2 * pR) % 1, tm = P.toeMax;
      const bT = rot2(-7.9, 2, -Math.max(0, toeOff - tm) * d2r), aT = rot2(-12.4, 4.7, -toeOff * d2r);
      const hIC = legAt(P, 0) + P.strikeRel[1] * S, hMS = Math.min(hIC, legAt(P, P.msA[2]) + ankleH);
      const hTO = Math.min(hIC, legAt(P, 1) + (toeOff > tm ? bT[1] + aT[1] : 2 + aT[1]) * S);
      let hR;
      if (qs < 2 * duty) { const u = qs / (2 * duty), m = P.msA[2]; hR = u < m ? hIC + (hMS - hIC) * smooth(u / m) : hMS + (hTO - hMS) * smooth((u - m) / (1 - m)); }
      else { const tau = (qs - 2 * duty) / (1 - 2 * duty) * tf, v0 = (hIC - hTO) / tf + g * tf / 2; hR = hTO + v0 * tau - g * tau * tau / 2; }
      hipH = hipW + (hR - hipW) * runK;
    }
    st.lastHip = hipH;
    const lat = (1.5 - runK) * S * (stanceR - stanceL);
    let root = V.add([tpl.root[0], gR - hipH + (bk ? bk.drop * S : 0), tpl.root[2]], V.madd(V.scale(right, lat), fwd, bk ? -bk.back * S : 0));
    const rootY0 = root[1], pose = { j, q, root, yaw };
    let r1 = R.fk(rig, pose, fo);
    const reachGap = s => { const sh = rig.by['shank_' + s], reach = (V.len(sh.at) + V.len(sh.to)) * S * 0.9985; return V.len(V.sub(targets[s], r1.by['thigh_' + s].p)) - reach; };
    // (also a swing foot heading down to a lower footprint in the second half of its swing: its target is held in the
    // world, below)
    const downW = s => { const f = feet[s]; return !f.stance && f.pred && f.pyF > gMix ? smooth(((f.u || 0) - 0.5) / 0.5) : 0; };
    const lowerToReach = () => { for (let it = 0; it < 6; it++) {
      let ex = 0;
      for (const s of ['R', 'L']) if (feet[s].stance) ex = Math.max(ex, reachGap(s)); else if (downW(s) > 0) ex = Math.max(ex, reachGap(s) * downW(s));
      if (ex <= 0) break;
      pose.root = root = [root[0], root[1] + ex * 1.05, root[2]]; r1 = R.fk(rig, pose, fo);
      placeSwing();
    } };
    // the swing ankles from their angles, relative to the hip; never below the ground (the lowest point of the foot at
    // its real pitch: the shank's angle plus the ankle angle, blending into the strike pitch before contact)
    const placeSwing = () => { for (const s of ['R', 'L']) {
      if (feet[s].stance) continue;
      const sw = info[s].swing, H = r1.by['thigh_' + s].p, [t1, t2] = sw.ang;
      let ank = V.add(H, V.add(V.scale(fwd, (T * Math.sin(t1 * d2r) + Lsh * Math.sin(t2 * d2r)) * S), V.scale(up, -(T * Math.cos(t1 * d2r) + Lsh * Math.cos(t2 * d2r)) * S)));
      // (running: a clearance of G.run.clear cm over the swing, gone at the contact - the foot comes down onto the
      // ground instead of skimming it at the body's speed in the flight's last frames [D])
      // (in the second half only: at the peak knee flexion the leg is folded to its limit already)
      { const uu = feet[s].u || 0, c = uu < 0.5 ? 0 : Math.sin(Math.PI * (uu - 0.5) / 0.5); ank = V.madd(ank, up, G.run.clear * c * runK * S); }
      // (uneven ground: the swing starts where the foot left - the angles start at the lift-off angles - and ends on the
      // predicted footprint: moved by its search shift and by its height against the support level the pelvis stands
      // on, from 30 % of the swing [D] (before that the foot is high anyway; edges and risers on the way: the floor's
      // envelope))
      const f = feet[s], u = f.u || 0;
      // (heading down, the target does not follow a pelvis lowered to reach it)
      if (sw.off && f.pred) { const d = f.pyF - gMix, w = smooth((u - 0.3) / 0.7);
        ank = [ank[0] + sw.off.dx, ank[1] + d * w - (d > 0 ? (root[1] - rootY0) * w : 0), ank[2]]; }
      // (f.loW: a start from standing - the swing starts where the foot is drawn, the difference from the angles' path
      // gone by half the swing: started in the middle of a turn, the angles in a frame turned 90 deg lost the foot's
      // place - 37 cm in a frame, a foot still stepping down off an aerial's landing)
      if (f.loW) { const u0 = f.u0 || 0, lw = 1 - smooth((u - u0) / Math.max(0.05, 0.5 * (1 - u0)));
        if (!f.loOff) f.loOff = [f.loW[0] - ank[0], f.loW[1] - ank[1]];
        ank = [ank[0] + f.loOff[0] * lw, ank[1] + f.loOff[1] * lw, ank[2]]; }
      const rel = u < 0.5 ? -P.swingPlantar * (1 - smooth(u / 0.5)) : 0, kb = smooth((u - 0.75) / 0.25);
      const cl = clearSwing(s, ank[0], ank[1], t2, rel, kb, sw.pitch); f.rel = cl.rel;
      ank = [ank[0], Math.min(ank[1], cl.y), ank[2] + (V.dot(sw.zoff, right) - V.dot(V.sub(H, root), right)) * right[2]];
      targets[s] = ank; feet[s].ankle = ank;
    } };
    placeSwing();
    // heel rise demanded by the ankle's dorsiflexion limit (the shank's forward inclination over a flat foot; again
    // after the pelvis lowered)
    const heelRise = () => { for (const s of ['R', 'L']) {
      const f = feet[s];
      if (!f.stance) continue;
      const ik = IK().twoBone(rig, r1, 'thigh_' + s, 'shank_' + s, targets[s], fwd, 1), kv = V.sub(ik.knee, ik.end);
      const need = Math.atan2(V.dot(kv, fwd), V.dot(kv, up)) / d2r - Math.min(P.dfMax, rig.by['foot_' + s].dof.a[3] - 1) + (f.slope || 0);   // (dorsiflexion = shank + foot slope)
      if (need > (f.extra || 0)) { f.extra = Math.min(need, 70); const res = stanceFoot(f, info[s].u, f.extra); targets[s] = res.ankle; pitch[s] = res.pitch; f.ankle = res.ankle; f.toe = res.toe || 0; f.pivot = res.pivot; }
    } };
    heelRise();
    // push-off: a stance foot that cannot be reached late in the stance turns further about its toe tip (up to 70 deg);
    // if even that does not reach, the foot leaves the ground now (toe-off comes when the leg is at its end - e.g. when
    // the body accelerated during this stance and travelled further than planned) and its swing starts
    for (const s of ['R', 'L']) {
      const f = feet[s];
      // (from half the stance - coming in over the tenth before it: a foot left far behind - the stance after a climb's
      // top, walking on - turned up 16 -> 37 deg in one frame as the stance passed its half, the knee 12 cm, seen slowed
      // down) [D]
      if (!f.stance || info[s].u < 0.4) continue;
      const wP = smooth((info[s].u - 0.4) / 0.1);
      const sh = rig.by['shank_' + s], reach = (V.len(sh.at) + V.len(sh.to)) * S * 0.9985, H = r1.by['thigh_' + s].p;
      // (out of reach also when the hip would have to extend past its limit to get there, or the ankle dorsiflex past
      // its limit - a shank tipped far forward over the foot, as running up a steep slope)
      const thigh = rig.by['thigh_' + s], extMax = -thigh.dof.a[2], dfLim = rig.by['foot_' + s].dof.a[3];
      const evalTh = th => { const res = stanceFoot(f, info[s].u, th), ik = IK().twoBone(rig, r1, 'thigh_' + s, 'shank_' + s, res.ankle, fwd, 1), kv = V.sub(ik.knee, ik.end);
        return { res, ext: -R.quatToParams(thigh, ik.qUpper)[0], dorsi: Math.atan2(V.dot(kv, fwd), V.dot(kv, up)) / d2r + res.pitch }; };
      const gap = th => { const e = evalTh(th); return Math.max(V.len(V.sub(e.res.ankle, H)) - reach, (e.ext - extMax) * S, (e.dorsi - dfLim) * S); };
      if (gap(f.extra || 0) <= 0) continue;
      const e0 = f.extra || 0;
      let lo = e0, hi = 70;
      if (gap(hi) > 0 && wP < 1) {   // (coming in: up toward the most it can turn)
        f.extra = e0 + (hi - e0) * wP;
        const res = stanceFoot(f, info[s].u, f.extra); targets[s] = res.ankle; pitch[s] = res.pitch; f.ankle = res.ankle; f.toe = res.toe || 0; f.pivot = res.pivot;
        continue;
      }
      if (gap(hi) > 0) {   // out of reach: early toe-off
        f.stance = false; f.pLo = f.p; f.u = 0; f.u0 = 0;
        info[s] = { swing: { ankle: null, pitch: -toeOff, ang: f.loAng || P.toA, zoff: V.scale(right, (s === 'R' ? 1 : -1) * P.stepWidth * S) } };
        pitch[s] = -toeOff; f.pivot = null; f.toe = 0;
        continue;
      }
      for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2; if (gap(m) > 0) lo = m; else hi = m; }
      f.extra = e0 + (hi - e0) * wP;
      const res = stanceFoot(f, info[s].u, f.extra); targets[s] = res.ankle; pitch[s] = res.pitch; f.ankle = res.ankle; f.toe = res.toe || 0; f.pivot = res.pivot;
    }
    // a foot that lands out of the leg's reach lands where the leg reached instead: its footprint moves back toward the
    // hip (a swing whose target was out of reach ended short of it; lowering the pelvis to the planned footprint dropped
    // it for a frame - 7.5 cm in a standing start, where the walk / run mix leaves the contact pose and the pelvis height
    // out of step) [D]
    // (a swing reaching down to a lower footprint had lowered the pelvis already - lowerToReach, downW: that much it
    // stays lowered at the contact, before the footprint moves back; else it rose again by as much in one frame -
    // 7 cm at the foot of a ramp, run down)
    const landedS = ['R', 'L'].filter(s => feet[s].landed);
    if (landedS.length && st.lowered > 0) {
      const need = Math.max(0, ...landedS.map(reachGap)), pre = Math.min(need * 1.05, st.lowered + 0.1 * S);
      if (pre > 0) { pose.root = root = [root[0], root[1] + pre, root[2]]; r1 = R.fk(rig, pose, fo); placeSwing(); }
    }
    for (const s of ['R', 'L']) {
      const f = feet[s];
      if (!f.landed) continue;
      for (let it = 0; it < 8; it++) {
        const gp = reachGap(s);
        if (gp <= 0) break;
        // (at most 12 cm a step: over a crest - running down the far side of a hill - a long step back would land on
        // the lower ground beyond it, and the next longer still)
        // (and no search for a better place around it: that could move it back 10 u more - the foot jumped back at the
        // contact, seen slowed down: it lands on the frame the swing ends, the hip a few cm further back)
        const hx = f.fp[0] - dir * Math.min(gp * 1.15 + 0.02 * S, 12 * S);
        Object.assign(f, printOf(s, holdFixed(hx)));
        const res = stanceFoot(f, info[s].u, f.extra); targets[s] = res.ankle; pitch[s] = res.pitch; f.ankle = res.ankle; f.toe = res.toe || 0; f.pivot = res.pivot;
      }
    }
    // early in a stance the pelvis lowers until the leg reaches its foot
    lowerToReach();
    // (lowered to reach a foot, the pelvis follows the reach at once; when it is let go - a trailing leg at its end
    // leaves early, its toe-off - it rises with a spring instead of jumping back: 6.5 cm in one frame in a walk start,
    // seen slowed down) [D]
    { const low = root[1] - rootY0;
      if (st.lowF == null || !(dt > 0)) { st.lowF = low; st.lowV = 0; }
      else {
        const w0 = G.lowerOmega, y0 = st.lowF - low, c = st.lowV + w0 * y0, e = Math.exp(-w0 * dt);
        let x = low + (y0 + c * dt) * e, v = (c - w0 * (y0 + c * dt)) * e;
        if (x <= low) { v = (low - st.lowF) / dt; x = low; }
        st.lowF = x; st.lowV = v;
      }
      if (st.lowF > low + 1e-6) { pose.root = root = [root[0], rootY0 + st.lowF, root[2]]; r1 = R.fk(rig, pose, fo); placeSwing(); } }
    st.lowered = root[1] - rootY0;
    if (V.len(V.sub(root, [root[0], rootY0, root[2]])) > 1e-6) heelRise();
    placeSwing();
    // swing feet: after the IK the real foot pitch is known; raise the ankle while a sole point would be below the ground
    // (raised, the foot keeps the pitch it had at the swing's own place - the ankle takes the shank's turn, within its
    // range: the leg nearly straight behind, 0.8 cm up turned the shank 5 deg, the toes held to it by the ankle's rate
    // went down 5 deg and the ground pushed the ankle up again - 0.8 cm became 8 in a frame, seen at 1/10, the knee 4 cm)
    for (const s of ['R', 'L']) {
      if (feet[s].stance) continue;
      let sh0 = null, shEnd = null;
      for (let it = 0; it < 10; it++) {
        const ik = IK().twoBone(rig, r1, 'thigh_' + s, 'shank_' + s, targets[s], fwd, 1), sv = V.sub(ik.end, ik.knee);
        const shankA = Math.atan2(V.dot(sv, fwd), -V.dot(sv, up)) / d2r, u = feet[s].u || 0;
        if (sh0 == null) sh0 = shankA;
        // (toes up for an uphill landing only as far as the ankle dorsiflexes from this shank: the foot dof's limit)
        pitch[s] = Math.min(pitch[s], rig.by['foot_' + s].dof.a[3] - 2 + shankA);
        // (from the ankle angle the stance ended with - on the toe tip, steeply plantarflexed - over the swing's first
        // G.liftBlend: it jumped to the swing's angle in the frame after the toe-off, the ball 11 cm)
        const rel0 = u < 0.5 ? -P.swingPlantar * (1 - smooth(u / 0.5)) : 0, kb = smooth((u - 0.75) / 0.25);
        const rel = feet[s].relLo != null ? feet[s].relLo + (rel0 - feet[s].relLo) * smooth(u / G.liftBlend) : rel0;
        // (where the leg really puts the ankle: a target out of reach ends short of it)
        const toeA = (feet[s].toeLo || 0) * (1 - smooth(u / G.liftBlend));
        let cl = clearSwing(s, ik.end[0], ik.end[1], sh0, rel, kb, pitch[s], toeA);
        // (the ankle turns at most G.swingRelRate deg/s - the pelvis dropping in a stop pressed the foot to the ground
        // and the angle it took swapped between 0 and 28 deg frame to frame; held back, the ankle rises instead)
        const rW = feet[s].relW;
        if (rW != null && dt > 0 && Math.abs(cl.rel - rW) > G.swingRelRate * dt) cl = clearSwing(s, ik.end[0], ik.end[1], sh0, rel, kb, pitch[s], toeA, rW + Math.sign(cl.rel - rW) * G.swingRelRate * dt);
        feet[s].rel = cl.rel;
        if (ik.end[1] <= cl.y + 1e-4) { shEnd = shankA; break; }
        targets[s] = [ik.end[0], cl.y, targets[s][2]]; feet[s].ankle = targets[s];
      }
      if (shEnd != null && Math.abs(shEnd - sh0) > 1e-6) feet[s].rel = Math.max(rig.by['foot_' + s].dof.a[2] + 2, Math.min(rig.by['foot_' + s].dof.a[3] - 2, feet[s].rel + sh0 - shEnd));
      feet[s].relW = feet[s].rel;
    }
    for (const s of ['R', 'L']) {
      const ik = IK().twoBone(rig, r1, 'thigh_' + s, 'shank_' + s, targets[s], fwd, 1);
      q['thigh_' + s] = ik.qUpper; q['shank_' + s] = ik.qLower;
      if (feet[s].stance) { const H = r1.by['thigh_' + s].p, kv = V.sub(ik.knee, H), sv = V.sub(ik.end, ik.knee);
        feet[s].loAng = [Math.atan2(V.dot(kv, fwd), -V.dot(kv, up)) / d2r, Math.atan2(V.dot(sv, fwd), -V.dot(sv, up)) / d2r]; }
      const Rsh = Q.mul(Q.mul(r1.by.pelvis.R, ik.qUpper), ik.qLower);
      const side = s === 'R' ? 1 : -1, Rf = Q.mul(Rw, Q.mul(Q.rotY(-side * P.toeOut * d2r), Q.rotZ(pitch[s] * d2r)));
      if (feet[s].stance) q['foot_' + s] = Q.mul(Q.conj(Rsh), Rf);
      else {
        // swing: the ankle follows the shank (plantarflexed after toe-off, neutral by mid-swing), turning to the strike
        // pitch before contact (plantarflexion at toe-off: Novacheck 1998 [M])
        const u = feet[s].u || 0, rel = u < 0.5 ? -P.swingPlantar * (1 - smooth(u / 0.5)) : 0;
        q['foot_' + s] = Q.slerp(Q.rotZ((feet[s].rel != null ? feet[s].rel : rel) * d2r), Q.mul(Q.conj(Rsh), Rf), smooth((u - 0.75) / 0.25));
      }
      // (the toes bent at the toe-off straighten over the same blend)
      if (feet[s].stance) { feet[s].relLo = feet[s].relW = R.quatToParams(rig.by['foot_' + s], q['foot_' + s])[0]; feet[s].toeLo = feet[s].toe || 0; }
      const toeA = feet[s].stance ? feet[s].toe : (feet[s].toeLo || 0) * (1 - smooth((feet[s].u || 0) / G.liftBlend));
      q['toes_' + s] = toeA > 0 ? Q.rotZ(toeA * d2r) : Q.id();
    }
    st.params = { v, run, runK, fs: P.fs, L: P.L, duty, sf: P.sf, lean, kAng: P.kAng, ahead: P.ahead, Lu: P.Lu };
    // (the grip: from where it is - inp.gripK, kept by the caller across generators - toward lowK, gripStep's rate)
    // (aim off: back toward none, the hand as it is)
    const gTo = G.batLow.aim ? lowK : 0;
    let gk = gTo;
    if (inp.gripK != null) gk = gripStep(inp.gripK, gTo, dt);
    if (gk > 0.001 && G.batLow.aim) batAim(rig, pose, fo, st, dt, gk, dir, inp.proj, xx => { const g = inp.ground ? inp.ground(xx, inp.y) : inp.y; return g == null || !isFinite(g) ? inp.y : g; });
    else { st.batAim = st.batAimS = null; pose.gripK = gk > 0.001 ? gk : 0; if (gk > 0.001) pose.grip = batGrip(rig, gk); }
    batClear(rig, pose, fo);
    return pose;
  }

  // ---------------------------------------------------------------- phase 3: AIR (take-off, flight, landing)
  // Numbers: notes/jumps_acrobatics_kinematics.md (JAK) and notes/aerial_landing.md (AL).
  // RESPONSIVE: the physics jumps on the press frame, and its height follows how long the key is held. No
  // counter-movement (a real one takes 0.75-0.9 s, JAK 1a): the take-off extension is shown in the first ~0.1 s of the
  // ascent instead (AL 6). The game jump is ~9x a real one in space but timed like one (AL 2), so every duration here is
  // real time and every pose a joint angle. THE CENTRE OF MASS STAYS ON THE PHYSICS PATH: the body is posed, then placed
  // so that its centre of mass is where the standing body's would be over the collision box.
  // airStart(rig, st, { kind: 'jump' | 'fall', prevPose, prevY (its box bottom), lead: 'R' | 'L' | null, run: 0..1 }) once on
  // leaving the ground;
  // air(rig, st, { x, y (the box bottom), vx, vy (units/s, y down), g, maxFall, vyPath (predictLanding), dt, yaw, cheat, base, ground }) -> pose
  // every frame; airDouble(st, flip) on a second take-off in the air (flip: a front salto when there is time for one).
  const AIR = {
    // legs [hip flexion, knee flexion, ankle (+ dorsiflexion)], degrees
    legs: {
      ext: [-8, 4, -35],          // take-off: hip and knee extended, ankle plantarflexed (back tuck at TO: hip 179-186 incl, JAK 4a) [D]
      extLead: [70, 100, -10],    // running take-off, the swing leg: knee 77 incl = 103 flexion at TO (high jump, women, JAK 1b)
      extTrail: [-15, 10, -35],   // running take-off, the push-off leg extended behind [D]
      extWall: [-22, 12, -35],    // a wall jump: both legs extended back to the wall they pushed off (a take-off rotated so
                                  // the wall normal is "up", aerial_landing.md 5 [D])
      tuck: [62, 100, -20],       // flight: the knees drawn up (no data on the apex pose, JAK gaps) [D]
      tuckLead: [70, 85, -15], tuckTrail: [30, 100, -25],
      land: [18, 22, -14],        // initial contact: hip 26-52 (less here: the trunk leans), knee 22-28, ankle PF 16-19 (MAN22, JAK 3a)
      landLead: [30, 25, -12], landTrail: [12, 25, -14],
      fall: [22, 40, -20],        // walked off a ledge: legs loosely bent [D]
      flip: [120, 130, -20]       // the salto's tuck (POSES.tuck)
    },
    // arms [shoulder flexion, abduction, twist, elbow flexion]; R carries the bat: the loaded arm swings less (JAK 8: 60-75 %
    // of a gymnast's) [D]; L empty (the user, 2026-12-16) - its take-off swing the free arm's: the bottle arm's 80 / its
    // share 0.75 (GAIT.load) = 107 -> 105 [D]
    arms: {
      ext: { R: [55, 15, 0, 35], L: [105, 15, 0, 30] },    // the swing ends high at TO (shoulder 115-162 incl in back tucks, JAK 4a)
      tuck: { R: [30, 18, 0, 60], L: [35, 18, 0, 50] },
      land: { R: [30, 22, 0, 45], L: [40, 22, 0, 40] },     // forward against the forward trunk (no source has landing arms, JAK 3) [D]
      fall: { R: [25, 50, 0, 30], L: [25, 50, 0, 30] },     // out for balance [D]
      flip: { R: [65, 20, 0, 100], L: [65, 20, 0, 100] },   // hugging the knees [D]
      // FALLING (the user, 2026-12-14: falling she holds the arms up in the air to steady herself): raised out to the
      // sides and up, the elbows a little bent - the bat arm forward and out, the bat standing up in front of her clear
      // of the face (out to the side it pointed at the viewer or crossed the head in the picture) [D]; going down below where she left the
      // ground (fallArms: m, from - full) - a jump on the flat is not a fall -, until fallArmsLand s before the contact,
      // when they come forward for the landing [D]
      up: { R: [85, 45, -15, 20], L: [40, 115, 0, 30] }
    },
    fallArms: [0.3, 1.2], fallArmsLand: 0.14,
    lean: { ext: -5, tuck: 10, land: 15, fall: 5, wall: 12 }, // trunk (+ forward); at contact 6-22 deg (MAN22); off a wall: away from it
    curl: { spine1: 40, spine2: 18, spine3: 6, neck: 20 },  // the salto's round back (POSES.tuck)
    tEnter: 0.1,              // s: from the pose on the ground into the air schedule (shows the take-off extension) [D]
    tEnterRun: 0.22,          // s: the same off a ledge at a run - the stride goes on into the air instead of snapping to
                              // the fall's legs (the user, 2026-12-14) [D]
    tExt: [0.06, 0.24],       // s after take-off: the extension held until, drawn into the tuck by [D]
    tLand: [0.24, 0.06],      // s before the predicted contact: the legs reach for the ground from, complete at (AL 6: 100-200 ms) [D]
    flip: { min: 0.38, max: 0.55, margin: 0.1, end: 0.04, fast: 0.22 }   // s: a salto's duration (back tuck flight 0.49-0.63 s,
                              // ~2 rev/s; JAK 4a, 8); hurried: round end s before the contact, a turn in no less than fast s [D]
  };
  const LIMB = ['thigh_R', 'thigh_L', 'shank_R', 'shank_L', 'foot_R', 'foot_L', 'upperarm_R', 'upperarm_L', 'forearm_R', 'forearm_L'];
  const TRUNK = ['spine1', 'spine2', 'spine3', 'neck', 'head'];   // (blended in with the limbs on entering the air: out of a roll's curl)
  // when and where the collision box lands: its bottom (x, y) moving with (vx, vy) under g (units, y down) until the ground
  // (ground(x, yNear)) is reached under one of three points across the box (half width hw) -> { t, x, y } or null.
  // vyPath() -> (dt) -> vy | null: a vertical speed the physics sets itself (a jump's curve), gravity once it gives null
  function predictLanding(inp) {
    const g = inp.g, gr = inp.ground, hw = inp.hw != null ? inp.hw : 8, maxFall = inp.maxFall || Infinity, dt = 1 / 120;
    if (!gr || !(g > 0)) return null;
    let x = inp.x, y = inp.y, vy = inp.vy, path = inp.vyPath ? inp.vyPath() : null;
    for (let t = 0; t < 3; t += dt) {
      const pv = path ? path(dt) : null; if (pv == null) path = null;
      const vy1 = pv != null ? pv : Math.min(maxFall, vy + g * dt), y1 = y + vy1 * dt, x1 = x + (inp.vx || 0) * dt;
      if (vy1 > 0) {
        let top = Infinity;
        for (const o of [-hw, 0, hw]) { const gy = gr(x1 + o, y); if (gy != null && gy >= y - 1e-6 && gy <= y1) top = Math.min(top, gy); }
        if (top < Infinity) return { t: t + dt * Math.max(0, Math.min(1, (top - y) / Math.max(1e-9, y1 - y))), x: x1, y: top };
      }
      x = x1; y = y1; vy = vy1;
    }
    return null;
  }
  function airStart(rig, st, inp) {
    const R = RIG(), pp = inp.prevPose;
    for (const k in st) delete st[k];
    st.t = 0; st.kind = inp.kind || 'jump'; st.lead = inp.lead || null; st.run = Math.max(0, Math.min(1, inp.run || 0));
    // the limbs of the pose on the ground (joint parameters), blended into the air schedule
    st.from = {};
    // (the pelvis too: off a wall it turned 6 deg in a frame, the hands 9 cm)
    if (pp) for (const id of LIMB.concat(TRUNK, ['pelvis'])) st.from[id] = pp.q && pp.q[id] ? R.quatToParams(rig.by[id], pp.q[id]) : pp.j && pp.j[id] ? pp.j[id].slice() : null;
    st.prevRootRel = pp && pp.root && inp.prevY != null ? pp.root[1] - inp.prevY : null;   // (the pelvis over the box)
    st.prevRootRelX = pp && pp.root && inp.prevX != null ? pp.root[0] - inp.prevX : null;  // (and along it)
    // (a jump out of a roll: the turn it had goes on to the nearer upright, 0 or a full turn, and its tilt back to 0, in
    // 0.18 s)
    const sp = pp ? spinOf(pp) % (2 * Math.PI) : 0;
    st.spinC = Math.abs(sp) > 1e-3 || (pp && pp.tilt) ? { d: sp - (Math.abs(sp) > Math.PI ? Math.sign(sp) * 2 * Math.PI : 0), tilt: pp.tilt || 0, t: 0 } : null;
  }
  function spinOf(pp) { return (pp.spin || 0) + (pp.wspin || 0) * (Math.cos((pp.yaw || 0) * Math.PI / 180) >= 0 ? 1 : -1); }
  function airDouble(st, flip) {
    st.wantFlip = flip !== false; st.flip = null;   // (planned in the next air() call, on the new trajectory)
    // a second take-off: a fresh extension and tuck from the pose it has now
    st.kind = 'jump'; st.t = 0; st.from = st.cur || {}; st.lead = null;
  }
  function air(rig, st, inp) {
    const R = RIG(), A = AIR, L = A.legs, yaw = inp.yaw || 0, fo = { cheat: inp.cheat }, base = inp.base || R.POSES.stand, dt = inp.dt || 0;
    st.t = (st.t || 0) + dt;
    const t = st.t, land = predictLanding(inp), tl = land ? land.t : Infinity;
    st.landing = land;
    // a salto needs the time to finish before the contact (else only the tuck)
    if (st.wantFlip) { const F = A.flip, T = land ? land.t - F.margin : F.max; st.flip = T >= F.min ? { t: 0, u: 0, T: Math.min(F.max, T) } : null; st.wantFlip = false; }
    const mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
    const wTuck = smooth((t - A.tExt[0]) / (A.tExt[1] - A.tExt[0])), wLand = smooth((A.tLand[0] - tl) / (A.tLand[0] - A.tLand[1])), wIn = smooth(t / (st.kind === 'fall' && st.lead ? A.tEnter + (A.tEnterRun - A.tEnter) * st.run : A.tEnter));
    // the salto: the tuck closes in its first quarter and opens in its last third (rotation slows: the kick-out, AL 2)
    // (its progress u: at its planned rate, faster when the contact comes sooner than planned - a low double jump, ground
    // higher than foreseen: it hurries to be round by flip.end s before the contact (the user, 2026-12-14: a salto cut by
    // the landing snapped into the stand) - at most a full turn in flip.fast s; what is left at the contact the caller
    // turns out over the next generator's first frames)
    let sF = 0;
    if (st.flip) { const F = A.flip, rem = land ? land.t - F.end : Infinity;
      const du = Math.max(dt / st.flip.T, rem > dt ? (1 - st.flip.u) * dt / rem : 1 - st.flip.u);
      st.flip.t += dt; st.flip.u = Math.min(1, st.flip.u + Math.min(du, dt / F.fast)); sF = st.flip.u; }
    const tuckF = st.flip ? smooth(sF / 0.25) * (1 - smooth((sF - 0.67) / 0.33)) : 0;
    const legFor = s => {
      const role = st.lead ? (s === st.lead ? 'Lead' : 'Trail') : null, k = role ? st.run : 0;
      const pick = n => role && L[n + role] ? mix(L[n], L[n + role], k) : L[n];
      // (off a ledge at a run: the stride's legs - the swing leg leading, the push-off leg behind - drawn up as in a
      // running jump, by the run's share)
      const jumpL = mix(st.kind === 'wall' ? L.extWall : pick('ext'), pick('tuck'), wTuck);
      const p = st.kind === 'fall' ? (role ? mix(L.fall, jumpL, st.run) : L.fall) : jumpL;
      return mix(mix(p, L.flip, tuckF), pick('land'), wLand);
    };
    // (falling - below where she left the ground - the arms go up: before the salto's hug; the landing's reach takes
    // them later than the legs, for a fall)
    if (st.y0 == null) st.y0 = inp.y;
    const wUp = (inp.vy || 0) > 0 ? smooth(((inp.y - st.y0) / (100 * rig.S) - A.fallArms[0]) / (A.fallArms[1] - A.fallArms[0])) : 0;
    st.wUp = Math.max(wUp, Math.min(st.wUp || 0, wUp + dt / 0.15));
    const wLandA = wLand + (smooth((A.fallArmsLand - tl) / A.fallArmsLand) - wLand) * st.wUp;
    const armFor = s => { const M = A.arms, p = st.kind === 'fall' ? mix(M.fall[s], M.tuck[s], 0.5 * (st.lead ? st.run : 0)) : mix(M.ext[s], M.tuck[s], wTuck); return mix(mix(mix(p, M.up[s], st.wUp), M.flip[s], tuckF), M.land[s], wLandA); };
    const lean0 = st.kind === 'fall' ? A.lean.fall : (st.kind === 'wall' ? A.lean.wall : A.lean.ext) * (1 - wTuck) + A.lean.tuck * wTuck;
    const j = JSON.parse(JSON.stringify(base)), add = (id, i, v) => { const a = j[id] = (j[id] || [0, 0, 0]).slice(); a[i] += v; };
    leanTrunk(add, lean0 + (A.lean.land - lean0) * wLand);
    for (const id in A.curl) add(id, 0, A.curl[id] * tuckF);
    const cur = {};
    for (const s of ['R', 'L']) {
      const lg = legFor(s), am = armFor(s), b = id => base[id] || [0, 0, 0];
      cur['thigh_' + s] = [lg[0], b('thigh_' + s)[1], 0]; cur['shank_' + s] = [lg[1], 0, 0]; cur['foot_' + s] = [lg[2], 0, 0];
      cur['upperarm_' + s] = [am[0], am[1], am[2]]; cur['forearm_' + s] = [am[3], 0, b('forearm_' + s)[2]];
    }
    for (const id of LIMB) { const f = st.from && st.from[id]; j[id] = f && wIn < 1 ? mix(f, cur[id], wIn) : cur[id]; }
    for (const id of TRUNK.concat('pelvis')) { const f = st.from && st.from[id]; if (f && wIn < 1) j[id] = mix(f, j[id] || [0, 0, 0], wIn); }
    st.cur = {}; for (const id of LIMB.concat(TRUNK, ['pelvis'])) st.cur[id] = (j[id] || [0, 0, 0]).slice();
    const pose = { j, q: {}, yaw, root: [0, 0, 0] };
    // (a salto turns the whole body forward, 2 pi over its duration, fastest in the tuck)
    if (st.flip) { pose.spin = -2 * Math.PI * (sF - Math.sin(2 * Math.PI * sF) / (2 * Math.PI)); if (sF >= 1) { st.flip = null; pose.spin = 0; } }
    else if (st.spinC) { st.spinC.t += dt; const e = 1 - smooth(st.spinC.t / 0.18); pose.spin = st.spinC.d * e; pose.tilt = st.spinC.tilt * e; if (e <= 0) st.spinC = null; }
    // the centre of mass where the standing body's is over the collision box
    const tpl = R.ground(rig, { j: base, yaw }, inp.x, inp.y, fo), comT = R.fk(rig, tpl, fo).com;
    pose.root = tpl.root.slice();
    pose.root = V.add(pose.root, V.sub(comT, R.fk(rig, pose, fo).com));
    // (leaving the ground, the pelvis height of the pose on the ground fades out over ~0.1 s: a walk off a ledge starts
    // at rest; a jump is too fast for it to show)
    // (and its place along the box: the gait's pelvis and the air's centre of mass differ by up to ~10 cm - over 0.12 s)
    if (st.prevRootRel != null) { st.carry = { d: st.prevRootRel - (pose.root[1] - inp.y), dx: st.prevRootRelX != null ? st.prevRootRelX - (pose.root[0] - inp.x) : 0, t0: t }; st.prevRootRel = null; }
    if (st.carry) { pose.root[1] += st.carry.d * Math.exp(-(t - st.carry.t0) / 0.08); pose.root[0] += st.carry.dx * Math.exp(-(t - st.carry.t0) / 0.12); }
    // never below the ground (the take-off frames: plantarflexed feet over the ground the box still stands on); not for
    // ground above the box (a foot still over the ledge it walked off: lifting the body for it jumped 17 cm)
    if (inp.ground) {
      const r = R.fk(rig, pose, fo); let pen = 0;
      for (const s of ['R', 'L']) for (const k of ['heel_', 'ball_', 'tip_']) { const pt = r.points[k + s], gy = inp.ground(pt[0], inp.y); if (gy != null && gy > inp.y - 2 * rig.S && pt[1] > gy) pen = Math.max(pen, pt[1] - gy); }
      if (pen > 0) pose.root[1] -= pen;
    }
    st.params = { tl, wLand, wTuck, wUp: st.wUp, flip: !!st.flip };
    return pose;
  }
  // LANDING. The impact speed maps to the real drop height with the same fall time (AL 2: h = 4.905 (v / g)^2 m; the
  // game's full jump -> 0.53 m); the peak knee flexion and the time to it follow measured landings from that height:
  // step-offs of 0.22-0.44 m natural 51-67 deg (VER17), female drops of 0.31-0.53 m 80-100 (MAN22, POL10), soft 117 from
  // 0.6 m (AL 4), parkour squats 116-134 from 0.9-2.7 m (DAI20); contact -> deepest 170-225 ms stiff, 290-380 ms in a
  // squat (DAI20) [D: the tables between them]. landing(vy, g, run) once at contact -> L; landAt(t, L) -> { drop, back, lean }
  // (as BRAKE) or null when it is over.
  const LAND = { knee: [[0, 10], [0.1, 35], [0.3, 60], [0.53, 90], [1, 115], [2.5, 130]], tPeak: [[0, 0.1], [0.3, 0.17], [0.53, 0.22], [1, 0.3], [2.5, 0.32]],
    rec: 0.35, legLen: 85, back: 0.25, lean: 0.35, run: 0.6 };
  // (run 0..1: landing into a run the body goes on forward over the leading leg instead of sinking onto both - DAI20's
  // rolls keep the horizontal speed - so the dip is smaller: x (1 - LAND.run x run) [D]; the full one put her on her knee)
  function landing(vy, g, run) {
    const tf = Math.max(0, vy) / g, h = 4.905 * tf * tf, knee = lerpTab(LAND.knee, h), k = 1 - LAND.run * Math.max(0, Math.min(1, run || 0));
    return { h, knee: knee * k, kneeFull: knee, tp: lerpTab(LAND.tPeak, h), drop: k * LAND.legLen * (1 - Math.cos(knee / 2 * Math.PI / 180)) };
  }
  // (L.rec, L.back, L.lean override the recovery time and the offsets: the rise out of a roll's crouch uses them)
  function landAt(t, L) {
    const rec = L && L.rec || LAND.rec;
    if (!L || t > L.tp + rec) return null;
    // (a critically damped response to the impact: the pelvis keeps the body's downward speed at contact, stops at the
    // deepest point; then a smooth recovery)
    const k = t < L.tp ? (t / L.tp) * Math.exp(1 - t / L.tp) : 0.5 * (1 + Math.cos(Math.PI * (t - L.tp) / rec));
    return { drop: L.drop * k, back: (L.back != null ? L.back : LAND.back * L.drop) * k, lean: (L.lean != null ? L.lean : LAND.lean * L.knee) * k };
  }

  // THE ROLL (a big drop at speed). Above ~0.75 m equivalent drop a roll in the direction of travel takes over from the
  // squat (AL 4: Puddle & Maulder 2013, Ha et al. 2012; JAK 7: CRO17 - rolls get likelier with height), when the body
  // moves forward (DAI20's rolls at 1.8-2.6 m/s keep the horizontal speed). DAI20: feet -> hands -> back; the hip flexed
  // 36-67 deg at the contact, the knee to 115-121, the ankle dorsiflexed 33-37 at the deepest. Her right hand holds the
  // bat, so she rolls over the shoulder and the round back, the arms hugging in (JAK 8 [D]; GRO07: the arm is not
  // needed). No roll kinematics past the feet phase were found (JAK 9): the keys are [D].
  // The body turns forward once about its lateral axis (pose.spin), the turn eased in and out (u - sin 2 pi u / 2 pi, as
  // the salto); the shape follows the turn. PLACEMENT: the centre of mass over the box (as in the air: the template's),
  // and the body's lowest surface point on the ground under it (torso sections, head, limbs, soles, the props as
  // spheres), so something always bears on the ground - the feet, then the shoulders and the back, then the feet again.
  // The feet stay where they landed (IK) while the legs reach them, until the dive (pinUntil); they are set down again
  // when the soles come round to the ground (repinFrom). Its pace: one roll per `dist` of ground (a curled body rolling
  // without slipping covers about its circumference), within T (s).
  // rollStart(rig, st, { prevPose, prevX, prevY, tEnter }) at the contact; roll(rig, st, { x, y, vx, dt, yaw, cheat, base,
  // ground, air }) -> pose every frame (air: off the ground - a slope's top at speed -: the feet not set down at the
  // start); st.done when the turn is complete, st.feet the world ankles (for the next generator).
  const ROLL = {
    h: 0.75, v: 2,                 // from this equivalent drop (m) and horizontal speed (m/s) (AL 4; DAI20)
    dist: 2.2, T: [0.55, 0.85],    // m of ground per roll; its duration's bounds (s) [D]
    // keys by progress u: legs [hip flexion, knee flexion, ankle (+ dorsiflexion)], trunk lean, the round back (0..1 of
    // AIR.curl), arms R / L [shoulder flexion, abduction, twist, elbow] [D]
    keys: [
      [0, [18, 22, -14], 15, 0, [30, 22, 0, 45], [40, 22, 0, 40]],            // the contact (AIR.legs.land)
      [0.16, [95, 115, 30], 45, 0.35, [60, 20, 0, 60], [60, 20, 0, 60]],      // the feet phase's deepest (DAI20), arms forward
      [0.3, [110, 100, 10], 35, 0.8, [70, 20, 0, 100], [70, 20, 0, 100]],     // the dive: the legs push, the chin in
      [0.42, [120, 120, -10], 25, 1, [65, 20, 0, 110], [65, 20, 0, 110]],     // onto the shoulder, the arms in
      [0.56, [125, 135, -15], 20, 1, [65, 20, 0, 100], [65, 20, 0, 100]],     // over the shoulders and the back, hugging
      [0.8, [105, 125, 25], 35, 0.5, [45, 20, 0, 75], [50, 20, 0, 65]],       // the feet come round under her
      [1, [80, 100, 15], 30, 0.1, [30, 22, 0, 45], [40, 22, 0, 40]]],         // a crouch over the feet (the gait rises)
    neck: 15, head: 20,            // the chin tucked, x the round back (judo falls: neck flexion, JAK 7): she rolls over the
                                   // shoulders and the back, not the head (the lean's gaze-keeping neck extension is undone)
    // over the shoulder: the body tilts about the direction of travel so that one shoulder comes down below the tucked
    // head (the diagonal parkour roll, JAK 8 [D]) - radians, the window by u (rise from, full, fall from, flat)
    tilt: 1.0, tiltU: [0.16, 0.34, 0.52, 0.68],
    pinUntil: 0.3, stretch: 0.8,   // the feet let go at the dive, or once the leg is stretched to this share of its reach
    repinFrom: 0.62, flatFrom: [0.55, 0.7], release: 0.15, tEnter: 0.06,
    // the bat hand, before it comes down: the forearm turned (deg) so the bat lies along the ground - the knob below the
    // fist would go into it (the props' clearing turns the wrist only after the fact) [D]; the window by u
    batTurn: -60, batU: [0.1, 0.22, 0.4, 0.55]
  };
  const hermiteVec = (K, u) => {
    const n = K.length;
    if (u <= K[0][0]) return K[0][1].slice();
    if (u >= K[n - 1][0]) return K[n - 1][1].slice();
    let i = 0; while (i < n - 2 && u > K[i + 1][0]) i++;
    const t0 = K[i][0], h = K[i + 1][0] - t0, t = (u - t0) / h;
    const tan = (j, c) => { const a = K[Math.max(0, j - 1)], b = K[Math.min(n - 1, j + 1)]; return (b[1][c] - a[1][c]) / Math.max(1e-6, b[0] - a[0]); };
    const h00 = 2 * t * t * t - 3 * t * t + 1, h10 = t * t * t - 2 * t * t + t, h01 = -2 * t * t * t + 3 * t * t, h11 = t * t * t - t * t;
    return K[i][1].map((_, c) => h00 * K[i][1][c] + h10 * h * tan(i, c) + h01 * K[i + 1][1][c] + h11 * h * tan(i + 1, c));
  };
  const ROLL_K = ROLL.keys.map(k => [k[0], [].concat(k[1], [k[2], k[3]], k[4], k[5])]);   // (flat: 3 + 2 + 4 + 4)
  // the body's surface as spheres [centre, radius cm] (rig.desc: torso sections by their half depth, the head, the limbs'
  // ends by their radii, the soles, the props)
  function bodySpheres(rig, r, props) {
    const S = rig.S, d = rig.desc, out = [], at = (id, v) => V.madd(r.by[id].p, Q.rotate(r.by[id].R, v), S);
    for (const [b, cx, cy, , hd] of d.torso) out.push([at(b, [cx, cy, 0]), hd, b]);
    out.push([r.points.headCentre, 9.5, 'head']);
    for (const s of ['R', 'L']) {
      const rr = (n, k) => d.radii[n][k];
      out.push([r.by['thigh_' + s].p, rr('thigh', 0), 'hip_' + s], [r.by['thigh_' + s].e, rr('thigh', 1), 'knee_' + s], [r.by['shank_' + s].e, rr('shank', 1), 'ankle_' + s],
        [r.by['upperarm_' + s].p, rr('upperarm', 0), 'shoulder_' + s], [r.by['upperarm_' + s].e, rr('upperarm', 1), 'elbow_' + s], [r.by['forearm_' + s].e, rr('forearm', 1), 'wrist_' + s],
        [r.by['hand_' + s].e, r.points['fingertip_' + s] ? d.limbs.hand[2][2] : rr('hand', 1), 'hand_' + s]);
      for (const k of ['heel_', 'ball_', 'tip_']) out.push([r.points[k + s], 0, k + s]);
      // (an empty hand: its knuckles as thick as the open palm there - the fist's curled fingers 3.1 -, and it reaches
      // farther: its fingertip, the distal phalanx's half thickness)
      if (r.points['fingertip_' + s]) out.push([r.points['fingertip_' + s], d.fingers.thick[2], 'fingertip_' + s]);
    }
    if (props) for (const k in r.props) { const p = r.props[k], rs = p.def.radii; out.push([p.start, rs[0][1], k + '0'], [p.end, rs[rs.length - 1][1], k + '1']); }
    return out;
  }
  // how far the lowest surface point is below the ground (y down; < 0: above it)
  // (props: what the hands hold counts too; the roll places the body without them and keeps them clear by the wrists)
  function groundPen(rig, r, ground, yNear, props) {
    let pen = -Infinity;
    for (const [c, rad] of bodySpheres(rig, r, props)) { const g = ground ? ground(c[0], yNear) : yNear; if (g != null) pen = Math.max(pen, c[1] + rad * rig.S - g); }
    return pen;
  }
  // A LEG TO A SHOE TIP on a surface (the wall slide, the climb): the tip (the toes bent by pose.j.toes_s) at T, the foot
  // following the shank - only its dorsiflexion chosen, the nearest to `pitch` deg above the template foot's the ankle
  // allows (in the side view, toward `side`) - the ankle where the tip lands, refined over the IK's shank until the tip is
  // within 2 mm; the knee bent toward `into` (a world direction: into the surface) and turned out (o.out x the hip's
  // outward direction) further while depth(knee, radius) > 0 (cm in the surface); else the try with the least of the
  // knee in it and the tip off (o.fo: the FK options). Sets pose.q thigh / shank / foot; -> { kd (the knee's depth, cm,
  // - out), tipOff (cm) }.
  // a foot's pitch about her lateral axis (deg, toes up), its world rotation Rf, seen toward `side` - as legToTip's
  // the knee's direction off the hip-ankle line (a unit vector, world), from an FK: the thigh's own bend side (its local
  // x - IK.twoBone's frames), off that line - defined also for a straight leg: the knee's offset itself turned at
  // random there, the knee 14 cm in a frame
  function kneeDir(r, s) { const H = r.by['thigh_' + s].p, A = r.by['shank_' + s].e, ax = V.norm(V.sub(A, H)), x = Q.rotate(r.by['thigh_' + s].R, [1, 0, 0]);
    const d = V.sub(x, V.scale(ax, V.dot(x, ax))); return V.len(d) > 1e-6 ? V.norm(d) : null; }
  function footPitch(rig, Rf, s, side) { const v = Q.rotate(Rf, rig.by['foot_' + s].to); return Math.atan2(-v[1], v[0] * side) * 180 / Math.PI; }
  function legToTip(rig, r, pose, s, T, o) {
    const R = RIG(), S = rig.S, d2r = Math.PI / 180, fb = rig.by['foot_' + s], tb = rig.by['toes_' + s], tipP = rig.desc.points.tip[1];
    const tipF = V.add(tb.at, Q.rotate(R.paramsToQuat(tb, pose.j['toes_' + s] || [0, 0, 0]), s === 'L' ? [tipP[0], tipP[1], -tipP[2]] : tipP));   // in the foot frame, cm
    const out = V.norm(V.sub(r.by['thigh_' + s].p, r.by.pelvis.p)); out[1] = 0;
    const pitchOf = Rf => { const v = Q.rotate(Rf, fb.to); return Math.atan2(-v[1], v[0] * o.side) / d2r; };
    const want = o.footR ? 0 : pitchOf(o.tplFootR) + o.pitch, kneeR = rig.desc.radii.thigh[1];
    let best = null;
    for (const ko of [1, 1.25, 1.6, 2, 2.5, 0.6, 0.3, 0, -0.4].map(k => k * o.out)) {
      let ik = null, qf = null;
      // (o.pole0, o.w: coming in - the knee's own direction off the hip-ankle line, into this one by w: from the wall's
      // pole at once the leg's plane turned in a frame)
      let pole = V.add(o.into, V.scale(out, ko));
      if (o.pole0 && o.w < 1) pole = V.add(V.scale(o.pole0, (1 - o.w) * V.len(pole)), V.scale(pole, o.w));
      let shR = r.by['shank_' + s].R;
      // (o.footR: the foot's world rotation given - the ankle follows from the tip, one solve; the pitch seen from the
      // side is no measure of a foot pointing at the viewer, half way through the back aerial's twist: its search took
      // any angle there, the knee 12 cm in a frame)
      if (o.footR) {
        ik = IK().twoBone(rig, r, 'thigh_' + s, 'shank_' + s, V.madd(T, Q.rotate(o.footR, tipF), -S), pole, 1);
        qf = Q.mul(Q.conj(Q.mul(Q.mul(r.by.pelvis.R, ik.qUpper), ik.qLower)), o.footR);
      }
      else for (let it = 0; it < 10; it++) {
        let bestA = 0, bestE = Infinity;
        for (let a = fb.dof.a[2]; a <= fb.dof.a[3]; a += 2) { const e = Math.abs(pitchOf(Q.mul(shR, R.paramsToQuat(fb, [a, 0, 0]))) - want); if (e < bestE) { bestE = e; bestA = a; } }
        // (to 0.1 deg: by 2 deg the foot stepped as the target moved)
        for (let a = Math.max(fb.dof.a[2], bestA - 1.9), a1 = Math.min(fb.dof.a[3], bestA + 1.9); a <= a1; a += 0.1) { const e = Math.abs(pitchOf(Q.mul(shR, R.paramsToQuat(fb, [a, 0, 0]))) - want); if (e < bestE) { bestE = e; bestA = a; } }
        qf = R.paramsToQuat(fb, [bestA, 0, 0]);
        const ank = V.madd(T, Q.rotate(Q.mul(shR, qf), tipF), -S);
        ik = IK().twoBone(rig, r, 'thigh_' + s, 'shank_' + s, ank, pole, 1);
        const sh2 = Q.mul(Q.mul(r.by.pelvis.R, ik.qUpper), ik.qLower), moved = V.len(V.sub(Q.rotate(sh2, tipF), Q.rotate(shR, tipF)));
        shR = sh2;
        if (moved < 0.2 && it > 0) break;
      }
      // (the joints' limits decide: where the clamped leg puts the knee and the tip)
      pose.q['thigh_' + s] = ik.qUpper; pose.q['shank_' + s] = ik.qLower; pose.q['foot_' + s] = qf;
      const rf = R.fk(rig, pose, o.fo), knee = rf.by['thigh_' + s].e, tip = rf.points['tip_' + s];
      const kd = o.depth(knee, kneeR + 1), kneeIn = Math.max(0, kd), tipOff = V.len(V.sub(tip, T)) / S, cost = kneeIn + 3 * tipOff;
      if (!best || cost < best.cost) best = { cost, ik, qf, kd, tipOff };
      if (kneeIn <= 0 && tipOff < 0.5) break;
    }
    pose.q['thigh_' + s] = best.ik.qUpper; pose.q['shank_' + s] = best.ik.qLower; pose.q['foot_' + s] = best.qf;
    return best;
  }
  // AN ARM TO A WRIST TARGET (the wall slide's plant, the climb's forearms): wrist(ra) -> the target from the current FK
  // (it may follow the shoulder), the elbow bent toward pole(k) for k in `ladder` - the first whose elbow is out of the
  // surface (depth(elbow, radius) <= 0), else the least in it; the IK repeated over the new FK (the clavicle follows the
  // arm's elevation - rig's rhythm - and moves the shoulder). Sets pose.q upperarm / forearm.
  function armToWrist(rig, r, pose, fo, s, wrist, pole, ladder, depth, memo) {
    const R = RIG(), S = rig.S, elR = rig.desc.radii.upperarm[1];
    let best = null;
    // (memo { k, free }: the turn-out kept while it works - a lower one taken only while the limb is free (moving): a
    // planted arm's elbow does not jump)
    let keep = false;
    for (const k of ladder) {
      let ra = r, ika = null;
      for (let it = 0; it < 3; it++) {
        ika = IK().twoBone(rig, ra, 'upperarm_' + s, 'forearm_' + s, wrist(ra), pole(k), -1);
        pose.q['upperarm_' + s] = ika.qUpper; pose.q['forearm_' + s] = ika.qLower;
        if (it < 2) ra = R.fk(rig, pose, fo);
      }
      // (the joints' limits decide: the wrist where the clamped arm puts it)
      const rf = R.fk(rig, pose, fo), off = V.len(V.sub(rf.by['forearm_' + s].e, wrist(rf))) / S;
      const d = depth ? Math.max(0, depth(rf.by['upperarm_' + s].e, elR)) : 0, cost = d + off, works = d <= 0 && off < 0.5;
      if (!best || cost < best.cost) best = { cost, ika, k };
      if (memo && k === memo.k && works) keep = true;
      if (works) break;
    }
    if (memo) {
      // (the kept one is higher than the first that works: tried too, in the loop's run up to it)
      if (memo.k != null && !keep && memo.k > best.k && ladder.includes(memo.k)) {
        const ika = IK().twoBone(rig, r, 'upperarm_' + s, 'forearm_' + s, wrist(r), pole(memo.k), -1);
        pose.q['upperarm_' + s] = ika.qUpper; pose.q['forearm_' + s] = ika.qLower;
        const rf = R.fk(rig, pose, fo), off = V.len(V.sub(rf.by['forearm_' + s].e, wrist(rf))) / S;
        keep = off < 0.5 && (!depth || depth(rf.by['upperarm_' + s].e, elR) <= 0);
      }
      const kT = keep && !memo.free ? memo.k : best.k;
      memo.k = kT;
      let ra = r, ika = null;
      for (let it = 0; it < 3; it++) { ika = IK().twoBone(rig, ra, 'upperarm_' + s, 'forearm_' + s, wrist(ra), pole(kT), -1);
        pose.q['upperarm_' + s] = ika.qUpper; pose.q['forearm_' + s] = ika.qLower; if (it < 2) ra = R.fk(rig, pose, fo); }
      return;
    }
    pose.q['upperarm_' + s] = best.ika.qUpper; pose.q['forearm_' + s] = best.ika.qLower;
  }

  // THE WALL SLIDE (phase 4). Falling beside a wall while pressing toward it, she faces it: the shoes' toes on the wall
  // (one foot higher than the other, the toes bent up against it), the forearm of the arm nearer the wall against it
  // above the shoulder (the elbow down and away from the wall - kinematics_ik.md: a forearm plant; the fist and what it
  // holds kept off the wall by the wrist and the forearm's twist, as the roll keeps them off the ground: both hands are
  // full), the other arm out for balance, the trunk leaning back from the wall. (The nearer arm: the cheat turns the
  // chest toward the viewer, so the far shoulder is ~12 cm farther and its arm would reach across the chest.) No study measured a platformer wall slide or wall jump (aerial_landing.md 5, JAK 6): the
  // pose is [D], reached by the IK (legs and the bat arm). The centre of mass over the box, as in the air - so the hips
  // are ~40 cm from the wall and the legs (85 cm) reach it low and fairly straight: feet higher up fold the legs until
  // the knees are in the wall. The foot's pitch is the nearest to WALL.pitch the ankle allows (dorsiflexion 30 deg: a
  // sole flat on the wall would need the shank level). The contacts slide down the wall with the box: it is a slide.
  // ONTO THE WALL (the user, 2026-12-15: out of the aerial into the slide a leg went through the wall - adapted to it):
  // the shoe tips go from where they were drawn (relative to the box) to their places on the wall in WALL.enter, always
  // on the open side of the wall, by the same IK (the knees out of it); their pitch and the toes with them; a turn left
  // from a salto or the aerial back to upright in the generator, before the IK (on top of the pose it turned the feet
  // about the pelvis, into the wall) [D].
  // wall(rig, st, { x, y (the box bottom), side (+1: the wall on the right), surf(yWorld) -> the wall's surface x or null,
  // edge (the box side's x), dt, yaw, cheat, base, proj }) -> pose; st.prev { pose, x, y, spin, spinT } (set at the
  // entry: the last pose drawn, its box, the turn left and its time)
  const WALL = {
    feet: [22, 10],                // cm above the box bottom: the shoe tips on the wall, the higher one the leg whose hip
                                   // is the farther from the wall (the cheat turns the pelvis) [D]
    knee: 0.8,                     // the knees turned out (the IK pole: toward the wall + this x outward): off the wall [D]
    pitch: 15,                     // deg toes up wanted (the ankle's limit decides) [D]
    toes: 35,                      // deg: the toes bent up against the wall [D]
    off: 1,                        // cm: the shoe tip off the surface (the sole's thickness is in the tip point)
    offArm: 3.5,                   // cm: the wrist off the surface (the forearm's half thickness)
    lean: -8,                      // the trunk, back from the wall [D]
    legs: [35, 45, 0],             // before the IK (it keeps the bend: its pole)
    armPlant: [105, 15, 0, 115],   // the planted arm before its IK [D]
    armFree: [-35, 35, 0, 40],     // the other arm back, away from the wall, for balance [D]
    twistFree: -80,                // its forearm's twist (pronation), if its hand holds something: upright along it, out of the way [D]
    wrist: 14,                     // cm above the shoulder: the planted arm's wrist on the wall
    // (an empty planted hand - the user, 2026-12-16: the left hand empty - its palm on the wall instead of the forearm:
    // the wrist palm cm off it, the fingers up, curled to curl of their rest; its middle 5.5 cm over the wrist) [D]
    palm: 2.2, curl: 0.2,
    enter: 0.15                    // s: onto the wall, the feet from where they were to their places on it [D]
  };
  function wall(rig, st, inp) {
    const R = RIG(), S = rig.S, W = WALL, yaw = inp.yaw || 0, fo = { cheat: inp.cheat }, base = inp.base || R.POSES.stand, side = inp.side || 1;
    const dt = inp.dt || 0, d2r = Math.PI / 180;
    st.t = (st.t || 0) + dt;
    const j = JSON.parse(JSON.stringify(base)), add = (id, i, v) => { const a = j[id] = (j[id] || [0, 0, 0]).slice(); a[i] += v; };
    leanTrunk(add, W.lean);
    const b = id => base[id] || [0, 0, 0];
    const tpl = R.ground(rig, { j: base, yaw }, inp.x, inp.y, fo), tplR = R.fk(rig, tpl, fo), comT = tplR.com;
    // (the entry: where the last pose had the shoe tips, relative to its box, their pitch - as legToTip measures it,
    // against the standing foot's - and the toes)
    const pitchOf = (Rf, s) => footPitch(rig, Rf, s, side);
    if (st.prev && !st.from) { const P = st.prev, rp = R.fk(rig, P.pose, fo), par = (id) => P.pose.q && P.pose.q[id] ? R.quatToParams(rig.by[id], P.pose.q[id]) : P.pose.j && P.pose.j[id] ? P.pose.j[id] : [0, 0, 0];
      st.from = { tip: {}, pitch: {}, toes: {}, knee: {}, pelvis: par('pelvis').slice(), root: null };
      for (const s of ['R', 'L']) { const tp = rp.points['tip_' + s]; st.from.tip[s] = [tp[0] - P.x, tp[1] - P.y];
        st.from.pitch[s] = pitchOf(rp.by['foot_' + s].R, s) - pitchOf(tplR.by['foot_' + s].R, s); st.from.toes[s] = par('toes_' + s)[0]; st.from.knee[s] = kneeDir(rp, s); } }
    const wE = st.from ? smooth(st.t / W.enter) : 1, F = st.from;
    for (const s of ['R', 'L']) { j['thigh_' + s] = [W.legs[0], b('thigh_' + s)[1], 0]; j['shank_' + s] = [W.legs[1], 0, 0]; j['foot_' + s] = [W.legs[2], 0, 0]; j['toes_' + s] = [F ? F.toes[s] + (W.toes - F.toes[s]) * wE : W.toes, 0, 0]; }
    // (entering, the pelvis from its angles and the root from its place relative to the box as the last pose had them,
    // into the slide's by wE - the legs and the arm are solved after: the catch had moved the shoulders 6 cm and turned
    // the pelvis 5.5 deg in a frame, the hands 16 cm)
    if (F && wE < 1) { const a = F.pelvis, bP = j.pelvis || [0, 0, 0]; j.pelvis = a.map((v, i) => v + (bP[i] - v) * wE); }
    const spinE = st.prev && st.prev.spin ? st.prev.spin * (1 - smooth(st.t / st.prev.spinT)) : 0;
    const pose = spinE ? { j, q: {}, yaw, root: [0, 0, 0], spin: spinE } : { j, q: {}, yaw, root: [0, 0, 0] };
    const placeRoot = () => { pose.root = V.add(pose.root, V.sub(comT, r.com));
      if (F && !F.root) { const P0 = st.prev; F.root = [P0.pose.root[0] - P0.x - (pose.root[0] - inp.x), P0.pose.root[1] - P0.y - (pose.root[1] - inp.y), P0.pose.root[2] - pose.root[2]]; }
      if (F && wE < 1) pose.root = V.madd(pose.root, F.root, 1 - wE); };
    const surf = yy => { const sx = inp.surf ? inp.surf(yy) : null; return sx != null ? sx : inp.edge != null ? inp.edge : inp.x + side * 9; };
    // (the planted arm: the shoulder nearer the wall, kept for the slide)
    if (!st.arm) { const g = s => (surf(tplR.by['upperarm_' + s].p[1]) - tplR.by['upperarm_' + s].p[0]) * side; st.arm = g('R') <= g('L') ? 'R' : 'L'; }
    const pa = st.arm, fa = pa === 'R' ? 'L' : 'R';
    j['upperarm_' + pa] = W.armPlant.slice(0, 3); j['forearm_' + pa] = [W.armPlant[3], 0, b('forearm_' + pa)[2]];
    j['upperarm_' + fa] = W.armFree.slice(0, 3); j['forearm_' + fa] = [W.armFree[3], 0, b('forearm_' + fa)[2] + (R.held(rig.desc, 'hand_' + fa) ? W.twistFree : 0)];
    const palmP = !R.held(rig.desc, 'hand_' + pa);
    let r = R.fk(rig, pose, fo);
    placeRoot();
    r = R.fk(rig, pose, fo);
    // the feet: the shoe tip on the wall; the pitch about her lateral axis the nearest to W.pitch the ankle allows
    // (twice: the limbs placed, the root moved by what they moved the centre of mass, the limbs again - within ~0.6 cm:
    // the pitch and the knee's turn-out are chosen in steps)
    const limbs = () => {
      const hipGap = s => (surf(r.by['thigh_' + s].p[1]) - r.by['thigh_' + s].p[0]) * side, hi = hipGap('R') >= hipGap('L') ? 'R' : 'L';
      const depth = (pt, rad) => rad - (surf(pt[1]) - pt[0]) * side / S;
      for (const s of ['R', 'L']) {
        const yT = inp.y - W.feet[s === hi ? 0 : 1] * S, T = [surf(yT) - side * W.off * S, yT, r.points['tip_' + s][2]];
        // (entering: from where the tip was, on the open side of the wall all the way)
        if (F && wE < 1) { T[0] = inp.x + F.tip[s][0] + (T[0] - inp.x - F.tip[s][0]) * wE; T[1] = inp.y + F.tip[s][1] + (T[1] - inp.y - F.tip[s][1]) * wE;
          const lim = surf(T[1]) - side * W.off * S; if ((T[0] - lim) * side > 0) T[0] = lim; }
        legToTip(rig, r, pose, s, T, { fo, side, pitch: F ? F.pitch[s] + (W.pitch - F.pitch[s]) * wE : W.pitch, tplFootR: tplR.by['foot_' + s].R, into: [side, 0, 0], out: W.knee, depth, pole0: F ? F.knee[s] : null, w: wE });
      }
      // the planted arm: the wrist on the wall above the shoulder, the elbow down and away from it (an empty hand's: the
      // wrist off it by the palm)
      armToWrist(rig, r, pose, fo, pa, ra => { const sh = ra.by['upperarm_' + pa].p, yW = sh[1] - W.wrist * S; return [surf(yW) - side * (palmP ? W.palm : W.offArm) * S, yW, sh[2]]; },
        () => [-side * 0.4, 1, 0], [0]);
    };
    limbs();
    r = R.fk(rig, pose, fo); placeRoot(); pose.q = {};
    r = R.fk(rig, pose, fo); limbs();
    // (an empty planted hand: the palm laid on the wall, the fingers up - layPalm, from the last frame's)
    if (palmP) { r = R.fk(rig, pose, fo);
      const fid = 'forearm_' + pa, hid = 'hand_' + pa, fb = rig.by[fid], fp = pose.q[fid] ? R.quatToParams(fb, pose.q[fid]) : (pose.j[fid] || [0, 0, 0]).slice(), h0 = pose.j[hid] || [0, 0, 0];
      const a = st.palmA = layPalm(rig, pa, r.by['upperarm_' + pa].R, fp, h0[2], [0, -1, 0], [side, 0, 0], st.palmA || { f: h0[0], d: h0[1], w: fp[2] }, 180);
      delete pose.q[fid]; pose.j[fid] = [fp[0], fp[1], a.w]; pose.j[hid] = [a.f, a.d, h0[2]]; pose.curl = { [pa]: W.curl }; }
    // what the hands hold off the wall (the bat; an item in the free hand, out to the side): the wrist and the forearm's twist
    r = R.fk(rig, pose, fo);
    st.prop = st.prop || {};
    // (the wall, and the head: the planted fist is above the shoulder, what it holds would cross the face - in the
    // picture, so after the projection (inp.proj { px, py }, project.js's; the playground's by default): in front of
    // the face is across it too)
    const pj = inp.proj || { px: 0, py: 0.4 }, P = v => [v[0] + pj.px * v[2], v[1] - pj.py * v[2]], head = P(r.points.headCentre);
    const penAt = (c, rad) => { const q = P(c); return Math.max((c[0] - surf(c[1])) * side + rad * S, (11 + rad) * S - Math.hypot(q[0] - head[0], q[1] - head[1])); };
    for (const k in r.props) {
      // (the bat arm's forearm is set by its quaternion: the twist search works on its parameters)
      const fid = rig.by[rig.desc.props[k].hand].parentId;
      if (pose.q[fid]) { pose.j[fid] = R.quatToParams(rig.by[fid], pose.q[fid]); delete pose.q[fid]; }
      propClear(rig, r, pose, null, 0, k, propAdj(st, k), st.t > dt ? dt : 1, penAt, true);
    }
    st.params = { side, arm: pa };
    return pose;
  }

  const TRUNK_IDS = ['pelvis', 'spine1', 'spine2', 'spine3', 'neck', 'head'];   // (the chain a blend from the last pose carries)

  // ---------------------------------------------------------------- THE SLOPE (steep ground; rebuilt 2026-12-14)
  // One generator for any slope, every value a smooth function of the slope's angle - no switch of generators, so no
  // jerk where a slope starts or ends (the user, 2026-12-14: the first climb - a lattice of holds, removed - was jerky; docs/animation/SOURCES.md, "Slope").
  // THE BODY does not follow the contacts: the pelvis rides on the surface smoothed by a Gaussian (sigma) about the box,
  // off it along its normal by hip(angle); the trunk leans by trunk(angle). The limbs follow the body:
  // THE FEET alternate on a cycle whose phase advances with the distance climbed (as the gait's); a planted foot stays
  // where it landed (its shoe tip fixed in the world), a moving one goes from where it left to its next hold on a
  // minimum-jerk path (Flash & Hogan 1985) lifted off the slope by a bell - toward the horizontal on steep ground, the
  // front points pulled out and kicked in level - and above the ground on its way. The next hold: as low down the slope
  // as the leg reaches from the hip at lift-off, plus the stance's length (the distance the body climbs while the foot
  // is down); it is predicted every frame until the foot lands. A stopped body's moving foot finishes its move in time.
  // The foot's pitch: flat on gentle ground, the heel up as it steepens, level from ~55 deg (front pointing, the user
  // 2026-12-14; the crampon techniques: flat foot to ~40-45 deg, front points above) - the ankle's dorsiflexion limit
  // lifts the heel further when it must. The legs by the two-bone IK, the knee square to the hip-ankle line on its front
  // side (kept from the last frame where the leg is folded); the pelvis rises off the slope, smoothly, while a knee would
  // be in it. A swing waits on its way where the hip cannot flex further (over a top, before the body is up).
  // slopeStart(rig, st, { prevPose, prevX, prevY, prev2 { pose, x, y, dt } (the frame before: the feet's speeds),
  // gait (the gait's state: its phase and feet go on), cheat }); slope(rig, st, { x, y (the box bottom), side (+1: up
  // to the right), surface(x, yNear) -> the surface's y or null, dt, yaw, cheat, base, proj, gripK, cyc (the physics' climb
  // rhythm: { phi, Lc cm, f 1/s, v m/s, duty, ahead(phi, dp), phaseAt(share), push(phi) -1..1 } - the playground's ClimbRhythm) }) -> pose;
  // st.feet the world ankles (for the next generator)
  const SLOPE = {
    sigma: 6,                      // units (24 cm): the Gaussian that smooths the surface for the body [D]
    // SPEED (m/s along the slope) -> the cycle (cm of slope per two steps; the user, 2026-12-14: long steps, a step 45
    // cm slow, 1.4 m fast) and the stance share; a stance covers at most stanceMax cm (the legs' room) [D]
    cycle: [[0.6, 90], [4.5, 280], [9.6, 440]],
    duty: [[0.6, 0.72], [2, 0.5], [4.5, 0.3], [9.6, 0.22]],
    stanceMax: 58,
    // THE ANGLE (deg) -> the pose [D]: the pelvis off the smoothed surface (x the standing hip height), the trunk's lean
    // forward from upright, a planted foot's pitch (world, toes up)
    // (the user, 2026-12-14: the limbs dragged - low on the slope the hips left the legs ~4 cm of room for a 56 cm stance,
    // the planted feet slid up to 35 cm. Now she stands on it more upright, the hips about over the feet: the leg's
    // vertical ~85 cm, cos(angle) of it off the slope, a little more on the steepest: the leg's room - st.room, ~50 cm
    // at 50-60 deg - is what a stance can cover; the playground's climb shortens the steps to it)
    hip: [[0, 0.93], [20, 0.86], [35, 0.74], [45, 0.66], [55, 0.62], [65, 0.53], [80, 0.46]],
    trunk: [[0, 10], [20, 17], [35, 27], [45, 31], [55, 28], [65, 24], [80, 20]],
    pitch: [[0, 0], [20, 20], [35, 22], [45, 15], [55, 8], [90, 8]],
    // THE LEG'S ROOM along the slope (where a planted foot can be): its length's share reach from the hip, the hip
    // extended at most ext deg (the rig's 25, a margin), flexed at most flex (134), the knee at most knee2 (142) [D]
    // (and the shank tipped back from the knee at most shank deg from the vertical: more, the foot could not stay on
    // its front points - the ankle's dorsiflexion)
    reach: 0.96, ext: 21, flex: 124, knee2: 130, shank: 50, flexSwing: 128,
    // where in the leg's room the stance lies: 0 ending at its lowest (the leg straight behind at the lift-off), 1
    // starting at its highest (the knee deep at the touchdown); between, the leg lands bent, pushes and leaves before it
    // is straight - the body moved by the leg, not the leg pulled by the body (the user, 2026-12-14) [D]
    // (and topGap cm below the room's top: there the soft reach - the knee from ~124 deg - already holds the ankle off the
    // hold, and the foot slid 20 cm into it after the touchdown)
    stanceUp: 0.4, topGap: 12,
    knee: 40,                      // deg: the knees' pole, up from the slope's direction (out of it) [D]
    // the swing: cm off the slope at its middle (speed); its turn toward the horizontal (angle: the front points pulled
    // out and kicked in level); cm it clears the ground by on its way; s a stopped body's foot takes to finish
    lift: [[0.6, 9], [4.5, 16], [9.6, 24]], kick: [[40, 0], [60, 0.6]], clear: 3, swingT: 0.28,
    bob: [[0.6, 2.5], [4.5, 4], [9.6, 6]],   // cm: the pelvis rises once a step, lowest in mid-stance [D]
    // THE WHOLE BODY (the user, 2026-12-14: a relaxed climb, the whole body in it, the trunk moving) - deg x the speed's
    // share mv [D, the shapes as in walking and stair ascent]: the trunk pumps once a step (sag: flexed over the foot
    // that touched down, upright in the push - the rhythm's push, cyc.push); the weight goes over the standing foot (the
    // pelvis drops on the swing side obl, the spine bends to the standing foot lat, the pelvis moves over it shift cm);
    // the pelvis turns forward on the swing leg's side (yaw), the chest against it (chest) and to the bat hand
    // as it reaches up (reach; the right shoulder up and forward: clav [elevation, protraction]); the neck and the head
    // take gaze of the trunk's motion back (the eyes up the slope); each segment up the chain `lag` of a cycle later
    // (the pelvis turns little - square to the slope, the camera's cheat already turns it 10 deg: 10 more put the left
    // hip at its abduction limit at the left foot's touchdown, the foot 16 cm off its hold - the chest turns more: chest
    // deg against it)
    // (and stab: deg the spine leans into the slope more with the dagger's stab - the knob within the arm's reach)
    body: { sag: 12, obl: 5, lat: 6, shift: 2.5, yaw: 4, chest: 8, reach: 10, clav: [8, 10], gaze: 0.7, lag: 0.03, stab: 14 },
    // the arms (until the hands take holds): shoulder flexion's mean and swing by the angle, the elbow [D]
    arm: [[0, -3], [30, 8], [50, 12], [70, 15]], armA: [[0, 22], [40, 12], [70, 6]], elbow: [[0, 90], [50, 105]],
    aimW: 30,                      // 1/s: a swing's following of its predicted hold [D]
    holdW: 25,                     // 1/s: a swing back onto its path after waiting for the body [D]
    landWait: 0.15,                // s: a swing's end out of the leg's reach waits for the body at most this long [D]
    // THE ARMS on steep ground (deg: from armOn[0] to [1] the dagger's stab and the left arm's carry take over from the
    // swing): the knob's hold `hand` cm up the slope from the right shoulder (the stance's middle), out to the side
    // handOut cm, its phase handLead ahead of the left foot's, lifted handLift cm off the slope on its way (armW 1/s: the
    // take-over followed in time) - an empty left hand's palm the same from the left shoulder with the right foot; the
    // stab, the left arm's carry (cm along the slope, out of it, from the left shoulder) and the bones' rate (deg/s by
    // the speed) as the first climb's (2026-12-14) [D]
    // (handReach: the wrist's farthest from the shoulder, of the arm's length, where the knob is placed and lands; it
    // leaves at 0.96 - the user, 2026-12-15: it was dragged)
    armOn: [30, 45], stabOn: [56, 59], armW: 10, hand: 8, handOut: 6, handLead: 0.05, handLift: 10, handReach: 0.9,
    stab: { dig: 3, dir: [0.8, 1, 0.4], rate: 900, pole: [-1, 0.15], elbowOut: [0.4, 1] },
    // THE LEFT ARM'S CARRY - an item held (the first was the bottle; the user, 2026-12-14: more natural, the elbow not so
    // far back, in the balance) [D]: the wrist from the left shoulder down (world) `down` cm, forward (facing) `fwd`, out
    // to her left `out` - the upper arm hanging nearly straight down, the forearm forward; it swings with the right leg
    // (contralateral, as in walking: forward at the right foot's touchdown, `swing` cm, `lag` of a cycle later); out and
    // up for balance as the holds get fewer (bal [out, up] cm with none of the three - two feet, the knob - down) and
    // against the trunk's side bend (counter cm per deg); at least `clear` cm off the slope (the bottle hung 16 cm under
    // the fist); the elbow toward pole [down, out, back]; followed by a spring (hz, damping ratio): the arm lags and
    // settles - relaxed
    carry: { down: 30, fwd: 18, out: 8, swing: 10, lag: 0.05, bal: [16, 10], counter: 0.6, clear: 14, pole: [1, 0.5, 0.2], hz: 2.6, zeta: 0.55 },
    // THE EMPTY LEFT HAND (the user, 2026-12-16) [D]: the carry's balance arm, its hand only `clear` cm off the slope (no
    // item under the fist), quicker - a hanging arm swings as a pendulum, sqrt(m g d / I): without the 1 kg at 0.44 m its
    // m d drops from 1.17 to 0.73 kg m and its I from 0.4 to 0.2 kg m^2 (GAIT.load), x 1.12: 2.6 -> 2.9 Hz [D]; on the
    // steepest (with the stab) the palm on the slope: the wrist `up` cm over it along its normal and `back` cm down the
    // slope from the palm's middle (the fingers up the slope; the palm's middle ~5.5 cm from the wrist - the hand's
    // centre of mass at 5.9, de Leva [M]), its elbow toward pole [back along the slope, out of it] and out to her side
    // by elbowOut (a list: armToWrist's ladder), and `keep` toward where it was; the wrist no nearer
    // the shoulder than near [0] of the arm's length, eased in from near [0] + [1] (the elbow's 150 deg folds it to ~0.3);
    // the
    // fingers' curl (rig DEFAULT.fingers) down to `curl` while it stands, from `curlU` of its swing on
    free: { down: 30, fwd: 18, out: 8, swing: 10, lag: 0.05, bal: [16, 10], counter: 0.6, clear: 4, pole: [1, 0.5, 0.2], hz: 2.9, zeta: 0.55 },
    palm: { up: 2.2, back: 5.5, pole: [-1, 0.15], elbowOut: [1.2], keep: 1, near: [0.33, 0.1], curl: 0.15, curlU: 0.6, rate: 900 },
    armRate: [[0.6, 1200], [4.5, 3000]],
    anchorU: 0.6,                  // the swing's share after which the foot turns over to its stance [D]
    carry: 6,                      // cm: the most a taken-over swing goes on its way [D]
    soft: 6,                       // cm: the soft reach's band below the leg's length [D]
    enterT: 0.3,                   // s: from the last generator's pelvis, trunk and arms
    // onto the slope the trunk waits (the user, 2026-12-15: the legs go on up into the half-squat, the trunk does not
    // come down to them): the pelvis slows to a stop from its speed in ~waitT s and stays until the slope's own place
    // comes past it - forward and up, each axis the farther along of the two, softly (waitK cm) [D]
    // (waitK [along, up] cm: the band over which the slope's place takes over from the wait - a polynomial soft maximum,
    // exactly the larger outside it: 3 cm, the pelvis went from waiting to climbing at 2 m/s up in 0.05 s, seen slowed
    // down; the wait slows the pelvis over waitT s - 0.12, it stopped in a stride)
    waitT: 0.3, waitK: [20, 40],
    // (s: the wait lowered at the rate a swing near its end lacks to its hold - the trunk waits as long as the legs hold it)
    waitDrop: 0.1,
    // THE WALK IN IT (the user, 2026-12-15: into the climb and out of it smoothly, not fighting for balance): by the angle
    // under the body (deg) the climb is the walk's (0) or its own (1) - the cycle's length, rate and stance share (the
    // playground's cyc, from the last frame's kA), the push, the pelvis's bob (the walk's highest in mid-stance, the
    // climb's lowest) and the swing's lift (liftWalk cm off the ground, the walk's toe clearance and a margin) [D]
    walkA: [8, 30], liftWalk: 4,
    // (and the pelvis no higher than the planted legs reach, softly: the walk's rides on its stance leg, the climb's
    // lets a foot it climbed away from leave - held up at the walk's height by the wait, the planted leg went straight in
    // 10 ms and its foot left: both feet in the air for 80 cm. The soft reach's band softWalk cm in the walk - the walk's
    // planted leg is nearly straight: the climb's 6 cm pulled its ankle off its hold from 92 % of the leg's length)
    softWalk: 1, walkAhead: 5,
    // the toes as the last pose had them (the gait's toe-off: 42 deg up) straighten over toeT s - set straight at once,
    // the shoe tip kept, the ankle moved 5 cm and the knee 14 in a frame [D]
    toeT: 0.2
  };
  const SLOPE_IDS = ['pelvis', 'spine1', 'spine2', 'spine3', 'neck', 'head'].concat(...['R', 'L'].map(s => ['clavicle_', 'upperarm_', 'forearm_', 'hand_'].map(b => b + s)));
  // the quintic minimum-jerk shape (0 -> 1, no speed or acceleration at its ends), the bell (0 at both ends, 1 in the
  // middle, flat at its ends) and the quintic Hermite basis of a start speed (0 at both ends, slope 1 at the start)
  const mjS = Rock.actor.math.ease.mj, mjB = Rock.actor.math.ease.bell;
  // a blend of two rotations of a joint in its angles (RIG params: two swing angles and the twist), each within the
  // joint's range first: the ranges are boxes in the angles, the blend stays inside. A blend of the rotations
  // themselves (slerp) of two ~180 deg apart left the range on the way, and the clamp to it (fk) jumped across
  // a joint's angles brought into its range softly: within w deg of a limit they approach it exponentially (slope 1
  // where that starts), never past it
  const softJ = (dof, p) => { const lim = [dof.a && [dof.a[2], dof.a[3]], dof.b && [dof.b[2], dof.b[3]], dof.t && [dof.t[1], dof.t[2]]];
    return p.map((v, i) => { const L = lim[i]; if (!L) return v; const [lo, hi] = L; if (hi - lo < 1e-6) return lo; const w = Math.min(8, (hi - lo) / 4);
      return v > hi - w ? hi - w * Math.exp(-(v - (hi - w)) / w) : v < lo + w ? lo + w * Math.exp(-(lo + w - v) / w) : v; }); };
  // how far a joint's swing is past its ellipse (rig.js clampParams): > 1 out, the fk scales it back
  // coordinate descent over a's keys within box ({ key: [lo, hi] }), the steps halving -> the cost at a (a changed in
  // place; the bat's stab and the palm's lay, the climb)
  function descend(a, box, cost, steps) {
    for (const k in box) a[k] = Math.max(box[k][0], Math.min(box[k][1], a[k]));
    let c = cost(a);
    for (const stp of steps || [24, 12, 6, 3, 1.5, 0.75]) for (let rep = 0; rep < 4; rep++) { let moved = false;
      for (const k in box) for (const sg of [1, -1]) { const b2 = Object.assign({}, a); b2[k] = Math.max(box[k][0], Math.min(box[k][1], b2[k] + sg * stp)); const c2 = cost(b2); if (c2 < c - 1e-7) { Object.assign(a, b2); c = c2; moved = true; } }
      if (!moved) break; }
    return c;
  }
  // an empty hand laid flat on a surface (s 'R' / 'L'): the wrist's flexion and deviation and the forearm's twist that
  // put the fingers - the hand's -y - along `up` and the palm - its palmar side: +z for the left hand, -z for the right
  // (rig fingerTip) - toward `into` (world, unit), by descent from ref { f, d, w } within the joints' ranges and lim deg
  // of it; the upper arm's world rotation qU, the forearm's other angles fp [a, b] and the wrist's third h2 given ->
  // { f, d, w } (the climb's palm, the wall slide's)
  function layPalm(rig, s, qU, fp, h2, up, into, ref, lim) {
    const R = RIG(), hb = rig.by['hand_' + s], fb = rig.by['forearm_' + s], hd = hb.dof, fd = fb.dof, m = s === 'L' ? 1 : -1;
    const box = { f: [Math.max(hd.a[2], ref.f - lim), Math.min(hd.a[3], ref.f + lim)], d: [Math.max(hd.b[2], ref.d - lim), Math.min(hd.b[3], ref.d + lim)],
      w: [Math.max(fd.t[1], ref.w - lim), Math.min(fd.t[2], ref.w + lim)] };
    const cost = a => { const Rh = Q.mul(Q.mul(qU, R.clampQuat(fb, R.paramsToQuat(fb, [fp[0], fp[1], a.w]))), R.clampQuat(hb, R.paramsToQuat(hb, [a.f, a.d, h2])));
      return 2 - V.dot(V.norm(Q.rotate(Rh, [0, -1, 0])), up) - V.dot(V.norm(Q.rotate(Rh, [0, 0, m])), into) + 4e-6 * ((a.f - ref.f) ** 2 + (a.d - ref.d) ** 2 + (a.w - ref.w) ** 2); };
    const a = Object.assign({}, ref); descend(a, box, cost); return a;
  }
  // a limb's end target T from its root, softly within reach (L the limb's length): from lo of it on, the distance
  // beyond eases toward hi (the speed's slope kept) - a hard clamp stopped the wrist dead as its target went out of reach,
  // a kink in its speed: 2000 m/s^2 at 1/4 x, seen slowed down (the climb's palm and knob, 2026-12-16)
  // (and, given min [floor, band] - shares of L -, no nearer than floor: from floor + band in, the distance eases toward
  // it - a palm swinging past the shoulder 13 cm from it asked the elbow for 155 deg, past its 150, and the IK's
  // elbow plane spun - 4000 m/s^2 at 1/4 x)
  const withinReach = (root, T, L, lo, hi, min) => { const d = V.sub(T, root), l = V.len(d), a = lo * L, b = hi * L;
    if (min && l < (min[0] + min[1]) * L && l > 1e-9) { const f = min[0] * L, w = min[1] * L; return V.madd(root, d, (f + w * Math.exp((l - f - w) / w)) / l); }
    return l <= a ? T : V.madd(root, d, (b - (b - a) * Math.exp(-(l - a) / (b - a))) / l); };
  const ellOut = (bone, q) => { const d = bone.dof, p = RIG().quatToParams(bone, q), A = p[0] > 0 ? d.a[3] : -d.a[2], B = p[1] > 0 ? d.b[3] : -d.b[2];
    return (A > 0 ? (p[0] / A) ** 2 : 0) + (B > 0 ? (p[1] / B) ** 2 : 0); };
  const blendJ = (bone, a, b, t) => { const R = RIG(), pa = R.clampParams(bone, R.quatToParams(bone, a)), pb = R.clampParams(bone, R.quatToParams(bone, b));
    return R.paramsToQuat(bone, pa.map((v, i) => v + (pb[i] - v) * t)); };
  const mjV = u => u <= 0 || u >= 1 ? 0 : u - 6 * u * u * u + 8 * u * u * u * u - 3 * u * u * u * u * u;
  const TIP_F = [20.3, -6.7, 0], HEEL_F = [-6, -6.7, 0];   // the shoe tip and the heel in the foot's frame (cm)
  function slopeStart(rig, st, inp) {
    const R = RIG(), S = rig.S, pp = inp.prevPose;
    for (const k in st) delete st[k];
    st.t = 0; st.prop = {}; st.from = null; st.feet0 = null;
    st.v = inp.v != null ? inp.v : null;   // (m/s: the speed she comes with - the cycle's length from the first frame)
    if (!pp || !pp.root || inp.prevX == null) return;
    const fo = { cheat: inp.cheat }, r = R.fk(rig, pp, fo);
    st.from = { q: {}, j: {}, rel: [pp.root[0] - inp.prevX, pp.root[1] - inp.prevY, pp.root[2]] };
    // (the pelvis's speed, world: the trunk's wait starts from it)
    const p2 = inp.prev2;
    st.from.vel = p2 && p2.pose && p2.pose.root && p2.dt > 0 ? [(pp.root[0] - p2.pose.root[0]) / p2.dt, (pp.root[1] - p2.pose.root[1]) / p2.dt, 0] : [0, 0, 0];
    for (const id of SLOPE_IDS) {
      st.from.q[id] = pp.q && pp.q[id] ? pp.q[id].slice() : R.clampQuat(rig.by[id], R.paramsToQuat(rig.by[id], (pp.j && pp.j[id]) || [0, 0, 0]));
      st.from.j[id] = pp.q && pp.q[id] ? R.quatToParams(rig.by[id], pp.q[id]) : ((pp.j && pp.j[id]) || [0, 0, 0]).slice();
    }
    // the feet: where the last pose had the shoe tips, their pitch, their speed (from the frame before), and the gait's
    // phase and stances when it was the gait
    const side = Math.cos((pp.yaw || 0) * Math.PI / 180) >= 0 ? 1 : -1, r2 = inp.prev2 && inp.prev2.pose ? R.fk(rig, inp.prev2.pose, fo) : null;
    const G = inp.gait && inp.gait.feet ? inp.gait : null;
    st.phi = G ? G.phase || 0 : 0;
    st.feet0 = {};
    for (const s of ['R', 'L']) {
      const tip = r.points['tip_' + s].slice(), v = Q.rotate(r.by['foot_' + s].R, [1, 0, 0]);
      const pitch = Math.atan2(-v[1], v[0] * side) * 180 / Math.PI;
      let vel = [0, 0, 0];
      if (r2 && inp.prev2.dt > 0) vel = V.scale(V.sub(tip, r2.points['tip_' + s]), 1 / inp.prev2.dt);
      const gf = G && G.feet[s];
      const tq = pp.q && pp.q['toes_' + s] ? R.quatToParams(rig.by['toes_' + s], pp.q['toes_' + s]) : (pp.j && pp.j['toes_' + s]) || [0, 0, 0];
      st.feet0[s] = { tip, pitch, vel, stance: gf ? !!gf.stance : true, kDir: V.norm(V.sub(r.by['thigh_' + s].e, r.by['thigh_' + s].p)), toe: tq[0], ank: r.by['shank_' + s].e.slice() };
    }
  }
  function slope(rig, st, inp) {
    const R = RIG(), S = rig.S, C = SLOPE, yaw = inp.yaw || 0, fo = { cheat: inp.cheat }, base = inp.base || R.POSES.stand, side = inp.side || 1;
    const dt = inp.dt || 0, d2r = Math.PI / 180, x = inp.x, y = inp.y;
    st.t = (st.t || 0) + dt;
    // THE SURFACE: the true one (the feet) and the smoothed one (the body), one query per world unit per frame
    // (sampled every 1/8 unit, linear between - rounded to the nearest sample, a hand moving along a 65 deg slope stepped
    // 1 cm every third frame at 1/10 x, 4300 m/s^2 - 2026-12-16)
    const cache = new Map();
    const sfq = k => { if (cache.has(k)) return cache.get(k); let g = inp.surface ? inp.surface(k, y) : null; if (g == null || !isFinite(g)) g = null; cache.set(k, g); return g; };
    const sf = xx => { const u = xx * 8, k0 = Math.floor(u), f = u - k0, a = sfq(k0 / 8); if (f < 1e-9) return a;
      const b = sfq((k0 + 1) / 8); return a == null ? (f >= 0.5 ? b : null) : b == null ? (f < 0.5 ? a : null) : a + (b - a) * f; };
    const sfY = xx => { const g = sf(xx); return g == null ? y : g; };
    const sig = C.sigma, H = xx => { let a = 0, w = 0;
      for (let i = Math.ceil(xx - 3 * sig), i1 = Math.floor(xx + 3 * sig); i <= i1; i++) { const g = sf(i); if (g == null) continue; const k = Math.exp(-0.5 * ((i - xx) / sig) ** 2); a += k * g; w += k; }
      return w > 0 ? a / w : y; };
    const angAt = xx => Math.max(-20, Math.min(80, Math.atan2(-(H(xx + 1) - H(xx - 1)) * side, 2) / d2r));
    const frame = a => ({ tU: [side * Math.cos(a * d2r), -Math.sin(a * d2r), 0], nU: [-side * Math.sin(a * d2r), -Math.cos(a * d2r), 0] });
    const ang = angAt(x), aP = Math.max(0, ang), { tU, nU } = frame(ang), B = [x, H(x), 0];
    // SPEED and PHASE: the distance along the smoothed surface (cm)
    const ds = st.B0 ? V.len(V.sub(B, st.B0)) / S * (V.dot(V.sub(B, st.B0), tU) >= 0 ? 1 : -1) : 0;
    st.B0 = B;
    const vNow = dt > 0 ? Math.abs(ds) / 100 / dt : 0;
    st.v = st.v == null ? vNow : st.v + (vNow - st.v) * (1 - Math.exp(-dt / 0.08));
    // (the physics' clock - inp.cyc, the climb's rhythm: the phase runs on in time and the body's speed follows the
    // limbs; ahead(phi, dp) the share of the cycle's length the body covers over dp of phase from phi. Without it the
    // phase follows the distance and the body covers the cycle evenly)
    const cyc = inp.cyc || null, v = cyc ? cyc.v : st.v, mv = smooth(v / 0.4);
    const Lc = cyc ? cyc.Lc : lerpTab(C.cycle, v), ahead = cyc ? cyc.ahead : (a, dp) => dp;
    let duty = cyc ? cyc.duty : Math.min(lerpTab(C.duty, v), C.stanceMax / Lc);
    // (the walk in it: kA, by the angle under the body)
    const kA = smooth((aP - C.walkA[0]) / (C.walkA[1] - C.walkA[0])); st.kA = kA; st.aP = aP;
    // (a stance covers at most stanceMax cm: the legs' room on the slope - the walk's covers its own)
    if (cyc && ahead(0, duty) * Lc > C.stanceMax) duty += (cyc.phaseAt(C.stanceMax / Lc) - duty) * kA;
    const Dst = ahead(0, duty) * Lc;
    st.phi = cyc ? cyc.phi : ((st.phi || 0) + Math.abs(ds) / Lc) % 1;
    const phi = st.phi;
    // THE POSE OF THE TRUNK
    const j = JSON.parse(JSON.stringify(base)), add = (id, i, a) => { const q = j[id] = (j[id] || [0, 0, 0]).slice(); q[i] += a; };
    const Lean = lerpTab(C.trunk, aP), kE = st.from ? smooth(st.t / C.enterT) : 1;
    add('pelvis', 0, 0.45 * Lean); add('spine1', 0, 0.2 * Lean); add('spine2', 0, 0.2 * Lean); add('spine3', 0, 0.15 * Lean);
    add('neck', 0, -0.55 * Lean); add('head', 0, -0.2 * Lean);
    // THE WHOLE BODY (C.body): per segment up the chain k lags later - the push (the rhythm's, else a step's cosine), the
    // weight over the right foot (+1 in its mid-stance, -1 in the left's), the pelvis's turn (+: the right hip forward,
    // most at the right foot's touchdown), the bat hand's reach (its swing's bell, last frame's)
    const Bd = C.body, push = q => cyc && cyc.push ? cyc.push(q) : Math.cos(2 * Math.PI * (2 * q - 0.45));
    const wR = q => Math.cos(2 * Math.PI * (q - duty / 2)), turn = q => Math.cos(2 * Math.PI * q);
    const reachK = st.hand && !st.hand.stance ? mjB(st.hand.u) * (st.kStab || 0) : 0;
    // (and the empty left hand's: the other way - the two hands' reaches alternate, as a crawl's)
    const reachL = st.palm && !st.palm.stance ? mjB(st.palm.u) * (st.kStab || 0) : 0;
    const segs = [['pelvis', 0.2, 1, 1, 0], ['spine1', 0.35, 0.4, 0, 1], ['spine2', 0.3, 0.35, -0.5, 2], ['spine3', 0.15, 0.25, -0.5, 3]];
    let sagSum = 0, latSum = 0, twSum = 0;
    for (const [id, kS, kL, kT, n] of segs) {
      const q = phi - n * Bd.lag;
      const sg = -Bd.sag * mv * kS * push(q); add(id, 0, sg); sagSum += sg;
      if (id === 'pelvis') { add(id, 1, -Bd.obl * mv * wR(q)); add(id, 2, Bd.yaw * mv * turn(q)); continue; }
      const lt = Bd.lat * mv * kL * wR(q); add(id, 1, lt); latSum += lt;
      const tw = kT * Bd.chest * mv * turn(q) + (n >= 2 ? 0.5 * Bd.reach * (reachK - reachL) : 0); add(id, 2, tw); twSum += tw;
    }
    // (the right shoulder up and forward with the reach - the left with the palm's; the eyes up the slope: the neck and
    // the head take the trunk's pump, side bend and twist back)
    add('clavicle_R', 0, Bd.clav[0] * reachK); add('clavicle_R', 1, Bd.clav[1] * reachK);
    add('clavicle_L', 0, Bd.clav[0] * reachL); add('clavicle_L', 1, Bd.clav[1] * reachL);
    // (and into the slope with the stab, Bd.stab deg x kStab (last frame's): standing up on it her right shoulder was
    // 67-84 cm off the slope at 45-60 deg, the knob reaches 69 - the planted knob was dragged in the air at the arm's
    // full stretch, 9-18 cm a plant (the user, 2026-12-15). The spine only: the pelvis's tilt is the legs' room)
    { const kS = Bd.stab * Math.max(0, Math.min(1, st.kStab || 0));
      add('spine1', 0, 0.35 * kS); add('spine2', 0, 0.35 * kS); add('spine3', 0, 0.3 * kS); add('neck', 0, -0.5 * kS); add('head', 0, -0.2 * kS); }
    add('neck', 0, -0.6 * Bd.gaze * sagSum); add('head', 0, -0.4 * Bd.gaze * sagSum);
    add('neck', 1, -Bd.gaze * latSum); add('neck', 2, -0.6 * Bd.gaze * twSum); add('head', 2, -0.4 * Bd.gaze * twSum);
    st.latDeg = latSum;
    // the arms swing with the legs, forward toward the slope as it steepens
    const am = lerpTab(C.arm, aP), aa = lerpTab(C.armA, aP) * mv, el = lerpTab(C.elbow, aP);
    for (const s of ['R', 'L']) { const c = Math.cos(2 * Math.PI * (phi + (s === 'R' ? 0.5 : 0)));
      j['upperarm_' + s] = [am + aa * c, 12, 0]; j['forearm_' + s] = [el + 8 * mv * c, 0, (base['forearm_' + s] || [0, 0, 0])[2]]; }
    // (the walk's below them - kA -: the gait's swing at the walk's speed, loaded as the hands are (armShare) -
    // the climb's elbow 90 deg stood the bat up at the chest within a step onto the slope)
    if (kA < 1) { const W = gaitCycle(rig, cyc ? cyc.Lc * cyc.f / 100 : v);
      for (const s of ['R', 'L']) { const c = Math.cos(2 * Math.PI * (phi + (s === 'R' ? 0.5 : 0))), k = armShare(rig, s, 0);
        const ua = base['upperarm_' + s] || [0, 0, 0], fa = base['forearm_' + s] || [0, 0, 0];
        const wU = [ua[0] + W.armMean + k * W.armA * c, ua[1], ua[2]], wF = [W.el + k * W.elAmp * c, fa[1], fa[2]];
        j['upperarm_' + s] = wU.map((q, i) => q + (j['upperarm_' + s][i] - q) * kA); j['forearm_' + s] = wF.map((q, i) => q + (j['forearm_' + s][i] - q) * kA); } }
    if (kE < 1) for (const id of TRUNK_IDS) { const a = st.from.j[id], b = j[id] || [0, 0, 0]; j[id] = a.map((q, i) => q + (b[i] - q) * kE); }
    const pose = { j, q: {}, yaw, root: [0, 0, 0] };
    const gk = inp.gripK ? gripStep(inp.gripK, 0, dt) : 0;
    pose.gripK = gk; if (gk > 0) pose.grip = batGrip(rig, gk);
    // THE PELVIS on the smoothed surface: off it by hip(angle) (+ a rise once a step, + what the knees need)
    const tpl = R.ground(rig, { j: base, yaw }, x, y, fo), tplR = R.fk(rig, tpl, fo), Rw = tplR.Rw;
    const hip0 = (y - tpl.root[1]) / S;   // the standing hip height (cm)
    const h = lerpTab(C.hip, aP) * hip0;
    const bob = lerpTab(C.bob, v) * mv * (0.5 - (kA - 0.5) * Math.cos(4 * Math.PI * (phi - duty / 2)));
    st.lift = st.lift || 0; st.liftV = st.liftV || 0;
    // (and over the standing foot, sideways: the right is -z facing right)
    const shiftZ = Bd.shift * mv * wR(phi) * (Math.cos(yaw * d2r) >= 0 ? -1 : 1) * S;
    const rootAt = lift => { const p = V.madd(B, nU, (h + bob + lift) * S); p[2] = tpl.root[2] + shiftZ; return p; };
    pose.root = rootAt(st.lift);
    // (the entry: the last pose's pelvis carried in over enterT - or, on an axis where it was ahead (up the slope's
    // way) or higher than the slope's own place, waiting there: C.waitT, C.waitK)
    if (st.from && !st.entered) {
      const P0 = V.add([x, y, 0], st.from.rel); st.carry = V.sub(P0, pose.root); st.entered = true;
      st.wait = { p0: P0, b0: V.scale(nU, bob * S), v0: st.from.vel || [0, 0, 0], ax: st.carry[0] * side > 0, ay: st.carry[1] < 0, t: 0 };
      if (st.wait.ax) st.carry[0] = 0; if (st.wait.ay) st.carry[1] = 0;
    }
    if (st.wait) st.wait.t += dt;
    const carryK = st.carry ? 1 - kE : 0;
    const placeRoot = () => { const T = pose.root.slice();
      if (st.carry) { pose.root = V.madd(T, st.carry, carryK); pose.root[2] = tpl.root[2] + st.carry[2] * carryK; }
      const W = st.wait; if (!W || !(W.ax || W.ay)) return;
      const e = 1 - Math.exp(-W.t / C.waitT), kx = C.waitK[0] * S, ky = C.waitK[1] * S;
      const sm = (a, b, k) => { const hh = Math.max(0, k - Math.abs(a - b)) / k; return Math.max(a, b) + hh * hh * k / 4; };
      // (never ahead of the box: from a run it coasted on half a metre, ahead of the box and into the slope)
      const sn = (a, b, k) => -sm(-a, -b, k);
      // (the bob goes on through the wait - the walk's, its pelvis highest in mid-stance: held there, the planted leg
      // could not reach its foot as the body went on, and the foot left at once, both in the air - the wait is the
      // trend's: its place and the slope's without their bobs, W.b0 and bV)
      const bV = V.scale(nU, bob * S), b0 = W.b0 || [0, 0, 0], Tn = V.sub(T, bV);
      const Hx = side * sn(side * (W.p0[0] - b0[0] + W.v0[0] * C.waitT * e), side * (x - bV[0]), 3 * S), Hy = W.p0[1] - b0[1] + W.v0[1] * C.waitT * e + (W.drop || 0);
      // (let go once the slope's place is past the band: the soft maximum is then the slope's place)
      if (W.ax) { pose.root[0] = side * sm(side * Hx, side * Tn[0], kx) + bV[0]; if ((Tn[0] - Hx) * side > kx) W.ax = false; }
      if (W.ay) { pose.root[1] = -sm(-Hy, -Tn[1], ky) + bV[1]; if (Hy - Tn[1] > ky) W.ay = false; }
      // (the soft maximum's own excess at the entry - 0.45 cm where the slope's place was 5 cm off: the pelvis stepped
      // up, a nearly straight knee bent by 9 deg less, 3.4 cm in the first frame -: carried away over the entry)
      if (!W.res) W.res = [W.p0[0] - pose.root[0], W.p0[1] - pose.root[1]];
      pose.root[0] += W.res[0] * (1 - kE); pose.root[1] += W.res[1] * (1 - kE); };
    placeRoot();
    let r = R.fk(rig, pose, fo);
    // THE FEET
    const fb = { R: rig.by.foot_R, L: rig.by.foot_L }, legLen = (V.len(rig.by.shank_R.at) + V.len(rig.by.shank_R.to)) * S;
    const tipOf = (Rf, ank) => V.madd(ank, Q.rotate(Rf, TIP_F), S), ankOf = (Rf, tip) => V.madd(tip, Q.rotate(Rf, TIP_F), -S);
    // (a foot's own toes - C.toeT: its shoe tip in the foot's frame with them, its leg solved to it)
    const toeOf = s => { const f = st.f && st.f[s]; return f && f.toe0 ? f.toe0 * (1 - smooth(st.t / C.toeT)) : 0; };
    const tipFOf = s => { const a = toeOf(s); if (Math.abs(a) < 0.01) return TIP_F;
      const tp = rig.desc.points.tip[1], tP = s === 'L' ? [tp[0], tp[1], -tp[2]] : tp, d = V.sub(Q.rotate(R.paramsToQuat(rig.by['toes_' + s], [a, 0, 0]), tP), tP);
      return [TIP_F[0] + d[0], TIP_F[1] + d[1], 0]; };
    const tipOfS = (s, Rf, ank) => V.madd(ank, Q.rotate(Rf, tipFOf(s)), S), ankOfS = (s, Rf, tip) => V.madd(tip, Q.rotate(Rf, tipFOf(s)), -S);
    // (the drawn ankle against the one this foot's tip and pitch give here - the last pose's foot also turned to the
    // side, 6 deg: the planted ankle rose 1 cm and the knee bent 9 deg in a frame -, gone over the entry, kE)
    const ankOffOf = s => { const f = st.f && st.f[s]; if (!f || !f.ank0 || kE >= 1) return null;
      if (!f.aOff) f.aOff = V.sub(f.ank0, ankOfS(s, Rpitch(f.P0 != null ? f.P0 : f.pitch), f.T0 || f.tip));
      return V.scale(f.aOff, 1 - kE); };
    const Rpitch = p => Q.mul(Rw, Q.rotZ(p * d2r));
    const pitchAt = a => lerpTab(C.pitch, Math.max(0, a));
    // (the knee's pole: square to the hip-ankle line in the body's side plane, on its front side - the knee bends one way
    // whatever the leg points to: forward of a leg hanging down, up from a leg reaching up the slope; a fixed pole flips
    // the knee where the leg comes to point along it)
    const fwdW = Q.rotate(Rw, [1, 0, 0]), upW = Q.rotate(Rw, [0, 1, 0]);
    const kneePoleFor = (hipP, ank) => { const dd = V.sub(ank, hipP), dx = V.dot(dd, fwdW), dy = V.dot(dd, upW); return V.norm(V.add(V.scale(fwdW, -dy), V.scale(upW, dx))); };
    // THE LEG'S ROOM on a plane of angle a through B0 from a hip at Hp: [lo, hi] cm along it - the lowest place down
    // the slope the planted shoe tip can be (the leg's reach, the hip's extension) and the highest (the knee's and the
    // hip's flexion); the pelvis's axes from this frame
    const Tl = V.len(rig.by.shank_R.at), Sl = V.len(rig.by.shank_R.to), fwP = Q.rotate(r.by.pelvis.R, [1, 0, 0]), dnP = Q.rotate(r.by.pelvis.R, [0, -1, 0]);
    // (legAt: -1 the shoe tip T too far down - out of reach, the hip extended -, 1 too far up - the knee, the hip
    // flexed, the shank tipped back -, 0 in the room)
    // (swing: only the hip's flexion counts - a moving foot may be under the buttock, the knee folded, the shank back)
    const legAt = (Hp, T, Rf, swing) => { const vv = V.scale(V.sub(ankOf(Rf, T), Hp), 1 / S), d = V.len(vv);
        const th = Math.atan2(V.dot(vv, fwP), V.dot(vv, dnP)) / d2r;
        if (swing) { const cA = (Tl * Tl + d * d - Sl * Sl) / (2 * Tl * Math.max(1e-6, d)), al = d >= Tl + Sl ? 0 : Math.acos(Math.max(-1, Math.min(1, cA))) / d2r; return th + al > C.flexSwing ? 1 : 0; }
        if (d > C.reach * (Tl + Sl) || -th > C.ext) return -1;
        const cK = (Tl * Tl + Sl * Sl - d * d) / (2 * Tl * Sl), knee = 180 - Math.acos(Math.max(-1, Math.min(1, cK))) / d2r;
        const cA = (Tl * Tl + d * d - Sl * Sl) / (2 * Tl * Math.max(1e-6, d)), al = Math.acos(Math.max(-1, Math.min(1, cA))) / d2r;
        // (the shank's tilt: the leg's line from the world vertical, the thigh al ahead of it, the shank behind)
        const lineV = Math.atan2(V.dot(vv, fwdW), -V.dot(vv, upW)) / d2r, shankBack = -(lineV - (knee - al));
        return knee > C.knee2 || th + al > C.flex || shankBack > C.shank ? 1 : 0; };
    const room = (Hp, B0, a, fr) => { const Rf = Rpitch(pitchAt(a)), at = m => legAt(Hp, V.madd(B0, fr.tU, m * S), Rf);
      let lo = null, hi = null, prev = -1;
      for (let m = -150; m <= 80; m += 4) { const k = at(m); if (lo == null && k === 0) lo = m; if (lo != null && k === 1 && prev === 0) { hi = m; break; } prev = k; }
      if (lo == null) return { lo: -40, hi: -40 };
      if (hi == null) hi = 80;
      let a0 = lo - 4, a1 = lo; for (let k = 0; k < 7; k++) { const mm = (a0 + a1) / 2; if (at(mm) === 0) a1 = mm; else a0 = mm; } lo = a1;
      a0 = hi - 4; a1 = hi; for (let k = 0; k < 7; k++) { const mm = (a0 + a1) / 2; if (at(mm) === 0) a0 = mm; else a1 = mm; } hi = a0;
      return { lo, hi }; };
    const dfLim = fb.R.dof.a[3] - 2, pfLim = fb.R.dof.a[2] + 2;
    // (soft reach: an ankle nearer the leg's length than C.soft cm comes in smoothly, toward 0.995 of it - the knee
    // straightens gradually instead of snapping straight when a target goes out of reach; Nicholas's soft IK)
    // (and one nearer the hip than the knee's flexion allows - 138 of its 142 deg - goes out to it the same way: the
    // gait's swing handed over folded at the buttocks, 10 cm from the hip; the IK folded past the knee's range, and the
    // range's clamp (fk) moved the knee 30 cm in a frame)
    const dIn = Math.sqrt(Tl * Tl + Sl * Sl + 2 * Tl * Sl * Math.cos(138 * d2r)) * S;
    // (it comes in over the entry, kE: the gait's planted leg is nearly straight in mid-stance - softened at once, its
    // ankle rose 3 cm and the knee bent 22 deg in a frame)
    const swR = (C.softWalk + (C.soft - C.softWalk) * kA) * S;
    const softReach0 = (hipP, ank) => { const dd = V.sub(ank, hipP), d = V.len(dd), sw = swR, d0 = legLen * 0.995 - sw, d1 = dIn + sw;
      if (d < d1) { const dn = d > 1e-3 * S ? dd : V.scale(upW, -1); return V.madd(hipP, dn, (d1 - sw * (1 - Math.exp(-(d1 - d) / sw))) / Math.max(1e-3 * S, d > 1e-3 * S ? d : 1)); }
      return d <= d0 ? ank : V.madd(hipP, dd, (d0 + sw * (1 - Math.exp(-(d - d0) / sw))) / d); };
    const softReach = (hipP, ank) => kE >= 1 ? softReach0(hipP, ank) : V.lerp(ank, softReach0(hipP, ank), kE);
    // a leg to its shoe tip at a pitch (world, toes up): the IK; the ankle's limits lower or raise the pitch (the
    // heel up, about the tip) -> { qU, qL, qF, pitch, ank, knee }
    // (a planted foot keeps its tip: the heel rises about it - at most to minPitch; a moving one keeps its ankle on the
    // path and its foot turns as far toward the pitch as the ankle goes: no feedback from the foot to the leg)
    // (a leg folded to its limit - the gait's swing foot handed over at the buttocks in a run, the ankle 4 cm from the
    // hip - has no hip-ankle line to be square to: the knee keeps the side it had, the last frame's, f.kDir, blended
    // into the square pole as the leg opens from 0.3 to 0.6 of its length; else the knee swung about the hip by 12 cm a
    // frame, seen slowed down)
    const poleOf = (s, Hp, ank) => { const pl = kneePoleFor(Hp, ank), kd = st.f[s] && st.f[s].kDir;
      if (!kd) return pl;
      const w = smooth((V.len(V.sub(ank, Hp)) / legLen - 0.3) / 0.3); return w >= 1 ? pl : V.norm(V.lerp(kd, pl, w)); };
    const legTo = (s, tip, p0, planted) => { let p = p0, out = null;
      const aO = ankOffOf(s), ank0 = aO ? V.add(ankOfS(s, Rpitch(p0), tip), aO) : ankOfS(s, Rpitch(p0), tip);
      // (the planted foot's pitch found by a relaxed iteration - three plain steps did not settle where the shank turns
      // with the pitch, and the pitch swapped by 18 deg frame to frame; what is left over the ankle turns, as a moving one)
      let a = 0;
      for (let it = 0; it < (planted ? 8 : 1); it++) {
        const Rf = Rpitch(p), Hp = r.by['thigh_' + s].p, aT = softReach(Hp, planted ? (aO ? V.add(ankOfS(s, Rf, tip), aO) : ankOfS(s, Rf, tip)) : ank0), tb = rig.by['thigh_' + s], sb = rig.by['shank_' + s];
        const P0 = poleOf(s, Hp, aT), two = pl => IK().twoBone(rig, r, 'thigh_' + s, 'shank_' + s, aT, pl, 1);
        let ik = two(P0);
        // (the hip's swing is an ellipse - its flexion and its abduction together, R.clampParams: deep in a step the knee
        // went out to the side past it - the last frame's knee kept in the pole - and the fk drew the foot 14 cm short of
        // where it was solved to; planted, it slid onto its hold. The knee turned in toward the leg's plane until the
        // hip allows it)
        if (ellOut(tb, ik.qUpper) > 1) { const P1 = kneePoleFor(Hp, aT);
          for (const k of [0.25, 0.5, 0.75, 1]) { const ik2 = two(V.norm(V.lerp(P0, P1, k))); if (ellOut(tb, ik2.qUpper) < ellOut(tb, ik.qUpper)) ik = ik2; if (ellOut(tb, ik.qUpper) <= 1) break; } }
        let qU = ik.qUpper, qL = ik.qLower, knee = ik.knee, ank = ik.end;
        const reFk = () => { const RU = Q.mul(r.by.pelvis.R, qU); knee = V.madd(Hp, Q.rotate(RU, sb.at), S); ank = V.madd(knee, Q.rotate(Q.mul(RU, qL), sb.to), S); };
        // (a moving leg comes to its hip's and knee's limits softly, softJ - the fk clamps them hard: a swing waiting at
        // the hip's flexion limit jumped 14 cm frame to frame, seen slowed down)
        // (over the entry, kE: the gait's planted leg, lifting at once where the climb's cycle has it in the air, was at
        // its hip's extension - softened in its first frame, the foot moved 5 cm)
        if (!planted) { const pu = R.quatToParams(tb, qU), pk = R.quatToParams(sb, qL), kS = Math.min(1, kE), sj = (dof, q) => softJ(dof, q).map((v, i) => q[i] + (v - q[i]) * kS), su = sj(tb.dof, pu), sk = sj(sb.dof, pk);
          if (su.some((v, i) => Math.abs(v - pu[i]) > 1e-4) || sk.some((v, i) => Math.abs(v - pk[i]) > 1e-4)) {
            qU = R.paramsToQuat(tb, su); qL = R.paramsToQuat(sb, sk); reFk(); } }
        // (what is left past the limits as the fk will draw it: the foot's place as drawn - a swing lands once it got
        // there, a planted foot leaves when it cannot stay)
        { const pu = R.quatToParams(tb, qU), pk = R.quatToParams(sb, qL), cu = R.clampParams(tb, pu), ck = R.clampParams(sb, pk);
          if (cu.some((v, i) => Math.abs(v - pu[i]) > 1e-3) || ck.some((v, i) => Math.abs(v - pk[i]) > 1e-3)) { qU = R.paramsToQuat(tb, cu); qL = R.paramsToQuat(sb, ck); reFk(); } }
        const Rsh = Q.mul(Q.mul(r.by.pelvis.R, qU), qL);
        const qF = Q.mul(Q.conj(Rsh), Rf);
        a = R.quatToParams(fb[s], qF)[0];
        out = { qU, qL, qF, pitch: p, ank, knee, end: ank };
        if (!planted) break;
        const pn = Math.max(-40, a > dfLim + 0.05 ? p - (a - dfLim) : a < pfLim - 0.05 ? p + pfLim - a : p);
        if (Math.abs(pn - p) < 0.05) break;
        p += (pn - p) * (it < 2 ? 1 : 0.6);
      }
      const ac = Math.max(pfLim, Math.min(dfLim, a)); if (ac !== a) { out.qF = Q.mul(out.qF, Q.rotZ((ac - a) * d2r)); out.pitch += ac - a; }
      return out; };
    st.f = st.f || {};
    const zOf = s => tplR.points['tip_' + s][2];
    for (const s of ['R', 'L']) {
      if (st.f[s]) continue;
      const f0 = st.feet0 && st.feet0[s];
      // (no last pose: standing on the slope below the hips)
      st.f[s] = f0 ? { stance: f0.stance, tip: f0.tip.slice(), pitch: f0.pitch, p: null, T0: f0.tip.slice(), P0: f0.pitch, V0: f0.vel, u: 0, pLo: null, wrapped: false, early: false, entry: !f0.stance, kDir: f0.kDir, toe0: f0.toe || 0, ank0: f0.ank }
        : { stance: true, tip: [x + side * (s === 'R' ? -6 : 6) * S, sfY(x + side * (s === 'R' ? -6 : 6) * S), zOf(s)], pitch: pitchAt(aP), p: null, u: 0, early: false };
    }
    // where a foot leaving now would land: the body's place at its touchdown (the rest of the cycle's distance, as far
    // as the body moves), from there as low as the leg reaches plus the stance
    const target = (s, pNow) => {
      const dRem = ahead(phi, 1 - pNow) * Lc * mv, xf = x + side * dRem * Math.cos(aP * d2r) * S, af = Math.max(0, angAt(xf)), fr = frame(af), Bf = [xf, H(xf), 0];
      const Hp = V.add(V.madd(Bf, fr.nU, lerpTab(C.hip, af) * hip0 * S), V.sub(r.by['thigh_' + s].p, r.by.pelvis.p));
      const rm = room(Hp, Bf, af, fr), fS = st.f[s]; st.room = rm;  
      // (a swing taken over from the gait too: the gait's rhythm goes on - kA -, its step lands ahead as the walk's;
      // landed where its foot was at the hand-over, under the body, it stood 64 cm behind it by its lift-off and held
      // the pelvis 15 cm down, let go in 0.08 s)
      // (the walk's - kA 0 -: the stance about the hip, its touchdown walkAhead of half of it ahead of the hip across -
      // the hip is off the slope along its normal, behind its foot point there; along the slope from that point, a first
      // step landed 32 cm beyond the climb's own and the next one beside it: a squat on the heels -, within the room)
      const aC = rm.lo + 2 + Math.max(0, Math.min(Dst, rm.hi - rm.lo - 4)) + C.stanceUp * Math.max(0, rm.hi - C.topGap - rm.lo - 2 - Dst);
      const cf = Math.cos(af * d2r), aW0 = Dst / 2 + (C.walkAhead - Math.sin(af * d2r) * lerpTab(C.hip, af) * hip0) / Math.max(0.3, cf);
      const aW = Math.max(rm.lo + 2, Math.min(Math.max(rm.lo + 2, rm.hi - 2), aW0));
      const aT = aW + (aC - aW) * kA;
      let xt = xf + side * aT * Math.cos(af * d2r) * S, g = sf(xt);
      // (on the surface itself - over a slope's top it is above the slope's line, at the hip's height: then down the
      // slope until the leg has room for it, 4 cm at a time)
      { const Rf = Rpitch(pitchAt(af));
        for (let k = 0, m = aT; k < 30 && g != null && legAt(Hp, [xt, g, 0], Rf) === 1 && m > rm.lo - 40; k++) { m -= 4; xt = xf + side * m * Math.cos(af * d2r) * S; g = sf(xt); } }
      // (the toes up no more than the ground from the heel to the tip rises: over a slope's top the foot lands on the
      // level ground beyond it with the slope's pitch - its heel in the ground, the swing lifted it 9 cm)
      const pT = pitchAt(af), run = 26.3 * S * Math.cos(pT * d2r), gh = sf(xt - side * run);
      const pF = g != null && gh != null ? Math.min(pT, Math.atan2(gh - g, run) / d2r) : pT;
      return { tip: [xt, g == null ? Bf[1] - aT * Math.sin(af * d2r) * S : g, zOf(s)], pitch: pF, ang: af, fr };
    };
    const feetOut = {};
    for (const s of ['R', 'L']) {
      const f = st.f[s], p = (phi + (s === 'R' ? 0 : 0.5)) % 1, wrap = f.p != null && p < f.p - 0.5;
      f.uE0 = f.uE;   // (last frame's: legs() runs twice a frame)
      f.p = p;
      if (f.stance) {
        if (wrap) f.early = false;
        // (not while the other foot is in the air, from the walk into the climb: a swing landing late - waiting for the
        // body - and this one leaving on time had both in the air, a leap; in the climb itself - kA 1 - a foot held so was
        // let go only by its reach, 12 % of the cycle late, a jerk at the knee)
        const oth = st.f[s === 'R' ? 'L' : 'R'];
        if (!f.early && p >= duty && !wrap && mv > 0.01 && (!oth || oth.stance || kA > 0.9)) { f.stance = false; f.pLo = p; f.u = 0; f.wrapped = false; f.T0 = f.tip.slice(); f.P0 = f.pitch; f.V0 = [0, 0, 0]; }
      } else if (wrap) f.wrapped = true;
      if (!f.stance) {
        if (f.pLo == null) { f.pLo = p; f.u = 0; f.wrapped = false; }
        const uP = Math.min(1, ((f.wrapped ? p + 1 : p) - f.pLo) / Math.max(1e-6, 1 - f.pLo));
        // (a swing taken over from the last generator ends in no less than 0.12 s: its phase may be nearly over)
        f.u = Math.min(1, f.entry ? f.u + dt / 0.12 : 1, Math.max(f.u + (1 - mv) * dt / C.swingT, uP));
        // (the target is predicted anew every frame and moves on as the place the body will be at changes - over a
        // slope's top by 40 cm in a frame: the swing follows it by a critically damped spring, its x and its pitch, on
        // the surface below)
        const tg = target(s, f.wrapped ? 1 : p);
        if (f.aim == null || !(dt > 0)) f.aim = { x: tg.tip[0], vx: 0, p: tg.pitch, vp: 0 };
        else { const A = f.aim, w0 = C.aimW, e = Math.exp(-w0 * dt);
          let y0 = A.x - tg.tip[0], c = A.vx + w0 * y0; A.x = tg.tip[0] + (y0 + c * dt) * e; A.vx = (c - w0 * (y0 + c * dt)) * e;
          y0 = A.p - tg.pitch; c = A.vp + w0 * y0; A.p = tg.pitch + (y0 + c * dt) * e; A.vp = (c - w0 * (y0 + c * dt)) * e; }
        // (its height too: the surface below can step - two faces meeting)
        const gA = sf(f.aim.x), yT = gA == null ? tg.tip[1] : gA;
        if (f.aim.y == null || !(dt > 0)) { f.aim.y = yT; f.aim.vy = 0; }
        else { const A = f.aim, w0 = C.aimW, e = Math.exp(-w0 * dt), y0 = A.y - yT, c = A.vy + w0 * y0; A.y = yT + (y0 + c * dt) * e; A.vy = (c - w0 * (y0 + c * dt)) * e; }
        // (on the surface itself by the swing's end: followed, the height lagged into the ground)
        f.T1 = [f.aim.x, f.aim.y + (yT - f.aim.y) * smooth((f.u - 0.7) / 0.3), tg.tip[2]]; f.P1 = f.aim.p;
        // contact: where the swing ends - once the leg got the foot there (f.short: last frame's drawn shoe tip off its
        // path; at a slope's kink the swing's end can lie past the knee's and the hip's flexion: landed short there, the
        // planted foot slid 13-15 cm onto its hold in 4 frames), waiting for the body at most C.landWait s
        if (f.u >= 1) f.wait = (f.wait || 0) + dt;
        const short = f.short > 1.5 * S && f.wait < C.landWait;
        if (f.u >= 1 && !(f.uE < 0.999) && !(f.hOff && V.len(f.hOff) > 0.3 * S) && !short) { f.stance = true; f.tip = f.T1.slice(); f.pitch = f.P1; f.early = !f.wrapped; f.pLo = null; f.entry = false; f.aim = null; f.uE = null; f.hold = f.hOff = null; f.wait = 0; f.short = null; }
      }
    }
    // the swing's path: from T0 to T1, minimum jerk, the start's speed carried (a swing taken over), lifted along D
    const lift = C.liftWalk + (lerpTab(C.lift, v) - C.liftWalk) * kA, kick = lerpTab(C.kick, aP);
    let D = V.norm(V.lerp(nU, [-side, 0, 0], kick)); D = V.scale(D, 1 / Math.max(0.5, V.dot(D, nU)));
    // (and kept above the ground point by point - its tip and its heel - by C.clear cm in the swing's middle, none at
    // its ends: over the top of a slope the straight path would cut the edge)
    const swingAt = (f, u, p) => {
      const Tsw = Math.max(0.05, cyc ? (1 - (f.pLo || 0)) / Math.max(0.5, cyc.f) : (1 - (f.pLo || 0)) * Lc / 100 / Math.max(0.3, v));
      let P = V.add(V.lerp(f.T0, f.T1, mjS(u)), V.scale(D, lift * mjB(u) * S));
      // (its start's speed carried at most C.carry cm: the gait's swing foot comes at up to 10 m/s)
      if (f.V0) { const n = V.len(f.V0) * Tsw * 0.2; P = V.madd(P, f.V0, Tsw * mjV(u) * (n > C.carry * S ? C.carry * S / n : 1)); }
      const cl = C.clear * S * 4 * u * (1 - u), heel = V.madd(P, Q.rotate(Rpitch(p), V.sub(HEEL_F, TIP_F)), S);
      // (softly: lifted by softplus of the depth, 1.5 cm wide - lifted exactly, the foot's speed changed at once where
      // the path met a steep face, 20 cm a frame seen slowed down)
      let up = -Infinity;
      for (const q of [P, heel]) { const g = sf(q[0]); if (g != null) up = Math.max(up, q[1] - (g - cl)); }
      // (from the plain lift at the swing's start: the softplus is ln 2 x 1.5 cm at no depth - a foot on the ground rose
      // 1 cm in the swing's first frame)
      const wS = 1.5 * S, k0 = smooth(u / 0.15);
      if (up > -6 * wS) P = [P[0], P[1] - (k0 * (up > 20 * wS ? up : wS * Math.log1p(Math.exp(up / wS))) + (1 - k0) * Math.max(0, up)), P[2]];
      return P; };
    const legs = () => { let kneeIn = -Infinity;
      for (const s of ['R', 'L']) {
        const f = st.f[s];
        let tip, p;
        if (f.stance) { tip = f.tip; p = f.pitch; }
        else {
          // (no further along its path than the leg reaches from the hip now: over a slope's top the path rises to the
          // level beyond it, at the hip's height before the hip climbs there - the hip flexed past its range, the leg
          // folded over; the swing waits on its way for the body, and lands only once it got there)
          const pAt = uu => f.P0 + (f.P1 - f.P0) * mjS(uu), hipP = r.by['thigh_' + s].p;
          let u = f.u;
          const blocked = uu => legAt(hipP, swingAt(f, uu, pAt(uu)), Rpitch(pAt(uu)), true) === 1;
          // (where it stood last frame blocked too - the path moves on with its target, the point at a fixed u with it:
          // the foot stays where it stood in the world, f.hold, no step back)
          const a00 = f.uE0 != null ? Math.min(u, f.uE0) : 0;
          let held = false;
          if (u > a00 && blocked(u)) {
            if (!blocked(a00)) { let a0 = a00, a1 = u;
              for (let k = 0; k < 10; k++) { const m = (a0 + a1) / 2; if (blocked(m)) a1 = m; else a0 = m; }
              u = a0; }
            else { u = a00; held = !!f.hold; }
          }
          // (and it comes out of a wait no faster than its path allows: the wait's end moves on at most 1/swingT)
          if (f.uE0 != null && dt > 0) u = Math.min(u, f.uE0 + dt / C.swingT * 1.5);
          f.uE = u; p = pAt(u); tip = swingAt(f, u, p);
          // (out of a wait the foot goes from where it waited back onto its path by a critically damped spring)
          if (held) { f.hOff = V.sub(f.hold.tip, tip); f.hOffV = [0, 0, 0]; f.hOffP = f.hold.p - p; f.hOffPV = 0; }
          else if (f.hOff && dt > 0) { const w0 = C.holdW, e = Math.exp(-w0 * dt);
            for (let i = 0; i < 3; i++) { const y0 = f.hOff[i], c = f.hOffV[i] + w0 * y0; f.hOff[i] = (y0 + c * dt) * e; f.hOffV[i] = (c - w0 * (y0 + c * dt)) * e; }
            { const y0 = f.hOffP, c = f.hOffPV + w0 * y0; f.hOffP = (y0 + c * dt) * e; f.hOffPV = (c - w0 * (y0 + c * dt)) * e; }
            if (V.len(f.hOff) < 1e-4 && Math.abs(f.hOffP) < 1e-3) f.hOff = null; }
          if (f.hOff) { tip = V.add(tip, f.hOff); p += f.hOffP; }
          f.hold = { tip: tip.slice(), p }; }
        let L = legTo(s, tip, p, f.stance);
        // (late in a swing the foot turns over to how it will stand - its tip on the hold, the heel up as far as the
        // ankle needs: kept on its ankle to the contact the tip hung 10 cm below the hold and the knee jumped 19 cm)
        if (!f.stance && f.uE > C.anchorU) {
          const L2 = legTo(s, tip, p, true), k = smooth((f.uE - C.anchorU) / (1 - C.anchorU)), pB = L.pitch + (L2.pitch - L.pitch) * k;
          L = legTo(s, tipOfS(s, Rpitch(pB), V.lerp(L.ank, L2.ank, k)), pB, false);
        }
        if (f.stance) f.pitch = Math.min(f.pitch, L.pitch);   // (the heel risen stays up)
        else f.short = V.len(V.sub(tipOfS(s, Rpitch(L.pitch), L.ank), tip));
        { const ta = toeOf(s); pose.q['thigh_' + s] = L.qU; pose.q['shank_' + s] = L.qL; pose.q['foot_' + s] = L.qF; pose.q['toes_' + s] = Math.abs(ta) < 0.01 ? Q.id() : R.paramsToQuat(rig.by['toes_' + s], [ta, 0, 0]); }
        feetOut[s] = L; f.kDir = V.norm(V.sub(L.knee, r.by['thigh_' + s].p));
        // (a knee in the slope: how far, along its normal)
        const g = sf(L.knee[0]); if (g != null) kneeIn = Math.max(kneeIn, (8 * S - (g - L.knee[1]) * Math.cos(ang * d2r)) / S);
      }
      return kneeIn; };
    // the pelvis lifted while a knee is in the slope: a critically damped follow (no step)
    const kIn = legs();
    const liftT = Math.max(0, st.lift + (kIn > -Infinity ? kIn : -st.lift));
    if (!(dt > 0)) { st.lift = liftT; st.liftV = 0; }
    else { const w0 = 18, y0 = st.lift - liftT, c = st.liftV + w0 * y0, e = Math.exp(-w0 * dt); st.lift = liftT + (y0 + c * dt) * e; st.liftV = (c - w0 * (y0 + c * dt)) * e; }
    const root1 = pose.root.slice();
    pose.root = rootAt(st.lift); placeRoot();
    // (the walk's reach: C.walkReach - the hips as the first pass had them, moved with the pelvis since -; and wherever
    // the wait or the carry hold the pelvis above the slope's own place: the trunk waits as long as the legs hold it -
    // held up, the planted foot left and the swing's could not land, both feet in the air for half a metre)
    // (and a planted foot while the other is in the air - the only one holding her: the swing landing late, the body
    // sinks on the standing leg until it lands; let go, it left and both were in the air - f.solo, followed over 0.05 s;
    // not on the climb itself, kA 1: there the swing lands up the slope, and the pelvis sunk away from it - 31 cm)
    const held = smooth((rootAt(st.lift)[1] - pose.root[1]) / (2 * S)), wReach = Math.max(1 - kA, held);
    for (const s of ['R', 'L']) { const f = st.f[s], o = st.f[s === 'R' ? 'L' : 'R'], tg = f.stance && !o.stance ? 1 : 0;
      f.solo = f.solo == null || !(dt > 0) ? tg : f.solo + (tg - f.solo) * (1 - Math.exp(-dt / 0.05)); }
    if (wReach > 0 || st.f.R.solo > 0 || st.f.L.solo > 0) { let drop = 0; const mvR = V.sub(pose.root, root1), wD = S;
      // (a planted foot where it stands; a swing near its end - from 0.6 of it - where it lands, by how near)
      for (const s of ['R', 'L']) { const f = st.f[s], fO = feetOut[s]; if (!fO || (!f.stance && !f.T1)) continue;
        const kS = (f.stance ? 1 : smooth(((f.uE != null ? f.uE : f.u) - 0.6) / 0.4)) * Math.max(wReach, f.stance ? f.solo * Math.min(1, 2 * (1 - kA)) : 0); if (kS <= 0) continue;
        const aO = ankOffOf(s), w0 = f.stance ? ankOfS(s, Rpitch(fO.pitch), f.tip) : ankOfS(s, Rpitch(f.P1), f.T1), want = aO ? V.add(w0, aO) : w0, Hs = V.add(r.by['thigh_' + s].p, mvR);
        const dx = Math.hypot(want[0] - Hs[0], want[2] - Hs[2]), dy = want[1] - Hs[1], Ls = legLen * 0.995 - 0.7 * swR;
        if (dx < Ls) { const dr = dy - Math.sqrt(Ls * Ls - dx * dx); drop = Math.max(drop, kS * (dr > 20 * wD ? dr : wD * Math.log1p(Math.exp(dr / wD)))); } }
      // (at once down, back up over 0.08 s: a foot lifting takes its share away in a frame - the pelvis jumped up)
      drop = Math.max(drop, st.drop != null && dt > 0 ? st.drop * Math.exp(-dt / 0.08) : 0);
      // (the entry's first frame: the last pose's pelvis, the drop carried in over the entry with the rest - W.res)
      let first = false; if (st.wait && st.wait.res && !st.wait.resD) { st.wait.resD = true; st.wait.res[1] -= drop; first = true; }
      st.drop = drop; if (!first) pose.root[1] += drop; }
    else st.drop = 0;
    if (st.carry && kE >= 1) st.carry = null;
    r = R.fk(rig, pose, fo);
    legs();
    // (the trunk waits as long as the legs hold it: a swing near its end short of its hold - out of the waiting hip's
    // reach - lowers the wait at the rate of what it lacks, C.waitDrop s; held up, a swing at the slope's foot hung 9 cm
    // above its hold for landWait, landed with its knee jumping 4.5 cm and left again the next frame)
    if (st.wait && st.wait.ay && dt > 0) { let sh = 0;
      for (const s of ['R', 'L']) { const f = st.f[s]; if (!f.stance && f.short > 0) sh = Math.max(sh, f.short * smooth(((f.uE != null ? f.uE : f.u) - 0.6) / 0.4)); }
      st.wait.drop = (st.wait.drop || 0) + sh * dt / C.waitDrop; }
    // a planted foot out of the leg's reach (the body climbed on): it leaves now - before the leg would drag it (the
    // soft reach pulls an ankle out of reach in: the shoe tip off its hold more than 1.5 cm, away from the hip)
    let released = false;
    for (const s of ['R', 'L']) { const f = st.f[s]; if (!f.stance) continue;
      const Hs = r.by['thigh_' + s].p, d = V.len(V.sub(feetOut[s].ank, Hs)), ext = -R.quatToParams(rig.by['thigh_' + s], feetOut[s].qU)[0];
      // (its place with the entry's ankle offset - ankOffOf -, and the leg's full length allowed over the entry: the
      // walk's planted leg is straight in mid-stance - left out, the gait's planted foot left in the entry's first frame)
      const aO = ankOffOf(s), w0 = ankOfS(s, Rpitch(feetOut[s].pitch), f.tip), want = aO ? V.add(w0, aO) : w0, drag = V.len(V.sub(want, feetOut[s].ank)) > 1.5 * S && V.len(V.sub(want, Hs)) > d;
      // (the walk's - kA 0 -: its foot leaves at the toe-off, the hip extended to ~20 deg more than the climb lets it -
      // left out, the gait's foot near its toe-off left in the entry's first frame, 20 cm in a frame seen slowed down)
      if ((d > legLen * (0.999 + 0.001 * (1 - kE)) || ext > C.ext + 3 + 20 * (1 - kA) || drag) && mv > 0.01) { f.stance = false; f.pLo = f.p; f.u = 0; f.wrapped = false; f.T0 = f.tip.slice(); f.P0 = f.pitch; f.V0 = [0, 0, 0]; f.early = false;
        f.T1 = f.T0.slice(); f.P1 = f.P0; released = true; } }
    // (and drawn as the swing it is now, this frame: drawn as a standing foot out of reach - the gait's on its toes, its
    // heel turned down about them - its ankle was 15 cm off for a frame)
    if (released) legs();
    // THE ARMS (the user, 2026-12-14). On steep ground (kArm: from C.armOn[0] deg to [1]) the left arm carries what it
    // holds out of the slope (C.carry) or, empty, holds out for balance (C.free); on the steepest (kStab: from
    // C.stabOn[0] to [1]) the right hand stabs the bat's knob into the slope as a dagger - with the left foot, the
    // diagonal of a crawl - and an empty left hand puts its palm on the slope with the right foot (the other diagonal;
    // the user, 2026-12-16); on gentle ground the arms swing (above). The knob's and the palm's moves as the feet's
    // (handSteps).
    // (followed in time: over a slope's top the angle under the body falls from 45 to 0 deg in 0.06 s)
    const kArmT = smooth((aP - C.armOn[0]) / (C.armOn[1] - C.armOn[0]));
    if (st.kArm == null || !(dt > 0)) { st.kArm = kArmT; st.kArmV = 0; }
    else { const w0 = C.armW, e = Math.exp(-w0 * dt), y0 = st.kArm - kArmT, c = st.kArmV + w0 * y0; st.kArm = kArmT + (y0 + c * dt) * e; st.kArmV = (c - w0 * (y0 + c * dt)) * e; }
    const kArm = Math.max(0, Math.min(1, st.kArm));
    // (the stab - the right arm to the knob on the slope - only on ground of C.stabOn[1] deg or more, off again below
    // [0]: below, standing up on the slope, the knob does not reach it - the user, 2026-12-15; the left arm's carry from
    // armOn. On or off, followed in time: blended part way the knob was off its hold, dragged 6-18 cm a plant)
    if (st.stabOn == null || !(dt > 0)) st.stabOn = aP >= (C.stabOn[0] + C.stabOn[1]) / 2;
    else if (aP >= C.stabOn[1]) st.stabOn = true; else if (aP <= C.stabOn[0]) st.stabOn = false;
    const kStabT = st.stabOn ? 1 : 0;
    if (st.kStab == null || !(dt > 0)) { st.kStab = kStabT; st.kStabV = 0; }
    else { const w0 = C.armW, e = Math.exp(-w0 * dt), y0 = st.kStab - kStabT, c = st.kStabV + w0 * y0; st.kStab = kStabT + (y0 + c * dt) * e; st.kStabV = (c - w0 * (y0 + c * dt)) * e; }
    const kStab = Math.max(0, Math.min(1, st.kStab));
    const outR = r.by.upperarm_R.p[2] < r.by.upperarm_L.p[2] ? -1 : 1;   // (the right shoulder's side, z)
    const gd = gk > 0 ? batGrip(rig, gk).bat : rig.desc.props.bat.dir;
    // (THE HANDS' STEPS, the knob's and the palm's: Hd { stance, p, pLo, u, T0, wrapped, aim, c - the contact }, its
    // phase pH, its shoulder sh0 and side outS (z), wristOf(c) the wrist for a contact, armLen. The hold within reach:
    // the wrist no more than handReach of the arm's length from the shoulder - pulled back toward the shoulder 2 cm at a
    // time until it is, with the shoulder where it will be at the touchdown, moved on with the body. It leaves the slope
    // as the shoulder goes out of its reach - before the arm would drag it, as the feet - and as the stab ends)
    const handSteps = (Hd, pH, sh0, outS, wristOf, armLen) => {
      const wrapH = Hd.p != null && pH < Hd.p - 0.5; Hd.p = pH;
      const handTarget = pNow => { const dRem = ahead(phi, 1 - pNow) * Lc * mv, xf = x + side * dRem * Math.cos(aP * d2r) * S, af = Math.max(0, angAt(xf)), Bf = [xf, H(xf), 0];
        const sA = V.dot(V.sub(sh0, B), tU) / S, Sp = V.add(sh0, V.sub(Bf, B));
        const at = a => { const xt = xf + side * a * Math.cos(af * d2r) * S, g = sf(xt); return [xt, g == null ? Bf[1] - a * Math.sin(af * d2r) * S : g, sh0[2] + outS * C.handOut * S]; };
        let a = sA + C.hand + Dst / 2, K = at(a), best = null;
        for (let k = 0; k < 40; k++) { const d = V.len(V.sub(wristOf(K), Sp)); if (!best || d < best.d) best = { d, K };
          if (d <= C.handReach * armLen) { best = { d, K }; break; } a -= 2; K = at(a); }
        return best.K; };
      const overReach = (K, f) => V.len(V.sub(wristOf(K), sh0)) > f * armLen;
      if (Hd.stance) {
        if ((pH >= duty && !wrapH || overReach(Hd.c, 0.96)) && mv > 0.01 || !st.stabOn) { Hd.stance = false; Hd.pLo = pH; Hd.u = 0; Hd.wrapped = false; Hd.T0 = Hd.c.slice(); } }
      else if (wrapH) Hd.wrapped = true;
      if (!Hd.stance) {
        if (Hd.pLo == null) { Hd.pLo = pH; Hd.u = 0; Hd.wrapped = false; }
        const uP = Math.min(1, ((Hd.wrapped ? pH + 1 : pH) - Hd.pLo) / Math.max(1e-6, 1 - Hd.pLo));
        Hd.u = Math.min(1, Math.max(Hd.u + (1 - mv) * dt / C.swingT, uP));
        const tg = handTarget(Hd.wrapped ? 1 : pH);
        if (Hd.aim == null || !(dt > 0)) Hd.aim = { p: tg.slice(), v: [0, 0, 0] };
        else for (let i = 0; i < 3; i++) { const w0 = C.aimW, e = Math.exp(-w0 * dt), y0 = Hd.aim.p[i] - tg[i], c = Hd.aim.v[i] + w0 * y0; Hd.aim.p[i] = tg[i] + (y0 + c * dt) * e; Hd.aim.v[i] = (c - w0 * (y0 + c * dt)) * e; }
        // (on its way: off the slope by the bell, and never in it - only at the end the knob digs in)
        let P = V.add(V.lerp(Hd.T0, Hd.aim.p, mjS(Hd.u)), V.scale(nU, C.handLift * mjB(Hd.u) * S));
        const g = sf(P[0]); if (g != null && P[1] > g) P = [P[0], g, P[2]];
        Hd.c = P;
        if (Hd.u >= 1 && (Hd.wrapped || mv <= 0.01) && !overReach(P, C.handReach + 0.02) && kStab > 0.95) { Hd.stance = true; Hd.pLo = null; Hd.aim = null; Hd.c = P.slice(); }
      }
    };
    {
      const Hd = st.hand || (st.hand = { stance: false, p: null, pLo: null, u: 0, T0: r.props.bat ? r.props.bat.start.slice() : r.by.hand_R.e.slice(), wrapped: false, aim: null });
      // (the knob's wrist: the knob dug in, + the fist's offset from it)
      handSteps(Hd, (phi + 0.5 + C.handLead + 1) % 1, r.by.upperarm_R.p, outR, K => V.add(V.madd(K, nU, -C.stab.dig * S), st.stabOff || V.scale(nU, 10 * S)),
        (V.len(rig.by.upperarm_R.to) + V.len(rig.by.forearm_R.to)) * S);
      Hd.knob = Hd.c;
      Hd.knobT = V.madd(Hd.knob, nU, -C.stab.dig * smooth(Hd.stance ? 1 : (Hd.u - 0.8) / 0.2) * S);
    }
    // (an empty left hand's palm: its wrist over it, down the slope from its middle - C.palm)
    const palmFree = !R.held(rig.desc, 'hand_L'), wristOfPalm = K => V.add(V.madd(K, nU, C.palm.up * S), V.scale(tU, -C.palm.back * S));
    if (palmFree) {
      const Hp = st.palm || (st.palm = { stance: false, p: null, pLo: null, u: 0, T0: r.by.hand_L.e.slice(), wrapped: false, aim: null });
      handSteps(Hp, (phi + C.handLead + 1) % 1, r.by.upperarm_L.p, -outR, wristOfPalm, (V.len(rig.by.upperarm_L.to) + V.len(rig.by.forearm_L.to)) * S);
    }
    // the right arm to the knob: the fist up the handle from it, the bat out of the slope along C.stab.dir (along it,
    // out of it, sideways); the wrist's flexion and deviation and the forearm's twist by coordinate descent from the
    // last frame's, within the joints' ranges and C.stab.rate deg/s (as the first climb's, 2026-12-14)
    const qSw = {};
    for (const sd of ['R', 'L']) for (const b of ['upperarm_', 'forearm_', 'hand_']) { const id = b + sd; qSw[id] = R.clampQuat(rig.by[id], R.paramsToQuat(rig.by[id], j[id] || [0, 0, 0])); }
    if (kArm > 0 || kStab > 0) {
      if (kStab > 0) {
      const knobT = st.hand.knobT;
      const stabD = V.norm([tU[0] * C.stab.dir[0] + nU[0] * C.stab.dir[1], tU[1] * C.stab.dir[0] + nU[1] * C.stab.dir[1], outR * C.stab.dir[2]]);
      const pr = rig.desc.props.bat, hb = rig.by.hand_R, fbR = rig.by.forearm_R;
      st.stabOff = st.stabOff || V.scale(stabD, (pr.gripAt + 6) * S);
      st.elbow = st.elbow || {};
      const memoR = st.elbow.R = st.elbow.R || {}; memoR.free = !st.hand.stance;
      const depthA = (pt, rad) => { const g = sf(pt[0]); return g == null ? -Infinity : rad - (g - pt[1]) / S * Math.cos(aP * d2r); };
      const h0 = (j.hand_R || [0, 0, 0]).slice(), hd = hb.dof, fd = fbR.dof;
      const a0 = st.batA ? Object.assign({}, st.batA) : null, lim = a0 && dt > 0 ? C.stab.rate * dt : 180;
      let fqIK = null;
      const solveBat = () => {
        const ra = R.fk(rig, pose, fo), ua = ra.by.upperarm_R;
        fqIK = pose.q[fbR.id] || fqIK;
        const f0 = R.quatToParams(fbR, fqIK); delete pose.q[fbR.id];
        const ref = a0 || { f: h0[0], d: h0[1], w: f0[2] };
        const box = { f: [Math.max(hd.a[2], ref.f - lim), Math.min(hd.a[3], ref.f + lim)], d: [Math.max(hd.b[2], ref.d - lim), Math.min(hd.b[3], ref.d + lim)],
          w: [Math.max(fd.t[1], ref.w - lim), Math.min(fd.t[2], ref.w + lim)] };
        const cost = a => { const Rf = Q.mul(ua.R, R.clampQuat(fbR, R.paramsToQuat(fbR, [f0[0], f0[1], a.w])));
          const Rh = Q.mul(Rf, R.clampQuat(hb, R.paramsToQuat(hb, [a.f, a.d, h0[2]])));
          return 1 - V.dot(V.norm(Q.rotate(Rh, gd)), stabD) + 4e-6 * ((a.f - ref.f) ** 2 + (a.d - ref.d) ** 2 + (a.w - ref.w) ** 2); };
        const a = Object.assign({}, st.batA || ref);
        descend(a, box, cost);
        st.batA = a;
        pose.j.hand_R = [a.f, a.d, h0[2]]; pose.j[fbR.id] = [f0[0], f0[1], a.w];
      };
      const armLen = (V.len(rig.by.upperarm_R.to) + V.len(rig.by.forearm_R.to)) * S;
      const wristAt = {};
      const armR = () => {
        // (within reach: the IK beyond it is unreliable - the knob then short of its place)
        const shR = r.by.upperarm_R.p, W0 = withinReach(shR, V.add(knobT, st.stabOff), armLen, 0.92, 0.98);
        const out = V.norm(V.sub(r.by.upperarm_R.p, r.by.spine3.p)); out[1] = 0;
        const pl = C.stab.pole;
        armToWrist(rig, r, pose, fo, 'R', () => W0, k => V.add(V.add(V.scale(tU, pl[0]), V.scale(nU, pl[1])), V.scale(V.norm(out), k)), C.stab.elbowOut, depthA, memoR);
        return W0; };
      let best = null;
      for (let it = 0; it < 5; it++) {
        wristAt.R = armR(); solveBat();
        const ra = R.fk(rig, pose, fo), kErr = V.len(V.sub(ra.props.bat.start, knobT));
        if (!best || kErr < best.e) best = { e: kErr, off: V.sub(ra.by.forearm_R.e, ra.props.bat.start), W: wristAt.R, qu: pose.q.upperarm_R, qf: fqIK, jh: pose.j.hand_R.slice(), jf: pose.j[fbR.id].slice(), A: Object.assign({}, st.batA), mk: memoR.k };
        st.stabOff = V.sub(ra.by.forearm_R.e, ra.props.bat.start);
        if (kErr < 0.3 * S) break;
      }
      wristAt.R = best.W; pose.q.upperarm_R = best.qu; fqIK = best.qf; pose.j.hand_R = best.jh; pose.j[fbR.id] = best.jf; st.batA = best.A; memoR.k = best.mk; st.stabOff = best.off;
      pose.q[fbR.id] = R.clampQuat(fbR, R.paramsToQuat(fbR, pose.j[fbR.id])); pose.q.hand_R = R.clampQuat(hb, R.paramsToQuat(hb, pose.j.hand_R));
      } else { st.batA = null; st.stabOff = null; }
      // the left arm carries what it holds (C.carry), or, empty, is held out for balance (C.free): its wrist's place from
      // the shoulder - hanging, forward, out to her left; swinging with the right leg, out and up for balance, against
      // the trunk's side bend; off the slope - followed by a spring (relative to the shoulder). An empty hand's palm on
      // the slope on the steepest (kP: kStab), stepping (st.palm, handSteps). From the swinging arm by kArm in place -
      // its wrist and its elbow's side -, then the IK: the two arms' rotations differ by up to 180 deg, and a blend of
      // the rotations swung the arm out 45 cm to the side and over to the other (seen slowed down). The forearm's twist
      // stays the swing's - the palm's turns it to lay the palm on the slope
      { const Cb = palmFree ? C.free : C.carry, kP = palmFree ? kStab : 0, sh = r.by.upperarm_L.p, fwd = [side, 0, 0], down = [0, 1, 0], outL = [0, 0, -outR];
        const nDown = (st.f.R.stance ? 1 : 0) + (st.f.L.stance ? 1 : 0) + (st.hand && st.hand.stance && kStab > 0.5 ? 1 : 0) + (kP > 0.5 && st.palm.stance ? 1 : 0);
        const need = mv * Math.max(0, 1 - nDown / 3);
        const sw = Cb.swing * mv * Math.cos(2 * Math.PI * (phi - Cb.lag));
        const oT = [Cb.down - Cb.bal[1] * need, Cb.fwd + sw, Cb.out + Cb.bal[0] * need + Cb.counter * (st.latDeg || 0)];
        let Wt = V.add(V.add(V.madd(sh, down, oT[0] * S), V.scale(fwd, oT[1] * S)), V.scale(outL, oT[2] * S));
        // (off the slope: along its normal, from the smoothed surface)
        const gW = H(Wt[0]), above = (gW - Wt[1]) / S * Math.cos(aP * d2r);
        if (above < Cb.clear) Wt = V.madd(Wt, nU, (Cb.clear - above) * S);
        const armL = (V.len(rig.by.upperarm_L.to) + V.len(rig.by.forearm_L.to)) * S;
        let off = V.sub(Wt, sh); { const l = V.len(off); if (l > 0.95 * armL) off = V.scale(off, 0.95 * armL / l); }
        // (the spring: the offset from the shoulder, sub-stepped)
        const cs = st.carryL;
        if (!cs || !(dt > 0)) st.carryL = { x: off.slice(), v: [0, 0, 0] };
        else { const w0 = 2 * Math.PI * Cb.hz, n = Math.max(1, Math.ceil(dt / (1 / 240))), hh = dt / n;
          for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { cs.v[k] += (w0 * w0 * (off[k] - cs.x[k]) - 2 * Cb.zeta * w0 * cs.v[k]) * hh; cs.x[k] += cs.v[k] * hh; } }
        const Wc = V.add(sh, st.carryL.x);
        const Wsw = r.by.forearm_L.e, ax0 = V.norm(V.sub(V.lerp(Wsw, Wc, kArm), sh)), eo = V.sub(r.by.upperarm_L.e, sh);
        const pSw = V.norm(V.madd(eo, ax0, -V.dot(eo, ax0))), pC = V.norm(V.add(V.add(V.scale(down, Cb.pole[0]), V.scale(outL, Cb.pole[1])), V.scale(fwd, -Cb.pole[2])));
        let W = V.lerp(Wsw, Wc, kArm);
        const pole = V.norm(V.lerp(pSw, pC, kArm)), fb = rig.by.forearm_L, fs = j.forearm_L || [0, 0, 0];
        let ra = r, fp = null;
        // (the forearm: the IK's bend - toward the swing's by kArm -, the swing's twist)
        const setFore = q => { fp = R.quatToParams(fb, q); fp[1] = fs[1] + (fp[1] - fs[1]) * kArm; pose.q.forearm_L = R.clampQuat(fb, R.paramsToQuat(fb, [fp[0], fp[1], fs[2]])); };
        if (kP > 0) {
          // (the palm's wrist, within reach and off the shoulder; its elbow back down the slope, a little out of it and out
          // to her side by C.palm.elbowOut - armToWrist, as the knob's arm. With the elbow out 0.6 the IK put the upper arm
          // past the shoulder's range, reaching up the slope across the chest, and the clamped arm left the wrist 11 cm
          // behind its target - 1600 m/s^2 at 1/4 x; a ladder of turn-outs, 0.6 / 1.2 / 2, switched between them as the
          // palm swung past the shoulder, the arm lagging at the joints' rate - 2500)
          W = V.lerp(W, withinReach(sh, wristOfPalm(st.palm.c), armL, 0.92, 0.98, C.palm.near), kP);
          const pp = C.palm.pole, oN = V.norm([sh[0] - r.by.spine3.p[0], 0, sh[2] - r.by.spine3.p[2]]);
          const depthL = (pt, rad) => { const g = sf(pt[0]); return g == null ? -Infinity : rad - (g - pt[1]) / S * Math.cos(aP * d2r); };
          st.elbow = st.elbow || {}; const memoL = st.elbow.L = st.elbow.L || {}; memoL.free = !st.palm.stance;
          // (and toward where the elbow was, from the shoulder, C.palm.keep: the palm swinging from behind the shoulder up
          // past it, the shoulder-wrist line swept through the pole and the elbow's plane flipped - 4000 m/s^2 at 1/4 x)
          const ax = V.norm(V.sub(W, sh)), eP = memoL.e, pPrev = eP ? V.madd(eP, ax, -V.dot(eP, ax)) : null, lp = pPrev ? V.len(pPrev) : 0;
          const keepP = lp > 1e-6 ? V.scale(pPrev, C.palm.keep * kP / lp) : [0, 0, 0];
          armToWrist(rig, r, pose, fo, 'L', () => W, k => V.norm(V.add(V.lerp(pole, V.add(V.add(V.scale(tU, pp[0]), V.scale(nU, pp[1])), V.scale(oN, k)), kP), keepP)), C.palm.elbowOut, depthL, memoL);
          setFore(pose.q.forearm_L); ra = R.fk(rig, pose, fo); memoL.e = V.sub(ra.by.upperarm_L.e, ra.by.upperarm_L.p);
        } else { for (let it = 0; it < 2; it++) { const ika = IK().twoBone(rig, ra, 'upperarm_L', 'forearm_L', W, pole, -1);
          pose.q.upperarm_L = ika.qUpper; setFore(ika.qLower); ra = R.fk(rig, pose, fo); }
          if (st.elbow && st.elbow.L) st.elbow.L.e = V.sub(ra.by.upperarm_L.e, ra.by.upperarm_L.p); }
        pose.q.hand_L = qSw.hand_L;
        // (the palm laid on the slope: the fingers up it - the hand's -y along tU -, the palm - its +z, the left hand's
        // palmar side - into it; the wrist's flexion and deviation and the forearm's twist by descent, within the joints'
        // ranges and C.palm.rate deg/s; blended in by kP. The fingers flat on the slope while it stands - curl, in
        // and out across its swing's start and end)
        if (kP > 0) {
          const hb = rig.by.hand_L, h0 = j.hand_L || [0, 0, 0];
          const a = st.palmA = layPalm(rig, 'L', ra.by.upperarm_L.R, fp, h0[2], tU, V.scale(nU, -1), st.palmA || { f: h0[0], d: h0[1], w: fs[2] }, st.palmA && dt > 0 ? C.palm.rate * dt : 180);
          pose.q.forearm_L = R.clampQuat(fb, R.paramsToQuat(fb, [fp[0], fp[1], fs[2] + (a.w - fs[2]) * kP]));
          pose.q.hand_L = blendJ(hb, qSw.hand_L, R.clampQuat(hb, R.paramsToQuat(hb, [a.f, a.d, h0[2]])), kP);
          const Hp = st.palm, flat = Hp.stance ? 1 : Math.max(1 - smooth(Hp.u / (1 - C.palm.curlU)), smooth((Hp.u - C.palm.curlU) / (1 - C.palm.curlU)));
          pose.curl = { L: 1 - (1 - C.palm.curl) * kP * flat * kE };
        } else st.palmA = null; }
      // (the bones turn at most C.armRate deg/s - the elbow's turn-out changes in steps; slowed, the wrist is put back
      // by the IK with the elbow's plane through where it went) and from the swinging arms by kArm
      st.armQ = st.armQ || {};
      for (const sd of ['R', 'L']) for (const b of ['upperarm_', 'forearm_', 'hand_']) {
        const id = b + sd, q0 = st.armQ[id];
        // (the right arm swinging - no stab: its swing, kept for the stab's start)
        if (sd === 'R' && !(kStab > 0)) { st.armQ[id] = qSw[id].slice(); continue; }
        let q1 = pose.q[id];
        if (q0 && q1 && dt > 0) { const dd = Math.min(1, Math.abs(Q.dot ? Q.dot(q0, q1) : q0[0] * q1[0] + q0[1] * q1[1] + q0[2] * q1[2] + q0[3] * q1[3])), an = 2 * Math.acos(dd) / d2r, lm = lerpTab(C.armRate, v) * dt;
          if (an > lm) q1 = Q.slerp(q0, q1, lm / an); }
        st.armQ[id] = q1.slice();
        // (in the joints' angles, blendJ: the left upper arm turns ~180 deg from its swing to its carry, and
        // the shortest way flipped sides half way - the hand 70 cm in one frame, seen slowed down)
        // (the left arm blended in place already, above)
        pose.q[id] = sd === 'L' ? q1 : blendJ(rig.by[id], qSw[id], q1, kStab);
      }
      if (kStab > 0) { delete pose.j[rig.by.forearm_R.id]; delete pose.j.hand_R; }
    } else { st.armQ = null; st.batA = null; st.stabOff = null; st.carryL = null; st.palmA = null; }
    // the arms from the last pose's
    // (in the joints' angles, blendJ: the arm's rotations can be ~180 deg apart)
    if (kE < 1) {
      for (const id of SLOPE_IDS) { if (!/^(clavicle|upperarm|forearm|hand)_/.test(id)) continue; const qa = st.from.q[id]; if (!qa) continue;
        const qb = pose.q[id] || R.clampQuat(rig.by[id], R.paramsToQuat(rig.by[id], j[id] || [0, 0, 0])); pose.q[id] = blendJ(rig.by[id], qa, qb, kE); } }
    r = R.fk(rig, pose, fo);
    // what the hands hold out of the slope and off the face
    const pj = inp.proj || { px: 0, py: 0.4 }, P = q => [q[0] + pj.px * q[2], q[1] - pj.py * q[2]], head = P(r.points.headCentre);
    const penAt = (c, rad) => { const q = P(c), g = sf(c[0]); return Math.max(g == null ? -Infinity : rad * S - (g - c[1]) * Math.cos(aP * d2r), (11 + rad) * S - Math.hypot(q[0] - head[0], q[1] - head[1])); };
    // (the bat only while the hand does not hold it on the slope - placed by its knob there: faded out from kStab 0.3 to
    // 0.7; switched off at 0.5 the fist jumped 12 cm, seen slowed down)
    for (const k in r.props) {
      const wC = k === 'bat' ? 1 - smooth((kStab - 0.3) / 0.4) : 1;
      if (wC <= 0) continue;
      const hid = rig.desc.props[k].hand, fid = rig.by[hid].parentId, qOf = id => pose.q[id] || R.clampQuat(rig.by[id], R.paramsToQuat(rig.by[id], pose.j[id] || [0, 0, 0]));
      const q0 = { [fid]: qOf(fid), [hid]: qOf(hid) };
      for (const id of [fid, hid]) if (pose.q[id]) { pose.j[id] = R.quatToParams(rig.by[id], pose.q[id]); delete pose.q[id]; }
      propClear(rig, r, pose, null, 0, k, propAdj(st, k), st.t > dt ? dt : 1, penAt, true);
      if (wC < 1) for (const id of [fid, hid]) { pose.q[id] = Q.slerp(q0[id], qOf(id), wC); delete pose.j[id]; }
    }
    r = R.fk(rig, pose, fo);
    st.feet = { R: r.by.shank_R.e.slice(), L: r.by.shank_L.e.slice() };
    st.params = { ang, v, phi, duty, Lc, kA, h, lift: st.lift, kE, room: st.room, R: st.f.R.stance ? 'down' : 'up ' + st.f.R.u.toFixed(2), L: st.f.L.stance ? 'down' : 'up ' + st.f.L.u.toFixed(2) };
    return pose;
  }

  // THE SLIDE DOWN STEEP GROUND (the user, 2026-12-14: the inertia carries her down a big slope - she slides on her
  // heels with the arms spread to keep her balance, as on ice). She faces down the slope: the leading leg nearly straight
  // on its heel ahead, the other bent under her, its heel behind; the pelvis over them, back up the slope; the trunk
  // leaning a little forward; the arms out to the sides, waving for balance (two slow waves out of step, the trunk
  // swaying against them); the heels chatter on the ground (a small bob). All [D].
  // slideStart(rig, st, { prevPose, prevX, prevY, cheat }); slide(rig, st, { x, y, side (+1: down to the right),
  // surface(x, yNear), v (m/s), dt, yaw, cheat, base, proj }) -> pose
  const SLIDE = {
    lead: 'L', heels: [38, 4],     // cm along the slope from the point under the box: the leading heel, the other [D]
    hip: [68, -0.2], back: [-8, -0.33],   // cm (+ per deg of slope): the pelvis above that point (world vertical), along the
                                   // travel (world horizontal): sitting back behind the feet, lower and further back into
                                   // a steeper slope; the pelvis at least clear cm off the slope (its normal)
    clear: 26,
    pitch: 28,                     // deg: the soles toes up against the slope (the heels on it; the ankle's limit decides)
    lean: [0, 0.12],               // deg forward: + x the slope (deg)
    arms: [45, 65, 0, 30],         // shoulder flexion, abduction, twist; elbow: up and out
    // the balance: the arms wheel (flexion waves, the two out of step by half a wave), out and in (abduction), the trunk
    // sways; Hz of the two waves
    wave: { hz: [1.1, 1.6], flex: 30, abd: 15, sway: 6, bob: 1.2, bobHz: 7 },
    knee: 0.15, enterT: 0.22
  };
  const SLIDE_IDS = ['pelvis', 'spine1', 'spine2', 'spine3', 'neck', 'head'].concat(...['R', 'L'].map(s => ['thigh_', 'shank_', 'foot_', 'toes_', 'clavicle_', 'upperarm_', 'forearm_', 'hand_'].map(b => b + s)));
  function slideStart(rig, st, inp) {
    const R = RIG(), pp = inp.prevPose;
    for (const k in st) delete st[k];
    st.t = 0; st.prop = {}; st.from = null;
    if (pp && pp.root && inp.prevX != null) {
      st.from = { q: {}, j: {}, tip: {}, rel: [pp.root[0] - inp.prevX, pp.root[1] - inp.prevY, pp.root[2]] };
      for (const id of SLIDE_IDS) st.from.q[id] = pp.q && pp.q[id] ? pp.q[id].slice() : R.clampQuat(rig.by[id], R.paramsToQuat(rig.by[id], (pp.j && pp.j[id]) || [0, 0, 0]));
      for (const id of TRUNK_IDS) st.from.j[id] = pp.q && pp.q[id] ? R.quatToParams(rig.by[id], pp.q[id]) : ((pp.j && pp.j[id]) || [0, 0, 0]).slice();
      // (the shoe tips, with the box: the feet go from there to their places on the slope, kept above it)
      const r = R.fk(rig, pp, { cheat: inp.cheat });
      for (const s2 of ['R', 'L']) { const tp = r.points['tip_' + s2]; st.from.tip[s2] = [tp[0] - inp.prevX, tp[1] - inp.prevY, tp[2]]; }
    }
  }
  function slide(rig, st, inp) {
    const R = RIG(), S = rig.S, C = SLIDE, yaw = inp.yaw || 0, fo = { cheat: inp.cheat }, base = inp.base || R.POSES.stand, side = inp.side || 1;
    const dt = inp.dt || 0, d2r = Math.PI / 180, x = inp.x, y = inp.y;
    st.t = (st.t || 0) + dt;
    const surf = xx => { const g = inp.surface ? inp.surface(xx, y) : null; return g == null ? y : g; };
    // the slope: a line through the surface over +-12 units about the box's centre (followed in ~0.1 s)
    let sx = 0, sy = 0, sxx = 0, sxy = 0, n0 = 0;
    for (let k = -12; k <= 12; k += 2) { const g = inp.surface ? inp.surface(x + k, y) : null; if (g == null) continue; sx += k; sy += g; sxx += k * k; sxy += k * g; n0++; }
    const slope = n0 >= 3 && n0 * sxx - sx * sx > 0 ? (n0 * sxy - sx * sy) / (n0 * sxx - sx * sx) : 0;
    const angT = Math.max(0, Math.min(70, Math.atan(slope * side) / d2r)) * d2r;
    st.ang = st.ang == null || !(dt > 0) ? angT : st.ang + (angT - st.ang) * (1 - Math.exp(-dt / 0.1));
    const ang = st.ang, tD = [side * Math.cos(ang), Math.sin(ang), 0], nU = [side * Math.sin(ang), -Math.cos(ang), 0];
    const B = [x, surf(x), 0];
    const j = JSON.parse(JSON.stringify(base)), add = (id, i, v) => { const a = j[id] = (j[id] || [0, 0, 0]).slice(); a[i] += v; };
    const W = C.wave, t = st.t, w1 = Math.sin(2 * Math.PI * W.hz[0] * t), w2 = Math.sin(2 * Math.PI * W.hz[1] * t + 1.7), w3 = Math.sin(2 * Math.PI * W.hz[0] * t + 2.4);
    leanTrunk(add, C.lean[0] + C.lean[1] * ang / d2r);
    add('spine2', 1, W.sway * w2 * 0.6); add('spine3', 1, W.sway * w2 * 0.4);
    const b = id => base[id] || [0, 0, 0];
    const w4 = Math.sin(2 * Math.PI * W.hz[0] * t + Math.PI + 0.6);
    j.upperarm_R = [C.arms[0] + W.flex * w1, C.arms[1] + W.abd * w2, C.arms[2]]; j.forearm_R = [C.arms[3] + 15 * w3, 0, b('forearm_R')[2]];
    j.upperarm_L = [C.arms[0] + W.flex * w4, C.arms[1] - W.abd * w2, C.arms[2]]; j.forearm_L = [C.arms[3] - 15 * w1, 0, b('forearm_L')[2]];
    for (const s2 of ['R', 'L']) j['toes_' + s2] = [0, 0, 0];
    // the start: from the last pose - the trunk and the pelvis over the box here, the feet below, the arms after them -
    // in enterT s
    const kE = st.from ? smooth(st.t / C.enterT) : 1;
    if (kE < 1) for (const id of TRUNK_IDS) { const a = st.from.j[id], bb = j[id] || [0, 0, 0]; j[id] = a.map((v, i) => v + (bb[i] - v) * kE); }
    const pose = { j, q: {}, yaw, root: [0, 0, 0] };
    const tpl = R.ground(rig, { j: base, yaw }, x, y, fo), tplR = R.fk(rig, tpl, fo);
    const bob = W.bob * Math.abs(Math.sin(Math.PI * W.bobHz * t));
    const aD = ang / d2r;
    pose.root = [x + side * (C.back[0] + C.back[1] * aD) * S, B[1] - (C.hip[0] + C.hip[1] * aD + bob) * S, tpl.root[2]];
    // (on a steep slope the seat sat back would be in it: at least `clear` cm off it, along its normal)
    { const dN = (surf(pose.root[0]) - pose.root[1]) / S * Math.cos(ang); if (dN < C.clear) pose.root = V.madd(pose.root, nU, (C.clear - dN) * S); }
    if (kE < 1) { const rel = st.from.rel; pose.root = [pose.root[0] + (x + rel[0] - pose.root[0]) * (1 - kE), pose.root[1] + (y + rel[1] - pose.root[1]) * (1 - kE), pose.root[2]]; }
    let r = R.fk(rig, pose, fo);
    // the legs: the heels on the slope, the soles toes up against it (the shoe tip's place from the heel's)
    const depth = (pt, rad) => rad - (surf(pt[0]) - pt[1]) / S * Math.cos(ang);
    const fl = 26.3;
    st.feet = st.feet || {};
    for (const s2 of ['R', 'L']) {
      const a = C.heels[s2 === C.lead ? 0 : 1], hx = x + tD[0] * a * S, heel = [hx, surf(hx), r.points['tip_' + s2][2]];
      // (the sole's slope where the foot is: the ground under the heel and 18 cm on - the foot of a slope is flat there)
      const hx2 = hx + side * 18 * S * Math.cos(ang), aL = Math.atan2(surf(hx2) - heel[1], Math.abs(hx2 - hx)), uL = [side * Math.cos(aL), Math.sin(aL), 0], nL = [side * Math.sin(aL), -Math.cos(aL), 0];
      const fDir = V.add(V.scale(uL, Math.cos(C.pitch * d2r)), V.scale(nL, Math.sin(C.pitch * d2r)));
      let T = V.madd(heel, fDir, fl * S);
      if (kE < 1) { const f = st.from.tip[s2]; T = V.lerp([x + f[0], y + f[1], f[2]], T, kE); T[1] = Math.min(T[1], surf(T[0]) - 0.5 * S); }
      const lo = { fo, side, pitch: C.pitch - aL / d2r, tplFootR: tplR.by['foot_' + s2].R, into: V.norm([side, -0.6, 0]), out: C.knee, depth };
      legToTip(rig, r, pose, s2, T, lo);
      // (the ankle short of the pitch or past it: the heel off its place - the tip moved off or onto the slope by as much)
      for (let it = 0; it < 3; it++) { const rf = R.fk(rig, pose, fo), hp = rf.points['heel_' + s2], dd = (hp[1] - surf(hp[0])) * Math.cos(aL);
        if (!(dd > 0.3 * S || (kE >= 1 && dd < -0.3 * S))) break; T = V.madd(T, nL, dd); legToTip(rig, r, pose, s2, T, lo); }   // (down onto it only once the feet are there)
    }
    // (the arms from the last pose's)
    if (kE < 1) {
      for (const id of SLIDE_IDS) { if (!/^(clavicle|upperarm|forearm|hand)_/.test(id)) continue; const qa = st.from.q[id]; if (!qa) continue;
        const qb = pose.q[id] || R.clampQuat(rig.by[id], R.paramsToQuat(rig.by[id], j[id] || [0, 0, 0]));
        pose.q[id] = Q.slerp(qa, qb, kE); }
    }
    r = R.fk(rig, pose, fo);
    // what the hands hold out of the slope and off the face
    const pj = inp.proj || { px: 0, py: 0.4 }, P = v => [v[0] + pj.px * v[2], v[1] - pj.py * v[2]], head = P(r.points.headCentre);
    const penAt = (c, rad) => { const q = P(c), g = surf(c[0]); return Math.max(rad * S - (g - c[1]) * Math.cos(ang), (11 + rad) * S - Math.hypot(q[0] - head[0], q[1] - head[1])); };
    for (const k in r.props) {
      const fid = rig.by[rig.desc.props[k].hand].parentId;
      if (pose.q[fid]) { pose.j[fid] = R.quatToParams(rig.by[fid], pose.q[fid]); delete pose.q[fid]; }
      propClear(rig, r, pose, null, 0, k, propAdj(st, k), st.t > dt ? dt : 1, penAt, true);
    }
    r = R.fk(rig, pose, fo);
    st.feet = { R: r.by.shank_R.e.slice(), L: r.by.shank_L.e.slice() };
    st.params = { ang: ang / d2r, kE };
    return pose;
  }

  // THE PROPS CLEAR THE GROUND (the roll: the body is placed without them): the least change of the wrist (flexion,
  // deviation) and the forearm's twist (pro- / supination) that keeps the prop out of the ground, turning at most
  // PROP_RATE deg/s (no snapping from side to side); adj { f, d, w } (kept between calls) is the change; pose.j is
  // changed in place. (penAt(centre, radius cm) -> how deep a sphere is in the obstacle, in world units, replaces the
  // ground (the wall slide's wall); withHand: the fist counts too - the forearm planted on a wall, not the hand)
  const PROP_RATE = 1500;
  // (each held item's change, kept per item in st.prop - any item a hand holds, Rock.actor.rig.ITEMS)
  const propAdj = (st, k) => (st.prop = st.prop || {})[k] || (st.prop[k] = { f: 0, d: 0, w: 0 });
  function propClear(rig, r, pose, ground, yNear, k, adj, dt, penAt, withHand) {
    const R = RIG(), S = rig.S, pr = rig.desc.props[k], hb = rig.by[pr.hand], fb = rig.by[hb.parentId], ua = r.bones[fb.parentIndex];
    const hp = r.by[pr.hand].p, rs = pr.radii, h0 = (pose.j[pr.hand] || [0, 0, 0]).slice(), f0 = (pose.j[fb.id] || [0, 0, 0]).slice();
    const pa = penAt || ((c, rad) => { const gy = ground ? ground(c[0], yNear) : yNear; return gy == null ? -Infinity : c[1] + rad * S - gy; });
    const fist = rig.desc.radii.hand[1];
    const penOf = (f, d, w) => {
      const Rf = Q.mul(ua.R, R.clampQuat(fb, R.paramsToQuat(fb, [f0[0], f0[1], f0[2] + w])));
      const Rh = Q.mul(Rf, R.clampQuat(hb, R.paramsToQuat(hb, [h0[0] + f, h0[1] + d, h0[2]]))), g = V.madd(hp, Q.rotate(Rh, pr.grip), S), dr = V.norm(Q.rotate(Rh, pose.grip && pose.grip[k] || pr.dir));
      const a = V.madd(g, dr, -pr.gripAt * S), b = V.madd(a, dr, pr.length * S), m = V.lerp(a, b, 0.5);
      let pen = -Infinity;
      // (an obstacle of its own - a wall and the head - is sampled finer: the head fits between the ends and the middle)
      const pts = penAt ? [[a, rs[0][1]], [V.lerp(a, b, 0.25), 3], [m, 3], [V.lerp(a, b, 0.75), 3], [b, rs[rs.length - 1][1]]] : [[a, rs[0][1]], [m, 3], [b, rs[rs.length - 1][1]]];
      for (const [c, rad] of pts) pen = Math.max(pen, pa(c, rad));
      if (withHand) pen = Math.max(pen, pa(V.madd(hp, Q.rotate(Rh, hb.to), S), fist));
      return pen;
    };
    const want = { f: 0, d: 0, w: 0 };
    if (penOf(0, 0, 0) > 0) {
      // candidates around the last change, nearest first: the first that clears, else the least deep
      let best = null;
      for (const df of [0, -15, 15, -30, 30, -50, 50, -80, 80, -110, 110]) for (const dd of [0, -25, 25]) for (const dw of [0, -30, 30, -60, 60, -90, 90]) {
        const f = adj.f + df, dv = adj.d + dd, w = adj.w + dw, pen = penOf(f, dv, w);
        const cost = (Math.abs(f) + Math.abs(dv) + Math.abs(w)) * 0.3 + Math.abs(df) + Math.abs(dd) + Math.abs(dw);
        const key = pen <= 0 ? cost : 1e4 + pen;
        if (!best || key < best.key) best = { key, f, d: dv, w };
      }
      Object.assign(want, best);
    }
    // (turning at most PROP_RATE; back toward no change when the ground lets it)
    const lim = PROP_RATE * Math.max(dt, 1 / 240);
    for (const c of ['f', 'd', 'w']) adj[c] += Math.max(-lim, Math.min(lim, want[c] - adj[c]));
    if (adj.f || adj.d) pose.j[pr.hand] = [h0[0] + adj.f, h0[1] + adj.d, h0[2]];
    if (adj.w) pose.j[fb.id] = [f0[0], f0[1], f0[2] + adj.w];
    return penOf(adj.f, adj.d, adj.w);
  }
  // a prop kept out of what penAt(c, rad) says is solid (> 0: in it) by the wrist and the forearm, adj { f, d, w } the
  // change kept between frames (back toward none at PROP_RATE once clear): for a pose made by a generator that does not
  // know about it - the playground's bat turning back in the fingers -; pose.j is changed in place -> the depth left
  function propFree(rig, pose, k, adj, dt, penAt, fo) { return propClear(rig, RIG().fk(rig, pose, fo || {}), pose, null, 0, k, adj, dt, penAt, true); }
  function rollStart(rig, st, inp) {
    const R = RIG(), pp = inp.prevPose;
    for (const k in st) delete st[k];
    st.t = 0; st.u = 0; st.done = false; st.pin = {}; st.rel = {}; st.ikP = {}; st.prop = {};
    // (tEnter, s: the limbs from the last pose into the keys - off a slope's top the stride goes on into the tuck)
    st.tEnter = inp.tEnter || ROLL.tEnter;
    st.from = {};
    if (pp) for (const id of LIMB) st.from[id] = pp.q && pp.q[id] ? R.quatToParams(rig.by[id], pp.q[id]) : pp.j && pp.j[id] ? pp.j[id].slice() : null;
    st.prevRel = pp && pp.root && inp.prevY != null ? [pp.root[0] - inp.prevX, pp.root[1] - inp.prevY] : null;
  }
  function roll(rig, st, inp) {
    const R = RIG(), S = rig.S, yaw = inp.yaw || 0, fo = { cheat: inp.cheat }, base = inp.base || R.POSES.stand, dt = inp.dt || 0;
    const v = Math.abs(inp.vx || 0) / (100 * S), T = Math.max(ROLL.T[0], Math.min(ROLL.T[1], ROLL.dist / Math.max(1e-3, v)));
    st.t += dt; st.u = Math.min(1, st.u + dt / T);
    const u = st.u, t = st.t, k = hermiteVec(ROLL_K, u), mix = (a, b, w) => a.map((x, i) => x + (b[i] - x) * w);
    const legs = k.slice(0, 3), lean = k[3], curl = k[4], arms = { R: k.slice(5, 9), L: k.slice(9, 13) };
    const j = JSON.parse(JSON.stringify(base)), add = (id, i, val) => { const a = j[id] = (j[id] || [0, 0, 0]).slice(); a[i] += val; };
    leanTrunk(add, lean);
    for (const id in AIR.curl) add(id, 0, AIR.curl[id] * curl);
    add('neck', 0, (ROLL.neck + 0.6 * lean) * curl); add('head', 0, ROLL.head * curl);
    const cur = {}, b = id => base[id] || [0, 0, 0], wIn = smooth(t / (st.tEnter || ROLL.tEnter));
    for (const s of ['R', 'L']) {
      cur['thigh_' + s] = [legs[0], b('thigh_' + s)[1], 0]; cur['shank_' + s] = [legs[1], 0, 0]; cur['foot_' + s] = [legs[2], 0, 0];
      cur['upperarm_' + s] = arms[s].slice(0, 3); cur['forearm_' + s] = [arms[s][3], 0, b('forearm_' + s)[2]];
    }
    for (const id of LIMB) { const f = st.from[id]; j[id] = f && wIn < 1 ? mix(f, cur[id], wIn) : cur[id]; }
    const bu = ROLL.batU, batK = smooth((u - bu[0]) / (bu[1] - bu[0])) * (1 - smooth((u - bu[2]) / (bu[3] - bu[2])));
    if (batK > 0) add('forearm_R', 2, ROLL.batTurn * batK);
    // (a released foot: from where the IK had it into the keys)
    for (const s of ['R', 'L']) { const rl = st.rel[s]; if (!rl) continue; const w = smooth((t - rl.t0) / ROLL.release);
      for (const id of ['thigh_', 'shank_', 'foot_', 'toes_']) j[id + s] = mix(rl.P[id] || [0, 0, 0], j[id + s] || [0, 0, 0], w); }
    const tw = ROLL.tiltU, tiltK = smooth((u - tw[0]) / (tw[1] - tw[0])) * (1 - smooth((u - tw[2]) / (tw[3] - tw[2])));
    const pose = { j, q: {}, yaw, root: [0, 0, 0], spin: u >= 1 ? 0 : -2 * Math.PI * (u - Math.sin(2 * Math.PI * u) / (2 * Math.PI)), tilt: ROLL.tilt * tiltK };
    // the placement: the centre of mass over the box, the lowest surface point on the ground
    const tpl = R.ground(rig, { j: base, yaw }, inp.x, inp.y, fo), comT = R.fk(rig, tpl, fo).com, tplR = R.fk(rig, tpl, fo);
    let r = R.fk(rig, pose, fo);
    // (coming round, the free feet turn flat to the ground they are about to stand on)
    const wFlat = smooth((u - ROLL.flatFrom[0]) / (ROLL.flatFrom[1] - ROLL.flatFrom[0]));
    if (wFlat > 0) { for (const s of ['R', 'L']) if (!st.pin[s]) pose.q['foot_' + s] = Q.slerp(r.by['foot_' + s].q, Q.mul(Q.conj(r.by['shank_' + s].R), tplR.by['foot_' + s].R), wFlat);
      r = R.fk(rig, pose, fo); }
    const place = () => {
      pose.root = [comT[0] - (r.com[0] - pose.root[0]), pose.root[1], comT[2] - (r.com[2] - pose.root[2])];
      r = R.fk(rig, pose, fo);
      pose.root[1] -= groundPen(rig, r, inp.ground, inp.y);
      r = R.fk(rig, pose, fo);
    };
    place();
    // (what the hands hold out of the ground by the wrists, then placed again: a fist may have been the support)
    for (const k in r.props) propClear(rig, r, pose, inp.ground, inp.y, k, propAdj(st, k), dt);
    r = R.fk(rig, pose, fo);
    place();
    // (from the air pose: its pelvis over the box fades into this one's in ~0.08 s)
    if (st.prevRel) { st.carry = [st.prevRel[0] - (pose.root[0] - inp.x), st.prevRel[1] - (pose.root[1] - inp.y)]; st.prevRel = null; }
    // (off a slope's top, in the air, either way - nothing under it to go into -, over the limbs' entry time)
    if (st.carry) { const e = Math.exp(-t / Math.max(0.08, (st.tEnter || 0) / 2)); pose.root[0] += st.carry[0] * e; pose.root[1] += inp.air ? st.carry[1] * e : Math.min(0, st.carry[1] * e); }
    r = R.fk(rig, pose, fo);
    // THE FEET: pinned while the legs reach them (until the dive), set down again when the soles come round
    const dir = Math.cos(yaw * Math.PI / 180) >= 0 ? 1 : -1, gr = x => { const g = inp.ground ? inp.ground(x, inp.y) : inp.y; return g == null ? inp.y : g; };
    const feet = {}, pinned = [], pole = {}, relNow = [];
    const below = (rr, k) => rr.points[k][1] - gr(rr.points[k][0]);
    // (a foot's pitch about her lateral axis, radians, + toes up, against the flat standing foot; rot(a) turns a world
    // vector by it)
    const Rb = tplR.Rw, rot = a => Q.mul(Q.mul(Rb, Q.rotZ(a)), Q.conj(Rb));
    const pitchOf = (rr, s) => { const h = rr.points['heel_' + s], b = rr.points['ball_' + s]; return -Math.atan2(b[1] - h[1], Math.abs(b[0] - h[0])); };
    const pinAt = (s, late) => { const mtp = r.by['foot_' + s].e;
      st.pin[s] = { B: [mtp[0], mtp[1] - below(r, 'ball_' + s), mtp[2]], a0: pitchOf(r, s) - pitchOf(tplR, s), t0: t, late: !!late }; };
    for (const s of ['R', 'L']) {
      const sole = Math.max(below(r, 'heel_' + s), below(r, 'ball_' + s), below(r, 'tip_' + s));
      if (!st.pin[s] && !st.rel[s] && u < ROLL.pinUntil && sole > -1.5 * S && !inp.air) pinAt(s, false);
      if (!st.pin[s] && u >= ROLL.repinFrom && sole > -0.5 * S && (!st.rel[s] || t - st.rel[s].t0 > ROLL.release)) { pinAt(s, true); st.rel[s] = null; }
      const sh = rig.by['shank_' + s], reach = (V.len(sh.at) + V.len(sh.to)) * S;
      if (st.pin[s] && ((!st.pin[s].late && u >= ROLL.pinUntil) || (t - st.pin[s].t0 > 0.05 && st.feet && V.len(V.sub(st.feet[s], r.by['thigh_' + s].p)) > ROLL.stretch * reach))) release(s);
      if (!st.pin[s]) continue;
      pinned.push(s); pole[s] = V.sub(r.by['shank_' + s].p, r.by['thigh_' + s].p);
    }
    function release(s) { relNow.push(s); st.rel[s] = { t0: t, P: st.ikP[s] || { thigh_: j['thigh_' + s], shank_: j['shank_' + s], foot_: j['foot_' + s], toes_: j['toes_' + s] || [0, 0, 0] } }; st.pin[s] = null;
      for (const id of ['thigh_', 'shank_', 'foot_', 'toes_']) j[id + s] = (st.rel[s].P[id] || [0, 0, 0]).slice(); }
    // A PINNED FOOT turns about its ball joint (the MTP), which stays put: from the pitch it landed with down to flat in
    // 0.1 s (the heel comes down after the forefoot), and further up only as far as the ankle cannot dorsiflex (the heel
    // rises in the deep crouch); the toes stay flat on the ground
    const aDes = {}, toes0 = {};
    for (const s of pinned) { const pn = st.pin[s]; aDes[s] = pn.a0 * (1 - smooth((t - pn.t0) / 0.1)); toes0[s] = (j['toes_' + s] || [0, 0, 0]).slice(); }
    const setFoot = (s, a) => {
      const Rf = Q.mul(rot(a), tplR.by['foot_' + s].R), ank = V.madd(st.pin[s].B, Q.rotate(Rf, rig.by['foot_' + s].to), -S);
      const ik = IK().twoBone(rig, r, 'thigh_' + s, 'shank_' + s, ank, pole[s], 1);
      pose.q['thigh_' + s] = ik.qUpper; pose.q['shank_' + s] = ik.qLower;
      pose.q['foot_' + s] = Q.mul(Q.conj(Q.mul(Q.mul(r.by.pelvis.R, ik.qUpper), ik.qLower)), Rf);
      j['toes_' + s] = [toes0[s][0] - a * 180 / Math.PI, toes0[s][1], toes0[s][2]];
    };
    const devOf = (rr, s) => V.len(V.sub(rr.by['foot_' + s].e, st.pin[s].B)) / S, TOL = 0.5, STEP = 6 * Math.PI / 180;
    let r2 = r;
    if (pinned.length) {
      // (the heel no higher than it must: from the wanted pitch up in 6 deg steps to the first that holds the MTP, then
      // halved; none within 60 deg - the leg cannot reach: the foot lets go)
      const ok = {}, bad = {}, todo = pinned.slice();
      for (let k = 0; k <= 10 && todo.length; k++) {
        for (const s of todo) setFoot(s, aDes[s] - k * STEP);
        r2 = R.fk(rig, pose, fo);
        for (const s of todo.slice()) { if (devOf(r2, s) <= TOL) { ok[s] = aDes[s] - k * STEP; todo.splice(todo.indexOf(s), 1); } else bad[s] = aDes[s] - k * STEP; }
      }
      for (const s of todo) { release(s); pinned.splice(pinned.indexOf(s), 1); }
      const refine = pinned.filter(s => bad[s] != null && ok[s] < aDes[s]);
      for (let it = 0; it < 4 && refine.length; it++) {
        for (const s of refine) setFoot(s, (ok[s] + bad[s]) / 2);
        r2 = R.fk(rig, pose, fo);
        for (const s of refine) { const m = (ok[s] + bad[s]) / 2; if (devOf(r2, s) <= TOL) ok[s] = m; else bad[s] = m; }
      }
      for (const s of pinned) setFoot(s, ok[s]);
    }
    if (pinned.length || relNow.length) {
      // (a released foot: its IK quaternions out, its joint parameters were set where the IK had it)
      for (const s of relNow) for (const id of ['thigh_', 'shank_', 'foot_']) delete pose.q[id + s];
      r2 = R.fk(rig, pose, fo);
    }
    for (const s of ['R', 'L']) {
      if (st.pin[s]) st.ikP[s] = { thigh_: R.quatToParams(rig.by['thigh_' + s], pose.q['thigh_' + s]), shank_: R.quatToParams(rig.by['shank_' + s], pose.q['shank_' + s]),
        foot_: R.quatToParams(rig.by['foot_' + s], pose.q['foot_' + s]), toes_: j['toes_' + s].slice() };
      feet[s] = r2.by['shank_' + s].e.slice();
    }
    st.feet = feet; st.dir = dir;
    st.params = { u, T, spin: pose.spin, pins: (st.pin.R ? 'R' : '') + (st.pin.L ? 'L' : '') };
    if (u >= 1) st.done = true;
    return pose;
  }

  // THE FRONT AERIAL (the user, 2026-12-15: "premet" - a walkover in the air with the legs straight, no hands, the arms
  // bent in to the body, no quarter turn toward the viewer; key C triggers it for testing, the wall jump will use it;
  // the identifiers keep the first try's name, a cartwheel). The body stays in profile and turns forward once about its
  // lateral axis (pose.spin, as the salto). The foot ahead pushes off (the lead), the one behind kicks up behind (the
  // kick) and, over first, lands first [D]. The legs split, straight: 145 deg between the thighs at the take-off and 116
  // at the landing in a front aerial (PRA12) - here the hip's range (flexion 134, extension 25) gives ~120, the back
  // arched along the kick leg's line [D]. The physics jumps on the press (cartH, ballistic); the turn is planned on the
  // predicted landing, as the salto's: round at the landing (slow - fast - slow), the body upright and the kick leg
  // down under it. There it ends: a landing on the kick foot, the gait (or the idle) takes over as from a jump - the
  // lead leg, brought down to a running knee drive, swings on from there into the next step (playground.js). (Tried first: the aerial went on through
  // the walkout - the kick foot pinned, the body down onto the lead foot -, but the gait could not start from where the
  // lead foot came down: it slid 30 cm or the legs jumped 37 cm. Then a landing at 340 deg, the rest of the turn on top
  // of the gait: it turned the body about the pelvis and the planted foot moved 45 cm.)
  // OFF A WALL JUMP (the user, 2026-12-15: backward, turning the other way - to catch the other wall): from the wall
  // she faces it; the turn goes backward, away from it, and at its top (upside down) a half twist about the body's long
  // axis turns her to face where she flies (back.twist: the share of the turn it takes, from - to) [D]. The turn is in
  // the picture's plane (pose.wspin) while the yaw twists her (the generator's own: playground.js follows it). With the
  // half twist at the top the legs come round as in the front aerial: the leg extended behind lands first, the other
  // ends in front at the knee drive - so the same legs, the flexed one leading over the top from the wall. A landing
  // later than tMax: the turn ends in the air and the air's fall goes on (st.done, not on the ground).
  // A wall across (inp.wallT: when she would reach it, flying on): the turn done by then; sooner than tFlip: no aerial.
  // cartStart(rig, st, { prevPose, prevX, prevY, dir, back, wallT, yaw }) at the take-off; cartwheel(rig, st, { x, y (the box
  // bottom), vx, vy, g, maxFall, dt, yaw (the profile's), cheat, base, ground, hw, onGround }) -> pose; st.done at the
  // end, st.feet, st.yaw (the yaw drawn: the twist's).
  // spinOf(pose): its turn about her lateral axis, a world spin (wspin) as seen at her yaw (+ backward).
  const CART = {
    T2: 0.03,                   // s: the turn's time left at the predicted contact - ~1 deg [D]
    tMax: 0.6,                  // s: the turn ends by then whenever the landing is later (off a wall jump, a long fall):
                                // the air's fall takes over (PRA12: push-off and flight 0.67 s) [D]
    tStar: 0.16,                // s: from the take-off into the split [D]
    twist: [0.3, 0.7],          // the back aerial's half twist: from - to, in the turn's progress (0.5: upside down) [D]
    tFlip: 0.4,                 // s: the least time for the back aerial's turn - a wall across sooner (a chimney): the
                                // plain wall jump (playground.js) [D]
    land: [0.16, 0.03],         // s before the kick foot's contact: its leg reaches down from, complete at [D]
    reach: 25,                  // cm: the most the body comes down for the kick foot to reach the ground [D]
    // legs [hip flexion (+ forward), abduction, knee flexion, ankle (+ dorsiflexion)]: straight, the toes pointed [D]
    legs: {
      push: [15, 3, 5, -40],       // the lead leg pushing off, extended
      kick: [-25, 3, 8, -40],      // the kick leg swung up behind
      lead: [100, 3, 3, -45],      // the split: the lead leg forward
      back: [-25, 3, 3, -45],      // the split: the kick leg behind (the hip's limit - the arched back adds to it)
      landKick: [-5, 3, 20, -10],  // the kick leg down under her for the ground (the knee ~21 deg at the landing, PRA12)
      landLead: [60, 3, 70, -10]   // the lead leg down to a running knee drive (thigh 59-66 deg at 7.8-9.5 m/s, the knee
                                   // ~70 - GAIT's swing keys): the gait's swing goes on from it
    },
    // the back arched along the kick leg in the split, the head up [lumbar, lower thoracic, neck] (- extension) [D]
    arch: [-25, -12, -15],
    // the arms bent in to the body - the hands at the chest, the bat held in [flexion, abduction, twist, elbow] [D]
    arms: { R: [10, 15, 0, 130], L: [10, 15, 0, 130] }
  };
  // (blended from the last pose with the trunk: the hands' 5 k m/s^2 at the take-off)
  const CART_REST = ['pelvis', 'hand_R', 'hand_L', 'clavicle_R', 'clavicle_L', 'toes_R', 'toes_L'];
  function cartStart(rig, st, inp) {
    const R = RIG(), pp = inp.prevPose;
    for (const k in st) delete st[k];
    st.t = 0; st.s = 0; st.dir = inp.dir < 0 ? -1 : 1;
    // (backward off a wall: the yaw from the one facing it to the one facing the way she flies)
    st.back = !!inp.back; st.Y0 = inp.yaw || 0; st.Y1 = st.dir > 0 ? 0 : -180; st.wallT = inp.wallT != null ? inp.wallT : null;
    // (the foot ahead pushes off, the one behind kicks; off a wall the higher foot leads over the top, the lower pushes)
    let lead = 'L';
    if (pp) { const rp = R.fk(rig, pp, {}), aR = rp.by.shank_R.e, aL = rp.by.shank_L.e;
      lead = st.back ? (aR[1] < aL[1] ? 'R' : 'L') : (aR[0] - aL[0]) * st.dir > 0 ? 'R' : 'L'; }
    st.lead = lead; st.kick = lead === 'R' ? 'L' : 'R';
    st.tc = null; st.done = false; st.prop = {};
    st.from = {};
    // (the pelvis too: the run's lean is a third in it - left out, the head moved 22 cm in the first frame)
    if (pp) for (const id of LIMB.concat(TRUNK, CART_REST)) st.from[id] = pp.q && pp.q[id] ? R.quatToParams(rig.by[id], pp.q[id]) : pp.j && pp.j[id] ? pp.j[id].slice() : null;
    st.prevRel = pp && pp.root && inp.prevY != null ? [pp.root[0] - inp.prevX, pp.root[1] - inp.prevY] : null;
  }
  function cartwheel(rig, st, inp) {
    const R = RIG(), S = rig.S, C = CART, fo = { cheat: inp.cheat }, base = inp.base || R.POSES.stand, dt = inp.dt || 0;
    st.t += dt;
    const t = st.t, mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
    const T2 = C.T2;
    // the kick foot's contact: the box on the ground again - the end, once the drawn box is down too (it is up to a
    // physics step behind: the gait took over with it 6 cm up and pulled the planted foot down) or a step later (the
    // ground under the box's middle is not where it stands on rough ground: the aerial waited, skating, 0.15 s)
    st.gT = inp.onGround ? (st.gT || 0) + dt : 0;
    const contact = inp.onGround && t > 0.05 && ((inp.lag || 0) <= 0.5 * S || st.gT > 0.012);
    // the turn's progress s (0..1): at the rate that would end it T2 after the predicted contact, or by tMax
    let tl = 0, tPlan = 0;
    // (the predicted landing filtered (0.08 s), counting down meanwhile: over uneven ground - a chimney's tops - it jumped
    // between a top and the floor below, 0.25 <-> 0.65 s frame to frame, and the turn's rate with it: 168 000 m/s^2 at
    // 1/4) [D]
    if (!contact) { const land = predictLanding(inp), raw = land ? land.t : 0.4, tc = Math.max(0, (st.tl != null ? st.tl : raw) - dt);
      st.tl = st.tl == null || !(dt > 0) ? raw : tc + (raw - tc) * (1 - Math.exp(-dt / 0.08)); tl = st.tl;
      // (and by the wall across she would reach: facing it, upright - inp.wallT, at the take-off)
      tPlan = Math.min(tl, Math.max(0, C.tMax - t), st.wallT != null ? Math.max(0, st.wallT - t) : Infinity); st.s += (1 - st.s) * Math.min(1, dt / Math.max(dt, tPlan + T2)); }
    const s = st.s, wIn = smooth(t / 0.08), wStar = smooth(t / C.tStar);
    // (not before the split: at the take-off the drawn box is still down and the landing looks immediate - the legs and
    // the pelvis went to the landing's and back, 35 k m/s^2 at 1/4. Whenever the landing nears while the aerial goes on -
    // its turn done early too (tMax, a wall across): the air takes over only far enough from it (below); gated on the
    // turn's plan, the legs came in at once when the turn ended 0.06 s before a landing, 65 000 m/s^2 at 1/4)
    const wLand = contact ? 1 : wStar * smooth((C.land[0] - tl) / (C.land[0] - C.land[1]));
    const j = JSON.parse(JSON.stringify(base)), cur = {}, b = id => base[id] || [0, 0, 0], L = C.legs;
    for (const sd of ['R', 'L']) {
      const kick = sd === st.kick;
      // (off a wall: the lead stays up, the other pushes off the wall extended and goes on behind)
      let lg = st.back ? (kick ? mix(L.push, L.back, wStar) : L.lead.slice()) : kick ? mix(L.kick, L.back, wStar) : mix(L.push, L.lead, wStar);
      lg = mix(lg, kick ? L.landKick : L.landLead, wLand);
      const am = C.arms[sd];
      cur['thigh_' + sd] = [lg[0], lg[1], 0]; cur['shank_' + sd] = [lg[2], 0, 0]; cur['foot_' + sd] = [lg[3], 0, 0];
      cur['upperarm_' + sd] = am.slice(0, 3); cur['forearm_' + sd] = [am[3], 0, b('forearm_' + sd)[2]];
    }
    // the arch: in with the split, mostly out as the kick leg reaches down (the rest blended out by the next generator)
    const wArch = wStar * (1 - 0.7 * wLand);
    ['spine1', 'spine2', 'neck'].forEach((id, i) => { const v = b(id).slice(); v[0] += C.arch[i] * wArch; j[id] = v; });
    for (const id of LIMB) { const f = st.from[id]; j[id] = f && wIn < 1 ? mix(f, cur[id], wIn) : cur[id]; }
    for (const id of TRUNK.concat(CART_REST)) { const f = st.from[id]; if (f && wIn < 1) j[id] = mix(f, j[id] || [0, 0, 0], wIn); }
    // (landing: the pelvis and the trunk back to the take-off's - the run's lean and pelvic tilt, what the gait has at the
    // landing; the pelvis carries the legs, so the gait cannot blend it in afterwards: the head moved 18 k m/s^2 at 1/4)
    // (the pelvis's lean carries the legs: as much more hip flexion keeps them where the schedule has them - else the kick
    // foot landed 47 cm behind the hips)
    // (off a wall: to the standing one's - the wall's is bent to it)
    if (wLand > 0) for (const id of ['pelvis', 'spine1', 'spine2', 'spine3']) { const f = st.back ? b(id) : st.from[id]; if (!f) continue;
      const before = (j[id] || [0, 0, 0])[0]; j[id] = mix(j[id] || [0, 0, 0], f, wLand);
      if (id === 'pelvis') for (const sd of ['R', 'L']) { const th = j['thigh_' + sd].slice(); th[0] += j.pelvis[0] - before; j['thigh_' + sd] = th; } }
    // the turn forward about the lateral axis (pose.spin, - forward: as the salto's), in the profile; off a wall backward
    // from the yaw facing it, in the picture's plane, the half twist at its top
    const th = 2 * Math.PI * (s - Math.sin(2 * Math.PI * s) / (2 * Math.PI)), tw = C.twist;
    const yaw = st.back ? st.Y0 + (st.Y1 - st.Y0) * smooth((s - tw[0]) / (tw[1] - tw[0])) : inp.yaw || 0;
    const pose = st.back ? { j, q: {}, yaw, root: [0, 0, 0], spin: 0, wspin: th * Math.cos(st.Y0 * Math.PI / 180) } : { j, q: {}, yaw, root: [0, 0, 0], spin: -th };
    st.yaw = yaw;
    // the centre of mass where the standing body's is over the box (as in the air), out of the ground
    const tpl = R.ground(rig, { j: base, yaw }, inp.x, inp.y, fo), tplR = R.fk(rig, tpl, fo), comT = tplR.com;
    let r = R.fk(rig, pose, fo);
    const place = () => {
      pose.root = V.add(pose.root, V.sub(comT, r.com)); r = R.fk(rig, pose, fo);
      const pen = inp.ground ? groundPen(rig, r, inp.ground, inp.y) : 0;
      if (pen > 0) { pose.root[1] -= pen; r = R.fk(rig, pose, fo); }
    };
    place();
    for (const k in r.props) propClear(rig, r, pose, inp.ground, inp.y, k, propAdj(st, k), dt);
    r = R.fk(rig, pose, fo); place();
    // (from the pose on the ground: its pelvis over the box fades into this one's in ~0.08 s)
    if (st.prevRel) { st.carry = [st.prevRel[0] - (pose.root[0] - inp.x), st.prevRel[1] - (pose.root[1] - inp.y)]; st.prevRel = null; }
    if (st.carry) { const e = Math.exp(-t / 0.08); pose.root[0] += st.carry[0] * e; pose.root[1] += st.carry[1] * e; r = R.fk(rig, pose, fo); }
    // (the kick foot flat on the ground for the landing, as the next generator stands it: landing on its toes - 45 deg -
    // the idle put the sole down at once, the ankle and the pelvis 10 cm lower in a frame, 1/10. The ankle's angle by
    // the secant, twice: heel and ball at the ground's slope between them)
    // (a step between heel and ball - steeper than a foothold's maxSlope: a platform's edge, the ball over the drop - is
    // no slope to stand on: the sole rests on the higher side, at its surface's slope; it had pointed the foot down the
    // drop, the toes 17 cm in a frame. The slope followed in ~0.05 s: a smaller step still changes it at once)
    if (wLand > 0) {
      const id = 'foot_' + st.kick, g = x => (inp.ground ? inp.ground(x, inp.y) : null), mx = Math.tan(GAIT.foothold.maxSlope * Math.PI / 180);
      const slopeK = () => { const h = r.points['heel_' + st.kick], bl = r.points['ball_' + st.kick], gh = g(h[0]), gb = g(bl[0]), dx = bl[0] - h[0];
        if (gh == null || gb == null || Math.abs(dx) < 1e-3) return 0;
        const k = (gb - gh) / dx; if (Math.abs(k) <= mx) return k;
        const hi = gh < gb ? h[0] : bl[0], sg = (gh < gb ? -1 : 1) * Math.sign(dx), g1 = g(hi + sg * 6 * S), k1 = g1 == null ? 0 : (g1 - Math.min(gh, gb)) / (sg * 6 * S);
        return Math.abs(k1) <= mx ? k1 : 0; };
      const kT = slopeK(); st.gk = st.gk == null || !(dt > 0) ? kT : st.gk + (kT - st.gk) * (1 - Math.exp(-dt / 0.05));
      const err = () => { const h = r.points['heel_' + st.kick], bl = r.points['ball_' + st.kick]; return (bl[1] - h[1]) - st.gk * (bl[0] - h[0]); };
      const a0 = j[id][0], e0 = err();
      let a = a0, e = e0;
      // (a step is taken only if it brings heel and ball nearer their line: probed past the ankle's range the secant's
      // slope is ~0 - its step threw the foot 110 deg in a frame, the toes straight down, 0.05 s before the landing)
      for (let it = 0; it < 3 && Math.abs(e) > 0.1 * S; it++) {
        j[id] = [a + 8, j[id][1], j[id][2]]; r = R.fk(rig, pose, fo);
        const k = (err() - e) / 8; if (!(Math.abs(k) > 1e-6)) { j[id] = [a, j[id][1], j[id][2]]; r = R.fk(rig, pose, fo); break; }
        const an = Math.max(a0 - 70, Math.min(a0 + 70, a - Math.max(-30, Math.min(30, e / k))));
        j[id] = [an, j[id][1], j[id][2]]; r = R.fk(rig, pose, fo); const en = err();
        if (!(Math.abs(en) < Math.abs(e))) { j[id] = [a, j[id][1], j[id][2]]; r = R.fk(rig, pose, fo); break; }
        a = an; e = en;
      }
      j[id] = [a0 + (a - a0) * wLand, j[id][1], j[id][2]]; r = R.fk(rig, pose, fo);
    } else st.gk = null;
    // (the kick foot reaches the box's bottom for the landing - the body down onto it, at most C.reach: placed by the
    // centre of mass, the split's lowest foot hung 19 cm above it and the gait pulled it down in one frame, 1/10)
    if (wLand > 0) {
      const gp = inp.y - Math.max(...['heel_', 'ball_', 'tip_'].map(k => r.points[k + st.kick][1]));
      if (gp > 0) { pose.root[1] += Math.min(gp, C.reach * S) * wLand; r = R.fk(rig, pose, fo); }
    }
    // (a wall ahead - inp.wall { side, surf(yWorld) -> its surface x or null }: as it nears - the box's side over its
    // speed toward it, 0.16 s -, the shoe tips from where the aerial has them to their places on it as the wall slide
    // has them (WALL), always on its open side, by the same IK (the knees out of it): the split's leg went through the
    // wall before the slide began, the slide then took the feet in a frame - 64 000 m/s^2 at 1/4) [D]
    // (all of it eases out: the weight follows its target in ~0.05 s, a foot's place on the wall is kept where its height
    // passes the wall's top, a tip held out of a wall lets go in ~0.05 s - over the wall's top, gone at the pelvis's
    // height, the weight fell 0.13 -> 0 in a frame: the feet 13 cm, 64 000 m/s^2 at 1/10)
    // (the wall's nearest point at the pelvis's, the knees' or the tips' height)
    const relax = 1 - Math.exp(-(dt > 0 ? dt : 0) / 0.05), push = (ws, sd, need) => {
      const P = st.push || (st.push = {}), k = ws + sd, v = Math.max(need, (P[k] || 0) * (1 - relax)); P[k] = v; return v; };
    let wWall = 0;
    if (inp.wall && inp.wall.surf) {
      const ws = inp.wall.side, sf = inp.wall.surf, ys = [r.by.pelvis.p[1], r.by.thigh_R.e[1], r.by.thigh_L.e[1], r.points.tip_R[1], r.points.tip_L[1]];
      const g = ys.map(sf).filter(v => v != null), near = g.length ? Math.min(...g.map(v => (v - inp.x) * ws)) : Infinity;
      const gap = near - ((inp.hw || 0) + 1), tw = gap <= 0.5 ? 0 : (inp.vx || 0) * ws > 1 ? gap / Math.abs(inp.vx) : Infinity;
      const wT = wStar * smooth((C.land[0] - tw) / (C.land[0] - C.land[1]));
      wWall = st.wW = st.wW == null || !(dt > 0) ? wT : st.wW + (wT - st.wW) * relax;
      if (wWall < 1e-3) wWall = 0;
      if (wWall > 0) {
        const depth = (pt, rad) => { const sx = sf(pt[1]); return sx == null ? -1e9 : rad - (sx - pt[0]) * ws / S; };
        // (which foot goes higher - the wall slide's rule, on the standing body: on the turning one it swapped frame to
        // frame, 36 000 m/s^2 at 1/4)
        // (the foot turned in the picture's plane toward the wall slide's pitch by w - by less as it points at the viewer:
        // its pitch seen from the side means nothing there)
        const toWallPitch = (sd, ws, w) => {
          const Rf = r.by['foot_' + sd].R, v = Q.rotate(Rf, rig.by['foot_' + sd].to), kP = smooth((Math.hypot(v[0], v[1]) / V.len(v) - 0.3) / 0.4);
          const dP = (WALL.pitch - (footPitch(rig, Rf, sd, ws) - footPitch(rig, tplR.by['foot_' + sd].R, sd, ws))) * w * kP;
          const sg = footPitch(rig, Q.mul(Q.rotZ(0.01), Rf), sd, ws) > footPitch(rig, Rf, sd, ws) ? 1 : -1;
          return Math.abs(dP) > 1e-4 ? Q.mul(Q.rotZ(sg * dP * Math.PI / 180), Rf) : Rf; };
        const hipGap = sd => { const sx = sf(tplR.by['thigh_' + sd].p[1]); return sx == null ? 0 : (sx - tplR.by['thigh_' + sd].p[0]) * ws; }, hi = hipGap('R') >= hipGap('L') ? 'R' : 'L';
        for (const sd of ['R', 'L']) {
          const tip = r.points['tip_' + sd], yT = inp.y - WALL.feet[sd === hi ? 0 : 1] * S, sxH = st.wsx || (st.wsx = {}), sx0 = sf(yT), sx = sx0 != null ? (sxH[sd] = sx0) : sxH[sd];
          if (sx == null) continue;
          const T = [tip[0] + (sx - ws * WALL.off * S - tip[0]) * wWall, tip[1] + (yT - tip[1]) * wWall, tip[2]], lim = sf(T[1]);
          T[0] -= ws * push(ws, sd, lim != null ? Math.max(0, (T[0] - (lim - ws * WALL.off * S)) * ws) : 0);
          const tz = (j['toes_' + sd] || [0, 0, 0])[0];
          j['toes_' + sd] = [tz + (WALL.toes - tz) * wWall, 0, 0];
          legToTip(rig, r, pose, sd, T, { fo, side: ws, tplFootR: tplR.by['foot_' + sd].R, into: [ws, 0, 0], out: WALL.knee, depth, pole0: kneeDir(r, sd), w: wWall, footR: toWallPitch(sd, ws, wWall) });
        }
        r = R.fk(rig, pose, fo);
      }
    }
    // (and out of a wall at either side - the one she leaves too: the lead leg, up in front, went into it at the
    // take-off: a shoe tip past its surface held on it by the same IK, the knee's plane and the foot's pitch its own)
    for (const W2 of [inp.wall, inp.wallBack]) if (W2 && W2.surf && !(W2 === inp.wall && wWall > 0)) {
      const ws = W2.side, sf = W2.surf; let moved = false;
      const depth = (pt, rad) => { const sx = sf(pt[1]); return sx == null ? -1e9 : rad - (sx - pt[0]) * ws / S; };
      for (const sd of ['R', 'L']) {
        const tip = r.points['tip_' + sd], lim = sf(tip[1]), pu = push(ws, sd, lim != null ? Math.max(0, (tip[0] - (lim - ws * WALL.off * S)) * ws) : 0);
        if (pu < 0.01 * S) continue;
        const lo = tip[0] - ws * pu;
        legToTip(rig, r, pose, sd, [lo, tip[1], tip[2]], { fo, side: ws, into: [ws, 0, 0], out: WALL.knee, depth, pole0: kneeDir(r, sd), w: 0, footR: r.by['foot_' + sd].R });
        moved = true;
      }
      if (moved) r = R.fk(rig, pose, fo);
    }
    st.feet = { R: r.by.shank_R.e.slice(), L: r.by.shank_L.e.slice() };
    st.params = { s, tl, contact, wWall };
    // (the turn done in the air: the air's fall takes over only with the landing at least AIR.tLand[0] away - its legs
    // reach for the ground from there; 0.04 s before the landing the feet came down unprepared, 83 000 m/s^2 at 1/4)
    if (contact || (!inp.onGround && s >= 0.99 && tl > AIR.tLand[0])) st.done = true;
    return pose;
  }

  // THE BAT CLEARS THE HEAD. Running, the bat arm swings forward with the elbow at ~90 deg and the barrel up: from ~4 m/s
  // its axis passed 4 cm from the head's centre (through the head). The carry keeps the barrel BAT_CLEAR cm from the head
  // centre (the head's half length 9.75 + the barrel's radius ~3.3 + a margin) by deviating the wrist further to the
  // ulnar side (the barrel leans back over the shoulder), down to the joint's limit, then by opening the elbow; the least
  // change that clears, so the pose is untouched while it clears anyway [D]. pose.j is changed in place.
  // THE BAT AIMED AT A SPRINT (the user, 2026-12-14: at speed the bat swung through her legs; it should hang down the
  // arm): the barrel points down from the fist, forward and a little out to her right (GAIT.batLow.aim: shares of back,
  // out - beside the thigh, not through it), whatever the arm does; the wrist (flexion, deviation) and the forearm's
  // twist turn it there (the least angle,
  // within their ranges, at most batLow.rate deg/s), k (0..1) of the way from the carry's direction
  function batAim(rig, pose, fo, st, dt, k, dir, proj, groundAt) {
    const R = RIG(), BL = GAIT.batLow, d2r = Math.PI / 180, pr = rig.desc.props.bat, hb = rig.by.hand_R, fb = rig.by.forearm_R, j = pose.j;
    const r = R.fk(rig, pose, fo), ua = r.by.upperarm_R, out = Math.sign(r.by.upperarm_R.p[2] - r.by.upperarm_L.p[2]) || 1;
    // (the direction turns from the carry's to the aim by k; the bat kept BAT_CLEAR + 3 cm off the head's centre)
    const gd = batGrip(rig, k).bat, T1 = V.norm([-dir * BL.aim[0], 1, out * BL.aim[1]]), bt = r.props.bat;
    const T = V.norm(V.lerp(V.norm(V.sub(bt.end, bt.start)), T1, k)), hp = r.by.hand_R.p, hc = r.points.headCentre, S = rig.S;
    const pj = proj || { px: 0, py: 0.4 }, P = v => [v[0] + pj.px * v[2], v[1] - pj.py * v[2], 0];
    // (how far the bat is in the legs: cm, the deepest of 6 points along it in the thighs' and shanks' capsules)
    const rad = rig.desc.radii, legs = [];
    for (const s of ['R', 'L']) legs.push([r.by['thigh_' + s].p, r.by['thigh_' + s].e, rad.thigh[0]], [r.by['shank_' + s].p, r.by['shank_' + s].e, rad.shank[0]]);
    const legIn = Rh => { const dr = V.norm(Q.rotate(Rh, gd)), a0 = V.madd(V.madd(hp, Q.rotate(Rh, pr.grip), S), dr, -pr.gripAt * S);
      let m = 0;
      for (let i = 0; i <= 5; i++) { const u = V.madd(a0, dr, pr.length * S * i / 5);
        for (const [p0, p1, rr] of legs) { const d = V.sub(p1, p0), t = Math.max(0, Math.min(1, V.dot(V.sub(u, p0), d) / V.dot(d, d))); m = Math.max(m, rr + 3 - V.len(V.sub(u, V.madd(p0, d, t))) / S); } }
      // (and the barrel's end off the ground in the picture - the projection draws a point behind lower: a soft push from
      // 12 cm - a third of a leg's -, a hard one from 4)
      const e = V.madd(a0, dr, pr.length * S), gy = groundAt ? groundAt(e[0]) : null;
      if (gy != null) { const dz = (P(e)[1] - gy) / S; m = Math.max(m, (dz + 12) / 3, (dz + 4) * 1.5); }
      return m; };
    const headGap = Rh => { const dr = V.norm(Q.rotate(Rh, gd)), a = V.madd(V.madd(hp, Q.rotate(Rh, pr.grip), S), dr, -pr.gripAt * S), ab = V.scale(dr, pr.length * S);
      const t = Math.max(0, Math.min(1, V.dot(V.sub(hc, a), ab) / V.dot(ab, ab))), d3 = V.len(V.sub(hc, V.madd(a, ab, t))) / S;
      // (and in the picture: the projection's, as the wall slide's)
      const A = P(a), AB = V.sub(P(V.add(a, ab)), A), H = P(hc), t2 = Math.max(0, Math.min(1, V.dot(V.sub(H, A), AB) / Math.max(1e-12, V.dot(AB, AB))));
      return Math.min(d3, V.len(V.sub(H, V.madd(A, AB, t2))) / S); };
    const h0 = (j.hand_R || [0, 0, 0]).slice(), f0 = (j.forearm_R || [0, 0, 0]).slice(), hd = hb.dof, fd = fb.dof;
    const ref = st.batAim || { f: h0[0], d: h0[1], w: f0[2] }, lim = st.batAim && dt > 0 ? BL.rate * dt : 360;
    const box = { f: [Math.max(hd.a[2], ref.f - lim), Math.min(hd.a[3], ref.f + lim)], d: [Math.max(hd.b[2], ref.d - lim), Math.min(hd.b[3], ref.d + lim)],
      w: [Math.max(fd.t[1], ref.w - lim), Math.min(fd.t[2], ref.w + lim)] };
    const cost = a => { const Rf = Q.mul(ua.R, R.clampQuat(fb, R.paramsToQuat(fb, [f0[0], f0[1], a.w])));
      const Rh = Q.mul(Rf, R.clampQuat(hb, R.paramsToQuat(hb, [a.f, a.d, h0[2]])));
      return 1 - V.dot(V.norm(Q.rotate(Rh, gd)), T) + 4e-6 * ((a.f - ref.f) ** 2 + (a.d - ref.d) ** 2 + (a.w - ref.w) ** 2) + Math.max(0, BAT_CLEAR + 3 - headGap(Rh)) / 10 + legIn(Rh) / 4; };
    let a = Object.assign({}, ref);
    for (const c in box) a[c] = Math.max(box[c][0], Math.min(box[c][1], a[c]));
    let c0 = cost(a);
    // (a coarse look over the reachable box first: the descent alone stays in a valley the legs have moved into)
    for (let i = 0; i <= 4; i++) for (let m = 0; m <= 4; m++) for (let n = 0; n <= 2; n++) {
      const b = { f: box.f[0] + (box.f[1] - box.f[0]) * i / 4, w: box.w[0] + (box.w[1] - box.w[0]) * m / 4, d: box.d[0] + (box.d[1] - box.d[0]) * n / 2 }, c2 = cost(b);
      if (c2 < c0 - 1e-7) { a = b; c0 = c2; } }
    for (const stp of [24, 12, 6, 3, 1.5]) for (let rep = 0; rep < 4; rep++) { let moved = false;
      for (const c of ['f', 'd', 'w']) for (const sg of [1, -1]) { const b = Object.assign({}, a); b[c] = Math.max(box[c][0], Math.min(box[c][1], b[c] + sg * stp)); const c2 = cost(b); if (c2 < c0 - 1e-7) { Object.assign(a, b); c0 = c2; moved = true; } }
      if (!moved) break; }
    st.batAim = a; st.batAimErr = Math.acos(Math.max(-1, Math.min(1, 1 - c0))) / d2r;
    // (the answer smoothed over ~0.025 s: neighbouring solutions alternate where a limit - the ground, a leg - is met)
    const sm = st.batAimS = st.batAimS && dt > 0 ? (() => { const e = 1 - Math.exp(-dt / 0.025), o = {}; for (const c of ['f', 'd', 'w']) o[c] = st.batAimS[c] + (a[c] - st.batAimS[c]) * e; return o; })() : Object.assign({}, a);
    j.hand_R = [sm.f, sm.d, h0[2]]; j.forearm_R = [f0[0], f0[1], sm.w]; pose.grip = batGrip(rig, k); pose.gripK = k;
  }
  // the bat's axis in the hand frame turned k (0..1) of GAIT.batLow.regrip about the palm's normal, and add deg more
  // (the swing's finger grip) -> { bat }
  function batGrip(rig, k, add) { const d = rig.desc.props.bat.dir, a = (GAIT.batLow.regrip * k + (add || 0)) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return { bat: [c * d[0] - s * d[1], s * d[0] + c * d[1], d[2]] }; }
  // the grip's next k from cur toward target, the regrip's turn in 0.25 s - back the way it came (the user, 2026-12-14:
  // not on round a full turn)
  function gripStep(cur, target, dt) {
    const stp = Math.max(0, dt) / 0.25;
    return cur + Math.max(-stp, Math.min(stp, target - cur));
  }
  const BAT_CLEAR = 14;
  function batClear(rig, pose, fo) {
    const R = RIG(), S = rig.S;
    const segDist = (p, a, b) => { const ab = V.sub(b, a), t = Math.max(0, Math.min(1, V.dot(V.sub(p, a), ab) / V.dot(ab, ab))); return V.len(V.sub(p, V.madd(a, ab, t))); };
    const gap = () => { const r = R.fk(rig, pose, fo), b = r.props.bat; return segDist(r.points.headCentre, b.start, b.end) / S - BAT_CLEAR; };
    if (gap() >= 0) return 0;
    const j = pose.j, h0 = (j.hand_R || [0, 0, 0]).slice(), f0 = (j.forearm_R || [0, 0, 0]).slice(), devMin = -30;
    const setDev = d => { j.hand_R = [h0[0], d, h0[2]]; }, setEl = e => { j.forearm_R = [f0[0] - e, f0[1], f0[2]]; };
    const solve = (set, a, b) => { let lo = a, hi = b; for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; set(m); if (gap() >= 0) hi = m; else lo = m; } set(hi); return hi; };
    if (h0[1] > devMin) { setDev(devMin); if (gap() >= 0) { solve(setDev, h0[1], devMin); return 1; } }
    setEl(40); if (gap() < 0) return 2;
    solve(setEl, 0, 40);
    return 2;
  }

  // start walking from standing: the gait's feet begin where the standing feet are (both planted), the foot behind the
  // direction of travel lifts off first; inp as for gait(), feet = { R, L } world ankle positions
  // land: { pose, at, foot, swingU } - a landing at speed: the foot ahead (in the air pose) lands at the start of its stance (or `at`
  // of the way through it: out of a roll's crouch the foot is already flat), the other
  // goes on swinging from the angles it has in the air pose (a two-foot start would lift both at once at a run's 22 %
  // stance share: the feet jumped 30 cm)
  function gaitStart(rig, st, inp, feet, land) {
    const R = RIG(), S = rig.S, dir = Math.cos((inp.yaw || 0) * Math.PI / 180) >= 0 ? 1 : -1, d2r = Math.PI / 180;
    // (land.stand: a start from standing - the pose drawn last, the feet down: the foot behind lifts off from where it
    // stands, not from the gait's own toe-off; it jumped 19-24 cm in every start, seen slowed down) [D]
    const stand = land && land.stand ? land.pose : null;
    if (stand) land = null;
    for (const k in st) delete st[k];
    gait(rig, st, Object.assign({}, inp, { dt: 0 }));   // a first call sets up the setup and feet
    // (land.planted: the foot standing in the last pose - off a climb: the stance goes on from it, at the point of the
    // stance its ankle's place to the hip gives - from the contact's ahead to the toe-off, duty x the stride. From the
    // standing feet the foot planted 30 cm ahead slid back to the box over 0.2 s, was left behind, lifted early: both
    // feet in the air, the pelvis dropped 2.6 cm at the next contact, seen slowed down)
    if (land && land.planted) { const s0 = land.planted, ra0 = R.fk(rig, land.pose, { cheat: inp.cheat }), pp = st.params;
      const rel = (feet[s0][0] - ra0.by['thigh_' + s0].p[0]) * dir;
      land = Object.assign({}, land, { foot: s0, at: Math.max(0.02, Math.min(0.9, (pp.ahead - rel) / Math.max(1e-6, pp.duty * pp.Lu))) }); }
    // (land.foot: the foot that lands, whichever is ahead - the front aerial's kick foot, the other leg up in front)
    // (land.phase: the cycle's phase handed over - off a climb that ended in the walk's rhythm -, land.swing { s: u } the
    // feet in the air and their swings' share done; the others stand where they are)
    if (land && land.phase != null) land = Object.assign({}, land, { foot: null, at: null });
    const duty = st.params.duty, behind = land && land.foot ? (land.foot === 'R' ? 'L' : 'R') : (feet.R[0] - feet.L[0]) * dir < 0 ? 'R' : 'L', ahead = behind === 'R' ? 'L' : 'R';
    const pOf = (ph, s) => (ph + (s === 'R' ? 0 : 0.5)) % 1;
    st.phase = land && land.phase != null ? land.phase - Math.floor(land.phase) : land ? pOf(land.at != null ? land.at * duty : 0.03, ahead) : behind === 'R' ? (duty + 0.02) % 1 : (duty + 0.02 + 0.5) % 1;
    const fo = { cheat: inp.cheat }, ra = land ? R.fk(rig, land.pose, fo) : null;
    for (const s of ['R', 'L']) {
      const f = st.feet[s], a = feet[s];
      f.extra = 0; f.p = pOf(st.phase, s);
      if (land && (land.phase != null ? land.swing && land.swing[s] != null : s !== ahead)) {
        // (the swing goes on from the leg's angles in the air: thigh and shank from the vertical, in the facing frame)
        const fwd = Q.rotate(ra.Rw, [1, 0, 0]), up = Q.rotate(ra.Rw, [0, 1, 0]), H = ra.by['thigh_' + s].p, K = ra.by['shank_' + s].p, E = ra.by['shank_' + s].e;
        const ang = (p0, p1) => { const v = V.sub(p1, p0); return Math.atan2(V.dot(v, fwd), -V.dot(v, up)) / d2r; };
        // (swingU: the swing goes on from there - a leg already forward)
        f.stance = false; f.pLo = f.p; f.u0 = f.u = land.phase != null ? land.swing[s] : land.swingU || 0; f.loAng = [ang(H, K), ang(K, E)];
        continue;
      }
      f.stance = true;
      // the heel's position below that ankle, on the ground there (inp.ground as in gait())
      const fh = footholdAt(S, dir, x => { const g = inp.ground ? inp.ground(x, inp.y) : inp.y; return g == null || !isFinite(g) ? null : g; }, a[0] - dir * 6 * S, true, inp.y);
      f.fp = [fh.x, fh.y, a[2]]; f.slope = fh.slope;
    }
    if (stand) {
      // (the leg's angles from the vertical, the ankle's and the toes' as drawn: the swing's start - as a landing's)
      const rs = R.fk(rig, stand, fo), fwd = Q.rotate(rs.Rw, [1, 0, 0]), up = Q.rotate(rs.Rw, [0, 1, 0]), f = st.feet[behind];
      const ang = (p0, p1) => { const v = V.sub(p1, p0); return Math.atan2(V.dot(v, fwd), -V.dot(v, up)) / d2r; };
      const H = rs.by['thigh_' + behind].p, K = rs.by['shank_' + behind].p, E = rs.by['shank_' + behind].e;
      f.loAng = [ang(H, K), ang(K, E)]; f.loW = feet[behind].slice(); f.loOff = null;
      f.relLo = f.relW = R.quatToParams(rig.by['foot_' + behind], Q.mul(Q.conj(rs.by['shank_' + behind].R), rs.by['foot_' + behind].R))[0];
      f.toeLo = Math.max(0, R.quatToParams(rig.by['toes_' + behind], Q.mul(Q.conj(rs.by['foot_' + behind].R), rs.by['toes_' + behind].R))[0]);
    }
    st.gW = null; st.lowF = null; st.hwKey = st.hwRaw = null; st.hwOff = st.hwOffV = 0;   // (the support level starts on these feet)
    st.x = inp.x;
    // (the pelvis starts from the drawn pose's angles - gait())
    const p0 = land ? land.pose : stand;
    st.pelFrom = p0 ? (p0.q && p0.q.pelvis ? R.quatToParams(rig.by.pelvis, p0.q.pelvis) : (p0.j && p0.j.pelvis || [0, 0, 0]).slice()) : null; st.pelT = 0;
    // the first frame's pose on the standing feet (the first call's pose had the gait's own footprints: a one-frame knee
    // bend in every start)
    return gait(rig, st, Object.assign({}, inp, { dt: 0 }));
  }

  function selfTest() {
    const segDist = (p, a, b) => { const ab = V.sub(b, a), t = Math.max(0, Math.min(1, V.dot(V.sub(p, a), ab) / V.dot(ab, ab))); return V.len(V.sub(p, V.madd(a, ab, t))); };
    const R = RIG(), rig = R.build(R.DEFAULT), res = [], ok = (name, c, info) => res.push({ name, ok: !!c, info: info || '' });
    const S = rig.S, st = {}, fo = { cheat: { pelvis: 10, chest: 20, head: 25 } };
    let slip = 0, lift = 0, com = 0, comMin = Infinity, comMax = -Infinity, ankle0 = null, wMin = 1, wMax = -1;
    for (let t = 0; t <= 90; t += 0.05) {
      const pose = idle(rig, t, { x: 0, y: 0, yaw: 0, state: st, cheat: fo.cheat }), r = R.fk(rig, pose, fo);
      const a = [r.by.shank_R.e, r.by.shank_L.e];
      if (!ankle0) ankle0 = a;
      slip = Math.max(slip, V.len(V.sub(a[0], ankle0[0])), V.len(V.sub(a[1], ankle0[1])));
      for (const k of ['heel_R', 'ball_R', 'heel_L', 'ball_L']) lift = Math.max(lift, Math.abs(r.points[k][1]));
      comMin = Math.min(comMin, r.comBody[0]); comMax = Math.max(comMax, r.comBody[0]);
      const ws = r.by.pelvis.p[2]; wMin = Math.min(wMin, ws); wMax = Math.max(wMax, ws);
      const heel = Math.min(r.points.heel_R[0], r.points.heel_L[0]), toe = Math.max(r.points.tip_R[0], r.points.tip_L[0]);
      if (r.comBody[0] < heel || r.comBody[0] > toe) com++;
    }
    ok('idle: ankles stay planted (90 s)', slip < 0.02 * S, 'max ' + (slip / S).toFixed(3) + ' cm');
    ok('idle: soles stay on the ground', lift < 0.3 * S, 'max ' + (lift / S).toFixed(2) + ' cm');
    ok('idle: centre of mass over the feet', !com, com + ' frames outside; AP range ' + ((comMax - comMin) / S).toFixed(2) + ' cm');
    ok('idle: weight shifts happen', (wMax - wMin) / S > 2, 'pelvis lateral range ' + ((wMax - wMin) / S).toFixed(1) + ' cm');
    // gait at constant speeds (120 Hz): the ball of a planted foot stays put, the cadence follows the model, the walking
    // bob against the measured 2.7 cm at 0.7 m/s and 4.8 cm at 1.6 m/s (Orendurff et al. 2004 [M])
    for (const vms of [0.7, 1.6, 3.5, 6.0, 9.5]) {
      const gs = {}, vu = vms * 100 * S, dt = 1 / 120;
      let x = 0, slipMax = 0, ymin = Infinity, ymax = -Infinity, strikes = 0, prev = null, ball0 = null, prev0 = null, pen = 0, t0 = null;
      let batMin = Infinity;
      for (let i = 0; i < 120 * 6; i++) {
        x += vu * dt;
        const pose = gait(rig, gs, { x, y: 0, vx: vu, dt, yaw: 0, cheat: fo.cheat }), r = R.fk(rig, pose, fo);
        if (i < 240) continue;   // settle
        const st = gs.feet.R.stance, pv = gs.feet.R.pivot, pt = pv === 'heel' ? r.points.heel_R : pv === 'tip' ? r.points.tip_R : r.points.ball_R;
        if (st && !prev) { strikes++; if (t0 == null) t0 = i; }
        if (st && pv !== ball0) { ball0 = pv; prev0 = pt.slice(); }      // a new pivot: its position is the reference
        else if (st && prev0) slipMax = Math.max(slipMax, Math.abs(pt[0] - prev0[0]), Math.abs(pt[1] - prev0[1]));
        if (!st) ball0 = null;
        prev = st;
        ymin = Math.min(ymin, r.comBody[1]); ymax = Math.max(ymax, r.comBody[1]);   // the centre of mass (as measured)
        for (const k of ['heel_R', 'ball_R', 'tip_R', 'heel_L', 'ball_L', 'tip_L']) pen = Math.max(pen, r.points[k][1]);
        batMin = Math.min(batMin, segDist(r.points.headCentre, r.props.bat.start, r.props.bat.end) / S);
      }
      const gp = gaitParams(vms, gs.params.run), fsMeas = strikes / (480 / 120), bob = (ymax - ymin) / S;
      ok('gait ' + vms + ' m/s (' + (gs.params.run ? 'run' : 'walk') + '): the contact point does not slide', slipMax < 0.2 * S, 'max ' + (slipMax / S).toFixed(2) + ' cm');
      ok('gait ' + vms + ' m/s: cadence', Math.abs(fsMeas - gp.fs) / gp.fs < 0.3, 'strides/s ' + fsMeas.toFixed(2) + ' vs ' + gp.fs.toFixed(2) + ', stride ' + gp.L.toFixed(2) + ' m, stance ' + gs.params.duty.toFixed(2) + ' (measured ' + gp.duty.toFixed(2) + ')');
      ok('gait ' + vms + ' m/s: soles not below the ground', pen < 0.3 * S, 'max ' + (pen / S).toFixed(2) + ' cm; centre-of-mass bob ' + bob.toFixed(1) + ' cm' + (vms === 0.7 ? ' (measured 2.7)' : vms === 1.6 ? ' (measured 4.8)' : gs.params.run ? ' (women ~' + lerpTab(GAIT.run.bob, vms).toFixed(1) + ')' : ''));
      ok('gait ' + vms + ' m/s: the bat clears the head', batMin >= BAT_CLEAR - 0.1, 'bat axis ' + batMin.toFixed(1) + ' cm from the head centre (min ' + BAT_CLEAR + ')');
    }
    // a standing start into a sprint at the playground's acceleration (2600 u/s^2 = 104 m/s^2, 60 Hz): no squat, no dip
    // when the first foot lands (the pelvis no lower than in the steady run)
    { const gs = {}, dt = 1 / 60, rt = R.fk(rig, R.ground(rig, { j: R.POSES.stand, yaw: 0 }, 0, 0, fo), fo), y0 = rt.by.pelvis.p[1];
      const feet = { R: rt.by.shank_R.e, L: rt.by.shank_L.e };
      let x = 0, vx = 0, dropStart = 0, dropRun = 0;
      for (let i = 0; i < 240; i++) {
        vx = Math.min(240, vx + 2600 * dt); x += vx * dt;
        const inp = { x, y: 0, vx, dt, yaw: 0, cheat: fo.cheat }, pose = i ? gait(rig, gs, inp) : gaitStart(rig, gs, inp, feet), d = (R.fk(rig, pose, fo).by.pelvis.p[1] - y0) / S;
        if (i < 30) dropStart = Math.max(dropStart, d); else dropRun = Math.max(dropRun, d);
      }
      ok('standing start into a sprint: no squat', dropStart <= dropRun + 0.5, 'pelvis drop ' + dropStart.toFixed(1) + ' cm in the first 0.5 s, ' + dropRun.toFixed(1) + ' cm running');

    }
    // the air: a full jump with a double jump at its apex, over flat ground (the playground's physics: 2200 u/s^2,
    // 720 / 640 u/s, 120 Hz): the centre of mass on the box's path (above 0.8 m, where the ground does not push the feet),
    // the salto a full turn, done before the contact
    { const gs = {}, g = 2200, dt = 1 / 120, base = RIG().POSES.stand, ground = () => 0;
      const c0 = R.fk(rig, R.ground(rig, { j: base, yaw: 0 }, 0, 0, fo), fo).com;
      let x = 0, y = 0, vx = 120, vy = -720, err = 0, spinMax = 0, spinAtLand = null, i = 0;
      airStart(rig, gs, { kind: 'jump' });
      for (; i < 600; i++) {
        vy += g * dt; x += vx * dt; y += vy * dt;
        if (i === 38) { vy = -640; airDouble(gs, true); }
        if (y >= 0) break;
        const pose = air(rig, gs, { x, y, vx, vy, g, dt, yaw: 0, cheat: fo.cheat, base, ground }), r = R.fk(rig, pose, fo);
        if (y < -20) err = Math.max(err, V.len(V.sub(r.com, V.add(c0, [x, y, 0]))) / S);
        spinMax = Math.max(spinMax, Math.abs(pose.spin || 0)); spinAtLand = pose.spin || 0;
      }
      ok('air: the centre of mass on the physics path', err < 0.5, 'max ' + err.toFixed(2) + ' cm off');
      ok('air: the double jump\'s salto turns once, done by the contact', Math.abs(spinMax - 2 * Math.PI) < 0.05 && Math.abs(spinAtLand) < 1e-6, 'turned ' + (spinMax * 180 / Math.PI).toFixed(0) + ' deg; landed after ' + (i * dt).toFixed(2) + ' s');
      const L0 = landing(720, g), L1 = landing(300, g);
      ok('landing: a full jump lands soft, a hop stiff', L0.knee >= 80 && L0.knee <= 117 && L1.knee < 60, 'full jump: drop ' + L0.h.toFixed(2) + ' m equivalent -> knee ' + L0.knee.toFixed(0) + ' deg in ' + (L0.tp * 1000).toFixed(0) + ' ms; hop: ' + L1.h.toFixed(2) + ' m -> ' + L1.knee.toFixed(0) + ' deg');
    }
    // the roll (120 Hz, flat ground, from a double jump's landing pose): one full turn; the body always on the ground
    // (its lowest point within 2 cm of it), nothing more than 2.5 cm in it, what the hands hold included; the head
    // never bears; a pinned foot's ball joint stays put
    for (const vms of [3, 6, 9.6]) {
      const as = {}, rs = {}, g = 2200, dt = 1 / 120, base = R.POSES.stand, ground = () => 0, vx = vms * 100 * S;
      let x = 0, vy = 900, y = -30, last = null, lx = 0, ly = 0;
      airStart(rig, as, { kind: 'jump' });
      for (let i = 0; i < 60 && y < 0; i++) { vy += g * dt; x += vx * dt; y = Math.min(0, y + vy * dt); last = air(rig, as, { x, y, vx, vy, g, dt, yaw: 0, cheat: fo.cheat, base, ground }); lx = x; ly = y; }
      rollStart(rig, rs, { prevPose: last, prevX: lx, prevY: ly });
      let n = 0, deep = -Infinity, float = -Infinity, head = Infinity, drift = 0, spinMax = 0, prev = {};
      while (!rs.done && n < 240) {
        x += vx * dt; n++;
        const pose = roll(rig, rs, { x, y: 0, vx, dt, yaw: 0, cheat: fo.cheat, base, ground }), r = R.fk(rig, pose, fo);
        deep = Math.max(deep, groundPen(rig, r, ground, 0, true) / S); float = Math.max(float, -groundPen(rig, r, ground, 0) / S);
        head = Math.min(head, -r.points.headCentre[1] / S - 9.5); spinMax = Math.max(spinMax, -(pose.spin || 0));
        for (const s of ['R', 'L']) { const pn = rs.pin[s], m = r.by['foot_' + s].e; if (pn && prev[s] && prev[s].pn === pn) drift = Math.max(drift, V.len(V.sub(m, prev[s].m)) / S); prev[s] = pn ? { pn, m: m.slice() } : null; }
      }
      ok('roll at ' + vms + ' m/s: one turn, on the ground, nothing in it', rs.done && Math.abs(spinMax - 2 * Math.PI) < 0.05 && deep < 2.5 && float < 2 && head > 1 && drift < 1,
        (n * dt).toFixed(2) + ' s, turned ' + (spinMax * 180 / Math.PI).toFixed(0) + ' deg; deepest ' + deep.toFixed(1) + ' cm (props included), highest ' + float.toFixed(1) + ' cm off it; head ' + head.toFixed(1) + ' cm clear; a pinned ball joint moved ' + drift.toFixed(2) + ' cm');
    }
    // the wall slide, either side: the shoe tips WALL.off from the surface at their heights, the planted arm's wrist
    // WALL.offArm - an empty hand's WALL.palm -, nothing of the body or the props in the wall, the centre of mass the
    // standing one's (within 1 cm)
    for (const side of [1, -1]) {
      const st = {}, x = 0, y = 0, edge = x + side * 9, yaw = side > 0 ? 0 : -180, base = R.POSES.stand;
      const pose = wall(rig, st, { x, y, side, edge, dt: 1 / 60, yaw, cheat: fo.cheat, base }), r = R.fk(rig, pose, fo);
      const tc = R.fk(rig, R.ground(rig, { j: base, yaw }, x, y, fo), fo).com, gap = p => (edge - p[0]) * side / S;
      const tips = ['R', 'L'].map(s => r.points['tip_' + s]).sort((a, b) => a[1] - b[1]);
      let feet = 0;
      tips.forEach((m, i) => { feet = Math.max(feet, Math.abs(gap(m) - WALL.off), Math.abs(-m[1] / S - WALL.feet[i])); });
      const wrist = Math.abs(gap(r.by['forearm_' + st.arm].e) - (R.held(rig.desc, 'hand_' + st.arm) ? WALL.offArm : WALL.palm));
      let pen = -Infinity, penP = -Infinity;
      for (const [c, rad, nm] of bodySpheres(rig, r, true)) { const v = rad - gap(c); if (r.props[nm.replace(/[01]$/, '')]) penP = Math.max(penP, v); else pen = Math.max(pen, v); }
      const com = V.len(V.sub(r.com, tc)) / S;
      ok('wall slide, the wall on the ' + (side > 0 ? 'right' : 'left') + ': feet and hand on it, nothing in it', feet < 1 && wrist < 1 && pen < 1 && penP < 1 && com < 1,
        'shoe tips ' + feet.toFixed(2) + ' cm off their places, wrist ' + wrist.toFixed(2) + ' cm; deepest in the wall: body ' + pen.toFixed(1) + ' cm, props ' + penP.toFixed(1) + ' cm; centre of mass ' + com.toFixed(2) + ' cm off');
    }
    // the slide down a straight slope (60 Hz, 2 s at 4 m/s along it, 45 and 60 deg, either way; after 0.5 s): both heels
    // on the slope (within 2 cm, perpendicular), nothing of the body or the props more than 2.5 cm in it, no limb jumping
    for (const [a, side] of [[45, 1], [45, -1], [60, 1], [60, -1]]) {
      const st = {}, dt = 1 / 60, ta = Math.tan(a * Math.PI / 180), ca = Math.cos(a * Math.PI / 180), base = R.POSES.stand, yaw = side > 0 ? 0 : -180;
      const surf = xx => side * xx * ta, surface = xx => surf(xx);
      let x = 0, heel = 0, pen = -Infinity, penN = '', d2 = 0, prev = [];
      slideStart(rig, st, {});
      for (let i = 0; i < 120; i++) {
        x += side * 4 * 100 * S * ca * dt;
        const y = surf(x - side * 9);
        const pose = slide(rig, st, { x, y, side, surface, dt, yaw, cheat: fo.cheat, base }), r = R.fk(rig, pose, fo);
        const NM = ['hand_R', 'hand_L', 'foot_R', 'foot_L', 'head', 'pelvis'], rel = NM.map(id => [(r.by[id].e[0] - x) / S, (r.by[id].e[1] - y) / S]);
        prev.push(rel); if (prev.length > 3) prev.shift();
        if (i < 30) continue;
        rel.forEach((q, k) => { d2 = Math.max(d2, Math.hypot(q[0] - 2 * prev[1][k][0] + prev[0][k][0], q[1] - 2 * prev[1][k][1] + prev[0][k][1])); });
        for (const s2 of ['R', 'L']) { const hp = r.points['heel_' + s2]; heel = Math.max(heel, Math.abs((surf(hp[0]) - hp[1]) / S * ca)); }
        for (const [c, rad, nm] of bodySpheres(rig, r, true)) { const v = rad - (surf(c[0]) - c[1]) / S * ca; if (v > pen) { pen = v; penN = nm; } }
      }
      ok('slide, ' + a + ' deg down to the ' + (side > 0 ? 'right' : 'left') + ' at 4 m/s: on the heels, nothing in the slope, smooth', heel < 2 && pen < 2.5 && d2 < 35,
        'heels ' + heel.toFixed(2) + ' cm off the slope; deepest ' + pen.toFixed(1) + ' cm (' + penN + '); largest jump ' + d2.toFixed(1) + ' cm');
    }
    return res;
  }

  Rock.actor = Rock.actor || {};
  Rock.actor.motion = { batGrip, gripStep, propFree, SLIDE, slide, slideStart, IDLE, CROUCH, BRAKE, brakeAt, AIR, LAND, ROLL, air, airStart, airDouble, predictLanding, landing, landAt, roll, rollStart, CART, cartStart, cartwheel, spinOf, groundPen, bodySpheres, WALL, wall, SLOPE, slope, slopeStart, idle, weight, GAIT, gaitParams, gaitCycle, gait, gaitStart, batClear, BAT_CLEAR, selfTest };
  (Rock.modules = Rock.modules || {}).actorMotion = actorMotionModule;
})(globalThis.Rock = globalThis.Rock || {});
