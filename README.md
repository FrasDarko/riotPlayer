# Player animation

Procedural animation of the player of a 2D action platformer: a 175 cm athletic woman with a baseball bat in the right
hand and a Molotov cocktail in the left, as a full 3D skeleton (spine, clavicles, limbs) projected into the 2D world.
Anatomy and motion numbers come from scientific papers (`docs/animation/SOURCES.md` lists the ones the code uses).

Split out of the rock-terrain demo (terrainGen, branch `proceduralAnimation`) on 2026-12-14.

## Run

No build step: open the pages in a browser (Chrome / Edge, also from `file://`).

- `index.html` - **test course**. Run and jump over obstacles; draw new ones with the mouse.
  - ← → / A D run, hold Shift to walk, ↑ / W / Z / Space jump (hold for higher; again in the air: a double jump with a
    salto), C a front aerial (for testing: a walkover in the air without the hands, the legs straight and split, the
    arms bent in; she lands on the leg that kicked and runs on), R back to the start. A big drop landed while running (a double jump, by default) ends in a roll over the
    shoulder. Falling beside a wall while pressing toward it is a wall slide (the feet and a forearm on the wall); jump
    from it to push off away from it in an aerial backward with a half twist at its top, so that she faces the way she
    flies - another wall to catch (to a wall across too near for it, a chimney: the plain jump, turning to face it). Ground of 40-70 degrees is
    climbed up (not down): from the step onto the slope she leans into it and walks up it in long steps as in crampons
    on ice (front pointing: the soles level, the shoe tips kicked into the slope, the legs long), on the steepest
    (about 60 degrees and more, where her arm reaches the slope) the bat's knob stabbed into it as a dagger held blade
    down only to steady her (the bat held by the handle, as a batter holds it), and her empty left hand put flat on the
    slope with the other foot - the hands taking turns as in a crawl; once her hands reach the top she goes on over it on
    her feet. A jump leaves it. Going down
    ground of 35 degrees or more the inertia carries her and keeps her horizontal speed: fast enough over its top that
    the ground falls away under her (her flight would part from it by 12 cm or more), she leaves it and tucks into a
    roll at once, rolling on down while she is still fast along it (6.8 m/s, a slider); slower she slides on her heels
    with the arms out for balance. Running off a ledge the stride goes on into the air. At a sprint the bat arm swings
    about a lower, more stretched middle. Falling below where she left the ground she holds the arms up to steady
    herself (the bat standing up in front of her), until just before the landing. A salto that would not be round
    before a contact hurries; one cut by the ground anyway turns on round into the next pose. The default course has a
    climbing section after the stairs (45, 60 and 68 degree slopes with ledges, a drop on the far side) and a round
    hill. The test level has every feature in a row: steps, pebbly ground, a gap, a ledge, a ramp to a 2.4 m drop, a
    wall-jump chimney (a hanging block and a 10 m tower: wall jumps between them up, a 10 m drop off the far side), a
    platform reached with a double jump, the steep ground with a 50 degree slope down its far side, a big hill (8 m)
    with a sharp top edge, stairs down from a block and a pit. The obstacle level is longer and denser: small and
    middle stairs, a low and a high chimney, pitches of 30 to 70 degrees with ledges, a high hill, a pit with floating
    platforms. The Crawler level has walls, chimneys and rooms for the Crawler, and her obstacles on the same ground: a
    house with a trapdoor up to an attic, a well, a wall-jump chimney, a hall of shafts, steep ground, an overhang, a
    cave with a chimney up out of it, a platform, stairs and a pit.
  - J / X swings the bat, standing, walking, running or in the air: hold it to wind up (longer is stronger; from about
    half a charge the left hand joins the right on the handle, a strong swing two-handed), release it to strike (or, in
    the Bat swing card's "Like the jump" mode, it strikes by itself at full charge). The arrows held with it aim: none
    forward (a batter's swing about her vertical axis), ↑ up and ↓ down (an overhead swing, as a serve or a chop), with
    ← or → the diagonals (↑ does not jump then). The card has the charge time and the strike's tempo; the strike's
    trail and the contact (the bat's speed there, the charge, one or two hands) are drawn.
  - B: the Crawler pitches a seed pod in front of her (its flight drawn dashed); she watches it (her head on it). In
    reach the swing goes to it by itself - aimed where it will be - and released early the strike waits at its load
    for it; the arrows aim with no pod near. Off the bat it goes up or down by when you release, at the charge's
    speed: the releases that reach the pod, the earliest meets it first on its way past her and sends it highest, the
    latest lowest (a falling pod: met above the ideal place up, below it down). Continuous aiming (the default): the
    way turns evenly with the release's time, over 60° (±30° about the ideal shot; 90° in a slow lob, up to two steps
    above) - a clear yellow arrow from where the bat will meet the pod shows the way a release you start now would send
    it (winding up a release's, with the bat not wound up a tap's), drawn your lead (the reaction time and the
    system's delay, 250 ms by default) ahead, so reacting to it lands the hit it shows. Discrete aiming (a box on the
    Hit timing card; the way before): one of three or four ways, 30° apart, the releases split into as many parts;
    the way drawn in yellow with its bounces and the speed, about 10 m of it, the other ways as short faint arrows
    (about 2 m), and under it a bar: the ways left to right as the releases come, the one drawn lit; a way lights so
    that reacting to it with your lead lands in the middle of its releases. The Seed pod card sets the
    distance it pitches from at most, the flight time, the point it pitches to (ahead of her, how high), the pod's
    size, gravity, bounciness, the bat's efficiency, the lift off the bat, the shots' angle step, the hit's reach and
    how long the paths are drawn; it also pitches, clears the pods and hides the paths.
  - The Hit timing card - how long each way shows, and what to expect of it (docs/animation/SOURCES.md, "The
    timing"): three presets (Lenient, Standard, Demanding); the reaction time and the system's delay (their sum the
    lead); the ways - auto: four if each lasts the shortest way's time (120 ms by default, about the time to correct a
    movement under way), else three, the wait at the load stretched for them up to a limit - or 1-4 with the wait as
    set (with continuous aiming they set the range of the way and the wait); discrete aiming, and for it whether a
    reaction lands in a way's middle, every way at once with the bar, a click as the way changes.
    "Measure my reaction": 12 flashes - J, X or Space on yellow, nothing on blue - set the reaction time from your
    median. Under them the card says what the settings give: the window and its ways' times (the last pod's), the
    chance of the way you want (continuous aiming: how many degrees 10 ms of the release turn it, and the spread
    that timing gives), what the lead covers, how long the strike may wait, slowed down how long in your time.
  - Her left hand is empty (it used to hold a bottle): it swings freely, holds out for balance on steep ground, lies
    flat on the steepest slopes and on the wall in a wall slide, its fingers resting half curled. Holding an item is
    kept for any item (`rig.ITEMS`, `rig.hold`).
  - Tab drives the other player, the Crawler (a 195 kg quadruped robot on four spider legs): ← → ↑ ↓ / A D W S point
    the way it goes (held along a surface it keeps on round its corners; toward a wall it climbs it; up under a chimney
    it braces in it and climbs), Shift slow, Space lets go of a wall or a ceiling. Its legs carry it on floors, slopes,
    walls and ceilings, from surface to surface where they reach; sliders for its size, legs and speed.
  - Tools (1-5): Rectangle (drag), Polygon (click the corners; click the first, double-click or Enter to close),
    Freehand (draw an outline), Erase (click an obstacle), Place player (click).
  - Undo (Ctrl+Z), the default course, the test level, the obstacle level, the Crawler level, a flat floor, export / import JSON. The course is kept in the browser.
  - Right or middle drag pans, the wheel zooms; style level, slow motion (¼×, 1/10×), pause.
  - Speed curve: the ground speed over time for run and walk - speed-up `v = V·A(t/Ta)`, cruise `V`, stop
    `v = v₀·D(t/Td)`, A and D cubic Béziers (default: the run's speed-up slow, fast, slow over 0.24 s; the walk's the sprint
    start's exponential). Drag the square points for Ta,
    Td and the speed, the round ones for the shape; presets Linear / Exp 2-8 / S; the red dot is the player live
    (`src/speedCurve.js`).
  - Jump curve: the height over time for the jump and the double jump - rise `h = H·U(t/Tu)`, fall `h = H'·F(t/Tf')`
    back to the take-off's height, then gravity (default: the Snappy rise and the Hang fall). Let go early: the rest
    of the rise shrinks (time × "Release keeps", height × its square) - the dashed curve is the tap jump. Presets
    Parabola / Hang / Snappy / Linear (`src/jumpCurve.js`; the shared editor and Béziers: `src/curve.js`).
  - Climb rhythm: the limbs' clock runs in time (a cycle of two steps in Tc) and the body's speed follows it - a push
    per step `v = V̄·(m + (1−m)·b(τ)/b̄)`, b a von Mises pulse, mean exactly V̄. Drag the average (V̄), the cycle's end
    (Tc), the peak (when in the step, how sharp), the trough (the speed between pushes) and the swing's start in the
    lanes (the stance share); the lanes show when the feet and the bat swing. Presets Relaxed (the default; the speed's
    default 2 m/s) / Bound / Smooth / Rest step / Even (`src/climbRhythm.js`). The whole body climbs with it:
    the trunk pumps with each push, shifts over the standing foot and turns with the legs and the reaching hands; the
    left arm hangs with the forearm forward and swings and reaches out for balance, on the steepest its palm steps on
    the slope (`SLOPE.body`, `SLOPE.free`, `SLOPE.palm`; with an item in it `SLOPE.carry`).
    The limbs move her, they are not pulled along: the hips stand high enough that a planted foot has room for its
    stance; the steps shorten where the leg's room is smaller (steep ground) and come quicker, so she climbs at the
    speed set (the slider or the average's handle, 0.5-9 m/s); a planted foot or knob leaves its hold before the body
    would drag it out of reach, and a swing lands only once the leg has got the foot there.
  - Physics: every movement parameter as a slider (speeds, accelerations, gravity for falls, release cut, fall
    speed, step-up, coyote time, jump buffer, the drop a roll starts from, wall slide speed, wall jump out / up, the
    input lock after a wall jump, climbing speed, the climbable angles, the aerial's height and least speed) with the resulting jump heights and landing
    drops; kept in the browser.
- `tools/rig.html` - **rig tool**: poses, idle, walk / run at any speed, accelerate / brake, turns, the style level,
  joint editor, self tests.

## Layout

- `src/actor/` - pure modules, no DOM (to port to the C++ editor): `math` (vectors, quaternions, easing, springs, the
  2D rigid fit), `rig` (skeleton, measured body, joint limits, forward kinematics), `ik` (two-bone IK), `motion` (idle,
  gait, terrain feet), `style` (follow-through, exaggeration), `swing` (the bat swing, the head's look), `project` (3D -> 2D parts and depth order), `quality`
  (smoothness metrics, ramp and terrain scenarios), `surface` (the level's questions, shared by both characters).
- `src/ball.js` - the ball: its flight, bounces and rolling against the level, its path ahead, the pitch, its speed
  off the bat (pure, no DOM).
- `src/crawler/crawler.js` - the second player, the Crawler: a quadruped robot carried by its legs on floors, slopes,
  walls and ceilings (pure, no DOM).
- `src/render/actor.js` - Canvas2D drawing of the projected parts (both characters; the Crawler's glowing core and its
  gears are its `orb` and `shape` parts).
- `src/playground.js` - the test course: platformer physics, obstacles, mouse editing, the animated player.
- `docs/animation/` - plan and hand-over (`PLAN.md`), sources (`SOURCES.md`), research report and notes.
- `ARCHITECTURE.md` - how the skeleton and its motion work.

## Next

Phase 4 has the wall slide, the wall jump and climbing steep ground; open items and the front aerial in
`docs/animation/PLAN.md`.
