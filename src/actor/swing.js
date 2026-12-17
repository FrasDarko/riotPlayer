/*
 * actor/swing.js - THE BAT SWING (pure, no DOM; the user, 2026-12-16: a big part of the gameplay - objects and
 * projectiles are hit with it; fluid, fast and good to look at; its strength dosed by how long the key is held; in
 * nearly every direction; from standing, walking, running and the air). Sources: docs/animation/SOURCES.md "The bat
 * swing" ([M] measured, [S] secondary, [D] our derivation or estimate).
 *
 * AN OVERLAY on whatever the body does: the generators (idle, gait, air) move the body, this layer swings the bat on
 * top of their pose - after the style layer, whose springs (4-7 Hz) would drag a 0.2 s swing behind them. It owns the
 * trunk's turn, the arms, the head's aim and, on the ground, the pelvis's turn (the legs reach the generator's ankles
 * again by the IK); its weight w fades it in and out, so nothing snaps.
 *
 * THE SWING PLANE. The aim is an angle in the picture's plane (deg, + up, from the facing). The bat sweeps through it at
 * contact (pointing along the aim: what the sweep crosses there is what it hits - the game convention; the projectile's
 * way out is the aim's) in a plane that contains the aim: about her vertical axis, as a batter swings, for aims near
 * forward, tilted down toward the contact as the batter's is (the bat's plane 5-18 deg below the horizontal,
 * Milanovich & Nesbit 2014 [M]); turning into the picture's plane - an overhead swing, back -> up -> front -> down, as
 * a serve or a smash - for aims up or down (psi, the plane's turn from the horizontal family [D]). In the plane's frame
 * (a the aim, w the way the sweep goes on, n = a x w) the hands are at angle a (deg from the aim), radius r (cm from the
 * shoulders' midpoint) and elevation e above the plane (minus SWING.drop below it, the hands' plane steeper than the
 * bat's - 16-24 deg against 5-18, M&N [M]); the bat at angle b and elevation eb.
 *
 * THE CHARGE. Held, the swing winds up: c rises over SWING.charge s; the load deepens with it (the backswing, the
 * trunk's coil - the X-factor -, the weight back) and above c ~0.3-0.55 the empty left hand joins the right on the
 * handle: a weak swing is one-handed and the arm drives it, a strong one two-handed and the trunk drives it (Genevois
 * et al. 2015: one-handed backhands turn the shoulders 30-59 deg and the hips 19-33 from the backswing to contact,
 * two-handed ones 71-85 and 43-59 [M]). Released (or, mode 'jump', at full charge by itself) the strike runs from the
 * load to contact and on through the follow-through; then the weight fades out over SWING.recover s.
 *
 * THE STRIKE (the kinematic sequence, proximal to distal: Putnam 1993 [S]): the pelvis turns first (its speed peaking
 * at 0.45 of the time to contact), the chest after (0.55), the hands (0.61) and the bat last, fastest at contact. The
 * hands slow down before contact as the wrists release the bat: their speed peaks 74 ms before contact (6.2 m/s) and is
 * 3.6 m/s at it (M&N [M]); the bat's swing velocity peaks at contact, 29.6 rad/s, the centre of percussion at 19.7 m/s
 * (M&N, women college players [M]). From the strike's start to contact: 0.16 s for elite batters (Hubbard & Seng 1954,
 * via Schmidt & Lee [S]) - here it follows from the bat's arc to contact and its speed there (SWING.wC: 760 deg/s at a
 * tap, 1650 at full charge), within 0.1-0.3 s [D]. The bat drops out of its cocked direction into the plane over the
 * first half of its arc (in it from 70-95 deg before contact, M&N [M]).
 *
 * update(st, inp, dt) -> events: the state machine. inp = { held, aim (deg, the keys' aim), allowed (a generator that can
 *   swing: idle, gait, air), mode ('hold' | 'jump'), charge (s to full), speed (x), D (s the strike a release starts
 *   waits at its load first - the caller's timing), wait (s, D's most; SWING.wait when not given) }. Events: { kind:
 *   'strike' | 'contact' | 'end', c, two; contact: f, where between the last frame and this one the bat passed its
 *   contact (0..1) }.
 * pose(rig, st, base, inp) -> the base pose with the swing on top. inp = { fo (fk options), air, moving (the gait: no
 *   weight shift), gripK (the bat turned in the fingers at a sprint: undone as the swing comes in), groundY (the floor
 *   under her, world y), frame (the body's frame in st.diag.fr with the swing out too) }.
 * bat(r) -> { knob, grip, cop, tip, dir } world points of the bat in an fk result; active(st): the strike's hitting part.
 * strikePlan(st, speed) -> the strike a release now would make from a wind-up's state (null outside one);
 *   releasePlan(st, inp, h, aim) -> the strike the next frames would start - a release, or a tap with the swing out -
 *   as update will start it ({ plan, n: frames on }); planBat(plan,
 *   t, fr) -> its barrel (a, b), centre of percussion and whether it hits, t s into it, in the body's frame fr
 *   (st.diag.fr, moved by fr.v t) - the drawn bat within 0.1 u of it. look(rig, pose, target, k, fo, ls, dt) -> the
 *   pose with the head on a world point (LOOK), followed in time in ls.
 * SWING: the numbers. selfTest().
 */
(function actorSwingModule(Rock) {
  'use strict';
  const { V, Q, ease } = Rock.actor.math;
  const RIG = () => Rock.actor.rig, IK = () => Rock.actor.ik, d2r = Math.PI / 180;
  const smooth = ease.smooth, mj = ease.mj, clamp = ease.clamp;

  // the quantities a swing is made of (see the header): hands a, r, e; bat b, eb; pelvis and chest turn about the
  // vertical (deg, + = toward the follow-through: the right shoulder forward); the trunk's flexion fl (deg); the weight
  // shifted sh cm forward and dropped dr cm (standing only); the free left hand's wrist fx, fy, fz (cm from the
  // shoulders' midpoint: forward, up, right)
  const F_ = ['a', 'r', 'e', 'b', 'eb', 'pel', 'ch', 'fl', 'sh', 'dr', 'fx', 'fy', 'fz'];
  const KEY = (a, r, e, b, eb, pel, ch, fl, sh, dr, fx, fy, fz) => ({ a, r, e, b, eb, pel, ch, fl, sh, dr, fx, fy, fz });
  const SWING = {
    charge: 0.6,                   // s to a full charge (the user's slider)
    mode: 'hold',                  // 'hold': held it stays loaded, released it strikes; 'jump': it strikes by itself at full charge
    speed: 1,                      // the strike's tempo (x; the user's slider)
    // the aims (deg, + up, from the shoulders): forward is a little down - the contact ~1.1 m above the floor, a batter's
    // belt-high ball (the bat ~1 m out from the shoulders)
    aim: { fwd: -15, fwdUp: 40, up: 85, fwdDown: -50, down: -85, groundDown: -65, tau: 0.05 },
    two: [0.3, 0.55],              // the charge at which the left hand starts / has joined [D]
    twoT: 0.15, twoStrike: 0.08,   // s for the left hand to the handle (winding up / striking)
    // s into the load at the start of a wind-up, the overlay in (shorter, the wind-up's bat out-accelerated the
    // strike's, 700 m/s^2 [D]); out after a weak / a full swing; cut off
    coil: 0.2, wIn: 0.15, recover: [0.25, 0.4], cancel: 0.12,
    // the bat's swing velocity at contact (deg/s), a tap / a full charge: 29.6 rad/s (1700 deg/s) for women college
    // players (M&N [M]), a tap ~0.45 of it [D] - the time to contact follows from the arc (within Tc s)
    wC: [760, 1650], Tc: [0.1, 0.3], Tf: [0.16, 0.22],   // s: to contact (its range), the follow-through (weak / full)
    // s: the longest a strike may wait at its load for what it is to hit (inp.D at the release: the caller's timing -
    // a batter's load held for the pitch) [D]
    wait: 0.3,
    mB: [1.6, 2.2], mA: 0.8,       // the bat's (tap / full) and the hands' speed at contact against their mean (the laws below)
    drop: 6,                       // cm: the hands' path below the bat's plane
    gap: 8.5,                      // cm: the left hand below the right on the handle (a hand's breadth, 8.2 - ANSUR [M])
    cop: 56.5,                     // cm from the grip: the centre of percussion, 0.815 of the bat (M&N's 0.683 of 0.838 m [M])
    hit: [40, 84],                 // cm from the knob: the barrel that hits
    active: [-55, 50],             // deg of the bat about the contact: the hitting part of the strike
    airSpin: 0.04,                 // and the body against an overhead swing (rad per rad of the bat) [D]
    curl: 2.3,                     // the left hand's fingers round the handle (x their resting bend)
    // deg/s: how fast the arms' solve may move its roll and swivel between two frames (the strike's elbow swivel
    // ~2000) - a frame's search no wider, so slowed down it does not jump to another answer [D]
    armRate: 3600,
    sigMax: 170,                   // deg: the elbow's swivel about the shoulder-wrist line, either way from its pole
    // deg the bat turns in the fingers about the palm's normal as the swing comes in: from the carry's palm grip (the
    // handle 25 deg back toward the elbow from square to the forearm) to a batter's finger grip, 25 deg toward the
    // fingers - the handle across the fingers' bases, toward ulnar deviation (notes/anthropometry.md section 8 [D]).
    // Without it the bat could never point along the arm (the wrist's deviation -30..20 deg): no extension through
    // the ball, no contact in front of the body
    grip: -50,
    // the keys, one family per aim the keys give (deg in famAim; between two, mixed by the aim): the load at no charge
    // (one-handed) and at full (two-handed), contact and finish one- and two-handed. Fitted (tools/rig.html's swing
    // fit [D]): every frame of a strike - a full charge, a tap, half way - within the joints' ranges (the arms' solve,
    // holdArm) and the bat clear of the head, the trunk and the legs, near a designed start: H a batter's swing - the
    // hands by the back shoulder, the bat up and back, the chest coiled 55 deg; at contact the chest turned 70 deg on
    // (its bat square to the shoulders' line no more: a batter's shoulders are open at contact), the follow-through
    // round the left shoulder; Sup a serve's - the bat down the back, up over the head; Sdown a chop - the bat behind
    // the head, down in front, its contact 40 deg before the aim (pointing straight down the bat could only hang
    // from outstretched arms)
    keys: {
      Sdown: { load0: KEY(-110, 34, -57, -160, 13, -18, -22.5, -26, -1, 1, 25, 0, -12), load1: KEY(-196, 28, -18.5, -215, 37, -2, -19.5, -30, -3, 3, 22, 8, -12),
        con1: KEY(5, 66, -28.5, -60, 0, 3, 22, 19.5, 3, 2, 0, -35, -22), con2: KEY(10, 60.5, -11, -22, 0, 10, 56, 40, 5, 4, 0, -35, -22),
        fin1: KEY(76, 62, -20.5, 81, 44.5, 2, -1, 17, 3, 2, -8, -30, -20), fin2: KEY(49, 53, 13, 30, 65, 10, 40.5, 32, 5, 3, -8, -30, -20) },
      G: { load0: KEY(-87.8, 28, -45.3, -132.6, 36.4, -15.9, -49.6, -24.8, -1, 1, 25.9, -6.1, -10.8), load1: KEY(-161.3, 34, -4.1, -195.2, 23.5, -18, -55.7, -17.5, -3.3, 3.3, 22, 1.3, -11.4),
        con1: KEY(30.3, 59.1, -44.9, -24, -0.7, 17.2, 8.9, 5.1, 3, 1.4, 0.6, -35.9, -22), con2: KEY(29.3, 51.4, 17.1, -33.8, -0.1, 28, 42, 55.3, 5.3, 3.1, 0.6, -35.9, -22),
        fin1: KEY(66.6, 50.7, -17, 64.4, 47.3, 17.6, 44.6, 11.8, 3.3, 1.7, -7.4, -31.2, -20), fin2: KEY(58, 45.9, 17.3, 51, 80, 59.6, 107.5, 40, 5.6, 2.7, -7.4, -31.2, -20) },
      D: { load0: KEY(-58.1, 51.6, -33.9, -99.5, 38.9, -7, -26.3, -5, -1, 1, 27, -13.4, -9.3), load1: KEY(-75, 30, 11.2, -171.3, 39.8, -25.7, -59.9, -28, -3.7, 3.7, 22, -6.8, -10.7),
        con1: KEY(-1.4, 60.5, -28, -44, -0.3, 9.4, 40.7, 4.8, 3, 0.7, 1.3, -37, -22), con2: KEY(12.4, 61.7, -16.7, -13.1, 1.2, 34.5, 20.3, 40, 5.7, 2, 1.3, -37, -22),
        fin1: KEY(80.9, 30.9, 29.2, 133.7, 80, 38.8, 83, -6.4, 3.7, 1.3, -6.7, -32.7, -20), fin2: KEY(65.7, 51.6, 0, 53.3, 72, 76.8, 105, 40, 6.3, 2.3, -6.7, -32.7, -20) },
      H: { load0: KEY(-44, 51, -28, -70, 22, -8, -12, 8, -1, 1, 28, -20, -8), load1: KEY(-104, 42.5, 8, -150, 45, -47, -57, 18, -4, 4, 22, -14, -10),
        con1: KEY(34, 51, -30, 0, 0, 15, 26, 8, 3, 0, 2, -38, -22), con2: KEY(36, 47.5, -55, 0, 0, 38, 80, 38, 6, 1, 2, -38, -22),
        fin1: KEY(51, 29, -35, 38, 17, 35, 79, -8, 4, 1, -6, -34, -20), fin2: KEY(93, 28, -8, 103, 68, 67, 93, -20, 7, 2, -6, -34, -20) },
      U: { load0: KEY(41.8, 33, -63.7, -86.1, -14.3, 1.2, -24.5, -12.1, -0.2, 1, 20, 2.5, -11.2), load1: KEY(-81.6, 28, -47.2, -150, -8.9, -11, -45.7, 6.5, -2.4, 3.2, 15.6, 15, -11.6),
        con1: KEY(58, 54.2, -35.6, 0, 0, 3.3, 6.3, 40, 1.4, 0, 4.4, -31.6, -20.4), con2: KEY(81.1, 51, -23.9, 0, 0, 41.5, 21.6, 36, 2.8, 0.2, 4.4, -31.6, -20.4),
        fin1: KEY(180.6, 50.6, 3, 128, 72, 16.5, 56.3, 19.3, 2.4, 1, -5.2, -34.8, -18.4), fin2: KEY(130.4, 48.8, 16, 62.8, 76, 56.9, 92.5, -22, 3.8, 1.2, -5.2, -34.8, -18.4) },
      Sup: { load0: KEY(26, 31, -85, -90, -40, -12, 1, -11, 0, 1, 18, 8, -12), load1: KEY(-88, 30, -72, -150, -30, -13, -26, -30, -2, 3, 14, 22, -12),
        con1: KEY(62, 30, -68, 0, 0, -18, -46, 16, 1, 0, 5, -30, -20), con2: KEY(82.5, 28, -21, 0, 0, 17, 4.5, 6.5, 2, 0, 5, -30, -20),
        fin1: KEY(168, 64.8, -14.5, 130, 60, 12, 29, 24, 2, 1, -5, -35, -18), fin2: KEY(170.5, 66, 27, 102, 74.5, 47, 79, 40, 3, 1, -5, -35, -18) },
    },
    famAim: { Sdown: -85, G: -65, D: -50, H: -15, U: 40, Sup: 85 }
  };

  // ---------------------------------------------------------------- the plane
  // psi (deg): the plane's turn from the horizontal family into the picture's plane - none within 12 deg of forward, all
  // of it 72 deg away [D]
  const psiOf = th => 90 * smooth((Math.abs(th - SWING.aim.fwd) - 12) / 60);
  function planeOf(th) {
    const t = th * d2r, a = [Math.cos(t), Math.sin(t), 0], ps = psiOf(th) * d2r;
    const w = V.norm(V.add(V.scale([0, 0, -1], Math.cos(ps)), V.scale([Math.sin(t), -Math.cos(t), 0], Math.sin(ps))));
    return { a, w, n: V.cross(a, w), psi: ps / d2r, th };
  }
  // a direction in the plane's frame: angle al from the aim toward w, elevation el toward n (model frame)
  const dirOf = (P, al, el) => { const ca = Math.cos(al * d2r), sa = Math.sin(al * d2r), ce = Math.cos(el * d2r), se = Math.sin(el * d2r);
    return [0, 1, 2].map(i => ce * (ca * P.a[i] + sa * P.w[i]) + se * P.n[i]); };
  const lerpQ = (A, B, t) => { const o = {}; for (const k of F_) o[k] = A[k] + (B[k] - A[k]) * t; return o; };
  // the keys at aim th (deg): the two families either side of it mixed by the aim (beyond the ends, the end's)
  function keysFor(th, c, tw) {
    const K = SWING.keys, A = SWING.famAim, fs = Object.keys(A).filter(f => K[f]).sort((x, y) => A[x] - A[y]);
    let i = 0; while (i < fs.length - 2 && th > A[fs[i + 1]]) i++;
    const f0 = fs[i], f1 = fs[Math.min(i + 1, fs.length - 1)], t = f0 === f1 ? 0 : clamp((th - A[f0]) / (A[f1] - A[f0]), 0, 1);
    const mix = k => lerpQ(K[f0][k], K[f1][k], t);
    return { L: lerpQ(mix('load0'), mix('load1'), Math.pow(clamp(c, 0, 1), 0.8)), C: lerpQ(mix('con1'), mix('con2'), tw), F: lerpQ(mix('fin1'), mix('fin2'), tw) };
  }
  // an angle moved by whole turns to the one nearest `to`
  const near = (v, to) => v + 360 * Math.round((to - v) / 360);

  // ---------------------------------------------------------------- the time laws
  // a cubic from 0 to 1 with the slopes s0, s1 at its ends
  const herm = (u, s0, s1) => { const u2 = u * u, u3 = u2 * u; return (u3 - 2 * u2 + u) * s0 + (3 * u2 - 2 * u3) + (u3 - u2) * s1; };
  // the quantities t s into the strike (st.L from, st.C contact, st.F finish; st.Tc, st.Tf; held at the load for the wait
  // st.D first)
  function strikeAt(st, t) {
    const L = st.L, C = st.C, F = st.F, Tc = st.Tc, Tf = st.Tf, o = {};
    t -= st.D || 0;
    const u = clamp(t / Tc, 0, 1), v = clamp((t - Tc) / Tf, 0, 1), pre = t < Tc;
    // the bat: accelerating to contact (fastest there), on with that speed, slowing to the finish
    o.b = pre ? L.b + (C.b - L.b) * herm(u, 0, st.mB) : C.b + (F.b - C.b) * herm(v, st.sB, 0);
    // the hands: fastest at 0.61 of the way, at 0.6 of that at contact (the wrists release the bat)
    o.a = pre ? L.a + (C.a - L.a) * herm(u, 0, SWING.mA) : C.a + (F.a - C.a) * herm(v, st.sA, 0);
    o.r = pre ? L.r + (C.r - L.r) * smooth(u) : C.r + (F.r - C.r) * smooth(v);
    // the bat drops into the plane over the first 0.55 of its arc - in it for the last ~70-90 deg before contact (M&N:
    // the plane set from 70-95 deg before [M]) -, the hands to their contact height by 0.7 of the time; both rise out
    // of it through the follow-through (the wrap)
    const prog = Math.abs(C.b - L.b) > 1e-6 ? clamp((o.b - L.b) / (C.b - L.b), 0, 1) : u;
    o.eb = pre ? L.eb + (C.eb - L.eb) * smooth(prog / 0.55) : C.eb + (F.eb - C.eb) * smooth(v / 0.8);
    o.e = pre ? L.e + (C.e - L.e) * smooth(u / 0.7) : C.e + (F.e - C.e) * smooth(v);
    // the trunk and the weight: two overlapping minimum-jerk moves each, the pelvis ahead of the chest
    const seq = (k, T1, t2) => L[k] + (C[k] - L[k]) * mj(t / (T1 * Tc)) + (F[k] - C[k]) * mj((t - t2 * Tc) / (Tc + Tf - t2 * Tc));
    for (const k of ['pel', 'fl', 'sh', 'dr']) o[k] = seq(k, 0.9, 0.6);
    for (const k of ['ch', 'fx', 'fy', 'fz']) o[k] = seq(k, 1.1, 0.8);
    return o;
  }

  // ---------------------------------------------------------------- the state machine
  function create() { return { ph: 'off', w: 0, z: 0, c: 0, k: 0, tw: 0, aim: SWING.aim.fwd, aimV: 0, t: 0, D: 0, held: false, buf: 0, Q: null, frame: SWING.aim.fwd, prev: {} }; }
  const loadNow = (st, opt) => keysFor(st.aim, st.c, st.tw).L;
  function windQ(st) {
    const T = loadNow(st), o = {}, k = smooth(st.k);
    for (const f of F_) { const to = f === 'a' || f === 'b' ? near(T[f], st.Q0[f]) : T[f]; o[f] = st.Q0[f] + (to - st.Q0[f]) * k; }
    return o;
  }
  function update(st, inp, dt) {
    const P = SWING, ev = [], mode = inp.mode || P.mode, chT = Math.max(0.05, inp.charge || P.charge), spd = Math.max(0.2, inp.speed || P.speed);
    if (st.ph == null) Object.assign(st, create());
    dt = Math.max(0, dt || 0);
    const held = !!inp.held, press = held && !st.held;
    st.held = held;
    if (press) st.buf = 0.25;   // (a press during a strike: the next wind-up starts as it ends)
    // the aim: followed by a critically damped spring while winding up (the load turns with it), latched by the strike
    if (st.ph !== 'strike') { const wA = 1 / P.aim.tau, n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
      for (let i = 0; i < n; i++) { st.aimV += (wA * wA * (inp.aim - st.aim) - 2 * wA * st.aimV) * h; st.aim += st.aimV * h; } }
    if (!inp.allowed && st.ph !== 'off') { st.ph = 'off'; st.tOut = P.cancel; ev.push({ kind: 'end', cut: true }); }
    if (st.ph === 'off' && inp.allowed && st.buf > 0 && held) {
      // (from a swing still fading out: from where it is - its quantities in its own frame, the aim taken over there)
      if (st.w > 1e-3 && st.Q) { st.Q0 = Object.assign({}, st.Q); st.aim = st.frame; st.aimV = 0; }
      else { st.c = 0; st.Q0 = loadNow(st); }
      st.ph = 'wind'; st.t = 0; st.c = 0; st.k = 0; st.buf = 0;
    }
    st.buf = Math.max(0, st.buf - dt);
    if (st.ph === 'wind') {
      st.t += dt; st.c = Math.min(1, st.c + dt / chT); st.k = Math.min(1, st.k + dt / P.coil);
      const twT = smooth((st.c - P.two[0]) / (P.two[1] - P.two[0]));
      st.tw += clamp(twT - st.tw, -dt / P.twoT, dt / P.twoT);
      st.frame = st.aim; st.Q = windQ(st);
      if (!held || (mode === 'jump' && st.c >= 1)) {
        // THE STRIKE: from where the wind-up is, toward this charge's contact and finish - after the wait asked
        Object.assign(st, strikePlan(st, spd));
        st.D = clamp(inp.D || 0, 0, inp.wait != null ? inp.wait : P.wait);
        st.plan = true; st.ph = 'strike'; st.t = 0; st.spin0 = st.L.b;
        ev.push({ kind: 'strike', c: st.cS, two: st.two });
      }
    } else if (st.ph === 'strike') {
      const t0 = st.t; st.t += dt;
      st.tw += clamp(st.two - st.tw, -dt / P.twoStrike, dt / P.twoStrike);
      const tC = st.D + st.Tc;
      if (t0 < tC && st.t >= tC) ev.push({ kind: 'contact', c: st.cS, two: st.two, f: (tC - t0) / dt });
      st.Q = strikeAt(st, st.t);
      st.active = st.Q.b - st.C.b >= P.active[0] && st.Q.b - st.C.b <= P.active[1];
      if (st.t >= tC + st.Tf) { st.ph = 'off'; st.active = false; st.tOut = (P.recover[0] + (P.recover[1] - P.recover[0]) * st.cS); ev.push({ kind: 'end' }); }
    }
    if (st.ph !== 'strike') st.active = false;
    // the weight: in over wIn, out over the recovery (a smoothstep of a ramp); a strike from a short wind-up (a tap)
    // comes in by its wait and 0.35 of its time to contact - in its hitting part the bat drawn is the plan's, planBat [D]
    st.z = st.ph === 'off' ? Math.max(0, st.z - dt / (st.tOut || P.cancel)) : Math.min(1, st.z + dt / (st.ph === 'strike' ? Math.min(P.wIn, st.D + 0.35 * st.Tc) : P.wIn));
    st.w = smooth(st.z);
    return ev;
  }
  // the strike a release now would make, from a wind-up's state (st untouched; null outside a wind-up): its keys (L from,
  // C contact, F finish), one or two hands, the charge, the aim (frame), the bat's speed law, the times (strikeAt's)
  function strikePlan(st, spd) {
    if (st.ph !== 'wind' || !st.Q) return null;
    const P = SWING, c = st.c, twT = smooth((c - P.two[0]) / (P.two[1] - P.two[0])), two = twT >= 0.5 ? 1 : 0;
    const K = keysFor(st.aim, c, two), L = Object.assign({}, st.Q);
    while (L.b > K.C.b + 20) L.b -= 360; while (L.b <= K.C.b - 340) L.b += 360;
    while (L.a > K.C.a + 20) L.a -= 360; while (L.a <= K.C.a - 340) L.a += 360;
    const arc = Math.abs(K.C.b - L.b), lc = (A, x) => A[0] + (A[1] - A[0]) * x, sp = Math.max(0.2, spd || P.speed), mB = lc(P.mB, c);
    const o = { L, C: K.C, F: K.F, two, cS: c, frame: st.aim, mB, D: 0, Tc: clamp(arc * mB / lc(P.wC, c), P.Tc[0], P.Tc[1]) / sp,
      Tf0: (P.Tf[0] + (P.Tf[1] - P.Tf[0]) * c) / sp };
    planStrike(o);
    return o;
  }
  // the strike the next frames would start (h s each, inputs inp): from a wind-up a release in the next frame, from
  // none (or one fading out) a tap - pressed in the next, released in the one after. aim given: held there (where
  // would a strike at that aim go), else the aim's spring as the frames move it. -> { plan: the state as the strike
  // starts (update's: L, C, F, Tc, Tf, frame, cS, two, z ...), n: the frames until it starts } or null
  function releasePlan(st, inp, h, aim) {
    if (st.ph !== 'wind' && st.ph !== 'off') return null;
    const s = Object.assign({}, st), i = Object.assign({}, inp);
    if (aim != null) { s.aim = aim; s.aimV = 0; i.aim = aim; }
    let n = 1;
    if (s.ph === 'off') { s.held = false; update(s, Object.assign({}, i, { held: true }), h); n = 2; if (s.ph !== 'wind') return null; }
    update(s, Object.assign({}, i, { held: false }), h);
    return s.ph === 'strike' ? { plan: s, n } : null;
  }
  // the bat's points t s into a strike plan (st after a release, or strikePlan's) in the body's frame fr (st.diag.fr: the
  // shoulders' midpoint C0, the root's turn Rh, the scale S, the weight's share standK; v its velocity, world/s): the
  // barrel from 40 cm off the knob (a) to the tip (b), the centre of percussion, the knob; and whether it is the strike's
  // hitting part - the plan's bat, the arms' solve not asked (it holds it within ~2 deg)
  function planBat(plan, t, fr) {
    const Qx = strikeAt(plan, t), P = planeOf(plan.frame), S = fr.S, M = v => Q.rotate(fr.Rh, v);
    const C = V.add(V.add(fr.C0, V.scale(M([Qx.sh, -Qx.dr, 0]), S * fr.standK)), V.scale(fr.v || [0, 0, 0], t));
    const G = V.add(V.add(C, V.scale(M(dirOf(P, Qx.a, Qx.e)), Qx.r * S)), V.scale(M(P.n), -SWING.drop * S)), d = V.norm(M(dirOf(P, Qx.b, Qx.eb)));
    const knob = V.madd(G, d, -12 * S), db = Qx.b - plan.C.b;
    return { a: V.madd(knob, d, SWING.hit[0] * S), b: V.madd(knob, d, 84 * S), cop: V.madd(G, d, SWING.cop * S), knob, dir: d, active: db >= SWING.active[0] && db <= SWING.active[1] };
  }
  // the follow-through's times from its arc (the bat's speed at contact carried on: a cubic that starts with it may not
  // overshoot, slope <= 3)
  function planStrike(st) {
    const P = SWING, L = st.L, C = st.C, F = st.F, Tc = st.Tc;
    const wb = (C.b - L.b) * st.mB / Tc, wa = (C.a - L.a) * P.mA / Tc;   // deg/s at contact
    let Tf = st.Tf0;
    if (F.b - C.b > 1) Tf = Math.min(Tf, 2.9 * (F.b - C.b) / Math.max(1, wb));
    st.Tf = Math.max(0.06, Tf);
    st.sB = F.b - C.b > 1 ? wb * st.Tf / (F.b - C.b) : 0;
    st.sA = F.a - C.a > 1 ? Math.min(2.9, wa * st.Tf / (F.a - C.a)) : 0;
  }

  // ---------------------------------------------------------------- holding the bat: one arm's solve
  // the hand's world rotation that lays the handle's axis hA (hand frame) along d (world), its palm's normal pN (hand
  // frame) at roll phi (deg) about d from ref (world)
  function handFrame(hA, pN, d, ref, phi) {
    const IKm = IK(), e1 = V.norm(hA), e2 = V.norm(V.sub(pN, V.scale(e1, V.dot(pN, e1)))), e3 = V.cross(e1, e2);
    let r2 = V.sub(ref, V.scale(d, V.dot(ref, d)));
    if (V.len(r2) < 1e-6) r2 = Math.abs(d[1]) < 0.9 ? V.cross(d, [0, 1, 0]) : V.cross(d, [1, 0, 0]);
    r2 = V.norm(r2);
    const r3 = V.cross(d, r2), c = Math.cos(phi * d2r), s = Math.sin(phi * d2r), f2 = V.add(V.scale(r2, c), V.scale(r3, s));
    return Q.mul(IKm.fromBasis(d, f2, V.cross(d, f2)), Q.conj(IKm.fromBasis(e1, e2, e3)));
  }
  // an arm holding the bat (side s): the grip point G and the handle's direction d (world) set the hand but for its roll
  // about the handle (phi) and the elbow's turn about the shoulder-wrist line (sig, from pole0): both searched (from the
  // last frame's) for the least excess over the joints' ranges - the shoulder's swing ellipse and twist, the elbow, the
  // forearm's twist, the wrist's ellipse - the wrist's twist undone by the forearm's (swing-twist about its axis).
  // -> { phi, sig, qU, qF, qH, v (the excess, deg) }
  function holdArm(rig, r, s, G, d, ref, hA, gOff, pole0, prev, box) {
    const R = RIG(), S = rig.S, ub = rig.by['upperarm_' + s], fb = rig.by['forearm_' + s], hb = rig.by['hand_' + s];
    const sh = r.by['upperarm_' + s].p, Rc = r.by['clavicle_' + s].R, pN = s === 'L' ? [0, 0, 1] : [0, 0, -1];
    const reach = (V.len(fb.at) + V.len(fb.to)) * S * 0.995;
    // the excess over a joint's range: its sum (reported) and its squares (the cost - least squares: its minimum moves
    // smoothly with the target where the sum's sat on a corner and slid along it, 6000 deg/s of roll at 1/10 x [D])
    const over = (b, p, e) => { const c = R.clampParams(b, p), x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2]; e.s += x * x + y * y + z * z; return Math.abs(x) + Math.abs(y) + Math.abs(z); };
    const at = a => {
      const Rh = handFrame(hA, pN, d, ref, a.phi), W = V.madd(G, Q.rotate(Rh, gOff), -S), ax = V.sub(W, sh), axl = V.len(ax);
      const u = axl > 1e-9 ? V.scale(ax, 1 / axl) : [0, -1, 0], pole = Q.rotate(Q.axisAngle(u, a.sig * d2r), pole0);
      const ik = IK().twoBone(rig, r, 'upperarm_' + s, 'forearm_' + s, W, pole, -1);
      const Rf = Q.mul(Q.mul(Rc, ik.qUpper), ik.qLower), X = Q.mul(Q.conj(Rf), Rh);
      const sw = Q.swingTwist(Q.conj(X), [0, 1, 0]), qF = Q.mul(ik.qLower, Q.conj(sw.twist)), qH = Q.conj(sw.swing);
      const e = { s: 0 }, rc = 4 * Math.max(0, axl - reach) / S;
      const v = over(ub, R.quatToParams(ub, ik.qUpper), e) + over(fb, R.quatToParams(fb, qF), e) + over(hb, R.quatToParams(hb, qH), e) + rc;
      return { phi: a.phi, sig: a.sig, qU: ik.qUpper, qF, qH, v, cost: e.s + rc * rc + 0.002 * ((a.phi - prev.phi) ** 2 + (a.sig - prev.sig) ** 2) + 0.0004 * a.sig * a.sig };
    };
    let best = at({ phi: prev.phi, sig: prev.sig });
    if (box > 60) for (let p = -180; p < 180; p += 30) for (const sg of [-60, -30, 0, 30, 60]) { const c = at({ phi: p, sig: sg }); if (c.cost < best.cost) best = c; }
    for (const stp of box > 60 ? [16, 8, 4, 2, 1] : box > 24 ? [16, 8, 3, 1] : box > 10 ? [8, 3, 1] : [2, 0.7]) for (let rep = 0; rep < 3; rep++) { let moved = false;
      for (const k of ['phi', 'sig']) for (const sg of [1, -1]) { const a = { phi: best.phi, sig: best.sig };
        a[k] = clamp(a[k] + sg * stp, prev[k] - box, prev[k] + box); if (k === 'sig') a.sig = clamp(a.sig, -SWING.sigMax, SWING.sigMax);
        const c = at(a); if (c.cost < best.cost - 1e-9) { best = c; moved = true; } }
      if (!moved) break; }
    // a Newton polish (finite differences, at most 2 deg a step): the answer continuous in the target, not on the
    // search's grid - slowed down, the grid's 0.7 deg steps showed where the joints' ranges bend the bat
    for (let it = 0; it < 3; it++) {
      const h = 0.3, c0 = best.cost, f = (dp, ds) => at({ phi: best.phi + dp, sig: best.sig + ds }).cost;
      const pp = f(h, 0), pm = f(-h, 0), sp = f(0, h), sm = f(0, -h), ps = f(h, h);
      const gP = (pp - pm) / (2 * h), gS = (sp - sm) / (2 * h), hPP = (pp - 2 * c0 + pm) / (h * h), hSS = (sp - 2 * c0 + sm) / (h * h), hPS = (ps - pp - sp + c0) / (h * h);
      const det = hPP * hSS - hPS * hPS; if (!(hPP > 0) || !(det > 0)) break;
      const dP = clamp(-(hSS * gP - hPS * gS) / det, -2, 2), dS = clamp(-(hPP * gS - hPS * gP) / det, -2, 2);
      if (Math.abs(dP) + Math.abs(dS) < 1e-4) break;
      const c = at({ phi: best.phi + dP, sig: clamp(best.sig + dS, -SWING.sigMax, SWING.sigMax) }); if (c.cost < best.cost - 1e-12) best = c; else break;
    }
    return best;
  }
  // the bat's points in an fk result (world)
  function bat(r) { const b = r.props.bat; if (!b) return null; const S = r.S, d = b.dir;
    return { knob: b.start, grip: b.grip, cop: V.madd(b.grip, d, SWING.cop * S), tip: b.end, dir: d, hit0: V.madd(b.start, d, SWING.hit[0] * S) }; }
  const active = st => !!st.active;

  // ---------------------------------------------------------------- the pose
  function pose(rig, st, base, inp) {
    inp = inp || {};
    // (in the air and walking: shares followed over 0.1 s - a landing does not switch the layer's body in a frame;
    // followed with the swing out too, so a strike that starts plans with the body it has)
    const dt = inp.dt || 0, ek = dt > 0 ? 1 - Math.exp(-dt / 0.1) : 1;
    st.airK = st.airK == null ? (inp.air ? 1 : 0) : st.airK + ((inp.air ? 1 : 0) - st.airK) * ek;
    st.movK = st.movK == null ? (inp.moving ? 1 : 0) : st.movK + ((inp.moving ? 1 : 0) - st.movK) * ek;
    if (!(st.w > 1e-4) || !st.Q) {
      // (out: the body's frame alone, when asked - inp.frame - for the strike a tap would make, strikePlan / planBat)
      if (inp.frame) { const rb = RIG().fk(rig, base, inp.fo || {});
        st.diag = { fr: { C0: V.lerp(rb.by.upperarm_R.p, rb.by.upperarm_L.p, 0.5), Rh: rb.Rw, S: rig.S, standK: (1 - st.airK) * (1 - st.movK) } }; }
      else st.diag = null;
      return base;
    }
    const R = RIG(), S = rig.S, fo = inp.fo || {}, w = st.w, Qc = st.Q, P = planeOf(st.frame), K = SWING;
    const airK = st.airK, standK = (1 - airK) * (1 - st.movK);
    const rb = R.fk(rig, base, fo), Rh = rb.Rw, M = v => Q.rotate(Rh, v);
    const par = (ps, id) => ps.q && ps.q[id] ? R.quatToParams(rig.by[id], ps.q[id]) : (ps.j && ps.j[id] || [0, 0, 0]).slice();
    // THE BODY: the weight (standing), the pelvis's turn (the same walking, running and in the air - there the legs
    // swing round with it: a game's licence, the angular momentum would turn them against the chest [D]; the arms'
    // reach is the chest's), the trunk's twist between them (spine1 5 : spine2 12 : spine3 15 deg of range), its
    // flexion; the head on the target (turned back by the chest's turn, pitched toward the aim). Built at the weight k:
    // at 1 the arms are solved on it, at w it is shown - the arms' solution blended into the base's by w joint by
    // joint, so the way in and out is a blend of two reachable poses
    const shift1 = V.scale(M([Qc.sh, -Qc.dr, 0]), S * standK);
    const dP = Qc.pel;
    const sep = 30 * Math.tanh((Qc.ch - dP) / 30);
    const look = -0.8 * Qc.ch, pitch = -0.45 * (st.frame - K.aim.fwd) - 0.5 * Qc.fl;
    const body = k => {
      const j = Object.assign({}, base.j), q = Object.assign({}, base.q);
      q.pelvis = Q.mul(Q.rotY(dP * k * d2r), q.pelvis || R.paramsToQuat(rig.by.pelvis, j.pelvis || [0, 0, 0]));
      const addJ = (id, add) => { const p = par(base, id); j[id] = p.map((x, i) => x + add[i] * k); delete q[id]; };
      addJ('spine1', [0.35 * Qc.fl, 0, sep * 5 / 32]); addJ('spine2', [0.35 * Qc.fl, 0, sep * 12 / 32]); addJ('spine3', [0.3 * Qc.fl, 0, sep * 15 / 32]);
      addJ('neck', [0.4 * pitch, 0, 0.3 * look]); addJ('head', [0.6 * pitch, 0, 0.7 * look]);
      return Object.assign({}, base, { j, q, root: V.add(base.root, V.scale(shift1, k)) });
    };
    const sp = body(w), sp1 = w > 0.999 ? sp : body(1), j = sp.j, q = sp.q;
    // the air: the body against an overhead swing (its share of the plane in the picture's) - a turn of the whole of it,
    // shown at w, the arms solved on it whole (the body they are solved on lost it as the way out began: both arms
    // over to another answer in a frame, 23000 m/s^2 at 1/10 x)
    if (airK > 0 && st.spin0 != null && st.ph !== 'wind') { const spin = airK * K.airSpin * (Qc.b - st.spin0) * d2r * Math.sin(P.psi * d2r);
      sp.spin = (base.spin || 0) + spin * w; if (sp1 !== sp) sp1.spin = (base.spin || 0) + spin; }
    // the legs on the ground: back onto the generator's ankles, its feet's world turn kept
    if (airK < 1) {
      const r1 = R.fk(rig, sp, fo);
      for (const s of ['R', 'L']) {
        const A = rb.by['shank_' + s].e, H = rb.by['thigh_' + s].p, Kn = rb.by['thigh_' + s].e, ax = V.norm(V.sub(A, H)), kv = V.sub(Kn, H);
        const pv = V.sub(kv, V.scale(ax, V.dot(kv, ax))), pole = V.len(pv) > 1e-6 ? V.norm(pv) : Q.rotate(r1.Rw, [1, 0, 0]);
        const ik = IK().twoBone(rig, r1, 'thigh_' + s, 'shank_' + s, A, pole, 1);
        const qT = ik.qUpper, qS = ik.qLower, Rsh = Q.mul(Q.mul(r1.by.pelvis.R, qT), qS), qFt = Q.mul(Q.conj(Rsh), rb.by['foot_' + s].R);
        if (airK > 0) { // (leaving or reaching the ground: the IK's legs into the base's by the share on the ground)
          const bl = (id, qa) => R.paramsToQuat(rig.by[id], par(base, id).map((x, i) => x + (R.quatToParams(rig.by[id], qa)[i] - x) * (1 - airK)));
          q['thigh_' + s] = bl('thigh_' + s, qT); q['shank_' + s] = bl('shank_' + s, qS); q['foot_' + s] = bl('foot_' + s, qFt);
        } else { q['thigh_' + s] = qT; q['shank_' + s] = qS; q['foot_' + s] = qFt; }
      }
    }
    let r = R.fk(rig, sp1, fo);
    const shift = shift1;
    // THE BAT: the hands' grip point and the bat's direction in the plane's frame, from the shoulders' midpoint
    const C = V.add(V.lerp(rb.by.upperarm_R.p, rb.by.upperarm_L.p, 0.5), shift), n = M(P.n);
    const G = V.add(V.add(C, V.scale(M(dirOf(P, Qc.a, Qc.e)), Qc.r * S)), V.scale(n, -K.drop * S));
    const d = V.norm(M(dirOf(P, Qc.b, Qc.eb)));
    // (the plan's ground check, once a strike starts: the follow-through shortened so the tip stays off the floor as
    // drawn - a chop on the ground)
    if (st.plan && st.ph === 'strike' && inp.groundY != null && airK < 0.5) groundPlan(st, { C0: V.sub(C, shift1), Rh, S, standK }, inp.groundY, inp.proj);
    st.plan = false;
    const pd = rig.desc.props.bat, hA = Rock.actor.motion.batGrip(rig, 0, K.grip).bat;
    const pr = st.prev, poleR = M([-0.3, -1, 0.6]), poleL = M([-0.3, -1, -0.6]), gL = [pd.grip[0], pd.grip[1], -pd.grip[2]];
    // (a frame longer than 1/120 s: solved first for the targets on the way from the last frame's - the grip from the
    // shoulders' midpoint - to this one's, at most 1/120 s apart, so the answer goes the way it goes at 120 Hz; from the
    // last frame's alone the search could end in another answer's basin - at 60 Hz the roll 64 deg in a frame, the arm
    // 10 deg past its range [D])
    const nSub = pr.R && pr.G && dt > 1 / 110 ? Math.min(6, Math.ceil(dt * 120 - 1e-6)) : 1;
    const box = pr.R ? (dt > 0 ? clamp(K.armRate * dt / nSub, 4, 60) : 30) : 180;
    let sR = pr.R || { phi: 0, sig: 0 }, sL = pr.L || null;
    for (let i = 1; i < nSub; i++) {
      const f = i / nSub, Gi = V.add(C, V.lerp(pr.G, V.sub(G, C), f)), di = V.norm(V.lerp(pr.d, d, f));
      sR = holdArm(rig, r, 'R', Gi, di, n, hA, pd.grip, poleR, sR, box);
      if (st.tw > 0.001 && sL) sL = holdArm(rig, r, 'L', V.madd(Gi, di, -K.gap * S), di, V.scale(n, -1), hA, gL, poleL, sL, box);
    }
    let aR = holdArm(rig, r, 'R', G, d, n, hA, pd.grip, poleR, sR, box);
    const GL = V.madd(G, d, -K.gap * S);
    let aL = st.tw > 0.001 ? holdArm(rig, r, 'L', GL, d, V.scale(n, -1), hA, gL, poleL, sL || { phi: 0, sig: 0 }, sL ? box : 180) : null;
    // (the clavicles follow the arms - the rig's rhythm: the shoulder moved, solved again from there)
    const sw = Object.assign({}, sp1, { q: Object.assign({}, sp1.q, { upperarm_R: aR.qU, forearm_R: aR.qF, hand_R: aR.qH }, aL ? { upperarm_L: aL.qU, forearm_L: aL.qF, hand_L: aL.qH } : {}) });
    r = R.fk(rig, sw, fo);
    aR = holdArm(rig, r, 'R', G, d, n, hA, pd.grip, poleR, aR, 4);
    if (aL) aL = holdArm(rig, r, 'L', GL, d, V.scale(n, -1), hA, gL, poleL, aL, 4);
    st.prev = { R: { phi: aR.phi, sig: aR.sig }, L: aL ? { phi: aL.phi, sig: aL.sig } : null, G: V.sub(G, C), d };
    // the free left hand (a weak swing's): its wrist toward the key's place, the forearm and the hand as the base has them
    let fL = null;
    if (st.tw < 0.999) {
      const T = V.add(C, V.scale(M([Qc.fx, Qc.fy, Qc.fz]), S)), ik = IK().twoBone(rig, r, 'upperarm_L', 'forearm_L', T, poleL, -1);
      const tw0 = par(base, 'forearm_L')[2], qF = Q.mul(ik.qLower, Q.axisAngle([0, 1, 0], rig.by.forearm_L.dof.t[0] * tw0 * d2r));
      fL = { qU: ik.qUpper, qF, qH: R.paramsToQuat(rig.by.hand_L, par(base, 'hand_L')) };
    }
    // the arms blended in by w, the left between free and on the handle by the two-hand share
    const blendP = (id, qa, qb, t) => { const b = rig.by[id], pa = R.clampParams(b, R.quatToParams(b, qa)), pb = R.clampParams(b, R.quatToParams(b, qb)); return pa.map((x, i) => x + (pb[i] - x) * t); };
    for (const [id, k] of [['upperarm_R', 'qU'], ['forearm_R', 'qF'], ['hand_R', 'qH']]) {
      const b = rig.by[id], pb = R.clampParams(b, par(base, id)), ps = R.clampParams(b, R.quatToParams(b, aR[k]));
      j[id] = pb.map((x, i) => x + (ps[i] - x) * w); delete q[id]; }
    for (const [id, k] of [['upperarm_L', 'qU'], ['forearm_L', 'qF'], ['hand_L', 'qH']]) {
      const b = rig.by[id], pb = R.clampParams(b, par(base, id));
      const ps = aL && fL ? blendP(id, fL[k], aL[k], st.tw) : R.clampParams(b, R.quatToParams(b, (aL || fL)[k]));
      j[id] = pb.map((x, i) => x + (ps[i] - x) * w); delete q[id]; }
    const out = Object.assign({}, sp, { j, q });
    // the grip back from a sprint's turn in the fingers and into the finger grip as the swing comes in; the left
    // fingers round the handle
    out.grip = Rock.actor.motion.batGrip(rig, (inp.gripK || 0) * (1 - w), K.grip * w);
    const cu = base.curl || {};
    out.curl = { R: cu.R != null ? cu.R : 1, L: (cu.L != null ? cu.L : 1) + (K.curl - (cu.L != null ? cu.L : 1)) * st.tw * w };
    st.diag = { G, d, C, vR: aR.v, vL: aL ? aL.v : null, P, fr: { C0: V.sub(C, shift), Rh, S, standK } };
    return out;
  }
  // shorten a strike plan's follow-through (toward the contact) until the bat's tip stays 8 cm over the floor as drawn
  // (the plan's bat, planBat, in the body's frame fr where the strike starts - a prediction asks the same)
  function groundPlan(st, fr, groundY, proj) {
    const py = proj ? proj.py : 0.4, F0 = st.F, Cq = st.C, f0 = Object.assign({}, fr, { v: [0, 0, 0] });
    for (const f of [1, 0.85, 0.7, 0.55, 0.4, 0.25, 0.1]) {
      st.F = lerpQ(Cq, F0, f); planStrike(st);
      let ok = true;
      for (const v of [0.15, 0.3, 0.5, 0.7, 0.85, 1]) { const t = planBat(st, (st.D || 0) + st.Tc + v * st.Tf, f0).b; if (t[1] - py * t[2] > groundY - 2) { ok = false; break; } }
      if (ok) return;
    }
  }

  // ---------------------------------------------------------------- the look
  // the head turned toward a world point (a ball in the air) over any pose - a yaw (the joints' twist) and a pitch (their
  // flexion), the neck 0.4 and the head 0.6 of each and the head what the neck has no room for (the joints' ranges, as
  // fk clamps them), found by Newton steps on the face's azimuth (the yaw) and elevation (the pitch) in the upper chest's
  // frame (2 a frame from the last frame's) - a target behind her turns the head as far as it goes on the side it is turned to,
  // its height still followed -, within LOOK.yaw / LOOK.pitch and the room both joints have, followed by a critically
  // damped spring (LOOK.w) at most LOOK.rate deg/s, weighted by k (0..1, the caller's to follow in time). target null: the last answer, faded by k. ls: its
  // state ({}) [D]
  const LOOK = { rate: 500, w: 25, yaw: 75, pitch: [-50, 40] };   // w: rad/s, the spring's (4 Hz, 63 % in 80 ms)
  function look(rig, pose, target, k, fo, ls, dt) {
    if (!(k > 1e-4)) return pose;
    const R = RIG(), par = id => pose.q && pose.q[id] ? R.quatToParams(rig.by[id], pose.q[id]) : (pose.j && pose.j[id] || [0, 0, 0]).slice();
    // the face's axis in the head's frame; up, forward and the side in the upper chest's (spine3), from the stand
    if (!rig._faceL) { const r0 = R.fk(rig, R.ground(rig, { j: R.POSES.stand, yaw: 0 }, 0, 0, {}), {}), Ci = Q.conj(r0.by.spine3.R);
      rig._faceL = Q.rotate(Q.conj(r0.by.head.R), Q.rotate(r0.Rw, [1, 0, 0]));
      const up = V.norm(Q.rotate(Ci, [0, -1, 0])), f = Q.rotate(Ci, Q.rotate(r0.Rw, [1, 0, 0])), fw = V.norm(V.sub(f, V.scale(up, V.dot(f, up))));
      rig._look3 = { up, fw, sd: V.cross(up, fw) }; }
    const nk = par('neck'), hd = par('head');
    // a joint's room from its pose either way: the twist's interval, the flexion's side of the swing ellipse at its bend
    const room = (d, p) => { const B = p[1] > 0 ? d.b[3] : -d.b[2], s = B > 0 ? Math.sqrt(Math.max(0, 1 - (p[1] / B) ** 2)) : 1;
      return { t: [Math.min(0, d.t[1] - p[2]), Math.max(0, d.t[2] - p[2])], a: [Math.min(0, d.a[2] * s - p[0]), Math.max(0, d.a[3] * s - p[0])] }; };
    const rN = room(rig.by.neck.dof, nk), rH = room(rig.by.head.dof, hd);
    const share = (v, n, h) => { const a = clamp(0.4 * v, n[0], n[1]); return [a, clamp(v - a, h[0], h[1])]; };
    const yR = [Math.max(-LOOK.yaw, rN.t[0] + rH.t[0]), Math.min(LOOK.yaw, rN.t[1] + rH.t[1])];
    const pR = [Math.max(LOOK.pitch[0], rN.a[0] + rH.a[0]), Math.min(LOOK.pitch[1], rN.a[1] + rH.a[1])];
    const mk = (y, p, kk) => { const j = Object.assign({}, pose.j), q = Object.assign({}, pose.q), Y = share(y * kk, rN.t, rH.t), P = share(p * kk, rN.a, rH.a);
      j.neck = [nk[0] + P[0], nk[1], nk[2] + Y[0]]; j.head = [hd[0] + P[1], hd[1], hd[2] + Y[1]]; delete q.neck; delete q.head;
      return Object.assign({}, pose, { j, q }); };
    if (ls.y == null) { ls.y = 0; ls.p = 0; ls.vy = 0; ls.vp = 0; }
    // past the room the head shows the same: held to it (its speed out of it gone), a target coming back is followed at once
    const hold = (x, v, r) => { const c = clamp(ls[x], r[0], r[1]); if (c !== ls[x]) { ls[x] = c; if ((c - (r[0] + r[1]) / 2) * ls[v] > 0) ls[v] = 0; } };
    hold('y', 'vy', yR); hold('p', 'vp', pR);
    if (target && dt > 0) {
      const L3 = rig._look3, wr = x => x - 360 * Math.round(x / 360);
      const ae = (r, v) => { const l = Q.rotate(Q.conj(r.by.spine3.R), v); return [Math.atan2(V.dot(l, L3.sd), V.dot(l, L3.fw)) / d2r, Math.asin(clamp(V.dot(l, L3.up), -1, 1)) / d2r]; };
      const face = (y, p) => { const r = R.fk(rig, mk(y, p, 1), fo), f = Q.rotate(r.by.head.R, rig._faceL); return { f, c: r.points.headCentre, Rw: r.Rw, r, ae: ae(r, f) }; };
      // the face kept turned toward the viewer as fk's cheat turns it (the direction to the target turned by as much
      // about the body's vertical): a target straight ahead leaves the head as it was
      const ch = fo && fo.cheat && fo.cheat.head || 0, cq = Q.rotY(-ch * Math.cos((pose.yaw || 0) * d2r) * d2r);
      const want = f0 => Q.rotate(f0.Rw, Q.rotate(cq, Q.rotate(Q.conj(f0.Rw), V.norm(V.sub(target, f0.c)))));
      let y = ls.y, p = ls.p;
      for (let it = 0; it < 2; it++) {
        // finite differences into the room (at its edge the step out would read 0)
        const hy = y + 1 <= yR[1] ? 1 : -1, hp = p + 1 <= pR[1] ? 1 : -1;
        const f0 = face(y, p), fy = face(y + hy, p), fp = face(y, p + hp), w = ae(f0.r, want(f0));
        const Jy = [wr(fy.ae[0] - f0.ae[0]) * hy, (fy.ae[1] - f0.ae[1]) * hy], Jp = [wr(fp.ae[0] - f0.ae[0]) * hp, (fp.ae[1] - f0.ae[1]) * hp];
        let ez = wr(w[0] - f0.ae[0]); const el = w[1] - f0.ae[1];
        // (behind her, round the side the head is already turned to - not across from one side to the other -, from
        // ahead round toward the viewer)
        if (Math.abs(ez) > 150) { let sd = Math.sign(Jy[0] * y); if (!sd) sd = Math.sign(wr(ae(f0.r, [0, 0, -1])[0] - f0.ae[0])) || 1;
          if (Math.sign(ez) !== sd) ez -= 360 * Math.sign(ez); }
        // the yaw from the azimuth, the pitch from the elevation (Jacobi steps: coupled, an azimuth out of reach - behind
        // her - would drive the pitch to its end)
        const lm = 1e-3;
        y = clamp(y + clamp(Jy[0] * ez / (Jy[0] * Jy[0] + lm), -30, 30), yR[0], yR[1]); p = clamp(p + clamp(Jp[1] * el / (Jp[1] * Jp[1] + lm), -30, 30), pR[0], pR[1]);
      }
      // followed by a critically damped spring (no start or stop at once), its speed at most LOOK.rate
      const w = LOOK.w, n = Math.max(1, Math.ceil(dt / 0.004)), hh = dt / n;
      for (let i = 0; i < n; i++) {
        ls.vy = clamp(ls.vy + (w * w * (y - ls.y) - 2 * w * ls.vy) * hh, -LOOK.rate, LOOK.rate); ls.y += ls.vy * hh;
        ls.vp = clamp(ls.vp + (w * w * (p - ls.p) - 2 * w * ls.vp) * hh, -LOOK.rate, LOOK.rate); ls.p += ls.vp * hh;
      }
    }
    return mk(ls.y, ls.p, k);
  }

  // ---------------------------------------------------------------- self test
  function selfTest() {
    const R = RIG(), rig = R.build(R.DEFAULT), res = [], ok = (name, c, info) => res.push({ name, ok: !!c, info: info || '' });
    const fo = { cheat: { pelvis: 10, chest: 20, head: 25 } }, S = rig.S;
    const ang = (a, b) => Math.acos(clamp(V.dot(a, b), -1, 1)) / d2r;
    // a swing from the stand pose (in the air for the aim straight down), the aim held before the key (a direction,
    // then the key), released after `hold` s: at contact the bat on its plan (the arms' solve), its centre of
    // percussion's speed; the solve's worst over the strike at full weight; the hands' top speed; the head clear of
    // the bat; the pose back to the base's after it; the centre of percussion's largest acceleration. At hz frames a
    // second (120; a frame at 1x is 1/60 s, at 1/10 x 1/600 s of the game's time)
    const run = (hold, aim, air, hz) => {
      const dt = 1 / (hz || 120);
      const st = create(), base = R.ground(rig, { j: R.POSES.stand, yaw: 0 }, 0, 0, fo);
      st.aim = st.frame = aim;
      let con = null, prevC = null, prevC2 = null, prevG = null, head = Infinity, worst = 0, hands = 0, acc = 0, last = null, ex = 0;
      for (let i = 0; i < Math.round(2 / dt); i++) {
        const ev = update(st, { held: i * dt < hold, aim, allowed: true, mode: 'hold', charge: 0.6, speed: 1 }, dt);
        const p = pose(rig, st, base, { fo, air, dt, groundY: air ? null : 0 }), r = R.fk(rig, p, fo), b = bat(r);
        if (st.w > 0.99 && st.diag) { worst = Math.max(worst, ang(b.dir, st.diag.d)); ex = Math.max(ex, st.diag.vR, st.tw > 0.5 && st.diag.vL != null ? st.diag.vL : 0); }
        if (prevC && ev.some(e => e.kind === 'contact')) con = { v: V.len(V.sub(b.cop, prevC)) / dt / S / 100, err: ang(b.dir, st.diag.d), two: st.two, cb: st.C.b };
        if (prevG && st.ph === 'strike') hands = Math.max(hands, V.len(V.sub(b.grip, prevG)) / dt / S / 100);
        if (prevC2) acc = Math.max(acc, V.len(V.add(V.sub(b.cop, V.scale(prevC, 2)), prevC2)) / dt / dt / S / 100);
        prevC2 = prevC; prevC = b.cop; prevG = b.grip;
        const hc = r.points.headCentre, ab = V.sub(b.tip, b.knob), tt = clamp(V.dot(V.sub(hc, b.knob), ab) / V.dot(ab, ab), 0, 1);
        if (st.w > 0.5) head = Math.min(head, V.len(V.sub(hc, V.madd(b.knob, ab, tt))) / S);
        last = { p, base };
      }
      let back = 0; for (const id in last.p.j) { const a = last.p.j[id], b0 = (last.base.j[id] || [0, 0, 0]); if (a && (last.p.q || {})[id] == null) back = Math.max(back, ...a.map((x, i) => Math.abs(x - (b0[i] || 0)))); }
      return { con, worst, head, back, hands, acc, ex };
    };
    const A = SWING.aim, full = run(0.7, A.fwd), tap = run(0.05, A.fwd);
    const cs = o => o.con ? o.con.v.toFixed(1) + ' m/s, ' + o.con.err.toFixed(1) + ' deg off its plan, ' + (o.con.two ? 'two' : 'one') + '-handed' : 'no contact';
    ok('swing: a full charge forward - two-handed, the bat on its plan at contact (< 4 deg), the centre of percussion 15-26 m/s (M&N 19.7)',
      full.con && full.con.two === 1 && full.con.err < 4 && full.con.v > 15 && full.con.v < 26, cs(full));
    ok('swing: a tap - one-handed and slower (< 0.75 of the full)', tap.con && tap.con.two === 0 && full.con && tap.con.v < 0.75 * full.con.v, cs(tap));
    ok('swing: the hands\' top speed in a full charge 4-9 m/s (M&N 6.2)', full.hands > 4 && full.hands < 9, full.hands.toFixed(1) + ' m/s');
    { const f60 = run(0.7, A.fwd, false, 60), f600 = run(0.7, A.fwd, false, 600);
      ok('swing: the same at 60 frames a second (1x) and at 600 (1/10 x) - the arms\' solve within 4 deg of the plan, the bat\'s largest acceleration under 2x the 120 Hz one (no jerks slowed down)',
        f60.worst < 4 && f600.worst < 4 && f60.acc < 2 * full.acc && f600.acc < 2 * full.acc,
        'worst ' + f60.worst.toFixed(1) + ' / ' + full.worst.toFixed(1) + ' / ' + f600.worst.toFixed(1) + ' deg, acc ' + f60.acc.toFixed(0) + ' / ' + full.acc.toFixed(0) + ' / ' + f600.acc.toFixed(0) + ' m/s2 (60 / 120 / 600)'); }
    // (the bat can stay near its plan while an arm goes past its range for it: at 60 Hz once 10 deg, the bat 2.9 deg
    // off - the solve had crossed to another answer; the ranges kept as at 120 Hz, forward and straight up)
    { const u60 = run(0.7, A.up, false, 60), f60 = run(0.7, A.fwd, false, 60), u120 = run(0.7, A.up, false, 120);
      ok('swing: at 60 frames a second the arms near their ranges as at 120 (forward, straight up; < 5 deg past - an answer crossed to went 10 past)', f60.ex < 5 && u60.ex < 5,
        'forward ' + f60.ex.toFixed(1) + ' / ' + full.ex.toFixed(1) + ', up ' + u60.ex.toFixed(1) + ' / ' + u120.ex.toFixed(1) + ' deg past (60 / 120 Hz)'); }
    ok('swing: the bat clear of the head (> 9 cm), back to the base pose', full.head > 9 && full.back < 0.5, 'head ' + full.head.toFixed(1) + ' cm; left over ' + full.back.toFixed(2) + ' deg');
    for (const [nm, aim, air] of [['forward-up', A.fwdUp, false], ['up', A.up, false], ['up (air)', A.up, true], ['forward-down', A.fwdDown, false], ['down (ground)', A.groundDown, false], ['down (air)', A.down, true], ['forward (air)', A.fwd, true]]) {
      const o = run(0.7, aim, air);
      ok('swing ' + nm + ': on its plan at contact (< 4 deg; the contact ' + (o.con ? Math.abs(o.con.cb).toFixed(0) : '-') + ' deg before the aim), within 15 deg of it all through, > 12 m/s',
        o.con && o.con.err < 4 && o.worst < 15 && o.con.v > 12, cs(o) + '; worst ' + o.worst.toFixed(1) + ' deg');
    }
    return res;
  }

  Rock.actor = Rock.actor || {};
  Rock.actor.swing = { SWING, LOOK, create, update, pose, bat, active, planeOf, psiOf, keysFor, strikeAt, strikePlan, releasePlan, planBat, groundPlan, look, holdArm, handFrame, selfTest };
  (Rock.modules = Rock.modules || {}).actorSwing = actorSwingModule;
})(globalThis.Rock = globalThis.Rock || {});
