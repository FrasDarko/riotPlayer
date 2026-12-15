# Procedural player animation: requirements and plan

Branch `proceduralAnimation` (from `main` ee9e14c). This file is the hand-over between sessions.

**Status (2026-12-11): phase 1 done** - `src/actor/math.js`, `src/actor/rig.js`, `src/actor/project.js`, `src/render/actor.js`,
`tools/rig.html`, the skeleton in the app (ARCHITECTURE.md). Self test 13/13. Differences from the plan below: the
descriptor is `Rock.actor.rig.DEFAULT` in code (no `skins/player/rig.jsonc` yet, file:// cannot fetch it); the thigh is de
Leva's 37.2 cm, because de Leva's lengths sum to the stature (with 41-43 cm she would be 179-181 cm unless the trunk is
shortened); the "bat over the shoulder" test pose was dropped (bat poses belong to phase 5).

**Status (2026-12-11, later): phases 1e and 2a done.** 1e: the body from ANSUR II (notes/ansur2_female.md) - the joint heights
between measured landmarks give a thigh of 43.7 cm, so open decision 3 (thigh length) is settled by data; widths from
girths and breadths. 2a: idle with IK-planted feet (`src/actor/ik.js`, `src/actor/motion.js`); its numbers come from
notes/idle_standing_breathing.md (measured where available; hip-shot pelvic obliquity has no data). Self test 18/18. The user: anatomical correctness before looks. **Next: 2b.**

**Status (2026-12-11, latest): 2b in development** - 13 of 15 gait self tests pass (see ARCHITECTURE.md). Walking now uses Moissenet
2019's speed regressions (b39c2f0+). Open: the centre-of-mass bob at 1.6 m/s (7.5 vs 4.8 cm: one pelvis height for both
hips in double support - model the double-support pelvis), walking toe dips 0.5-0.7 cm. Tried and reverted: letting the
leading leg carry the pelvis with the trailing foot pushing off up to 85 deg (ankle limits broke, sliding 8.8 cm).
Running (user's observation at 0.1x: the body sank after the push-off instead of bouncing): now a spring-mass vertical
motion (contact pose -> measured mid-stance dip -> symmetric rise at toe-off -> ballistic flight) with a running push-off
(the foot turns up to 70 deg about the toe tip); open: toe-tip dips 0.5-2.4 cm at toe-off, sliding up to 0.34 cm at 6 m/s
(the cause is not the push-off cap - investigate the foot / toe joint clamps at toe-off). Then 2c (terrain) and 2d
(starts, stops, turn) before the app uses the gait. Physiognomy: ANSUR II limb sections, red mohawk (user's design).

## Requirements (from the user)

- The player is a woman, 175 cm, athletic build, holding a **baseball bat in the right hand** and a **Molotov cocktail in the left hand**.
- A full skeleton with every limb, **including the spine**, animated **procedurally** while she moves over the terrain.
- The motion is **3D and projected onto a skeleton in the 2D world**: hip rotation, clavicles, spine twist and so on.
- First motions are walk, turn-around and jump. Later motions are salto, wall jump, cartwheel, bat swing and similar. All of them must be **fast and expressive**.
- **The movement parameters will still change**: speed, acceleration, jump height, gravity, double jump and the rest of `PL` in `src/playground.js` (from the rock-terrain demo's `app.js`).
  - The animation must not hard-code today's values. Every quantity that depends on the controller is computed from the controller's parameters and state at run time:
    - stride and cadence from the current speed;
    - lean from the filtered acceleration;
    - flight time and landing point from the current velocity and gravity;
    - flip rotation fitted to the predicted airtime;
    - landing depth from the impact velocity.
  - Numbers in this file and in the report that come from the current physics are examples for today's values only: 240 u/s ≈ 9.5 m/s, 0.655 s airtime, "9× too high", 2600 u/s². They include everything marked [D] that uses `PL`.
  - The automated checks run with several controller parameter sets, as well as across presets and seeds.
- **Scientific papers are the main source** for techniques and numbers. Talks and blogs are secondary only.
  - The literature review is [research_report.md](research_report.md), with the researchers' notes in [notes/](notes/). Every value there is tagged [M] measured, [D] derived or [W] weak.
  - [SOURCES.md](SOURCES.md) lists which sources the code actually uses, and for what. List only sources in use; update it whenever a source starts or stops being used.
- General project rules still apply:
  - Code, comments and docs are in English.
  - Changes must hold on any terrain and at any speed, not only on one course.
  - Pure modules have no DOM, so they can be ported to the C++ editor.
  - Commit only when asked.

## Architecture (research_report.md, "Six layers")

The platformer controller stays authoritative. The skeleton is recomputed every frame as a view of the controller's state, and no animation layer can delay control.

1. **Controller**: position, velocity, contacts and facing. Today this is in `src/playground.js` (`PL`, `step`); it moves to a pure module later.
2. **Generators**: produce the target 3D pose.
   - A gait generator driven by one phase variable.
   - An aerial planner that rotates the body about the whole-body centre of mass.
   - Action sequencers for the swing, the throw and the wall push.
3. **Contacts and IK**: analytic two-bone IK with a body-space pole, re-predicted footprints, and Johansen's pelvis height.
4. **Joint limits**: swing-twist limits, with hinges for knee and elbow.
5. **Polish**: half-life springs, succession, inertialization and a PBD ponytail.
6. **Projection** with the scene's oblique projection, depth ordering, and drawing selection by view.

### Conventions already settled

- **Units.** 1 game unit = 4 cm, so the 44-unit collision box is 175 cm. Gravity 2200 u/s² is about 9 g.
- **Time vs distance.** With today's physics the game jump is spatially about 9× exaggerated but timed like a real 0.53 m jump.
  - All durations come from biomechanics in real seconds: take-off, flip rotation, landing absorption, swing and throw events.
  - Only distances scale with the game.
  - The mapping is computed from the controller at run time, because the physics will change. For example, the equivalent drop height is h_eq = (g_real / 2) · (v_impact / g_game)².
- **Projection.** The scene draws (x, y, z) at (x + px·z, y − py·z), with px = 0 and py = 0.4.
  - It is a parallel projection, so plain z is the exact painter's key where two parts overlap.
  - A bone pointing straight into depth is drawn vertically at 40 % of its length.
- **Handedness** (corrected in the report). A person facing the viewer's right shows her **right** side.
  - With a true 3D turn, the bat is on the near side when running right and on the far side when running left.
  - Verify this with a test pose in phase 1a: a mirrored axis would silently swap the hands.
- **Rotations.** Store unit quaternions, with scalar angles for knee and elbow. Use the exponential map for IK, springs and additive offsets. Blend with sign-aligned normalized sums.

## Phase 1: skeleton, projection, debug drawing, tool (next step)

Estimate: 2–3 hours, about 1000–1300 lines. Stop after each sub-step and show the user a picture.

| Step | Content | Files (proposed) |
|---|---|---|
| 1a | **Rig and maths.**<br>- Bone hierarchy and rest pose from de Leva's female tables, scaled ×1.00865 to 175 cm / 65 kg (report, "De Leva's female tables").<br>- Vector and quaternion maths, FK, swing-twist and hinge limits (Soucie female ROM), whole-body centre of mass including the props.<br>- Bat 84 cm, 0.9 kg, I_knob ≈ 0.32 kg·m². Bottle about 1 kg, about 0.03 kg·m² about the grip.<br>- Clavicle driven by arm elevation (Ludewig 2009, 2.1–2.4 : 1).<br>- Tests: handedness test pose, left/right symmetry, limits, centre of mass. | `src/actor/rig.js` (pure), `skins/player/rig.jsonc` (descriptor) |
| 1b | **Projection and drawing.**<br>- Per-bone projection: anchor, screen angle, foreshortening, view direction in the bone frame, depth key.<br>- Depth order by z at the overlap, with hysteresis.<br>- Shaded capsules plus the bat and bottle as proxy segments. | `src/actor/project.js` (pure), `src/render/actor.js` (Canvas2D) |
| 1c | **Tool page.**<br>- 3D orbit view and 2D projection side by side.<br>- Joint sliders, test poses, a body-cheat slider and a turn preview (yaw 0–180°). | `tools/rig.html` |
| 1d | **App and docs.**<br>- The skeleton in the app instead of the placeholder figure (rest pose follows the physics body).<br>- A section in `ARCHITECTURE.md` for the C++ port.<br>- Commit. | `app.js`, `index.html`, `ARCHITECTURE.md` |

### Skeleton (22 bones and 2 props)

- **Spine chain:**
  - pelvis (root), with hip joint centres about 17.4 cm apart (Hara 2016);
  - 3 spine segments, mapped to de Leva's lower, middle and upper trunk;
  - neck and head.
- **Per side:**
  - clavicle, upper arm, forearm, hand;
  - thigh, shank, foot, toes.
- **Props:** bat attached to the right hand, bottle to the left hand. The grip axis is near the metacarpal heads, 6.5–8 cm beyond the wrist centre [D].

The de Leva female thigh is unusually short (37.2 cm). The report suggests 41–43 cm, which is an open decision; make it a descriptor value.

## Later phases

2. **Ground locomotion.** Idle, walk/run by speed, foot IK on terrain, starts, stops and skids, and the turn.
3. **Jump.** Take-off, flight, landing, double jump, and falling off a ledge.
4. **Acrobatics with new physics.** Salto, wall slide and wall jump, cartwheel.
   - **Climbing steep terrain** (the user, 2026-12-14): up slopes too steep to walk, with the hands and the feet - the
     four contacts planted on the terrain's surface (foot and arm IK), moved one at a time, the body following. The bat's
     knob stabbed into the slope and the left elbow on it, keeping the bat and the bottle (decision 6b). In (see the status of 2026-12-14, night).
5. **Combat.** Bat swings on the ground, in the air and while running (upper-body mask), and the bottle throw.
6. **Look and port.** Final art, shading with the scene's light, a shadow, occlusion by nearer rock (needs terrain depth), and the C++ spec.

Key numbers for phases 2–5 (report, "Component map"):
- **Walk → run.** Switch at 2.1 m/s going up and 1.9 m/s going down. Walking cadence ≈ 92.6·√v steps/min.
- **Sprint.** About 4.3 steps/s and 2.2 m steps at 9.5 m/s (0.11 s contact).
- **Vertical bob.** 2.7 → 4.8 cm walking, about −7 cm running, in inverted phase.
- **Lean.** atan(filtered acceleration / g), clamped.
- **Turns.** Head first with up to 25° lead, then trunk and pelvis, then feet; compressed to 0.15–0.25 s.
- **Flips.** Rotate about the centre of mass; tuck inertia is 0.34–0.46 of layout; a ±25 % momentum cheat is not noticed.
- **Landing.** Soft landing reaches about 117° knee flexion. Above about 0.75 m equivalent drop, use a roll or a precision landing.
- **Swing and throw.** Onsets go proximal to distal, with distal peaks clustered at contact or release. Bottle throw lasts 180–250 ms [D].
- **Springs.** Half-life 10–20 ms on the core. Anticipation is authored in the generators, not filtered in.

Automated checks to build alongside:
- no foot sliding during stance;
- no knee pop;
- the centre of mass exactly on the physics parabola in flight;
- the bat and limbs outside the torso silhouette at key poses;
- run over all presets and seeds.

## Open decisions (ask the user; evidence in the report, "Decisions still open")

1. **Facing change.** True 3D turn, mirroring, or mirroring with a hand pass. No study exists; settle it with an A/B playtest.
2. **Body cheat toward the camera.** 0°, a uniform 15–25° (craft convention), or per segment with the hips low and the chest and head high.
3. **Thigh length.** de Leva's 37.2 cm or 41–43 cm.
4. **Gait.** A separate walk gait, or run-only.
5. **On-screen size of the character in the game.** This decides how much detail is needed.
6. **Cartwheel with full hands.** A no-hands aerial (recommended), or support on the bat fist.
6b. **Climbing with full hands.** Decided by the user (2026-12-14): she climbs on the fists and the forearms, keeping
   the bat and the bottle. Amended the same day: on steep ground she stabs the bat's knob (the bat held by the handle)
   into the slope and pulls herself up on it; the left arm uses the elbow.
7. **Phase-1 look.** Shaded capsules (recommended) or thin 2D sticks.
8. **The rest of the 13 report decisions.** Jump anticipation, flip planning, throwing-hand dominance, stylisation level, joint-limit fidelity, big-fall landings with full hands, hit-stop, and top-speed cadence.

**Status (2026-12-11, night):** phases 2c and 2d in. Measured walking upper body (pelvis rotation and obliquity,
thorax counter-rotation, arms and elbows from women's data). The gait in the game: start from the standing feet, stop
into the idle with a settling step, head / neck / chest leading the turn, bat carried while running. Terrain foot
placement through one generic ground query (`input.ground(x, yNear)`, any terrain the game has): footprint search,
feet on slopes, a ground envelope for the swing, the pelvis on the line between footprints; synthetic terrains in the
quality module (steps, slopes, bumps, gaps): penetration <= 2.7 cm, pops <= 2.9 cm. Style default 0.5 (the user's
choice). Self test 30/35 (open: running contact slides 0.25-0.35 cm, running toe dips 0.5-1.4 cm, walking bob at 1.6 m/s).
All research notes are in. Running from notes/running_fullbody.md is in (knee drive, trunk lean and pitch, pelvis /
shoulder / head rotation, arms and elbows with the loads, start lean); running contacts no longer slide. Fixed after the user's review: the running foot skimmed the ground before contact
(swing clearance, keys led to the scaled contact pose), the start folded the trunk (lean spring, 30 deg cap), a
short move left a wide stance (settling steps). Open: the bat passes close to the face at ~6 m/s; a sprint up a
25 deg ridge reaches the hip's flexion limit; a realistic stop needs braking steps the instant platformer stop does
not leave time for; a start lean of the whole body (legs too). Next: phase 3 (jumps).

**2026-12-14:** the player animation moved out of the rock-terrain demo (terrainGen, branch `proceduralAnimation`,
commit 1934d01) into its own project `player_anim`, with `tools/rig.html` and a test course (`index.html`) in place of
the terrain: obstacles drawn with the mouse (rectangle, polygon, freehand), erase, undo, export / import.

**2026-12-14, later: running fixes and phase 3 (jumps) in.** The user: the game must stay responsive; the jump height
follows how long the key is held (the physics cuts the rise on release, `PL.cut`); the movement parameters are sliders
on the test course (Physics card, kept in the browser).
- Fixed: a squat in every standing start (the walk setup evaluated at sprint speed during the walk / run mix: each setup
  now within its mode's range); a 7.5 cm dip at the first contact (a foot landing out of reach lands where the leg
  reached); the bat through the head from 4 m/s (`batClear`: 14 cm from the head centre by wrist deviation, then the
  elbow; also after the style springs); the stop (`brakeAt`: the pelvis drops and moves back, the trunk leans back, from
  the start of the deceleration, carried into a restarting gait); generator hand-overs keep the pelvis where the old
  generator left it (playground `ACT.carry`, fades in 0.12 s).
- Phase 3 (`air`, `airStart`, `airDouble`, `predictLanding`, `landing`, `landAt` in `src/actor/motion.js`; `pose.spin` in
  `rig.fk`): no counter-movement (impulse on the press frame), the take-off extension shown in the first 0.1 s; knees up
  in flight; a running take-off with the swing leg leading; the legs reach for the predicted contact from 0.24 s before
  it; a walk off a ledge (loose legs, arms out); the double jump is a front salto (tuck, 2 pi about the centre of mass,
  done 0.1 s before the contact, else only a tuck). The centre of mass stays on the physics path (0.00 cm in the self
  test). Landing: the impact speed -> the real drop height with the same fall time -> peak knee flexion and time to it
  (full jump 0.53 m -> 89 deg in 0.22 s; a hop stiff), smaller landing into a run (the run goes on over the leading leg).
  Self test 42/44 (the two old running-toe dips).
- Open: arms and the bat during a salto are posed, not planned against the body; landing on one foot from a run (now two
  feet, the swing leg goes on); a roll for big drops (h_eq > 0.75 m: a 9 g fall reaches it only from ~6 m); wall slide
  and wall jump (phase 4).

**2026-12-14, evening: the roll.** A landing from h_eq >= 0.75 m (the Physics card's "Roll from drop") at >= 2 m/s
forward is a roll (`roll`, `rollStart`, `ROLL` in `src/actor/motion.js`; `pose.tilt` in `rig.fk`): one forward turn
about the centre of mass (kept over the box), the body placed with its lowest surface point on the ground (torso
sections, head, limbs, soles as spheres), so it bears on the feet, the bat fist, the right shoulder (the body tilts up to
1 rad about the direction of travel: the diagonal shoulder roll, as the hands hold the bat and the bottle), the back, the
hips and the feet again. The feet stay pinned (IK, turning about the ball joint: the heel comes down, then rises past
the ankle's limit) until the dive or a stretched leg, and are set down flat when they come round. The wrists and the
forearm twist keep the bat and the bottle out of the ground (the least change, rate-limited). Duration 2.2 m of ground
per roll within 0.55-0.85 s. Out of it: the gait from mid-stance (or the idle), the crouch rising in 0.35 s, the upper
body and the swinging leg blended in 0.15 s; a jump out of it unwinds the turn and the tilt in 0.18 s (the air's entry
blend now covers the trunk too). With the default physics a double jump's landing (0.94 m) rolls, a single jump (0.53 m)
does not. Self test 45/47 (the roll at 3 / 6 / 9.6 m/s: <= 2.4 cm in the ground with the props, the head >= 2.4 cm
clear, a pinned ball joint <= 0.5 cm; the two old running-toe dips). Open: a roll that keeps rolling at a stop
(the box stops; the roll finishes in place); no roll kinematics past the feet phase exist (the keys are [D]).

**2026-12-14, late: phase 4 - the wall slide and the wall jump.** Physics (`src/playground.js`, the Physics card): beside
a wall (solid at 0.5 / 0.7 / 0.9 of the box height, 1 unit out), falling and pressing toward it she slides at most at
`wallSlide` (3.6 m/s); a jump from it (or within `wallCoyote` 0.08 s after leaving it) pushes off at `wallJumpX` /
`wallJumpY` (9.2 / 25.6 m/s), facing away, the input ignored for `wallLock` (0.14 s); it comes before the double jump and
gives it back. Pose (`wall`, `WALL` in `src/actor/motion.js`): she faces the wall, the centre of mass over the box as in
the air (so the hips are ~40 cm from it). The shoe tips on the wall at 22 and 10 cm above the box bottom (the higher one
the leg whose hip is the farther from the wall), the toes bent up 35 deg, the foot's pitch the nearest to 15 deg up the
ankle allows (dorsiflexion 30: a sole flat on the wall would need the shank level), the knees turned out until they are
off the wall. The forearm of the arm nearer the wall (the cheat turns the chest ~12 cm) against it, the wrist 14 cm above
the shoulder (the arm IK repeated over the clavicle's rhythm); the other arm back, its forearm turned so what it holds
stands upright. The wrists and the forearm twists keep the bat and the bottle out of the wall and, in the picture, off
the face (`propClear` takes an obstacle function now). Into it a 0.1 s blend; out of it the air with the legs extended
from the push, or a fall; down to the ground: settling steps. Self test 47/49 (the wall on either side: the tips within
0.2 cm, nothing of the body or the props in the wall, the centre of mass within 1 cm). Fixed on the way, for every turn:
the cheat used cos(yaw) of degrees (every turn wobbled the arms ~20 cm frame to frame; facing left was cheated 60 %); in
the air the turn is a critically damped spring with at most 15000 deg/s^2 (a reversal mid-turn no longer whips the
arms); the head and chest lead of a turn is filtered (it jumped with the target); landings and stops blend the upper
body (0.12 / 0.15 s: the arms jumped up to 15 cm); a landing carries the higher air pelvis down into the gait (it
dropped 7-12 cm in one frame). Open: the take-off frame's head jerk (pre-existing); a wall jump chain between two walls is
untested (the default course has one wall); the slide pose is [D] (no study, JAK 6); a wall too low for the feet.
(The user later: bouncing from one wall to another works.)

**2026-12-14, night: climbing steep ground; the bat lowered in a fast run.** The user: she climbs on the fists and the
forearms (decision 6b); when running fast the right arm and the bat come down instead of swinging round the head.
- The bat in a sprint (`GAIT.batLow`): from 4.5 to 7.5 m/s (followed in 0.25 s) the bat arm hangs lower (mean swing -12
  deg, half the swing, elbow 40 deg, abducted 12 deg) and the forearm turns (60 deg) with the wrist bent down 20 deg: the
  bat low by the hip, pointing forward and down. At 9.5 m/s it is 78 cm from the head (was 14).
- Physics (`src/playground.js`): on the ground, slopes of `climbMin`..`climbMax` (40-70 deg, sliders) are climbed at
  `climb` (0.6 m/s along the slope), up or down; the slope is measured under the box (both halves steep to start; going
  on while any of four 8-10 u lengths within 20 u is, so she finishes over a top and steps back from a foot) or just
  ahead of it when pressing toward it (two 5 u lengths: a step's front is steep over the first only). Running into a
  slope takes its speed at once. Steeper than `climbMax` ahead: no step-up (a wall). `surfaceAt` is `groundAt` with
  the search range as a parameter.
- Pose (`climb`, `climbStart`, `CLIMB` in `src/actor/motion.js`): she faces up the slope (also going down it). The trunk
  along the slope plus 20 deg (the hips 44 cm off it, the shoulders down to the forearms); one limb moves at a time, a
  lateral sequence (right hand, left foot, left hand, right foot), each once per 24 cm of slope, the places a lattice
  fixed along the slope (the gait is a function of the distance climbed; a stopped body finishes the move in progress
  in 0.18 s). The wrists on the slope 3.5 cm off it (the forearm on it), the elbows turned out of it; the shoe tips on
  it, the knees turned out; the hips rise when a folded leg's knee would go into the slope. The arms turn at most
  1200 deg/s (the elbow's turn-out changes in steps). The props off the slope and, in the picture, off the face.
  Shared with the wall slide now: `legToTip`, `armToWrist` (both judge a try by where the joint-limited FK puts the
  limb, not the IK's unclamped answer). Into it a 0.25 s blend of the whole body; out of it the gait (the legs blended
  too) or the idle (settling steps); a jump: the air with a 0.18 s blend.
- Default course (storage key v2: an edited course from before is not loaded; export it from an older copy if needed):
  the world is 3200 u wide; after the stairs a 45 deg slope (1.6 m), a ledge, 60 deg (2.4 m), a ledge, 68 deg (1.6 m),
  a top and a 5.6 m drop; then a round hill (56 deg at its steepest); the end wall at 3170.
- Self test 50/52 (the two old gait soles 0.33 / 0.37 cm): climbs of 45 and 65 deg, either way - the contacts within
  0.5 cm, nothing more than 2.5 cm in the slope, no jump over 35 cm a frame (4-8).
- Open: at a slope's foot and over its top the feet are up to ~15 cm off their places for a moment, and a hand can be
  in the top's edge; a hand finishing its move or the start / end of a climb jerks up to ~50-80 cm a frame in the test
  course (the steady climb ~30); stepping off a climb backwards the ground turn is fast (the existing 0.05 s); above
  ~70 deg the ankles reach the slope (hence `climbMax` 70); no mantle over a top (she crawls over it).
- Paused by the user (2026-12-14) with two notes for when it resumes: the start must not bow down or crouch in place -
  she moves forward and leans into the climb naturally (today the physics cuts the speed at once and a 0.25 s blend
  bends her over at the slope's foot); a faster climb must not just play the same motion faster - bigger, more
  aggressive motion (longer reaches, higher hand lift, trunk twist and surge with each reach).
  Resumed the same day with: "it's both running and climbing", no climbing down, everything smooth (the climb must not
  slow the game down).

**2026-12-14, late: the bat's handle grip, the knob stab, the left elbow; the climb starts at the feet, ends on them.**
The user: the bat is held by the handle as in baseball, not at the very end; on a steep climb she stabs the handle's
end into the ground and pulls herself up on it; the left arm uses the elbow; the climb must not start until a foot has
to step onto the slope; over the top she does not crawl out - once the hands reach the top she goes on on her legs.
- Grip (`src/actor/rig.js`): the bat held 12 cm from the knob (was 4), the knob showing below the fist. The longer
  knob reached the ground in a fast roll: the forearm turns -60 deg in the roll's middle (`ROLL.batTurn`, `batU`).
- Climb (`CLIMB`, `climb`, `climbStart`): no climbing down. The right hand's place on the lattice is the knob's, stabbed
  3 cm into the slope (`stab.dig`), the bat leaning up the slope and out of it (`stab.dir`), the elbow up off the slope
  as in an ice-pick strike; the wrist bend, deviation and forearm twist are solved for it (joint ranges, at most
  900 deg/s), the wrist target corrected a few times on the knob's miss (the best try kept). The left elbow is the
  contact (4 cm off the slope, the elbow's radius), the forearm along the slope, the bottle off it. Faster and bigger:
  a 75 cm cycle at speed (24 cm slow), longer swings; the trunk 26 deg into the slope facing right, 34 facing left, and
  rolled -32 deg (the cheat turns the chest, so the left shoulder is out of the elbow's reach facing left otherwise).
- Physics (`src/playground.js`): the climb starts only on the ground with the slope at the feet (`climbAtFeet`: steep
  2-7 u ahead or within 4 u), not when she stands before it; the yaw turns to the slope then too. Near the top
  (`climbTop`: no steep ground 8-14 u ahead) the pose stands up in 0.25 s (`upT`): the trunk to 25 deg, the arms back to
  the carried pose, the props clear the ground, and she steps over it on her feet.
- Gait: running down a crest at speed the landing foot's search could throw the root ~10 km away; its shift is capped
  at 12 cm per try.
- A faster run is bigger, not only faster (`GAIT.drive`; the user, 2026-12-14): from 2.5 to 8 m/s on top of the measured
  values the trunk leans up to 12 deg further (21 at 9.5 m/s, was 9) and pitches more with each stance, the pelvis and
  the shoulders turn 4 and 8 deg more, the arms swing 15 % wider (centred 5 deg further back, so the fist stays below
  the face; the bottle arm's share 0.85, was 0.75), the elbows 20 %, the knee drives 12 deg higher, the head goes down
  5 deg with the trunk.
- Self test 53/54 (the old gait sole at 3.5 m/s, 0.32 cm): rolls, climbs of 45, 60 and 65 deg either way at 0.6 and 3 m/s - the knob
  within 1 cm of its place, the left elbow within 5 cm, nothing more than 2.5 cm in the slope, no jump over 35 cm a frame.
- Open: running down the hill's steep side at ~9.6 m/s the feet go into the ground and jerk (the gait, ~2 m a frame at
  worst - gone with the slide, below); in the test course the climb's start and top jerk up to ~1 m a frame for a frame; facing left at speed the
  elbow is up to ~6 cm off; over the top the first step is a high knee while still climbing.

**2026-12-14, night: the climb one-handed, a dagger's stab; the slide down steep ground; off a ledge at a run.** The
user: the left hand only keeps the bottle; the bat arm bent as if holding a dagger blade down and stabbing it into the
ground; down big slopes the inertia carries her - she slides on her heels with the arms spread as on ice, or rolls when
fast; running off a platform she jerked as if a few metres off for a moment, the feet snapping to a new place instead of
flying on.
- Climb (`CLIMB`): the order is the stab, the left foot, the right foot (no left hand). The stab as an ice axe's piolet
  poignard: the knob into the slope at the chest's height, the bat leaning up the slope ahead of her head (`stab.dir`
  [0.8, 1, 0.4]), the elbow low behind the fist down the slope (`stab.pole`), the forearm along the slope. The left arm
  carries the bottle (the wrist `carry` [-24, 14] cm from the shoulder, the elbow out of the slope). The trunk upright
  on the feet (`lean` 8, `roll` 0); the feet's places `foot` [-42, -38] cm (from -52: the legs out of reach at 68 deg).
- Slide (`SLIDE`, `slide`, `slideStart`; physics `slideOf`, `fallRun`, `PL.slide*` with sliders): ground falling 35 deg or
  more under and ahead of the box, walked in 2 u steps (a ledge's drop is no slope), moving down it or not pressing
  up it. Along it the speed grows by 0.3 g sin(slope) (pressing down +, up - ) to 5.6 m/s; faster comes down to it at
  20 m/s2. Coming onto it at 6.8 m/s or more: the roll first (`ROLL`, on the slope), then the slide. The pose: facing
  down the slope, the leading heel 38 cm ahead on it, the other under her, the soles 28 deg toes up against the local
  ground (the heels kept on it, the tip moved when the ankle cannot), the pelvis sitting back (lower and further back on
  steeper ground, at least 26 cm off it), the arms up and out wheeling out of step, the trunk swaying, a heel chatter.
  Into it from the last pose in 0.22 s (the trunk and the pelvis, the feet along a path kept above the slope, the arms);
  out of it into the gait or the idle as from the climb; a jump: the air with the whole body blended.
- Off a ledge (`src/playground.js`, `gait`, `air`): the gait's first 0.06 s in the air went on at the box's last place
  on the ground (the body left behind, up to 0.6 m at 9.6 m/s, then jumping to the box) - it goes on with the box now;
  approaching an edge the gait's next footprint was on the floor below and the pelvis sank ~40 cm before the drop - a
  footprint past a drop of more than the step-up (`inp.stepDown`) stays on her level; the air takes over the pelvis
  along the box too (0.12 s), and from a run the stride's legs go on (`AIR.tEnterRun` 0.22 s, the lead leg's drive, the
  trail leg behind) instead of snapping to the fall's. The jerk into the air 31-35 cm a frame (was 68-78).
- Self test 57/58 (the old gait sole at 3.5 m/s): climbs as before (the knob within 1 cm, the elbow behind the fist),
  slides at 45 and 60 deg either way (heels within 1 cm, nothing in the slope, jumps ~1 cm).
- Open: a slope steeper than 70 deg climbed slowly at 68: the feet up to 7 cm off; the roll on a slope is the flat
  roll placed on it (a heel up to ~15 cm in the hill, on the 68 deg slope's top up to ~50 cm in, measured vertically, for a moment); in the test course the climb's start still jerks
  up to ~70 cm a frame.

**2026-12-14, night (2): the climb in long steps as in crampons; the bat down the arm at a sprint; no salto cut.** The
user: the climb bowed over too much and moved in quick ant-like steps - long steps at a normal pace, the hand only
steadying her; the legs as front pointing in crampons on an icy slope; at a sprint the bat went through the legs - it
should point down along the arm; a low double jump's salto cut by the landing snapped into the stand - animations must
never cut off or jerk, always blend into the next.
- Climb (`CLIMB`): a cycle of 90 cm of slope slow, 280 fast (a step 45 cm - 1.4 m; ~1.3 - 3 steps a second); contacts
  last `stance` cm (the hand 30, a foot 38 - 28), the moves follow the climb (a minimum time only when stopped); the
  trunk 8 deg more upright than the slope, at least 24 from upright (45 deg: 37, was 53), leaning further as the hips
  rise (`hipLean`: the shoulders keep their reach); the right shoulder rolled 35 deg down to the stab facing right; the
  knob's place 40 cm up the slope from the pelvis (under the shoulder). Front pointing: the soles level (`pitch` 5 deg,
  world), a lifting foot pulled out and kicked in level (`kick`), the legs longer on steeper ground (`steep`: per deg
  over 45 the pelvis 0.52 cm further off, the feet 0.4 cm further down; 68 deg: 50 / -57 cm). A fast move eases less
  (`ease`: a long step's foot no longer passes the hip mid-way). Limbs without a last pose start where the cycle has
  them (a move under way).
- The bat at a sprint (`GAIT.batLow`, `batAim`, `batGrip`, `gripStep`): from 4.5 to 7.5 m/s it turns in the fingers
  (`regrip` 180 deg about the palm's normal - the reverse grip, still across the palm: a part turn left it lying out
  of the fist (the user) -; the knob out of the thumb's side, the barrel out of the little finger's; the bat arm swings
  0.2 of its swing, a little forward)
  and the wrist and the forearm hang it down from the fist (forward and a little out: `aim` [-1.3, 0.3]) with the elbow
  nearly straight (35 deg; the user: straighter, the bat further forward), kept off
  the legs (the thighs' and shanks' capsules), the head and the ground (in the picture: the projection draws a point
  behind lower); the solve smoothed over 0.025 s. The rig takes a per-pose grip (`pose.grip`); the grip turns in
  0.25 s across generators, back the way it came (the user: never on round a full turn) - the playground's
  `ACT.gripK`, passed to the gait and the climb, which solve with it. Elsewhere (a stop: idle) the wrist and the forearm go back from
  where the aim left them by the grip's share left, and `propFree` keeps the barrel out of the walls and the ground in
  the picture (the change let go at 450 deg/s when the gait takes the bat again).
- Salto (`air`): its progress hurries to be round 0.04 s before the predicted contact (a turn in no less than 0.22 s);
  out of the air mid-turn anyway, the rest turns on forward over 0.08-0.3 s on top of the next generator's pose.
- Climb sweeps (45 / 60 / 68 deg, either way, 0.6 / 3 / 4.5 m/s): tips within 0.9 cm, the knob 0.7, nothing over 1.3 cm
  in the slope, jumps under 8 cm a frame. Self test 57/58 (the old gait sole at 3.5 m/s).
- The bat arm at speed, then (the user: the bat lowering left for later; the arm calmer, a little lower): `batLow.aim`
  null - no regrip, no aim -, from 4.5 to 7.5 m/s the bat arm swings 0.25 of its swing (the elbow's too), the elbow
  opened to 70, the shoulder 8 deg back, 8 out; the bat stays forward-up over the fist, 20-45 deg (9.5 m/s: clear of
  the legs and the head, its tip's jerk under 2 cm a frame).
- Down a slope (the user: the inertia keeps her horizontal speed; fast enough to leave the ground, a roll and on like
  that, else on her heels): the physics keeps the horizontal speed on a slide (along it that over cos; the cap
  slideMax or the speed she came with); it leaves the ground where the ground ahead (slideMin deg or more) would need a
  downward speed that much over hers on the ground (`vyG`, smoothed 0.03 s) that the flight parts from it by `leaveH`
  (3 u, 12 cm, a slider) - at a run off the hill's top, off the climbing section's tops going down -, keeping that
  speed in the air (pressing nothing). The animation tucks into a roll at once (`ROLL` entry over 0.18 s; in the air
  the ground no lower than the box, the feet not set down; the pelvis offset carried both ways) and rolls on (a new
  roll from the last one's end) while on the slope at `slideRoll` along it; slower out of a roll on the slope: the
  slide. A walk onto it slides on her heels (no roll at the entry any more). Test runs: off the hill's top, down the
  climbing section, walking down the hill - jumps under 60 cm a frame (most under 40).
- Then (the user): the bat arm at a run swings about what was its most stretched position (back, the elbow open) -
  `batLow` armMean -17, elbow 68 - and more (swing 0.55, the elbow's 0.5: +-20 deg at 9.5 m/s). Falling (`AIR.arms.up`,
  `fallArms`): below where she left the ground (0.3 m - 1.2 m) the arms go up - the bottle arm out and up, the bat arm
  forward and out with the bat standing up in front of her (out to the side it pointed at the viewer or crossed the
  head in the picture) -, until `fallArmsLand` 0.14 s before the contact (the legs reach at 0.24); a jump on the flat
  does not raise them. The test level (`testLevel`, the "Test level" button): steps, pebbles, a gap, a ledge, a ramp to
  a 2.4 m drop, a chimney (a block hanging 2.24 m up, a 10 m tower 1.6 m beyond: four wall jumps get above it), a
  platform 6 m up (a double jump), the steep ground with a 50 deg slope down, a big hill (8 m, its middle climbed, a
  sharp top edge), stairs from a block, a pit - all run through in the test harness. The idle / gait switch takes the
  speed she covered (pressing into a wall the physics' speed went up and to 0 each step: the two took turns every
  frame); the landing's upper-body blend 0.18 s (was 0.12).
- Open: the climb's start from a run still jerks ~70 cm a frame in the test course; stopping against a wall the bottle
  (and the bat, carried forward) goes into it (idle; the gait does not know walls); the end of the "up" / "hill" test
  runs at the course's edge sometimes flickers idle / gait / idle; going down the climbing section a slide shows for a
  few frames at a top before she leaves it (the box rests on its corner); rolls in a chain pause their turn between
  them (each eases in and out).

**2026-12-14, evening (3): the slope generator finished; slow motion.** The user: finish the climb - the quality of the
motion and its fluidity are the measure; and first: why does everything work so badly at 1/4 and 1/10 speed.
- Slow motion (`src/playground.js`): the generator was picked by the physics box's speed, and slowed down most frames
  have no physics step - the box stood still, the speed read 0, and the mode flapped gait / idle (548 switches in 3 s at
  1/4). The speed is now measured from the drawn (interpolated) position, and the generators get the velocity
  interpolated between steps (`rvx`, `rvy`). The climb reads the ground averaged over 1.5 u (`surfaceSmooth`: the 2 cm
  cells made a 60 deg slope a staircase). A rate harness measures every joint's acceleration in simulated time per
  frame at 1, 1/4 and 1/10 (a one-frame jump shows 16x larger at 1/4 than at 1x).
- Gait: at a ramp's foot a landing foot jumped back 36-64 cm (the contact searched a new foothold) - footholds at the
  contact are fixed now, the pelvis pre-lowered, the foot planted where the swing predicted; the toe-off snapped the
  ankle and the toes by 11 cm (now blended from the stance's angles over `liftBlend`, the toes about their real joint);
  the swing ankle turns at most `swingRelRate`; the predicted footprint's shift and height are followed by springs.
  The pelvis lowered to reach a foot, and the height a trailing leg held it at, are let go by springs when the leg
  lifts off (`lowerOmega`; they jumped 6.5 cm at every toe-off of a walk).
- Slope (`SLOPE`, `slope`): the right hand stabs the knob on its own cycle with the opposite foot (minimum-jerk path,
  lifted off the slope, dug in at the end), the wrist and forearm solved for the stab direction; the left arm carries
  the bottle, blended from the swinging arm in place (wrist and elbow side) before its IK; the arms' weight `kArm`
  follows the slope's angle (30-45 deg) by a spring; the arms blended in joint angles (`blendJ`: rotations ~180 deg
  apart left the joint's range half way and the clamp jumped the hand 70 cm); the bat's clearance faded in and out
  (`kArm` 0.3-0.7) instead of switched. Legs: the predicted hold followed by springs (x, height, pitch); the swing
  waits where the hip cannot flex further - held in the world, let go by a spring (`holdW`) - and plants only at its
  path's end; soft reach at both ends (the leg's length, the knee's 138 deg); the knee's pole kept from the last frame
  where the leg is folded (the gait hands a running swing over at the buttocks); the swing leg's hip and knee come to
  their limits softly (`softJ`); the swing path lifted off the ground by a softplus. Out of the climb the pelvis is
  blended too (it leans 13 deg on the slope: the legs swung 12 cm in a frame).
- Measured (largest joint acceleration, m/s^2 of simulated time; 1x / 1/4): the climb in the default course 1.2 / 4.4
  thousand (was 2.8 / 44.7), the Test level's walk-climb 1.2 / 4.5 (was 6.9 / 44), run-climb 1.9 / 11 (was 5.1 / 49);
  walking 0.5 / 4.7 (was 0.6 / 9.8). At 1/10 the box's straight-line interpolation between physics steps multiplies
  every kink of its path five-fold.
- Self test 57/58 (the old gait sole at 3.5 m/s). The old climb (`climb`, `climbStart`, `CLIMB`) was removed later the same day: `slope` replaces it.
- Open: one jerk at the top of the Test level's 60 deg slope (a swing sliding up the face, 1/4: 11 thousand); running
  into a slope the physics cuts the speed in one step (240 -> 116 u/s) and the gait's setup with it (1/4: ~11
  thousand); the stop into the idle and landings at 1/10; the climb's exit blends the legs for 0.2 s, the planted foot
  sliding with the body meanwhile.

**2026-12-15: the climb's limbs drive her.** The user: the limbs are dragged too much in the climb; they should move so
that the motion seems to come from them.
- Measured first: the planted shoe tips slid 50-67 cm along the default course's slopes (on long slopes up to 35 cm):
  low on the slope the hips left a leg ~4 cm of room for a 56 cm stance, and the leg dragged the foot. Raising the hips
  put the bat's knob out of reach: the shoulder 67-84 cm off a 45-60 deg slope, the arm 69 cm - the knob slid 9-18 cm
  through the air each plant.
- Legs (`SLOPE.hip`, `stanceUp`, `topGap`, the lift-off): she stands higher, the hips about over the feet; a foot lands
  in the middle of the leg's room; a planted foot out of the leg's reach leaves at once. The pelvis turns 4 deg (was
  10: with the camera's cheat the left hip reached its abduction limit and the foot was held 16 cm off its hold), the
  chest 8 against it.
- Steps (`ClimbRhythm.cycle(u, V, room)`, the playground's `p.croom`): the cycle shortens to the leg's room, the
  cadence kept - slower on the steepest (68 deg: cycle 67 cm, not 100).
- The stab (`stabOn` [56, 59], `body.stab` 14, `handReach` 0.9): only where the knob reaches the slope (from ~59 deg),
  on or off with a hysteresis and followed in time (blended part way, the knob was off its hold); the spine leans into
  the slope with it; the hold pulled back within reach, the touchdown only within reach and with the stab fully in,
  the knob off the slope at 0.96 of the arm's length or as the stab ends. The bottle's carry stays from 30-45 deg
  (`kArm`); the stab has its own weight (`kStab`).
- Over a slope's top, holding a direction leads into the gait (the rhythm's trough there was under 0.6 m/s: a frame of
  the idle).
- Measured: planted tips <= 1.7 cm on long 45-68 deg slopes (the first step from a run settles 5-6 cm into its hold,
  the swing taken over from the gait landing short); the knob <= 0.6 cm. Self test 52/53 (the old gait sole at 3.5
  m/s, failing before too).
- Open: the first step onto a slope from a run settles 5-6 cm into its hold; over a slope's top the climb goes on
  ~1.1-1.5 s on the level ground before the gait (as before).

**2026-12-15: the climbing speed edited again.** The user: the climbing speed cannot be edited. The cycle shortened to
the leg's room at the same cadence, so on steep ground the speed was the room's, not the one set (2 or 3 m/s set: barely
faster than 1).
- `ClimbRhythm.cycle(u, V, room)` -> `{ Lc, f }`: the steps shorten to the room and come quicker, f = u / Lc; the
  playground's speed is the base x the rhythm again (no `k`). Measured on long slopes, the speed along them as set at 0.5,
  1, 2, 3 m/s (45-68 deg, within 4%); steps/s at 1 m/s 2.1 (45-55 deg), 2.5 (60), 3.0 (68); at 3 m/s 5.4-7.9.
- Faster, the swings ended where the leg could not get the foot - at a slope's top or a ledge the foot landed 13-15 cm
  short and slid onto its hold in 3-4 frames. The cause: the hip's swing ellipse (flexion 117 + abduction 34 deg, the
  knee out to the side - the last frame's knee kept in the pole -: 1.33 of it), which the fk scales back and the slope's
  IK did not know (softJ clamps each axis). Now `legTo` turns the knee toward the leg's plane until the hip allows it,
  reports the foot as the fk draws it, and a swing lands once the foot is there (`landWait` 0.15 s at most).
  Tried and dropped: holding a planted foot down while the other waits to land - at speed the held foot was dragged
  1.7-2.9 cm; a moment with both feet up at a ledge is the better answer.
- Measured: planted tips <= 1.3 cm on long 45-68 deg slopes at 0.5-3 m/s, the default course 0.8 / 1.5 / 2.9 cm (45 /
  60 / 68 deg); the knob <= 0.9 cm. Self test 52/53 (the old gait sole at 3.5 m/s).
- Open: at a ledge too high for one step she takes it with both feet up for ~0.1 s.
