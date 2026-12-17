/*
 * playground.js - a small test course for the player animation: platformer physics (the same controller as the
 * rock-terrain demo), obstacles as polygons drawn with the mouse, the animated player (Rock.actor.*) on top.
 *
 * World: game units, 1 u = 4 cm, y down. Obstacles: closed polygons [[x, y], ...]; they are rasterised into an
 * occupancy bitmap (RES cells per unit) that answers the physics (solidAt) and the feet's ground query (groundAt).
 * The course is kept in localStorage; export / import as JSON.
 */
(function playground() {
  'use strict';
  const $ = s => document.querySelector(s), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ------------------------------------------------------------ world and the default course
  const W = 3200, H = 700, FLOOR = 560, RES = 2, STORE = 'playerAnim.course.v2';   // (v2: the climbing section)
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  // the levels' shared pieces: stairs as a pyramid on the floor (n steps of rise x tread up from x0, a top, the same
  // down); stairs down from a block (its top n x rise up at x0, n steps down to x1); an overhang (a rock rising at a deg
  // from x0 to a top 2r + t up, its far end at x1 a lip t thick over a hollow round in a half circle of radius r down to
  // the floor: a ceiling turning into a wall and into the floor)
  const stairs = (P, x0, n, rise, tread, top) => { for (let i = 0; i < n; i++) P.push(rect(x0 + i * tread, FLOOR - (i + 1) * rise, x0 + 2 * n * tread + top - i * tread, FLOOR - i * rise)); };
  const stairsDown = (P, x0, n, rise, tread, x1) => { for (let i = 0; i < n; i++) P.push(rect(x0 + i * tread, FLOOR - (n - i) * rise, x1, FLOOR - (n - i - 1) * rise)); P.push(rect(x0, FLOOR - n * rise, x0 + 10, FLOOR)); };
  const overhang = (x0, a, x1, r, t) => { const h = 2 * r + t, p = [[x0, FLOOR], [x0 + h / Math.tan(a * Math.PI / 180), FLOOR - h], [x1, FLOOR - h], [x1, FLOOR - 2 * r]];
    for (let k = 1; k <= 32; k++) { const b = Math.PI * k / 32; p.push([x1 - r * Math.sin(b), FLOOR - r - r * Math.cos(b)]); } return p; };
  function defaultCourse() {
    const P = [];
    P.push([[0, FLOOR], [1150, FLOOR], [1150, H], [0, H]]);                     // floor up to the gap
    P.push([[1185, FLOOR], [W, FLOOR], [W, H], [1185, H]]);                     // floor after the gap
    // steps up and down: 6 / 12 / 18 units (24 / 48 / 72 cm... the physics climbs 14 u = 56 cm by itself)
    P.push(rect(260, FLOOR - 4, 420, FLOOR));                                    // 16 cm
    P.push(rect(300, FLOOR - 8, 380, FLOOR - 4));                                // 32 cm
    P.push(rect(330, FLOOR - 12, 350, FLOOR - 8));                               // 48 cm
    // slopes: 10 deg up, a plateau, 25 deg down
    const s10 = Math.tan(10 * Math.PI / 180), s25 = Math.tan(25 * Math.PI / 180);
    P.push([[520, FLOOR], [640, FLOOR - 120 * s10], [700, FLOOR - 120 * s10], [700 + 120 * s10 / s25, FLOOR]]);
    // bumps (pebbly ground): a wavy strip
    const bump = []; for (let x = 800; x <= 1000; x += 4) bump.push([x, FLOOR - 1.5 - 1.2 * Math.sin(x / 6) - 0.8 * Math.sin(x / 2.3 + 1)]);
    P.push(bump.concat([[1000, FLOOR], [800, FLOOR]]));
    // a ledge to jump on and a drop
    P.push(rect(1260, FLOOR - 22, 1380, FLOOR));
    // a 20 deg ramp up to a high ledge, then a sheer drop
    const s20 = Math.tan(20 * Math.PI / 180);
    P.push([[1500, FLOOR], [1500 + 40 / s20, FLOOR - 40], [1780, FLOOR - 40], [1780, FLOOR]]);
    // stairs down from nothing: a staircase of 8 steps, 5 u high, 14 u deep
    stairsDown(P, 1900, 6, 5, 14, 2010);
    // STEEP GROUND, climbed on all fours (PL.climbMin..climbMax): 45 deg up 40 u (1.6 m), a ledge, 60 deg up 60 u, a
    // ledge, 68 deg up 40 u to a top and a sheer drop of 140 u (5.6 m: a roll); then a round hill, 56 deg at its steepest
    const t45 = Math.tan(45 * Math.PI / 180), t60 = Math.tan(60 * Math.PI / 180), t68 = Math.tan(68 * Math.PI / 180);
    let cx = 2120, cy = FLOOR;
    const cl = [[cx, cy]];
    cx += 40 / t45; cy -= 40; cl.push([cx, cy]); cx += 60; cl.push([cx, cy]);
    cx += 60 / t60; cy -= 60; cl.push([cx, cy]); cx += 50; cl.push([cx, cy]);
    cx += 40 / t68; cy -= 40; cl.push([cx, cy]); cx += 90; cl.push([cx, cy]);
    cl.push([cx, FLOOR]);
    P.push(cl);
    const hill = [], hx = 2680, hw = 170, hh = 80;   // (1 - cos: the steepest slope atan(hh pi / hw) = 56 deg)
    for (let k = 0; k <= 40; k++) { const u = k / 40; hill.push([hx + u * hw, FLOOR - hh * (1 - Math.cos(2 * Math.PI * u)) / 2]); }
    P.push(hill);
    P.push(rect(W - 30, FLOOR - 120, W, FLOOR));                                 // the end wall
    return P;
  }
  // THE TEST LEVEL (the user, 2026-12-14: a level with a bigger hill, a double wall jump and the other obstacles, to try
  // every feature of the animation), left to right: steps (16 / 32 / 48 cm), pebbly ground, a gap (1.6 m), a ledge
  // (88 cm), a 20 deg ramp to a 2.4 m drop (a roll at a run), a chimney - a block hanging 2.24 m over the floor and a
  // tower 1.6 m beyond it, 10 m high: under the block, then wall jumps between the two up to the block's top and on to
  // the tower; off its far side a 10 m drop -, a thin platform 6 m up (a double jump; she can walk under it), the steep
  // ground (45 / 60 / 68 deg, climbed) with a 50 deg slope down its far side (fast: off its top into a roll, slow: on her
  // heels), a big hill (8 m: up to 46 deg - its middle climbed -, a flat top, 50 deg down from a sharp edge), stairs
  // down from a block (1.2 m up: a jump), a pit (2.4 m deep) and the end wall
  function testLevel() {
    const P = [], F = FLOOR, d2r = Math.PI / 180;
    P.push([[0, F], [560, F], [560, H], [0, H]]);
    P.push([[600, F], [2800, F], [2800, H], [600, H]]);
    P.push([[2800, F + 60], [2880, F + 60], [2880, H], [2800, H]]);
    P.push([[2880, F], [W, F], [W, H], [2880, H]]);
    P.push(rect(160, F - 4, 300, F)); P.push(rect(190, F - 8, 270, F - 4)); P.push(rect(215, F - 12, 245, F - 8));
    const bump = []; for (let x = 340; x <= 500; x += 4) bump.push([x, F - 1.5 - 1.2 * Math.sin(x / 6) - 0.8 * Math.sin(x / 2.3 + 1)]);
    P.push(bump.concat([[500, F], [340, F]]));
    P.push(rect(660, F - 22, 760, F));
    P.push([[820, F], [820 + 60 / Math.tan(20 * d2r), F - 60], [1040, F - 60], [1040, F]]);
    P.push(rect(1100, F - 200, 1140, F - 56));
    P.push(rect(1180, F - 250, 1230, F));
    P.push(rect(1380, F - 150, 1470, F - 138));
    const t = a => Math.tan(a * d2r);
    let cx = 1560, cy = F;
    const cl = [[cx, cy]];
    cx += 40 / t(45); cy -= 40; cl.push([cx, cy]); cx += 50; cl.push([cx, cy]);
    cx += 60 / t(60); cy -= 60; cl.push([cx, cy]); cx += 40; cl.push([cx, cy]);
    cx += 40 / t(68); cy -= 40; cl.push([cx, cy]); cx += 60; cl.push([cx, cy]);
    cx += 140 / t(50); cl.push([cx, F]);
    P.push(cl);
    const hill = [], hx = 2000, hw = 300, hh = 200, top = 60;
    for (let k = 0; k <= 30; k++) { const u = k / 30; hill.push([hx + u * hw, F - hh * (1 - Math.cos(Math.PI * u)) / 2]); }
    hill.push([hx + hw + top, F - hh], [hx + hw + top + hh / t(50), F]);
    P.push(hill);
    stairsDown(P, 2600, 6, 5, 14, 2720);
    P.push(rect(W - 30, F - 120, W, F));
    return P;
  }
  // THE OBSTACLE LEVEL (the user, 2026-12-15: a new level with more obstacles - small stairs, chimneys, high chimneys,
  // steep ground of different angles, high hills), left to right: small stairs (12 cm steps) and middle ones (24 cm),
  // a low chimney (a block hanging 2.24 m over the floor, a tower 6.8 m beyond it, 1.6 m apart), pitches of 30 / 42 /
  // 52 / 62 / 70 deg with ledges between them (down their far sides at 25 deg - walked - or 50 - the slide or the roll),
  // a high chimney (the tower 17.6 m, 1.2 m apart - too near for the aerial: the plain jump) with four ledges 4.4 m
  // apart down its far side, a high hill (12 m, up to 53 deg, a flat top), a pit (2.4 m deep) with two floating
  // platforms over it (4.8 and 6 m up: double jumps), the end wall
  function obstacleLevel() {
    const P = [], F = FLOOR, d2r = Math.PI / 180, t = a => Math.tan(a * d2r);
    P.push([[0, F], [2900, F], [2900, H], [0, H]]);
    P.push([[2900, F + 60], [2980, F + 60], [2980, H], [2900, H]]);
    P.push([[2980, F], [W, F], [W, H], [2980, H]]);
    stairs(P, 100, 6, 3, 10, 30);       // 12 cm steps, 40 cm deep: 100 - 250
    stairs(P, 290, 5, 6, 12, 40);       // 24 cm steps, 48 cm deep: 290 - 450
    // the low chimney
    P.push(rect(520, F - 150, 560, F - 56)); P.push(rect(600, F - 170, 650, F));
    // the pitches: up at a, a ledge, down at its far side's angle
    let cx = 720;
    for (const [a, hh, top, dn] of [[30, 40, 30, 25], [42, 60, 40, 50], [52, 70, 30, 25], [62, 80, 40, 50], [70, 60, 30, 25]]) {
      const pts = [[cx, F]]; cx += hh / t(a); pts.push([cx, F - hh]); cx += top; pts.push([cx, F - hh]); cx += hh / t(dn); pts.push([cx, F]);
      P.push(pts); cx += 20; }
    // the high chimney and the ledges down its far side
    const hc = Math.max(cx + 30, 1780);
    P.push(rect(hc, F - 400, hc + 40, F - 56)); P.push(rect(hc + 70, F - 440, hc + 120, F));
    for (let i = 1; i <= 3; i++) P.push(rect(hc + 120, F - 440 + i * 110, hc + 120 + i * 45, F - 440 + i * 110 + 12));
    // the high hill: a half cosine up (steepest 53 deg), a flat top, the same down
    const hx = 2100, hw = 360, hh = 300, top = 40, hill = [];
    for (let k = 0; k <= 30; k++) { const u = k / 30; hill.push([hx + u * hw, F - hh * (1 - Math.cos(Math.PI * u)) / 2]); }
    for (let k = 0; k <= 30; k++) { const u = k / 30; hill.push([hx + hw + top + u * hw, F - hh * (1 + Math.cos(Math.PI * u)) / 2]); }
    P.push(hill);
    // the floating platforms over the pit
    P.push(rect(2890, F - 120, 2930, F - 114)); P.push(rect(2990, F - 150, 3040, F - 144));
    P.push(rect(W - 30, F - 120, W, F));
    return P;
  }
  // THE CRAWLER LEVEL (the user, 2026-12-16: a level with walls, chimneys and rooms to try the Crawler on, with her
  // elements too). Left to right:
  //   small stairs (16 cm steps);
  //   a house: a door (2.08 m) into a room 3.2 m high, 14.4 m long, its far wall solid; a trapdoor (1.6 m) in its
  //     ceiling up to an attic 2.88 m high, the attic's door out 3.84 m over the floor; the roof's eaves sticking out
  //     80 cm - the Crawler: up the room's far wall, along its ceiling, up through the trapdoor, out of the attic's door
  //     and down the house's face; she: through the door, a held jump through the trapdoor, out and down (a roll);
  //   a well, 2.56 m wide (the Crawler's length and some) and 5 m deep: down its wall, across, up the other (she jumps
  //     it, or falls in and wall-jumps out);
  //   the test level's wall-jump chimney: a block hanging 2.24 m over the floor, a tower 1.6 m beyond it, 10 m high -
  //     the Crawler up the tower's face between the two;
  //   a hall of shafts against the tower: a block 6.4 m high hanging 1.2 m over the floor - the Crawler under it - with
  //     two shafts through it, 1.2 and 1.6 m wide (chimneys up from under it, down from its top; she runs over it,
  //     jumping them, or wall-jumps out of one);
  //   steep ground: 45 deg up, a ledge, 60 deg up, a top, 50 deg down (her climb and her slide);
  //   an overhang: a rock 45 deg up (her climb), a top, a lip 96 cm thick 4.56 m up over a hollow round in a half circle
  //     (r 1.8 m) down to the floor - the Crawler over the lip, along the hollow's ceiling, down its curve onto the
  //     floor; she drops off the lip;
  //   a cave: a door into a room 3.6 m high, a chimney 1.6 m wide from its ceiling up to the rock's top, 7.6 m up (the
  //     Crawler up the room's far wall, along the ceiling and up the chimney; she: a double jump up it);
  //   a platform 6 m up (a double jump), stairs down from a block, a pit (3.2 m wide, 2.4 m deep: a room without a
  //     ceiling) and the end wall
  function crawlerLevel() {
    const P = [], F = FLOOR, d2r = Math.PI / 180, t = a => Math.tan(a * d2r);
    P.push(rect(0, F, 956, H)); P.push(rect(956, F + 125, 1020, H)); P.push(rect(1020, F, 2860, H));
    P.push(rect(2860, F + 60, 2940, H)); P.push(rect(2940, F, W, H));
    stairs(P, 220, 4, 4, 12, 40);
    // the house (the walls 20 u thick, the floors 16)
    P.push(rect(420, F - 184, 860, F - 168));                                       // the roof and its eaves
    P.push(rect(440, F - 168, 460, F - 52));                                        // the front wall over the door
    P.push(rect(440, F - 96, 700, F - 80)); P.push(rect(740, F - 96, 840, F - 80));  // the attic's floor, the trapdoor
    P.push(rect(820, F - 80, 840, F)); P.push(rect(820, F - 168, 840, F - 148));    // the back wall, over the attic's door
    // the wall-jump chimney
    P.push(rect(1060, F - 200, 1100, F - 56)); P.push(rect(1140, F - 250, 1190, F));
    // the hall of shafts
    P.push(rect(1190, F - 160, 1270, F - 30)); P.push(rect(1300, F - 160, 1390, F - 30)); P.push(rect(1430, F - 160, 1530, F - 30));
    // steep ground
    let cx = 1600; const cl = [[cx, F]];
    cx += 40 / t(45); cl.push([cx, F - 40]); cx += 30; cl.push([cx, F - 40]);
    cx += 60 / t(60); cl.push([cx, F - 100]); cx += 40; cl.push([cx, F - 100]);
    cx += 100 / t(50); cl.push([cx, F]);
    P.push(cl);
    P.push(overhang(1890, 45, 2044, 45, 24));
    // the cave
    P.push(rect(2160, F - 190, 2200, F - 52)); P.push(rect(2200, F - 190, 2280, F - 90)); P.push(rect(2320, F - 190, 2420, F - 90));
    P.push(rect(2420, F - 190, 2460, F));
    P.push(rect(2520, F - 150, 2610, F - 138));
    stairsDown(P, 2650, 6, 5, 14, 2770);
    P.push(rect(W - 30, F - 120, W, F));
    return P;
  }
  let polys;
  try { polys = JSON.parse(localStorage.getItem(STORE)); } catch (e) { polys = null; }
  if (!Array.isArray(polys)) polys = defaultCourse();
  const history = [];
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(polys)); } catch (e) { /* private mode */ } };
  function change(next) { history.push(JSON.stringify(polys)); if (history.length > 100) history.shift(); polys = next; rasterise(); save(); }

  // ------------------------------------------------------------ occupancy bitmap
  let occ = null;
  const ocv = document.createElement('canvas'); ocv.width = W * RES; ocv.height = H * RES;
  function rasterise() {
    const c = ocv.getContext('2d', { willReadFrequently: true });
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, ocv.width, ocv.height);
    c.setTransform(RES, 0, 0, RES, 0, 0); c.fillStyle = '#fff';
    for (const p of polys) { if (p.length < 3) continue; c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (const q of p) c.lineTo(q[0], q[1]); c.closePath(); c.fill('nonzero'); }
    const d = c.getImageData(0, 0, ocv.width, ocv.height).data;
    occ = new Uint8Array(ocv.width * ocv.height);
    for (let i = 0; i < occ.length; i++) occ[i] = d[i * 4 + 3] > 127 ? 1 : 0;
  }
  rasterise();
  function solidAt(x, y) {
    if (x < 0 || x >= W) return true;            // side walls
    if (y < 0 || y >= H) return false;           // open sky, open pit
    return occ[Math.floor(y * RES) * W * RES + Math.floor(x * RES)] === 1;
  }
  // the top of the ground below x near the height yNear (y down), or null: the one question the feet ask the level
  // (Rock.actor.motion gait input.ground): up while solid (at most 16 u = 64 cm, a step; more is a wall), else down
  // while empty (at most 24 u; more is a gap), then halved to 1/32 unit. (surfaceAt: as far as asked - the climb's
  // slope, up to 60 u either way)
  // (Rock.actor.surface.line along the vertical: the characters' one surface question)
  const UPN = [0, -1];
  function surfaceAt(x, yNear, up, down) { const q = Rock.actor.surface.line(solidAt, [x, yNear], UPN, up, down); return q ? q[1] : null; }
  const groundAt = (x, yNear) => surfaceAt(x, yNear, 16, 24);
  // the surface between the bitmap's steps: the top of each 1/RES column averaged over a 1.5 u window, by its overlap -
  // a slope's staircase of 2 cm cells becomes its line, and the answer changes continuously with x (the climbing feet
  // followed the steps: 4 cm a frame, seen slowed down)
  const surfaceSmooth = (x, yNear, up, down) => { const w = 0.75, c0 = Math.floor((x - w) * RES), c1 = Math.floor((x + w) * RES); let a = 0, n = 0;
    for (let c = c0; c <= c1; c++) { const lo = Math.max(x - w, c / RES), hi = Math.min(x + w, (c + 1) / RES); if (hi <= lo) continue;
      const g = surfaceAt((c + 0.5) / RES, yNear, up, down); if (g == null) continue; a += g * (hi - lo); n += hi - lo; }
    return n > 0 ? a / n : null; };

  // ------------------------------------------------------------ player physics (as in the rock-terrain demo)
  const PL = { w: 18, h: 44, run: 240, walk: 35, accG: 2600, accA: 1500, grav: 2200, jump: 720, jump2: 640,
    maxFall: 1100, step: 14, coyote: 0.09, buffer: 0.12, cut: 0.42,
    // the wall: falling while pressing toward a wall beside the box slides at wallSlide (reached at wallFric); a jump there
    // (or wallCoyote after leaving it) pushes off at wallJumpX / wallJumpY, the input ignored for wallLock
    wallSlide: 90, wallFric: 5000, wallJumpX: 230, wallJumpY: 640, wallLock: 0.14, wallCoyote: 0.08,
    // steep ground: climbMin..climbMax deg is climbed on all fours at `climb` along the slope, up only (pressing toward
    // it; let go: she holds on); the speed along the slope goes to it as on the flat (accG) - no rule of its own near a
    // slope (the user, 2026-12-15). Steeper is a wall (no step-up into it)
    climb: 50, climbMin: 40, climbMax: 70,   // (climb: 2 m/s - the user, 2026-12-15; 1 m/s from 2026-12-14, was 4.5)
    // SLIDING DOWN steep ground (the user, 2026-12-14: the inertia carries her down a big slope - on her heels, the
    // arms out for balance, or a roll when fast): ground of slideMin deg or more under and ahead of the box, moving down
    // it or not pressing up it. Her horizontal speed is kept (the user, 2026-12-14: the inertia keeps it going down a
    // slope): along the slope it is that over cos(slope), and grows by grav sin(slope) x slideG (pressing down it: +
    // accG x 0.3; pressing up it: - accG x 0.5) up to slideMax or the speed she came with, whichever is more; a faster
    // one comes down to it at slideDecel.
    // LEAVING THE GROUND where it falls away under her: going over onto a slope of slideMin deg or more steeper than the
    // ground she is on, so fast that her flight would part from it by leaveH or more ((v (tan a - tan b))^2 / 2 g), she
    // flies on with her speed (pressing nothing she keeps it) - the animation tucks into a roll and rolls on down the
    // slope while it is still slideRoll fast along it (the user, 2026-12-14); slower she slides down it on her heels
    slideMin: 35, slideG: 0.3, slideMax: 140, slideDecel: 500, slideRoll: 170, leaveH: 3,
    rollH: 0.75,   // (rollH: the animation's, m - see M.ROLL)
    // THE FRONT AERIAL (key C for testing - the wall jump will use it; the user 2026-12-15): from the ground a ballistic
    // hop of cartH, at cartV along at least - no control in the air (the turn is planned on its landing); the animation:
    // M.cartwheel (the name of the first try)
    cartH: 45, cartV: 75,
    // CROUCHING (the user, 2026-12-17): down (S, arrow down) held on the ground - not while the bat's key is held, it aims
    // with it - crouches: the box crouchH high (the crouched pose's top, 134-136 cm drawn, over it as the standing top is
    // over PL.h: Rock.actor.motion CROUCH), along at crouchV at
    // most (1.1 m/s: walking with bent hips and knees, Johnson et al. 2021 [M]); let go, she stands up where the
    // standing box has room - under a low ceiling she stays down; a jump from it only where she can stand
    // (from a run - the user, 2026-12-17: not at once -: held, she slows at crouchDecel and crouches once down to the
    // walk - the gait's switch to it, GAIT.switchDown: the run, the walk, then the crouch; till then she stands, her box
    // too. 24 m/s^2, from 9.6 m/s in 0.3 s - the user: much faster than a sprint's -5 to -10 [W])
    // (crouchH, the "Crouch height" slider, sets the pose's depth too: crouchDepth)
    crouchH: 33, crouchV: 28, crouchDecel: 600 };
  // the crouch's depth (M.CROUCH.depth) for the box's height: her drawn top (the head's, cm) 1 cm under the box's, as
  // upright (175 in 176) and in the default crouch (131 in 132) - measured walking crouched, the highest of a cycle, by
  // depth (1.2 the deepest: at 1.4 the swing's knee went past its limit and the soles 12 cm into the ground)
  const CROUCH_TOP = [[0, 175.1], [0.2, 167.9], [0.4, 160], [0.6, 151.2], [0.8, 141.5], [1, 131.2], [1.2, 120.5]];
  function crouchDepth(hU) {
    const top = hU * 4 - 1, T = CROUCH_TOP;
    if (top >= T[0][1]) return 0;
    for (let i = 1; i < T.length; i++) if (top >= T[i][1]) return T[i - 1][0] + (T[i][0] - T[i - 1][0]) * (T[i - 1][1] - top) / (T[i - 1][1] - T[i][1]);
    return T[T.length - 1][0];
  }
  const STEP = 1 / 120;
  const keys = { left: false, right: false, jump: false, walk: false, cart: false, up: false, down: false, drop: false, swing: false };
  // (the keys she obeys: all of them while she is the one driven, none while the Crawler is - Tab, below)
  const NOKEYS = { left: false, right: false, jump: false, walk: false, cart: false, swing: false };
  let HK = keys;
  let player = null;
  const settleP = p => { p.px = p.rx = p.x; p.py = p.ry = p.y; p.pvx = p.rvx = p.vx; p.pvy = p.rvy = p.vy; };
  // a box of w x h (bottom centre x, y) in the obstacles
  function boxHit(x, y, w, h) {
    const x0 = x - w / 2, x1 = x + w / 2 - 0.01, y0 = y - h, y1 = y - 0.01;
    for (let yy = y0; yy < y1; yy += 0.9) if (solidAt(x0, yy) || solidAt(x1, yy)) return true;
    for (let xx = x0; xx < x1; xx += 0.9) if (solidAt(xx, y0) || solidAt(xx, y1)) return true;
    return solidAt(x1, y1) || solidAt(x0, y1);
  }
  const hit = (x, y, h) => boxHit(x, y, PL.w, h || PL.h);
  const boxH = p => p && p.crouch ? PL.crouchH : PL.h;
  function place(x, y) {
    x = clamp(x, PL.w / 2, W - PL.w / 2);
    let yy = clamp(y, PL.h + 1, H - 1);
    while (yy > PL.h + 1 && hit(x, yy)) yy--;
    player = Object.assign(player || {}, { x, y: yy, vx: 0, vy: 0, jc: null, cbase: null, cphi: 0, pcphi: 0, onGround: false, jumps: 1, coyote: 0, buf: 0, face: player ? player.face : 1,
      wall: 0, wallSide: 0, wallCoy: 0, sliding: false, lock: 0, wallJumps: player ? player.wallJumps || 0 : 0, climb: null, steepWall: false, slide: null, crouch: false });
    settleP(player);
  }
  function spawn() { place(60, FLOOR - 1); }
  // a wall beside the box on side s (+1 right): solid just past its edge over its upper half (not a step at its feet)
  const wallAt = (p, s) => { const xw = p.x + s * (PL.w / 2 + 1); for (const f of [0.5, 0.7, 0.9]) if (!solidAt(xw, p.y - PL.h * f)) return false; return true; };
  // the time until the box, flying on from where it is (ballistic, as off a wall jump), has a wall beside it on side s -
  // null if it lands first or not within T
  const wallAhead = (p, s, T) => { let x = p.x, y = p.y, vy = p.vy; const h = 1 / 120;
    for (let t = h; t <= T + 1e-9; t += h) { vy = Math.min(PL.maxFall, vy + PL.grav * h); x += p.vx * h; y += vy * h;
      if (vy > 0 && solidAt(x, y + 1)) return null; if (wallAt({ x, y }, s)) return t; }
    return null; };
  // STEEP GROUND: the slope between two points, deg, + rising from xa toward xb (the surface up to 40 u above or below
  // the box's bottom); the climb, on the ground, pressing up the slope (or already climbing and letting go: holding
  // on): { side (+1: up to the right), ang } - under the box (both its halves steep to start; to go on, any of four
  // lengths within 20 u: over a top until her feet are up) or just ahead of it (two lengths of 5 u: a step's front is
  // steep only over the first). No climbing down: pressing down the slope leaves it. steepWall: ahead steeper than
  // climbMax
  const rise = (xa, xb, y) => { const ga = surfaceAt(xa, y, 40, 40), gb = surfaceAt(xb, y, 40, 40); return ga == null || gb == null ? null : Math.atan2(ga - gb, Math.abs(xb - xa)) * 180 / Math.PI; };
  function climbOf(p, dir) {
    p.steepWall = false;
    if (!p.onGround) return null;
    const ok = a => a != null && a >= PL.climbMin && a <= PL.climbMax;
    for (const s of [1, -1]) {
      const go = p.climb && p.climb.side === s;
      if (dir !== s && !(go && !dir)) continue;
      const u0 = rise(p.x - 8 * s, p.x, p.y), u1 = rise(p.x, p.x + 8 * s, p.y);
      if (ok(u0) && ok(u1)) return { side: s, ang: (u0 + u1) / 2 };
      // (going on: while the slope is still under her - 20 u either way: over its top until her feet are up, at its foot
      // until she has stepped back from it)
      if (go) { const a = [u0, u1, rise(p.x - 20 * s, p.x - 10 * s, p.y), rise(p.x + 10 * s, p.x + 20 * s, p.y)].filter(ok); if (a.length) return { side: s, ang: a[0] }; }
    }
    if (!dir) return null;
    const f = p.x + dir * PL.w / 2, a0 = rise(f + dir, f + 6 * dir, p.y), a1 = rise(f + 6 * dir, f + 11 * dir, p.y);
    if (ok(a0) && ok(a1)) return { side: dir, ang: (a0 + a1) / 2 };
    p.steepWall = a0 != null && a1 != null && a0 > PL.climbMax && a1 > PL.climbMax;
    return null;
  }
  // the slope at her feet: the ground from 2 to 7 units ahead of the box's centre (8-28 cm), or under it, steep - the next
  // step would land on it. (The physics climbs from the box's front corner on; the animation from here on, the user
  // 2026-12-14: she runs up to the slope's foot and steps onto it, no crouching in front of it)
  function climbAtFeet(p) {
    const s = p.climb.side, a = rise(p.x + 2 * s, p.x + 7 * s, p.y), b = rise(p.x - 4 * s, p.x + 4 * s, p.y);
    return (a != null && a >= PL.climbMin) || (b != null && b >= PL.climbMin);
  }
  // the slope's top at her hands: the ground 8 to 14 units ahead (32-56 cm, where the hands reach) no longer steep - the
  // hands are over the top, she goes on up on her feet alone (M.slope's `top`; the user, 2026-12-14: she does not leave
  // the slope on all fours)
  function climbTop(p) {
    const s = p.climb.side, a = rise(p.x + 8 * s, p.x + 14 * s, p.y);
    return a == null || a < PL.climbMin;
  }
  // the slide: on the ground, the ground falling toward s by slideMin deg or more under the box and ahead of it (going on:
  // 5 deg less under it, or ahead) and moving that way or not pressing against it -> { side: s, ang } or null
  // the ground's fall toward s over n units from x0 (deg, + down), walked in 2 u steps - null where it is not a slope:
  // no ground, or a step down steeper than 75 deg (a ledge's drop: a fall, not a slide)
  function fallRun(x0, s, n, y) {
    let yy = surfaceAt(x0, y, 40, 40); if (yy == null) return null;
    const y0 = yy;
    for (let k = 2; k <= n; k += 2) { const g = surfaceAt(x0 + k * s, yy, 20, 20); if (g == null || g - yy > 2 * 3.73) return null; yy = g; }
    return Math.atan2(yy - y0, n) * 180 / Math.PI;
  }
  function slideOf(p, dir) {
    if (!p.onGround) return null;
    for (const s of [1, -1]) {
      if (dir === -s) continue;
      if (!(p.vx * s > 1) && !(p.slide && p.slide.side === s) && dir !== s) continue;
      const ru = fallRun(p.x - 6 * s, s, 12, p.y), ra = fallRun(p.x + 2 * s, s, 10, p.y), go = p.slide && p.slide.side === s;
      if (ru == null) continue;
      const under = ru, ahead = ra == null ? -Infinity : ra;
      if ((under >= PL.slideMin && ahead >= PL.slideMin) || (go && (under >= PL.slideMin - 5 || ahead >= PL.slideMin))) return { side: s, ang: Math.max(under, ahead > -Infinity ? ahead : under) };
    }
    return null;
  }
  function step(dt, P0) {   // (P0: a copy of her to step instead - the ball's prediction looks ahead with it)
    const p = P0 || player, dir = (HK.right ? 1 : 0) - (HK.left ? 1 : 0);
    p.lock = Math.max(0, p.lock - dt);
    const inp = p.lock > 0 ? 0 : dir;   // (a wall jump: away from the wall for a moment whatever is pressed)
    if (inp) p.face = inp;
    const wasClimb = p.climb, wasSlide = p.slide, y0 = p.y;
    p.climb = climbOf(p, inp);
    p.slide = p.climb ? null : slideOf(p, inp);
    if (!p.climb) { p.cbase = null; p.croom = p.croomT = null; }
    // crouching: down held on the ground (the bat's key takes it to aim); up again where the standing box has room
    p.duck = HK.down && !HK.swing && p.onGround && !p.climb && !p.slide && !p.cart;
    if (p.duck && (p.crouch || Math.abs(p.vx) <= Rock.actor.motion.GAIT.switchDown * 25)) p.crouch = true;
    else if (!p.duck && p.crouch && !boxHit(p.x, p.y, PL.w, PL.h)) p.crouch = false;
    const ph = boxH(p), low = (p.crouch || p.duck) && p.onGround;
    if (p.slide && p.lock <= 0) {
      // (along the slope: the speed it came with - on the flat, all of it along)
      const a = p.slide.ang * Math.PI / 180, cs = Math.cos(a), sd = p.slide.side;
      if (!wasSlide) p.slideH = Math.max(0, p.vx * sd);
      let along = Math.max(0, p.vx * sd) / cs;
      const acc = PL.grav * Math.sin(a) * PL.slideG + (inp === sd ? 0.3 : inp === -sd ? -0.5 : 0) * PL.accG, cap = Math.max(PL.slideMax, (p.slideH || 0) / cs);
      along = along > cap ? Math.max(cap, along - PL.slideDecel * dt) : Math.max(0, Math.min(cap, along + acc * dt));
      p.slide.along = along;
      p.vx = sd * along * cs;
    } else if (p.climb && p.lock <= 0) {
      // (the base speed along the slope: the speed it came with - on the flat, all of it along - to `climb` at accG, as
      // on the flat; let go, she stops. The body moves at the base x the limbs' rhythm at the cycle's phase p.cphi,
      // which runs on in time at the cycle's frequency - ClimbRhythm, the "Climb rhythm" card)
      // (no rule of its own onto a slope - the user, 2026-12-15: the animation's hand-over makes the change smooth)
      const sd = p.climb.side;
      // (walking onto it - the user, 2026-12-15: smoothly, no fighting for balance -: where the ground under her is nearly
      // level the climb is the walk, its speed across the one she came with, its rhythm the walk's - toward the climb's
      // own as the ground under her steepens: kA, the animation's, M.slope's walkA; faster than the climb, as before)
      if (!wasClimb || p.cbase == null) { p.cbase = Math.max(0, p.vx * sd); p.ckA = 0; p.cang = 0; if (p.cphi == null) p.cphi = 0; }
      // (the speed she comes with: the one the keys ask for - the walk's, or above the climb's the climb's -, not the one
      // she has: starting from a stand at the slope's foot or over its top it was 0, and where the ground under her is
      // level - kA 0 - the target with it; she stood there pressing the keys - the user, 2026-12-16. Shift let go or
      // pressed on the slope changes it; the base follows at accG, as on the flat)
      { const want = HK.walk ? PL.walk : PL.run; p.cin = want <= PL.climb ? want : null; }
      const cs = Math.cos(p.climb.ang * Math.PI / 180), kA = p.ckA || 0;
      let base = p.cbase;
      const tgt = inp === sd ? (p.cin != null ? p.cin / cs + (PL.climb - p.cin / cs) * kA : PL.climb) : 0;
      base = base > tgt ? Math.max(tgt, base - PL.accG * dt) : Math.min(tgt, base + PL.accG * dt);
      p.cbase = base;
      // (the steps no longer than the leg's room - the animation's, followed over 0.25 s: steeper, shorter and quicker)
      // (shrinking at the slope's foot followed quicker, 0.06 s: the room open on the level - 160 cm - lagged onto the
      // slope, the steps there too long, their stance share capped to a third)
      if (p.croomT != null) p.croom = p.croom == null ? p.croomT : p.croom + (p.croomT - p.croom) * (1 - Math.exp(-dt / (p.croomT < p.croom ? 0.06 : 0.25)));
      p.cphi += climbRate(p).f * dt;
      p.vx = sd * base * (1 + (ClimbRhythm.r(p.cphi) - 1) * kA) * cs;
    } else {
      const target = inp * (low ? PL.crouchV : HK.walk ? PL.walk : PL.run), a = (p.onGround ? PL.accG : PL.accA) * dt;
      // (flying off a slope: nothing pressed or pressing on, the speed it had is kept - the inertia)
      const keep = (p.cart && !p.onGround) || (p.slopeAir && !p.onGround && inp * p.vx >= 0 && Math.abs(p.vx) >= Math.abs(target));
      // (on the ground: the speed curves - SpeedCurve, edited in the "Speed curve" card; in the air: constant accA)
      // (slowing to the crouch: at crouchDecel down to its speed, then the walk's curve)
      if (p.lock <= 0 && !keep) p.vx = p.onGround && low && Math.abs(p.vx) > PL.crouchV ? Math.sign(p.vx) * Math.max(PL.crouchV, Math.abs(p.vx) - PL.crouchDecel * dt)
        : p.onGround ? SpeedCurve.step(p.vx, target, dt, { run: PL.run, walk: PL.walk }, HK.walk || low)
        : p.vx < target ? Math.min(target, p.vx + a) : Math.max(target, p.vx - a);
    }
    p.coyote = p.onGround ? PL.coyote : Math.max(0, p.coyote - dt);
    p.buf = Math.max(0, p.buf - dt);
    // the front aerial: from the ground (or its coyote time), not on steep ground
    if (p.cartBuf > 0 && (p.onGround || p.coyote > 0) && !p.climb && !p.slide && p.lock <= 0) {
      const d = inp || p.face; p.face = d;
      p.vx = d * Math.max(p.vx * d > 0 ? Math.abs(p.vx) : 0, PL.cartV);
      p.vy = -Math.sqrt(2 * PL.grav * PL.cartH); p.jc = null; p.jumps = 2; p.buf = 0; p.coyote = 0; p.onGround = false;
      p.cart = { dir: d }; p.cartNew = { dir: d };
    }
    p.cartBuf = Math.max(0, (p.cartBuf || 0) - dt);
    // the wall (the side pressed first)
    p.wall = p.onGround ? 0 : wallAt(p, dir || p.face) ? (dir || p.face) : wallAt(p, -(dir || p.face)) ? -(dir || p.face) : 0;
    if (p.wall) { p.wallSide = p.wall; p.wallCoy = PL.wallCoyote; } else p.wallCoy = Math.max(0, p.wallCoy - dt);
    if (p.buf > 0 && p.crouch && (p.onGround || p.coyote > 0) && !boxHit(p.x, p.y, PL.w, PL.h)) p.crouch = false;
    if (p.buf > 0 && !(p.crouch && (p.onGround || p.coyote > 0))) {
      if (p.onGround || p.coyote > 0) { p.jc = JumpCurve.start('jump'); p.vy = 0; p.jumps = 1; p.buf = 0; p.coyote = 0; p.onGround = false; }
      else if (p.wallCoy > 0) {
        p.vx = -p.wallSide * PL.wallJumpX; p.vy = -PL.wallJumpY; p.face = -p.wallSide; p.lock = PL.wallLock; p.jc = null;
        // (the animation: the aerial backward, away from the wall, turning to face the way she flies - the user,
        // 2026-12-15: to catch the other wall)
        // (and when it would reach a wall across: the turn done by then - wallT)
        p.cartNew = { dir: -p.wallSide, back: true, wallT: wallAhead(p, -p.wallSide, Rock.actor.motion.CART.tMax) };
        p.jumps = 1; p.buf = 0; p.wallCoy = 0; p.wall = 0; p.wallJumps++;
      }
      else if (p.jumps < 2) { p.jc = JumpCurve.start('double'); p.vy = 0; p.jumps = 2; p.buf = 0; }
    }
    // the jump and the double jump follow their height curves (JumpCurve, the "Jump curve" card) down to the take-off's
    // height, gravity after; released early, the rest of the rise shrinks (a lower jump). (A wall jump: ballistic.)
    if (!HK.jump) { if (p.jc) JumpCurve.release(p.jc, PL.cut); else if (!p.cart && p.vy < -PL.jump * PL.cut) p.vy = -PL.jump * PL.cut; }
    const jv = p.jc ? JumpCurve.vy(p.jc, dt) : null;
    if (jv == null) p.jc = null;
    p.vy = jv != null ? jv : Math.min(PL.maxFall, p.vy + PL.grav * dt);
    p.sliding = !!p.wall && dir === p.wall && p.vy > 0;
    if (p.sliding) p.jc = null;
    if (p.sliding && p.vy > PL.wallSlide) p.vy = Math.max(PL.wallSlide, p.vy - (PL.wallFric + PL.grav) * dt);
    let dx = p.vx * dt;
    while (Math.abs(dx) > 1e-6) {
      const s = Math.sign(dx) * Math.min(1, Math.abs(dx));
      if (!hit(p.x + s, p.y, ph)) p.x += s;
      else {
        let up = 0;
        if (p.onGround && !p.steepWall) for (let k = 1; k <= PL.step; k++) if (!hit(p.x + s, p.y - k, ph)) { up = k; break; }
        if (up) { p.x += s; p.y -= up; } else { p.vx = 0; break; }
      }
      dx -= s;
    }
    const was = p.onGround;
    p.onGround = false;
    let dy = p.vy * dt;
    while (Math.abs(dy) > 1e-6) {
      const s = Math.sign(dy) * Math.min(1, Math.abs(dy));
      if (!hit(p.x, p.y + s, ph)) p.y += s;
      else { if (s > 0) { p.onGround = true; p.jumps = 0; p.cart = null; } else if (p.jc) JumpCurve.bump(p.jc); p.vy = 0; break; }
      dy -= s;
    }
    if (was && !p.onGround && p.vy >= 0) {
      // (the ground falling away ahead - a slope steeper than the ground behind - so fast that she parts from it: she
      // flies on, falling as she went along the ground behind; else kept on the ground)
      // (against the speed she has been going down with on the ground, p.vyG: the ground under the box's back corner is
      // not where she was going)
      const sx = Math.sign(p.vx), fa = sx && Math.abs(p.vx) > 1 ? fallRun(p.x + 2 * sx, sx, 10, p.y) : null;
      const dv = fa != null && fa >= PL.slideMin ? Math.abs(p.vx) * Math.tan(fa * Math.PI / 180) - (p.vyG || 0) : 0;
      if (dv > 0 && dv * dv / (2 * PL.grav) >= PL.leaveH) { p.vy = p.vyG || 0; p.slopeAir = true; p.slopeOff = true; }
      else for (let k = 1; k <= PL.step; k++) if (hit(p.x, p.y + k, ph)) { p.y += k - 1; p.onGround = true; p.vy = 0; p.jumps = 0; break; }
    }
    if (p.onGround) { p.slopeAir = false; p.jc = null; }
    // (the speed she goes down with on the ground, smoothed over ~0.03 s - the steps come in whole units)
    p.vyG = p.onGround && was ? (p.vyG || 0) + (Math.max(0, (p.y - y0) / dt) - (p.vyG || 0)) * (1 - Math.exp(-dt / 0.03)) : 0;
    p.x = clamp(p.x, PL.w / 2, W - PL.w / 2);
    if (p === player && p.y > H + 60) spawn();
  }

  // ------------------------------------------------------------ the animated player (as drawPlayer in the demo)
  // the turn a pose has left to upright (radians, about her lateral axis): a salto - forward, < 0 - past its first 60 deg
  // goes on round forward (its momentum), else back
  // the wall's surface at a height on side `side` of the box at x: the first solid point out from inside the box, within
  // `reach` u of its side, or null
  const wallSurf = (x, side, reach) => yy => { for (let k = 0; k <= (reach + 2) * 4; k++) { const xx = x + side * (PL.w / 2 - 2 + k * 0.25); if (solidAt(xx, yy)) return xx - side * 0.125; } return null; };
  const residualSpin = pose => { let sp = Rock.actor.motion.spinOf(pose) % (2 * Math.PI); if (Math.abs(sp) > Math.PI) sp -= Math.sign(sp) * 2 * Math.PI;
    if (sp < -Math.PI / 3) sp += 2 * Math.PI; return sp; };
  const ACT = { rig: null, state: {}, idle: {}, gait: {}, air: {}, roll: {}, wall: {}, climb: {}, slide: {}, cart: {}, style: {}, swing: {}, mode: 'idle', anchors: null, settle: null, yaw: 0, exertion: 0,
    cheat: { pelvis: 10, chest: 20, head: 25 }, styleLevel: 0.5, simT: 0 };
  const PROJ = { px: 0, py: 0.4 };
  const LEGS = [].concat(...['R', 'L'].map(s => ['thigh_', 'shank_', 'foot_', 'toes_'].map(b => b + s)));
  const UPPER = ['spine1', 'spine2', 'spine3', 'neck', 'head'].concat(...['R', 'L'].map(s => ['clavicle_', 'upperarm_', 'forearm_', 'hand_'].map(b => b + s)));
  // the climb's cycle for M.slope (its `cyc`): the physics' phase (as drawn), the cycle's length and frequency at the base
  // speed, the stance share, the body's distance share ahead (ClimbRhythm) - null off the physics' climb
  // (the walk's and the climb's mixed by kA: the length harmonically - the rate mixed -, the stance share, the body's
  // distance share - the walk's even -, the push)
  // (the walk's at the speed along the ground under her body - the animation's angle there, p.cang -: the physics' is
  // along the slope ahead, from its foot on; walking up to it at 1.4 m/s, that was 2 m/s - the steps 1.8 m long, and the
  // cadence up 15 % at once. The length: of the ground under her body at that speed and rate)
  const smoothK = Rock.actor.math.ease.smooth;
  // THE SWING'S KEYS (J or X, held: the charge; released: the strike - or by itself at full charge, 'Like the jump'):
  // the aim from the arrows held with it (the user, 2026-12-16: the aim will be automatic later - for now the easiest
  // to steer): none forward, up / down straight up / down, with left or right the diagonals; down on the ground not
  // into it. (While the swing's key is held, up does not jump.)
  const SWG_STORE = 'playerAnim.swing.v1', SWG = { mode: 'hold', charge: 0.6, speed: 1, show: true }, SWG0 = Object.assign({}, SWG);
  try { const sv = JSON.parse(localStorage.getItem(SWG_STORE)); if (sv) for (const k in SWG) if (typeof sv[k] === typeof SWG[k]) SWG[k] = sv[k]; } catch (e) { /* none */ }
  function swingAim(p) {
    const A = Rock.actor.swing.SWING.aim, v = (HK.down ? 1 : 0) - (HK.up ? 1 : 0), h = HK.left || HK.right;
    return v < 0 ? (h ? A.fwdUp : A.up) : v > 0 ? (h ? A.fwdDown : p.onGround ? A.groundDown : A.down) : A.fwd;
  }
  // the strike as drawn: the barrel's last positions (world, 3D) for its trail, the contact (where the centre of
  // percussion was, the aim - the way a hit goes -, the bat's speed there, the charge, one or two hands)
  const TRAIL = [];
  let CONTACT = null;
  function swingTrack(r, ev, dt) {
    const st = ACT.swing, b = Rock.actor.swing.bat(r), V = Rock.actor.math.V, prev = ACT.copPrev;
    const v = prev && dt > 0 ? V.len(V.sub(b.cop, prev)) / dt / 25 : ACT.copV || 0;
    ACT.copPrev = b.cop; ACT.copV = v;
    for (const e of ev) if (e.kind === 'strike') ACT.strikeN = (ACT.strikeN || 0) + 1;
    if (st.ph === 'strike' && dt > 0) TRAIL.push({ t: ACT.simT, a: b.hit0, b: b.tip, on: !!st.active, n: ACT.strikeN });
    while (TRAIL.length && ACT.simT - TRAIL[0].t > 0.14) TRAIL.shift();
    for (const e of ev) if (e.kind === 'contact') {
      // (where the centre of percussion was at the contact's instant: back along this frame's way by its share f)
      const P = st.diag && st.diag.P, dir = P ? Rock.actor.math.Q.rotate(r.Rw, P.a) : [1, 0, 0], f = e.f != null ? Math.max(0, Math.min(1, e.f)) : 1;
      CONTACT = { t: ACT.simT, at: prev ? V.lerp(prev, b.cop, f) : b.cop, dir, v, c: e.c, two: e.two };
    }
  }
  // what a strike hits this frame: a circle (x, y, radius, u) on the walk line, within `depth` u of it -> { v (m/s), c,
  // two, dir } or null (for the game's objects later; the barrel swept since the last frame)
  function swingHit(x, y, rad, depth) {
    if (!ACT.swing.active || TRAIL.length < 2) return null;
    const e0 = TRAIL[TRAIL.length - 2], e1 = TRAIL[TRAIL.length - 1], dz = depth != null ? depth : 12;
    for (let i = 0; i <= 4; i++) for (let k = 0; k <= 6; k++) {
      const u = i / 4, s = k / 6, A = e0.a.map((q, n) => q + (e1.a[n] - q) * u), B = e0.b.map((q, n) => q + (e1.b[n] - q) * u), P = A.map((q, n) => q + (B[n] - q) * s);
      if (Math.abs(P[2]) <= dz && Math.hypot(P[0] - x, P[1] - y) <= rad + 0.85) return { v: ACT.copV, c: ACT.swing.cS, two: ACT.swing.two, dir: CONTACT ? CONTACT.dir : null };
    }
    return null;
  }
  // ------------------------------------------------------------ THE BALL - a seed pod (Rock.ball, src/ball.js; the user,
  // 2026-12-16): the Crawler pitches a pod in front of her (B) - its flight drawn ahead -; she hits it with the bat
  // where the barrel, as drawn, covers it in the strike's hitting part. She watches it (her head on it, swing.look);
  // in reach the swing's aim goes to it (the meet, below) and the bat sends it off by when the release came - the
  // earliest up, the latest down (the shot, below) - at (1 + q) x the bat's speed + q x its own (Nathan 2003).
  // CONTINUOUS AIMING (the user, 2026-12-18; the default): the way turns evenly with the release's time, and a clear
  // arrow from where the bat will meet the pod shows the way a release now (winding up; the swing out, a tap), the lead
  // from now (THE TIMING, below), would send it - no path. DISCRETE AIMING (TIM.discrete; the way before, 2026-12-17):
  // one of up to four ways, a step each, and the path that way drawn with every bounce, the window's other ways as
  // sketches and its bar. Either: the strike those frames would start (swing.releasePlan) and the pod stepped
  // together, as the game steps them.
  const BALL_STORE = 'playerAnim.ball.v1';
  // (to: `ahead` of her and `high` above her feet - by default where the bat meets it in the strike forward, 0.6-0.7 m
  // ahead and 0.94 m up: one there from behind her would go by above the bat, it comes along with it [D]; size: the
  // pod's length, cm - the user, 2026-12-16: a little bigger than a ball)
  // (the window's other ways drawn as sketches of their start - TIM.ghosts: len m along each, on screen px at least,
  // an arrowhead of head px at its end)
  const GHOST = { len: 2, px: 40, head: 6 };
  const BLS = { maxDist: 20, T: 1.0, ahead: 0.65, high: 0.95, size: 12, pathLen: 10, shotStep: 30, g: 9.81, e: 0.55, q: 0.2, lift: 20, reach: 12, show: true }, BLS0 = Object.assign({}, BLS);
  try { const sv = JSON.parse(localStorage.getItem(BALL_STORE)); if (sv) for (const k in BLS) if (typeof sv[k] === typeof BLS[k]) BLS[k] = sv[k]; } catch (e) { /* none */ }
  // THE TIMING (the Hit timing card; the user, 2026-12-17: how long a way must show to make sense for play - SOURCES.md,
  // "The hit's timing"): react the player's reaction to what is drawn (ms of the player's time; 200 by default, the user's -
  // a simple visual reaction is 213-231 ms, Woods et al. 2015 [M]) and lag the system's delay on top of it (a frame's
  // wait, the keyboard, the display: ~40-80 ms, an estimate [M]) - the lead, their sum, is how long after a way is drawn
  // a release the player starts on seeing it lands; mid: drawn so that it lands in the middle of the way's releases (at
  // the lead to their first, a reaction quicker than the lead - half of them - lands a way early); wait the longest a
  // strike may wait at its load (s: the window of releases that reach a pod is its way through her reach and this);
  // levels the ways a window is split into (0: as many as fit with `band` ms each - the floor ~110-170 ms, the time to
  // correct a movement under way, Brenner & Smeets 2015 [M] -, three at least - the user's, 2026-12-17 -, a window too
  // short for three stretched by a longer wait, up to waitMax; else 1-4 with the wait as set); ghosts every way at once
  // and the window's bar; click a tick as the way drawn changes (mid, ghosts, click: discrete aiming's); discrete the
  // aiming (false: continuous aiming - the levels set the way's range, highest to lowest, and the wait)
  const TIM_STORE = 'playerAnim.timing.v1', TIM = { react: 200, lag: 50, mid: true, wait: 0.3, waitMax: 0.45, levels: 0, band: 120, ghosts: true, click: false, discrete: false }, TIM0 = Object.assign({}, TIM);
  try { const sv = JSON.parse(localStorage.getItem(TIM_STORE)) || {}, ob = JSON.parse(localStorage.getItem(BALL_STORE)) || {};
    if (sv.react == null && typeof ob.react === 'number') sv.react = ob.react;   // (on the pod's card before)
    for (const k in TIM) if (typeof sv[k] === typeof TIM[k]) TIM[k] = sv[k]; } catch (e) { /* none */ }
  const leadMs = () => TIM.react + TIM.lag;
  // (the last pod's window, for the card: its way through her reach (pass, s), its pass and wait over its length in
  // time (k), its levels, its wait and its length)
  let TSTAT = null;
  const BALLS = [];
  let PRED = null, BALLMSG = null;
  const ballP = () => Object.assign({}, Rock.ball.BALL, { r: BLS.size / 8, g: BLS.g * 25, e: BLS.e, q: BLS.q });
  const ballRad = () => BLS.size / 8 + 0.83 + BLS.reach * 0.25;   // (the pod's, the barrel's 3.3 cm and the reach)
  const prj = v => [v[0] + PROJ.px * (v[2] || 0), v[1] - PROJ.py * (v[2] || 0)], D2R = Math.PI / 180;
  const clampN = (v, a, b) => Math.max(a, Math.min(b, v)), wrapA = a => a - 360 * Math.round(a / 360);
  // the barrel swept between two of its places (3D: a 40 cm off the knob, b the tip) against the pod moving between two
  // (x, y) on the walk line, as drawn: the barrel's projection (the picture's - what it covers on the screen it hits,
  // at any depth) no farther than rad from it -> the pod's point there, or null
  function sweepHit(e0, e1, p0, p1, rad) {
    const a0 = prj(e0.a), b0 = prj(e0.b), a1 = prj(e1.a), b1 = prj(e1.b);
    for (let i = 0; i <= 6; i++) {
      const u = i / 6, Ax = a0[0] + (a1[0] - a0[0]) * u, Ay = a0[1] + (a1[1] - a0[1]) * u, dx = b0[0] + (b1[0] - b0[0]) * u - Ax, dy = b0[1] + (b1[1] - b0[1]) * u - Ay;
      const bx = p0[0] + (p1[0] - p0[0]) * u, by = p0[1] + (p1[1] - p0[1]) * u, L2 = dx * dx + dy * dy;
      const k = L2 > 1e-9 ? clampN(((bx - Ax) * dx + (by - Ay) * dy) / L2, 0, 1) : 0;
      if (Math.hypot(Ax + dx * k - bx, Ay + dy * k - by) <= rad) return [bx, by];
    }
    return null;
  }
  // her facing in a body's frame (+1 right); the angle (deg, + up, from it) of a point about another, as drawn
  const faceOf = fr => Rock.actor.math.Q.rotate(fr.Rh, [1, 0, 0])[0] < 0 ? -1 : 1;
  const angAbout = (p, c, f) => { const P = prj(p), C = prj(c); return Math.atan2(C[1] - P[1], f * (P[0] - C[0])) / D2R; };
  // the angle a plan's centre of percussion makes about the shoulders at contact (as drawn; the frame's turn alone)
  const planAng = (plan, fr) => { const F = batFrame(fr, [0, 0], [0, 0]); return angAbout(Rock.actor.swing.planBat(plan, (plan.D || 0) + plan.Tc, F).cop, F.C0, faceOf(fr)); };
  // THE SHOT - the pod off the bat. Its way about the ideal shot's (the aim forward, lifted) in levels of
  // BLS.shotStep deg - one below it, one and two above; fewer in a short window, LEVELS. Continuous aiming (the user,
  // 2026-12-18): any level between, evenly by the release's time (levelAt). Discrete aiming (the user, 2026-12-17:
  // aiming, the path is not to change every frame - four steps, many places of the pod giving the same path): one of
  // up to four whole levels. The level the meet gave the strike at its release (lv;
  // the user, 2026-12-17: through the pod's fall at least three of them - see THE MEET: by when in the window of
  // releases that reach it the release came); for a pod the meet did not aim at, the way the hit would give (discrete
  // aiming: the level nearest it): the plan's aim lifted by lift x cos(aim), turned by where on the bat it was met (above the plan's
  // contact higher, below lower, at most MEET.lean). Its speed the charge's - the bat's at contact in a strike forward (selfTest: 9.9 m/s a
  // tap, 17.9 a full charge) x the tempo, her running along it in it -: (1 + q) x that + q x the pod's in whole m/s
  // (Nathan 2003). c: her shoulders at the hit; vHer: her speed along x, vPod the pod's (m/s); lv: the meet's level or
  // null -> { d, k, v } [D]
  const SHOTS = [-1, 0, 1, 2], BAT_V = [9.2, 17.9];
  // (the levels a window is split into, the earliest releases' first - THE TIMING's levels: three without the highest,
  // two one either side of the ideal shot -; n for a window of win s)
  const LEVELS = { 1: [0], 2: [1, -1], 3: [1, 0, -1], 4: [2, 1, 0, -1] };
  // (a window's profile P - [t, Tc - Ta, Tc - Tb] every few frames, the meet's winProfile - with a wait W split into n:
  // the times of its n + 1 edges, where a release's place (Tc - Ta + W) / (Tb - Ta + W) crosses i / n, between the
  // samples and on past them; null from fewer than two)
  function edgesOf(P, W, n) {
    if (!P || P.length < 2) return null;
    const U = P.map(p => [p[0], (p[1] + W) / (p[1] - p[2] + W)]), E = [];
    for (let i = 0; i <= n; i++) { const x = i / n; let j = 1; while (j < U.length - 1 && U[j][1] < x) j++;
      const a = U[j - 1], c = U[j]; E.push(c[1] !== a[1] ? a[0] + (c[0] - a[0]) * (x - a[1]) / (c[1] - a[1]) : c[0]); }
    return E;
  }
  // (its n levels' times with a wait W, s - without a profile even ones of its way through her reach (pass, s) and the
  // wait over 1.1, the window's pace measured winding up 1.04-1.19)
  const bandsFn = (P, pass) => (W, n) => { const E = edgesOf(P, W, n); return E ? E.slice(1).map((e, i) => e - E[i]) : Array(n).fill((pass + W) / 1.1 / n); };
  // (the levels and the wait for a window whose levels' times bands(W, n) gives: fixed ways - the wait as set; auto -
  // four if each is TIM.band ms or more, else three, the wait stretched for them up to TIM.waitMax) -> { n, W }
  function planLevels(bands) {
    const W0 = TIM.wait, Wm = Math.max(W0, TIM.waitMax), ok = (W, n) => Math.min(...bands(W, n)) >= TIM.band / 1000 - 1e-6;
    if (TIM.levels > 0) return { n: TIM.levels, W: W0 };
    if (ok(W0, 4)) return { n: 4, W: W0 };
    if (ok(W0, 3)) return { n: 3, W: W0 };
    if (!ok(Wm, 3)) return { n: 3, W: Wm };
    let lo = W0, hi = Wm; for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (ok(mid, 3)) hi = mid; else lo = mid; }
    return { n: 3, W: hi };
  }
  // (a level's way, facing f; the speed off the bat at the charge cS - the hit's and the other ways drawn)
  const lift = a => a + BLS.lift * Math.cos(a * D2R), shotTh0 = () => lift(Rock.actor.swing.SWING.aim.fwd);
  const shotDir = (k, f) => { const a = (shotTh0() + k * BLS.shotStep) * D2R; return [f * Math.cos(a), -Math.sin(a)]; };
  const shotV = (d, cS, vHer, vPod) => Rock.ball.exit(Math.max(0, (BAT_V[0] + (BAT_V[1] - BAT_V[0]) * (cS || 0)) * SWG.speed + vHer * d[0]), Math.round(vPod), BLS.q);
  function shot(plan, fr, hit, c, vHer, vPod, lv) {
    const f = faceOf(fr), th0 = shotTh0();
    const th = lift(plan.frame) + clampN(wrapA(angAbout([hit[0], hit[1], 0], c, f) - planAng(plan, fr)), -MEET.lean, MEET.lean);
    const kt = (th - th0) / BLS.shotStep, k = lv != null ? lv : clampN(TIM.discrete ? Math.round(kt) : kt, SHOTS[0], SHOTS[SHOTS.length - 1]), d = shotDir(k, f);
    return { d, k, v: shotV(d, plan.cS, vHer, vPod) };
  }
  // the strike hits from its weight on (its bat drawn within a few cm of the plan's)
  const HIT_W = 0.9;
  // B: from the top of the Crawler's body to a point ahead of her at the height set (where she will be T s later)
  function throwBall() {
    const cp = CRA.state.pose, a = -cp.pitch, oy = crRide() - crH() - 2, from = [cp.pos[0] - Math.sin(a) * oy, cp.pos[1] + Math.cos(a) * oy];
    const face = player.face < 0 ? -1 : 1, T = BLS.T, to = [player.x + face * BLS.ahead * 25 + player.vx * T, player.y - BLS.high * 25];
    const dist = Math.hypot(to[0] - from[0], to[1] - from[1]) / 25;
    if (dist > BLS.maxDist) { BALLMSG = { t: ACT.simT, text: 'the Crawler is too far: ' + dist.toFixed(1) + ' m (max ' + BLS.maxDist + ' m)' }; return; }
    const P = ballP(), v = Rock.ball.pitch(from, to, T, P.g), b = Rock.ball.create(from[0], from[1], v[0], v[1]);
    // (thrown tumbling, 1 turn a second toward her [D])
    Object.assign(b, { rx: b.x, ry: b.y, rrot: 0, w: (v[0] < 0 ? -1 : 1) * 6.3, kind: 'pitch', path: Rock.ball.path(b, 8, STEP, solidAt, P, 2), pathT0: 0 });
    BALLS.push(b); while (BALLS.length > 12) BALLS.shift();
  }
  function ballsStep(dt) {
    const P = ballP();
    for (const b of BALLS) { b.px = b.x; b.py = b.y; b.pvx = b.vx; b.pvy = b.vy; b.prot = b.rot || 0; Rock.ball.step(b, dt, solidAt, P); if (b.rest) b.restT = (b.restT || 0) + dt; }
    for (let i = BALLS.length - 1; i >= 0; i--) { const b = BALLS[i]; if ((b.restT || 0) > 4 || b.x < -100 || b.x > W + 100 || b.y > H + 100 || b.t > 30) BALLS.splice(i, 1); }
  }
  // the body's frame for the strike's plan (swing.planBat): moved by d, going at v (u/s; the plan adds v t)
  const batFrame = (fr, d, v) => Object.assign({}, fr, { v: [v[0], v[1], 0], C0: [fr.C0[0] + d[0], fr.C0[1] + d[1], fr.C0[2]] });
  // where something stepped at the fixed steps is drawn u steps after the state before its last (the frame's
  // interpolation: drawn at a between the last two) - its states [x, y, vx, vy] from those two on, the rest made by more();
  // before them (u < 0, the meet's way back) flown back from the first under a downward acceleration g (u/s^2)
  function ahead(s0, s1, more, g) {
    const tr = [s0, s1];
    return u => {
      if (u < 0) { const t = u * STEP, a = g || 0; return [s0[0] + s0[2] * t, s0[1] + s0[3] * t + a * t * t / 2, s0[2], s0[3] + a * t]; }
      while (tr.length < u + 2) tr.push(more()); const i = Math.floor(u), f = u - i, A = tr[i], B = tr[i + 1]; return A.map((q, n) => q + (B[n] - q) * f); };
  }
  // THE LOOK-AHEAD (made when first asked, kept while no physics step runs and the keys stay - slowed down most frames
  // have none): she and each pod where the game will draw them u physics steps after the state before the last (the
  // frame's interpolation: player.ra, LA.a0), [x, y, vx, vy] - her physics on a copy of her, the keys as they are (a
  // jump's curve, a landing); the pods stepped as ballsStep steps them
  let STEPN = 0, LA = null;
  const keySig = () => Object.keys(HK).map(k => HK[k] ? 1 : 0).join('') + (player.buf > 0 ? 'b' : '');
  function lookAhead() {
    const sig = keySig();
    if (LA && LA.n === STEPN && LA.sig === sig) { LA.a0 = player.ra || 0; return LA; }
    const pl = player, P = ballP(), tr = new Map(), me = Object.assign({}, pl, { jc: pl.jc && Object.assign({}, pl.jc), slide: pl.slide && Object.assign({}, pl.slide) });
    const her = ahead([pl.px, pl.py, pl.pvx != null ? pl.pvx : pl.vx, pl.pvy != null ? pl.pvy : pl.vy], [pl.x, pl.y, pl.vx, pl.vy], () => { step(STEP, me); return [me.x, me.y, me.vx, me.vy]; });
    const ball = b0 => { let t = tr.get(b0);
      if (!t) { const c = Object.assign({}, b0); t = ahead([b0.px, b0.py, b0.pvx != null ? b0.pvx : b0.vx, b0.pvy != null ? b0.pvy : b0.vy], [b0.x, b0.y, b0.vx, b0.vy], () => { Rock.ball.step(c, STEP, solidAt, P); return [c.x, c.y, c.vx, c.vy]; }, P.g); tr.set(b0, t); }
      return t; };
    return (LA = { n: STEPN, sig, a0: pl.ra || 0, her, ball });
  }
  // THE MEET (the user, 2026-12-16: "the ball must be hittable as soon as it is in reach, not only in the ideal place;
  // above it the hit goes up, below it down - continuously"): with a pod in reach the swing meets it - where and when.
  // The strike is the one the next frames would start (a release winding up, a tap with the swing out:
  // swing.releasePlan); the pod and she where the game will have them (lookAhead). When (the user, 2026-12-17: through
  // the pod's whole fall at least three of the shots, not one): the pod's way through her reach - the first stretch of
  // it in front of her, from MEET.past s before the plan's contact to MEET.look after it, within MEET.in u inside and
  // MEET.out u outside of the reach: her shoulders' distance to the centre of percussion at contact for the aim that
  // meets it at that angle (the reach's envelope: MEET.env aims across the aims), and no higher or lower than the
  // highest and the lowest aim's contact (MEET.edge deg more); ended at a bounce; gaps of under MEET.gap s bridged), not
  // over before the earliest contact - is met over the whole window of releases that reach it: from the
  // one whose strike waits all of the wait (inp.wait, THE TIMING's) for its start to the one that reaches its end at
  // once. Across that window the meeting slides along the way and the wait shrinks to none, so a release's place in
  // it (u: 0 the earliest .. 1 the latest) is where on its way the pod is met - and the shot's level (lv: the window
  // split into n LEVELS, the first the highest, the last the lowest - a falling pod met above the ideal place up, below
  // it down; n kept for the pod from its first whole way through her reach: one measured a frame longer or shorter
  // would move every edge). No such stretch: as far from
  // her shoulders as the centre of percussion at contact, in front (or behind, faded out), else its nearest to that;
  // the level then the hit's own way. Where: the aim whose centre of percussion is at the pod's angle about her
  // shoulders then, as drawn - found by a few steps from the last frame's (each the angle it missed by), within the
  // aims (on the ground no lower than the ground's). Faded in by how far the pod is from that place when the wait runs
  // out (near .. near + fade u) and out behind her (back: deg from her facing); the keys' aim where no pod is. The
  // aim's spring (SWING.aim.tau) carries it to the bat: no jumps [D]. st: the swing's state before the update asked
  // about; fr: the body's frame made with her drawn at R0; t0: that update's time from this frame's (s; 0 this one's);
  // o: { keep: the game's own (its answer the next frame's first guess), memo: a prediction's (a Map of them), its:
  // the steps (MEET.its), aim: the aim alone (no wait, no level), reach: the envelope to use (the game's: ACT.reach) }
  const MEET = { near: 8, fade: 24, back: [100, 130], lean: 25, its: 3, look: 0.9, past: 0.6, in: 11, out: 5, gap: 0.12, env: 7, edge: 5 };
  const levelOf = (u, n) => u == null ? null : LEVELS[n][Math.min(n - 1, Math.floor(u * n))];
  // (the level a release's place u gives - continuous aiming: from the window's highest at u 0 to its lowest at 1,
  // evenly; discrete aiming: levelOf, a whole level each 1/n of the window)
  const levelAt = (u, n) => u == null ? null : TIM.discrete ? levelOf(u, n) : LEVELS[n][0] + (LEVELS[n][n - 1] - LEVELS[n][0]) * clampN(u, 0, 1);
  function meetAim(st, keyAim, inp, h, fr, R0, t0, o) {
    const SW = Rock.actor.swing, A = SW.SWING.aim, none = { aim: keyAim, D: 0, k: 0 }, opt = o || {};
    if (!fr || !inp.allowed || (st.ph !== 'wind' && st.ph !== 'off') || !BALLS.length) return none;
    const LA = lookAhead(), f = faceOf(fr), lo = player.onGround ? A.groundDown : A.down, hi = A.up, wait0 = TIM.wait, gP = ballP().g;
    // the reach's envelope: for MEET.env aims from the lowest to the highest the angle of the centre of percussion at
    // contact about her shoulders and its distance from them, as drawn (the strike a release would start, her frame as
    // it is) - by angle; Rc(th) between them
    let env = opt.reach;
    if (!env) { env = [];
      for (let i = 0; i < MEET.env; i++) { const rp = SW.releasePlan(st, inp, h, lo + (hi - lo) * i / (MEET.env - 1));
        if (!rp) continue; const F0 = batFrame(fr, [0, 0], [0, 0]), cp = SW.planBat(rp.plan, (rp.plan.D || 0) + rp.plan.Tc, F0).cop, P0 = prj(cp), C = prj(F0.C0);
        env.push([angAbout(cp, F0.C0, f), Math.hypot(P0[0] - C[0], P0[1] - C[1])]); }
      env.sort((a, b) => a[0] - b[0]); }
    if (opt.keep) ACT.reach = env;
    if (!env.length) return none;
    const Rc = th => { if (th <= env[0][0]) return env[0][1]; for (let i = 1; i < env.length; i++) if (th <= env[i][0]) { const a = env[i - 1], b = env[i]; return a[1] + (b[1] - a[1]) * (th - a[0]) / (b[0] - a[0] || 1); } return env[env.length - 1][1]; };
    // a plan (its strike starting n updates on) against a pod's track -> the wait for the meeting (at most the swing's),
    // the pod's angle and the centre of percussion's about her shoulders there, how far the pod is from there at the
    // contact the wait gives, the release's place in the window (null: no way through her reach)
    const contact = (plan, n, track, W, dt0) => {
      const us = LA.a0 + (t0 + (dt0 || 0) + (n - 1) * h) / STEP, Tc = plan.Tc;
      const geo = T => { const u = us + T / STEP, q = LA.her(u), p = track(u), c = [fr.C0[0] + q[0] - R0[0], fr.C0[1] + q[1] - R0[1], fr.C0[2]], pc = prj(c);
        return { T, q, p, c, d: Math.hypot(p[0] - pc[0], p[1] - pc[1]) }; };
      const copAt = (g, D) => SW.planBat(Object.assign({}, plan, { D }), g.T, batFrame(fr, [g.q[0] - R0[0] - g.q[2] * g.T, g.q[1] - R0[1] - g.q[3] * g.T], [g.q[2], g.q[3]])).cop;
      const g0 = geo(Tc), pc0 = prj(g0.c), cp0 = prj(copAt(g0, 0)), R0c = Math.hypot(cp0[0] - pc0[0], cp0[1] - pc0[1]);
      const front = g => Math.abs(angAbout([g.p[0], g.p[1], 0], g.c, f)) < MEET.back[0];
      const result = (T, u, win, full) => { const g = geo(T), D = Math.min(T - Tc, W), ga = T - Tc > W ? geo(Tc + W) : g;
        return { D, u, win, full, Ta, Tb, Tc, thB: angAbout([g.p[0], g.p[1], 0], g.c, f), thC: angAbout(copAt(g, T - Tc), g.c, f), far: Math.hypot(ga.p[0] - g.p[0], ga.p[1] - g.p[1]) }; };
      // its way through her reach: how far inside it the pod is (game units; < 0 out of it), its edges where that
      // crosses 0 between two steps
      const inB = g => { const th = angAbout([g.p[0], g.p[1], 0], g.c, f), R = Rc(th), w = g.d * D2R;
        return Math.min(R + MEET.out - g.d, g.d - (R - MEET.in), (MEET.back[0] - Math.abs(th)) * w, (env[env.length - 1][0] + MEET.edge - th) * w, (th - env[0][0] + MEET.edge) * w); };
      const Ts = Tc - MEET.past, N = Math.ceil((MEET.past + MEET.look) / STEP);
      let Ta = null, Tb = null, Tx = null, Tl = null, pT = 0, pm = -1, pv = null;
      // (a stretch closed: the one met if not over before the earliest contact)
      const close = () => { if (Tx >= Tc) { Tb = Tx; return true; } Tl = Tx; Ta = Tx = null; return false; };
      for (let i = 0; i <= N; i++) {
        const T = Ts + i * STEP, g = geo(T), m = inB(g);
        // (a bounce since the last step: the stretch ends there, not bridged)
        const bnc = pv && Math.abs(g.p[2] - pv[2]) + Math.abs(g.p[3] - pv[3] - gP * STEP) > 20;
        if (bnc && Ta != null) { if (Tx == null) Tx = pT; if (close()) break; Ta = Tx = null; }
        const Tz = i && !bnc ? pT + STEP * pm / (pm - m) : T;
        if (m >= 0 && (pm < 0 || bnc)) { if (Ta == null) Ta = Tz; Tx = null; }
        else if (m < 0 && pm >= 0 && !bnc) Tx = Tz;
        if (Tx != null && Ta != null && (T - Tx > MEET.gap || i === N) && close()) break;
        pT = T; pm = m; pv = g.p;
      }
      // (still in it at the scan's end: the window cut short, not whole)
      let cut = false; if (Ta != null && Tb == null && pm >= 0) { Tb = Ts + N * STEP; cut = true; }
      if (Ta != null && Tb != null) { const uR = (Tc - Ta + W) / (Tb - Ta + W), u = clampN(uR, 0, 1); return Object.assign(result(Ta + u * (Tb - Ta), u, Tb - Ta + W, !cut), { uR }); }
      // (its way through her reach over just before the earliest contact: the latest of its window, at once)
      if (Tl != null && Tc - Tl < MEET.gap) return result(Tc, 1);
      // (none: as far from her shoulders as the centre of percussion at contact - coming in, or going out, in front;
      // nearer than that already, at once; else the first such time behind her; else its nearest to that)
      const gs = [g0]; let Tf = null, Tk = null;
      for (let i = 1; i * STEP <= MEET.look + 1e-9 && Tf == null; i++) {
        const a = gs[i - 1], b = geo(Tc + i * STEP); gs.push(b);
        if ((a.d - R0c) * (b.d - R0c) <= 0 && a.d !== b.d) { const T = a.T + (b.T - a.T) * (a.d - R0c) / (a.d - b.d);
          if (front(geo(T))) Tf = T; else if (Tk == null) Tk = T; }
      }
      let T = Tf;
      if (T == null && g0.d <= R0c && gs[1] && gs[1].d <= g0.d) T = Tc;
      if (T == null) T = Tk;
      if (T == null) { let bi = 0; for (let i = 1; i < gs.length; i++) if (Math.abs(gs[i].d - R0c) < Math.abs(gs[bi].d - R0c)) bi = i;
        T = gs[bi].T; const a = gs[bi - 1], b = gs[bi + 1];
        if (a && b) { const e = g => Math.abs(g.d - R0c), cv = e(a) - 2 * e(gs[bi]) + e(b); if (cv > 1e-9) T += clampN((e(a) - e(b)) / (2 * cv), -0.5, 0.5) * STEP; } }
      return result(T, null);
    };
    // a pod's window, winding up on (with the swing out pressed now): every 3 frames from now the strike a release then
    // would make - at the charge grown by then: a longer time to contact, another reach, so the window goes by at its own
    // pace (measured 0.8-1.2 x the pod's) - against the pod's way through her reach -> its profile, [t, Tc - Ta, Tc - Tb]
    // (s) while that release has a way to meet, to 1 s
    const winProfile = (st, inp, h, aim, track, W) => {
      const s1 = Object.assign({}, st), i1 = Object.assign({}, inp, { aim, held: true, D: 0 }), P = [];
      let t = 0; if (s1.ph === 'off') { s1.held = false; SW.update(s1, i1, h); t = h; }
      for (let j = 0; j * h < 1 && s1.ph === 'wind'; j++) {
        if (j % 3 === 0) { const r = SW.releasePlan(s1, i1, h, aim), q = r && contact(r.plan, r.n, track, W, t);
          if (q && q.uR != null) P.push([t, q.Tc - q.Ta, q.Tc - q.Tb]); else if (P.length) break; }
        SW.update(s1, i1, h); t += h;
      }
      return P;
    };
    let best = none;
    for (const b of BALLS) {
      if (b.rest || b.rolling) { if (opt.keep) b.meetA = null; continue; }
      const track = LA.ball(b);
      // (secant steps: the contact's angle turns 0.5-1.3 deg a degree of the aim)
      let al = clampN(opt.memo && opt.memo.has(b) ? opt.memo.get(b) : b.meetA != null ? b.meetA : st.aim, lo, hi), k = 0, a0 = null, c0 = null;
      for (let it = 0; it < (opt.its || MEET.its); it++) {
        const rp = SW.releasePlan(st, inp, h, al);
        // (a swing fading out strikes at its own aim: nothing to steer)
        if (!rp || Math.abs(rp.plan.frame - al) > 0.5) { k = 0; break; }
        const m = contact(rp.plan, rp.n, track, b.wLv != null ? b.wLv : wait0);
        k = (1 - smoothK((m.far - MEET.near) / MEET.fade)) * (1 - smoothK((Math.abs(m.thB) - MEET.back[0]) / (MEET.back[1] - MEET.back[0])));
        const sl = a0 != null && Math.abs(al - a0) > 0.05 ? clampN((m.thC - c0) / (al - a0), 0.3, 3) : 1;
        a0 = al; c0 = m.thC;
        al = clampN(al + wrapA(m.thB - m.thC) / sl, lo, hi);
      }
      if (opt.keep) b.meetA = al;
      if (opt.memo) opt.memo.set(b, al);
      if (k > best.k) best = { aim: keyAim + (al - keyAim) * k, D: 0, k, ball: b, lv: null };
    }
    // the wait for the strike the update would start - at the aim its spring will have then - and its level
    if (best.k > 0 && !opt.aim) { const rp = SW.releasePlan(st, Object.assign({}, inp, { aim: best.aim }), h);
      if (rp) { const b = best.ball, track = LA.ball(b);
        let m = contact(rp.plan, rp.n, track, b.wLv != null ? b.wLv : wait0);
        // (the levels and the pod's wait: planned on its first whole window - whichever asks first, the game or a
        // prediction - and kept till a hit: a window measured a frame longer would move every edge)
        if (b.nLv == null && m.full) { const P = winProfile(st, inp, h, best.aim, track, wait0), pass = m.Tb - m.Ta, L = planLevels(bandsFn(P, pass));
          b.nLv = L.n; b.wLv = L.W; TSTAT = { P: P.length > 1 ? P : null, pass }; timInfo();
          if (L.W !== wait0) m = contact(rp.plan, rp.n, track, L.W); }
        const n = b.nLv != null ? b.nLv : TIM.levels || 3;
        best.D = m.D * best.k; best.u = m.u; best.n = n; best.lv = levelAt(m.u, n); } }
    return best;
  }
  // this frame's hits: the plan's barrel (the drawn one within a few cm of it from HIT_W on) swept since the last frame
  // - the same strike's - against each pod's way since then; off the bat as shot sends it (the pod the strike's meet
  // met at the level it gave the strike)
  function ballsHit() {
    const st = ACT.swing, SW = Rock.actor.swing, fr = st.diag && st.diag.fr;
    if (st.ph === 'strike' && fr) {
      const F = batFrame(fr, [0, 0], [0, 0]), e1 = SW.planBat(st, st.t, F), e0 = ACT.batPrev && ACT.batPrev.n === ACT.strikeN ? ACT.batPrev.e : null;
      ACT.batPrev = { n: ACT.strikeN, e: e1 };
      if (e0 && e1.active && st.w >= HIT_W) {
        const P = ballP();
        for (const b of BALLS) {
          if (b.hitN === ACT.strikeN) continue;
          const h = sweepHit(e0, e1, [b.dx != null ? b.dx : b.rx, b.dy != null ? b.dy : b.ry], [b.rx, b.ry], ballRad());
          if (!h) continue;
          const lv = ACT.strikeLv && ACT.strikeLv.ball === b ? ACT.strikeLv.lv : null;
          const sh = shot(st, fr, h, fr.C0, (player.rvx || 0) / 25, Math.hypot(b.vx, b.vy) / 25, lv), v = sh.v, d = sh.d;
          Object.assign(b, { x: h[0], y: h[1], px: h[0], py: h[1], rx: h[0], ry: h[1], vx: d[0] * v * 25, vy: d[1] * v * 25, pvx: d[0] * v * 25, pvy: d[1] * v * 25, rolling: false, rest: false, restT: 0,
            hitN: ACT.strikeN, kind: 'hit', hitV: v, hitK: sh.k, hitAt: h, hitT: ACT.simT, w: spinOff(d, v), nLv: null, wLv: null });
          b.path = Rock.ball.path(b, 8, STEP, solidAt, P, 30); b.pathT0 = b.t; LA = null;
        }
      }
    } else ACT.batPrev = null;
    for (const b of BALLS) { b.dx = b.rx; b.dy = b.ry; }
  }
  // (off the bat it tumbles: the faster, the quicker - at most 5 turns a second, so it reads as a turn and not a blur [D])
  const spinOff = (d, v) => (d[0] < 0 ? -1 : 1) * Math.min(31, 2 * v);
  // where a strike the player could start on seeing this frame would send a pod - the earliest it would hit. THE
  // REACTION (the user, 2026-12-17: the player's reaction time to what is drawn, 200 ms by default - settable -; the
  // aim and the way off the bat drawn that long before they happen): the key as it is for the lead (THE TIMING: the
  // reaction and the system's delay) of the player's time (x the rate: slowed down, less of the game's) - the wind-up
  // held on, its charge growing -, then
  // winding up a release, with the swing out a tap (pressed, released the frame after) when a pod is near. As the game
  // will take it: those frames (as long as this one) on a copy of the state, each with the meet the game will ask for
  // then (its aim; at the release its wait and its level - the frames before one step of the aim from the frame
  // before's); from the strike's start frame by frame (update on the copy: its time, its weight) the plan's barrel
  // swept against the pod where it will be drawn, as ballsHit tests them - she and the pods where the game will have
  // them (lookAhead). Continuous aiming: the way the level of the release's place (levelAt), its arrow drawn. Discrete
  // aiming: the way drawn the level of the release's place half a level earlier (TIM.mid): a reaction of the
  // lead to its showing lands in the middle of its releases - before the first's middle none lit yet (wait: a reaction
  // to the first way's first showing would land at the window's edge, half of them before it). With TIM.ghosts the
  // window's other ways from the same meeting, faint - sketches of their start (the user, 2026-12-17: much shorter,
  // to show which way each goes; GHOST, drawBalls): 0.6 s of each, to its first bounce
  let PMONO = null;
  function ballsPredict() {
    PRED = null; const M0 = PMONO; PMONO = null;
    const st = ACT.swing, SW = Rock.actor.swing, fr = st.diag && st.diag.fr, inp = ACT.swingIn, pl = player, R0 = [pl.rx, pl.ry];
    if ((st.ph !== 'wind' && st.ph !== 'off') || !fr || !inp || !inp.allowed || !BALLS.length) return;
    // (nR: the frames before the first that sees the key change - the first at or after the reaction time)
    const h = ACT.frameDt > 0 ? ACT.frameDt : STEP, nR = Math.max(0, Math.ceil(leadMs() / 1000 * rate / h - 1e-6) - 1);
    if (st.ph === 'off' && !(ACT.meet && ACT.meet.k > 0) && !BALLS.some(b => Math.hypot(b.rx - R0[0], b.ry - R0[1]) < 60 + Math.hypot(b.vx, b.vy) * nR * h)) return;
    const keys = st.ph === 'wind' ? Array(nR).fill(true).concat([false]) : Array(nR).fill(false).concat([true, false]), s = Object.assign({}, st), memo = new Map();
    let mtS = null, n0 = 0;
    for (let j = 0; j < keys.length; j++) {
      // (the whole meet where the update may strike: the release, or mode 'jump' reaching a full charge)
      const full = j === keys.length - 1 || (keys[j] && s.ph === 'wind' && (inp.mode || SW.SWING.mode) === 'jump' && s.c + h / Math.max(0.05, inp.charge || SW.SWING.charge) >= 1);
      const mt = meetAim(s, ACT.keyAim, inp, h, fr, R0, (j + 1) * h, full ? { memo } : { memo, its: 1, aim: true, reach: ACT.reach });
      if (keys[j] && s.ph === 'off') s.held = false;
      SW.update(s, Object.assign({}, inp, { held: keys[j], aim: mt.aim, D: mt.D }), h);
      // (mode 'jump': at a full charge it strikes by itself, maybe before the release)
      if (s.ph === 'strike') { mtS = mt; n0 = j + 1; break; }
    }
    if (s.ph !== 'strike') return;
    const LA = lookAhead(), P = ballP(), rad = ballRad(), plan = Object.assign({}, s), uOf = n => LA.a0 + n * h / STEP;
    // the frame n frames on, the strike (n - n0) h s in
    const frameAt = n => { const q = LA.her(uOf(n)), t = (n - n0) * h; return batFrame(fr, [q[0] - R0[0] - q[2] * t, q[1] - R0[1] - q[3] * t], [q[2], q[3]]); };
    // (on the ground the strike's first frame shortens its follow-through as pose will: from the body's frame then)
    if (pl.onGround && (st.airK || 0) < 0.5) SW.groundPlan(plan, frameAt(n0), LA.her(uOf(n0))[1], PROJ);
    const seq = [], sq = Object.assign({}, plan), inq = Object.assign({}, inp, { held: false });
    seq[n0] = { t: 0, w: plan.w, F: frameAt(n0) };
    for (let n = n0 + 1; n < n0 + 600; n++) { SW.update(sq, inq, h); if (sq.ph !== 'strike') break; seq[n] = { t: sq.t, w: sq.w, F: frameAt(n) }; }
    for (const b0 of BALLS) {
      const at = LA.ball(b0);
      let e0 = SW.planBat(plan, 0, seq[n0].F), p0 = at(uOf(n0));
      for (let n = n0 + 1; seq[n]; n++) {
        const S1 = seq[n], e1 = SW.planBat(plan, S1.t, S1.F), p1 = at(uOf(n));
        const hit = e1.active && S1.w >= HIT_W ? sweepHit(e0, e1, p0, p1, rad) : null;
        if (hit) {
          if (!PRED || S1.t < PRED.t) {
            // (uS: the place drawn - with TIM.mid half a level before the release's; the window's u moves evenly with
            // the release's time. The way lit never steps back within a window - the place jitters by ~0.01 between
            // the physics' steps: slowed down, a frame's flicker at an edge -, lit it stays lit)
            const met = mtS.k > 0 && mtS.ball === b0 && mtS.u != null, dis = TIM.discrete, uS = met ? mtS.u - (dis && TIM.mid ? 0.5 / mtS.n : 0) : null, M = M0;
            const same = met && M && M.ball === b0 && M.n === mtS.n && M.tap === (st.ph === 'off'), j = met && dis ? Math.max(same ? M.j : 0, Math.min(mtS.n - 1, Math.floor(clampN(uS, 0, 1) * mtS.n))) : null;
            const lv = met ? (dis ? LEVELS[mtS.n][j] : levelAt(mtS.u, mtS.n)) : null, c = V3add(S1.F.C0, [S1.F.v[0] * S1.t, S1.F.v[1] * S1.t, 0]), vHer = S1.F.v[0] / 25, vPod = Math.hypot(p1[2], p1[3]) / 25;
            const sh = shot(plan, fr, hit, c, vHer, vPod, lv), v = sh.v, d = sh.d, nb = Rock.ball.create(hit[0], hit[1], d[0] * v * 25, d[1] * v * 25);
            PRED = { at: hit, t: S1.t, v, d, k: sh.k, u: met ? mtS.u : null, uS, dim: dis && met && uS < 0 && !same, n: met ? mtS.n : null, ball: b0, f: faceOf(fr), cS: plan.cS, vHer, vPod, D: plan.D, tap: st.ph === 'off', lead: n0 * h,
              path: dis ? Rock.ball.path(nb, 8, STEP, solidAt, P, 30) : null };
          }
          break;
        }
        e0 = e1; p0 = p1;
      }
    }
    // (discrete aiming's: the way lit kept within a window, the other ways' sketches, the click)
    if (!TIM.discrete) return;
    PMONO = PRED && PRED.n != null && !PRED.dim ? { ball: PRED.ball, n: PRED.n, tap: PRED.tap, j: LEVELS[PRED.n].indexOf(PRED.k) } : null;
    if (PRED && PRED.n > 1 && TIM.ghosts) PRED.ghosts = LEVELS[PRED.n].filter(k => PRED.dim || k !== PRED.k).map(k => { const d = shotDir(k, PRED.f), v = shotV(d, PRED.cS, PRED.vHer, PRED.vPod);
      return { k, path: Rock.ball.path(Rock.ball.create(PRED.at[0], PRED.at[1], d[0] * v * 25, d[1] * v * 25), 0.6, STEP, solidAt, P, 1) }; });
    tickOn(PRED);
  }
  // THE CLICK (TIM.click): a tick as the way drawn changes - for the pod the meet aims at, not at its first showing;
  // the higher the way, the higher the tick (tapping to tones is steadier than to flashes, Hove et al. 2012 [M]); none
  // within 40 ms of the last (a level a frame at an edge)
  let AUD = null; const TICK = { ball: null, k: null, n: 0, t: -1e9 };
  function tickOn(pr) {
    if (!pr || pr.n == null) return;
    if (pr.dim) { TICK.ball = pr.ball; TICK.k = null; return; }
    if (pr.ball === TICK.ball && pr.k !== TICK.k && TIM.click && performance.now() - TICK.t > 40) { TICK.n++; TICK.t = performance.now(); beep(pr.k); }
    TICK.ball = pr.ball; TICK.k = pr.k;
  }
  function beep(k) {
    try { AUD = AUD || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    if (AUD.state === 'suspended') AUD.resume();
    const o = AUD.createOscillator(), g = AUD.createGain(), t = AUD.currentTime;
    o.frequency.value = 880 * Math.pow(2, k / 4); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g); g.connect(AUD.destination); o.start(t); o.stop(t + 0.06);
  }
  const V3add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  function climbRate(p) {
    const u = p.cbase / 25, cy = ClimbRhythm.cycle(u, PL.climb / 25, p.croom), kA = p.ckA || 0;
    const vp = Math.min(3, u * Math.cos(p.climb.ang * Math.PI / 180) / Math.cos(Math.min(70, p.cang || 0) * Math.PI / 180));
    const g = Rock.actor.motion.gaitCycle(ACT.rig || (ACT.rig = Rock.actor.rig.build(Rock.actor.rig.DEFAULT)), vp);
    const duty = g.duty + (ClimbRhythm.params.duty - g.duty) * kA;
    let f = (1 - kA) * g.f + kA * cy.f, Lc = f > 1e-6 ? vp * 100 / f : 1 / ((1 - kA) / g.Lc + kA / cy.Lc);
    // (and the walk's steps too no longer than the leg's room - at the slope's foot it shrinks: walked on, the step
    // landed at the top of the leg's reach, 51 cm up the slope, and the next beside it - a squat on the heels)
    // (from the slope's foot on: over the first third of kA - on the level the room's search stops at 80 cm, and the walk's
    // steps cut to it at the hand-over were 14 % quicker in a frame)
    if (p.croom != null && kA > 0) { const dS = duty + (ClimbRhythm.ahead(0, duty) - duty) * kA, Lr = Math.max(15, p.croom - 16) / Math.max(0.05, dS);
      if (Lr < Lc) { Lc += (Lr - Lc) * smoothK(kA / 0.3); f = vp * 100 / Lc; } }
    return { u, kA, Lc, f, duty };
  }
  function climbCyc(p) {
    if (!p.climb || p.cbase == null) return null;
    const c = climbRate(p), kA = c.kA, phi = p.rcphi != null ? p.rcphi : p.cphi;
    const ahead = (a, dp) => dp + (ClimbRhythm.ahead(a, dp) - dp) * kA;
    const phaseAt = s => { let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (ahead(0, m) < s) lo = m; else hi = m; } return (lo + hi) / 2; };
    return { phi: phi - Math.floor(phi), Lc: c.Lc, f: c.f, v: c.u, duty: c.duty, kA, ahead, phaseAt, push: q => ClimbRhythm.push(q) * kA };
  }
  function animate(dt) {   // dt: simulated seconds since the last frame
    const p = player, x = p.rx, y = p.ry, vxA = p.rvx != null ? p.rvx : p.vx, vyA = p.rvy != null ? p.rvy : p.vy;
    const R = Rock.actor.rig, M = Rock.actor.motion, rig = ACT.rig || (ACT.rig = R.build(R.DEFAULT));
    // (climbing she faces up the slope, also going down it)
    if (p.climb) ACT.climbSide = p.climb.side;
    // (sliding she faces down the slope, also braking against it)
    if (p.slide) ACT.slideSide = p.slide.side;
    const target = (ACT.mode === 'climb' || (p.climb && p.onGround) ? ACT.climbSide : ACT.mode === 'slide' ? ACT.slideSide : p.face) < 0 ? -180 : 0;
    ACT.simT += dt;
    // (not in a roll: it goes on the way it started. Off the ground - in the air, on a wall - a critically damped spring:
    // the turn speeds up and slows down, a reversal mid-turn does not flip the arms' speed in one frame; on the ground the
    // quicker first-order follow)
    // (nor in the aerial off a wall: its twist turns her - ACT.yaw follows it, below)
    if (ACT.mode !== 'roll' && !(ACT.mode === 'cart' && ACT.cart.back)) {
      const y0 = ACT.yaw;
      if (ACT.mode === 'air' || ACT.mode === 'wall' || ACT.mode === 'cart') {
        const w = 16, n = Math.ceil(dt / 0.01), h = dt / n; let v = ACT.yawV || 0;
        // (and at most 15000 deg/s^2: a reversal mid-turn brakes and comes back instead of whipping the arms)
        for (let i = 0; i < n; i++) { v += Math.max(-15000, Math.min(15000, w * w * (target - ACT.yaw) - 2 * w * v)) * h; ACT.yaw += v * h; }
      }
      else ACT.yaw += (target - y0) * (1 - Math.exp(-dt / 0.05));
      if (Math.abs(target - ACT.yaw) < 0.5 && Math.abs(ACT.yawV || 0) < 30) ACT.yaw = target;
      ACT.yawV = dt > 0 ? (ACT.yaw - y0) / dt : 0;
    }
    // (the speed she moves at: pressing into a wall the physics' speed goes up each step and to 0 at the wall - the gait
    // and the idle took turns every frame; what she covered over the frame is no more than that. Covered as drawn - the
    // box between its last two steps: slowed down (1/4, 1/10) most frames have no physics step, and the box's own
    // position stood still in them - the gait and the idle took turns again)
    const moved = ACT.px != null && dt > 0 ? Math.abs(x - ACT.px) / dt : Math.abs(vxA); ACT.px = x;
    const sp = Math.min(Math.abs(vxA), moved * 1.1 + 2), rec = M.IDLE.recovery;
    ACT.exertion = sp > rec.runSpeed * PL.run ? Math.min(1, ACT.exertion + dt / rec.rise) : ACT.exertion * Math.exp(-dt / rec.tau);
    // the stop: the speed of the last ~0.15 s (the physics stops in ~0.1 s) sets the absorption (M.brakeAt), which
    // carries into a gait that starts again during it (a turn-around)
    // (it starts with the deceleration, so the gait already lowers the pelvis when the stop hands over to the idle)
    const vPrev = ACT.vRecent || 0;
    ACT.vRecent = Math.max(sp, vPrev * Math.exp(-dt / 0.15));
    if (!ACT.brake && ACT.mode === 'gait' && p.onGround && sp < vPrev - 30 && M.brakeAt(0.01, vPrev * 0.04)) ACT.brake = { t: 0, v: vPrev * 0.04, k: null };
    if (ACT.brake) { ACT.brake.t += dt; ACT.brake.k = M.brakeAt(ACT.brake.t, ACT.brake.v); if (!ACT.brake.k) ACT.brake = null; }
    // the landing's absorption (M.landAt), on top of a stop's
    if (ACT.absorb) { ACT.absorb.t += dt; ACT.absorb.k = M.landAt(ACT.absorb.t, ACT.absorb.L); if (!ACT.absorb.k) ACT.absorb = null; }
    const sumBrake = () => { const offs = [ACT.brake && ACT.brake.k, ACT.absorb && ACT.absorb.k].filter(Boolean);
      return offs.length ? offs.reduce((a, k) => ({ drop: a.drop + k.drop, back: a.back + k.back, lean: a.lean + k.lean }), { drop: 0, back: 0, lean: 0 }) : null; };
    let brake = sumBrake();
    M.CROUCH.depth = crouchDepth(PL.crouchH);
    // crouching (M.CROUCH): k follows the physics' crouch through a critically damped spring (~0.3 s to settle), into
    // the idle and the gait (other generators leave it out; it eases back up with the box off the ground)
    { const r = Rock.actor.math.spring(ACT.crouchK || 0, ACT.crouchV || 0, p.crouch ? 1 : 0, 16, 1, dt); ACT.crouchK = Math.max(0, Math.min(1, r[0])); ACT.crouchV = r[1]; }
    const opts = { cheat: ACT.cheat }, stand = R.POSES.stand, gin = { x, y, vx: vxA, dt, yaw: ACT.yaw, cheat: ACT.cheat, base: stand, ground: groundAt, brake, stepDown: PL.step + 1, gripK: ACT.gripK || 0, crouch: ACT.crouchK };
    const tplFeet = () => { const rt = R.fk(rig, R.ground(rig, { j: stand, yaw: ACT.yaw }, x, y, opts), opts), out = {};
      for (const s of ['R', 'L']) { const a = rt.by['shank_' + s].e, gs = [rt.points['heel_' + s][0], rt.points['ball_' + s][0]].map(px => groundAt(px, y)).filter(g => g != null);
        out[s] = gs.length ? [a[0], a[1] + Math.min(...gs) - y, a[2]] : a; }
      return out; };
    // the feet where the air pose put them (it was drawn at last frame's box: moved with the box), on the ground below
    const landedFeet = () => { const tf = tplFeet(), ra = R.fk(rig, ACT.lastPose, opts), dir = p.face < 0 ? -1 : 1, out = {};
      for (const s of ['R', 'L']) { const a0 = ra.by['shank_' + s].e, a = [a0[0] + x - ACT.lastX, a0[1], a0[2]], dh = tf[s][1] - (groundAt(tf[s][0], y) != null ? groundAt(tf[s][0], y) : y);
        const gs = [a[0] - dir * 6 * rig.S, a[0] + dir * 12 * rig.S].map(px => groundAt(px, y)).filter(g => g != null);
        out[s] = gs.length && Math.abs(a[0] - x) < 30 * rig.S ? [a[0], Math.min(...gs) + dh, a[2]] : tf[s]; }
      return out; };
    // THE HAND-OVER between generators (a stop: gait -> idle; a landing: air -> idle or gait): the new one starts with the
    // pelvis where the old one left it (relative to the box), the difference fading in ~0.12 s (ACT.carry: cm lower,
    // cm back) - they place the pelvis differently: up to 8 cm in a stop, 7 cm back in the air (the legs reach forward)
    const dirF = p.face < 0 ? -1 : 1;
    // (up: also a pelvis that was higher - a landing: the air pose's legs reach for the ground, the gait's touchdown is
    // lower, 7-12 cm in one frame)
    const carryOf = (p0, up) => { if (!ACT.lastPose || ACT.lastX == null) return null;
      const dx = (ACT.lastPose.root[0] - ACT.lastX) - (p0.root[0] - x), dy = (ACT.lastPose.root[1] - ACT.lastY) - (p0.root[1] - y);
      const c = { dy: up ? dy / rig.S : Math.max(0, dy / rig.S), back: -dx * dirF / rig.S, t: 0 }; return Math.abs(c.dy) + Math.abs(c.back) > 0.5 ? c : null; };
    // (c.T: over T s on the hand-over blend's curve instead - ACT.ubBlend's legs with it)
    const withCarry = b => { const c = ACT.carry, k = c ? (c.T ? 1 - smoothK(c.t / c.T) : Math.exp(-c.t / 0.12)) : 0;
      return c && k > 1e-3 ? { drop: (b ? b.drop : 0) + c.dy * k, back: (b ? b.back : 0) + c.back * k, lean: b ? b.lean : 0 } : b; };
    // ground <-> air: a jump at once, a fall off a ledge after 0.06 s (not every bump in the floor)
    ACT.offT = p.onGround ? 0 : (ACT.offT || 0) + dt;
    // the wall: the slide while the physics slides; off it by a wall jump (a take-off), letting go (a fall) or the ground
    const wallJumped = p.wallJumps !== ACT.wallJumps;
    ACT.wallJumps = p.wallJumps;
    // (a wall across too near for the aerial's turn - a chimney: the plain take-off, turning to face it)
    if (p.cartNew && p.cartNew.back && p.cartNew.wallT != null && p.cartNew.wallT < M.CART.tFlip) p.cartNew = null;
    if (p.sliding && !p.onGround && ACT.mode !== 'wall') {
      // (the legs and a turn left are the wall's own entry - M.wall's st.prev: blended here, a leg went through the wall)
      ACT.ubBlend = { from: ACT.lastPose, t: 0, ids: UPPER.slice(), mode: 'wall', T: 0.1 };
      ACT.mode = 'wall'; ACT.brake = null; ACT.absorb = null; ACT.carry = null; ACT.handover = false;
      for (const k in ACT.wall) delete ACT.wall[k];
      if (ACT.lastPose) { const sp = residualSpin(ACT.lastPose); ACT.wall.prev = { pose: ACT.lastPose, x: ACT.lastX, y: ACT.lastY, spin: sp, spinT: 0.08 + 0.12 * Math.abs(sp) / Math.PI }; }
      ACT.spinC = null;
    } else if (ACT.mode === 'wall' && !p.onGround && (wallJumped || !p.sliding) && !p.cartNew) {
      M.airStart(rig, ACT.air, { kind: wallJumped ? 'wall' : 'fall', prevPose: ACT.lastPose, prevX: ACT.lastX, prevY: ACT.lastY, run: 0 });
      ACT.mode = 'air'; ACT.jumps = p.jumps;
    } else if (ACT.mode === 'wall' && p.onGround) {
      // down the wall to the ground: the feet step off it onto their standing places
      const tf = tplFeet(), ra = R.fk(rig, ACT.lastPose, opts), se = {};
      ['R', 'L'].forEach((s, i) => { se[s] = { from: ra.by['shank_' + s].e.slice(), t: -i * 0.06, dur: 0.2 }; });
      ACT.ubBlend = { from: ACT.lastPose, t: 0, ids: UPPER.slice(), mode: 'idle', T: 0.15 };
      ACT.mode = 'idle'; ACT.anchors = tf; ACT.settle = se; ACT.handover = true;
    }
    if (ACT.mode === 'air' && wallJumped && !p.cartNew) M.airStart(rig, ACT.air, { kind: 'wall', prevPose: ACT.lastPose, prevX: ACT.lastX, prevY: ACT.lastY, run: 0 });
    // OFF A SLOPE AT SPEED (the physics' p.slopeOff, the user 2026-12-14): she tucks into a roll at once - in the air it
    // follows the box (M.roll on the ground lifted to the box) - and rolls on down the slope (ACT.rollChain)
    if (p.slopeOff) {
      p.slopeOff = false;
      if (ACT.mode === 'gait' || ACT.mode === 'idle' || ACT.mode === 'slide') {
        M.rollStart(rig, ACT.roll, { prevPose: ACT.lastPose, prevX: ACT.lastX, prevY: ACT.lastY, tEnter: 0.18 });
        ACT.mode = 'roll'; ACT.rollChain = true; ACT.brake = null; ACT.absorb = null; ACT.carry = null; ACT.handover = false;
        ACT.anchors = null; ACT.settle = null; ACT.ubBlend = null;
      }
    }
    const slopeRoll = ACT.mode === 'roll' && ACT.rollChain && !ACT.roll.done;
    // THE FRONT AERIAL (the physics' p.cartNew: key C, a wall jump): from any generator on the ground or the wall
    if (p.cartNew) {
      M.cartStart(rig, ACT.cart, { prevPose: ACT.lastPose, prevX: ACT.lastX, prevY: ACT.lastY, dir: p.cartNew.dir, back: p.cartNew.back, wallT: p.cartNew.wallT, yaw: ACT.yaw });
      p.cartNew = null;
      ACT.mode = 'cart'; ACT.brake = null; ACT.absorb = null; ACT.carry = null; ACT.handover = false; ACT.anchors = null; ACT.settle = null;
      ACT.ubBlend = null; ACT.rollChain = false;
    } else if (ACT.mode === 'cart' && ACT.cart.done) {
      // (it ends on the kick foot's landing: as a jump's - the gait's landing start on that foot, the other leg swinging
      // on from the angles it has, the legs absorbing the impact; the turn left goes on round below - ACT.spinC)
      const cf = ACT.cart.feet, moving = sp > 15;
      if (!p.onGround) { M.airStart(rig, ACT.air, { kind: 'fall', prevPose: ACT.lastPose, prevX: ACT.lastX, prevY: ACT.lastY, run: Math.min(1, sp / 125) }); ACT.mode = 'air';
        ACT.ubBlend = { from: ACT.lastPose, t: 0, ids: ['pelvis'].concat(UPPER, LEGS), mode: 'air', T: 0.15 }; }
      else {
        const L = M.landing(ACT.vyAir || 0, PL.grav, moving ? Math.min(1, sp / 125) : 0);
        ACT.absorb = { t: 0, L, k: M.landAt(0, L) };
        // (the kick foot lands under her, not ahead: half way through its stance - at its start the gait put the pelvis
        // 40 cm back, and the foot went with it)
        // (the lead leg's swing goes on from its knee drive: started from the lift-off it fell 26 cm in a frame)
        if (moving) { ACT.carry = carryOf(M.gaitStart(rig, ACT.gait, gin, cf, { pose: ACT.lastPose, foot: ACT.cart.kick, at: 0.5, swingU: 0.6 }), true); ACT.mode = 'gait'; }
        // (standing: the lead foot, up at its knee drive, steps down onto its place - set there at once, the thigh jumped,
        // 22 k m/s^2 at 1/4)
        else { const se = {}; se[ACT.cart.lead] = { from: cf[ACT.cart.lead].slice(), t: 0, dur: 0.22 };
          // (and the pelvis from the aerial's height, higher: as a landing into the gait - it dropped 10 cm in a frame)
          ACT.mode = 'idle'; ACT.anchors = landedFeet(); ACT.settle = se; ACT.handover = 'up'; }
        // (not the pelvis: it carries the legs - blended, the planted foot moved 34 cm; the aerial lands with the take-off's)
        ACT.ubBlend = { from: ACT.lastPose, t: 0, ids: UPPER.slice(), mode: ACT.mode, T: 0.18 };
      }
    }
    if (ACT.mode !== 'air' && ACT.mode !== 'wall' && ACT.mode !== 'cart' && !p.onGround && (p.vy < -60 || (ACT.offT > 0.06 && !slopeRoll))) {
      const F = ACT.gait.feet, dir = p.face < 0 ? -1 : 1;
      // (from a run the swing leg leads, the stance leg pushes off)
      const lead = ACT.mode !== 'gait' || !F ? null : F.R.stance && !F.L.stance ? 'L' : F.L.stance && !F.R.stance ? 'R' : (F.R.ankle[0] - F.L.ankle[0]) * dir > 0 ? 'R' : 'L';
      M.airStart(rig, ACT.air, { kind: p.vy < -60 ? 'jump' : 'fall', prevPose: ACT.lastPose, prevX: ACT.lastX, prevY: ACT.lastY, lead, run: Math.min(1, sp / 125) });
      // (off a climb or a slide: the whole body)
      if (ACT.mode === 'climb' || ACT.mode === 'slide') ACT.ubBlend = { from: ACT.lastPose, t: 0, ids: UPPER.concat(LEGS), mode: 'air', T: 0.18 };
      ACT.mode = 'air'; ACT.brake = null; ACT.absorb = null; ACT.carry = null; ACT.handover = false; ACT.jumps = p.jumps;
    } else if (ACT.mode === 'air' && p.onGround) {
      const L = M.landing(ACT.vyAir || 0, PL.grav, sp > 15 ? Math.min(1, sp / 125) : 0);
      // a big drop while moving forward: a roll (M.ROLL); else the legs absorb it
      if (L.h >= PL.rollH && sp >= M.ROLL.v * 25 && p.vx * dirF > 0) {
        M.rollStart(rig, ACT.roll, { prevPose: ACT.lastPose, prevX: ACT.lastX, prevY: ACT.lastY });
        ACT.mode = 'roll'; ACT.absorb = null; ACT.carry = null;
      } else {
        const feet = landedFeet();
        ACT.absorb = { t: 0, L, k: M.landAt(0, L) };
        if (sp > 15) { ACT.carry = carryOf(M.gaitStart(rig, ACT.gait, gin, feet, { pose: ACT.lastPose }), true); ACT.mode = 'gait'; }
        else { ACT.mode = 'idle'; ACT.anchors = feet; ACT.settle = null; ACT.handover = true; }
        // (the arms and the trunk from the air pose into the gait's swing or the stance: they jumped up to 15 cm)
        ACT.ubBlend = { from: ACT.lastPose, t: 0, ids: UPPER.slice(), mode: ACT.mode, T: 0.18 };
      }
    } else if (ACT.mode === 'roll' && ACT.roll.done && ACT.rollChain && p.onGround && p.slide && (p.slide.along || 0) >= PL.slideRoll) {
      // (rolling on down the slope: the next roll from this one's end)
      M.rollStart(rig, ACT.roll, { prevPose: ACT.lastPose, prevX: ACT.lastX, prevY: ACT.lastY, tEnter: 0.12 });
    } else if (ACT.mode === 'roll' && ACT.roll.done && p.onGround && p.slide) {
      // (slower on the slope: up out of the roll onto her heels)
      M.slideStart(rig, ACT.slide, { prevPose: ACT.lastPose, prevX: ACT.lastX, prevY: ACT.lastY, cheat: ACT.cheat });
      ACT.mode = 'slide'; ACT.rollChain = false; ACT.ubBlend = null; ACT.anchors = null; ACT.settle = null; ACT.handover = false;
    } else if (ACT.mode === 'roll' && ACT.roll.done) {
      ACT.rollChain = false;
      // out of the roll's crouch: its depth against the next generator's pelvis (the gait's, probed without offsets; the
      // standing one for the idle) rises like a landing's recovery (M.landAt, 0.35 s), with its trunk lean; what is left
      // goes as a hand-over; the upper body blends from the roll's in ACT.ubBlend's time
      const rf = ACT.roll.feet, lr = ACT.lastPose.root, moving = sp > 15;
      const nr = moving ? M.gaitStart(rig, ACT.gait, Object.assign({}, gin, { brake: null }), rf, { pose: ACT.lastPose, at: 0.5 }).root : R.ground(rig, { j: stand, yaw: ACT.yaw }, x, y, opts).root;
      const exitL = { tp: 0, drop: Math.max(0, ((lr[1] - ACT.lastY) - (nr[1] - y)) / rig.S), back: -((lr[0] - ACT.lastX) - (nr[0] - x)) * dirF / rig.S,
        lean: M.ROLL.keys[M.ROLL.keys.length - 1][2], knee: 0, rec: 0.35 };
      ACT.absorb = { t: 0, L: exitL, k: M.landAt(0, exitL) };
      gin.brake = brake = sumBrake();
      ACT.ubBlend = { from: ACT.lastPose, t: 0, ids: UPPER.slice(), mode: moving ? 'gait' : 'idle', T: 0.15 };
      if (moving) { ACT.carry = carryOf(M.gaitStart(rig, ACT.gait, gin, rf, { pose: ACT.lastPose, at: 0.5 })); ACT.mode = 'gait';
        // (and the leg the gait starts swinging: it is in the air, so it can blend without sliding)
        for (const s of ['R', 'L']) if (!ACT.gait.feet[s].stance) ACT.ubBlend.ids.push('thigh_' + s, 'shank_' + s, 'foot_' + s, 'toes_' + s); }
      else { const tf = tplFeet(), an = {};
        for (const s of ['R', 'L']) { const g = groundAt(rf[s][0], y); an[s] = [rf[s][0], (g != null ? g : y) + tf[s][1] - (groundAt(tf[s][0], y) != null ? groundAt(tf[s][0], y) : y), rf[s][2]]; }
        ACT.mode = 'idle'; ACT.anchors = an; ACT.settle = null; ACT.handover = true; }
    } else if (ACT.mode === 'air') {
      // a double jump (a salto); a jump in the coyote time after walking off a ledge (a take-off in the air)
      if (p.jumps === 2 && ACT.jumps !== 2) M.airDouble(ACT.air, true);
      else if (ACT.air.kind === 'fall' && p.vy < -60) M.airDouble(ACT.air, false);
      ACT.jumps = p.jumps;
    }
    let fromClimb = false;   // (off the climb into the gait this frame: not stopped the same frame, below)
    // THE CLIMB: on steep ground (the physics' p.climb) - M.slope, from any generator on the ground (it leans
    // into it from the last pose) once the slope is at her feet - on her feet alone once her hands are over its top
    // (climbTop) -; off it at its top or pressing down it
    // into the gait (from the climb's feet) or the idle (the feet stepping to their standing places); a jump: the air's
    // take-off below
    if (p.climb && p.onGround && ACT.mode !== 'climb' && ACT.mode !== 'roll' && ACT.mode !== 'air' && ACT.mode !== 'wall' && ACT.mode !== 'cart') {
      // (the climb goes on from the last pose itself: the trunk, the pelvis and the limbs over its first steps)
      M.slopeStart(rig, ACT.climb, { prevPose: ACT.lastPose, prevX: ACT.lastX, prevY: ACT.lastY, prev2: ACT.prev2, gait: ACT.mode === 'gait' ? ACT.gait : null, v: Math.abs(p.vx) / 25, cheat: ACT.cheat });
      // (the limbs' rhythm goes on from the gait's phase: the physics' clock takes it over - at its rate from this
      // frame, between the steps as the clock is read: set as the last step's and the next's, it stood still until the
      // next step - 5 frames at 1/10 - and the feet started with a jerk)
      { const ph = ACT.climb.phi || 0, fr = p.cbase != null ? climbRate(p).f : 0, a = p.ra || 0;
        p.pcphi = ph - fr * a * STEP; p.cphi = ph + fr * (1 - a) * STEP; p.rcphi = ph; }
      ACT.ubBlend = null;
      ACT.mode = 'climb'; ACT.brake = null; ACT.absorb = null; ACT.carry = null; ACT.handover = false; ACT.anchors = null; ACT.settle = null;
    } else if (ACT.mode === 'climb' && p.onGround && !p.climb && ACT.climb.feet) {
      // (moving: also holding a direction - climbing, the speed across is small, and over the top the rhythm's trough
      // was under 0.6 m/s: a frame of the idle, then the gait)
      const cf = ACT.climb.feet, moving = sp > 15 || HK.right !== HK.left;
      if (moving) fromClimb = true;
      ACT.ubBlend = { from: ACT.lastPose, t: 0, ids: UPPER.slice(), mode: moving ? 'gait' : 'idle', T: 0.2 };
      // (moving: the gait from the standing feet, the legs too blended from the climb's - its feet are down the slope,
      // out of the gait's reach)
      // (and the pelvis: on the slope it leans 13 deg; left out, the legs swung about the hips by 12 cm in a frame, seen
      // slowed down)
      // (from the climb's own feet: the one standing - the front one of two - goes on standing where it is, the other
      // goes on with its swing, or lifts off; none standing: one whose swing is over - over the top it waits for the
      // body -, else from the standing feet: a foot in mid-swing taken as standing, 13 cm above the ground, pulled the
      // pelvis 15 cm down in 10 ms)
      if (moving) { const cs = ACT.climb.f || {}, pl = ['R', 'L'].filter(s => cs[s] && (cs[s].stance || cs[s].u >= 0.999));
        const planted = pl.length === 2 ? ((cf.R[0] - cf.L[0]) * dirF > 0 ? 'R' : 'L') : pl[0];
        const oth = planted === 'R' ? 'L' : 'R';
        // (the climb ended in the walk's rhythm - over its top the ground under her is level again: kA -: the gait goes on
        // at its phase, the feet in the air with their swings, the others standing - when each swing is in the swing's
        // part of its cycle; a late one - waiting for the body - from the standing foot as below)
        const cp = ACT.climb.params || {}, phi = ACT.climb.phi, sw = {};
        for (const s of ['R', 'L']) if (cs[s] && !cs[s].stance) sw[s] = Math.min(0.99, cs[s].uE != null ? cs[s].uE : cs[s].u || 0);
        const inSwing = s => ((phi + (s === 'R' ? 0 : 0.5)) % 1) >= (cp.duty || 0.5) - 0.05;
        const byPhase = phi != null && Object.keys(sw).length < 2 && Object.keys(sw).every(inSwing);
        const g0 = byPhase ? M.gaitStart(rig, ACT.gait, gin, cf, { pose: ACT.lastPose, phase: phi, swing: sw })
          : planted ? M.gaitStart(rig, ACT.gait, gin, cf, { pose: ACT.lastPose, planted, swingU: cs[oth] && !cs[oth].stance ? cs[oth].u || 0 : 0 })
          : M.gaitStart(rig, ACT.gait, gin, tplFeet(), { pose: ACT.lastPose });
        ACT.carry = carryOf(g0, true); ACT.mode = 'gait'; ACT.ubBlend.ids = ['pelvis'].concat(UPPER, LEGS); }
      else { const tf = tplFeet(), se = {};
        ['R', 'L'].forEach((s, i) => { se[s] = { from: cf[s].slice(), t: -i * 0.08, dur: 0.22 }; });
        ACT.mode = 'idle'; ACT.anchors = tf; ACT.settle = se; ACT.handover = true; }
    }
    // THE SLIDE down steep ground (the physics' p.slide): from the gait or the idle (a landing on the slope: through them,
    // the same frame) on her heels - only too slow to leave the ground at its top (fast: the roll above);
    // off it where the slope ends into the gait (from the standing feet, the whole body blended) or the idle
    if (p.slide && p.onGround && (ACT.mode === 'gait' || ACT.mode === 'idle')) {
      M.slideStart(rig, ACT.slide, { prevPose: ACT.lastPose, prevX: ACT.lastX, prevY: ACT.lastY, cheat: ACT.cheat });
      ACT.mode = 'slide'; ACT.ubBlend = null; ACT.anchors = null; ACT.settle = null; ACT.handover = false;
      ACT.brake = null; ACT.absorb = null; ACT.carry = null;
    } else if (ACT.mode === 'slide' && p.onGround && !p.slide && ACT.slide.feet) {
      const sf = ACT.slide.feet, moving = sp > 15;
      ACT.ubBlend = { from: ACT.lastPose, t: 0, ids: UPPER.slice(), mode: moving ? 'gait' : 'idle', T: 0.2 };
      if (moving) { ACT.carry = carryOf(M.gaitStart(rig, ACT.gait, gin, tplFeet(), { pose: ACT.lastPose }), true); ACT.mode = 'gait'; ACT.ubBlend.ids = UPPER.concat(LEGS); }
      else { const tf = tplFeet(), se = {};
        ['R', 'L'].forEach((s, i) => { se[s] = { from: sf[s].slice(), t: -i * 0.08, dur: 0.22 }; });
        ACT.mode = 'idle'; ACT.anchors = tf; ACT.settle = se; ACT.handover = true; }
    }
    // idle <-> gait (0.6 m/s to start, below 0.3 m/s on the ground to stop); stopping: settling steps
    if (ACT.mode === 'idle' && p.onGround && sp > 15) {
      const feet0 = ACT.lastFeet || tplFeet();
      M.gaitStart(rig, ACT.gait, gin, feet0, ACT.lastPose ? { pose: ACT.lastPose, stand: true } : null); ACT.mode = 'gait'; ACT.anchors = null; ACT.settle = null;
      // (a hand-over blend into the idle still going - a landing, off it at once: it goes on into the gait; dropped, the
      // arms were the landing's again, 34 k m/s^2 at 1/4)
      if (ACT.ubBlend && ACT.ubBlend.mode === 'idle') ACT.ubBlend.mode = 'gait';
      // (crouched: the idle goes on beside the walk for B.T s, on its feet, as deep as the crouch is now, and the pose -
      // the pelvis too - fades from its into the walk's: the idle's pelvis is 17 cm back over the heels, its knees over
      // the toes and its heels up, the walk's its own way; the pelvis jumped 18 cm in a frame, the legs blended from the
      // last frame's - straight ones as she crouched while starting - pressed the feet 17 cm into the ground)
      else if (ACT.crouchK > 0.01 && ACT.lastPose) ACT.ubBlend = { from: ACT.lastPose, t: 0, ids: ['pelvis'].concat(UPPER, LEGS), mode: 'gait', T: 0.25, feet: true,
        live: { st: JSON.parse(JSON.stringify(ACT.idle || {})), anchors: { R: feet0.R.slice(), L: feet0.L.slice() } } };
    } else if (ACT.mode === 'gait' && p.onGround && sp < 7.5 && !fromClimb) {
      // (the feet from where they are drawn - the gait's legs may still be blending from the last generator's: off a
      // climb, the planned ankle was 26 cm from the drawn one, and the idle took it in one frame)
      const tf = tplFeet(), an = {}, se = {}, dur = 0.28, steps = [], ra = ACT.lastPose ? R.fk(rig, ACT.lastPose, opts) : null;
      const drawn = s => ra ? ra.by['shank_' + s].e.slice() : ACT.gait.feet[s].ankle.slice();
      for (const s of ['R', 'L']) { const f = ACT.gait.feet[s], a = drawn(s), off = Math.abs(a[0] - tf[s][0]);
        if (!f.stance || off > 5) steps.push({ s, air: !f.stance, off, a }); else an[s] = a; }
      steps.sort((a, b) => (b.air - a.air) || (b.off - a.off));
      steps.forEach((k, i) => { an[k.s] = tf[k.s]; se[k.s] = { from: k.a, t: -i * 0.6 * dur, dur }; });
      ACT.mode = 'idle'; ACT.anchors = an; ACT.settle = se; ACT.handover = true;
      // (the arm swing into the idle's hang)
      ACT.ubBlend = { from: ACT.lastPose, t: 0, ids: UPPER.slice(), mode: 'idle', T: 0.15 };
      // (crouched: the legs too, and the hand-over's pelvis on the same curve - the idle bends the knees over the toes and
      // lifts the heels, the walk its own way: a knee 17 cm in a frame; the pelvis's turn under the leaning trunk, the head
      // 5 cm in a frame)
      if (ACT.crouchK > 0.01) { ACT.ubBlend.ids = ['pelvis'].concat(ACT.ubBlend.ids, LEGS); ACT.ubBlend.T = 0.2; ACT.ubBlend.feet = true; ACT.handoverT = 0.2; }
    }
    let pose;
    if (ACT.mode === 'wall') {
      const side = p.wallSide || p.face, edge = x + side * PL.w / 2, surf = wallSurf(x, side, 8);
      pose = M.wall(rig, ACT.wall, { x, y, side, surf, edge, dt, yaw: ACT.yaw, cheat: ACT.cheat, base: stand, proj: PROJ });
      ACT.vyAir = p.vy;
    } else if (ACT.mode === 'climb') {
      pose = M.slope(rig, ACT.climb, { gripK: ACT.gripK || 0, x, y, side: ACT.climbSide || p.face, surface: (xx, yy) => surfaceSmooth(xx, yy, 60, 60), dt, yaw: ACT.yaw, top: !p.climb || climbTop(p), cyc: climbCyc(p),
        cheat: ACT.cheat, base: stand, proj: PROJ });
      ACT.lastFeet = ACT.climb.feet;
      // (the leg's room on this slope, for the physics' step length)
      { const rm = ACT.climb.params && ACT.climb.params.room; p.croomT = rm ? rm.hi - rm.lo : null; }
      // (and the walk in it, for the physics' rhythm)
      if (p.climb && ACT.climb.kA != null) { p.ckA = ACT.climb.kA; p.cang = ACT.climb.aP; }
    } else if (ACT.mode === 'slide') {
      pose = M.slide(rig, ACT.slide, { x, y, side: ACT.slideSide || p.face, surface: (xx, yy) => surfaceAt(xx, yy, 40, 40), v: sp / 25, dt, yaw: ACT.yaw,
        cheat: ACT.cheat, base: stand, proj: PROJ });
      ACT.lastFeet = ACT.slide.feet;
    } else if (ACT.mode === 'cart') {
      pose = M.cartwheel(rig, ACT.cart, { x, y, vx: vxA, vy: vyA, g: PL.grav, maxFall: PL.maxFall, dt, yaw: ACT.yaw, cheat: ACT.cheat, base: stand, ground: groundAt, hw: PL.w / 2 - 1, onGround: p.onGround, lag: p.y - y,
        wall: { side: ACT.cart.dir, surf: wallSurf(x, ACT.cart.dir, 40) }, wallBack: { side: -ACT.cart.dir, surf: wallSurf(x, -ACT.cart.dir, 24) } });
      ACT.lastFeet = ACT.cart.feet;
      if (!p.onGround) ACT.vyAir = p.vy;
      if (ACT.cart.back) { const y0 = ACT.yaw; ACT.yaw = ACT.cart.yaw; ACT.yawV = dt > 0 ? (ACT.yaw - y0) / dt : 0; }
    } else if (ACT.mode === 'roll') {
      // (in the air - off a slope -: the ground lifted to the box, so the roll goes with it)
      // (in the air - off a slope -: the ground no lower than the box's bottom, so the roll goes with the box; its feet
      // not set down until then)
      const gr = p.onGround ? groundAt : (xx, yn) => { const g = surfaceAt(xx, yn, 16, 160); return g == null ? y : Math.min(g, y); };
      pose = M.roll(rig, ACT.roll, { x, y, vx: vxA, dt, yaw: ACT.yaw, cheat: ACT.cheat, base: stand, ground: gr, air: !p.onGround });
      ACT.lastFeet = ACT.roll.feet;
    } else if (ACT.mode === 'air') {
      pose = M.air(rig, ACT.air, { x, y, vx: vxA, vy: vyA, g: PL.grav, maxFall: PL.maxFall, vyPath: p.jc ? () => JumpCurve.predictor(p.jc) : null, dt, yaw: ACT.yaw, cheat: ACT.cheat, base: stand, ground: groundAt, hw: PL.w / 2 - 1 });
      ACT.vyAir = p.vy;
    } else if (ACT.mode === 'gait') {
      if (ACT.carry) { ACT.carry.t += dt; if (ACT.carry.t > 0.8) ACT.carry = null; }
      const gc = Object.assign({}, gin, { brake: withCarry(brake) });
      // (a moment in the air - a bump, the first 0.06 s off a ledge: the gait goes on with the box - the feet with the
      // body, the ground where it was; held at its last place, the body stayed up to 0.6 m behind the box and then
      // jumped to it - the user, 2026-12-14)
      pose = M.gait(rig, ACT.gait, p.onGround ? gc : Object.assign(gc, { air: true }));
      ACT.lastFeet = { R: ACT.gait.feet.R.ankle, L: ACT.gait.feet.L.ankle };
    } else {
      if (ACT.settle) for (const s in ACT.settle) ACT.settle[s].t += dt;
      if (ACT.anchors && Math.abs((ACT.anchors.R[0] + ACT.anchors.L[0]) / 2 - x) > 12) { ACT.anchors = null; ACT.settle = null; }
      if (!ACT.anchors && p.onGround) ACT.anchors = tplFeet();
      const idleAt = b => M.idle(rig, ACT.simT, { yaw: ACT.yaw, x, y, exertion: ACT.exertion, state: ACT.idle, cheat: ACT.cheat, anchors: ACT.anchors, settle: ACT.settle, brake: b, crouch: ACT.crouchK });
      if (ACT.handover) { ACT.carry = carryOf(idleAt(brake), ACT.handover === 'up'); ACT.handover = false; if (ACT.carry && ACT.handoverT) ACT.carry.T = ACT.handoverT; ACT.handoverT = null; }
      else if (ACT.carry) { ACT.carry.t += dt; if (ACT.carry.t > 0.8) ACT.carry = null; }
      pose = idleAt(withCarry(brake));
      // (a foot still stepping to its anchor (ACT.settle): where it is drawn - the gait from it took the anchor, the
      // foot jumped 37 cm in a frame, off an aerial's landing)
      const stepping = ACT.settle && Object.keys(ACT.settle).some(s => ACT.settle[s].t < ACT.settle[s].dur);
      if (stepping) { const rt = R.fk(rig, pose, opts); ACT.lastFeet = { R: rt.by.shank_R.e.slice(), L: rt.by.shank_L.e.slice() }; }
      else ACT.lastFeet = ACT.anchors || null;
    }
    // (out of the air in the middle of a salto - a contact sooner than the air foresaw -: the turn left goes on to the
    // upright over 0.08-0.3 s, on top of the next generator's pose, instead of in one frame - the user,
    // 2026-12-14: animations never snap)
    // (and out of the front aerial: at the lead foot's touchdown, or before its end - into a wall -)
    // (off a wall it turned in the picture's plane: as seen at her yaw - M.spinOf)
    // (onto a wall the wall's entry takes it: M.wall)
    if ((ACT.prevMode === 'air' || ACT.prevMode === 'cart') && ACT.mode !== ACT.prevMode && ACT.mode !== 'wall' && ACT.lastPose && M.spinOf(ACT.lastPose)) {
      const sp = residualSpin(ACT.lastPose);
      if (Math.abs(sp) > 0.01) ACT.spinC = { d: sp, t: 0, T: 0.08 + 0.12 * Math.abs(sp) / Math.PI };
    }
    ACT.prevMode = ACT.mode;
    if (ACT.spinC) { const c = ACT.spinC; c.t += dt; const u = Math.min(1, c.t / c.T), e = 1 - u * u * (3 - 2 * u);
      pose = Object.assign({}, pose, { spin: (pose.spin || 0) + c.d * e }); if (e <= 0) ACT.spinC = null; }
    // (the bat turned in the fingers at a sprint - the gait's pose.gripK: another generator's pose turns it back the way
    // it came over 0.25 s instead of in one frame)
    // (and the wrist and the forearm with it, from where the aim left them: by the grip's share left - the turn undone
    // along the same path, the barrel kept where the aim kept it, off the ground and the legs)
    if (pose.gripK != null) { ACT.gripK = pose.gripK; ACT.gripAim = pose.gripK > 0.001 && pose.j ? { k: pose.gripK, hand_R: (pose.j.hand_R || [0, 0, 0]).slice(), forearm_R: (pose.j.forearm_R || [0, 0, 0]).slice() } : null; }
    else if (ACT.gripK) {
      ACT.gripK = M.gripStep(ACT.gripK, 0, dt);
      if (ACT.gripK > 0) {
        const j = Object.assign({}, pose.j), q = Object.assign({}, pose.q), A = ACT.gripAim, w = A ? Math.min(1, ACT.gripK / A.k) : 0;
        for (const id of ['hand_R', 'forearm_R']) if (q[id]) { j[id] = R.quatToParams(rig.by[id], q[id]); delete q[id]; }
        if (w > 0) for (const id of ['hand_R', 'forearm_R']) { const b = j[id] || [0, 0, 0]; j[id] = b.map((v, i) => v + (A[id][i] - v) * w); }
        pose = Object.assign({}, pose, { j, q, grip: M.batGrip(rig, ACT.gripK) });
        ACT.gripFree = ACT.gripFree || { f: 0, d: 0, w: 0 };
      } else ACT.gripAim = null;
    }
    // (a hand-over blend (out of a roll, onto and off a wall): the upper body (and legs off the ground) from the last
    // pose into the new generator's in B.T s - the feet on the ground stay where the generator plants them)
    if (ACT.ubBlend) {
      const B = ACT.ubBlend; B.t += dt;
      const w = Math.min(1, B.t / B.T), k = w * w * (3 - 2 * w);
      if (k >= 1 || ACT.mode !== B.mode) ACT.ubBlend = null;
      else {
        const par = (ps, id) => ps.q && ps.q[id] ? R.quatToParams(rig.by[id], ps.q[id]) : ps.j && ps.j[id] ? ps.j[id] : [0, 0, 0];
        const j = Object.assign({}, pose.j), q = Object.assign({}, pose.q);
        // (the last pose has the turn's lead in it - added below, after this blend: added again on top, it doubled in the
        // blend's first frame - a wall caught mid-turn, the chest 8.5 deg in a frame)
        if (!B.lead) B.lead = Object.assign({}, ACT.leadAdd || {});
        if (B.live) { B.from = M.idle(rig, ACT.simT, { yaw: ACT.yaw, x, y, exertion: ACT.exertion, state: B.live.st, cheat: ACT.cheat, anchors: B.live.anchors, crouch: ACT.crouchK }); B.lead = {}; }
        for (const id of B.ids) { const a = par(B.from, id).slice(), b = par(pose, id);
          if (B.lead[id] && !(B.from.q && B.from.q[id])) a[2] -= B.lead[id];
          j[id] = a.map((v, i) => v + (b[i] - v) * k); delete q[id]; }
        const pN = pose;
        pose = Object.assign({}, pose, { j, q }, B.live ? { root: Rock.actor.math.V.lerp(B.from.root, pose.root, k) } : {});
        // (B.feet - the crouch's hand-overs: the blended legs reach again for the ankles blended in space - the two
        // generators' legs bend unlike each other, and their angles blended put a planted foot 4 cm into the ground and
        // lifted both 12 cm; the knee's side kept from the blend, the foot turned in space from the one's to the other's)
        if (B.feet) {
          const V = Rock.actor.math.V, Q = Rock.actor.math.Q, rB = R.fk(rig, pose, opts), rN = R.fk(rig, pN, opts);
          const rF = B.live || !B.fromR ? (B.fromR = R.fk(rig, B.from, opts)) : B.fromR, q2 = Object.assign({}, pose.q), j2 = Object.assign({}, pose.j);
          for (const s of ['R', 'L']) {
            const tg = V.lerp(rF.by['shank_' + s].e, rN.by['shank_' + s].e, k), H = rB.by['thigh_' + s].p;
            const ik = Rock.actor.ik.twoBone(rig, rB, 'thigh_' + s, 'shank_' + s, tg, V.sub(rB.by['shank_' + s].p, H), 1);
            q2['thigh_' + s] = ik.qUpper; q2['shank_' + s] = ik.qLower; delete j2['thigh_' + s]; delete j2['shank_' + s]; delete j2['foot_' + s];
            q2['foot_' + s] = Q.mul(Q.conj(Q.mul(Q.mul(rB.by.pelvis.R, ik.qUpper), ik.qLower)), Q.slerp(rF.by['foot_' + s].R, rN.by['foot_' + s].R, k));
          }
          pose = Object.assign({}, pose, { j: j2, q: q2 });
        }
      }
    }
    // the turn: head, neck and chest lead (Khobkhun 2023)
    // (filtered: the target flips in one frame - a turn's start, a reversal - and the chest and the head with it)
    const diff = ACT.lead = ACT.mode === 'roll' || ACT.mode === 'cart' ? 0 : (ACT.lead || 0) + (target - ACT.yaw - (ACT.lead || 0)) * (1 - Math.exp(-dt / 0.04));
    ACT.leadAdd = {};
    if (Math.abs(diff) > 0.5) {
      const j = Object.assign({}, pose.j), add = (id, k, lim) => { const a = (j[id] || [0, 0, 0]).slice(), v = Math.max(-lim, Math.min(lim, k * diff)); a[2] += v; j[id] = a; ACT.leadAdd[id] = v; };
      add('head', 0.35, 40); add('neck', 0.3, 18); add('spine3', 0.15, 14); add('spine2', 0.1, 11);
      pose = Object.assign({}, pose, { j });
    }
    // (a generator that does not know the bat is turning: the barrel kept out of the walls and the ground in the picture
    // by the wrist (propFree) - after the turn's lead, which moves the arm -, the change let go at the prop clearance's
    // rate once clear; a generator that holds the bat itself again - the gait, the climb - takes over as the change
    // goes in 0.2 s, not in one frame)
    // (the clearance's answer - it steps between candidates - smoothed over ~0.03 s before it is shown)
    if (ACT.gripFree) {
      const g = ACT.gripFree, sm = g.s || (g.s = { f: g.f, d: g.d, w: g.w }), C = ['f', 'd', 'w'];
      pose = Object.assign({}, pose, { j: Object.assign({}, pose.j), q: Object.assign({}, pose.q) });
      for (const id of ['hand_R', 'forearm_R']) if (pose.q[id]) { pose.j[id] = R.quatToParams(rig.by[id], pose.q[id]); delete pose.q[id]; }
      const h = (pose.j.hand_R || [0, 0, 0]).slice(), f = (pose.j.forearm_R || [0, 0, 0]).slice();
      if (pose.gripK == null) {
        const sv = (xx, yy) => solidAt(xx, yy) ? 1 : 0;
        const penAt = (c, rad) => { const X = c[0] + PROJ.px * c[2], Y = c[1] - PROJ.py * c[2], r = (rad + 4) * rig.S;
          const n = sv(X, Y) * 2 + sv(X - r, Y) + sv(X + r, Y) + sv(X, Y - r) + sv(X, Y + r); return n ? n : -1; };
        M.propFree(rig, pose, 'bat', g, dt, penAt, { cheat: ACT.cheat });
      } else { const lim = 450 * dt; for (const c of C) g[c] -= Math.max(-lim, Math.min(lim, g[c])); }
      const e = 1 - Math.exp(-dt / 0.03); for (const c of C) sm[c] += (g[c] - sm[c]) * e;
      pose.j.hand_R = [h[0] + sm.f, h[1] + sm.d, h[2]]; pose.j.forearm_R = [f[0], f[1], f[2] + sm.w];
      if (!(ACT.gripK > 0) && C.every(c => !g[c] && Math.abs(sm[c]) < 0.05)) ACT.gripFree = null;
    }
    // (an empty hand's fingers: the curl each generator asks for - 1, at rest, when it says nothing - followed over
    // ~0.08 s, so a hand-over neither flattens nor closes them in one frame - the user, 2026-12-14: no snaps)
    { const cu = ACT.curl || (ACT.curl = { R: 1, L: 1 }), e = dt > 0 ? 1 - Math.exp(-dt / 0.08) : 1, want = pose.curl || {};
      for (const s of ['R', 'L']) cu[s] += ((want[s] != null ? want[s] : 1) - cu[s]) * e;
      pose = Object.assign({}, pose, { curl: { R: cu.R, L: cu.L } }); }
    const styled = Rock.actor.style.apply(rig, pose, ACT.style, dt, { base: stand, level: ACT.styleLevel });
    ACT.prev2 = ACT.lastPose ? { pose: ACT.lastPose, x: ACT.lastX, y: ACT.lastY, dt } : null;   // (the frame before: speeds at a hand-over)
    ACT.lastPose = pose; ACT.lastX = x; ACT.lastY = y;
    // THE BAT SWING (Rock.actor.swing; the user, 2026-12-16): an overlay on the generator's pose after the style layer
    // (its springs, 4-7 Hz, would drag a 0.2 s swing behind them) - where a generator can swing: standing, walking,
    // running, in the air; elsewhere (a climb, a wall, a roll...) a swing under way fades out
    const SW = Rock.actor.swing, swOk = ACT.mode === 'idle' || ACT.mode === 'gait' || ACT.mode === 'air';
    // (the aim: the keys', or with a pod in reach the meet's - the strike this frame's update or the next frames' would
    // start, from the body's frame of the last frame moved with her)
    const swIn = { held: !!HK.swing, aim: swingAim(p), allowed: swOk, mode: SWG.mode, charge: SWG.charge, speed: SWG.speed, wait: Math.max(TIM.wait, TIM.waitMax) };
    ACT.keyAim = swIn.aim;
    ACT.meet = meetAim(ACT.swing, swIn.aim, swIn, dt > 0 ? dt : STEP, ACT.swing.diag && ACT.swing.diag.fr, ACT.frR || [x, y], 0, { keep: true });
    swIn.aim = ACT.meet.aim; swIn.D = ACT.meet.D; ACT.swingIn = swIn; ACT.frameDt = dt;
    const sev = SW.update(ACT.swing, ACT.swingIn, dt);
    // (a strike's shot level: the meet's at its release, for the pod it met)
    if (sev.some(e => e.kind === 'strike')) ACT.strikeLv = ACT.meet.k > 0 && ACT.meet.lv != null ? { ball: ACT.meet.ball, lv: ACT.meet.lv } : null;
    const swung = SW.pose(rig, ACT.swing, styled, { fo: opts, air: !p.onGround, moving: ACT.mode === 'gait', gripK: ACT.gripK || 0, groundY: p.onGround ? y : null, dt, proj: PROJ, frame: BALLS.length > 0 });
    if (ACT.swing.diag) ACT.frR = [x, y];
    // (her head on the ball in the air nearest her, where she can swing - followed in and out over ~0.15 s)
    let tgt = null, best = BLS.maxDist * 25 * 1.5;
    for (const b of BALLS) if (!b.rest && !b.rolling) { const dd = Math.hypot(b.rx - x, b.ry - y); if (dd < best) { best = dd; tgt = [b.rx, b.ry, 0]; } }
    ACT.lookK = (ACT.lookK || 0) + ((swOk && tgt ? 1 : 0) - (ACT.lookK || 0)) * (dt > 0 ? 1 - Math.exp(-dt / 0.15) : 0);
    const shown = SW.look(rig, swung, swOk ? tgt : null, ACT.lookK, opts, ACT.lookSt || (ACT.lookSt = {}), dt);
    const rF = R.fk(rig, shown, opts);
    ACT.shown = shown;
    swingTrack(rF, sev, dt);
    return Rock.actor.project.project(rig, rF, { px: PROJ.px, py: PROJ.py, state: ACT.state });
  }

  // ------------------------------------------------------------ THE CRAWLER (the user, 2026-12-15): a second player on the
  // level - a quadruped robot on four spider legs (Rock.crawler, src/crawler/crawler.js); Tab switches which one the keys
  // drive. Its legs carry it (the user, 2026-12-15: steerable, from surface to surface where its legs reach - a chimney
  // too): the keys point the way, its feet find footholds on any surface in reach - a floor, a slope, a wall, a ceiling,
  // a chimney's two walls - and its body goes where its feet hold it. Space lets go of a wall or a ceiling; with too
  // little footing it falls under the game's gravity and holds on where its feet meet the level. It does not jump. Its
  // box (the robot's height and width, Rock.crawler.build) is drawn turned with it. The two do not collide.
  const CRAWL_STORE = 'playerAnim.crawler.v3', CRAWL_STORE2 = 'playerAnim.crawler.v2';
  // (its speed 3 m/s - the user, 2026-12-17; was 1)
  const CRP = { speed: 3.0 * 25, slow: 0.4 * 25, acc: 3 * 25, cling: 180, swing: 0.15, step: 0.6 }, CRP0 = Object.assign({}, CRP);   // u/s, u/s, u/s^2, deg, s, of the reach
  const CRD = Object.assign({}, Rock.crawler.DEFAULT);
  // (saved before the speed's default was 3 m/s (v2): all but its speed)
  try { const v3 = JSON.parse(localStorage.getItem(CRAWL_STORE)), sv = v3 || JSON.parse(localStorage.getItem(CRAWL_STORE2));
    if (sv) { for (const k in CRD) if (typeof (sv.d || {})[k] === 'number') CRD[k] = sv.d[k]; for (const k in CRP) if (typeof (sv.p || {})[k] === 'number' && (v3 || k !== 'speed')) CRP[k] = sv.p[k]; } } catch (e) { /* none */ }
  let crRig = Rock.crawler.build(CRD), ctl = 'player';
  const CRA = { state: Rock.crawler.create(), proj: {} };
  const crW = () => crRig.width * 0.25, crH = () => crRig.height * 0.25, crRide = () => crRig.rideH * 0.25;
  // placed: out of the obstacles upward, its body at its ride height over the surface below (none: it falls)
  function crPlace(x, y) {
    x = clamp(x, crW() / 2, W - crW() / 2);
    let yy = clamp(y, 1, H - 1);
    while (yy > 1 && solidAt(x, yy)) yy--;
    const g = surfaceAt(x, yy, 0, H);
    Rock.crawler.place(CRA.state, x, g != null ? g - crRide() : yy, 0);
  }
  const crSpawn = () => crPlace(130, FLOOR - 1);
  // a frame: its steps of at most STEP (smooth slowed down too: no step falls between frames)
  function crAnimate(dt) {
    const st = CRA.state, cK = ctl === 'crawler';
    const inp = { ix: cK ? (keys.right ? 1 : 0) - (keys.left ? 1 : 0) : 0, iy: cK ? (keys.down ? 1 : 0) - (keys.up ? 1 : 0) : 0, letGo: cK && keys.drop,
      speed: cK && keys.walk ? CRP.slow : CRP.speed, acc: CRP.acc, cling: CRP.cling, swing: CRP.swing, step: CRP.step, solid: solidAt, px: PROJ.px, py: PROJ.py, g: PL.grav, maxFall: PL.maxFall };
    if (!st.pose || dt <= 0) Rock.crawler.step(crRig, st, Object.assign(inp, { dt: 0 }));
    for (let rem = dt; rem > 1e-9; rem -= STEP) Rock.crawler.step(crRig, st, Object.assign(inp, { dt: Math.min(STEP, rem) }));
    const p = st.pose.pos;
    if (p[1] > H + 60 || p[1] < -200 || p[0] < -40 || p[0] > W + 40) { crSpawn(); Rock.crawler.step(crRig, st, Object.assign(inp, { dt: 0 })); }
    return Rock.crawler.project(crRig, st.pose, { px: PROJ.px, py: PROJ.py, state: CRA.proj });
  }

  // ------------------------------------------------------------ view
  const cv = $('#view'), ctx = cv.getContext('2d');
  const cam = { x: 0, y: FLOOR - 220, zoom: 3, follow: true };
  let dpr = 1;
  function resize() { dpr = window.devicePixelRatio || 1; const r = cv.getBoundingClientRect(); cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
  window.addEventListener('resize', resize); resize();
  const toWorld = (sx, sy) => [cam.x + sx / cam.zoom, cam.y + sy / cam.zoom];
  function zoomAt(f, sx, sy) { const [wx, wy] = toWorld(sx, sy); cam.zoom = clamp(cam.zoom * f, 0.4, 20); cam.x = wx - sx / cam.zoom; cam.y = wy - sy / cam.zoom; }

  // ------------------------------------------------------------ editing with the mouse
  let tool = 'rect', draft = null, dragPan = null, mouse = [0, 0];
  const TOOLS = ['rect', 'poly', 'free', 'erase', 'player'];
  function setTool(t) { tool = t; draft = null; for (const b of document.querySelectorAll('[data-tool]')) b.classList.toggle('on', b.dataset.tool === t); cv.style.cursor = t === 'erase' ? 'not-allowed' : t === 'player' ? 'copy' : 'crosshair'; }
  for (const b of document.querySelectorAll('[data-tool]')) b.onclick = () => setTool(b.dataset.tool);
  const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  // Ramer-Douglas-Peucker simplification of a freehand outline
  function simplify(pts, tol) {
    if (pts.length < 3) return pts;
    const d2seg = (p, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], l = vx * vx + vy * vy, t = l ? clamp(((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / l, 0, 1) : 0; const dx = a[0] + t * vx - p[0], dy = a[1] + t * vy - p[1]; return dx * dx + dy * dy; };
    let best = 0, idx = 0;
    for (let i = 1; i < pts.length - 1; i++) { const d = d2seg(pts[i], pts[0], pts[pts.length - 1]); if (d > best) { best = d; idx = i; } }
    if (best <= tol * tol) return [pts[0], pts[pts.length - 1]];
    return simplify(pts.slice(0, idx + 1), tol).slice(0, -1).concat(simplify(pts.slice(idx), tol));
  }
  const area = p => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] + p[i][0]) * (p[j][1] - p[i][1]); return Math.abs(a / 2); };
  const snap = v => $('#snap').checked ? Math.round(v) : Math.round(v * 4) / 4;
  function finishPoly(pts) { if (pts.length >= 3 && area(pts) > 4) change(polys.concat([pts.map(([x, y]) => [snap(x), snap(y)])])); draft = null; }
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('mousedown', e => {
    const r = cv.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top, [wx, wy] = toWorld(sx, sy);
    if (e.button === 1 || e.button === 2) { dragPan = { sx, sy, cx: cam.x, cy: cam.y }; cam.follow = false; e.preventDefault(); return; }
    if (e.button !== 0) return;
    if (tool === 'rect') draft = { kind: 'rect', a: [wx, wy], b: [wx, wy] };
    else if (tool === 'free') draft = { kind: 'free', pts: [[wx, wy]] };
    else if (tool === 'poly') {
      if (!draft) draft = { kind: 'poly', pts: [[wx, wy]] };
      else { const f = draft.pts[0]; if (draft.pts.length >= 3 && Math.hypot(f[0] - wx, f[1] - wy) * cam.zoom < 10) finishPoly(draft.pts); else draft.pts.push([wx, wy]); }
    } else if (tool === 'erase') {
      for (let i = polys.length - 1; i >= 0; i--) if (inside(polys[i], wx, wy)) { change(polys.filter((_, k) => k !== i)); break; }
    } else if (tool === 'player') { if (ctl === 'crawler') crPlace(wx, wy); else { place(wx, wy); ACT.anchors = null; ACT.mode = 'idle'; } }
  });
  window.addEventListener('mousemove', e => {
    const r = cv.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top, [wx, wy] = toWorld(sx, sy);
    mouse = [wx, wy];
    if (dragPan) { cam.x = dragPan.cx - (sx - dragPan.sx) / cam.zoom; cam.y = dragPan.cy - (sy - dragPan.sy) / cam.zoom; return; }
    if (draft && draft.kind === 'rect') draft.b = [wx, wy];
    if (draft && draft.kind === 'free') { const l = draft.pts[draft.pts.length - 1]; if (Math.hypot(l[0] - wx, l[1] - wy) * cam.zoom > 4) draft.pts.push([wx, wy]); }
  });
  window.addEventListener('mouseup', e => {
    if (dragPan) { dragPan = null; return; }
    if (!draft) return;
    if (draft.kind === 'rect') { const [a, b] = [draft.a, draft.b]; finishPoly(rect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]))); }
    else if (draft.kind === 'free') {
      // a closed outline: simplify the two halves split at the point farthest from the start
      const pts = draft.pts, p0 = pts[0]; let far = 0, best = -1;
      pts.forEach((q, i) => { const d = Math.hypot(q[0] - p0[0], q[1] - p0[1]); if (d > best) { best = d; far = i; } });
      const tol = Math.max(0.5, 1.5 / cam.zoom), a = simplify(pts.slice(0, far + 1), tol), b = simplify(pts.slice(far).concat([p0]), tol);
      finishPoly(a.slice(0, -1).concat(b.slice(0, -1)));
    }
  });
  cv.addEventListener('dblclick', () => { if (draft && draft.kind === 'poly') { draft.pts.pop(); finishPoly(draft.pts); } });
  cv.addEventListener('wheel', e => { const r = cv.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); e.preventDefault(); }, { passive: false });

  // ------------------------------------------------------------ buttons
  $('#undo').onclick = () => { if (history.length) { polys = JSON.parse(history.pop()); rasterise(); save(); } };
  $('#reset').onclick = () => change(defaultCourse());
  if ($('#level')) $('#level').onclick = () => { change(testLevel()); spawn(); crSpawn(); cam.follow = true; };
  if ($('#level2')) $('#level2').onclick = () => { change(obstacleLevel()); spawn(); crSpawn(); cam.follow = true; };
  if ($('#level3')) $('#level3').onclick = () => { change(crawlerLevel()); spawn(); crSpawn(); cam.follow = true; };
  $('#clear').onclick = () => change([[[0, FLOOR], [W, FLOOR], [W, H], [0, H]]]);
  $('#export').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(polys)], { type: 'application/json' })); a.download = 'course.json'; a.click(); };
  $('#import').onclick = () => $('#file').click();
  $('#file').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { const p = JSON.parse(t); if (Array.isArray(p)) change(p); }); e.target.value = ''; };
  $('#follow').onclick = () => { cam.follow = true; };
  let rate = 1;
  for (const b of document.querySelectorAll('[data-rate]')) b.onclick = () => { rate = +b.dataset.rate; for (const o of document.querySelectorAll('[data-rate]')) o.classList.toggle('on', o === b); timInfo(); };
  let paused = false;
  $('#pause').onclick = () => { paused = !paused; $('#pause').textContent = paused ? 'Play' : 'Pause'; };
  // the movement parameters as sliders, in metres and seconds (1 u = 4 cm: 25 u per m); kept in this browser
  const PHYS_STORE = 'playerAnim.physics.v5', PL0 = Object.assign({}, PL), M_ = 25;
  const PHYS = [
    ['run', 'Run speed', 1, 12, 0.1, M_, 'm/s'], ['walk', 'Walk (Shift)', 0.3, 3, 0.05, M_, 'm/s'],
    ['accG', 'Accel. slopes', 5, 150, 1, M_, 'm/s²'], ['accA', 'Accel. air', 5, 150, 1, M_, 'm/s²'],
    ['grav', 'Gravity (falls)', 5, 150, 0.5, M_, 'm/s²'], ['cut', 'Release keeps', 0.1, 1, 0.01, 1, '× v'],
    ['maxFall', 'Max fall speed', 5, 80, 0.5, M_, 'm/s'], ['step', 'Step-up', 0, 30, 1, 0.25, 'cm'],
    ['coyote', 'Coyote time', 0, 0.3, 0.01, 1, 's'], ['buffer', 'Jump buffer', 0, 0.3, 0.01, 1, 's'],
    ['wallSlide', 'Wall slide', 0.5, 15, 0.1, M_, 'm/s'], ['wallJumpX', 'Wall jump out', 2, 20, 0.1, M_, 'm/s'],
    ['wallJumpY', 'Wall jump up', 2, 45, 0.1, M_, 'm/s'], ['wallLock', 'Wall jump lock', 0, 0.4, 0.01, 1, 's'],
    ['rollH', 'Roll from drop', 0.2, 2, 0.05, 1, 'm'], ['climb', 'Climb speed (avg)', 0.5, 9, 0.1, M_, 'm/s'],
    ['climbMin', 'Climb from', 20, 60, 1, 1, '°'], ['climbMax', 'Climb up to', 50, 85, 1, 1, '°'],
    ['slideMin', 'Slide from', 20, 70, 1, 1, '°'], ['slideMax', 'Slide speed', 1, 12, 0.1, M_, 'm/s'], ['slideRoll', 'Roll on down from', 1, 15, 0.1, M_, 'm/s'], ['leaveH', 'Leave slope from', 0, 40, 1, 0.25, 'cm'],
    ['cartH', 'Aerial height', 0.5, 4, 0.05, M_, 'm'], ['cartV', 'Aerial speed (min)', 0, 9, 0.1, M_, 'm/s'],
    ['crouchDecel', 'Crouch slow-down', 2, 80, 0.5, M_, 'm/s²'], ['crouchH', 'Crouch height', 1.22, 1.65, 0.01, M_, 'm']];
  // (v2: the climbing speed changed meaning; v3: the relaxed climb; v4: 2 m/s by default - saved older values are kept
  // except the climb's)
  try { let sv = JSON.parse(localStorage.getItem(PHYS_STORE));
    // (v5: the crouch's slow-down faster - a v4 save keeps all but it)
    if (!sv) { sv = JSON.parse(localStorage.getItem('playerAnim.physics.v4')); if (sv) delete sv.crouchDecel; }
    if (!sv) { sv = JSON.parse(localStorage.getItem('playerAnim.physics.v3')) || JSON.parse(localStorage.getItem('playerAnim.physics.v2')) || JSON.parse(localStorage.getItem('playerAnim.physics.v1')); if (sv) delete sv.climb; }
    if (sv) for (const [k] of PHYS) if (typeof sv[k] === 'number') PL[k] = sv[k]; } catch (e) { /* none */ }
  const fmt = (v, st) => v.toFixed(st >= 1 ? 0 : st >= 0.1 ? 1 : 2);
  function physInfo() {
    // (the jumps by their curves - JumpCurve; a landing's equivalent drop: the real height with the same fall time under
    // the physics' gravity, M.landing - of a held jump, and of a double jump at its apex, on flat ground)
    const g = PL.grav / M_, J = JumpCurve, hold = J.simulate('jump', null), tap = J.simulate('jump', 0, PL.cut), dbl = J.simulate('double', null);
    const hEq = vl => { vl = Math.min(PL.maxFall / M_, vl); return 4.905 * (vl / g) * (vl / g); };
    const eJ = hEq(hold.vLand), eD = hEq(Math.sqrt(dbl.vLand * dbl.vLand + 2 * g * hold.apex)), mark = e => e >= PL.rollH ? ' (roll)' : '';
    $('#physInfo').innerHTML = 'Jump: tap ' + tap.apex.toFixed(2) + ' m … hold ' + hold.apex.toFixed(2) + ' m, double +' + dbl.apex.toFixed(2) + ' m' +
      '<br>landing like a real drop of ' + eJ.toFixed(2) + ' m' + mark(eJ) + ', after a double jump ' + eD.toFixed(2) + ' m' + mark(eD) +
      '; rolls at ≥ ' + Rock.actor.motion.ROLL.v + ' m/s';
  }
  function physUI() {
    const box = $('#phys'); box.innerHTML = '';
    for (const [k, label, lo, hi, st, sc, unit] of PHYS) {
      const row = document.createElement('div'); row.className = 'row';
      row.innerHTML = '<span>' + label + '</span><input type="range" min="' + lo + '" max="' + hi + '" step="' + st + '"><span></span>';
      const inp = row.children[1], out = row.children[2];
      const show = () => { out.textContent = fmt(PL[k] / sc, st) + ' ' + unit; };
      inp.value = PL[k] / sc; show();
      inp.oninput = () => { PL[k] = +inp.value * sc; show(); physInfo(); if (speedEd) { speedEd.refresh(); jumpEd.refresh(); climbEd.refresh(); } try { localStorage.setItem(PHYS_STORE, JSON.stringify(PL)); } catch (e) { /* private mode */ } };
      box.appendChild(row);
    }
    physInfo();
  }
  $('#physReset').onclick = () => { Object.assign(PL, PL0); try { localStorage.removeItem(PHYS_STORE); } catch (e) { /* */ } physUI(); if (speedEd) { speedEd.refresh(); jumpEd.refresh(); climbEd.refresh(); } };
  let speedEd = null, jumpEd = null, climbEd = null;
  physUI();
  // the speed curves' editor: dragging the speed point sets the run / walk speed (the sliders follow)
  speedEd = SpeedCurve.editor($('#speedCurve'), g => PL[g] / M_, (g, v) => {
    PL[g] = v * M_; try { localStorage.setItem(PHYS_STORE, JSON.stringify(PL)); } catch (e) { /* private mode */ }
    physUI(); });
  // the jump curves' editor (the tap jump with the release's cut; the physics card's numbers follow)
  jumpEd = JumpCurve.editor($('#jumpCurve'), () => PL.cut, () => player && player.jc, physInfo);
  // the climb's rhythm: dragging the average sets the climbing speed (the slider follows); the player's phase and speed live
  climbEd = ClimbRhythm.editor($('#climbRhythm'), () => PL.climb / M_, v => {
    PL.climb = v * M_; try { localStorage.setItem(PHYS_STORE, JSON.stringify(PL)); } catch (e) { /* private mode */ }
    physUI(); }, () => player && player.climb && player.cbase != null ? { phi: player.rcphi, v: Math.abs(player.vx) / Math.cos(player.climb.ang * Math.PI / 180) / M_ } : null,
    Rock.actor.motion.SLOPE.handLead);
  $('#sty').oninput = e => { ACT.styleLevel = +e.target.value; $('#styOut').textContent = (+e.target.value).toFixed(2); };
  // the Crawler's card: who the keys drive (Tab), its size, limbs, mass and movement; kept in this browser
  // (the lengths are at size 1: Size scales them all)
  const CRAWL = [
    ['d', 'size', 'Size', 0.5, 2, 0.05, 1, '×'], ['d', 'femur', 'Upper leg', 20, 120, 1, 1, 'cm'], ['d', 'tibia', 'Lower leg', 40, 200, 1, 1, 'cm'],
    ['d', 'bodyLen', 'Body length', 30, 160, 1, 1, 'cm'], ['d', 'bodyWid', 'Body width', 20, 100, 1, 1, 'cm'], ['d', 'mass', 'Mass', 30, 800, 5, 1, 'kg'],
    ['p', 'speed', 'Walk speed', 0.2, 4, 0.05, M_, 'm/s'], ['p', 'slow', 'Slow (Shift)', 0.1, 2, 0.05, M_, 'm/s'],
    ['p', 'acc', 'Accel. at 195 kg', 0.5, 15, 0.1, M_, 'm/s²'], ['p', 'cling', 'Clings up to', 10, 180, 5, 1, '°'],
    ['p', 'swing', 'Leg swing', 0.06, 0.4, 0.01, 1, 's'], ['p', 'step', 'Step length', 0.3, 0.8, 0.05, 1, '× reach']];
  const crawlSave = () => { try { localStorage.setItem(CRAWL_STORE, JSON.stringify({ d: CRD, p: CRP })); } catch (e) { /* private mode */ } };
  function crawlInfo() {
    const r = crRig, g = Rock.crawler.gaitParams(r, CRP.speed / M_, { swing: CRP.swing, step: CRP.step });
    $('#crawlInfo').innerHTML = 'Height ' + r.height.toFixed(0) + ' cm (' + (r.height / 175).toFixed(2) + '× hers) · width ' + r.width.toFixed(0) + ' cm (' +
      (r.width / (PL.w * 4)).toFixed(1) + '×) · mass ' + r.mass.toFixed(0) + ' kg (' + (r.mass / 65).toFixed(1) + '×)<br>legs ' + r.f.toFixed(0) + ' + ' + (r.d.tibia * r.s).toFixed(0) +
      ' cm, hips ' + r.hipH.toFixed(0) + ' cm up · walking ' + (CRP.speed / M_).toFixed(2) + ' m/s: ' + g.gait + ', duty ' + g.duty.toFixed(2) + ', cycle ' + g.T.toFixed(2) + ' s, swing ' + g.Tsw.toFixed(2) + ' s';
  }
  // (a new size: the legs carry the body to its new ride height as it goes)
  function crawlRebuild() { crRig = Rock.crawler.build(CRD); }
  function crawlUI() {
    const box = $('#crawl'); if (!box) return; box.innerHTML = '';
    for (const [o, k, label, lo, hi, st, sc, unit] of CRAWL) {
      const obj = o === 'd' ? CRD : CRP, row = document.createElement('div'); row.className = 'row';
      row.innerHTML = '<span>' + label + '</span><input type="range" min="' + lo + '" max="' + hi + '" step="' + st + '"><span></span>';
      const inp = row.children[1], out = row.children[2], show = () => { out.textContent = fmt(obj[k] / sc, st) + ' ' + unit; };
      inp.value = obj[k] / sc; show();
      inp.oninput = () => { obj[k] = +inp.value * sc; show(); if (o === 'd') crawlRebuild(); crawlInfo(); crawlSave(); };
      box.appendChild(row);
    }
    crawlInfo();
  }
  if ($('#crawlReset')) $('#crawlReset').onclick = () => { Object.assign(CRD, Rock.crawler.DEFAULT); Object.assign(CRP, CRP0); try { localStorage.removeItem(CRAWL_STORE); } catch (e) { /* */ } crawlRebuild(); crawlUI(); };
  function setCtl(c) {
    ctl = c; HK = c === 'player' ? keys : NOKEYS; cam.follow = true;
    if ($('#ctlHer')) { $('#ctlHer').classList.toggle('on', c === 'player'); $('#ctlCrawler').classList.toggle('on', c === 'crawler'); }
  }
  if ($('#ctlHer')) { $('#ctlHer').onclick = () => setCtl('player'); $('#ctlCrawler').onclick = () => setCtl('crawler'); }
  crawlUI();
  // the swing's card: how the charge works, its time to full, the strike's tempo, the trail shown; kept in this browser
  const SWING_UI = [['charge', 'Full charge after', 0.2, 1.5, 0.05, 's'], ['speed', 'Strike tempo', 0.5, 2, 0.05, '×']];
  const swingSave = () => { try { localStorage.setItem(SWG_STORE, JSON.stringify(SWG)); } catch (e) { /* private mode */ } };
  function swingUI() {
    const box = $('#swing'); if (!box) return; box.innerHTML = '';
    for (const [k, label, lo, hi, st, unit] of SWING_UI) {
      const row = document.createElement('div'); row.className = 'row';
      row.innerHTML = '<span>' + label + '</span><input type="range" min="' + lo + '" max="' + hi + '" step="' + st + '"><span></span>';
      const inp = row.children[1], out = row.children[2], show = () => { out.textContent = fmt(SWG[k], st) + ' ' + unit; };
      inp.value = SWG[k]; show(); inp.oninput = () => { SWG[k] = +inp.value; show(); swingSave(); };
      box.appendChild(row);
    }
    $('#swHold').classList.toggle('on', SWG.mode === 'hold'); $('#swJump').classList.toggle('on', SWG.mode === 'jump');
    $('#swShow').checked = SWG.show;
    $('#swingInfo').innerHTML = SWG.mode === 'hold' ? 'Hold J or X: winds up, stronger the longer (two hands from ~' + Math.round(Rock.actor.swing.SWING.two[1] * 100) + ' %); release: the strike. Held at full it waits.'
      : 'Press J or X: winds up at once, stronger the longer it is held; release: the strike - at full charge it strikes by itself.';
  }
  if ($('#swing')) {
    $('#swHold').onclick = () => { SWG.mode = 'hold'; swingSave(); swingUI(); }; $('#swJump').onclick = () => { SWG.mode = 'jump'; swingSave(); swingUI(); };
    $('#swShow').onchange = e => { SWG.show = e.target.checked; swingSave(); };
    $('#swingReset').onclick = () => { Object.assign(SWG, SWG0); swingSave(); swingUI(); };
    swingUI();
  }

  // the pod's card: the pitch (how far the Crawler throws, its flight time, where ahead of her), the pod (its size,
  // gravity, bounciness) and the hit (the bat's efficiency, the lift, the reach); kept in this browser
  const BALL_UI = [['maxDist', 'Max distance', 2, 40, 0.5, 'm'], ['T', 'Flight time', 0.4, 2.5, 0.05, 's'], ['ahead', 'Ahead of her', 0.3, 2, 0.05, 'm'],
    ['high', 'At the height', 0.3, 2.2, 0.05, 'm'], ['size', 'Pod size', 4, 30, 1, 'cm'], ['g', 'Gravity', 1, 30, 0.1, 'm/s²'], ['e', 'Bounciness', 0, 0.95, 0.01, ''], ['q', 'Bat efficiency q', 0, 0.5, 0.01, ''],
    ['lift', 'Launch lift', -30, 60, 1, '°'], ['shotStep', 'Shot angle step', 10, 45, 1, '°'], ['reach', 'Hit reach', 0, 40, 1, 'cm'], ['pathLen', 'Paths drawn', 2, 40, 1, 'm']];
  const ballSave = () => { try { localStorage.setItem(BALL_STORE, JSON.stringify(BLS)); } catch (e) { /* private mode */ } };
  function ballUI() {
    const box = $('#ball'); if (!box) return; box.innerHTML = '';
    for (const [k, label, lo, hi, st, unit] of BALL_UI) {
      const row = document.createElement('div'); row.className = 'row';
      row.innerHTML = '<span>' + label + '</span><input type="range" min="' + lo + '" max="' + hi + '" step="' + st + '"><span></span>';
      const inp = row.children[1], out = row.children[2], show = () => { out.textContent = fmt(BLS[k], st) + (unit ? ' ' + unit : ''); };
      inp.value = BLS[k]; show(); inp.oninput = () => { BLS[k] = +inp.value; show(); ballSave(); ballInfo(); };
      box.appendChild(row);
    }
    $('#ballShow').checked = BLS.show;
    ballInfo();
  }
  // (the card's text, with the settings' values as they are)
  function ballInfo() {
    $('#ballInfo').innerHTML = 'B: the Crawler throws a seed pod from where it is (Tab drives it) to ' + BLS.ahead + ' m ahead of her at ' + BLS.high + ' m, ' + BLS.T + ' s in the air - not from farther than ' + BLS.maxDist +
      ' m. In reach the swing aims at it by itself (the arrows aim with none near) and waits for it at its load; it goes off by when the release came: the earliest release that reaches it meets it first on its way past her and sends it highest, the latest lowest' +
      (TIM.discrete ? ' - discrete aiming: one of up to four ways, ' + BLS.shotStep + '° apart (the ideal shot, one below, two above), the releases split into as many parts (how many and how long: Hit timing). The yellow path is where it goes'
        : ' - continuously, over up to ' + 3 * BLS.shotStep + '° (from two ' + BLS.shotStep + '° steps above the ideal shot to one below; the range: Hit timing). The yellow arrow is the way it goes') +
      ' if you release now (winding up, J / X) - or tap now, with the bat not wound up - reacting with the lead set there. Off the bat at (1 + q) x the charge\'s bat speed + q x the pod\'s.';
  }
  if ($('#ball')) {
    $('#ballThrow').onclick = () => throwBall(); $('#ballClear').onclick = () => { BALLS.length = 0; PRED = null; };
    $('#ballShow').onchange = e => { BLS.show = e.target.checked; ballSave(); };
    $('#ballReset').onclick = () => { Object.assign(BLS, BLS0); ballSave(); ballUI(); };
    ballUI();
  }

  // the Hit timing card (THE TIMING): presets, the settings, the reaction test and what to expect of them; kept in this
  // browser
  const TIM_UI = [['react', 'Reaction time', 0, 600, 10, 'ms'], ['lag', 'System delay', 0, 150, 5, 'ms'], ['levels', 'Ways', 0, 4, 1, ''], ['band', 'Shortest way', 60, 250, 10, 'ms'],
    ['wait', 'Wait at the load', 0.1, 0.6, 0.05, 's'], ['waitMax', 'Stretched up to', 0.1, 0.6, 0.05, 's']];
  // (the presets set the game's side only - the reaction and the delay are the player's and the setup's)
  const TPRE = {
    easy: { name: 'Lenient', set: { levels: 0, band: 170, wait: 0.4, waitMax: 0.6, ghosts: true, click: true },
      txt: 'three ways (four in a slow lob) of 170 ms or more, the wait stretched for them up to 0.6 s: picked comfortably by timing, and by reacting with a lead the test measured; the strike can come well after the release; a click at each change.' },
    std: { name: 'Standard', set: { levels: 0, band: 120, wait: 0.3, waitMax: 0.45, ghosts: true, click: false },
      txt: 'three or four ways of 120 ms or more - the shortest one seeing it can still correct -, the wait stretched up to 0.45 s for a fast pitch; every way and the window\'s bar drawn.' },
    hard: { name: 'Demanding', set: { levels: 4, wait: 0.3, ghosts: false, click: false },
      txt: 'always four ways in the 0.3 s wait\'s window, ~80-100 ms each for a 12 m pitch, only the one a release now gives drawn: a learned rhythm.' } };
  const timSave = () => { try { localStorage.setItem(TIM_STORE, JSON.stringify(TIM)); } catch (e) { /* private mode */ } };
  // (a change: every pod's levels counted again)
  const timChanged = () => { for (const b of BALLS) b.nLv = null; timSave(); timInfo(); };
  function timUI() {
    const box = $('#timing'); if (!box) return; box.innerHTML = '';
    for (const [k, label, lo, hi, st, unit] of TIM_UI) {
      const row = document.createElement('div'); row.className = 'row';
      row.innerHTML = '<span>' + label + '</span><input type="range" min="' + lo + '" max="' + hi + '" step="' + st + '"><span></span>';
      const inp = row.children[1], out = row.children[2], show = () => { out.textContent = k === 'levels' && !TIM[k] ? 'auto' : fmt(TIM[k], st) + (unit ? ' ' + unit : ''); };
      inp.value = TIM[k]; show(); inp.oninput = () => { TIM[k] = +inp.value; show(); timChanged(); };
      box.appendChild(row);
    }
    for (const [id, k] of TIM_CB) $('#' + id).checked = TIM[k];
    timInfo();
  }
  const TIM_CB = [['tmDiscrete', 'discrete'], ['tmMid', 'mid'], ['tmGhost', 'ghosts'], ['tmClick', 'click']];
  // the error function (Abramowitz & Stegun 7.1.26: within 1.5e-7)
  const erf = x => { const a = Math.abs(x), t = 1 / (1 + 0.3275911 * a);
    return (x < 0 ? -1 : 1) * (1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)); };
  // what the card's settings give, in words (the user, 2026-12-17: what to expect of each combination): the window - the
  // last pod's profile with the wait, else ~0.15 s through her reach (a pitch to her) and the wait -, its ways and their
  // times; the chance of the way wanted at the shortest, aimed at its middle, erf(band / (2 sqrt2 sigma)), for timing
  // spreads of 25 and 50 ms (assumed: practised, casual) and the one the test measured; what the lead covers; slowed
  // down, the player's time (SOURCES.md, "The hit's timing")
  function timInfo() {
    const el = $('#timeInfo'); if (!el) return;
    // (discrete aiming's settings, off with continuous aiming)
    for (const id of ['tmMid', 'tmGhost', 'tmClick']) { const cb = $('#' + id); if (cb) { cb.disabled = !TIM.discrete; cb.parentElement.style.opacity = TIM.discrete ? '' : '0.45'; } }
    ballInfo();
    const pass = TSTAT ? TSTAT.pass : 0.15, bands = bandsFn(TSTAT && TSTAT.P, pass), Lv = planLevels(bands), n = Lv.n, Bs = bands(Lv.W, n).map(x => x * 1000), band = Math.min(...Bs), L = leadMs(), P = [];
    const pc = sd => Math.round(100 * erf(band / (2 * Math.SQRT2 * sd))) + ' %', win = Bs.reduce((a, c) => a + c, 0) / 1000, hi = Math.max(...Bs);
    P.push('<b>Window</b> ' + win.toFixed(2) + ' s (' + (TSTAT ? 'the last pod: ' + pass.toFixed(2) + ' s through her reach' : 'a usual pitch: ~0.15 s through her reach') + ' and the ' + Lv.W.toFixed(2) + ' s wait' + (Lv.W > TIM.wait + 1e-6 ? ', stretched from ' + TIM.wait.toFixed(2) + ' for three ways' : '') +
      ', at the charge\'s pace) → <b>' + n + (n === 1 ? ' way' : ' ways') + ' of ' + (hi - band > 5 ? Math.round(band) + '-' + Math.round(hi) : '~' + Math.round(band)) + ' ms</b>' + (TIM.levels ? ', as set' : ', four if each has ' + TIM.band + ' ms, else three') + '. ' +
      (band < 110 ? 'Shorter than correcting a movement under way takes (~110-170 ms): a chosen way by a learned rhythm only, not by seeing it.'
        : band < 150 ? 'Tight, about the eye-to-hand correction time: timing it ahead works; reacting to it needs a steady reaction (the test shows yours).'
        : band < 200 ? 'Comfortable for timing ahead; reacting works with a lead the test measured.' : 'Long: easy to pick, by timing or by reacting.'));
    if (TIM.discrete) P.push('<b>The way you want</b>, aimed at its middle: practised timing (±25 ms) ' + pc(25) + ', casual (±50 ms) ' + pc(50) + (RTT.sd ? ', reacting with your measured spread (±' + Math.round(RTT.sd) + ' ms) ' + pc(RTT.sd) : '') + '.');
    else { const rg = (LEVELS[n][0] - LEVELS[n][n - 1]) * BLS.shotStep, dpm = rg / Math.max(1, win * 1000), e = sd => (dpm * sd).toFixed(0) + '°';
      P.unshift('<b>Continuous aiming</b>: the way off the bat turns evenly over the window, ' + (rg > 0 ? 'from ' + (LEVELS[n][0] * BLS.shotStep) + '° to ' + (LEVELS[n][n - 1] * BLS.shotStep) + '° about the ideal shot (the levels below set the range and the wait)' : 'the ideal shot alone (one level)') + '; the arrow shows a release now\'s.');
      if (rg > 0) P.push('<b>The way you want</b>: ' + (dpm * 10).toFixed(1) + '° per 10 ms of the release - practised timing (±25 ms) within ±' + e(25) + ', casual (±50 ms) ±' + e(50) + (RTT.sd ? ', reacting with your measured spread (±' + Math.round(RTT.sd) + ' ms) ±' + e(RTT.sd) : '') + '.'); }
    P.push('<b>Lead</b> ' + L + ' ms (' + TIM.react + ' reaction + ' + TIM.lag + ' system): ' + (L < 250 ? 'a simple reaction (213-231 ms) and little of the setup\'s delay - reacting to a way you see, most releases come late: time it ahead, or measure your reaction.'
      : L < 330 ? 'a simple reaction and a usual setup\'s delay; choosing whether a way is the one takes longer (~280-400 ms) and the delay adds to it - the test measures yours.'
      : 'enough to see a way and choose it (~280-400 ms) with a usual setup\'s delay.') + (!TIM.discrete ? '' : TIM.mid ? ' Reacting that long to a way\'s showing lands in the middle of its releases.' : ' A way shows exactly the lead before its first release: a reaction quicker than the lead - half of them - lands a way early.'));
    P.push('<b>Wait</b>: after the release she may hold at the load up to ' + Lv.W.toFixed(2) + ' s before the strike' + (Lv.W > 0.35 ? ' - long: the strike can come well after the key.' : '.') +
      (TIM.discrete && TIM.ghosts ? ' The other ways as short arrows and the window\'s bar: the order seen ahead, for timing.' : '') + (TIM.discrete && TIM.click ? ' A click as the way changes: timing to a sound is steadier than to a flash.' : ''));
    if (rate < 1) P.push('Slowed to ' + rate + '×: in your time each way shows ~' + Math.round(band / rate) + ' ms.');
    el.innerHTML = P.join('<br>');
    // (the preset the settings are, if any)
    const pk = Object.keys(TPRE).find(k => Object.keys(TPRE[k].set).every(q => TIM[q] === TPRE[k].set[q]));
    for (const b of document.querySelectorAll('[data-tpre]')) b.classList.toggle('on', b.dataset.tpre === pk);
    $('#timePre').innerHTML = pk ? '<b>' + TPRE[pk].name + '</b>: ' + TPRE[pk].txt : 'Your own settings.';
  }
  // THE REACTION TEST (the card's button): 12 flashes 1.2-2.5 s apart in the middle of the view - 8 yellow, press J, X
  // or Space at once; 4 blue, do not: a go/no-go, choosing whether this is the one as picking a way does. From the
  // frame that draws a flash to the key's event: the whole loop (the display, the reaction, the keyboard); under 100 ms
  // too early (a guess); none in 1 s missed. The reaction time is set to its median less the system delay - the lead
  // is what was measured -, its spread kept for the card
  const RTT = { on: false, sd: null, msg: '' };
  const rtOut = () => { const el = $('#tmTestOut'); if (el) el.textContent = RTT.on ? 'Testing ' + (RTT.i + 1) + ' / ' + RTT.tr.length + ': yellow - press J, X or Space at once; blue - do not. Esc stops.' : RTT.msg; };
  const rtGap = () => performance.now() + 1200 + Math.random() * 1300;
  function rtStart() {
    const tr = [1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0];
    for (let i = tr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [tr[i], tr[j]] = [tr[j], tr[i]]; }
    Object.assign(RTT, { on: true, tr, i: 0, st: 'wait', next: performance.now() + 1500, go: [], fa: 0, early: 0, miss: 0, on0: null }); rtOut();
  }
  function rtStop() { RTT.on = false; RTT.msg = 'Stopped.'; rtOut(); }
  function rtNext() { RTT.i++; if (RTT.i >= RTT.tr.length) { rtEnd(); return; } RTT.st = 'wait'; RTT.next = rtGap(); rtOut(); }
  function rtKey(e) {
    if (RTT.st === 'show' && RTT.on0 != null) { const ms = e.timeStamp - RTT.on0;
      if (!RTT.tr[RTT.i]) RTT.fa++; else if (ms < 100) RTT.early++; else RTT.go.push(ms);
      rtNext(); }
    else { RTT.early++; RTT.next = rtGap(); }   // (before the flash: it waits again)
  }
  function rtEnd() {
    RTT.on = false; const g = RTT.go.slice().sort((a, b) => a - b), n = g.length;
    if (n < 4) { RTT.msg = 'Too few answers (' + n + ') - try again.'; rtOut(); return; }
    const med = n % 2 ? g[(n - 1) / 2] : (g[n / 2 - 1] + g[n / 2]) / 2, mean = g.reduce((a, b) => a + b, 0) / n;
    RTT.sd = Math.sqrt(g.reduce((a, b) => a + (b - mean) * (b - mean), 0) / (n - 1)); RTT.med = med;
    TIM.react = clampN(Math.round((med - TIM.lag) / 10) * 10, 0, 600); timSave(); timUI();
    RTT.msg = 'Measured ' + Math.round(med) + ' ms (median of ' + n + '), spread ±' + Math.round(RTT.sd) + ' ms' + (RTT.fa ? ', ' + RTT.fa + ' pressed at blue' : '') + (RTT.early ? ', ' + RTT.early + ' too early' : '') +
      (RTT.miss ? ', ' + RTT.miss + ' missed' : '') + ': the reaction time set to ' + TIM.react + ' ms - with the system delay a lead of ' + leadMs() + ' ms.';
    rtOut();
  }
  // (each frame: the flash due shown, one shown 1 s ended; drawn over the view - the frame that first draws it its onset)
  function drawTest() {
    if (!RTT.on) return;
    const now = performance.now();
    if (RTT.st === 'wait' && now >= RTT.next) { RTT.st = 'show'; RTT.on0 = null; }
    else if (RTT.st === 'show' && RTT.on0 != null && now - RTT.on0 > 1000) { if (RTT.tr[RTT.i]) RTT.miss++; rtNext(); }
    if (!RTT.on) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const cx = cv.width / 2, cy = cv.height / 2, R = 60 * dpr;
    ctx.fillStyle = 'rgba(10,16,20,0.85)'; ctx.fillRect(cx - 250 * dpr, cy - 100 * dpr, 500 * dpr, 230 * dpr);
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * Math.PI);
    if (RTT.st === 'show') { ctx.fillStyle = RTT.tr[RTT.i] ? '#ffe85a' : '#4a78c8'; ctx.fill(); if (RTT.on0 == null) RTT.on0 = now; }
    else { ctx.lineWidth = 2 * dpr; ctx.strokeStyle = '#5b6b75'; ctx.stroke(); }
    ctx.fillStyle = '#cfd8dc'; ctx.font = (13 * dpr) + 'px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('Yellow: press J, X or Space at once. Blue: do not.', cx, cy + R + 30 * dpr);
    ctx.fillText((RTT.i + 1) + ' / ' + RTT.tr.length + ' · Esc stops', cx, cy + R + 50 * dpr);
    ctx.textAlign = 'left';
  }
  if ($('#timing')) {
    for (const b of document.querySelectorAll('[data-tpre]')) b.onclick = () => { Object.assign(TIM, TPRE[b.dataset.tpre].set); timChanged(); timUI(); };
    for (const [id, k] of TIM_CB) $('#' + id).onchange = e => { TIM[k] = e.target.checked; if (k === 'click' && TIM.click) beep(0); timChanged(); };
    $('#tmTest').onclick = e => { e.target.blur(); if (RTT.on) rtStop(); else rtStart(); };
    $('#timeReset').onclick = () => { Object.assign(TIM, TIM0); timChanged(); timUI(); };
    timUI();
  }

  // ------------------------------------------------------------ keyboard
  const KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', KeyZ: 'jump', KeyK: 'jump' };
  // (the Crawler's up and down - along a wall; up is her jump too)
  const UDMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' };
  window.addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'INPUT' && e.target.type !== 'range' && e.target.type !== 'checkbox') return;
    // (the reaction test: its keys go to it)
    if (RTT.on) { if (e.code === 'Escape') { rtStop(); e.preventDefault(); return; }
      if (e.code === 'KeyJ' || e.code === 'KeyX' || e.code === 'Space') { if (!e.repeat) rtKey(e); e.preventDefault(); return; } }
    // (Tab: the keys drive the other one - her or the Crawler)
    if (e.code === 'Tab') { setCtl(ctl === 'player' ? 'crawler' : 'player'); e.preventDefault(); return; }
    const her = ctl === 'player';
    if (e.code === 'Space') { keys.drop = true; if (!keys.jump) { keys.jump = true; if (player && her) player.buf = PL.buffer; } e.preventDefault(); return; }
    if (e.key === 'Shift') { keys.walk = true; return; }
    if (e.code === 'KeyC') { if (!keys.cart && player && her) player.cartBuf = PL.buffer; keys.cart = true; e.preventDefault(); return; }
    // (the bat swing: J or X held; while it is held up aims instead of jumping)
    if ((e.code === 'KeyJ' || e.code === 'KeyX') && !e.ctrlKey && !e.metaKey) { keys.swing = true; cam.follow = true; e.preventDefault(); return; }
    // (B: the Crawler pitches a ball in front of her)
    if (e.code === 'KeyB' && !e.repeat) { throwBall(); e.preventDefault(); return; }
    const ud = UDMAP[e.code];
    if (ud) { keys[ud] = true; e.preventDefault(); if (!KEYMAP[e.code] || (keys.swing && her)) { cam.follow = true; return; } }
    const k = KEYMAP[e.code];
    if (k) { if (k === 'jump' && !keys.jump && player && her) player.buf = PL.buffer; keys[k] = true; cam.follow = true; e.preventDefault(); return; }
    if (e.code === 'KeyR') { if (her) { spawn(); ACT.anchors = null; ACT.mode = 'idle'; } else crSpawn(); }
    else if (e.code === 'Escape') draft = null;
    else if (e.code === 'Enter' && draft && draft.kind === 'poly') finishPoly(draft.pts);
    else if (e.code === 'Backspace' && draft && draft.kind === 'poly') { draft.pts.pop(); if (!draft.pts.length) draft = null; e.preventDefault(); }
    else if (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)) $('#undo').click();
    else if (e.code === 'KeyP') $('#pause').click();
    else if (e.code === 'Digit1') setTool('rect'); else if (e.code === 'Digit2') setTool('poly'); else if (e.code === 'Digit3') setTool('free');
    else if (e.code === 'Digit4') setTool('erase'); else if (e.code === 'Digit5') setTool('player');
  });
  window.addEventListener('keyup', e => {
    if (e.code === 'Space') { keys.jump = false; keys.drop = false; return; }
    if (e.key === 'Shift') { keys.walk = false; return; }
    if (e.code === 'KeyC') { keys.cart = false; return; }
    if (e.code === 'KeyJ' || e.code === 'KeyX') { keys.swing = false; return; }
    const ud = UDMAP[e.code]; if (ud) keys[ud] = false;
    const k = KEYMAP[e.code]; if (k) keys[k] = false;
  });
  window.addEventListener('blur', () => { keys.left = keys.right = keys.jump = keys.walk = keys.cart = keys.up = keys.down = keys.drop = keys.swing = false; });

  // ------------------------------------------------------------ loop
  let lastT = 0, acc = 0;
  function frame(t) {
    const real = Math.min(0.05, lastT ? (t - lastT) / 1000 : 0); lastT = t;
    const dt = paused ? 0 : real * rate;
    acc += dt;
    while (acc >= STEP) { player.px = player.x; player.py = player.y; player.pvx = player.vx; player.pvy = player.vy; player.pcphi = player.cphi; step(STEP); ballsStep(STEP); acc -= STEP; STEPN++; }
    const a = acc / STEP; player.ra = a;
    for (const b of BALLS) { b.rx = b.px + (b.x - b.px) * a; b.ry = b.py + (b.y - b.py) * a; b.rrot = (b.prot != null ? b.prot : b.rot || 0) + ((b.rot || 0) - (b.prot != null ? b.prot : b.rot || 0)) * a; }
    player.rx = player.px + (player.x - player.px) * a; player.ry = player.py + (player.y - player.py) * a;
    player.rcphi = player.pcphi + (player.cphi - player.pcphi) * a;   // (the climb's phase too)
    // (the speed too, between the last two steps: slowed down a step comes every few frames, and the poses that follow
    // the speed - the stride, the lean, a stop - changed in those frames only)
    player.rvx = player.pvx != null ? player.pvx + (player.vx - player.pvx) * a : player.vx; player.rvy = player.pvy != null ? player.pvy + (player.vy - player.pvy) * a : player.vy;
    const vw = cv.width / dpr / cam.zoom, vh = cv.height / dpr / cam.zoom;
    // (the camera follows the one the keys drive)
    const proj = animate(dt), cproj = crAnimate(dt), cp = CRA.state.pose.pos;
    ballsHit(); ballsPredict();
    const fx = ctl === 'crawler' ? cp[0] : player.rx, fy = ctl === 'crawler' ? cp[1] : player.ry - boxH(player) / 2;
    if (cam.follow) { const k = 1 - Math.exp(-7.7 * real); cam.x += (fx - vw / 2 - cam.x) * k; cam.y += (fy - vh * 0.6 - cam.y) * k; }
    draw(proj, cproj);
    if ($('#speedCard').open) speedEd.draw();
    if ($('#jumpCard').open) jumpEd.draw();
    if ($('#climbCard').open) climbEd.draw();
    requestAnimationFrame(frame);
  }
  // the strike drawn: the barrel's trail (the last 0.14 s; its hitting part bright), the contact (a ring at the centre
  // of percussion, an arrow along the aim as long as the bat was fast, the speed, the charge)
  function drawSwing(s, what) {
    const P = v => [v[0] + PROJ.px * v[2], v[1] - PROJ.py * v[2]], now = ACT.simT;
    if (what === 'trail') {
      for (let i = 1; i < TRAIL.length; i++) {
        const e0 = TRAIL[i - 1], e1 = TRAIL[i], age = (now - e1.t) / 0.14, al = Math.max(0, 1 - age) * (e1.on ? 0.55 : 0.22);
        if (al <= 0.01) continue;
        const pts = [P(e0.a), P(e0.b), P(e1.b), P(e1.a)];
        ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const q of pts) ctx.lineTo(q[0], q[1]); ctx.closePath();
        ctx.fillStyle = e1.on ? 'rgba(255,214,120,' + al.toFixed(3) + ')' : 'rgba(200,225,255,' + al.toFixed(3) + ')'; ctx.fill();
      }
      return;
    }
    if (!CONTACT || now - CONTACT.t > 0.35) return;
    const k = (now - CONTACT.t) / 0.35, c = P(CONTACT.at), d = CONTACT.dir, L = CONTACT.v * 1.2;
    ctx.lineWidth = 1.5 / s; ctx.strokeStyle = 'rgba(255,240,180,' + (1 - k).toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(c[0], c[1], 2 + 6 * k, 0, 2 * Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(c[0] + d[0] * L, c[1] + d[1] * L); ctx.stroke();
    ctx.fillStyle = 'rgba(255,240,180,' + (1 - k).toFixed(3) + ')'; ctx.font = (11 / s) + 'px system-ui';
    ctx.fillText(CONTACT.v.toFixed(1) + ' m/s · ' + Math.round(CONTACT.c * 100) + ' % · ' + (CONTACT.two ? 'two hands' : 'one hand'), c[0] + 3, c[1] - 4);
  }
  // CONTINUOUS AIMING's arrow (the user, 2026-12-18: no paths, a clear arrow the way the pod will go off the bat): from
  // where the bat will meet it, ARROW px long on the screen at any zoom, yellow on a dark edge
  const ARROW = { len: 72, w: 3, head: 15, headW: 8, edge: 3 };
  function shotArrow(at, d, s) {
    const px = dpr / s, A = ARROW, L = A.len * px, hl = A.head * px, hw = A.headW * px, x0 = at[0], y0 = at[1];
    const ex = x0 + d[0] * L, ey = y0 + d[1] * L, bx = ex - d[0] * hl, by = ey - d[1] * hl, nx = -d[1], ny = d[0];
    const head = () => { ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(bx + nx * hw, by + ny * hw); ctx.lineTo(bx - nx * hw, by - ny * hw); ctx.closePath(); };
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [col, w] of [['rgba(14,22,28,0.85)', A.w + 2 * A.edge], ['rgba(255,226,70,1)', A.w]]) {
      ctx.strokeStyle = col; ctx.lineWidth = w * px; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(bx, by); ctx.stroke();
      head(); ctx.fillStyle = col; ctx.fill(); if (w > A.w) ctx.stroke();
    }
    ctx.restore();
  }
  // the pods; their paths ahead (a pitch's flight, a hit's way, dashed) - discrete aiming: and a release or a tap now's
  // (bright, its bounces ringed, the bat's meeting point and the speed off it); continuous aiming: its arrow
  function drawBalls(s) {
    // the pod no smaller on screen than 3 px (a 12 cm pod is 1.5 px at the zoom out)
    // (a path drawn no longer than BLS.pathLen m from where the pod is - the user, 2026-12-16: about ten metres; line
    // gives the last point it drew, rings the bounces before it)
    // (Lm: another length; end: given, gets the last point drawn and the way there)
    const r = Math.max(BLS.size / 8, 3 * dpr / s), Lmax = BLS.pathLen * 25;
    const line = (pts, i0, from, Lm, end) => { const LM = Lm || Lmax; ctx.beginPath(); ctx.moveTo(from[0], from[1]); let L = 0, q = from, i = i0, e = from, dv = null;
      for (; i < pts.length; i++) { const dl = Math.hypot(pts[i][0] - q[0], pts[i][1] - q[1]); if (dl < 1e-9) continue; dv = [(pts[i][0] - q[0]) / dl, (pts[i][1] - q[1]) / dl];
        if (L + dl > LM) { const k = (LM - L) / dl; e = [q[0] + (pts[i][0] - q[0]) * k, q[1] + (pts[i][1] - q[1]) * k]; ctx.lineTo(e[0], e[1]); break; }
        L += dl; ctx.lineTo(pts[i][0], pts[i][1]); q = e = pts[i]; }
      ctx.stroke(); if (end) { end.p = e; end.d = dv; } return i; };
    const rings = (bs, i0, i1, col) => { ctx.strokeStyle = col; for (const q of bs) if (q[2] == null || (q[2] >= i0 && q[2] < i1)) { ctx.beginPath(); ctx.arc(q[0], q[1], 2.2 / s * 1.5, 0, 2 * Math.PI); ctx.stroke(); } };
    if (BLS.show) {
      ctx.lineWidth = 1.2 / s; ctx.setLineDash([3 / s, 3 / s]);
      for (const b of BALLS) { if (!b.path || b.rest) continue; const i0 = Math.max(1, Math.round((b.t - (b.pathT0 || 0)) / STEP) + 1); if (i0 >= b.path.pts.length) continue;
        const col = b.kind === 'hit' ? 'rgba(255,200,120,0.6)' : 'rgba(170,220,255,0.6)'; ctx.strokeStyle = col; const i1 = line(b.path.pts, i0, [b.rx, b.ry]); ctx.setLineDash([]); rings(b.path.bounces, i0, i1, col); ctx.setLineDash([3 / s, 3 / s]); }
      ctx.setLineDash([]);
      // (discrete aiming's: the way lit as a path, the others' sketches, the window's bar)
      if (PRED && TIM.discrete) {
        // (the window's other ways, faint and finer - TIM.ghosts: their start only, GHOST.len m - on screen no shorter
        // than GHOST.px -, an arrowhead at its end)
        const px = dpr / s, tx = PRED.at[0] + 8 * px, ty = PRED.at[1] - 12 * px;
        if (PRED.ghosts) { ctx.lineWidth = 1.2 / s; ctx.strokeStyle = 'rgba(255,232,90,0.5)'; const Lg = Math.min(Lmax, Math.max(GHOST.len * 25, GHOST.px * px)), ah = GHOST.head * px;
          for (const g of PRED.ghosts) { const end = {}; line(g.path.pts, 1, PRED.at, Lg, end); if (!end.d) continue;
            const e = end.p, u = end.d; ctx.beginPath(); ctx.moveTo(e[0] - ah * (u[0] + 0.6 * u[1]), e[1] - ah * (u[1] - 0.6 * u[0])); ctx.lineTo(e[0], e[1]);
            ctx.lineTo(e[0] - ah * (u[0] - 0.6 * u[1]), e[1] - ah * (u[1] + 0.6 * u[0])); ctx.stroke(); } }
        // (the way lit, its bounces, the bat's meeting point and the label - not while it waits for the first's middle)
        if (!PRED.dim) {
          ctx.lineWidth = 1.6 / s; ctx.strokeStyle = 'rgba(255,232,90,0.9)'; ctx.setLineDash([5 / s, 3 / s]); const i1 = line(PRED.path.pts, 1, PRED.at); ctx.setLineDash([]);
          rings(PRED.path.bounces, 0, i1, 'rgba(255,232,90,0.9)');
          ctx.beginPath(); ctx.arc(PRED.at[0], PRED.at[1], 3.5 / s * 1.5, 0, 2 * Math.PI); ctx.stroke();
          // the label above the hit, on a dark ground so the path under it stays apart
          const nb = PRED.path.bounces.filter(q => q[2] < i1).length, txt = (PRED.tap ? 'tap now: ' : 'release now: ') + PRED.v.toFixed(1) + ' m/s, ' + nb + (nb === 1 ? ' bounce' : ' bounces');
          ctx.font = (11 * px) + 'px system-ui'; const tw = ctx.measureText(txt).width;
          ctx.fillStyle = 'rgba(14,22,28,0.75)'; ctx.fillRect(tx - 3 * px, ty - 11 * px, tw + 6 * px, 15 * px);
          ctx.fillStyle = 'rgba(255,232,90,0.95)'; ctx.fillText(txt, tx, ty);
        }
        // the window's bar under it (TIM.ghosts): its ways left to right as the releases come - the one drawn lit -, and
        // where in it the way drawn is
        if (PRED.ghosts && PRED.uS != null) { const n = PRED.n, bw = 84 * px, bh = 5 * px, by = ty + 7 * px, j0 = PRED.dim ? -1 : LEVELS[n].indexOf(PRED.k);
          ctx.fillStyle = 'rgba(14,22,28,0.75)'; ctx.fillRect(tx - 3 * px, by - 3 * px, bw + 6 * px, bh + 6 * px);
          for (let j = 0; j < n; j++) { ctx.fillStyle = j === j0 ? 'rgba(255,232,90,0.95)' : 'rgba(255,232,90,0.25)'; ctx.fillRect(tx + j * bw / n + 0.5 * px, by, bw / n - px, bh); }
          ctx.fillStyle = '#ffffff'; ctx.fillRect(tx + Math.max(-0.1, PRED.uS) * bw - 0.75 * px, by - 2 * px, 1.5 * px, bh + 4 * px); }
      }
    }
    // continuous aiming's: the arrow
    if (PRED && !TIM.discrete && PRED.d) shotArrow(PRED.at, PRED.d, s);
    // a seed pod: a husk longer than wide (its length the physics' circle), lit from above, a seam along it and a stem
    // at one end - turned as it tumbles (rot, its last two steps' between) [D]
    for (const b of BALLS) {
      ctx.save(); ctx.translate(b.rx, b.ry); ctx.rotate(b.rrot || 0);
      const g = ctx.createRadialGradient(-0.3 * r, -0.35 * r, 0.1 * r, 0, 0, 1.1 * r); g.addColorStop(0, '#c9b46a'); g.addColorStop(1, '#6f6127');
      ctx.beginPath(); ctx.ellipse(0, 0, r, 0.66 * r, 0, 0, 2 * Math.PI); ctx.fillStyle = g; ctx.fill();
      ctx.lineWidth = 0.8 / s; ctx.strokeStyle = '#3d3414'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-0.86 * r, 0.05 * r); ctx.quadraticCurveTo(0, -0.3 * r, 0.86 * r, 0.05 * r); ctx.lineWidth = 0.6 / s; ctx.strokeStyle = '#4d421b'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0.95 * r, 0); ctx.quadraticCurveTo(1.2 * r, -0.05 * r, 1.32 * r, -0.22 * r); ctx.lineWidth = Math.max(0.5 / s, 0.12 * r); ctx.strokeStyle = '#5a4a1e'; ctx.stroke();
      ctx.restore();
    }
  }
  function draw(proj, cproj) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#18242c'; ctx.fillRect(0, 0, cv.width, cv.height);
    const s = cam.zoom * dpr;
    ctx.setTransform(s, 0, 0, s, -cam.x * s, -cam.y * s);
    // grid: 1 m (25 u)
    const x0 = Math.floor(cam.x / 25) * 25, x1 = cam.x + cv.width / s, y0 = Math.floor(cam.y / 25) * 25, y1 = cam.y + cv.height / s;
    ctx.lineWidth = 1 / s; ctx.strokeStyle = '#22323c'; ctx.beginPath();
    for (let x = x0; x < x1; x += 25) { ctx.moveTo(x, y0); ctx.lineTo(x, y1); }
    for (let y = y0; y < y1; y += 25) { ctx.moveTo(x0, y); ctx.lineTo(x1, y); }
    ctx.stroke();
    ctx.strokeStyle = '#4a5a64'; ctx.strokeRect(0, 0, W, H);
    // obstacles
    ctx.beginPath();
    for (const p of polys) { if (p.length < 3) continue; ctx.moveTo(p[0][0], p[0][1]); for (const q of p) ctx.lineTo(q[0], q[1]); ctx.closePath(); }
    ctx.fillStyle = '#6d6252'; ctx.fill('nonzero');
    ctx.lineWidth = 1.2 / s; ctx.strokeStyle = '#a89878'; ctx.stroke();
    // draft
    if (draft) {
      ctx.lineWidth = 1.5 / s; ctx.strokeStyle = '#ffd24a'; ctx.fillStyle = 'rgba(255,210,74,0.15)'; ctx.beginPath();
      const pts = draft.kind === 'rect' ? rect(draft.a[0], draft.a[1], draft.b[0], draft.b[1]) : draft.kind === 'poly' ? draft.pts.concat([mouse]) : draft.pts;
      ctx.moveTo(pts[0][0], pts[0][1]); for (const q of pts) ctx.lineTo(q[0], q[1]); if (draft.kind !== 'poly') ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    // the players: the one the keys drive on top
    const boxes = $('#box').checked, ol = Math.max(0.12, 0.9 / s);
    const drawHer = () => { if (boxes) { ctx.lineWidth = 1 / s; ctx.strokeStyle = '#e8523f'; ctx.strokeRect(player.rx - PL.w / 2, player.ry - boxH(player), PL.w, boxH(player)); }
      Rock.render.actor.draw(ctx, proj, { light: null, outline: ol }); };
    // (its box turned with it: the surface below it at its ride height)
    const drawCrawler = () => { if (boxes) { const cp = CRA.state.pose; ctx.save(); ctx.translate(cp.pos[0], cp.pos[1]); ctx.rotate(-cp.pitch); ctx.lineWidth = 1 / s; ctx.strokeStyle = '#4fc3e8';
        ctx.strokeRect(-crW() / 2, crRide() - crH(), crW(), crH()); ctx.restore(); }
      Rock.render.actor.draw(ctx, cproj, { light: null, outline: ol, palette: cproj.palette || Rock.crawler.PALETTE });
      // (its way ahead - the user, 2026-12-17: to judge where it goes: the ghost's centre and its case every step of the
      // way, the swinging feet's targets as crosses)
      const cp = CRA.state.pose;
      if ($('#crWay') && $('#crWay').checked && cp) {
        ctx.lineWidth = 1 / s;
        if (cp.way && cp.way.length > 1) {
          ctx.strokeStyle = 'rgba(255,214,90,0.9)'; ctx.beginPath(); cp.way.forEach((g, k) => k ? ctx.lineTo(g.p[0], g.p[1]) : ctx.moveTo(g.p[0], g.p[1])); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,214,90,0.35)';
          for (const g of cp.way) { ctx.save(); ctx.translate(g.p[0], g.p[1]); ctx.rotate(-g.a); ctx.strokeRect(-crRig.L / 8, -crRig.Hb / 8, crRig.L / 4, crRig.Hb / 4); ctx.restore(); }
        }
        ctx.strokeStyle = '#ff5a7a'; ctx.lineWidth = 1.5 / s;
        const Pd = Rock.actor.project.projector(PROJ.px, PROJ.py).P;
        for (const l of cp.legs) if (l.to) { const q = Pd(l.to), r = 1.6;
          ctx.beginPath(); ctx.moveTo(q[0] - r, q[1] - r); ctx.lineTo(q[0] + r, q[1] + r); ctx.moveTo(q[0] - r, q[1] + r); ctx.lineTo(q[0] + r, q[1] - r); ctx.stroke(); }
      } };
    if (ctl === 'crawler') { drawHer(); drawCrawler(); } else { drawCrawler(); if (SWG.show) drawSwing(s, 'trail'); drawHer(); }
    if (SWG.show && ctl !== 'crawler') drawSwing(s, 'contact');
    drawBalls(s);
    drawTest();
    // status (of the one the keys drive)
    if (ctl === 'crawler') {
      const cp = CRA.state.pose, gp = cp && cp.gp;
      const ca = Math.cos(cp.pitch), on = ca > 0.7 ? '' : ca < -0.7 ? ' on the ceiling' : ' on a wall';
      $('#hud').textContent = 'Crawler ' + (cp.speed / 25).toFixed(1) + ' m/s  ' + (cp && cp.air ? 'in the air' : (gp ? gp.gait + ' (duty ' + gp.duty.toFixed(2) + ', cycle ' + gp.T.toFixed(2) + ' s, Fr ' + gp.Fr.toFixed(2) + ')' : '') + on) +
        '   ' + polys.length + ' obstacles';
      return;
    }
    const g = ACT.gait.params, sw = ACT.swing, swTxt = sw.ph === 'wind' ? '   swing: charging ' + Math.round(sw.c * 100) + ' %' + (sw.tw > 0.5 ? ', two hands' : '')
      : sw.ph === 'strike' ? '   swing: strike' : CONTACT && ACT.simT - CONTACT.t < 1.5 ? '   swing: ' + CONTACT.v.toFixed(1) + ' m/s at contact' : '';
    const hb = BALLS.length ? BALLS[BALLS.length - 1] : null;
    const blTxt = PRED && !PRED.dim ? (PRED.tap ? '   tap now: a hit, ' : '   release now: a hit, ') + PRED.v.toFixed(1) + ' m/s' : hb && hb.kind === 'hit' && ACT.simT - hb.hitT < 2 ? '   pod hit: ' + hb.hitV.toFixed(1) + ' m/s'
      : BALLMSG && ACT.simT - BALLMSG.t < 2.5 ? '   ' + BALLMSG.text : '';
    $('#hud').textContent = (Math.abs(player.vx) / 25).toFixed(1) + ' m/s  ' + ACT.mode + (ACT.mode === 'gait' && g ? (g.run ? ' (run)' : ' (walk)') : '') +
      (player.onGround ? '' : '  in the air') + swTxt + blTxt + '   ' + polys.length + ' obstacles';
  }

  spawn(); crSpawn(); setTool('rect');
  window.PlayerAnim = { get player() { return player; }, get act() { return ACT; }, get polys() { return polys; }, keys, place, groundAt, surfaceAt, solidAt, cam, testLevel, obstacleLevel, crawlerLevel, change,
    swing: { get state() { return ACT.swing; }, get contact() { return CONTACT; }, get trail() { return TRAIL; }, settings: SWG, hit: swingHit },
    ball: { get balls() { return BALLS; }, get pred() { return PRED; }, settings: BLS, pitch: throwBall },
    timing: { settings: TIM, test: RTT, testStart: rtStart, get stat() { return TSTAT; }, get ticks() { return TICK.n; }, info: timInfo },
    get crawler() { return CRA.state.pose; }, get crRig() { return crRig; }, crawlerAnim: CRA, crPlace, setCtl, get ctl() { return ctl; }, CRD, CRP, crawlRebuild };
  requestAnimationFrame(frame);
})();
