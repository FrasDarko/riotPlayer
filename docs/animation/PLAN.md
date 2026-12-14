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
