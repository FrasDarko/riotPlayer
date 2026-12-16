# Player animation - architecture

Procedural animation of the player of a 2D action platformer: a 175 cm woman with a baseball bat (right hand) and a
Molotov cocktail (left hand), as a full 3D skeleton projected into the 2D world. The movement (speed, acceleration,
jumps) comes from the platformer controller; the animation derives everything from it at run time.

Pure modules (port them to the C++ editor): `src/actor/math.js`, `rig.js`, `ik.js`, `motion.js`, `style.js`,
`project.js`, `quality.js`, `surface.js`, and the second player, `src/crawler/crawler.js`. Canvas2D drawing:
`src/render/actor.js`. Tools: `tools/rig.html` (the rig and its motions)
and `index.html` + `src/playground.js` (a test course with obstacles drawn with the mouse). Plan and hand-over:
`docs/animation/PLAN.md`; the papers each part uses: `docs/animation/SOURCES.md`; the research: `docs/animation/`.

The test course is not part of the animation: it is the platformer controller of the rock-terrain demo (`PL`, `step`,
fixed 120 Hz steps drawn interpolated) on polygons rasterised into an occupancy bitmap, which answers both the physics
(`solidAt`) and the feet's one question to the level, `groundAt(x, yNear)`.

## The player skeleton and its motion

The player is a 3D skeleton projected into the 2D world. Requirements, plan and the literature behind every number:
`docs/animation/PLAN.md` and `docs/animation/research_report.md`. Phase 1 builds the rig, the projection and a debug
look; the motions come in later phases. Pure modules (port them): `src/actor/math.js`, `src/actor/rig.js`,
`src/actor/project.js`; Canvas2D drawing: `src/render/actor.js`; tool: `tools/rig.html`.

- **Frames.** Model frame in cm: X forward, Y up, Z right (right-handed, right = forward × up). The root is the pelvis at
  the midpoint of the hip joint centres. World: game units (1 u = 4 cm, `unitsPerCm` 0.25), y down, z away from the
  viewer: `world = root + S·Rw·model`, `Rw = rotX(180°)·rotY(yaw)`. Yaw 0 faces right and shows the **right** side (the
  bat) to the viewer; yaw −180 faces left. A turn runs between them through −90, facing the viewer (a true 3D turn; the
  mirror option stays open, PLAN decision 1).
- **Bones (22) and props.** pelvis, spine1 (lumbar), spine2 (lower thoracic), spine3 (chest, to C7), neck, head; per side
  clavicle, upperarm, forearm, hand, thigh, shank, foot, toes. Lengths and masses: de Leva 1996 female scaled to 175 cm /
  65 kg; the ankle height (7.6 cm) closes the stature. The left side is the mirror image of the right (z → −z; rotations
  about x and y change sign). Bat (84 cm, 0.9 kg) in the right hand: a grip point and handle axis in the hand frame. The
  left hand is empty (2026-12-16): its fingers (`DEFAULT.fingers`: phalanges 4.5 / 2.6 / 2.1 cm, resting flexion MCP
  25, PIP 40, DIP 15 deg) bent by `pose.curl { R, L }` (1 at rest, 0 flat), its fingertip a named point (`fingerTip`).
  Items a hand can hold are generic: `ITEMS` (the bottle: 30 cm, 1 kg, rag 8 cm), `hold(desc, name, hand)` puts one in
  a hand (mirrored for the left), `held(desc, hand)` says what a hand holds; every generator works on `desc.props`.
- **Joints.** Unit quaternions. Parameters per joint `[a, b, t]` in degrees: two swing components on named axes and the
  twist about the bone's long axis; `q = exp(swing vector)·twist`. Limits: twist clamped to an interval, the swing to an
  ellipse with one semi-axis per side (`clampQuat`); hinges lock the other components. Ranges: Soucie et al. 2011 female
  norms where measured, the spine split of White & Panjabi, the rest estimates (see the descriptor comments). The clavicle
  follows the arm (Ludewig 2009 rhythm, `rhythm`), and an optional cheat turns pelvis, chest and head toward the viewer
  by `cheat` degrees, scaled by cos(yaw) so it fades out while she faces the viewer.
- **FK** (`fk`): parents first, `R = R_parent·q`, `p = p_parent + S·R_parent·at`, bone end `p + S·R·to`; named points
  (heel, ball, toe tip, head centre), props, whole-body centre of mass (body 0.554 of stature, body mass 65.0 kg).
  `ground` moves the root so that the lowest sole point is at the physics position (depth 0 = the walk line's depth).
- **Projection** (`project`): `(x + px·(z − z0), y − py·(z − z0))`, the scene's projection. Per bone: screen start and
  end, angle, foreshortening, depth and the direction toward the viewer in the bone frame (for choosing drawings later).
  Parts: limb capsules, the torso as the hulls of five cross-sections (so its width follows the yaw), head, ponytail,
  bat (handle and barrel), any held item (its profile, a rag if it has one), an empty hand (palm, knuckles and the
  fingers' rings at their joints, bent by the curl). **Depth order:** for every pair of parts that overlap on the screen compare z
  where they overlap (parts sharing a joint: their mean z), farther first, topological sort with ties and cycles broken
  by the mean z, hysteresis of 1 cm against flicker, and fixed relations (a hand over the prop it holds) — McCann &
  Pollard 2009.
- **Drawing** (`Rock.render.actor.draw`): capsules with a gradient lit from the scene light's side, the far side of the
  body up to 20 % darker; face and eyes only where they face the viewer.
- **Checks** (`Rock.actor.rig.selfTest`, shown in `tools/rig.html`): stature 175 cm, the right hand nearer when facing
  right and farther when facing left, the bat in the right hand, the turn facing the viewer at yaw −90, left/right
  mirror symmetry of poses and parameters, limits (in range, idempotent, round trip), centre of mass and body mass.
- **In the app** the skeleton replaces the placeholder figure: the stand pose at the physics position, the yaw following
  the facing in about 0.2 s, light and projection from the scene.
- **Gait (phase 2b, in development; `GAIT`, `gait` in `src/actor/motion.js`).** The phase advances with the distance
  travelled; stride frequency from Bruderlin & Calvert (walk) and a running table; the stance share is the measured
  one; the stance leg's angles at contact, mid-stance and toe-off (Novacheck 1998, Chatzilazaridis 2024) are scaled in
  the thigh so the leg's excursion plus the foot's roll covers the stance travel, and give the pelvis height. The stance
  foot rolls heel -> flat -> about the first MTP joint (toes flat) -> about the toe tip; the heel rises when the ankle
  reaches its measured dorsiflexion peak (walk 15, run 30). The swing is driven by thigh / shank angles from lift-off
  through the measured peak knee flexion to the contact angles, the ankle following the shank, never below the ground.
  Walking angles and stance share are Moissenet 2019's female regressions on speed. Pelvic tilt with lumbar
  compensation, rotation, obliquity, arm swing, acceleration lean. Walking passes all its self tests (no sliding,
  measured stance shares, soles never below the ground); centre-of-mass bob 2.7 cm at 0.7 m/s (measured 2.7), 7.5 cm
  at 1.6 m/s (4.8 measured). Running moves vertically like a spring-mass runner (user: the body must not sink after the push-off):
  contact at the measured contact pose, a dip to the measured mid-stance pose, a symmetric rise to toe-off (the foot turns
  further about the toe tip, up to 70 deg, to reach) and a ballistic flight; open: the toe tip dips 0.5-2.4 cm at toe-off,
  sliding up to 0.34 cm at 6 m/s. Sources: `docs/animation/SOURCES.md`.
- **Walking upper body (measured).** Pelvis rotation (women: range 11 -> 19 deg from 0.4 to 1.5 m/s, most forward on
  the leading side at ~4 % of the cycle) and obliquity (range 9.4 deg, the trailing side lower in loading response); the
  thorax turns against the pelvis (0.37 x the pelvis rotation in space), the twist mostly mid / upper thoracic, the neck
  taking the thorax's rotation back; arms 1:1 with the stride, shoulder flexion mean 4 deg with a range growing with
  speed, the elbow 12 deg flexing more as the arm swings forward; the bat arm swings 0.6 x the free arm, and running the
  bat hand flexes and deviates so the barrel leans back (a carry pose [D]).
- **Running upper body and knee drive (measured).** Knee drive from Clark 2020 (peak thigh flexion 0.102 v + 0.273
  rad, women a little lower: 59 deg at 7.8 m/s, 66 at 9.5). Trunk lean 10.3 deg at a jog (Folland 2017), 9 at top speed,
  with a +-2.75 deg pitch wave most flexed at mid-stance. Pelvis: the swing side most forward at mid-swing; shoulders
  their own wave +-8.7 deg about 0.2 of a stride behind (Pontzer 2009, loaded arms), the head turning 0.26 x the
  shoulders. Arms: elbow 92 deg (Yegian 2019), flexing as the arm swings forward and opening in the backswing; shoulder
  range from ~25 deg at a jog to ~108 at 9.5 m/s (sprint data via Macadam 2018); an item in a hand cuts its arm's
  swing by its inertia (1 / (1 + ΔI / 3·0.2 kg m²), ΔI = m·0.44² + I_item: the bottle's 0.75), the bat arm 0.6 of a
  free arm, the thorax yaw ±11.9 deg free, ±8.75 with both arms loaded (`GAIT.load`), the wrist keeping the bat's lean. Acceleration: the trunk leans 1.8 x atan(a / g) (the hips flexed),
  through a critically damped spring (~0.15 s), the whole trunk at most 30 deg running and 20 walking (a sprint
  start's 49 deg needs the whole body inclined; leaning only the trunk that far looked like folding into the ground);
  braking at most 15 back. The late swing keys move with the stance-scaled contact pose (no lurch onto the contact
  angle), and a 6 cm clearance over the second half of the running swing makes the foot come down onto the ground
  instead of skimming it.
- **Terrain (phase 2c).** The gait asks the level one generic question, `input.ground(x, yNear)` -> the top of the
  ground below x near yNear, or null (none): any collision can answer it (the test course: `groundAt` on its obstacle bitmap). Each
  footprint is searched near its nominal place (+-20 cm) for heel and ball on the ground, a slope of at most 25 deg,
  nothing under the foot above its line and the toes supported (`footholdAt`); the stance foot lies on that line, its
  rockers and pivots turned with it. The swing foot's floor is an envelope of the ground (`envelopeAt`: ground within
  +-24 cm counts k = 1.2 cm lower per cm away, on a world grid) so a riser becomes a steep ramp and an edge a ramp down;
  footprints the envelope would cover are not taken; the swing foot dorsiflexes before it is lifted. The swing ends on
  the predicted footprint (its shift and height blended in from 30 % of the swing). The pelvis stands on the support
  level: the line from the planted foot to the next footprint at the body's position, followed by a critically damped
  spring (18/s) with the line's slope fed forward (no lag along a slope), each leg's reach still limiting it; walking,
  the difference a sloped footprint makes to the leg's height is smoothed too. In the air the stored footholds move with
  the body (the jump is phase 3). Checked on synthetic ground (`Rock.actor.quality.TERRAINS`: steps up to 25 cm,
  slopes up to 25 deg, bumps, gaps) at 1.4-9 m/s: penetration up to 2.7 cm, pops up to 2.9 cm.
- **In the game (phase 2d, `src/playground.js` `animate`; first built in the rock-terrain demo's `app.js`).** Idle when still on the ground, the gait when moving: the gait
  starts from the standing feet (`gaitStart`: both planted, the foot behind lifts first) above 0.6 m/s, and below 0.3
  m/s the idle takes over: a foot in the air, or a planted foot more than 20 cm from the standing position, steps
  there (0.28 s steps one after the other), a planted foot close enough stays.
  The facing turns in 3D with the head, neck and chest leading (women's standing turns: head, thorax +20 ms, pelvis
  +70-105 ms). An empty hand's curl - what each generator asks for, 1 when it says nothing - is followed over 0.08 s,
  so no hand-over flattens or closes the fingers in a frame. Then the style layer. In the air the gait holds (phase 3:
  jumps).
- **Gait robustness (speed changes).** Walking and running are two setups (`modeSetup`) mixed by `st.runK`; the target
  mode changes at a foot contact (hysteresis 2.1 / 1.9 m/s) or at once when the speed leaves a mode's range by 0.4 m/s,
  and the mix follows within one step. Each leg has its own state: a stance ends at toe-off, a swing at contact, the
  swing progressing from its own lift-off. A stance foot lifts off early when the leg cannot reach it even with the
  push-off or the hip would extend past its limit (toe-off when the leg is at its end); the pelvis lowers only early in
  a stance; its walking height uses the scheduled foot roll (no feedback from the push-off); the acceleration lean is
  30 % pelvis, 70 % spine. Ramp scenario (`Rock.actor.quality.scenario`, 0.3 -> 8 m/s at 6 m/s2 and back): contact
  drift 2.7 cm, penetration 1.4 cm, IK misses 2.5 cm (before: 48 / 32 / 76 cm).
- **Style layer (`src/actor/style.js`).** Over the measured motion, the upper body only (contacts untouched): the
  deviation from the rest pose x (1 + 0.3 level), then damped springs per joint, frequency falling along the chain
  (spine 7 Hz ... hand 4 Hz: succession), damping 0.9 / 0.55 / 0.35 at level 0 / 0.5 / 1 (follow-through, overshoot
  0 / 12 / 30 %); the mohawk's crest bends against the body's acceleration (underdamped). Level 0 = the measured motion,
  1 = cartoon; default 0.5 (moderate action style, the user's choice). `tools/rig.html`: style slider.
- **Quality checks (`src/actor/quality.js`).** SPARC (Balasubramanian 2015) and LDLJ (Hogan & Sternad 2009) on speed
  profiles; the ramp scenario above, also on synthetic terrains (`TERRAINS`; penetration as the shorter of vertical and
  horizontal depth, hover of a planted pivot). Thresholds and the full check list: `docs/animation/notes/motion_quality_metrics.md`.
- **Measured body (phase 1e).** The joint heights sit between ANSUR II landmarks (US Army 2012, 1986 women, means
  predicted at 175 cm by regression; `docs/animation/notes/ansur2_female.md`): ankle 6.7 (lateral malleolus), knee 48.1
  (mid-patella − 1 [D]), hip 91.8 (trochanterion [D]), C7 150.7, shoulder 141.2 (acromion − 3 [D]); so thigh 43.7,
  shank 41.4, trunk 58.9 (de Leva's split), neck + head 24.3. De Leva's female lengths (thigh 37.2, from 15 women) put
  the hip 3.4 cm below the trochanterion and were replaced; his mass fractions stay. Widths: limb radii = ANSUR girths /
  2π, torso sections from the hip, waist (navel), bust and acromial breadths and depths, the head from its breadth and
  length, the feet as hulls of sections from the foot, heel and bimalleolar breadths (foot length 26.3). Self test:
  the landmarks within 0.3 cm.
- **IK** (`src/actor/ik.js`): analytic two-bone solver (law of cosines) with a pole vector and a bend side (+1 knee,
  −1 elbow); the bone frames are built from the bend plane, the lower bone keeps the upper bone's hinge axis.
- **Idle (phase 2a, `src/actor/motion.js`).** Quiet standing with the feet planted: the ankles are anchored where the
  standing template puts them, the legs reach them by IK, the pelvis drops until both legs reach (the loaded leg
  straightens). Breathing (rate and depth from an exertion value the app raises while running fast and lets recover),
  antero-posterior sway as an inverted pendulum about the ankles, weight shifts between the legs at intervals (pelvis
  over the loaded leg, the unloaded side drops, the unloaded knee bends through the IK, the spine rights the head).
  Values (`IDLE`, sources in `docs/animation/notes/idle_standing_breathing.md`): 16.7 breaths/min at rest, inspiration
  41 % of the cycle, up to 36/min after exertion with a 92 s recovery; chest wall 2-3 mm per quiet breath; sway 0.28 deg
  rms at 0.20 / 0.43 Hz; a postural change about every 30 s between an even stance and a 90/10 hip-shot stance; the
  pelvic obliquity of hip-shot standing (3 deg) has no measurement. Self test: ankles fixed over 90 s, soles on the
  ground, centre of mass over the feet, weight shifts present. In the app the idle runs on the ground when still and
  fades out with speed.

## The Crawler (the second player)

Tab switches the keys between her and the Crawler: a 195 kg quadruped robot on four sprawled spider legs (half her
height, three times her width and mass; RIOT ROOTS look: a bronze clockwork case with a blue core and a cradle for her
on top). `src/crawler/crawler.js` is pure (`build`, `create`, `place`, `step`, `project`); the playground feeds it the
keys, the level's `solidAt` and the physics' gravity, steps it in fixed steps of at most 1/120 s (exact in slow motion)
and draws its parts with `Rock.render.actor.draw`. Sources and measurements: `docs/animation/SOURCES.md`, "The Crawler".

- **The legs carry it.** The keys point a way on the screen; the way is latched along the body when near it, so a key
  held along a surface keeps it going round corners. Each foot finds a foothold on whatever surface its leg reaches
  (`foothold`: a ray under its place, the line from its hip, an arc about the hip - in reach, in sight of the hip,
  facing the body, not an edge, no nearer the hip than the folded leg where it comes down). The body's place and roll
  are the rigid fit of the legs' neutral feet onto the feet's support (`Rock.actor.math.fit2`, Kabsch) turned toward
  the mean of the contact normals, through a critically damped spring; it goes only as far as two standing legs still
  reach, slower while the leading feet find nothing; its case is pushed out of the level along the surface's normal.
  So it walks floors, slopes, walls and ceilings, steps onto a wall or a ceiling where its feet find it, wraps round a
  ledge's or a slab's end, and braces across a chimney. With fewer than two feet holding it falls under the game's
  gravity and catches where its feet meet the level; Space lets go of a wall or a ceiling.
- **Gait.** One clock with the lateral-sequence offsets, the crawl toward the trot by the Froude number, stride by
  dynamic similarity, the Raibert neutral point, minimum-jerk swings lifted off the surfaces left and reached and over
  the level between; a leg near folded lifts, a swinging foot near the fold spreads out in depth.
- **Shared code.** `Rock.actor.surface` (the level's questions: line, along, ray, leave, arc) serves both characters;
  `Rock.actor.ik.reach` is the two-bone solve behind her `twoBone`; `Rock.actor.math` has the shared easing, the
  critically damped `spring` and `fit2`; `Rock.actor.project.projector` is the scene's oblique projection.
