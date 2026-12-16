/*
 * actor/rig.js - the player's 3D SKELETON (pure, no DOM): bone hierarchy, joint parameters and limits, forward
 * kinematics, whole-body centre of mass, props. Phase 1 of docs/animation/PLAN.md; numbers and sources in
 * docs/animation/research_report.md and docs/animation/notes/anthropometry.md ([M] measured, [D] derived).
 *
 * MODEL FRAME (cm): X forward, Y up, Z right (right-handed: right = forward x up). The root is the PELVIS at the
 * midpoint of the hip joint centres (de Leva's MIDH). Every bone's rest frame is aligned with the model frame; a bone
 * starts at `at` (in its parent's frame) and ends at `to` (in its own frame). The bones of the right side and of the
 * midline are listed; the left side is their mirror image (z -> -z; rotations about x and y change sign).
 * WORLD (game units, y down, z away from the viewer; the scene draws (x, y, z) at (x + px z, y - py z)):
 *   world = root + S * Rw(model),  S = units per cm (1 unit = 4 cm),  Rw = rotX(180) * rotY(yaw)
 *   yaw 0 = facing right (+x): the RIGHT side is toward the viewer (z < 0), so the bat is on the near side;
 *   yaw -180 = facing left. A turn runs from 0 to -180 (or back) through yaw -90, facing the viewer.
 *
 * JOINT PARAMETERS (degrees, anatomical, right side; the left side is mirrored by the signs): [a, b, t] =
 *   two swing components and the twist about the bone's long axis. q = exp(swing vector) * twist (swing-twist,
 *   exponential map: Grassia 1998, Dobrowolski 2015). dof = { a: [axis, sign, min, max], b: [...], t: [sign, min, max] }.
 *   LIMITS: twist clamped to [min, max], the swing (a, b) clamped to an ellipse with the semi-axis of each side
 *   (Grassia 1998 swing ellipse; ranges: Soucie et al. 2011 female norms where measured, White & Panjabi spine split,
 *   the rest [D] - notes/anthropometry.md sections 3 and 6). A range [0, 0] locks the component (hinges).
 *
 * API (Rock.actor.rig):
 *   DEFAULT                      the descriptor (lengths, masses, joints, props, torso shape, the empty hand's fingers)
 *   ITEMS, hold(desc, name, hand) -> desc, held(desc, hand) -> prop | null: generic hand-held items (the bottle)
 *   fingerTip(desc, side, curl) -> an empty hand's fingertip in its frame (cm)
 *   build(desc) -> rig           bones in order with parent index, mirrored left side
 *   paramsToQuat(bone, [a,b,t]), quatToParams(bone, q), clampQuat(bone, q)
 *   POSES                        named test poses { joint: [a, b, t] }
 *   fk(rig, pose, opts) -> { bones: [{ name, side, p, e, R }], by, props, points, com, S, yaw }
 *     pose = { j: { name: [a, b, t] }, q: { name: quat } (optional, overrides j), root: [x, y, z], yaw, breath (0..,
 *            the chest's breathing expansion, drawn by Rock.actor.project), curl { R, L } (an empty hand's fingers:
 *            1 at rest, 0 flat) }; an empty hand's fingertip is points.fingertip_R / _L
 *     opts = { cheat: { pelvis, chest, head } (degrees toward the viewer), rhythm: true (clavicle follows the arm),
 *              limits: true }
 *   ground(rig, pose, x, y, opts) -> pose with root moved so that the lowest sole point is at world y (at depth 0)
 *   selfTest() -> [{ name, ok, info }]
 */
(function actorRigModule(Rock) {
  'use strict';
  const { V, Q } = Rock.actor.math;
  const D2R = Math.PI / 180, AX = { x: 0, y: 1, z: 2 };

  // ---------------------------------------------------------------- descriptor
  // VERTICAL PROPORTIONS (phase 1e): the joint centres sit between ANSUR II landmark heights - the 2012 US Army survey,
  // 1986 women, means predicted at 175 cm stature by regression (docs/animation/notes/ansur2_female.md [M]):
  //   ankle (AJC) = lateral malleolus height 6.7; knee (KJC) = mid-patella height 49.1 - 1.0 [D] = 48.1;
  //   hip (HJC) = trochanterion height 91.8 (the tip of the greater trochanter is level with the femoral head [D]);
  //   C7 = cervicale height 150.7; vertex 175.
  // -> shank 41.4, thigh 43.7, trunk MIDH-C7 58.9 (split in de Leva's proportions: lower 17.4 = pelvis 7 + lumbar 10.4,
  // middle 19.7, upper 21.8 [D]), neck 9 + head 15.3. (de Leva's female lengths - thigh 37.2, shank 43.6, trunk 62.0,
  // from 15 women - put the hip 3.4 cm below the trochanterion; ANSUR's thigh agrees with Drillis & Contini's 0.245 H.)
  // Arms: de Leva female (upper arm 27.7, forearm 26.7, wrist to 3rd knuckle 7.9 [M]). Foot: ANSUR foot length 26.3,
  // heel 6.0 behind the ankle, ball 18.4 from the heel (0.70 of the length) [D], toes 7.9; foot breadth 9.6, heel 7.0.
  // Masses (kg, 65 kg) and segment centres of mass: de Leva female fractions [M] on these lengths. Shoulder: acromion
  // height 144.2 and biacromial breadth 38.5 [M]; the glenohumeral centres 3 cm below and 3.75 cm inside the acromia,
  // 31 cm apart [D]. Hip joint centres 17.4 cm apart (Hara 2016 [D]).
  // WIDTHS (drawing; phase 1e): limb radii = ANSUR girth / 2 pi [M] (upper arm: biceps flexed - the only arm girth; the
  // elbow end and the hand's round section [D]); torso cross-sections = ANSUR breadth x depth at the hips (buttock
  // level), the waist (at the navel, 14.8 cm above the hips), the bust (35.0 cm above the hips) and the acromia [M],
  // the upper chest [D]; head: breadth 14.9, length 19.5 [M], chin to vertex 21.3 [D]; foot sections from the foot and
  // heel breadths and the bimalleolar breadth [M], heights [D].
  const DEFAULT = {
    stature: 175, mass: 65, unitsPerCm: 0.25,
    bones: [
      { name: 'pelvis', parent: null, at: [0, 0, 0], to: [-2, 7, 0], axis: 'y', mass: 8.11, com: [-1, 8.8, 0],
        free: true, dof: { a: ['z', -1, -180, 180], b: ['x', 1, -180, 180], t: [1, -180, 180] } },   // the body's orientation (no limits): lean forward +, roll right +, yaw
      { name: 'spine1', parent: 'pelvis', at: [-2, 7, 0], to: [0, 10.4, 0], axis: 'y',
        dof: { a: ['z', -1, -35, 45], b: ['x', 1, -18, 18], t: [1, -5, 5] } },        // lumbar: flexion +, side bend, twist
      { name: 'spine2', parent: 'spine1', at: [0, 10.4, 0], to: [0, 19.7, 0], axis: 'y', mass: 9.52, com: [0, 10.8, 0],
        dof: { a: ['z', -1, -25, 20], b: ['x', 1, -15, 15], t: [1, -12, 12] } },       // lower thoracic
      { name: 'spine3', parent: 'spine2', at: [0, 19.7, 0], to: [0, 21.8, 0], axis: 'y', mass: 10.04, com: [0, 10.8, 0],
        dof: { a: ['z', -1, -10, 8], b: ['x', 1, -12, 12], t: [1, -15, 15] } },        // chest (upper thoracic, to C7)
      { name: 'neck', parent: 'spine3', at: [0, 21.8, 0], to: [2, 9, 0], axis: 'y',
        dof: { a: ['z', -1, -40, 35], b: ['x', 1, -20, 20], t: [1, -18, 18] } },
      { name: 'head', parent: 'neck', at: [2, 9, 0], to: [0, 15.3, 0], axis: 'y', mass: 4.34, com: [2, 3.5, 0],
        dof: { a: ['z', -1, -25, 25], b: ['x', 1, -7, 7], t: [1, -42, 42] } },
      // right side (mirrored to the left)
      { name: 'clavicle', side: 'R', parent: 'spine3', at: [6, 10.8, 2], to: [-5, 1.5, 13.5], axis: 'z',
        dof: { a: ['x', -1, -10, 40], b: ['y', 1, -25, 25], t: [1, -10, 40] } },       // elevation, protraction, rotation
      { name: 'upperarm', side: 'R', parent: 'clavicle', at: [-5, 1.5, 13.5], to: [0, -27.7, 0], axis: 'y', mass: 1.66, com: [0, -16, 0],
        dof: { a: ['z', 1, -60, 165], b: ['x', -1, -30, 165], t: [1, -90, 70] } },     // flexion, abduction, internal rotation
      { name: 'forearm', side: 'R', parent: 'upperarm', at: [0, -27.7, 0], to: [0, -26.7, 0], axis: 'y', mass: 0.9, com: [0, -12.2, 0],
        dof: { a: ['z', 1, -5, 150], b: ['x', -1, 0, 0], t: [1, -90, 82] } },          // elbow flexion, pronation
      { name: 'hand', side: 'R', parent: 'forearm', at: [0, -26.7, 0], to: [0, -7.9, 0], axis: 'y', mass: 0.36, com: [0, -5.9, 0],
        dof: { a: ['x', 1, -70, 80], b: ['z', 1, -30, 20], t: [1, 0, 0] } },           // wrist flexion, radial deviation
      { name: 'thigh', side: 'R', parent: 'pelvis', at: [0, 0, 8.7], to: [0, -43.7, 0], axis: 'y', mass: 9.61, com: [0, -15.8, 0],
        dof: { a: ['z', 1, -25, 134], b: ['x', -1, -30, 45], t: [1, -45, 40] } },      // hip flexion, abduction, internal rotation
      // (hip extension 25: walking women reach -11.7 deg (lab) at 1.4 m/s, -5.7 more per m/s (Moissenet 2019 [M]), with
      // the ~11 deg pelvic offset ~23 deg from standing [D] - beyond the passive clinical 18.1 of Soucie 2011)
      { name: 'shank', side: 'R', parent: 'thigh', at: [0, -43.7, 0], to: [0, -41.4, 0], axis: 'y', mass: 3.13, com: [0, -18.3, 0],
        dof: { a: ['z', -1, -2, 142], b: ['x', 1, 0, 0], t: [1, 0, 0] } },             // knee flexion
      { name: 'foot', side: 'R', parent: 'shank', at: [0, -41.4, 0], to: [12.4, -4.7, 0], axis: 'x', mass: 0.84, com: [4.6, -4.2, 0],
        dof: { a: ['z', 1, -62, 30], b: ['y', 1, -10, 10], t: [1, -15, 30] } },        // dorsiflexion, toe-out, inversion
      // (dorsiflexion 30: running mid-stance reaches +29.8 with the knee flexed - Novacheck 1998 [M]; Soucie's 13.8 is
      // measured with the knee straight)
      { name: 'toes', side: 'R', parent: 'foot', at: [12.4, -4.7, 0], to: [7.9, -1, 0], axis: 'x',
        dof: { a: ['z', 1, -40, 70], b: ['y', 1, 0, 0], t: [1, 0, 0] } }               // toe extension
    ],
    // the clavicle follows the arm (Ludewig et al. 2009: from 30 deg of humerothoracic elevation the clavicle elevates
    // 6 deg and retracts 16 deg up to full elevation [M]; elevation x 3 folds in the scapula's upward rotation, which has
    // no bone of its own [D])
    rhythm: { start: 30, end: 170, elevation: 18, retraction: 16 },
    // points on bones (own frame, cm): sole contacts, head
    points: { heel: ['foot', [-6, -6.7, 0]], ball: ['toes', [0, -2, 0]], tip: ['toes', [7.9, -2, 0]],
      headCentre: ['head', [1.5, 6.5, 0]] },
    // props: what the hands hold (hand frame, cm): the handle axis runs across the palm near the metacarpal heads, 2.5 cm
    // palmar, tilted 25 deg towards the forearm [D, notes/anthropometry.md section 8]. Bat: 84 cm, 0.9 kg, gripped on the
    // handle 12 cm from the knob (the user, 2026-12-14: as a batter does, the knob showing below the fist - not at the very
    // end), balance point 56 cm (Russell 2010 scaled [D]). The left hand is empty (the user, 2026-12-16: no more bottle in
    // it); the bottle is one of the ITEMS a hand can hold (hold(), below)
    props: {
      bat: { hand: 'hand_R', grip: [1, -7, -2.5], dir: [0.906, 0.423, 0], length: 84, gripAt: 12, mass: 0.9, com: 56,
        radii: [[0, 1.7], [3, 1.4], [30, 1.4], [56, 3.1], [84, 3.3]], split: 35 }
    },
    // THE EMPTY HAND (the user, 2026-12-16): the palm as the fist's sections up to the knuckles (the hand bone: the wrist
    // to the third metacarpal's head, 7.9 cm), then the fingers - the middle finger's phalanges 4.5 / 2.6 / 2.1 cm: the
    // wrist to the fingertip 17.1 cm (de Leva, notes/anthropometry.md 8 [M]), 9.2 beyond the knuckles split 0.49 / 0.28 /
    // 0.23 [D] - bent by `curl` (pose.curl { R, L }: 1 at rest, 0 flat on a surface) of their resting flexion MCP 25, PIP
    // 40, DIP 15 deg (at rest the PIP is the most flexed joint of a finger, Lee & Jung 2014 [S, abstract]; the values
    // [D]); half breadth across the fingers 3.9 -> 3.2 at the tips (hand breadth 8.2, ANSUR II [M]), half thickness 1.1
    // -> 0.8 [D]
    fingers: { len: [4.5, 2.6, 2.1], rest: [25, 40, 15], half: [3.9, 3.5, 3.2], thick: [1.1, 0.95, 0.8] },
    // the torso's horizontal cross-sections [bone, centre x, height y in the bone frame, half width, half depth] (cm):
    // hips (buttock level) 37.3 x 24.4, waist (navel) 31.7 x 22.2, bust 28.2 x 25.9, acromia 38.5 wide [M]; the upper
    // chest, the depth at the acromia and the centres [D]; drawn as the hulls of neighbouring sections
    torso: [['pelvis', -2, -1, 18.65, 12.2], ['spine1', 0, 7.8, 15.85, 11.1], ['spine2', 0, 11, 13.6, 10.4], ['spine2', 1.5, 17.6, 14.1, 12.95],
      ['spine3', 0, 8, 15, 11.5], ['spine3', -1, 15.3, 19.25, 8]],
    // the head: horizontal sections [bone, x, y, half breadth, half length]; breadth 14.9, length 19.5 [M], the rest [D]
    // (below the brow [D]: cheekbones, the nose tip, the jaw angle, the chin)
    head: [['head', 1.5, 15.3, 1.2, 1.6], ['head', 1.5, 13.8, 4.6, 6.0], ['head', 1.5, 10.5, 7.45, 9.75], ['head', 2.0, 5.5, 7.2, 9.3],
      ['head', 2.8, 2.0, 6.6, 8.2], ['head', 10.9, 2.6, 0.6, 0.7], ['head', 3.5, -2.5, 5.0, 5.8], ['head', 7.5, -6.0, 2.6, 2.0]],
    eyes: [[9.6, 5.5, 3.2], [9.6, 5.5, -3.2]],
    // the feet: vertical sections across the foot [bone, x, centre y, half width, half height] (cm): heel breadth 7.0,
    // bimalleolar 7.1, foot breadth 9.6 at the ball [M]; heights and positions [D]; the soles at y -6.7 (foot) / -2 (toes)
    foot: [['foot', -6, -5.2, 2.4, 1.5], ['foot', -4.2, -4.4, 3.5, 2.3], ['foot', 2, -2.6, 3.55, 4.1], ['foot', 12.4, -5.0, 4.8, 1.7]],
    toes: [['toes', 0, -0.3, 4.8, 1.7], ['toes', 4, -0.9, 4.2, 1.1], ['toes', 7.9, -1.4, 2.4, 0.6]],
    // LIMB SECTIONS (physiognomy): horizontal rings along each bone, right side (the left is mirrored), each
    // [t (0 at the joint .. 1 at the bone's end), half depth along x (forward), half width along z (outward), centre x,
    // centre z] in cm. Girths from ANSUR II at 175 cm [M], as radius = girth / 2 pi: biceps 32.0 (flexed; relaxed
    // ~1.5 cm less [D]), forearm 27.7 (flexed), wrist 16.3, thigh at the gluteal furrow 65.0, above the knee 42.2, calf
    // 39.2, ankle 22.6; the deltoid reaches 8 cm beyond the shoulder centre (bideltoid breadth 47.0 [M] - 2 x 15.5);
    // hand breadth 8.2 [M]. Where a section sits along the bone, the calf bulge behind the shin, the flattened wrist
    // and palm, the curled fingers and the knee and elbow sizes are [D] (no measurement).
    limbs: {
      upperarm: [[0.02, 5.0, 5.6, 0, 2.4], [0.45, 4.6, 4.9, 0.4, 0], [0.92, 3.5, 3.9, 0, 0]],
      forearm: [[0.05, 3.7, 4.2, 0, 0], [0.25, 4.1, 4.4, 0.3, 0], [0.7, 3.2, 3.0, 0, 0], [1.0, 2.9, 1.9, 0, 0]],
      hand: [[0, 2.9, 1.9, 0, 0], [0.6, 4.1, 1.6, 0, 0], [1.0, 4.0, 1.8, 0, 0], [1.15, 3.8, 2.8, 0, -1.8]],
      thigh: [[0, 8.5, 8.0, 0, 0], [0.15, 10.3, 10.3, -0.5, 0], [0.55, 8.4, 8.2, 0.3, 0], [0.95, 6.7, 6.7, 0.5, 0]],
      shank: [[0.02, 6.0, 5.8, 0, 0], [0.3, 6.4, 5.9, -1.5, 0], [0.75, 4.4, 4.2, -0.5, 0], [1.0, 3.6, 3.6, 0, 0]]
    },
    ponytail: null,                                    // (no ponytail: the hair is a mohawk)
    // hair: a red MOHAWK (the user's design; a style, no measurements): spikes along the scalp's midline, an elliptical arc
    // in the head frame (centre, semi-axes, from / to angle in degrees), spike height at the ends / at the top and the
    // half width of the crest; the sides are shaved (the hair sections drawn as stubble)
    mohawk: { centre: [1.5, 8], axes: [9.6, 7.3], from: 35, to: 200, n: 11, height: [4.5, 7.5], halfWidth: 1.4 },
    sole: 1.2,                                         // the light sole of the shoes (cm) [D]
    // limb radii (cm) at the start and the end of the bone (used where a bone has no sections): ANSUR girth / 2 pi [M] - upper arm 32.0 (biceps flexed) ->
    // elbow 4.0 [D]; forearm 27.7 -> wrist 16.3; hand 19.4 (as a round section [D]); thigh 65.0 (gluteal furrow) -> 42.2
    // (above the knee); calf 39.2 -> ankle 22.6; neck base 38.6 -> neck 34.1
    radii: { neck: [6.1, 5.4], upperarm: [5.1, 4.0], forearm: [4.4, 2.6], hand: [2.6, 3.1], thigh: [10.3, 6.7],
      shank: [6.2, 3.6] }
  };

  // ---------------------------------------------------------------- joint parameters
  const mirrorDof = d => d && {
    a: [d.a[0], d.a[0] === 'z' ? d.a[1] : -d.a[1], d.a[2], d.a[3]],
    b: [d.b[0], d.b[0] === 'z' ? d.b[1] : -d.b[1], d.b[2], d.b[3]], t: null };
  function build(desc) {
    desc = desc || DEFAULT;
    const list = [];
    for (const b of desc.bones) {
      if (!b.side) { list.push(Object.assign({}, b, { id: b.name })); continue; }
      list.push(Object.assign({}, b, { id: b.name + '_R', parentId: b.parent === 'pelvis' || b.parent === 'spine3' ? b.parent : b.parent + '_R' }));
    }
    for (const b of desc.bones) {
      if (b.side !== 'R') continue;
      const m = v => [v[0], v[1], -v[2]], md = mirrorDof(b.dof);
      if (md) md.t = [b.axis === 'z' ? b.dof.t[0] : -b.dof.t[0], b.dof.t[1], b.dof.t[2]];
      list.push(Object.assign({}, b, { id: b.name + '_L', side: 'L', at: m(b.at), to: m(b.to), com: b.com && m(b.com), dof: md,
        parentId: b.parent === 'pelvis' || b.parent === 'spine3' ? b.parent : b.parent + '_L' }));
    }
    for (const b of list) if (!b.side) b.parentId = b.parent;
    // order: parents first
    const by = {}, bones = [];
    const add = b => { if (by[b.id]) return; if (b.parentId) add(list.find(x => x.id === b.parentId)); by[b.id] = b; b.index = bones.length; bones.push(b); };
    list.forEach(add);
    for (const b of bones) {
      b.parentIndex = b.parentId ? by[b.parentId].index : -1;
      b.u = [0, 0, 0]; b.u[AX[b.axis]] = 1;
    }
    return { desc, bones, by, S: desc.unitsPerCm };
  }
  function paramsToQuat(bone, p) {
    const d = bone.dof;
    if (!d || !p) return Q.id();
    const v = [0, 0, 0];
    v[AX[d.a[0]]] += d.a[1] * (p[0] || 0) * D2R;
    v[AX[d.b[0]]] += d.b[1] * (p[1] || 0) * D2R;
    return Q.mul(Q.exp(v), Q.axisAngle(bone.u, d.t[0] * (p[2] || 0) * D2R));
  }
  function quatToParams(bone, q) {
    const d = bone.dof;
    if (!d) return [0, 0, 0];
    const st = Q.swingTwist(q, bone.u), v = Q.log(st.swing), t = Q.twistAngle(st.twist, bone.u);
    return [d.a[1] * v[AX[d.a[0]]] / D2R, d.b[1] * v[AX[d.b[0]]] / D2R, d.t[0] * t / D2R];
  }
  // swing ellipse + twist interval (see the header)
  function clampParams(bone, p) {
    const d = bone.dof;
    if (!d) return [0, 0, 0];
    let [a, b, t] = p;
    t = Math.max(d.t[1], Math.min(d.t[2], t));
    const A = a > 0 ? d.a[3] : -d.a[2], B = b > 0 ? d.b[3] : -d.b[2];
    if (A <= 0) a = 0;
    if (B <= 0) b = 0;
    const e = (A > 0 ? (a / A) ** 2 : 0) + (B > 0 ? (b / B) ** 2 : 0);
    if (e > 1) { const k = 1 / Math.sqrt(e); a *= k; b *= k; }
    return [a, b, t];
  }
  const clampQuat = (bone, q) => paramsToQuat(bone, clampParams(bone, quatToParams(bone, q)));

  // ---------------------------------------------------------------- poses
  const sym = o => { const r = {}; for (const k in o) { if (/_X$/.test(k)) { r[k.replace('_X', '_R')] = o[k]; r[k.replace('_X', '_L')] = o[k]; } else r[k] = o[k]; } return r; };
  const POSES = {
    zero: {},
    // (the empty left hand's wrist extended 16 deg, as a resting wrist with the arm hanging - Lee & Jung 2014 [S, abstract])
    stand: Object.assign(sym({ spine1: [2, 0, 0], neck: [-3, 0, 0], head: [3, 0, 0], upperarm_X: [4, 8, 0], forearm_X: [14, 0, 10], hand_X: [0, -5, 0],
      thigh_X: [3, 3, 0], shank_X: [6, 0, 0], foot_X: [3, 0, 0] }), { hand_L: [-16, -5, 0] }),
    tpose: sym({ upperarm_X: [0, 90, 0] }),
    // handedness check: the right arm (bat) raised forward, the left (empty) down
    raiseRight: sym({ upperarm_R: [150, 10, 0], forearm_R: [20, 0, 0], upperarm_L: [5, 8, 0], forearm_L: [20, 0, 0], thigh_X: [3, 3, 0], shank_X: [6, 0, 0], foot_X: [3, 0, 0] }),
    // a running contact-like pose (static, for the projection; phase 2 generates the real gait)
    stride: Object.assign(sym({ spine1: [8, 0, 0], neck: [-6, 0, 0] }), { upperarm_R: [-35, 10, 0], forearm_R: [70, 0, 10], upperarm_L: [45, 8, 0], forearm_L: [85, 0, 10],
      thigh_R: [55, 0, 0], shank_R: [60, 0, 0], foot_R: [5, 0, 0], thigh_L: [-15, 0, 0], shank_L: [35, 0, 0], foot_L: [-25, 0, 0], toes_L: [30, 0, 0], spine2: [0, 0, 8] }),
    // a tucked salto pose (static)
    tuck: sym({ spine1: [40, 0, 0], spine2: [18, 0, 0], spine3: [6, 0, 0], neck: [20, 0, 0], thigh_X: [125, 5, 0], shank_X: [135, 0, 0], foot_X: [-20, 0, 0],
      upperarm_X: [60, 15, 0], forearm_X: [100, 0, 0] })
  };

  // ---------------------------------------------------------------- forward kinematics
  const QW = Q.rotX(Math.PI);   // model (y up) -> world (y down, z away): x -> x, y -> -y, z -> -z
  function fk(rig, pose, opts) {
    opts = opts || {};
    pose = pose || {};
    const S = rig.S, yaw = (pose.yaw || 0), j = pose.j || {}, qo = pose.q || {}, lim = opts.limits !== false;
    const n = rig.bones.length, ql = new Array(n);
    for (const b of rig.bones) {
      let q = qo[b.id] || paramsToQuat(b, j[b.id]);
      if (lim && b.dof && !b.free) q = clampQuat(b, q);
      ql[b.index] = q;
    }
    // the clavicle follows the arm's elevation in the chest frame (rhythm, see DEFAULT)
    const rh = opts.rhythm !== false && rig.desc.rhythm;
    if (rh) for (const s of ['R', 'L']) {
      const c = rig.by['clavicle_' + s], u = rig.by['upperarm_' + s];
      if (!c || !u) continue;
      const dir = Q.rotate(Q.mul(ql[c.index], ql[u.index]), [0, -1, 0]);
      const el = Math.acos(Math.max(-1, Math.min(1, -dir[1]))) / D2R, t = Math.max(0, Math.min(1, (el - rh.start) / (rh.end - rh.start)));
      if (t > 0) ql[c.index] = Q.mul(paramsToQuat(c, [rh.elevation * t, -rh.retraction * t, 0]), ql[c.index]);
    }
    // the body turned toward the viewer (cheat; research_report.md "Cheating the body toward the camera"): a yaw about the
    // vertical, scaled by cos(yaw) so it fades out as she faces the viewer during a turn; hips least, chest and head more
    const ch = opts.cheat, cy = Math.cos(yaw * D2R);
    if (ch && cy) {
      const pre = (id, deg) => { const b = rig.by[id]; if (b && deg) ql[b.index] = Q.mul(Q.rotY(-deg * cy * D2R), ql[b.index]); };
      pre('pelvis', ch.pelvis || 0);
      const dc = ((ch.chest || 0) - (ch.pelvis || 0)) / 2;
      pre('spine2', dc); pre('spine3', dc);
      pre('neck', (ch.head || 0) - (ch.chest || 0));
    }
    // (pose.spin: the whole body turned about its own lateral axis, radians, + = backward - a salto; pose.tilt: then
    // about the direction she faces, radians, + = the right side down - a roll over one shoulder; the root is placed by
    // the caller so that the centre of mass stays on its path; pose.wspin: about the viewer's axis, before the yaw - a
    // salto in the picture's plane while the yaw turns about the body's own long axis, a twist: + = as spin at yaw 0)
    const Rw = Q.mul(Q.mul(Q.mul(Q.mul(QW, pose.wspin ? Q.rotZ(pose.wspin) : Q.id()), Q.rotY(yaw * D2R)), pose.tilt ? Q.rotX(pose.tilt) : Q.id()), pose.spin ? Q.rotZ(pose.spin) : Q.id()), root = pose.root || [0, 0, 0];
    const out = new Array(n), by = {};
    for (const b of rig.bones) {
      let R, p;
      if (b.parentIndex < 0) { R = Q.mul(Rw, ql[b.index]); p = root.slice(); }
      else { const P = out[b.parentIndex]; R = Q.mul(P.R, ql[b.index]); p = V.madd(P.p, Q.rotate(P.R, b.at), S); }
      const o = { name: b.id, side: b.side || null, p, e: V.madd(p, Q.rotate(R, b.to), S), R, q: ql[b.index] };
      out[b.index] = o; by[b.id] = o;
    }
    const at = (id, v) => V.madd(by[id].p, Q.rotate(by[id].R, v), S);
    const points = {};
    for (const s of ['R', 'L']) for (const k in rig.desc.points) {
      const [bn, v] = rig.desc.points[k], id = rig.by[bn] ? bn : bn + '_' + s, key = rig.by[bn] ? k : k + '_' + s;
      if (by[id]) points[key] = at(id, rig.by[bn] ? v : (s === 'L' ? [v[0], v[1], -v[2]] : v));
    }
    // props: grip point and handle axis in the hand frame
    const props = {};
    for (const k in rig.desc.props) {
      const pr = rig.desc.props[k], h = by[pr.hand];
      if (!h) continue;
      // (pose.grip[k]: the handle's axis in the hand frame for this pose - a bat turned in the fingers)
      const g = at(pr.hand, pr.grip), d = V.norm(Q.rotate(h.R, pose.grip && pose.grip[k] || pr.dir)), s0 = V.madd(g, d, -pr.gripAt * S);
      props[k] = { start: s0, dir: d, length: pr.length, end: V.madd(s0, d, pr.length * S), grip: g, def: pr };
    }
    // whole-body centre of mass (body segments + props)
    let M = 0, c = [0, 0, 0];
    for (const b of rig.bones) if (b.mass) { M += b.mass; c = V.madd(c, at(b.id, b.com), b.mass); }
    const body = V.scale(c, 1 / M), bodyMass = M;
    for (const k in props) { const pr = props[k]; M += pr.def.mass; c = V.madd(c, V.madd(pr.start, pr.dir, pr.def.com * S), pr.def.mass); }
    // (an empty hand's fingers: their curl, and the fingertip - the hand's farthest reach - as a point)
    const curl = {};
    for (const s of ['R', 'L']) { const id = 'hand_' + s; if (!by[id] || held(rig.desc, id)) continue;
      curl[s] = pose.curl && pose.curl[s] != null ? pose.curl[s] : 1; points['fingertip_' + s] = at(id, fingerTip(rig.desc, s, curl[s])); }
    return { bones: out, by, points, props, curl, com: V.scale(c, 1 / M), comBody: body, mass: M, bodyMass, S, yaw, Rw, breath: pose.breath || 0, hairBend: pose.hairBend || 0 };
  }
  // HAND-HELD ITEMS (generic, the user 2026-12-16: the bottle's carrying kept for any item): each as held in the right
  // hand (grip point and axis in the hand frame, cm; length; where it is gripped and its centre of mass, cm from its
  // start; mass kg; I its own inertia about its centre, kg m^2; radii [cm along it, cm]; the left hand mirrors the grip's
  // z). hold(desc, name, hand) -> a descriptor with the item in that hand (what it held before let go); held(desc,
  // hand) -> the prop it holds or null
  const ITEMS = {
    // a bottle: 30 cm, 1 kg, held by the neck 23 cm from the base, a rag 8 cm [D]; I as a solid cylinder
    // m (3 r^2 + h^2) / 12 = 0.0079 kg m^2 (notes/anthropometry.md 8 [D])
    bottle: { grip: [1, -7, -2.5], dir: [0.906, 0.423, 0], length: 30, gripAt: 23, mass: 1.0, com: 12, I: 0.0079,
      radii: [[0, 3.8], [17, 4.0], [21, 1.9], [30, 1.6]], rag: 8 }
  };
  function hold(desc, name, hand) {
    const it = ITEMS[name], g = it.grip, props = {};
    for (const k in desc.props) if (desc.props[k].hand !== hand) props[k] = desc.props[k];
    props[name] = Object.assign({}, it, { hand, grip: hand === 'hand_L' ? [g[0], g[1], -g[2]] : g.slice() });
    return Object.assign({}, desc, { props });
  }
  function held(desc, hand) { for (const k in desc.props) if (desc.props[k].hand === hand) return desc.props[k]; return null; }
  // an empty hand's fingertip in the hand's frame (cm), its fingers at `curl` of their resting bend (side s: the palm's
  // side is -z on the right, +z on the left)
  function fingerTip(desc, s, curl) {
    const F = desc.fingers, m = s === 'L' ? 1 : -1;
    let y = -7.9, z = 0, a = 0;
    for (let i = 0; i < 3; i++) { a += F.rest[i] * curl * D2R; y -= F.len[i] * Math.cos(a); z += m * F.len[i] * Math.sin(a); }
    return [0, y, z];
  }
  // the lowest sole point at world y (depth 0 = the walk line's depth)
  function ground(rig, pose, x, y, opts) {
    const p = Object.assign({}, pose, { root: [0, 0, 0] }), r = fk(rig, p, opts);
    let m = -Infinity;
    for (const k in r.points) if (/^(heel|ball|tip)_/.test(k)) m = Math.max(m, r.points[k][1]);
    p.root = [x, y - m, 0];
    return p;
  }

  // ---------------------------------------------------------------- self test
  function selfTest() {
    const rig = build(DEFAULT), res = [], ok = (name, c, info) => res.push({ name, ok: !!c, info: info || '' });
    const S = rig.S, f = (v, k) => v.toFixed(k == null ? 2 : k);
    // stature: vertex to sole in the zero pose
    const z = fk(rig, ground(rig, { j: {} }, 0, 0), { cheat: null });
    const top = z.by.head.e[1], h = -top / S;
    ok('stature 175 cm (zero pose)', Math.abs(h - 175) < 0.6, f(h, 1) + ' cm');
    // joint heights against the ANSUR II landmarks at 175 cm (notes/ansur2_female.md; offsets [D]) and the foot length
    const H = id => -z.by[id].p[1] / S, LM = [['ankle', -z.by.shank_R.e[1] / S, 6.7], ['knee', H('shank_R'), 48.1], ['hip', H('thigh_R'), 91.8],
      ['C7', -z.by.spine3.e[1] / S, 150.7], ['shoulder (acromion - 3)', -z.by.clavicle_R.e[1] / S, 141.2],
      ['foot length', (z.points.tip_R[0] - z.points.heel_R[0]) / S, 26.3]];
    const lmErr = Math.max(...LM.map(l => Math.abs(l[1] - l[2])));
    ok('landmarks match ANSUR II (0.3 cm)', lmErr < 0.3, LM.map(l => l[0] + ' ' + f(l[1], 1)).join(', '));
    // handedness (research_report.md: facing right shows the right side; bat on the near side)
    const r0 = fk(rig, { j: POSES.stand, yaw: 0 }), r1 = fk(rig, { j: POSES.stand, yaw: -180 });
    ok('facing right: right hand nearer (z smaller)', r0.by.hand_R.p[2] < r0.by.hand_L.p[2], 'zR ' + f(r0.by.hand_R.p[2]) + ' zL ' + f(r0.by.hand_L.p[2]));
    ok('facing left: right hand farther', r1.by.hand_R.p[2] > r1.by.hand_L.p[2], 'zR ' + f(r1.by.hand_R.p[2]) + ' zL ' + f(r1.by.hand_L.p[2]));
    ok('bat in the right hand', V.len(V.sub(r0.props.bat.grip, r0.by.hand_R.p)) < 9 * S, '');
    ok('facing right: forward is +x', Q.rotate(r0.by.pelvis.R, [1, 0, 0])[0] > 0.99, '');
    const rm = fk(rig, { j: {}, yaw: -90 }), fw = Q.rotate(rm.by.pelvis.R, [1, 0, 0]);
    ok('turn (yaw -90) faces the viewer', fw[2] < -0.99, 'forward z ' + f(fw[2]));
    // symmetry of the zero pose (facing right: mirror = z -> -z)
    let err = 0;
    for (const b of rig.bones) if (b.side === 'R') {
      const a = z.by[b.id].e, c = z.by[b.id.replace('_R', '_L')].e;
      err = Math.max(err, Math.abs(a[0] - c[0]), Math.abs(a[1] - c[1]), Math.abs(a[2] + c[2]));
    }
    ok('left / right mirror symmetry', err < 1e-9, 'max error ' + err.toExponential(1));
    // mirrored parameters give mirrored poses
    const pr = fk(rig, { j: { upperarm_R: [40, 30, 20], forearm_R: [50, 0, 30], thigh_R: [30, 20, -10] } }, { cheat: null });
    const pl = fk(rig, { j: { upperarm_L: [40, 30, 20], forearm_L: [50, 0, 30], thigh_L: [30, 20, -10] } }, { cheat: null });
    let em = 0;
    for (const id of ['hand', 'forearm', 'shank']) { const a = pr.by[id + '_R'].e, c = pl.by[id + '_L'].e; em = Math.max(em, Math.abs(a[0] - c[0]), Math.abs(a[1] - c[1]), Math.abs(a[2] + c[2])); }
    ok('mirrored parameters -> mirrored pose', em < 1e-9, 'max error ' + em.toExponential(1));
    // limits: random parameters clamp into range, clamping is idempotent, in-range parameters round-trip
    let bad = 0, idem = 0, rt = 0, seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 400; i++) for (const b of rig.bones) {
      if (!b.dof || b.free) continue;
      const p = [(rnd() - 0.5) * 400, (rnd() - 0.5) * 400, (rnd() - 0.5) * 300], q1 = clampQuat(b, Q.norm([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]));
      const c = clampParams(b, p), d = b.dof;
      if (c[2] < d.t[1] - 1e-6 || c[2] > d.t[2] + 1e-6 || c[0] < d.a[2] - 1e-6 || c[0] > d.a[3] + 1e-6 || c[1] < d.b[2] - 1e-6 || c[1] > d.b[3] + 1e-6) bad++;
      const q2 = clampQuat(b, q1);
      if (Math.abs(Math.abs(q1[0] * q2[0] + q1[1] * q2[1] + q1[2] * q2[2] + q1[3] * q2[3]) - 1) > 1e-6) idem++;
      const back = quatToParams(b, paramsToQuat(b, c));
      if (Math.abs(back[0] - c[0]) + Math.abs(back[1] - c[1]) + Math.abs(back[2] - c[2]) > 1e-6) rt++;
    }
    ok('limits: clamped parameters in range', !bad, bad + ' out of range');
    ok('limits: clamping is idempotent', !idem, idem + ' changed');
    ok('parameters round-trip', !rt, rt + ' mismatches');
    // whole-body centre of mass of a standing woman: about 0.55 of stature above the floor (female ~0.54-0.56 [W])
    const st = fk(rig, ground(rig, { j: POSES.stand }, 0, 0));
    const ch = -st.comBody[1] / S / 175;
    ok('body centre of mass at 0.53-0.58 of stature', ch > 0.53 && ch < 0.58, f(ch, 3) + ' (with props ' + f(-st.com[1] / S / 175, 3) + ')');
    ok('body mass 65 kg', Math.abs(st.bodyMass - 65) < 0.05, f(st.bodyMass, 2) + ' kg');
    return res;
  }

  Rock.actor = Rock.actor || {};
  Rock.actor.rig = { DEFAULT, build, paramsToQuat, quatToParams, clampParams, clampQuat, POSES, fk, ground, ITEMS, hold, held, fingerTip, selfTest };
  (Rock.modules = Rock.modules || {}).actorRig = actorRigModule;
})(globalThis.Rock = globalThis.Rock || {});
