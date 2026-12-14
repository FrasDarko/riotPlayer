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
  const W = 2400, H = 700, FLOOR = 560, RES = 2, STORE = 'playerAnim.course.v1';
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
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
    for (let i = 0; i < 6; i++) P.push(rect(1900 + i * 14, FLOOR - 30 + i * 5, 2010, FLOOR - 25 + i * 5));
    P.push(rect(1900, FLOOR - 30, 1910, FLOOR));
    P.push(rect(W - 30, FLOOR - 120, W, FLOOR));                                 // the end wall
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
  // while empty (at most 24 u; more is a gap), then halved to 1/32 unit
  function groundAt(x, yNear) {
    const step = 0.5;
    let a, b;
    if (solidAt(x, yNear)) {
      let y = yNear; for (let k = 0; solidAt(x, y - step); k++) { if (k * step >= 16) return null; y -= step; }
      a = y - step; b = y;
    } else {
      let y = yNear; for (let k = 0; !solidAt(x, y + step); k++) { if (k * step >= 24) return null; y += step; }
      a = y; b = y + step;
    }
    for (let i = 0; i < 4; i++) { const m = (a + b) / 2; if (solidAt(x, m)) b = m; else a = m; }
    return (a + b) / 2;
  }

  // ------------------------------------------------------------ player physics (as in the rock-terrain demo)
  const PL = { w: 18, h: 44, run: 240, walk: 35, accG: 2600, accA: 1500, grav: 2200, jump: 720, jump2: 640,
    maxFall: 1100, step: 14, coyote: 0.09, buffer: 0.12, cut: 0.42, rollH: 0.75 };   // (rollH: the animation's, m - see M.ROLL)
  const STEP = 1 / 120;
  const keys = { left: false, right: false, jump: false, walk: false };
  let player = null;
  const settleP = p => { p.px = p.rx = p.x; p.py = p.ry = p.y; };
  function hit(x, y) {
    const x0 = x - PL.w / 2, x1 = x + PL.w / 2 - 0.01, y0 = y - PL.h, y1 = y - 0.01;
    for (let yy = y0; yy < y1; yy += 0.9) if (solidAt(x0, yy) || solidAt(x1, yy)) return true;
    for (let xx = x0; xx < x1; xx += 0.9) if (solidAt(xx, y0) || solidAt(xx, y1)) return true;
    return solidAt(x1, y1) || solidAt(x0, y1);
  }
  function place(x, y) {
    x = clamp(x, PL.w / 2, W - PL.w / 2);
    let yy = clamp(y, PL.h + 1, H - 1);
    while (yy > PL.h + 1 && hit(x, yy)) yy--;
    player = Object.assign(player || {}, { x, y: yy, vx: 0, vy: 0, onGround: false, jumps: 1, coyote: 0, buf: 0, face: player ? player.face : 1 });
    settleP(player);
  }
  function spawn() { place(60, FLOOR - 1); }
  function step(dt) {
    const p = player, dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (dir) p.face = dir;
    const target = dir * (keys.walk ? PL.walk : PL.run), a = (p.onGround ? PL.accG : PL.accA) * dt;
    p.vx = p.vx < target ? Math.min(target, p.vx + a) : Math.max(target, p.vx - a);
    p.coyote = p.onGround ? PL.coyote : Math.max(0, p.coyote - dt);
    p.buf = Math.max(0, p.buf - dt);
    if (p.buf > 0) {
      if (p.onGround || p.coyote > 0) { p.vy = -PL.jump; p.jumps = 1; p.buf = 0; p.coyote = 0; p.onGround = false; }
      else if (p.jumps < 2) { p.vy = -PL.jump2; p.jumps = 2; p.buf = 0; }
    }
    if (!keys.jump && p.vy < -PL.jump * PL.cut) p.vy = -PL.jump * PL.cut;   // released early: a lower jump
    p.vy = Math.min(PL.maxFall, p.vy + PL.grav * dt);
    let dx = p.vx * dt;
    while (Math.abs(dx) > 1e-6) {
      const s = Math.sign(dx) * Math.min(1, Math.abs(dx));
      if (!hit(p.x + s, p.y)) p.x += s;
      else {
        let up = 0;
        if (p.onGround) for (let k = 1; k <= PL.step; k++) if (!hit(p.x + s, p.y - k)) { up = k; break; }
        if (up) { p.x += s; p.y -= up; } else { p.vx = 0; break; }
      }
      dx -= s;
    }
    const was = p.onGround;
    p.onGround = false;
    let dy = p.vy * dt;
    while (Math.abs(dy) > 1e-6) {
      const s = Math.sign(dy) * Math.min(1, Math.abs(dy));
      if (!hit(p.x, p.y + s)) p.y += s;
      else { if (s > 0) { p.onGround = true; p.jumps = 0; } p.vy = 0; break; }
      dy -= s;
    }
    if (was && !p.onGround && p.vy >= 0) {
      for (let k = 1; k <= PL.step; k++) if (hit(p.x, p.y + k)) { p.y += k - 1; p.onGround = true; p.vy = 0; p.jumps = 0; break; }
    }
    p.x = clamp(p.x, PL.w / 2, W - PL.w / 2);
    if (p.y > H + 60) spawn();
  }

  // ------------------------------------------------------------ the animated player (as drawPlayer in the demo)
  const ACT = { rig: null, state: {}, idle: {}, gait: {}, air: {}, roll: {}, style: {}, mode: 'idle', anchors: null, settle: null, yaw: 0, exertion: 0,
    cheat: { pelvis: 10, chest: 20, head: 25 }, styleLevel: 0.5, simT: 0 };
  const PROJ = { px: 0, py: 0.4 };
  const UPPER = ['spine1', 'spine2', 'spine3', 'neck', 'head'].concat(...['R', 'L'].map(s => ['clavicle_', 'upperarm_', 'forearm_', 'hand_'].map(b => b + s)));
  function animate(dt) {   // dt: simulated seconds since the last frame
    const p = player, x = p.rx, y = p.ry;
    const R = Rock.actor.rig, M = Rock.actor.motion, rig = ACT.rig || (ACT.rig = R.build(R.DEFAULT)), target = p.face < 0 ? -180 : 0;
    ACT.simT += dt;
    // (not in a roll: it goes on the way it started)
    if (ACT.mode !== 'roll') { ACT.yaw += (target - ACT.yaw) * (1 - Math.exp(-dt / 0.05)); if (Math.abs(target - ACT.yaw) < 0.5) ACT.yaw = target; }
    const sp = Math.abs(p.vx), rec = M.IDLE.recovery;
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
    const opts = { cheat: ACT.cheat }, stand = R.POSES.stand, gin = { x, y, vx: p.vx, dt, yaw: ACT.yaw, cheat: ACT.cheat, base: stand, ground: groundAt, brake };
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
    const carryOf = p0 => { if (!ACT.lastPose || ACT.lastX == null) return null;
      const dx = (ACT.lastPose.root[0] - ACT.lastX) - (p0.root[0] - x), dy = (ACT.lastPose.root[1] - ACT.lastY) - (p0.root[1] - y);
      const c = { dy: Math.max(0, dy / rig.S), back: -dx * dirF / rig.S, t: 0 }; return c.dy + Math.abs(c.back) > 0.5 ? c : null; };
    const withCarry = b => { const c = ACT.carry, k = c ? Math.exp(-c.t / 0.12) : 0;
      return c && k > 1e-3 ? { drop: (b ? b.drop : 0) + c.dy * k, back: (b ? b.back : 0) + c.back * k, lean: b ? b.lean : 0 } : b; };
    // ground <-> air: a jump at once, a fall off a ledge after 0.06 s (not every bump in the floor)
    ACT.offT = p.onGround ? 0 : (ACT.offT || 0) + dt;
    if (ACT.mode !== 'air' && !p.onGround && (p.vy < -60 || ACT.offT > 0.06)) {
      const F = ACT.gait.feet, dir = p.face < 0 ? -1 : 1;
      // (from a run the swing leg leads, the stance leg pushes off)
      const lead = ACT.mode !== 'gait' || !F ? null : F.R.stance && !F.L.stance ? 'L' : F.L.stance && !F.R.stance ? 'R' : (F.R.ankle[0] - F.L.ankle[0]) * dir > 0 ? 'R' : 'L';
      M.airStart(rig, ACT.air, { kind: p.vy < -60 ? 'jump' : 'fall', prevPose: ACT.lastPose, prevY: ACT.lastY, lead, run: Math.min(1, sp / 125) });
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
        if (sp > 15) { ACT.carry = carryOf(M.gaitStart(rig, ACT.gait, gin, feet, { pose: ACT.lastPose })); ACT.mode = 'gait'; }
        else { ACT.mode = 'idle'; ACT.anchors = feet; ACT.settle = null; ACT.handover = true; }
      }
    } else if (ACT.mode === 'roll' && ACT.roll.done) {
      // out of the roll's crouch: its depth against the next generator's pelvis (the gait's, probed without offsets; the
      // standing one for the idle) rises like a landing's recovery (M.landAt, 0.35 s), with its trunk lean; what is left
      // goes as a hand-over; the upper body blends from the roll's in ACT.ubBlend's time
      const rf = ACT.roll.feet, lr = ACT.lastPose.root, moving = sp > 15;
      const nr = moving ? M.gaitStart(rig, ACT.gait, Object.assign({}, gin, { brake: null }), rf, { pose: ACT.lastPose, at: 0.5 }).root : R.ground(rig, { j: stand, yaw: ACT.yaw }, x, y, opts).root;
      const exitL = { tp: 0, drop: Math.max(0, ((lr[1] - ACT.lastY) - (nr[1] - y)) / rig.S), back: -((lr[0] - ACT.lastX) - (nr[0] - x)) * dirF / rig.S,
        lean: M.ROLL.keys[M.ROLL.keys.length - 1][2], knee: 0, rec: 0.35 };
      ACT.absorb = { t: 0, L: exitL, k: M.landAt(0, exitL) };
      gin.brake = brake = sumBrake();
      ACT.ubBlend = { from: ACT.lastPose, t: 0, ids: UPPER.slice() };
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
    // idle <-> gait (0.6 m/s to start, below 0.3 m/s on the ground to stop); stopping: settling steps
    if (ACT.mode === 'idle' && p.onGround && sp > 15) {
      M.gaitStart(rig, ACT.gait, gin, ACT.lastFeet || tplFeet()); ACT.mode = 'gait'; ACT.anchors = null; ACT.settle = null;
    } else if (ACT.mode === 'gait' && p.onGround && sp < 7.5) {
      const tf = tplFeet(), an = {}, se = {}, dur = 0.28, steps = [];
      for (const s of ['R', 'L']) { const f = ACT.gait.feet[s], off = Math.abs(f.ankle[0] - tf[s][0]);
        if (!f.stance || off > 5) steps.push({ s, air: !f.stance, off }); else an[s] = f.ankle.slice(); }
      steps.sort((a, b) => (b.air - a.air) || (b.off - a.off));
      steps.forEach((k, i) => { an[k.s] = tf[k.s]; se[k.s] = { from: ACT.gait.feet[k.s].ankle.slice(), t: -i * 0.6 * dur, dur }; });
      ACT.mode = 'idle'; ACT.anchors = an; ACT.settle = se; ACT.handover = true;
    }
    let pose;
    if (ACT.mode === 'roll') {
      pose = M.roll(rig, ACT.roll, { x, y, vx: p.vx, dt, yaw: ACT.yaw, cheat: ACT.cheat, base: stand, ground: groundAt });
      ACT.lastFeet = ACT.roll.feet;
    } else if (ACT.mode === 'air') {
      pose = M.air(rig, ACT.air, { x, y, vx: p.vx, vy: p.vy, g: PL.grav, maxFall: PL.maxFall, dt, yaw: ACT.yaw, cheat: ACT.cheat, base: stand, ground: groundAt, hw: PL.w / 2 - 1 });
      ACT.vyAir = p.vy;
    } else if (ACT.mode === 'gait') {
      if (ACT.carry) { ACT.carry.t += dt; if (ACT.carry.t > 0.8) ACT.carry = null; }
      const gc = Object.assign({}, gin, { brake: withCarry(brake) });
      // (a moment in the air - a bump, the first 0.06 s off a ledge: the gait holds)
      pose = M.gait(rig, ACT.gait, p.onGround ? gc : Object.assign(gc, { x: ACT.gait.x != null ? ACT.gait.x : x, air: true }));
      ACT.lastFeet = { R: ACT.gait.feet.R.ankle, L: ACT.gait.feet.L.ankle };
    } else {
      if (ACT.settle) for (const s in ACT.settle) ACT.settle[s].t += dt;
      if (ACT.anchors && Math.abs((ACT.anchors.R[0] + ACT.anchors.L[0]) / 2 - x) > 12) { ACT.anchors = null; ACT.settle = null; }
      if (!ACT.anchors && p.onGround) ACT.anchors = tplFeet();
      const idleAt = b => M.idle(rig, ACT.simT, { yaw: ACT.yaw, x, y, exertion: ACT.exertion, state: ACT.idle, cheat: ACT.cheat, anchors: ACT.anchors, settle: ACT.settle, brake: b });
      if (ACT.handover) { ACT.carry = carryOf(idleAt(brake)); ACT.handover = false; }
      else if (ACT.carry) { ACT.carry.t += dt; if (ACT.carry.t > 0.8) ACT.carry = null; }
      pose = idleAt(withCarry(brake));
      ACT.lastFeet = ACT.anchors || null;
    }
    // (after a roll: the upper body (and a swinging leg) from the roll's last pose into the generator's, in 0.15 s - the
    // feet on the ground stay where the generator plants them)
    if (ACT.ubBlend && ACT.mode !== 'roll') {
      const B = ACT.ubBlend; B.t += dt;
      const w = Math.min(1, B.t / 0.15), k = w * w * (3 - 2 * w);
      if (k >= 1 || ACT.mode === 'air') ACT.ubBlend = null;
      else {
        const par = (ps, id) => ps.q && ps.q[id] ? R.quatToParams(rig.by[id], ps.q[id]) : ps.j && ps.j[id] ? ps.j[id] : [0, 0, 0];
        const j = Object.assign({}, pose.j), q = Object.assign({}, pose.q);
        for (const id of B.ids) { const a = par(B.from, id), b = par(pose, id); j[id] = a.map((v, i) => v + (b[i] - v) * k); delete q[id]; }
        pose = Object.assign({}, pose, { j, q });
      }
    }
    // the turn: head, neck and chest lead (Khobkhun 2023)
    const diff = target - ACT.yaw;
    if (Math.abs(diff) > 0.5 && ACT.mode !== 'roll') {
      const j = Object.assign({}, pose.j), add = (id, k, lim) => { const a = (j[id] || [0, 0, 0]).slice(); a[2] += Math.max(-lim, Math.min(lim, k * diff)); j[id] = a; };
      add('head', 0.35, 40); add('neck', 0.3, 18); add('spine3', 0.15, 14); add('spine2', 0.1, 11);
      pose = Object.assign({}, pose, { j });
    }
    const styled = Rock.actor.style.apply(rig, pose, ACT.style, dt, { base: stand, level: ACT.styleLevel });
    ACT.lastPose = pose; ACT.lastX = x; ACT.lastY = y;
    return Rock.actor.project.project(rig, R.fk(rig, styled, opts), { px: PROJ.px, py: PROJ.py, state: ACT.state });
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
    } else if (tool === 'player') { place(wx, wy); ACT.anchors = null; ACT.mode = 'idle'; }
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
  $('#clear').onclick = () => change([[[0, FLOOR], [W, FLOOR], [W, H], [0, H]]]);
  $('#export').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(polys)], { type: 'application/json' })); a.download = 'course.json'; a.click(); };
  $('#import').onclick = () => $('#file').click();
  $('#file').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { const p = JSON.parse(t); if (Array.isArray(p)) change(p); }); e.target.value = ''; };
  $('#follow').onclick = () => { cam.follow = true; };
  let rate = 1;
  for (const b of document.querySelectorAll('[data-rate]')) b.onclick = () => { rate = +b.dataset.rate; for (const o of document.querySelectorAll('[data-rate]')) o.classList.toggle('on', o === b); };
  let paused = false;
  $('#pause').onclick = () => { paused = !paused; $('#pause').textContent = paused ? 'Play' : 'Pause'; };
  // the movement parameters as sliders, in metres and seconds (1 u = 4 cm: 25 u per m); kept in this browser
  const PHYS_STORE = 'playerAnim.physics.v1', PL0 = Object.assign({}, PL), M_ = 25;
  const PHYS = [
    ['run', 'Run speed', 1, 12, 0.1, M_, 'm/s'], ['walk', 'Walk (Shift)', 0.3, 3, 0.05, M_, 'm/s'],
    ['accG', 'Accel. ground', 5, 150, 1, M_, 'm/s²'], ['accA', 'Accel. air', 5, 150, 1, M_, 'm/s²'],
    ['grav', 'Gravity', 5, 150, 0.5, M_, 'm/s²'], ['jump', 'Jump speed', 2, 45, 0.1, M_, 'm/s'],
    ['cut', 'Release keeps', 0.1, 1, 0.01, 1, '× v'], ['jump2', 'Double jump', 0, 45, 0.1, M_, 'm/s'],
    ['maxFall', 'Max fall speed', 5, 80, 0.5, M_, 'm/s'], ['step', 'Step-up', 0, 30, 1, 0.25, 'cm'],
    ['coyote', 'Coyote time', 0, 0.3, 0.01, 1, 's'], ['buffer', 'Jump buffer', 0, 0.3, 0.01, 1, 's'],
    ['rollH', 'Roll from drop', 0.2, 2, 0.05, 1, 'm']];
  try { const sv = JSON.parse(localStorage.getItem(PHYS_STORE)); if (sv) for (const [k] of PHYS) if (typeof sv[k] === 'number') PL[k] = sv[k]; } catch (e) { /* none */ }
  const fmt = (v, st) => v.toFixed(st >= 1 ? 0 : st >= 0.1 ? 1 : 2);
  function physInfo() {
    const g = PL.grav / M_, v = PL.jump / M_, vc = v * Math.min(1, PL.cut), v2 = PL.jump2 / M_;
    const hHold = v * v / 2 / g, hTap = vc * vc / 2 / g, tUp = v / g;
    // (a landing's equivalent drop: the real height with the same fall time, M.landing - from the apex of a held jump,
    // and of a double jump at that apex, on flat ground)
    const hEq = hFall => { const vl = Math.min(PL.maxFall / M_, Math.sqrt(2 * g * hFall)); return 4.905 * (vl / g) * (vl / g); };
    const eJ = hEq(hHold), eD = hEq(hHold + v2 * v2 / 2 / g), mark = e => e >= PL.rollH ? ' (roll)' : '';
    $('#physInfo').innerHTML = 'Jump: tap ' + hTap.toFixed(2) + ' m … hold ' + hHold.toFixed(2) + ' m (apex ' + tUp.toFixed(2) + ' s)' +
      (v2 > 0 ? ', double +' + (v2 * v2 / 2 / g).toFixed(2) + ' m' : '') + '<br>gravity ' + (g / 9.81).toFixed(1) + ' g; a real jump to ' + hHold.toFixed(2) +
      ' m would take ' + Math.sqrt(2 * hHold / 9.81).toFixed(2) + ' s up<br>landing like a real drop of ' + eJ.toFixed(2) + ' m' + mark(eJ) +
      (v2 > 0 ? ', after a double jump ' + eD.toFixed(2) + ' m' + mark(eD) : '') + '; rolls at ≥ ' + Rock.actor.motion.ROLL.v + ' m/s';
  }
  function physUI() {
    const box = $('#phys'); box.innerHTML = '';
    for (const [k, label, lo, hi, st, sc, unit] of PHYS) {
      const row = document.createElement('div'); row.className = 'row';
      row.innerHTML = '<span>' + label + '</span><input type="range" min="' + lo + '" max="' + hi + '" step="' + st + '"><span></span>';
      const inp = row.children[1], out = row.children[2];
      const show = () => { out.textContent = fmt(PL[k] / sc, st) + ' ' + unit; };
      inp.value = PL[k] / sc; show();
      inp.oninput = () => { PL[k] = +inp.value * sc; show(); physInfo(); try { localStorage.setItem(PHYS_STORE, JSON.stringify(PL)); } catch (e) { /* private mode */ } };
      box.appendChild(row);
    }
    physInfo();
  }
  $('#physReset').onclick = () => { Object.assign(PL, PL0); try { localStorage.removeItem(PHYS_STORE); } catch (e) { /* */ } physUI(); };
  physUI();
  $('#sty').oninput = e => { ACT.styleLevel = +e.target.value; $('#styOut').textContent = (+e.target.value).toFixed(2); };

  // ------------------------------------------------------------ keyboard
  const KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', KeyZ: 'jump', KeyK: 'jump' };
  window.addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'INPUT' && e.target.type !== 'range' && e.target.type !== 'checkbox') return;
    if (e.code === 'Space') { if (!keys.jump) { keys.jump = true; if (player) player.buf = PL.buffer; } e.preventDefault(); return; }
    if (e.key === 'Shift') { keys.walk = true; return; }
    const k = KEYMAP[e.code];
    if (k) { if (k === 'jump' && !keys.jump && player) player.buf = PL.buffer; keys[k] = true; cam.follow = true; e.preventDefault(); return; }
    if (e.code === 'KeyR') { spawn(); ACT.anchors = null; ACT.mode = 'idle'; }
    else if (e.code === 'Escape') draft = null;
    else if (e.code === 'Enter' && draft && draft.kind === 'poly') finishPoly(draft.pts);
    else if (e.code === 'Backspace' && draft && draft.kind === 'poly') { draft.pts.pop(); if (!draft.pts.length) draft = null; e.preventDefault(); }
    else if (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)) $('#undo').click();
    else if (e.code === 'KeyP') $('#pause').click();
    else if (e.code === 'Digit1') setTool('rect'); else if (e.code === 'Digit2') setTool('poly'); else if (e.code === 'Digit3') setTool('free');
    else if (e.code === 'Digit4') setTool('erase'); else if (e.code === 'Digit5') setTool('player');
  });
  window.addEventListener('keyup', e => {
    if (e.code === 'Space') { keys.jump = false; return; }
    if (e.key === 'Shift') { keys.walk = false; return; }
    const k = KEYMAP[e.code]; if (k) keys[k] = false;
  });
  window.addEventListener('blur', () => { keys.left = keys.right = keys.jump = keys.walk = false; });

  // ------------------------------------------------------------ loop
  let lastT = 0, acc = 0;
  function frame(t) {
    const real = Math.min(0.05, lastT ? (t - lastT) / 1000 : 0); lastT = t;
    const dt = paused ? 0 : real * rate;
    acc += dt;
    while (acc >= STEP) { player.px = player.x; player.py = player.y; step(STEP); acc -= STEP; }
    const a = acc / STEP;
    player.rx = player.px + (player.x - player.px) * a; player.ry = player.py + (player.y - player.py) * a;
    const vw = cv.width / dpr / cam.zoom, vh = cv.height / dpr / cam.zoom;
    if (cam.follow) { const k = 1 - Math.exp(-7.7 * real); cam.x += (player.rx - vw / 2 - cam.x) * k; cam.y += (player.ry - PL.h / 2 - vh * 0.6 - cam.y) * k; }
    const proj = animate(dt);
    draw(proj);
    requestAnimationFrame(frame);
  }
  function draw(proj) {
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
    // the player
    if ($('#box').checked) { ctx.lineWidth = 1 / s; ctx.strokeStyle = '#e8523f'; ctx.strokeRect(player.rx - PL.w / 2, player.ry - PL.h, PL.w, PL.h); }
    Rock.render.actor.draw(ctx, proj, { light: null, outline: Math.max(0.12, 0.9 / s) });
    // status
    const g = ACT.gait.params;
    $('#hud').textContent = (Math.abs(player.vx) / 25).toFixed(1) + ' m/s  ' + ACT.mode + (ACT.mode === 'gait' && g ? (g.run ? ' (run)' : ' (walk)') : '') +
      (player.onGround ? '' : '  in the air') + '   ' + polys.length + ' obstacles';
  }

  spawn(); setTool('rect');
  window.PlayerAnim = { get player() { return player; }, get act() { return ACT; }, get polys() { return polys; }, keys, place, groundAt, solidAt, cam };
  requestAnimationFrame(frame);
})();
