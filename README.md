# Player animation

Procedural animation of the player of a 2D action platformer: a 175 cm athletic woman with a baseball bat in the right
hand and a Molotov cocktail in the left, as a full 3D skeleton (spine, clavicles, limbs) projected into the 2D world.
Anatomy and motion numbers come from scientific papers (`docs/animation/SOURCES.md` lists the ones the code uses).

Split out of the rock-terrain demo (terrainGen, branch `proceduralAnimation`) on 2026-12-14.

## Run

No build step: open the pages in a browser (Chrome / Edge, also from `file://`).

- `index.html` - **test course**. Run and jump over obstacles; draw new ones with the mouse.
  - ← → / A D run, hold Shift to walk, ↑ / W / Z / Space jump (hold for higher; again in the air: a double jump with a
    salto), R back to the start. A big drop landed while running (a double jump, by default) ends in a roll over the
    shoulder.
  - Tools (1-5): Rectangle (drag), Polygon (click the corners; click the first, double-click or Enter to close),
    Freehand (draw an outline), Erase (click an obstacle), Place player (click).
  - Undo (Ctrl+Z), the default course, a flat floor, export / import JSON. The course is kept in the browser.
  - Right or middle drag pans, the wheel zooms; style level, slow motion (¼×, 1/10×), pause.
  - Physics: every movement parameter as a slider (speeds, accelerations, gravity, jump, release cut, double jump, fall
    speed, step-up, coyote time, jump buffer, the drop a roll starts from) with the resulting jump heights and landing
    drops; kept in the browser.
- `tools/rig.html` - **rig tool**: poses, idle, walk / run at any speed, accelerate / brake, turns, the style level,
  joint editor, self tests.

## Layout

- `src/actor/` - pure modules, no DOM (to port to the C++ editor): `math` (vectors, quaternions), `rig` (skeleton,
  measured body, joint limits, forward kinematics), `ik` (two-bone IK), `motion` (idle, gait, terrain feet), `style`
  (follow-through, exaggeration), `project` (3D -> 2D parts and depth order), `quality` (smoothness metrics, ramp and
  terrain scenarios).
- `src/render/actor.js` - Canvas2D drawing of the projected parts.
- `src/playground.js` - the test course: platformer physics, obstacles, mouse editing, the animated player.
- `docs/animation/` - plan and hand-over (`PLAN.md`), sources (`SOURCES.md`), research report and notes.
- `ARCHITECTURE.md` - how the skeleton and its motion work.

## Next

Phase 3 (jumps) is in; open items and phase 4 (acrobatics: wall slide, wall jump) in `docs/animation/PLAN.md`.
