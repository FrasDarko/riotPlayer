/*
 * actor/motion.js - pose GENERATORS for the player skeleton (pure, no DOM; docs/animation/PLAN.md layer 2).
 * Phase 2a: IDLE (quiet standing). Every number of IDLE is sourced in docs/animation/notes/idle_standing_breathing.md
 * ([V] read in the source, [S] secondary, [D] our derivation); see IDLE's comments.
 *
 * idle(rig, t, opts) -> pose (for Rock.actor.rig.fk)
 *   t = time in seconds; opts = { base: joint parameters of the standing pose (default POSES.stand), yaw, x, y (the
 *   physics position: the feet, on the ground), exertion (0 = rested ... 1 = right after a sprint), amp (0..1, scales
 *   the idle motion, e.g. fading it out when she starts to move), state ({} kept between calls: breathing phase),
 *   cheat, seed }
 *   The FEET STAY PLANTED: their ankles are anchored where the standing template puts them and the legs reach them
 *   with the two-bone IK (Rock.actor.ik), so the pelvis can sway and shift its weight while the soles stay on the ground.
 *   - breathing: b(t) in 0..1 (inspiration rising over the inspiratory share of the cycle, expiration falling); the
 *     chest cross-sections grow (pose.breath, used by Rock.actor.project), the clavicles rise, the chest extends a little
 *     and the neck compensates so the gaze stays level. Rate and depth follow `exertion`.
 *   - antero-posterior sway: the body leans about the ankles as an inverted pendulum (ankle strategy, Winter 1995)
 *   - weight shift: the pelvis moves over the loaded leg and drops on the unloaded side (hip load / unload strategy,
 *     Winter 1995; shifts at intervals, Duarte & Zatsiorsky 1999); the unloaded knee bends by itself through the IK,
 *     the spine bends back so the head stays over the feet.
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
  const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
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

  function idle(rig, t, opts) {
    opts = opts || {};
    const R = RIG(), P = Object.assign({}, IDLE, opts.params), S = rig.S, yaw = opts.yaw || 0, amp = opts.amp != null ? opts.amp : 1;
    const ex = Math.max(0, Math.min(1, opts.exertion || 0)), seed = opts.seed || 1, st = opts.state || {};
    const base = opts.base || R.POSES.stand, fo = { cheat: opts.cheat, rhythm: opts.rhythm };
    // template: the standing pose with its soles on the ground at (x, y)
    const tpl = R.ground(rig, { j: base, yaw }, opts.x || 0, opts.y || 0, fo), rt = R.fk(rig, tpl, fo);
    // the feet: where the standing template puts them, or (after walking) where they are (opts.anchors: world ankle
    // positions); opts.settle = { R | L: { from, t, dur } } moves a foot from `from` to its anchor in a short step
    const anchor = { R: rt.by.shank_R.e, L: rt.by.shank_L.e }, footR = { R: rt.by.foot_R.R, L: rt.by.foot_L.R };
    if (opts.anchors) for (const s of ['R', 'L']) if (opts.anchors[s]) anchor[s] = opts.anchors[s];
    if (opts.settle) for (const s of ['R', 'L']) { const st2 = opts.settle[s];
      if (st2 && st2.t < st2.dur) { const u = smooth(st2.t / st2.dur), a2 = V.lerp(st2.from, anchor[s], u); anchor[s] = [a2[0], a2[1] - Math.sin(Math.PI * u) * 6 * rig.S, a2[2]]; } }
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
    const pose = { j, q: {}, root, yaw, breath: b };
    // the pelvis drops until both legs reach their ankles (the loaded leg straightens, as in relaxed standing; its hip
    // rises with the obliquity and the lean)
    let r1 = R.fk(rig, pose, fo);
    for (let it = 0; it < 3; it++) {
      let ex = 0;
      for (const s of ['R', 'L']) {
        const sh = rig.by['shank_' + s], reach = (V.len(sh.at) + V.len(sh.to)) * S * 0.9985;
        ex = Math.max(ex, V.len(V.sub(anchor[s], r1.by['thigh_' + s].p)) - reach);
      }
      if (ex <= 0) break;
      pose.root = root = [root[0], root[1] + ex * 1.05, root[2]];
      r1 = R.fk(rig, pose, fo);
    }
    // legs: reach the anchored ankles, knees toward the front; feet keep the template's world orientation
    for (const s of ['R', 'L']) {
      const ik = IK().twoBone(rig, r1, 'thigh_' + s, 'shank_' + s, anchor[s], fwd, 1);
      pose.q['thigh_' + s] = ik.qUpper; pose.q['shank_' + s] = ik.qLower;
      const Rth = Q.mul(r1.by.pelvis.R, ik.qUpper), Rsh = Q.mul(Rth, ik.qLower);
      pose.q['foot_' + s] = Q.mul(Q.conj(Rsh), footR[s]);
    }
    return pose;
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
      // the range: walking's 8.1 matches Chung's walking thorax range) -> she carries a bat and a bottle: +-8.7 [D];
      // the opposite shoulder most forward when the swing leg is most forward (Novacheck [M]), ~80-100 % from the
      // contact, the shoulders ~74-94 deg behind the pelvis (Pontzer [M]) -> phase 0.9 [D]; the head turns 0.26 x the
      // shoulders (6.1 / 23.75, Pontzer [M])
      thoraxYaw: 8.7, thoraxPhase: 0.9, headShare: 0.26,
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
    // loads: 1.2 kg per arm cut the shoulder yaw by 26 % (Pontzer 2009 [M]); the bottle about doubles the arm's inertia
    // at the shoulder, the bat more (our computation, notes/running_fullbody.md 8b-5) -> the bottle arm 0.75, the bat
    // arm 0.6 x the free swing [D]
    batArm: 0.6, bottleArm: 0.75,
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
    levelOmega: 18   // the walking support level's spring (1/s; settles in ~0.3 s) [D]
  };
  // the envelope of the ground near world x (GAIT.foothold): the highest of the ground at x and of the ground at the
  // points of a fixed world grid within reach, each lowered by k x its distance (y down: the smallest g + k |dx|).
  // The grid is fixed in the world so the swing floor and the footprint test see the same samples.
  function envelopeAt(S, probe, x) {
    const F = GAIT.foothold, step = F.every * S, g0 = probe(x);
    let m = g0 == null ? Infinity : g0;
    for (let i = Math.ceil((x - F.reach * S) / step), i1 = Math.floor((x + F.reach * S) / step); i <= i1; i++) {
      const xi = i * step, g = probe(xi); if (g != null) m = Math.min(m, g + F.k * Math.abs(xi - x));
    }
    return m;
  }
  // the footprint for a heel whose nominal position is hx: { x, y, slope (deg, toes up +) }. probe(x) -> the ground's y
  // below x (y down) or null; fixed: no search (a foot that is already standing there). A place is good when heel and
  // ball are on the ground, the slope between them is at most maxSlope and the foot lying on that line (heel, mid-foot,
  // ball, toe tip) is nowhere below the envelope by more than bump - no bump under the foot, no riser just ahead of the
  // toes, no drop just behind the heel: the swing that ends there and the one that starts there stay above the envelope
  // - and the mid-foot and the toe tip have ground at most drop below them (the toes push off there).
  function footholdAt(S, dir, probe, hx, fixed, fallbackY) {
    const F = GAIT.foothold, at = (h, d) => probe(h + dir * d * S);
    for (const o of fixed ? [0] : F.shifts) {
      const h = hx + dir * o * S, gh = at(h, 0), gb = at(h, 18.4);
      if (gh == null || gb == null) continue;
      const sl = Math.atan2(gh - gb, 18.4 * S) * 180 / Math.PI;
      if (Math.abs(sl) > F.maxSlope) continue;
      const line = d => gh + (gb - gh) * d / 18.4;
      if (!fixed && [0, 9, 18.4, 26.3].some(d => envelopeAt(S, probe, h + dir * d * S) < line(d) - F.bump * S)) continue;
      // (the toes push off: ground under the mid-foot and the toe tip, not an overhang)
      if (!fixed && [9, 26.3].some(d => { const g = at(h, d); return g == null || g > line(d) + F.drop * S; })) continue;
      return { x: h, y: gh, slope: sl };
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
  function modeSetup(rig, v, run) {
    const G = GAIT, W = run ? G.run : G.walk, S = rig.S, gp = gaitParams(v, run), d2r = Math.PI / 180;
    const val = x => typeof x === 'number' ? x : lerpTab(x, v);
    const T = V.len(rig.by.shank_R.at), Lsh = V.len(rig.by.shank_R.to), Lu = gp.L * 100 * S;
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
    ic = scaleA(ic, kAng); toA = scaleA(toA, kAng);
    const msA = [ms1[0] * kAng, ms1[0] * kAng - (ms1[0] - ms1[1]), ms1[2]];
    const ahead = (T * Math.sin(ic[0] * d2r) + Lsh * Math.sin(ic[1] * d2r)) * S, behind = -(T * Math.sin(toA[0] * d2r) + Lsh * Math.sin(toA[1] * d2r)) * S;
    const duty = Math.max(0.15, Math.min(0.75, (ahead + behind + roll) / Lu));
    // swing keys after the peak knee flexion (walk: the hip's swing maximum; run: knee drive and terminal swing)
    // (the keys lead to the measured contact pose; the contact pose was scaled with the stance above, so the keys move
    // with it, more toward the contact - no lurch onto a contact angle the keys did not lead to [D])
    const icRaw = WA ? WA.ic : lerpVec(W.ic, v), dI = [ic[0] - icRaw[0], ic[1] - icRaw[1]];
    const keys = (WA ? [WA.late] : lerpKeys(W.swingKeys, v)).filter(k => k[0] > sp[2] + 0.02 && k[0] < 0.99)
      .map(([u, a, b]) => { const w = Math.pow((u - sp[2]) / (1 - sp[2]), 2); return [u, a + dI[0] * w, b + dI[1] * w]; });
    return { run, fs: gp.fs, L: gp.L, Lu, duty, dutyMeas: gp.duty, sf: gp.sf, kAng, ic, toA, msA, sp, keys, alpha, toeOff, toeMax,
      strikeRel, ahead, heelRocker: W.heelRocker, heelOff: W.heelOff, swingPlantar: W.swingPlantar, dfMax: W.dfMax,
      stepWidth: W.stepWidth, toeOut: W.toeOut, yawA: val(W.pelvisYaw), obl: val(W.obliquity), tilt: val(W.tilt),
      tiltWave: run ? 2.75 : 1, armA: val(W.armAmp), el: val(W.elbow), lean: run ? val(W.lean) : 0, trunkWave: W.trunkWave || 0,
      yawPhase: W.yawPhase || 0, oblPhase: W.oblPhase || 0, armMean: W.armMean || 0, elAmp: val(W.elbowAmp || 0),
      // the thorax's rotation in space: walking against the pelvis (thoraxSpace x its rotation, opposite), running its
      // own wave; the head's share of it
      thA: run ? W.thoraxYaw : W.thoraxSpace * val(W.pelvisYaw), thPhase: run ? W.thoraxPhase : (W.yawPhase || 0) + 0.5, headShare: W.headShare || 0 };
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
    const Pw = modeSetup(rig, Math.min(v, G.switchUp + 0.4), false), Pr = modeSetup(rig, Math.max(v, G.switchDown - 0.4), true);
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
    const F = G.foothold, foothold = hx => footholdAt(S, dir, probe, hx, false, st.gY);
    const footprint = (s, hx) => { const fh = foothold(hx); return { fp: V.add([fh.x, fh.y, 0], V.scale(right, (s === 'R' ? 1 : -1) * P.stepWidth * S)), slope: fh.slope }; };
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
    const floorAt = (ax, a) => { let m = Infinity;
      for (const [x0, y0] of SOLE) { const r = rot2(x0, y0, a); m = Math.min(m, envelopeAt(S, probe, ax + dir * r[0] * S) + r[1] * S); }
      return m + yShift; };   // (no ground anywhere near: no floor)
    // a swing foot clears that floor by dorsiflexing first (the dorsiflexors lift the toes in the swing), up to the foot
    // dof's limit, and only then by raising the ankle: -> { y: the lowest the ankle may be, rel: the ankle angle used }
    // (shank: the shank's angle, rel0: the planned ankle angle, kb / pk: the blend into the world pitch pk before contact)
    const clearSwing = (s, ax, ay, shank, rel0, kb, pk) => {
      const lim = rig.by['foot_' + s].dof.a[3] - 2, lowFor = ra => floorAt(ax, ((1 - kb) * (shank + ra) + kb * pk) * d2r), low = lowFor(rel0);
      if (ay <= low + 1e-4 || kb >= 1 || rel0 >= lim) return { y: low, rel: rel0 };
      const lowMax = lowFor(lim);
      if (lowMax < ay) return { y: lowMax, rel: lim };
      let lo = rel0, hi = lim;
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
      else if (f.stance && p >= duty && !wrapped) { f.stance = false; f.pLo = p; }      // toe-off
      else if (!f.stance && wrapped) {                                                                  // contact
        f.stance = true; f.extra = 0; touched = true; f.landed = true;
        Object.assign(f, footprint(s, heelFor(inp.x - dir * p * Lu)));
      }
      f.p = p;
      let res;
      if (f.stance) {
        const u = Math.min(1, p / duty);
        res = stanceFoot(f, u, f.extra);
        if (s === 'R') stanceR = Math.sin(Math.PI * u); else stanceL = Math.sin(Math.PI * u);
        info[s] = { u };
      } else {
        const u = p >= f.pLo ? Math.min(1, (p - f.pLo) / Math.max(1e-6, 1 - f.pLo)) : 1;
        // SWING, driven by the measured angles (thigh and shank from the vertical) through its keys, the walk and run
        // curves mixed: lift-off (the stance leg's last angles), the peak knee flexion, the knee drive, contact
        const a0 = f.loAng || P.ic;
        const curve = M => hermiteKeys([[0, a0[0], a0[1]], [M.sp[2], M.sp[0], M.sp[0] - M.sp[1]]].concat(M.keys, [[1, M.ic[0], M.ic[1]]]), u);
        const aw = curve(Pw), ar = curve(Pr), ang = [aw[0] + (ar[0] - aw[0]) * runK, aw[1] + (ar[1] - aw[1]) * runK];
        const pt = u < 0.5 ? -toeOff * (1 - smooth(u / 0.5)) : alpha * smooth((u - 0.5) / 0.5);
        res = { ankle: null, pitch: pt, ang, zoff: V.scale(right, side * P.stepWidth * S) };
        // the next footprint, predicted from the current speed every frame (Johansen 2009); the swing ends on it: its
        // search shift and its slope (the height: placeSwing)
        const nom = heelFor(inp.x + dir * (1 - p) * Lu), pr = foothold(nom);
        f.pred = pr; res.pitch += pr.slope * smooth((u - 0.5) / 0.5);
        res.off = { dx: (pr.x - nom) * smooth(u) };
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
    add('spine1', 0, -(P.tilt + 0.84 * tiltWave) + 0.3 * lean); add('spine2', 0, 0.25 * lean + 0.6 * trunkWave); add('spine3', 0, 0.15 * lean + 0.4 * trunkWave);   // lumbar compensation (Schache 2002 [M]) + the trunk's lean
    add('spine1', 1, -0.5 * obl); add('spine2', 1, -0.3 * obl);
    // the thorax's rotation in space (walking: against the pelvis; running: its own wave behind the pelvis), the twist
    // relative to the pelvis mostly mid-thoracic; the neck takes it back but for the head's share
    const thYaw = P.thA * Math.cos(2 * Math.PI * (pR - P.thPhase)), tw = thYaw - pyaw;
    add('spine1', 2, 0.15 * tw); add('spine2', 2, 0.5 * tw); add('spine3', 2, 0.35 * tw);
    add('neck', 0, -0.6 * lean); add('neck', 2, -(1 - P.headShare) * thYaw);
    // arms: 1:1 with the stride above 0.8 m/s (Wagenaar & van Emmerik 2000 [M]); the right arm forward with the left leg
    // (the elbow flexes more as the arm swings forward - walking: mean 12, range 28, Kahn 2019 [M]; running: ~92 - GAIT.run)
    const swingArm = (s, k) => { const c = Math.cos(2 * Math.PI * (pR + (s === 'R' ? 0.5 : 0)));
      add('upperarm_' + s, 0, P.armMean + k * P.armA * c); const fa = j['forearm_' + s] || [0, 0, 0]; j['forearm_' + s] = [P.el + k * P.elAmp * c, fa[1], fa[2]]; };
    swingArm('R', G.batArm); swingArm('L', G.bottleArm);
    // carrying the bat while running: the wrist flexes and deviates to the ulnar side so the barrel leans back instead of
    // standing straight up from the bent arm, and takes back most (0.7) of the forearm's swing so the heavy bat keeps
    // its lean instead of swinging over the head (no data; a carry pose [D])
    const cR = Math.cos(2 * Math.PI * (pR + 0.5));
    // (the bat's lean in the side view is the wrist's deviation - neutral grip - whose range is -30 ulnar .. +20 radial)
    add('hand_R', 0, 20 * runK); add('hand_R', 1, Math.max(-30, Math.min(18, -25 + 0.7 * G.batArm * (P.armA + P.elAmp) * cR)) * runK);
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
    const downW = s => { const f = feet[s]; return !f.stance && f.pred && f.pred.y > gMix ? smooth(((f.u || 0) - 0.5) / 0.5) : 0; };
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
      if (sw.off && f.pred) { const d = f.pred.y - gMix, w = smooth((u - 0.3) / 0.7);
        ank = [ank[0] + sw.off.dx, ank[1] + d * w - (d > 0 ? (root[1] - rootY0) * w : 0), ank[2]]; }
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
      if (!f.stance || info[s].u < 0.5) continue;
      const sh = rig.by['shank_' + s], reach = (V.len(sh.at) + V.len(sh.to)) * S * 0.9985, H = r1.by['thigh_' + s].p;
      // (out of reach also when the hip would have to extend past its limit to get there, or the ankle dorsiflex past
      // its limit - a shank tipped far forward over the foot, as running up a steep slope)
      const thigh = rig.by['thigh_' + s], extMax = -thigh.dof.a[2], dfLim = rig.by['foot_' + s].dof.a[3];
      const evalTh = th => { const res = stanceFoot(f, info[s].u, th), ik = IK().twoBone(rig, r1, 'thigh_' + s, 'shank_' + s, res.ankle, fwd, 1), kv = V.sub(ik.knee, ik.end);
        return { res, ext: -R.quatToParams(thigh, ik.qUpper)[0], dorsi: Math.atan2(V.dot(kv, fwd), V.dot(kv, up)) / d2r + res.pitch }; };
      const gap = th => { const e = evalTh(th); return Math.max(V.len(V.sub(e.res.ankle, H)) - reach, (e.ext - extMax) * S, (e.dorsi - dfLim) * S); };
      if (gap(f.extra || 0) <= 0) continue;
      let lo = f.extra || 0, hi = 70;
      if (gap(hi) > 0) {   // out of reach: early toe-off
        f.stance = false; f.pLo = f.p; f.u = 0;
        info[s] = { swing: { ankle: null, pitch: -toeOff, ang: f.loAng || P.toA, zoff: V.scale(right, (s === 'R' ? 1 : -1) * P.stepWidth * S) } };
        pitch[s] = -toeOff; f.pivot = null; f.toe = 0;
        continue;
      }
      for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2; if (gap(m) > 0) lo = m; else hi = m; }
      f.extra = hi;
      const res = stanceFoot(f, info[s].u, f.extra); targets[s] = res.ankle; pitch[s] = res.pitch; f.ankle = res.ankle; f.toe = res.toe || 0; f.pivot = res.pivot;
    }
    // a foot that lands out of the leg's reach lands where the leg reached instead: its footprint moves back toward the
    // hip (a swing whose target was out of reach ended short of it; lowering the pelvis to the planned footprint dropped
    // it for a frame - 7.5 cm in a standing start, where the walk / run mix leaves the contact pose and the pelvis height
    // out of step) [D]
    for (const s of ['R', 'L']) {
      const f = feet[s];
      if (!f.landed) continue;
      for (let it = 0; it < 8; it++) {
        const gp = reachGap(s);
        if (gp <= 0) break;
        Object.assign(f, footprint(s, f.fp[0] - dir * (gp * 1.15 + 0.02 * S)));
        const res = stanceFoot(f, info[s].u, f.extra); targets[s] = res.ankle; pitch[s] = res.pitch; f.ankle = res.ankle; f.toe = res.toe || 0; f.pivot = res.pivot;
      }
    }
    // early in a stance the pelvis lowers until the leg reaches its foot
    lowerToReach();
    if (V.len(V.sub(root, [root[0], rootY0, root[2]])) > 1e-6) heelRise();
    placeSwing();
    // swing feet: after the IK the real foot pitch is known; raise the ankle while a sole point would be below the ground
    for (const s of ['R', 'L']) {
      if (feet[s].stance) continue;
      for (let it = 0; it < 3; it++) {
        const ik = IK().twoBone(rig, r1, 'thigh_' + s, 'shank_' + s, targets[s], fwd, 1), sv = V.sub(ik.end, ik.knee);
        const shankA = Math.atan2(V.dot(sv, fwd), -V.dot(sv, up)) / d2r, u = feet[s].u || 0;
        // (toes up for an uphill landing only as far as the ankle dorsiflexes from this shank: the foot dof's limit)
        pitch[s] = Math.min(pitch[s], rig.by['foot_' + s].dof.a[3] - 2 + shankA);
        const rel = u < 0.5 ? -P.swingPlantar * (1 - smooth(u / 0.5)) : 0, kb = smooth((u - 0.75) / 0.25);
        // (where the leg really puts the ankle: a target out of reach ends short of it)
        const cl = clearSwing(s, ik.end[0], ik.end[1], shankA, rel, kb, pitch[s]); feet[s].rel = cl.rel;
        if (ik.end[1] <= cl.y + 1e-4) break;
        targets[s] = [ik.end[0], cl.y, targets[s][2]]; feet[s].ankle = targets[s];
      }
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
      q['toes_' + s] = feet[s].stance && feet[s].toe > 0 ? Q.rotZ(feet[s].toe * d2r) : Q.id();
    }
    st.params = { v, run, runK, fs: P.fs, L: P.L, duty, sf: P.sf, lean, kAng: P.kAng };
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
  // air(rig, st, { x, y (the box bottom), vx, vy (units/s, y down), g, maxFall, dt, yaw, cheat, base, ground }) -> pose
  // every frame; airDouble(st, flip) on a second take-off in the air (flip: a front salto when there is time for one).
  const AIR = {
    // legs [hip flexion, knee flexion, ankle (+ dorsiflexion)], degrees
    legs: {
      ext: [-8, 4, -35],          // take-off: hip and knee extended, ankle plantarflexed (back tuck at TO: hip 179-186 incl, JAK 4a) [D]
      extLead: [70, 100, -10],    // running take-off, the swing leg: knee 77 incl = 103 flexion at TO (high jump, women, JAK 1b)
      extTrail: [-15, 10, -35],   // running take-off, the push-off leg extended behind [D]
      tuck: [62, 100, -20],       // flight: the knees drawn up (no data on the apex pose, JAK gaps) [D]
      tuckLead: [70, 85, -15], tuckTrail: [30, 100, -25],
      land: [18, 22, -14],        // initial contact: hip 26-52 (less here: the trunk leans), knee 22-28, ankle PF 16-19 (MAN22, JAK 3a)
      landLead: [30, 25, -12], landTrail: [12, 25, -14],
      fall: [22, 40, -20],        // walked off a ledge: legs loosely bent [D]
      flip: [120, 130, -20]       // the salto's tuck (POSES.tuck)
    },
    // arms [shoulder flexion, abduction, twist, elbow flexion]; R carries the bat, L the bottle: the loaded arms swing less
    // (JAK 8: 60-75 % of a gymnast's) [D]
    arms: {
      ext: { R: [55, 15, 0, 35], L: [80, 15, 0, 30] },     // the swing ends high at TO (shoulder 115-162 incl in back tucks, JAK 4a)
      tuck: { R: [30, 18, 0, 60], L: [35, 18, 0, 50] },
      land: { R: [30, 22, 0, 45], L: [40, 22, 0, 40] },     // forward against the forward trunk (no source has landing arms, JAK 3) [D]
      fall: { R: [25, 50, 0, 30], L: [25, 50, 0, 30] },     // out for balance [D]
      flip: { R: [65, 20, 0, 100], L: [65, 20, 0, 100] }    // hugging the knees [D]
    },
    lean: { ext: -5, tuck: 10, land: 15, fall: 5 },         // trunk (+ forward); at contact 6-22 deg (MAN22)
    curl: { spine1: 40, spine2: 18, spine3: 6, neck: 20 },  // the salto's round back (POSES.tuck)
    tEnter: 0.1,              // s: from the pose on the ground into the air schedule (shows the take-off extension) [D]
    tExt: [0.06, 0.24],       // s after take-off: the extension held until, drawn into the tuck by [D]
    tLand: [0.24, 0.06],      // s before the predicted contact: the legs reach for the ground from, complete at (AL 6: 100-200 ms) [D]
    flip: { min: 0.38, max: 0.55, margin: 0.1 }   // s: a salto's duration (back tuck flight 0.49-0.63 s, ~2 rev/s; JAK 4a, 8)
  };
  const LIMB = ['thigh_R', 'thigh_L', 'shank_R', 'shank_L', 'foot_R', 'foot_L', 'upperarm_R', 'upperarm_L', 'forearm_R', 'forearm_L'];
  const TRUNK = ['spine1', 'spine2', 'spine3', 'neck', 'head'];   // (blended in with the limbs on entering the air: out of a roll's curl)
  // when and where the collision box lands: its bottom (x, y) moving with (vx, vy) under g (units, y down) until the ground
  // (ground(x, yNear)) is reached under one of three points across the box (half width hw) -> { t, x, y } or null
  function predictLanding(inp) {
    const g = inp.g, gr = inp.ground, hw = inp.hw != null ? inp.hw : 8, maxFall = inp.maxFall || Infinity, dt = 1 / 120;
    if (!gr || !(g > 0)) return null;
    let x = inp.x, y = inp.y, vy = inp.vy;
    for (let t = 0; t < 3; t += dt) {
      const vy1 = Math.min(maxFall, vy + g * dt), y1 = y + vy1 * dt, x1 = x + (inp.vx || 0) * dt;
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
    if (pp) for (const id of LIMB.concat(TRUNK)) st.from[id] = pp.q && pp.q[id] ? R.quatToParams(rig.by[id], pp.q[id]) : pp.j && pp.j[id] ? pp.j[id].slice() : null;
    st.prevRootRel = pp && pp.root && inp.prevY != null ? pp.root[1] - inp.prevY : null;   // (the pelvis over the box)
    // (a jump out of a roll: the turn it had goes on to the nearer upright, 0 or a full turn, and its tilt back to 0, in
    // 0.18 s)
    const sp = pp && pp.spin ? pp.spin % (2 * Math.PI) : 0;
    st.spinC = Math.abs(sp) > 1e-3 || (pp && pp.tilt) ? { d: sp - (Math.abs(sp) > Math.PI ? Math.sign(sp) * 2 * Math.PI : 0), tilt: pp.tilt || 0, t: 0 } : null;
  }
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
    if (st.wantFlip) { const F = A.flip, T = land ? land.t - F.margin : F.max; st.flip = T >= F.min ? { t: 0, T: Math.min(F.max, T) } : null; st.wantFlip = false; }
    const mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
    const wTuck = smooth((t - A.tExt[0]) / (A.tExt[1] - A.tExt[0])), wLand = smooth((A.tLand[0] - tl) / (A.tLand[0] - A.tLand[1])), wIn = smooth(t / A.tEnter);
    // the salto: the tuck closes in its first quarter and opens in its last third (rotation slows: the kick-out, AL 2)
    let sF = 0;
    if (st.flip) { st.flip.t += dt; sF = Math.min(1, st.flip.t / st.flip.T); }
    const tuckF = st.flip ? smooth(sF / 0.25) * (1 - smooth((sF - 0.67) / 0.33)) : 0;
    const legFor = s => {
      const role = st.lead ? (s === st.lead ? 'Lead' : 'Trail') : null, k = role ? st.run : 0;
      const pick = n => role && L[n + role] ? mix(L[n], L[n + role], k) : L[n];
      const p = st.kind === 'fall' ? L.fall : mix(pick('ext'), pick('tuck'), wTuck);
      return mix(mix(p, L.flip, tuckF), pick('land'), wLand);
    };
    const armFor = s => { const M = A.arms, p = st.kind === 'fall' ? M.fall[s] : mix(M.ext[s], M.tuck[s], wTuck); return mix(mix(p, M.flip[s], tuckF), M.land[s], wLand); };
    const lean0 = st.kind === 'fall' ? A.lean.fall : A.lean.ext + (A.lean.tuck - A.lean.ext) * wTuck;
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
    for (const id of TRUNK) { const f = st.from && st.from[id]; if (f && wIn < 1) j[id] = mix(f, j[id] || [0, 0, 0], wIn); }
    st.cur = {}; for (const id of LIMB.concat(TRUNK)) st.cur[id] = (j[id] || [0, 0, 0]).slice();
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
    if (st.prevRootRel != null) { st.carry = { d: st.prevRootRel - (pose.root[1] - inp.y), t0: t }; st.prevRootRel = null; }
    if (st.carry) pose.root[1] += st.carry.d * Math.exp(-(t - st.carry.t0) / 0.08);
    // never below the ground (the take-off frames: plantarflexed feet over the ground the box still stands on); not for
    // ground above the box (a foot still over the ledge it walked off: lifting the body for it jumped 17 cm)
    if (inp.ground) {
      const r = R.fk(rig, pose, fo); let pen = 0;
      for (const s of ['R', 'L']) for (const k of ['heel_', 'ball_', 'tip_']) { const pt = r.points[k + s], gy = inp.ground(pt[0], inp.y); if (gy != null && gy > inp.y - 2 * rig.S && pt[1] > gy) pen = Math.max(pen, pt[1] - gy); }
      if (pen > 0) pose.root[1] -= pen;
    }
    st.params = { tl, wLand, wTuck, flip: !!st.flip };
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
  // 36-67 deg at the contact, the knee to 115-121, the ankle dorsiflexed 33-37 at the deepest. Her hands hold the bat
  // and the bottle, so she rolls over the shoulder and the round back, the arms hugging in (JAK 8 [D]; GRO07: the arm is
  // not needed). No roll kinematics past the feet phase were found (JAK 9): the keys are [D].
  // The body turns forward once about its lateral axis (pose.spin), the turn eased in and out (u - sin 2 pi u / 2 pi, as
  // the salto); the shape follows the turn. PLACEMENT: the centre of mass over the box (as in the air: the template's),
  // and the body's lowest surface point on the ground under it (torso sections, head, limbs, soles, the props as
  // spheres), so something always bears on the ground - the feet, then the shoulders and the back, then the feet again.
  // The feet stay where they landed (IK) while the legs reach them, until the dive (pinUntil); they are set down again
  // when the soles come round to the ground (repinFrom). Its pace: one roll per `dist` of ground (a curled body rolling
  // without slipping covers about its circumference), within T (s).
  // rollStart(rig, st, { prevPose, prevX, prevY }) at the contact; roll(rig, st, { x, y, vx, dt, yaw, cheat, base,
  // ground }) -> pose every frame; st.done when the turn is complete, st.feet the world ankles (for the next generator).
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
    repinFrom: 0.62, flatFrom: [0.55, 0.7], release: 0.15, tEnter: 0.06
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
        [r.by['hand_' + s].e, rr('hand', 1), 'hand_' + s]);
      for (const k of ['heel_', 'ball_', 'tip_']) out.push([r.points[k + s], 0, k + s]);
    }
    if (props) for (const k in r.props) { const p = r.props[k], rs = p.def.radii; out.push([p.start, rs[0][1], k + '0'], [p.end, rs[rs.length - 1][1], k + '1']); }
    return out;
  }
  // how far the lowest surface point is below the ground (y down; < 0: above it)
  // (props: the bat and the bottle count too; the roll places the body without them and keeps them clear by the wrists)
  function groundPen(rig, r, ground, yNear, props) {
    let pen = -Infinity;
    for (const [c, rad] of bodySpheres(rig, r, props)) { const g = ground ? ground(c[0], yNear) : yNear; if (g != null) pen = Math.max(pen, c[1] + rad * rig.S - g); }
    return pen;
  }
  // THE PROPS CLEAR THE GROUND (the roll: the body is placed without them): the least change of the wrist (flexion,
  // deviation) and the forearm's twist (pro- / supination) that keeps the prop out of the ground, turning at most
  // PROP_RATE deg/s (no snapping from side to side); adj { f, d, w } (kept between calls) is the change; pose.j is
  // changed in place
  const PROP_RATE = 1500;
  function propClear(rig, r, pose, ground, yNear, k, adj, dt) {
    const R = RIG(), S = rig.S, pr = rig.desc.props[k], hb = rig.by[pr.hand], fb = rig.by[hb.parentId], ua = r.bones[fb.parentIndex];
    const hp = r.by[pr.hand].p, rs = pr.radii, h0 = (pose.j[pr.hand] || [0, 0, 0]).slice(), f0 = (pose.j[fb.id] || [0, 0, 0]).slice();
    const penOf = (f, d, w) => {
      const Rf = Q.mul(ua.R, R.clampQuat(fb, R.paramsToQuat(fb, [f0[0], f0[1], f0[2] + w])));
      const Rh = Q.mul(Rf, R.clampQuat(hb, R.paramsToQuat(hb, [h0[0] + f, h0[1] + d, h0[2]]))), g = V.madd(hp, Q.rotate(Rh, pr.grip), S), dr = V.norm(Q.rotate(Rh, pr.dir));
      const a = V.madd(g, dr, -pr.gripAt * S), b = V.madd(a, dr, pr.length * S), m = V.lerp(a, b, 0.5);
      let pen = -Infinity;
      for (const [c, rad] of [[a, rs[0][1]], [m, 3], [b, rs[rs.length - 1][1]]]) { const gy = ground ? ground(c[0], yNear) : yNear; if (gy != null) pen = Math.max(pen, c[1] + rad * S - gy); }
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
  function rollStart(rig, st, inp) {
    const R = RIG(), pp = inp.prevPose;
    for (const k in st) delete st[k];
    st.t = 0; st.u = 0; st.done = false; st.pin = {}; st.rel = {}; st.ikP = {}; st.prop = { bat: { f: 0, d: 0, w: 0 }, bottle: { f: 0, d: 0, w: 0 } };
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
    const cur = {}, b = id => base[id] || [0, 0, 0], wIn = smooth(t / ROLL.tEnter);
    for (const s of ['R', 'L']) {
      cur['thigh_' + s] = [legs[0], b('thigh_' + s)[1], 0]; cur['shank_' + s] = [legs[1], 0, 0]; cur['foot_' + s] = [legs[2], 0, 0];
      cur['upperarm_' + s] = arms[s].slice(0, 3); cur['forearm_' + s] = [arms[s][3], 0, b('forearm_' + s)[2]];
    }
    for (const id of LIMB) { const f = st.from[id]; j[id] = f && wIn < 1 ? mix(f, cur[id], wIn) : cur[id]; }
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
    // (the bat and the bottle out of the ground by the wrists, then placed again: a fist may have been the support)
    for (const k of ['bat', 'bottle']) if (r.props[k]) propClear(rig, r, pose, inp.ground, inp.y, k, st.prop[k], dt);
    r = R.fk(rig, pose, fo);
    place();
    // (from the air pose: its pelvis over the box fades into this one's in ~0.08 s)
    if (st.prevRel) { st.carry = [st.prevRel[0] - (pose.root[0] - inp.x), st.prevRel[1] - (pose.root[1] - inp.y)]; st.prevRel = null; }
    if (st.carry) { const e = Math.exp(-t / 0.08); pose.root[0] += st.carry[0] * e; pose.root[1] += Math.min(0, st.carry[1] * e); }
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
      if (!st.pin[s] && !st.rel[s] && u < ROLL.pinUntil && sole > -1.5 * S) pinAt(s, false);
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

  // THE BAT CLEARS THE HEAD. Running, the bat arm swings forward with the elbow at ~90 deg and the barrel up: from ~4 m/s
  // its axis passed 4 cm from the head's centre (through the head). The carry keeps the barrel BAT_CLEAR cm from the head
  // centre (the head's half length 9.75 + the barrel's radius ~3.3 + a margin) by deviating the wrist further to the
  // ulnar side (the barrel leans back over the shoulder), down to the joint's limit, then by opening the elbow; the least
  // change that clears, so the pose is untouched while it clears anyway [D]. pose.j is changed in place.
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
  // land: { pose, at } - a landing at speed: the foot ahead (in the air pose) lands at the start of its stance (or `at`
  // of the way through it: out of a roll's crouch the foot is already flat), the other
  // goes on swinging from the angles it has in the air pose (a two-foot start would lift both at once at a run's 22 %
  // stance share: the feet jumped 30 cm)
  function gaitStart(rig, st, inp, feet, land) {
    const R = RIG(), S = rig.S, dir = Math.cos((inp.yaw || 0) * Math.PI / 180) >= 0 ? 1 : -1, d2r = Math.PI / 180;
    for (const k in st) delete st[k];
    gait(rig, st, Object.assign({}, inp, { dt: 0 }));   // a first call sets up the setup and feet
    const duty = st.params.duty, behind = (feet.R[0] - feet.L[0]) * dir < 0 ? 'R' : 'L', ahead = behind === 'R' ? 'L' : 'R';
    const pOf = (ph, s) => (ph + (s === 'R' ? 0 : 0.5)) % 1;
    st.phase = land ? pOf(land.at != null ? land.at * duty : 0.03, ahead) : behind === 'R' ? (duty + 0.02) % 1 : (duty + 0.02 + 0.5) % 1;
    const fo = { cheat: inp.cheat }, ra = land ? R.fk(rig, land.pose, fo) : null;
    for (const s of ['R', 'L']) {
      const f = st.feet[s], a = feet[s];
      f.extra = 0; f.p = pOf(st.phase, s);
      if (land && s !== ahead) {
        // (the swing goes on from the leg's angles in the air: thigh and shank from the vertical, in the facing frame)
        const fwd = Q.rotate(ra.Rw, [1, 0, 0]), up = Q.rotate(ra.Rw, [0, 1, 0]), H = ra.by['thigh_' + s].p, K = ra.by['shank_' + s].p, E = ra.by['shank_' + s].e;
        const ang = (p0, p1) => { const v = V.sub(p1, p0); return Math.atan2(V.dot(v, fwd), -V.dot(v, up)) / d2r; };
        f.stance = false; f.pLo = f.p; f.u = 0; f.loAng = [ang(H, K), ang(K, E)];
        continue;
      }
      f.stance = true;
      // the heel's position below that ankle, on the ground there (inp.ground as in gait())
      const fh = footholdAt(S, dir, x => { const g = inp.ground ? inp.ground(x, inp.y) : inp.y; return g == null || !isFinite(g) ? null : g; }, a[0] - dir * 6 * S, true, inp.y);
      f.fp = [fh.x, fh.y, a[2]]; f.slope = fh.slope;
    }
    st.gW = null;   // (the support level starts on these feet)
    st.x = inp.x;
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
    // (its lowest point within 2 cm of it), nothing more than 2.5 cm in it, the bat and the bottle included; the head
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
    return res;
  }

  Rock.actor = Rock.actor || {};
  Rock.actor.motion = { IDLE, BRAKE, brakeAt, AIR, LAND, ROLL, air, airStart, airDouble, predictLanding, landing, landAt, roll, rollStart, groundPen, bodySpheres, idle, weight, GAIT, gaitParams, gait, gaitStart, batClear, BAT_CLEAR, selfTest };
  (Rock.modules = Rock.modules || {}).actorMotion = actorMotionModule;
})(globalThis.Rock = globalThis.Rock || {});
