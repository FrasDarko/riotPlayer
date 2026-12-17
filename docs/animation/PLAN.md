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
   - **The bat swing** (the user, 2026-12-16) - in development: `src/actor/swing.js`, see the status of 2026-12-16,
     the bat swing, and the ball (the Crawler pitches, she hits it, the path a release now would send it on drawn).
     Next: other things it hits (objects, projectiles) and the automatic aim.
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

## To do (the user's notes, not worked on yet)

- 2026-12-15: she got stuck and does not climb on - a flat-topped hill (the far side steep), standing on its far top
  edge in the climb at 0.0 m/s (the user's screenshot, 1/10x; the speed curve V 9.6, 30 obstacles).
- 2026-12-15: the climb with the bat's pull (the knob stabbed into a steep slope, `stabOn`) is much worse than it was.
  (Seen in the run into a slope, `up`, 1/4: at 60 deg the left hand jumps 12 cm in a frame, 8-11 000 m/s^2; compare
  with e61865a.)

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

**2026-12-15: the climbing speed 2 m/s by default.** The user: the climb is good; the average climbing speed 2 m/s by
default (`PL.climb` 50; the saved settings v4 - older ones kept but the climb's).
- At 2 m/s a climb left the slope at a ledge's start and reached the next pitch 0.25 s later: the gait ran up to the
  run speed (9 m/s) in that metre, the next slope cut it at once, and the gait's landing foot, out of reach, was pushed
  back 85 cm and the pelvis dropped 1.4 m over 4 frames (1/4 rate: 55 000 m/s^2). Now the physics' climb goes on
  over a ledge when a climbable pitch starts within `BRIDGE` (60 u, 2.4 m) ahead, pressing on (`climbOf`): the ledge
  is crossed at the climbing speed, the climb's feet alone (its `top`), the hands back at the next pitch.
- Measured (largest joint acceleration, m/s^2, 1x / 1/4): the Test level run into the climb 1 560 / 4 900 (was 1 960 /
  55 800), one climb from 0.6 to 7.1 s; the default course 1 590 / 3 850 (was 2 640 / 8 350, the gait between the
  pitches); the walk into it 1/4 7 450 (its entry). The 1/4 maximum is now the run-in gait just before the
  slope's foot (9-14 000 at 0.57 s, the same at 1 m/s) - open.

**2026-12-15, later: walk <-> climb, the run into a slope; the movement defaults.** The user: the speed and jump curves
as set in the browser are the defaults (the run's speed-up over 0.24 s, slow - fast - slow, its stop eased in; the jumps'
Snappy rise and Hang fall); the cartwheel without the hands first (the bat's support later, for slow movement); the
climb from a run gets a new animation next, so only the transitions between walking and climbing now.
- The run into a slope: the physics cut the speed across from 9.6 to 4.4 m/s in one step (the slope's cosine and the
  rhythm's share at once) - now both come in smoothly (`CLIMB_IN`, `p.ccs`). 1/4: the run-in gait 9-14 000 -> 3 400 m/s^2.
- The gait's push-off: a foot left behind past half its stance (walking on over a slope's top) turned up 16 -> 37 deg in
  one frame - now brought in over the tenth before. The walking climb through the top, 1/4: 7 500 -> 3 300.
- Every start from standing: the foot behind lifted off from the gait's own toe-off pose, 19-24 cm from where it
  stood - now from its drawn angles (`gaitStart` `stand`). The ankle moves 1 cm in the first frame; the knee still 7 cm
  (the swing lifts the foot at once) - open. (The harness skipped the first 0.5 s, so this was never measured.)
- On a ledge between pitches, letting go: climb -> gait -> idle in 0.06 s, the foot jumped 26 cm (the gait's legs still
  blended from the climb's when the idle took its feet) - now the idle takes the drawn ankles; the restart's foot 24 cm
  (`gaitStart` `stand`). 1/4: 17 700 -> 5 100 m/s^2.
- Open: off a slope's top, the slide, the roll and the air at 1/4
  (17-20 000: their starts do not blend from the last pose - the slide's knee, the roll's trunk); at 1/10 every gait
  step shows ~10 000 (the frame rate's own: a kink shows 2.5x larger than at 1/4).
- The ledge bridge (`BRIDGE`) is a special case: it avoids the gait on a short ledge rather than fixing it.

**2026-12-15, later still: the front aerial (key C).** The user: a cartwheel without the hands first (the bat's support
later, for slow movement); then, seeing it: not that - the arms bent in, no quarter turn of the body, a walkover with
the legs straight and no hands ("premet"); C stays the trigger for testing, the wall jump will use it.
- `CART`, `cartStart`, `cartwheel` (the first try's names): a ballistic hop (`cartH` 1.8 m, at least `cartV` 3 m/s); in
  the profile the body turns forward once (pose.spin), planned on the predicted landing to be round at it; the foot
  ahead pushes off, the one behind kicks up, the legs split ~120 deg (PRA12: 145 / 116), the back arched, the arms in.
  It ends at the kick foot's landing, upright, the kick leg under her, the other at a running knee drive; the gait
  starts as from a jump - the kick foot half way through its stance, the other leg's swing going on from its knee
  drive (`gaitStart` `foot`, `swingU`; `gait` `f.u0`). From standing (`cartV`) the same, then the idle.
- The way there (each measured at 1/4 and 1/10): the first try (a cartwheel, a quarter turn toward the viewer and back)
  snapped at its start - the pelvis, the hands not blended: 20 000 -> 4 100 m/s^2. The walkout through to the lead foot
  (the kick foot pinned, the body down onto the lead foot) could not hand over: the gait put the lead foot elsewhere (it
  slid 30 cm, or the legs jumped 37 cm unblended). Landing at 340 deg, the rest of the turn on top of the gait, turned
  the body about the pelvis: the planted foot moved 45 cm. The pelvis blended into the gait carried the legs (34 cm);
  the take-off's pelvis lean at the landing turned the legs back (the kick foot 47 cm behind the hips) - the hips now
  flex by as much. The drawn box is a physics step behind: the landing waits for it.
- Measured (largest joint acceleration, m/s^2): from a run 1x 1 190 (inside the aerial; none at the landing), 1/4 4 100
  at the take-off and 8 950 at the landing (the bat hand), 1/10 ~11 500 at the take-off and 24-32 000 at the landing
  (the run's own start from standing: 31 000); from standing 1/4 3 900 at the take-off, 7 900 at the landing (the head:
  the gait at 3 m/s leans, the standing take-off did not). Self test 52/53 (the old gait sole at 3.5 m/s).
- Open: the landing at 1/10 and the bat hand at 1/4; the head landing from standing; the bat's fist support for slow
  movement (the user: later); the wall jump into it (done: below).

**2026-12-15, the wall jump's aerial.** The user: after the aerial she often skated on instead of running or walking;
the aerial on the wall jump; the wall jump to push her off far enough not to reach the same wall in that flight (no
climbing a wall by jumping on it again and again).
- The skating: the aerial waited for the ground under the box's middle - on rough ground not where she stands - up to
  0.15 s on the ground. It ends now when the drawn box is down too, or 12 ms on the ground (1 frame at 1x, 3 at 1/4 on
  the test level; the run, the walk, a release in the air all hand over).
- The wall jump: the physics sets `p.cartNew` (away from the wall), the aerial instead of the air's take-off. It ends
  in the air by `tMax` (0.6 s) into the fall, or on the kick foot. (A ban on the same wall in that flight - the press
  toward it ignored - was removed the same day: the user, the mechanics will handle it; below.)
- Landing in place off it (no speed): the knee-drive leg was set on the ground at once (22 000 m/s^2 at 1/4) - it steps
  down now; the pelvis from the aerial's height dropped 10 cm in a frame - carried, and the kick foot lands flat (it
  landed on its toes, the idle stood it flat); pressing on at once, the gait started in the middle of the turn (yaw
  -90) and the swing foot jumped 37 cm - the gait takes the feet as drawn and the swing starts where the foot is
  (`f.loW`); the hand-over blend into the idle goes on into the gait (dropped, the arms jumped: 34 000).
- Measured (m/s^2): the wall jump at 1/4 - landing and letting go 22 400 -> 7 000, landing and running back 34 000 ->
  11 500 (the gait's first step, as any start from standing: 12-17 000); at 1/10 letting go 43 000 -> 23 500. 1x all
  under 1 300 (the wall jump's air take-off 3 800). Self test 52/53 (the old gait sole at 3.5 m/s).
- Open: every landing stops the fall in a frame - the game's gravity is 9x the real one, the drawn fall at the contact
  ~10 m/s, the absorption made for the equivalent real drop (a few cm): the aerial's landing into the run at 1/10
  32 000 -> 59 000 with the flat foot (it fell to the contact instead of stopping on its toes 2 frames before), a plain
  running jump's landing 258 000. Running into a wall on the ground stops her in a frame (17 000 at 1/4) and, pressing
  on, flaps between the idle and the gait. The gait's first contact after a start from standing lands 8-16 cm from
  where the swing brought the foot.

**2026-12-15, the back aerial off the wall.** The user: the push off the wall to make an aerial backward, turning the
other way to maybe catch the other wall; no explicit ban on the same wall - the mechanics will handle it.
- The ban (`p.wjBan`) removed. The wall jump: `p.cartNew` `back` - from the wall she faces, the turn backward, a half
  twist at its top (30-70 % of the turn, upside down) to face the way she flies. The turn in the picture's plane: a
  new pose field, `pose.wspin` (rig.js: before the yaw, so the yaw twists her about her long axis); the yaw is the
  aerial's own, `ACT.yaw` follows it. With the twist at the top the legs come round as the front aerial's (the leg
  behind lands first), so the same legs and the same landing.
- A wall across: when the box would reach it (`wallAhead`, ballistic) the turn is done by then; sooner than `tFlip`
  (0.4 s - a chimney, 0.2 s) the plain wall jump: mid-turn, head first, she reached the wall and the turn unwound.
- Found on the way: over a chimney's tops the predicted landing jumped 0.25 <-> 0.65 s frame to frame (168 000 m/s^2
  at 1/4) - filtered; the turn done just before a landing handed over to the air 0.04 s before it (83 000) - the air
  only with the landing 0.24 s away; the landing legs gated on the turn's plan came in at once (65 000) - ungated.
- Measured (m/s^2): off the tower at 1/4 6 300 (letting go), at 1/10 30 700 / 33 500 (the landing, as the others); the
  chimney at 1/4 18 000 (the landing off the top), the wall catches 10 000; the run's aerial 1/4 5 200 (was 10 300),
  1/10 29 000 (was 59 000); 1x all under 1 700. Self test 52/53 (the old gait sole at 3.5 m/s).
- Open: a double jump during the aerial (the box's speed turns over at once, the aerial goes on: 49 000 at 1/4); a
  wall caught mid-turn when the box was slowed in the air (the prediction is ballistic) unwinds the turn.

**2026-12-15, the aerial into the wall slide.** The user: jumping in a chimney, landing out of the aerial into the wall
slide a leg goes through the wall - the animation must adapt to the wall procedurally.
- The wall slide's own entry (`WALL.enter` 0.15 s): the shoe tips from where the last pose had them to their places on
  the wall, on its open side all the way; pitch, toes and the knee's plane blended in; the pelvis's angles and the
  root's place relative to the box too; a turn left over goes on to upright inside the slide.
- The aerial sees the wall ahead (`inp.wall`): as it nears (0.16 s) the feet go to their wall-slide places, by the same
  IK, the foot turned toward the slide's pitch in the picture's plane; and a tip past any wall - the one she leaves
  too - is held on it. All of it eases out (a wall's top passed: the weight fell 0.13 -> 0 in a frame).
- Found on the way: the knee's direction for the IK's pole turned at random for a straight leg (now the thigh's own bend
  side); the foot's pitch searched by 2 deg (now 0.1); the pitch seen from the side is no measure for a foot pointing
  at the viewer (mid-twist: the knee 12 cm in a frame); the landing foot's flattening pointed the foot down a
  platform's edge and its secant stepped 110 deg past the ankle's range; the gait took the run's pelvis at once
  (19 deg - the head 30 cm in a frame; now 0.2 s from the drawn pose's); the air took the pelvis at once off a wall
  (6 deg); a hand-over blend added the turn's lead twice in its first frame.
- Measured (m/s^2): no leg in a wall any more (only hands: the planted hand and the free one beside a wall). The aerial
  across into the slide (two walls 130 u apart): 1/4 7 400 (was 63 800), 1/10 24 800 (the landing to the idle), the
  slide's entry 1/10 11 600 (was 53 000). The chimney: 1/4 13 600 (the first jump's take-off from standing), the
  catches 2 300 (were 10 800); 1/10 51 000 (the landing off the top into the run, was 112 000), the catches 14 000
  (were 66 000), the aerial 43 000 (was 83 000). Self test 52/53 (the old gait sole at 3.5 m/s).
- Open: the hands in the walls (the planted hand, the free one in the air beside a wall); the running jump's landing on
  flat ground - the gait takes over a frame before the box is down and its planted foot slides up to 75 cm in 0.02 s
  (1/4 28 000, 1/10 224 000 m/s^2; old, not from this change); the take-off from standing (1/4 13 000-20 000).

**2026-12-15, walk <-> climb without the special cases.** The user: only climbing from walking and walking from
climbing; every special slow-down near slopes out, only the hand-over between the two smooth; going into the half
squat on a slope the legs go on until they are in it and the trunk waits - not the trunk lowered toward the folding
legs.
- Out: `climbDecel`, `CLIMB_IN` / `p.ccs`, the ledge bridge `BRIDGE`; the climb no longer waits for the slope at the
  feet (`climbAtFeet`, unused now): it starts the frame the physics climbs (the physics climbed first, slower, and the
  gait's foot before a 68 deg slope was pulled back 24 cm). The speed across: the rhythm's times the slope's cosine, its
  mean eased to the set one at the ground's acceleration both ways.
- The entry (`slope`): the pelvis waits (`waitT`, `waitK`) where it was ahead or higher than the slope's own place,
  lowered only while a swing near its end cannot reach its hold (`waitDrop`); the soft maximum's own excess at the
  entry carried away; the feet's toes, the drawn ankle's offset, the soft reach and the swing leg's soft joint limits
  all over the entry (kE); the swing's ground lift plain at its start.
- The exit (`animate`, `gaitStart` `planted`): the gait from the climb's own feet - the standing one (or one done with
  its swing) stands on, at the point of its stance its place under the hip gives; the other swings on.
- The gait's swing floor (both found on the ledge between two pitches): `envelopeAt` continuous at its window's ends;
  `clearSwing` looks for the best toes-up angle instead of the limit (the floor over the angle is one hump).
- Measured (the Test level's climbing section walked, `px` 1470, 10 s: 3 entries, 3 exits; largest joint acceleration,
  m/s^2): the last commit 1/10 83 000; now 1/10 12 200 (the bat's stab mid-climb), every entry and exit under the flat
  walk's own step (11 800); 1/4 3 100 (5 300 before the last four fixes, 4 300 with the bridge). The run into a
  slope (`up`) 1/4 7 800 (was 4 900 with the slow-downs, 12 600 without them before these fixes). Regressions at 1/4:
  run 7 400, walk 2 300, cartwheel 4 800, the gap 7 400, the chimney 16-17 000 (its last stop, gait / idle flapping -
  11-16 000 on the old code too). Self test 52/53 (the old gait sole at 3.5 m/s).
- Open: turning back down a slope while climbing (the slide's start: 1/4 60 000, 1/10 306 000 - on the last commit
  78 000, climb -> gait -> idle flapping); off a slope's top with both feet in mid-swing the gait still starts from
  the standing feet (the front ankle back 29 cm over 0.1 s, low acceleration); while the pelvis waits the head drops
  ~8 cm with the trunk's lean (it comes in over the entry); the run into a slope - its own animation next.

**2026-12-15, walk <-> climb as one rhythm.** The user: into the climb and out of it the animation did several
meaningless frames; it should go smoothly from the walk into the climb and back, not as if fighting for balance.
- By the slope's angle under the body (kA, 8-30 deg) the climb is the walk's or its own: the cycle (the gait's own,
  `gaitCycle`, at the speed along the path, blended with the climb rhythm's), the push, the bob, the swing's lift, the
  soft reach, the touchdown and the arms (SOURCES, "The walk and the climb as one rhythm"). Out: the entry's special
  touchdown. The pelvis's wait is a polynomial soft maximum 20 / 40 cm wide (`waitT` 0.3); the pelvis no higher
  than the planted legs reach near the walk; a planted foot near the walk does not lift while the other is up; a
  released foot is drawn as the swing the same frame. Off the climb near the walk the gait goes on at its phase.
- Found on the way: the physics' climb clock stood still for a step at the entry (5 frames at 1/10, then the feet
  started with a jerk); after the climb's top the gait's swing ankle jumped 8 cm in a frame at 1/10 (its raise over
  the floor fed back through the shank's turn - now the foot keeps its pitch while raised).
- Measured (the Test level's climbing section walked, 3 entries and 3 exits, largest joint acceleration, m/s^2):
  1/10 15-17 600 at two entries (the gait's foot behind, let go in the entry's first frame: its knee 4 cm), the rest
  of the section and the exits under the walk's own step (11 900); the last commit 83 000. 1/4 3 900-4 300. Seen in
  filmstrips: a steady walk into shorter steps up the slope, the bat low and then up; out of it the bat down, the
  gait going on. Regressions at 1/4 as before: run 7 000, walk 2 400, cartwheel 4 500-9 700 (two equal runs differ),
  the gap 7 300, the chimney 17 300 (its stop), the slide back 60 000, the stop 7 100. The run into a slope (`up`):
  climb 8-11 000 at 60 deg (the bat's pull, to do above); its entry from 9.4 m/s is the run -> climb's, next. Self
  test 52/53 (the old gait sole at 3.5 m/s).
- Open: the gait's foot behind let go in the entry's first frame turns about its tip (the ankle 1.5 cm, the knee 4 cm;
  starting its swing from the drawn pitch instead moved it 4 cm the other way and let a planted foot go mid-climb -
  dropped); the run -> climb animation (the user: next).

**2026-12-15, the Crawler.** The user: a second player, a quadruped robot on 4 spider legs (half her height, three
times her width and mass; Tab switches the keys; sliders for its size and limbs), in the RIOT ROOTS look (a clockwork
case of patinated bronze, steel and brass, gears and a blue core, a cradle for her on top, robust clawed legs, simple
shapes); it walks slopes, walls and ceilings and moves onto a wall or a ceiling where its legs find support; "not a
collision box crawling with its legs placed by IK": steerable, from surface to surface where its legs reach, through a
chimney; shared code wherever possible.
- `src/crawler/crawler.js` (pure): the legs carry the body - footholds by the procedural spiders' casts on any surface
  in reach, the body the rigid fit of the stance onto the feet (Kabsch) turned toward the contact normals, the drive
  clipped to two legs' reach (Bretl), the lateral-sequence crawl -> trot (Hildebrand, McGhee & Frank, Griffin,
  Alexander, Raibert), minimum-jerk swings. A first version with a guide along the surface (`guide.js`) was dropped.
- Shared: `src/actor/surface.js` (both characters' level questions; the playground's `surfaceAt` is its `line`),
  `Rock.actor.ik.reach` (behind her `twoBone`), `Rock.actor.math` (`ease`, `spring`, `fit2`),
  `Rock.actor.project.projector`. Her animation unchanged to the bit (deterministic runs: run, walk, jump, up, hill,
  cart, the Test level, run at 1/4).
- The legs' fold: footholds, lifts and swings kept out of the folded leg's reach, a swinging foot moved out in depth;
  re-aims with hysteresis through two filters (SOURCES, "The Crawler", with the measurements: the Test level 1x 297
  m/s^2 and no IK miss, 1/10x 573; the room's loop 1 059 and 5.8 cm).
- Open: the knee at a floor -> wall corner with the leg near folded (1/4x 1 761 m/s^2, the knee turning over the body
  as the foot passes above the hip); round a slab's end it is slow (~10 s); no jump, no collision with her.

**2026-12-16, the Crawler level.** The user: a level with walls, chimneys and rooms to try the Crawler, with elements to
test her too. `crawlerLevel` (the "Crawler level" button): a house with a trapdoor up to an attic, a 2.56 m well, a
wall-jump chimney, a hall of shafts, steep ground, an overhang, a cave with a chimney up out of it, a platform, stairs, a
pit; the level helpers (`rect`, `stairs`, `stairsDown`, `overhang`) shared by the levels. Both pass it (runs per element;
SOURCES, "Game integration").
- Open (the Crawler): a swing foot passes through a thin plate (the trapdoor's edge, the eave) - its lift direction is
  degenerate where the surfaces left and reached face opposite ways; slow at a convex corner (the steep ground's 60 deg
  top, ~10 s); stuck at a 1.2 m step wall (the stairs-down block's left side).

**2026-12-16, the empty left hand.** The user: no more bottle in her left hand, the hand empty; every calculation and
adjustment needed; the carrying code kept for generic items.
- Rig: `ITEMS` / `hold` / `held` (the bottle one of the items), the fingers (`DEFAULT.fingers`, ANSUR II, de Leva; the
  resting curl after Lee & Jung 2014), `pose.curl`, the fingertip point; the standing wrist extended 16 deg. project.js
  draws an empty hand open (palm, knuckles, fingers bent by the curl) and any item generically.
- Motion: the arm's swing share and the thorax yaw from the hands' loads (`GAIT.load`: an empty arm swings freely); the
  free arm's take-off swing in the air 105 deg; the climb's left arm `SLOPE.carry` (an item) / `SLOPE.free` (empty: off
  the slope 4 cm, 2.9 Hz) and on the steepest the palm stepping on the slope with the right foot (`SLOPE.palm`, the
  knob's stepper shared: `handSteps`; `layPalm`; the trunk and clavicle with its reach); the wall slide's planted empty
  hand flat on the wall (`WALL.palm`); the fingertip in `bodySpheres`; the playground follows the curl over 0.08 s.
- Slowed down, measured and fixed on the way (SOURCES, "Slope"): soft reach limits (`withinReach`, the knob's too), the
  palm's arm by `armToWrist`, the climb's surface interpolated between its samples. Her regression set unchanged (run,
  walk, jump, up, hill, cart, the Test level, run at 1/4); self tests 52 / 53 (the open one as before: the running sole
  0.32 cm).
- Open: climbing to the right the far (left) arm 1500-2000 m/s^2 at 1/4 x, 5500 at 1/10 x (the bottle hand had 9600 /
  60 000; the knob's own 4800-7700 / 15 000-60 000, as before); the entry into the climb from the flat at the foot of a
  65 deg slope jerks the whole body at 1/4 and 1/10 x (as before).

**2026-12-16, walking to a slope's top.** The user: walking up to the top of a slope she stops and will not walk on. The
climb's speed she came with (`p.cin`) was the speed she had at the climb's start - 0 from a stand at a slope's foot or
over its top - and where the ground under her is level the climb's target is that speed: she stood in the climb pressing
the keys (reproduced: from a stand at the Test level's 45 deg foot she never moved). Now it is the speed the keys ask
for (the walk's, or above the climb's the climb's). The to-do note of 2026-12-15 (stuck on a hill's far top edge in the
climb at 0.0 m/s, running) may be the same - not reproduced.

**2026-12-16, the bat swing.** The user: a big part of the gameplay - objects and projectiles will be hit with it; fluid,
fast and good to look at; its strength dosed by how long the key is held; in almost every direction; from a stand, a
walk, a run and a jump. Asked: aimed for now as is easiest to control (an automatic aim later), a strong swing
two-handed, both charge modes to choose from (held and released / strikes by itself at full charge, like the jump), for
now the swing and the hit only. `src/actor/swing.js` (SOURCES.md, "The bat swing"): J / X, the arrows aim (none forward,
up, down, the diagonals; ↑ does not jump then), an overlay after the style layer on idle, gait and air. Six key families
by aim fitted in simulation (the fitter in the session's scratchpad: the joints' ranges, the bat clear of the body, the
speed at contact, the arms' error at contact). The arms' solve: least squares of the joints' excess, at most 3600 deg/s,
Newton-polished, a long frame through the targets on the way (at 60 Hz the search crossed to another answer: the roll
64 deg in a frame); in the air on the turned body throughout (dropped at the way out: 23 600 m/s^2 at 1/10 x).
Measured (the self test, 13 checks): a full charge forward 17.9 m/s at the centre of percussion (M&N 19.7), a tap 9.9
one-handed, the hands 7.8 m/s; at 60 / 120 / 600 frames a second the bat within 0.4 / 0.6 / 0.8 deg of its plan, its
largest acceleration 427 / 481 / 832 m/s^2; the bat 37 cm clear of the head; every aim on its plan at contact (< 1 deg),
16.8-22.0 m/s, within 5.6 deg of it all through (the air chop's was 24.6). In the game the centre of percussion's peak
448 m/s^2 at 1 x.
- Open: the air chop (↓ in the air) near contact an arm 7.5 deg past its range - 3786 m/s^2 at 1/10 x against 1283 at
  1 x; straight up, the wind-up's start 2x as sharp at 1/10 x (the arm's roll steps where the solve has slack); at
  60 Hz straight up the left arm 4.5 deg past its range for a frame at the strike's start (1.4 at 120 Hz).

**2026-12-16, the ball.** The user: at a key the Crawler throws a ball in front of her, with settings (the largest
distance and so on); its flight drawn; she can hit it when it is near; the strike does not aim - she watches it in the
air and sends it the way she looks; when it comes where she can hit it, the path with every bounce a release now would
give is drawn. `src/ball.js` and THE BALL in `src/playground.js` (SOURCES.md, "The ball"): B pitches from the Crawler's
top to a point ahead of her where she will be (by default where the bat meets it forward, 0.65 m ahead and 0.95 m up -
higher, a pitch from behind went past above the bat), refused past the largest distance; the Ball card. The hit: the
barrel swept frame to frame against the ball, once a strike, off along the swing's aim lifted near forward, at
(1 + q) x the bat's speed + q x the ball's (Nathan 2003). The prediction - in yellow, only while winding up and only when
a release now would hit - does what the game will do: the next frame's wind-up step and the strike planned from there,
the ball and she stepped ahead as the game steps them (her physics on a copy of her) and interpolated as drawn.
Measured, predicted against hit: standing, from ahead 22.2 / 22.2 m/s at (409, 539) / (409, 539), from behind 21.3 /
21.3 at (413, 535); running 27.9 / 27.9 at (510, 538); in a jump 20.6 / 20.5 at (417, 485). Her head follows the
nearest ball in the air (`swing.look`): from behind, turned toward the viewer, its height followed; the head's peak
acceleration with a ball as without one at 1/10 x (428 / 431 m/s^2).
- Open: the prediction takes the keys as they are - a jump key let go later makes a lower jump than it foresaw (it is
  redrawn every frame); the ball does not hit the Crawler or her.

**2026-12-16, the seed pod and the meet.** The user: the ball a little bigger - a seed pod; much easier to hit; hittable
as soon as it is in reach, not only in the ideal place; above it the hit goes up, below it down, continuously; with the
bat not wound up and the pod near, the path a short press now would give drawn; the paths about ten metres. The pod
(12 cm, a husk that tumbles); the meet (SOURCES.md, "The meet"): in reach the swing's aim goes to where the pod will be
met and a strike released early waits at its load for it (up to 0.3 s); the hit against the bat as drawn; the
prediction for a release or, not wound up, a tap. Release windows (a 16 m pitch at 15 m/s): from ahead 0.80-1.14 s
(was 1.06-1.14), from behind 0.80-1.10 (was 1.06-1.14); every predicted hit as hit. swing selfTest 13/13.
- Open: a tap during a swing's fade-out strikes at the old swing's aim (not steered); the prediction of a tap takes the
  body's frame of this frame for the next one's.

**2026-12-17, four shots.** The user: aiming, the path is not to change continuously every frame - four discrete steps,
many places of the pod giving the same path off the bat. The way off the bat snapped to one of four (`shotStep` 30 deg
apart: the ideal shot, one below, two above), its speed the charge's (SOURCES.md, "The meet"). Pitched at 0.6 / 0.95 /
1.4 m: the predicted level -1 / 0 / 2 kept frame to frame, each as hit (22.3 / 24.7 / 24.7 m/s at the predicted point).
- Open: the speed still grows with the charge while winding up (the strength dosed by the hold).

**2026-12-17, the Crawler: quicker legs, the way ahead.** The user: its movement snappier, more precise, the legs
quicker; where a foot goes put better ahead the way it moves - its case ran into the level. Measured first (HEAD at 1
m/s: at a wall's foot the front feet 13 and 32 cm up the wall while the body was rolled 3-10 deg, its case into the wall
at 0.85 m/s; up a 1.2 m step stuck; a 0.23 s swing; at 2 m/s it held 1.24 m/s), then in three phases, each shown:
- The swing: a fixed time, 0.15 s at size 1 (Halbertsma 1983; the Leg swing and Step length sliders), lifted off its
  surface, carried on a minimum-jerk path, put down along its normal (`ease.carry`, `ease.hump`, shared). 2 m/s held.
- The way ahead (Kalakrishnan et al. 2011, Jenelten et al. 2020, as a method): a ghost of the body walked ahead over the
  level by its own rules (`fitPose` shared by both); the feet aim at its stance where the body will be, at the speed it
  will have (`travel`, `halfStance`); the "Crawler's way" checkbox draws it. The body raised over an edge (`clearUp`).
- The drive along it where it rises off the body's surface, braking twice as hard as it speeds up to a stop at its end
  (at 0.3 of the speed at least); the rise over an edge apart from the fit's spring and within the legs' reach; the
  lift-offs in the order of the legs' kinematic margin, a leg lifted out of its turn only far behind its place (McGhee &
  Iswandhi 1979's free gait, [W]). Tried and dropped (measured): the speed capped by the way's turn (slower round a
  corner, longer in contact: the Crawler level 0.22 -> 0.85 s), the roll's spring 9 -> 13 rad/s (the obstacle level
  0.07 -> 0.52 s), the drive's rise above the body capped (the step stuck again), the way ended at a jump of the ghost
  (out through a slab: the body stopped halfway, 0.46 m/s).
- Measured, HEAD -> now (SOURCES.md, "The Crawler"): case contact gone on flat, wall, step, the Test and obstacle levels
  and the Crawler level at 1 m/s (1.24 s -> 0, 0.84 -> 1.05 m/s); the step from 8 starts all over; at 1/10x up a wall
  the largest acceleration 2 522 -> 2 269 m/s^2, p99 everywhere 3-4x HEAD's by the quicker swing.
- Open: at the top of a thin slab's end face the ghost finds no footing over it - the body creeps on and drops ~1 m
  onto the top (the room, 0.6 s in the air; HEAD stopped there for 10 s); the pillar under the Crawler level's slab:
  0.16-0.34 s of case contact at 0.95 m/s or a 0.16 s swing; hanging by two feet over the ceiling's gap it can fall
  (seen once at 0.95 m/s, by the phase of its steps); held on after a fall, the speed kept along the body's mid-air roll
  (378 u/s once: swings of 0.03 s, a foot at 7 193 m/s^2); a hind knee at 1/4x on the Test level's pit, 3 569 m/s^2 in
  one frame where its swing turns.

**2026-12-17, the reaction time and three shots or more.** The user: the hit to take the player's reaction time to what
is drawn into account - settable, 200 ms by default: the aim and the path off the bat drawn 200 ms before they happen;
and through the pod's whole fall mostly one path was seen - at least three wanted. Measured first: winding up as a pod
came, the predicted level stayed one for 0.3-0.4 s of the releases that hit and the others showed for 1-3 frames (3, 6,
12, 20 m ahead, 6 m behind) - every early release waited at its load until the pod was where the centre of percussion
would be, so all met it at one place. Now (SOURCES.md, "The meet", Woods et al. 2015):
- The reaction (`BLS.react`, the Seed pod card's Reaction time): the yellow path is what a release - or a tap - the
  player starts now gives when it lands that much of the player's time later (x the playback rate: at 1/4 x 50 ms of
  the game's); the prediction winds up on for those frames with the meet the game will ask for in each.
- The window: the pod's way through her reach (the envelope of 7 aims' contact; ended at a bounce) is met over the whole
  window of releases that reach it - the wait shrinking from 0.3 s to none as the meeting slides along the way -, and
  the release's place in that window sets the level, a quarter each: the earliest 2, then 1, 0, the latest -1. The
  level is the meet's at the release, carried to the hit (the hit as predicted, not a rounding of the hit's own way).
- Measured (a release scan every 16 ms against the prediction 200 ms before): every pitch all four levels, 80-192 ms of
  releases each; 156 of 159 as predicted (the 3 a frame from an edge); running 32 / 32; 1/4 x 32 / 32; 1/10 x 4 / 4;
  mode 'jump' (the strike by itself at a full charge) as predicted. Tried and dropped: the reach from the aim being
  tried (it moved 21-31 u with it: the pod's way jumped between frames, the 3 m lob's levels out of order and gaps).
- Open: the speed still grows with the charge while winding up; at the window's end the meet's aim target steps 20-40
  deg in a frame as it lets go (as before; the aim's spring carries it); the window's first frame twice predicted a hit
  that missed; the lead counts this frame's length for every frame to come; winding up near a pod the prediction now
  runs 13 meets a frame (headless, 0.2-1.5 ms a frame more on average).

**2026-12-17, how long a path must show (the analysis, before the work).** The user: how long each path has to be on
the screen to make sense for play. The releases that give one level lasted 80-192 ms at 1 x (the straight shot, 0, the
shortest: 80-112), the whole window of four 0.38-0.53 s (the pod's way through her reach + `SWING.wait`, 0.3 s); at
1/4 x four times, at 1/10 x ten times as long in the player's time - slowed down it is easy, so play is judged at 1 x.
Two ways to use the path (SOURCES.md, "The hit's timing"):
- Reacting to it (see the wanted path, let go): it works if the whole loop - the reaction (simple 213-231 ms, Woods
  2015; choosing whether this is the one is a go/no-go, slower: ~280-400 ms) + the system's delay (a frame's wait in
  the browser up to 16.7 ms, a keyboard 23-38 ms, the display: ~40-80 ms in all, an estimate) - falls in [lead, lead +
  band]. With a lead of 200 ms the player is 120-280 ms late: one or two levels lower than the one reacted to.
- Timing it ahead (the levels come in a fixed order, 2 -> 1 -> 0 -> -1: a rhythm task): the delays are compensated and
  a constant lead is learned; what counts is the band against the timing's spread sigma. Best in a lab ~6 ms (a real
  ball), 10-12 ms tapping a screen (Brenner & Smeets 2015); osu!mania's GREAT +-34..64 ms; fighting games: one frame
  (16.7 ms) very hard. Assumed (not measured): sigma 20-30 ms practised, 40-60 casual. Aimed at the middle, the chance
  of the level wanted is erf(band / (2 sqrt2 sigma)): 80 ms -> 75 % (sigma 35) / 58 % (50); 112 -> 89 / 74; 144 -> 96 /
  85; 192 -> 99 / 95. 90 % needs a band of ~3.3 sigma: 115-165 ms.
- A floor from motor control: ~110-120 ms from a change on the screen to a correction of a movement under way, ~170 ms
  with the meeting point fixed (Brenner & Smeets 2015) - a shorter band can only be hit by rhythm, not by seeing it. The
  same study: the last ~116 ms of a target's acceleration are ignored - a falling pod is met late, toward -1.
- Recommended: the narrowest band >= 120 ms (150 ms aimed for); for four levels a window of >= ~600 ms, in today's
  ~400-500 ms three of ~150; the lead the human part plus the system's (a slider apart, or a test that measures both);
  a constant lead matters more than an exact one (+-50 ms jitter: no measurable effect, Schmid & Halbhuber 2023).
  Levers: a longer wait, bands by time, three levels when the window is short, a tolerance at a band's edge, every
  path at once with the current one bright, a click at a level's change (tapping to tones is steadier than to flashes;
  a moving target nearly as good, Hove et al. 2012).

**2026-12-17, the hit's timing (the work).** The user: record it all, work by the recommendations, add a UI to set it
with what to expect of each combination. Now (SOURCES.md, "The hit's timing"; THE TIMING, the Hit timing card):
- The lead = the reaction (`TIM.react`, 200 ms, moved here from the Seed pod card - a stored one carried over) + the
  system's delay (`TIM.lag`, 50 ms, an estimate): a way is drawn that long of the player's time before a release
  started on seeing it lands.
- Lit at the middle (`TIM.mid`): the way drawn is the one at uS = u - 1/2n, so a reaction of exactly the lead lands in
  the middle of its releases (lit at their first, the reactions quicker than the lead - half - landed a way early).
  Before the first way's middle the prediction is dim: every way faint, none bright, no label. Within a window the lit
  way never steps back (a release's u jitters ~0.01 between frames: at 1/10 x a way was lit twice at an edge).
- How many ways, and the wait: on the pod's first whole way through her reach the meet holds the wind-up on and samples
  the window every 3 frames up to 1 s (`winProfile`: the time, Tc - Ta, Tc - Tb) - it does not pass evenly (the
  charge lengthens Tc and moves the reach: 0.81-1.19 x the pod's pass + the wait). Its edges for a wait W and n ways
  are where (Tc - Ta + W) / (Tb - Ta + W) crosses i / n (`edgesOf`); auto (`TIM.levels` 0) takes four if each is
  `TIM.band` (120 ms) or more, else three, the wait stretched for three up to `TIM.waitMax` (0.45 s; bisected) - three
  at least, the user's; 1-4 fixed keep the wait as set. Kept for the pod until it is hit (`swing.update` takes the
  wait from the caller, `inp.wait` its most).
- Ghosts (`TIM.ghosts`, on): the other ways faint and dashed, every way while dim; under the label a bar of the window,
  a segment a way, the lit one bright, a cursor where a release now would land. Click (`TIM.click`, off): a tick as the
  lit way changes, higher for the higher way (tapping to tones is steadier than to flashes, Hove et al. 2012).
- Measure my reaction: 8 yellow and 4 blue in a random order, J / X / Space at yellow, nothing at blue (a go/no-go -
  choosing whether this is the way); the median - lag sets the reaction, the spread goes to the card. Headless, answers
  of 300 +- 40 ms and one press at blue: measured 310 ms, +-19, the reaction set to 260.
- The card: presets Lenient (bands 170 ms, wait 0.4-0.6 s, ghosts, click), Standard (the defaults), Demanding (four
  ways, no ghosts); the sliders; and what to expect from the last pod's window: its length and its ways in ms (and a
  stretched wait), a verdict at 110 / 150 / 200 ms of the narrowest, the chance of the way wanted at sigma 25 and 50 ms
  (and at the test's spread), what the lead means under 250 / 250-330 / over, the middle, the wait, ghosts and click,
  the playback rate.
- Measured (Standard, 1 x, a release at each lit way's onset + the lead): 16 / 16 as drawn; 475 (a 3 m lob) 4 ways of
  160 / 144 / 112 / 192 ms; 550 3 of 176 / 144 / 208; 700 (12 m) 3 of 144 / 128 / 176, the wait 0.313 s; 900 3 of
  144 / 112 / 176, 0.342 s; 250 (from behind) 3 of 176 / 128 / 160, 0.304 s; 48-144 ms to the nearer edge. 1/4 x 9 / 9
  and 1/10 x 9 / 9 (+-40 ms of the game's around onset + lead); running 9 / 9; mode 'jump' as predicted. Lenient at
  12 m: 3 ways of 176 / 176 / 224 ms, the wait 0.472 s; Demanding: 4 of 96 / 96 / 80 / 144, 32-48 ms to an edge.
- Tried and dropped: the ways from the window's length at the latch (win / (1 + sT): sT 0 or 0.09 - four short ways at
  550, two at 700 and 900) and from two points of its pace (1 or 0.81: it is not even) - the profile instead. A
  tolerance at a way's edge: a symmetric one cannot know which way was meant, a one-sided one is a longer lead. Ways
  by time: u is already even in time at a constant charge; the unevenness is the charge's, which the profile takes in.
- Open: the lead's simulation, ~2.4 ms a frame winding up near a pod (headless; ghosts within the noise); a wind-up
  started inside the window lights its first way late (Lenient, 12 m: 16 ms to the edge); the narrowest way can come
  out a frame under `band` (16 ms steps); the plan for a pod assumes the wind-up held (a tap's window is another); the
  lag is an estimate - the test measures the sum.

**2026-12-17, the other ways as arrows.** The user: much shorter sketches of the ways, so that it shows which way each
goes. The window's other ways (`TIM.ghosts`) are now their first `GHOST.len` 2 m only - on screen 40 px at least, as
long as the lit way at most - with an arrowhead, solid and faint; simulated 0.6 s, to their first bounce (was 3 s, three
bounces, drawn to `BLS.pathLen`). The lit way is drawn whole as before. Seen headless at the default zoom and at 4 x:
dim, three arrows from the meeting point; lit, the way and two arrows.

**2026-12-17, the Crawler: the body's dynamics.** The user: faster and livelier, not jerky or too fast; this is phase 3
of the three proposed (1 safety at speed, 2 speed, 3 the body's dynamics), done first. Measured first: the body glided
as on a rail, 6 m/s^2 at the 99th percentile at every speed. Now (SOURCES.md, "The Crawler", Blickhan 1989 and
Lasseter 1987 rows):
- A dip at each touchdown over half the stance, deeper the faster it came down (1.2 cm per m/s, tanh-saturated at 2.5
  m/s), its end's roll rocking (1.2 deg per m/s); as drawn, weighted by the weight on the legs (a ceiling: none).
- Lower (4 cm) and leaning in (3 deg) from 1 to 2.5 m/s where the way goes on straight; held back starting and carried
  on stopping by the keys' acceleration (up to 5 cm), the nod 1.5 deg per m/s^2 (was 0.7, by the measured
  acceleration); crouched 4 cm before the way rises, let go as it rises.
- The legs' soft reach in the shared two-bone solver (`ik.reach` `opt.soft`, her legs' band, 6 cm): the knee no longer
  snaps straight at the leg's length (a swing off a ceiling: 3 569 m/s^2 at 1/4x in a frame).
- Tried and dropped (measured): the dip through the body's springs (15 % of it came through); a hard cut at the
  most (a kink: 289 m/s^2 at 1/10x); the shift and the nod by the measured or the drive's acceleration (the reach's clip
  and the way's end shook it: ix to 10 cm, falls on the Crawler level; at a face's top it held the case against it 0.8
  s); the crouch held on the way up a wall (knees 1.5x); the dip's time by the stance now (a step at a stop, 3x p99 at
  1/10x); the lean over edges (its nose on a wall's top at 2 m/s).
- Measured: the body's p99 on flat 6 -> 11 (1 m/s), 26 (2 m/s), smooth at 1/10x (largest under 1.5x its p99); the
  knees' and feet's p99 the same or lower on every level (six starts each); falls on the Crawler level 2.2 s -> 0.03, in
  the room 2.8 -> 0; case contact on the Crawler level 1.9 -> 1.1 s, the room 0.72 -> 0.05 s.
- Open: the single frames over 2x the p99 are the swings' own and were there before - a long re-aimed swing passing
  its hip, the leg folded to its limit (the Test level's slope at 1/4x, 5 000-14 000 m/s^2 in one frame; a ceiling's
  corner on the Crawler level, 3 400-4 200): the swing to go round the hip's fold zone, or to be split. Going down a
  face into an inside corner on the Test level the fit pulls the case into it (0.27 s, one start of six). Phases 1 and 2
  (safety at speed, the speed) still to do.

**2026-12-17, the Crawler: safety at speed, its speed 3 m/s; her jumps by her height.** The user: "do what is
needed" (the open points of the body's dynamics, then phases 1 and 2), and: the Crawler's speed 3 m/s by default, her
jump 3.5 m and the double jump 1.7 m, as factors of her height (1.75 m). Now (SOURCES.md, "The Crawler": the
foothold casts, the fold, McGhee & Frank / Bretl, "Safety at speed"; "Jumps": the heights):
- A swing's time by how fast it turns round its hip (up to 3x): the knees' largest at 1/4x on the Test level 13 812
  -> 4 354 at 1 m/s.
- Stuck (pushed, not going on for 0.2 s): its feet aimed straight on where the way ends with the ghost wedged.
- Held on again at 1 m/s along the surface at most; its way along the body kept where the keys point across it.
- A foot let go at its leg's limit eased onto the circle it is dragged on, free once its leg is folded back (a foot
  dragged off a wall stood under the hip for good: a let-go loop along a floor, 4 s in the air at 3 m/s).
- The arc for a foothold also at the leg's reach (over a thin plate's top); an edge's end face allowed behind the
  hip (round under the eaves at 1-3 m/s, 3 of 6 fell); the ghost's correction no more than its step (a zigzag
  way at a trapdoor's edge).
- Hanging (a ceiling, an overhang past 45 deg): no faster than 1.2 m/s, one foot up at a time.
- The defaults: the Crawler 3 m/s (saved settings from before kept but for the speed; the slider to 4 m/s), her
  jumps k 2 and 0.97 of 1.75 m, their times kept (lower, not quicker); the 6 m platforms are out of reach now.
- Measured (six starts each, SOURCES.md): at 3 m/s no falls on any level (HEAD: 1.1, 3.5, 1.4 s); the knees' and
  feet's p99 at or under HEAD's but on the obstacle level (860 -> 866); their largest lower everywhere, at 1/10x
  31 000-70 000 -> 6 000-12 000. At 1 m/s no falls, the knees' p99 lower on every level.
- Tried and dropped: an acceleration of 4.5 m/s^2 (little faster, the knees harder, more case contact); slowing
  before the legs' reach stops the body (smoother, but 7-12 % slower and falls again).
- Open: the drive's clip by the legs' reach stops the body dead in a frame now and then (720 m/s^2 at 1/4x, as at
  HEAD) - the body's p99 at 3 m/s 52-103 m/s^2, over the 30-60 aimed for; over the room's slab end onto its top the
  case's corner scrapes the edge (2 s in one start of six at 1 m/s); the platforms 6 m up for her (to lower them, or
  a higher double jump) - the user's call.

**2026-12-17, the Crawler's new body.** The user: a round, glowing blue energy core must rule its body; several big
gears turning; the body not symmetric. Now (`LOOK` in `src/crawler/crawler.js`, the drawing only):
- The core: a 30 cm sphere in a dark socket between a heavy bronze block (the +x end: the big eye, her cradle on top)
  and a smaller steel one (a small lamp, an exhaust out of its end). Its glow is added round it and, softly, over what
  is in front of it; two energy rings turn inside it (faster with the gait's clock); it pulses slowly at rest and runs
  up to 30 % brighter as it goes.
- Five gears on the gait's clock: a big spoked one on the near side of each block, a pinion meshing with the rear one, a
  crown pair meshing behind the core and rising over it (seen between the legs).
- Shared: the renderer's `orb` and `shape` part types, `Rock.actor.project`'s `sphere` (a sphere's outline in the oblique
  projection). Her drawing is unchanged.
- Within the outline the old case was drawn with: the collision outline and the motion are unchanged (`step` reads none
  of it; the pose carries `t` and `gearW` for the drawing). Checked in pictures: standing, walking, on a wall, on a
  ceiling, in the cave's chimney.
- Open: the near legs' hips and femurs cover much of the near gears; a bigger body would need the case's collision
  outline (and with it the motion) to grow too - the user's call.

**2026-12-17, crouching.** The user: she can crouch and walk crouched. Now (`CROUCH` in `src/actor/motion.js`, the box
and the hand-overs in `src/playground.js`; sources: SOURCES.md, "Crouching"):
- Down (S, arrow down) held on the ground crouches her; the box 33 u high, 1.1 m/s at most; let go, she stands where
  the standing box has room. Under a low ceiling she stays down, walks out and stands; a jump from a crouch stands first,
  none where she cannot stand.
- Standing crouched: drawn top 134 cm (180 upright); knees 100 deg, hips 80; the heels up past 26 deg of
  dorsiflexion (the soles had gone 3 cm into the ground at the ankle's limit). Walking crouched: top 130-136 cm, the
  pelvis bob ~4 cm; knees to 100 in stance and 123 in the swing.
- Measured (the app, frame by frame; the largest acceleration of the head, pelvis, hands, knees, ankles, toes, cm per
  frame^2, and the soles against the ground): crouching and standing up 3.1 at 1x (2.2 the floor of the measure) and
  none above the floor at 1/10x; crouched idle -> walk 18 -> 4.2 at 1x, the walk -> crouched stop 20 -> 2.5; at 1/4x
  nothing above the floor at the switches; the soles 0.4 cm in crouched (as upright), at most 2-2.4 cm in for a few
  frames when stopping and crouching, or crouching and starting, at the same moment.
- Fixed on the way: per-key angle offsets for the walk made the pelvis rise 24 cm through a stance and fall back at
  the contact (now the feet's places, the two links); the drop in step with k bent the near-straight knee at once (now
  smooth(k)); the crouched idle's pelvis 17 cm back jumped at the switch to the walk (now the live cross-fade).
- Seen while measuring, not from the crouch (open): the walk's swing foot loses its toe-out and twist in a frame at
  toe-off (the knee ~5 cm sideways, 7.9 cm/frame^2 at 1/4x, upright too); the upright walk's start from standing jolts
  the head and hands (8.9 at 1/4x); the idle's feet point with the body's turn to the viewer (10 deg), the walk's not,
  so a planted foot turns 4 deg in a frame at every stop.

**2026-12-17: into the crouch from a run.** The user: from a run the crouch must not come at once; slowing down so she
goes into the walk and then the crouch may be enough. Before: down held, the speed went from the run's 9.6 to the
crouch's 1.1 m/s in 0.1 s (the run's stop curve) and the box was down at once.
- Now (`src/playground.js`: `p.duck`, `PL.crouchDecel`, the "Crouch slow-down" slider): down held, she slows at 24
  m/s^2 (the user: much faster than the first 8) and stays standing, her box too, until she is down to the walk
  (`GAIT.switchDown`, 1.9 m/s); then the crouch, its box, and the gait's switch to the walk bending into it. Let go on
  the way, she runs on. From a stand or a walk the crouch comes at once, as before. From 9.6 m/s: the crouch from 0.32
  s, the crouched walk at 1.1 m/s by ~0.9 s.
- The crouch's height (the "Crouch height" slider, `PL.crouchH`, 1.22-1.65 m): the box, and the pose's depth with it -
  `CROUCH.depth` scales the lean, the drop, the foot ahead, the elbows and the ankle (`crouchShape`), set from the box
  by a measured table (`crouchDepth`: her head's top 1 cm under the box's, as upright and in the default). Measured,
  box -> head top standing / walking: 122 -> 120.3 / 120.9 cm, 132 -> 130.9 / 131.0, 145 -> 144.3 / 144.1, 155 ->
  154.4 / 154.1, 165 -> 164.8 / 164.2; the soles at most 0.8 cm in. Deeper than 1.22 m is not offered: at depth 1.4
  the swing's knee went past its limit and the soles 12 cm into the ground.
- A run into a low gap: she meets it standing until she has slowed (as a wall) - press down ~2 m before it at full
  speed.

**2026-12-18: continuous aiming.** The user: show no possible paths of the pod, only a clear arrow the way it will go
off the bat; make it continuous; call the way so far discrete aiming in the comments.
- Continuous aiming (the default; `src/playground.js`: `levelAt`, `shot`, `ballsPredict`, `shotArrow`): the shot's
  level goes evenly from the window's highest at its earliest release to its lowest at the latest (LEVELS[n]: ±30 deg
  about the ideal shot with three, +60 / -30 with four), a pod the meet did not aim at its own way unrounded. A release
  now's way - the lead ahead, as before - is drawn as one yellow arrow on a dark edge from where the bat will meet
  the pod, 72 px at any zoom; no path (its 8 s path is no longer stepped every frame), no sketches of the other ways,
  no bar, no click.
- Discrete aiming (the way before, kept: the Hit timing card's "discrete aiming" box, `TIM.discrete`; its mid, ghosts
  and click greyed out without it): one of up to four ways, the path drawn with its bounces, the others' sketches and
  the window's bar. The comments name both.
- Measured (a pitch to her, 12 m, wound up, released every 3 frames across the window): continuous 34.3, 25.2, 16.9,
  8.9, 0.8, -7.3, -15.5, -23.7 deg (2.7 deg a frame at 60 Hz); discrete 34.3 / 4.3 / -25.7. The arrow drawn 15 frames
  (the 250 ms lead) before a release within 0.3 deg of the hit it gave. Self test 65/66 (the old gait sole at 3.5 m/s).

