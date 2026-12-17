/*
 * crawler/crawler.js - the Crawler: a heavy quadruped walking robot on four long spider legs - the body hangs below the
 * knees, its highest joints -, steered by the keys and carried by its legs on any surface they reach (pure, no DOM).
 *
 * MORPHOLOGY (the user, 2026-12-15): about half her height (the knees' tops ~89 cm), three times her width (the
 * collision box ~219 cm against her 72), three times her mass (195 kg). Every length scales with `size`; the femur and
 * the tibia have lengths of their own. A leg: a hip yaw joint at a corner of the body, a short coxa, the femur rising
 * outward to the knee, the tibia falling to a passive ankle over the foot's claws - a sprawled leg as on the TITAN
 * walking robots and on spiders. The neutral stance is set by angles (STANCE), so the heights follow the lengths. The
 * body walks either way and does not turn (turned round on the spot by stepping, it took seconds): a sensor eye at
 * either end, the one the way it goes lit, cross-fading as it turns.
 * LOOK (RIOT ROOTS, the user 2026-12-15; the body 2026-12-17, LOOK): clockwork of patinated bronze, worn steel and brass,
 * simple shapes, no textures. The body ruled by a round, glowing blue energy core, held between a heavy bronze block at
 * one end (the big eye, on top the cradle for her in the symbiosis: rig.cradle, pose.seat) and a smaller steel one at the
 * other (a small lamp, an exhaust); several big gears turning with the gait's clock; nothing symmetric. Legs of bronze,
 * worn steel and brass, heavy joints, claws that spread on the surface along it and curl in as a foot swings.
 *
 * FRAMES as the player's (ARCHITECTURE.md): model cm, X to the body's +x end, Y up, Z right; world game units
 * (S = 0.25 u/cm), y down, z away from the viewer; world = pos + S·R·model, R = rotX(180°)·rotZ(pitch) - the pitch its
 * roll in the screen's plane: 0 upright, 90° on a wall to its right, 180° on a ceiling. The right legs (model +z) are
 * the near ones. The level: inp.solid(x, y) -> inside it? (its 2D profile; Rock.actor.surface asks it).
 * THE LEGS CARRY IT (the user, 2026-12-15: it walks slopes, walls and ceilings, onto a wall or a ceiling where its legs
 * find support; steerable, from surface to surface where its legs reach; through a chimney - "not a collision box
 * crawling with its legs placed by IK"): the keys point a way; its feet find footholds on whatever surface their legs
 * reach (`foothold`: the procedural spiders' casts - under the place, the hip's line to it, an arc round the hip); the
 * body's place and roll are the rigid fit of its legs' neutral stance onto its feet's support (Kabsch 1976, in 2D:
 * Rock.actor.math.fit2) turned toward the mean of the surfaces' normals it stands on. So it turns onto a wall as its
 * front feet step onto it, round a ceiling's end as they find its face, and spans a chimney with its front feet on one
 * wall and its hind feet on the other (the normals cancel: the fit alone). It goes no further than two legs still reach
 * their footholds (the free-climbing robots' stances: a body moves only within its holds' reach - Bretl 2006); its case
 * stays out of the level (pushed out along the surface, the drive sliding along it). THE WAY AHEAD: a ghost of the body
 * walked ahead over the level by the same rules (its footholds, their fit, its case out of the level) - the keys drive
 * the body along it where it rises off the body's surface (a wall's foot, a step up), slowing where it ends (no
 * footing, or its case held) to `DRIVE.creep` of its speed - its legs' reach stops it -, braking `DRIVE.brake` times
 * as hard as it speeds up; the feet aim at the ghost's
 * stance where the body will be. With fewer than two feet holding it falls under the game's gravity, turning upright,
 * and holds on where its feet meet the level; Space lets go of a wall or a ceiling.
 * THE PROJECTED SURFACE (`rake`): the level is a 2D profile, drawn as itself at every depth; a foot at depth z stands
 * where its projection meets the profile - its 3D point lift(q, z) (the scene's oblique projection, Rock.actor.project's
 * projector). Without it the near feet, ~45 cm before the walk line, were drawn 18 cm inside the ground and the far ones
 * above it. The body's place comes from the feet's 3D points; the legs take the difference.
 *
 * GAIT (SOURCES.md, "Crawler"): one clock (cycles); each leg lifts off when the clock passes its offset and swings for
 * the robot's swing time (`GAIT.swing`, the same at every speed - Halbertsma 1983 -, ~ sqrt(size)), then stands until
 * its next lift-off. Offsets: the lateral sequence walk (Hildebrand 1965) - trailing left 0, leading left `lag`,
 * trailing right 0.5, leading right 0.5 + lag -, the regular crawl at lag 0.25 (one leg up at a time: statically stable
 * needs duty >= 0.75, and from 0.75 to 0.83 only this sequence is - McGhee & Frank 1968), toward the trot (lag 0.5, duty
 * 0.5: the diagonal pairs) as the stance shortens with the speed. Stride length by dynamic similarity, lambda/h =
 * 2.3 Fr^0.3 (Alexander 1976; Fr = v^2/(g h), h the hip's height), the stance's travel no longer than the legs' room
 * (`stepMax`, steps quicker instead). "Leading" is by the way it goes along the body. A swing lands at the leg's
 * neutral place where the body will be at the touchdown plus half the stance's travel ahead (Raibert 1986's neutral
 * point), on the foothold nearest to it, re-aimed until 3/4 of the swing; the foot is lifted off its surface, carried
 * on a minimum-jerk path (Flash & Hogan 1985) and put down onto its place along its normal (`carryU`, `humpU`), over
 * the level between. A leg folds no further than its femur less
 * its tibia (`foldR`): a foothold is no nearer the hip where the foot comes down, and on its leg's side of the hip; a
 * standing leg nearing the fold lifts; a swinging foot nearing it spreads out sideways - in depth, its leg abducted as a
 * sprawled leg's, the path it is drawn on kept. Re-aimed after 1/4 of a swing, a target goes to another foothold far
 * off only if its own is gone, through two filters, and settles onto the surface by the touchdown. Standing, a foot
 * more than `tol` from its place - or pushed and held back: toward holds the way the keys point - steps in the same
 * sequence (the clock runs at
 * one swing and a pause per leg while one has to); a lift leaves two feet standing. Out of its turn a leg lifts at its
 * reach's limit, or far behind its place; the standing legs are taken by their kinematic margin - how far the body
 * can still go before the leg lets go -, the least first (the free gait, McGhee & Iswandhi 1979).
 * BODY: legs as springs - sagging along its up as legs leave the surface (sag ~ m g / (n k)) through a mass-spring-
 * damper of omega ~ sqrt(k / m) (a heavier robot sways slower and sags more), its roll nodding with the acceleration;
 * in the crawl it shifts toward the centroid of the feet it stands on before a foot lifts (static stability, McGhee &
 * Frank's support polygon). Falling, the legs reach out from the body (a foot that meets the level stands); holding on
 * again is caught by the spring, at the speed of the same fall under real gravity (the game's gravity is ~9x).
 * Its dynamics, as drawn (the legs reach for it, the case's place is the fit's): a dip at each touchdown, down and up
 * over half the stance, deeper the faster it came down, its end's roll rocking (the spring-mass leg, Blickhan 1989),
 * as much as its weight is on its legs (a floor all, a ceiling none); lower and leaning in at speed where its way goes
 * on straight; held back as the keys start it and carried on over its feet as they stop it, then back, its roll
 * nodding (follow-through, Lasseter 1987); crouched before its way rises, let go as it rises (anticipation). The legs
 * come to their length and their fold softly (the shared soft reach).
 *
 * API (Rock.crawler): DEFAULT, STANCE, GAIT, BODY, DRIVE, WAY, FOOT, build(dims) -> rig, gaitParams(rig, v m/s, o
 *   { swing (s), step (of the reach) }), create() -> state, place(state, x, y, roll) (the body's centre, world: its feet
 *   put on the level at the next step),
 *   step(rig, st, inp) -> pose   inp = { dt, ix, iy (the keys' way on the screen, -1..1), letGo (Space), speed, acc
 *     (u/s, u/s^2 at 195 kg), cling (deg: the steepest surface from the world's up it holds to), swing, step (the
 *     player's gait settings, gaitParams' o), solid (x, y: inside the level?), px, py (the projection), g, maxFall (the
 *     game's gravity, u/s^2; its fastest fall, u/s) }
 *   pose: { pos, R, pitch, facing, gear, gearW (the gears' clock and its rate, cycles), t (s), legs [{ id, hip, base, knee, ankle, foot, grip, an (the contact's normal), miss,
 *     mode, to (a swing's target, world) }], gp, air, attached, speed (u/s), seat (the cradle's centre, world), way
 *     ([{ p, a }]: the way ahead - the ghost's centre, drawn, and roll - or null) }
 *   project(rig, pose, opts) -> { parts, S, zRef, P, toViewer, palette } for Rock.render.actor.draw (opts { px, py, state });
 *   palette: PALETTE with this frame's eye colours - draw with it
 *   PALETTE (the drawing's colours); frame(roll) -> { n, t }: the body's up and +x way as drawn
 */
(function crawlerModule(Rock) {
  'use strict';
  // (the shared helpers, Rock.actor.math: the swing's carry - minimum jerk, Flash & Hogan 1985 - and lift, the spring)
  const { V, Q, ease, spring } = Rock.actor.math, { clamp, smooth, lerp, wrapPi } = ease;
  const D2R = Math.PI / 180, S = 0.25, G = 9.81;

  // cm, kg; size scales every length
  const DEFAULT = { size: 1, femur: 50, tibia: 95, coxa: 6, bodyLen: 70, bodyWid: 40, bodyHgt: 24, mass: 195 };
  // the neutral stance: the femur's rise and the tibia's fall from the horizontal, the legs' splay from the body's axis (deg)
  const STANCE = { femur: 40, tibia: 70, splay: 20 };
  const GAIT = {
    strideK: 2.3, strideE: 0.3,              // lambda / h = 2.3 Fr^0.3 (Alexander 1976)
    frSlow: 0.01,                            // the slowest cycle's Fr
    dutyWalk: 0.8, dutyTrot: 0.5,            // the regular crawl's band 0.75-0.83 (McGhee & Frank 1968); the trot
    lagWalk: 0.25, lagTrot: 0.5,             // the lead leg after its trailing one on the same side, of a cycle (Hildebrand 1965)
    stepMax: 0.6,                            // the stance's travel, of the neutral horizontal reach [D]
    swing: 0.15,                             // the swing's time at size 1 (s; ~ sqrt(size)): the same at every speed (Halbertsma 1983) [D]
    liftOff: 0.15, plant: 0.2, rise: 0.35, fall: 0.4, // the swing: carried from 0.15 to 0.8 of it, up by 0.35, down over its last 0.4 [D]
    lift: 0.2,                               // the swing's least lift, of the knee's height [D]
    clear: 0.06,                             // over the ground between, of the knee's height [D]
    tol: 0.09,                               // standing: a foot this far from its place (of the reach) steps [D]
    retarget: 0.75, minSwing: 0.06, airReach: 0.35, // re-aimed up to 3/4 of a swing; the shortest swing (s); a foot in the air reaches down (of the ride height) [D]
    jump: 0.25,                              // after 1/4 of a swing a re-aim this far (of the reach) is taken only if its footing is gone [D]
    letGo: 0.06,                             // a foot meeting the ground in the air: stands if its leg reaches it this long (s) [D]
    soft: 6,                                 // cm: the legs' soft reach, inside their length and their fold (her legs' band) [D]
    turn: 1.35, turnMax: 3,                  // a swing's length over its nearest pass by the hip (flat at 2.5 m/s: 1.33 at most); its time up to 3x [D]
    dragTau: 0.025 };                        // a foot let go at its leg's limit eased onto the circle it is dragged on (s) [D]
  const BODY = {
    sag: 3,                // cm of the static sag on four legs at mass0 (the legs' stiffness; more legs up, more) [D]
    omega: 16, zeta: 0.55, // the body on its legs at mass0, size 1 (rad/s): ~2.5 Hz, a little overshoot [D]
    mass0: 195,
    pitchOmega: 9, nod: 1.5, // nose up per m/s^2 of acceleration (deg) [D]
    sway: 0.6, swayOmega: 7, swayMax: 0.12, // the crawl's shift toward its support (share, rad/s, of the reach) [D]
    // (the body's dynamics, the user 2026-12-17: livelier, quicker, not jerky) [D]
    bob: 1.2, bobPitch: 1.2, bobMax: 2.5, // a touchdown's dip (cm, at size 1) and its end's roll (deg) per m/s, up to bobMax m/s
    bobRise: 0.4,                        // the dip's share of its time going down (min-jerk down, then up); all at once 3 cm at most
    crouch: 4, lean: 3, postV: [1, 2.5], // lower (cm) and leaning into the way (deg), eased in from postV[0] to postV[1] m/s; where the way goes on straight
    inert: 1.5, inertMax: 5, inertOmega: 8, inertZeta: 0.6, // along the body (cm per m/s^2 of the keys' acceleration, the most cm): held back starting, on over its feet stopping, and back
    antic: 4, anticTau: 0.15, anticNear: 6, // crouched (cm) before the way rises ahead, through a filter (s); risen up to anticNear u ahead: its body on it, let go
    faceOmega: 9,
    gearTurn: 0.5, gearTau: 0.15 }; // the clockwork's main gear: turns per gait cycle; the lag of its speed (s) [D]
  // the legs; fx: +1 at the body's +x end; sz: +1 right (near the viewer)
  const LEGS = [{ id: 'LF', fx: 1, sz: -1 }, { id: 'RF', fx: 1, sz: 1 }, { id: 'LH', fx: -1, sz: -1 }, { id: 'RH', fx: -1, sz: 1 }];

  function build(dims) {
    const d = Object.assign({}, DEFAULT, dims), s = d.size;
    const af = STANCE.femur * D2R, at = STANCE.tibia * D2R, sp = STANCE.splay * D2R;
    // (the tibia's length is the knee to the sole along the neutral stance: its steel shank ends at a passive ankle
    // `ankle` above the claws' contact - the legs' heights unchanged by the foot)
    const ankle = 7 * s, f = d.femur * s, t = d.tibia * s - ankle / Math.sin(at), c = d.coxa * s, L = d.bodyLen * s, W = d.bodyWid * s, Hb = d.bodyHgt * s;
    const hx = 0.4 * L, hz = 0.45 * W, hy = 0.15 * Hb;
    // (the neutral foot: from the hip out along the splay by the coxa, the femur and the tibia; below it the ground)
    const reachH = c + f * Math.cos(af) + t * Math.cos(at), footY = hy + f * Math.sin(af) - t * Math.sin(at) - ankle;
    const legs = LEGS.map(l => { const dir = [l.fx * Math.cos(sp), 0, l.sz * Math.sin(sp)], hip = [l.fx * hx, hy, l.sz * hz];
      return Object.assign({}, l, { hip, dir, neutral: [hip[0] + dir[0] * reachH, footY, hip[2] + dir[2] * reachH] }); });
    const footX = Math.abs(legs[0].neutral[0]);
    const kneeH = t * Math.sin(at) + ankle, rideH = -footY;
    return { d, s, f, t, c, L, W, Hb, hy, ankle, legs, reachH, rideH, hipH: hy - footY, kneeH,
      // (the robot's height: the knees' tops or the body's; its width: the feet's span with a step's room)
      height: Math.max(kneeH, rideH + Hb / 2), width: 2 * (footX + 0.12 * reachH),
      mass: d.mass, stepMax: GAIT.stepMax * reachH,
      // the cradle on top for her in the symbiosis (model, cm): its centre on the front block's top and its half sizes
      // (LOOK)
      cradle: { c: LOOK.cradle.c.map(v => v * s), hl: LOOK.cradle.hl * s, hw: LOOK.cradle.hw * s },
      radii: { hip: 6.4 * s, femur: [5.6 * s, 4.4 * s], knee: 6.6 * s, cap: 2.8 * s, sleeve: [4.6 * s, 4 * s], shank: [3.2 * s, 2.4 * s],
        ankle: 3.4 * s, claw: [1.7 * s, 0.8 * s], clawLen: 8 * s } };
  }

  // the gait at v m/s: the Froude number, duty factor, lag, stride (cm), cycle and its parts (s); o: { swing (s at
  // size 1), step (the stance's travel, of the reach) } - the player's settings
  // THE SWING'S TIME IS THE ROBOT'S (the user, 2026-12-17: quicker, crisper legs): the same at every speed - the speed
  // set by the stance (the cat, Halbertsma 1983: the swing changes much less with the speed than the stance, which
  // shortens as it goes faster) -, ~ sqrt(size) (dynamic similarity). The stride by Alexander's lambda / h, the stance's part of
  // it no longer than the legs' room: walking it crawls with one leg up at a time to ~1 m/s (duty >= 0.75: statically
  // stable, McGhee & Frank 1968), faster it walks and trots; the swing no longer than the stance (duty >= 0.5)
  function gaitParams(rig, v, o) {
    const h = rig.hipH / 100, Fr = v * v / (G * h), Tsw0 = Math.max(GAIT.minSwing, (o && o.swing || GAIT.swing) * Math.sqrt(rig.s));
    const stepMax = o && o.step ? o.step * rig.reachH : rig.stepMax;
    // (the slowest cycle: at Fr 0.01 - slower, the steps shorten at that cycle)
    const Tmax = Math.max(GAIT.strideK * Math.pow(GAIT.frSlow, GAIT.strideE) * h / Math.sqrt(GAIT.frSlow * G * h), Tsw0 / (1 - GAIT.dutyWalk));
    const lamA = GAIT.strideK * Math.pow(Math.max(Fr, 1e-9), GAIT.strideE) * h * 100;
    let Tst = v > 1e-4 ? Math.min(stepMax, Math.max(0, lamA - 100 * v * Tsw0)) / (100 * v) : Infinity;
    const Tsw = Math.min(Tsw0, Tst);
    let T = Tst + Tsw;
    if (T > Tmax) { T = Tmax; Tst = T - Tsw; }
    // (the lag no less than the swing's share: two legs up at once only diagonal ones - the lateral sequence walk's
    // diagonal couplets, Hildebrand 1965 -, from the regular crawl at duty 0.75-0.8 to the trot's 0.5)
    const duty = Tst / T, lag = clamp(1 - duty, GAIT.lagWalk, GAIT.lagTrot), k = smooth((GAIT.dutyWalk - duty) / (GAIT.dutyWalk - GAIT.dutyTrot));
    // (standing, its feet put back under it: one at a time, each its swing and a pause after it)
    return { Fr, k, duty, lag, lam: 100 * v * T, T, Tmax, Tst, Tsw, Trest: Tsw0 / (1 - GAIT.dutyWalk),
      gait: duty >= 0.745 ? 'crawl' : duty > 0.6 ? 'walk' : 'trot' };
  }
  // each leg's lift-off in the cycle (lead: the legs at the body's end it goes toward)
  const offsets = (lag, dir) => LEGS.map(l => (l.sz < 0 ? 0 : 0.5) + (l.fx * dir > 0 ? lag : 0));
  // A SWING LIFTED, CARRIED AND PUT DOWN (the user, 2026-12-17: crisper, more precise legs): up off its surface first,
  // carried to its place (minimum jerk), then down onto it along its normal - at u, its carry (0 -> 1) and its lift
  // (0 -> 1 -> 0, Rock.actor.math.ease)
  const carryU = u => ease.carry(u, GAIT.liftOff, GAIT.plant), humpU = u => ease.hump(u, GAIT.rise, GAIT.fall);
  // the way it lifts at the carry c: turned from the normal of the surface it leaves to the one's it reaches by the angle
  // F.da (kept continuous as the aim moves - from a thin plate's underside to its top, round its end)
  const swingN = (F, c) => { const a = Math.atan2(F.nFrom[1], F.nFrom[0]) + (F.da || 0) * c; return [Math.cos(a), Math.sin(a)]; };
  const swingDa = F => { let d = wrapPi(Math.atan2(F.nTo[1], F.nTo[0]) - Math.atan2(F.nFrom[1], F.nFrom[0]));
    if (F.da != null) d += 2 * Math.PI * Math.round((F.da - d) / (2 * Math.PI)); return d; };

  const Rbody = pitch => Q.mul(Q.rotX(Math.PI), Q.rotZ(pitch));
  const toWorld = (pos, R, m) => V.madd(pos, Q.rotate(R, m), S);
  const toModel = (pos, R, w) => V.scale(Q.rotate(Q.conj(R), V.sub(w, pos)), 1 / S);
  function create() { return { init: false }; }

  // ---- the level (Rock.actor.surface): a 2D profile asked through inp.solid(x, y) (game units, y down); every place on
  // it is as drawn (`drawn`), a foot at depth z stands at its 3D point lift(q, z) (the rake)
  const reachOf = rig => (rig.f + rig.t) * S;
  const dot2 = (a, b) => a[0] * b[0] + a[1] * b[1];
  const norm2 = a => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; };
  // the body's frame as drawn at the roll a: its up n and its +x end's way t (y down; a 0 upright, 90 deg on a wall to its
  // right, 180 deg on a ceiling)
  const frame = a => ({ n: [-Math.sin(a), -Math.cos(a)], t: [Math.cos(a), -Math.sin(a)] });
  // a leg's depth between its hip and its neutral foot (u): its reach in the profile is less by it
  const dzOf = leg => Math.abs(leg.neutral[2] - leg.hip[2]) * S;
  // the nearest a foot's ankle comes to its hip, its leg folded (u): the femur less the tibia, with room; a swing is kept
  // out of it softly over FOLD_K beyond; a standing leg nearer than half that lifts; a foothold is no nearer than all
  const foldR = rig => (Math.abs(rig.f - rig.t) + 10) * S, FOLD_K = 12 * S;
  // footholds (the procedural spiders' casts): under the place along the body's down, from `down0` of the ride height
  // over it to `down1` under it; the line from the hip to it; else an arc about the hip of the place's distance, from
  // the leg's way out (`arcUp` deg over it) turned down past under the body (`arcSweep` deg in `arcStep` chords) - its
  // first footing. A leg reaches `reach` of its length, no nearer its hip than `near` of it, nor further than `side` of
  // it to the other side of the hip from its way out; a surface facing the body (its normal within `face` deg of the
  // body's up) [D]
  const FOOT = { down0: 0.5, down1: 1, reach: 0.9, near: 0.3, face: 125, arcUp: 25, arcSweep: 200, arcStep: 10, side: 0.15 };
  // a foothold for a leg near the place p (drawn), its hip (drawn), its way out from the body `out` -> { q, nrm } or null:
  // under p (a floor, a slope), or where the line from the hip meets the level (a wall ahead, a ceiling over a wall: the
  // place inside it), the nearer; none: round the arc - over a ledge's edge its face, a wall's top beyond it as the body
  // climbs it, a chimney's wall; in the leg's reach, in sight of the hip (not behind the level: the far side of a thin
  // slab), facing the body, held to (inp.cling: no steeper from the world's up) and not an edge
  function foothold(rig, inp, p, hip, nB, dz, out, hipT) {
    const solid = inp.solid, SF = Rock.actor.surface, R = FOOT.reach * reachOf(rig);
    const R2 = Math.sqrt(Math.max(0, R * R - dz * dz)), Rn = FOOT.near * reachOf(rig), cosF = Math.cos(FOOT.face * D2R);
    const ank = rig.ankle * S, dF2 = Math.pow(foldR(rig) + FOLD_K, 2) - dz * dz;
    const cosC = inp.cling != null && inp.cling < 180 ? Math.cos(inp.cling * D2R) : -2;
    const clear = (a, b) => { const d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(d[0], d[1]); if (L < 1e-6) return true;
      const r = SF.ray(solid, a, [d[0] / L, d[1] / L], L); return r == null || r === 0 || r > L - 1; };
    let best = null, bc = Infinity;
    // (judged: true taken or worse, false refused, a number - its distance from the hip - out of the leg's reach)
    const judge = (h, sight) => {
      if (!h || h.kink > 1 || dot2(h.nrm, nB) < cosF || -h.nrm[1] < cosC) return false;
      const dh = Math.hypot(h.q[0] - hip[0], h.q[1] - hip[1]); if (dh > R2 || dh < Rn) return dh;
      // (and its ankle out of the folded leg's reach about the hip where the foot comes down - the place is half a
      // stance further on: a hind foot put up a stair's step under its hip folded 8 cm past its limit)
      if (hipT && Math.pow(h.q[0] + h.nrm[0] * ank - hipT[0], 2) + Math.pow(h.q[1] + h.nrm[1] * ank - hipT[1], 2) < dF2) return dh;
      // (on its leg's side of the hip: slid on past a stair's step, a hind foot was put 35 cm before its hip)
      const hs = hipT || hip; if ((h.q[0] - hs[0]) * out[0] + (h.q[1] - hs[1]) * out[1] < -FOOT.side * reachOf(rig) && dot2(h.nrm, out) < 0.5) return false;
      const c = Math.hypot(h.q[0] - p[0], h.q[1] - p[1]);
      if (c < bc && (!sight || clear(hip, h.q))) { bc = c; best = { q: h.q, nrm: h.nrm }; }
      return true;
    };
    const take = (q0, o, sight) => {
      // (the surface's point and normal there, along the way out of it)
      const h = SF.along(solid, [q0[0] + o[0] * 0.5, q0[1] + o[1] * 0.5], o, 1.5, 2.5), r = judge(h, sight);
      if (r === true || r === false) return;
      // (too near the hip or out of its reach - at a wall right before the hip, the line from the hip met it under the
      // hip: the leg folded - along the surface there, both ways, to where the leg is comfortable)
      const ts = [-h.nrm[1], h.nrm[0]];
      for (const sg of [-1, 1]) for (let k = 1; k <= 12; k++) {
        const c = [h.q[0] + ts[0] * sg * k * 1.5 + h.nrm[0], h.q[1] + ts[1] * sg * k * 1.5 + h.nrm[1]], r2 = judge(SF.along(solid, c, h.nrm, 2.5, 3), sight);
        if (r2 === true || r2 === false) break;
      }
    };
    { const u0 = FOOT.down0 * rig.rideH * S, a = [p[0] + nB[0] * u0, p[1] + nB[1] * u0], dn = [-nB[0], -nB[1]];
      if (!solid(a[0], a[1])) { const r = SF.ray(solid, a, dn, u0 + FOOT.down1 * rig.rideH * S); if (r != null) take([a[0] + dn[0] * r, a[1] + dn[1] * r], nB, true); } }
    { const d = [p[0] - hip[0], p[1] - hip[1]], L = Math.hypot(d[0], d[1]) || 1, u = [d[0] / L, d[1] / L], r = SF.ray(solid, hip, u, L);
      if (r != null && r > 0.5) take([hip[0] + u[0] * r, hip[1] + u[1] * r], [-u[0], -u[1]], true); }
    if (best) return best;
    // (round the arc at the place's distance from the hip; none there, at the leg's reach: up a thin plate's 80 cm end,
    // the body risen past its top, the top lay 28 u from the front hips - in their reach, past the arc's 20 u: no footing,
    // the front feet held up in the air, the body let go after 0.5 s)
    const rho0 = clamp(Math.hypot(p[0] - hip[0], p[1] - hip[1]), Rn + 0.5, R2 - 0.5), dn = [-nB[0], -nB[1]];
    const sg = out[0] * dn[1] - out[1] * dn[0] >= 0 ? 1 : -1, a0 = Math.atan2(out[1], out[0]) - sg * FOOT.arcUp * D2R;
    for (const rho of rho0 < R2 - 2 ? [rho0, R2 - 0.5] : [rho0]) {
      const h = SF.arc(solid, hip, rho, a0, sg * FOOT.arcSweep * D2R, FOOT.arcStep * D2R);
      if (h) take(h.q, [-h.d[0], -h.d[1]], false);
      if (best) break; }
    return best;
  }

  // ---- the body on its legs (DRIVE): the keys' way within `latch` (cos) of the body's own; at least `keep` legs reach
  // their footholds; the body follows its feet's fit through a critically damped spring of `fitOmega` (rad/s, at mass0);
  // let go: no grip for `noGrip` s, pushed off at `letGoV` u/s; held on again at `catchV` u/s along the surface at most [D]
  // raised over an edge by `raise` of the ride height at most, `raiseT` s before it gets there, at `raiseW` u/s per u
  // still to rise through a filter of `raiseTau` s; slowing `brake` times as hard as it speeds up, to `creep` of its
  // speed at the way's end; hanging (its normal's down component from hang[0] to hang[1]) no faster than `hangV` u/s [D]
  const DRIVE = { latch: 0.38, keep: 2, fitOmega: 14, noGrip: 0.3, letGoV: 3, raise: 0.8, raiseT: 0.15, raiseW: 10, raiseTau: 0.05, brake: 2, creep: 0.3, catchV: 25,
    hang: [0.2, 0.7], hangV: 30 };
  // the way ahead: the ghost's step (u), the most steps; driven along its tangent `look` u on; a step moving the ghost
  // less than `stall` of it ends the way [D]
  const WAY = { ds: 2, steps: 24, look: 3, stall: 0.3 };
  // the case's outline (of its half length, half height; a margin) - kept out of the level
  const HULL = [[-1, -1], [-0.5, -1], [0, -1], [0.5, -1], [1, -1], [1, 0], [1, 1], [0.5, 1], [0, 1], [-0.5, 1], [-1, 1], [-1, 0]];
  const OUT8 = Array.from({ length: 8 }, (_, k) => [Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)]);
  // RAISED OVER AN EDGE (the user, 2026-12-17: it ran into the level with its case): how far along its up the case at
  // pb rolled a rises out of the level (u; 0: it is out; null: not within emax - a ceiling over it) - its legs
  // stretched, the body held higher over a step's edge instead of its case pushed back off it (up a 1.2 m step the
  // case's corner caught on the edge, pushed back and down along it: stuck). Its outline closer than HULL's: an edge
  // between two of HULL's points went unseen
  const HULL2 = [];
  for (let k = 0; k <= 16; k++) { const u = -1 + k / 8; HULL2.push([u, -1], [u, 1]); }
  HULL2.push([-1, -0.5], [-1, 0], [-1, 0.5], [1, -0.5], [1, 0], [1, 0.5]);
  function clearUp(rig, solid, pb, a, emax) {
    const L2 = rig.L / 2 * S + 0.5, H2 = rig.Hb / 2 * S + 0.5, { n, t } = frame(a);
    const inside = e => HULL2.some(([u, v]) => solid(pb[0] + t[0] * u * L2 + n[0] * (v * H2 + e), pb[1] + t[1] * u * L2 + n[1] * (v * H2 + e)));
    if (!inside(0)) return 0;
    for (let e = 0.5; e <= emax; e += 0.5) if (!inside(e)) {
      let lo = e - 0.5, hi = e; for (let k = 0; k < 4; k++) { const m = (lo + hi) / 2; if (inside(m)) lo = m; else hi = m; }
      return hi;
    }
    return null;
  }
  function collide(rig, st, solid) {
    const SF = Rock.actor.surface, L2 = rig.L / 2 * S + 0.5, H2 = rig.Hb / 2 * S + 0.5, { n, t } = frame(st.pitch);
    for (let it = 0; it < 4; it++) {
      let best = null;
      for (const [u, v] of HULL) {
        const p = [st.pb[0] + t[0] * u * L2 + n[0] * v * H2, st.pb[1] + t[1] * u * L2 + n[1] * v * H2];
        if (!solid(p[0], p[1])) continue;
        // (out along the surface's normal where it is nearest: the shortest way of eight, its normal there - a corner's
        // diagonal tied with the way straight out at 1/32 u and pushed the body down a wall)
        let dm = Infinity, dd = null;
        for (const d of OUT8) { const r = SF.leave(solid, p, d, 6); if (r != null && r < dm) { dm = r; dd = d; } }
        if (!dd) continue;
        const h = SF.along(solid, [p[0] + dd[0] * (dm + 0.3), p[1] + dd[1] * (dm + 0.3)], dd, 1, 2), nr = h ? h.nrm : dd, r = SF.leave(solid, p, nr, 6);
        const dep = r != null ? r : dm, dir = r != null ? nr : dd;
        if (!best || dep > best.d) best = { d: dep, dir };
      }
      if (!best) return;
      st.pb[0] += best.dir[0] * (best.d + 0.05); st.pb[1] += best.dir[1] * (best.d + 0.05);
      st.contacts.push(best.dir); if (best.dir[1] < -0.5) st.rest = true;
      // (no speed into it)
      for (const v of [st.vC, st.v, st.pv]) { const k = dot2(v, best.dir); if (k < 0) { v[0] -= best.dir[0] * k; v[1] -= best.dir[1] * k; } }
    }
  }

  // the body over its feet (the body's own and the way ahead's): from the fit of the stance onto them (fit2) and the
  // mean of their surfaces' normals `un` - the roll from a0 (rad), and the place's offset along the fitted up from pb
  // (the fit's where the feet spread along the body - both at one end set none -, turned toward the normals' mean: all
  // on a wall ahead, the body turns up it; on a chimney's two walls they cancel: the fit's alone)
  function fitPose(rig, fit, un, a0, pb) {
    const k0 = Math.pow(Math.abs(rig.legs[0].neutral[0]) * S, 2), wF = smooth(fit.k / (0.5 * k0)), uf = frame(-fit.a).n;
    const up = [wF * uf[0] + (1.35 - wF) * un[0], wF * uf[1] + (1.35 - wF) * un[1]];
    const a = Math.hypot(up[0], up[1]) > 0.2 ? a0 + wrapPi(Math.atan2(-up[0], -up[1]) - a0) : a0;
    const cb = Math.cos(-a), sb = Math.sin(-a), fc = [fit.cd[0] - (cb * fit.cs[0] - sb * fit.cs[1]), fit.cd[1] - (sb * fit.cs[0] + cb * fit.cs[1])];
    const nf = frame(a).n, e = dot2([fc[0] - pb[0], fc[1] - pb[1]], nf);
    return { a, corr: [nf[0] * e, nf[1] * e] };
  }

  // put it at (x, y) (its body's centre, world), rolled a (rad): its feet on the level nearest to their neutral places
  function place(st, x, y, a) { st.init = false; st.start = [x, y, a || 0]; }
  function reset(rig, st, inp) {
    const { P, lift } = Rock.actor.project.projector(inp.px || 0, inp.py != null ? inp.py : 0.4);
    const s0 = st.start || [inp.x || 0, inp.y || 0, 0], a = s0[2], pos = [s0[0], s0[1], 0], R = Rbody(a), { n } = frame(a);
    Object.assign(st, { init: true, pb: [s0[0], s0[1]], pv: [0, 0], vC: [0, 0], v: [0, 0], bh: 0, bhv: 0, pitch: a, pitchV: 0, pitchT: a,
      sx: 0, sxV: 0, sz: 0, szV: 0, facing: st.dir < 0 ? -180 : 0, facingV: 0, offT: 0, air: false, phi: 0, vK: 0, aK: 0, dir: st.dir || 1, t: 0,
      gear: 0, gearW: 0, lastPos: null, keys: '', latch: null, noGrip: 0, running: false, contacts: [], ix: 0, ixV: 0, antic: 0 });
    st.feet = rig.legs.map(leg => {
      const w = toWorld(pos, R, leg.neutral), t0 = frame(a).t, fh = foothold(rig, inp, P(w), P(toWorld(pos, R, leg.hip)), n, dzOf(leg), [t0[0] * leg.fx, t0[1] * leg.fx]);
      return fh ? { mode: 'stance', q: fh.q, pos: lift(fh.q, w[2]), nq: fh.nrm, an: fh.nrm.slice(), u: 0, lastLift: -1, grip: 1, w: 1 }
        : { mode: 'air', q: P(w), pos: w, nq: n.slice(), an: n.slice(), u: 0, lastLift: -1, grip: 0.8, w: 0, fromM: leg.neutral.slice(), ta: 0, probe: true, drag: false };
    });
  }

  function step(rig, st, inp) {
    const dt = clamp(inp.dt || 0, 0, 0.05), solid = inp.solid, SF = Rock.actor.surface;
    // (the scene's projection: a 3D point drawn; a drawn point on the profile at depth z -> where a foot there stands)
    const { P: drawn, lift } = Rock.actor.project.projector(inp.px || 0, inp.py != null ? inp.py : 0.4);
    if (!st.init) reset(rig, st, inp);
    if (dt <= 0 && st.pose) return st.pose;
    st.t += dt;
    const mK = Math.sqrt(BODY.mass0 / rig.mass) / Math.sqrt(rig.s);   // (spring rates: ~sqrt(k / m), slower for a larger one)
    const feet = st.feet, accel = (inp.acc != null ? inp.acc : 75) * BODY.mass0 / rig.mass, aB = DRIVE.brake * accel,
      sp = inp.speed != null ? inp.speed : 25, zL = rig.legs.map(leg => -leg.neutral[2] * S);
    st.noGrip = Math.max(0, st.noGrip - dt);
    const fr0 = frame(st.pitch), nB0 = fr0.n, tB0 = fr0.t;

    // ---- the keys (inp.ix, iy: the way they point on the screen): along the body's surface - its +x end's way or back,
    // kept while they are held, round a corner onto a wall or a ceiling - when they point within 67 deg of it; else as
    // they point: away from its surface or toward it (up and down a chimney's shaft; stretched up, crouched)
    const ix = inp.ix || 0, iy = inp.iy || 0, cl = Math.hypot(ix, iy), c = cl ? [ix / cl, iy / cl] : [0, 0], key = ix + ',' + iy;
    if (key !== st.keys) { st.keys = key; st.latch = null; }
    if (cl && st.latch == null) { const ct = dot2(c, tB0); st.latch = Math.abs(ct) >= DRIVE.latch ? Math.sign(ct) : 0; }

    // ---- THE WAY AHEAD (the user, 2026-12-17: the feet put where it goes - it ran into the level with its case, its
    // feet put by its present frame straight ahead, at a wall's foot): the body's way over the level predicted - a ghost
    // of it moved the way the keys drive it (along its body or as they point) in steps of `WAY.ds`, its feet on the
    // footholds its legs find there (`foothold`), its roll and place along its up the fit of its stance onto them
    // (`fitPose`, as the body's own, without its springs), its case out of the level (`collide`); no footing for
    // `keep` legs, or its case holding it (a step moving it less than `WAY.stall` of one): the way ends. Not a guide:
    // the body is where its feet hold it; the keys drive it along the way, slowing to a stop at its end, and its feet
    // aim at the ghost's stance where the body will be - up a wall ahead before the body gets there (a model-predictive
    // look ahead: the perceptive quadrupeds plan the body's path over the terrain first, the footholds along it -
    // Kalakrishnan et al. 2011, Jenelten et al. 2020)
    const optsG = { swing: inp.swing, step: inp.step };
    const ghost = (pb, a) => { const f = frame(a); return { pb, a, p3: [pb[0] + f.n[0] * st.bh, pb[1] + f.n[1] * st.bh, st.sz], R: Rbody(a), n: f.n, t: f.t }; };
    // (how far along it the body goes in tl s - from a speed v0 toward vW, at its acceleration, slowing at its braking -
    // and how fast it goes then: the feet aimed by the wanted speed and the present gait stepped 1.4 m ahead of a body
    // starting at 2 m/s; half the stance's travel at a speed, u)
    const travel = (v0, vW, tl) => { const dv = vW - v0, a = dv >= 0 ? accel : aB, tr = Math.min(tl, Math.abs(dv) / Math.max(1e-6, a)), as = Math.sign(dv) * a;
      return { s: v0 * tr + 0.5 * as * tr * tr + vW * (tl - tr), v: v0 + as * tr }; };
    const halfStance = v => 0.5 * v * gaitParams(rig, v / 25, optsG).Tst;
    // (as far as the furthest aim asks - where the body will be half a stance after a swing's end -, and as it needs to
    // stop, with a look further; the keys let go, where it stops - the way it goes. `end`: where it ends; `off`: how far
    // the body has gone along it since it was found)
    let way = null;
    const buildWay = (v0, vW, Tsw) => {
      const t1 = travel(v0, vW, Tsw), d0 = cl ? null : v0 > 1e-3 ? [st.vC[0] / v0, st.vC[1] / v0] : null;
      const vm = Math.max(v0, vW), len = Math.max(t1.s + halfStance(t1.v), cl ? vm * vm / (2 * aB) + 2 * WAY.look : 0) + WAY.ds;
      const w = { pts: [Object.assign(ghost(st.pb.slice(), st.pitch), { s: 0 })], end: null, off: 0, pb0: st.pb.slice() };
      if (!cl && !d0) return w;
      const gs = { pb: st.pb.slice(), pitch: st.pitch, contacts: [], vC: [0, 0], v: [0, 0], pv: [0, 0] };
      for (let k = 0, s = 0; k < WAY.steps && s < len; k++) {
        const f = frame(gs.pitch), d = d0 || (st.latch ? [f.t[0] * st.latch, f.t[1] * st.latch] : c), ds = Math.min(WAY.ds, len - s + 0.05);
        const pb1 = [gs.pb[0] + d[0] * ds, gs.pb[1] + d[1] * ds], g = ghost(pb1, gs.pitch), src = [], dst = [], wt = [];
        let nx = 0, ny = 0;
        rig.legs.forEach((leg, i) => {
          const fh = foothold(rig, inp, drawn(toWorld(g.p3, g.R, leg.neutral)), drawn(toWorld(g.p3, g.R, leg.hip)), g.n, dzOf(leg), [g.t[0] * leg.fx, g.t[1] * leg.fx]);
          if (!fh) return;
          const q = lift(fh.q, zL[i]);
          src.push([leg.neutral[0] * S, -leg.neutral[1] * S]); dst.push([q[0], q[1]]); wt.push(1); nx += fh.nrm[0]; ny += fh.nrm[1];
        });
        if (dst.length < DRIVE.keep) { w.end = s; break; }
        const fp = fitPose(rig, Rock.actor.math.fit2(src, dst, wt), [nx / dst.length, ny / dst.length], gs.pitch, pb1), p0 = gs.pb;
        // (its fit's correction no more than a step: where the footholds switched from one surface to another - a
        // trapdoor's edge, the ceiling beyond - the ghost jumped 5 u to and fro, the way zigzagged, and the body driven
        // along it went off the ceiling, fell)
        { const cc = Math.hypot(fp.corr[0], fp.corr[1]), kc = cc > ds ? ds / cc : 1; gs.pb = [pb1[0] + fp.corr[0] * kc, pb1[1] + fp.corr[1] * kc]; }
        gs.pitch = fp.a;
        { const e = clearUp(rig, solid, gs.pb, gs.pitch, DRIVE.raise * rig.rideH * S), n = frame(gs.pitch).n; if (e) { gs.pb[0] += n[0] * e; gs.pb[1] += n[1] * e; } }
        collide(rig, gs, solid);
        const m = Math.hypot(gs.pb[0] - p0[0], gs.pb[1] - p0[1]);
        if (k > 0 && m < WAY.stall * ds) { w.end = s; w.wedged = true; break; }
        s += m;
        w.pts.push(Object.assign(ghost(gs.pb.slice(), gs.pitch), { s }));
      }
      return w;
    };
    // (the ghost s along the way: between its steps; past its end, at its end)
    const wayAt = s => { const P = way.pts; let j = 1; while (j < P.length && P[j].s < s) j++;
      if (j >= P.length) return P[P.length - 1];
      const A = P[j - 1], B = P[j], u = clamp((s - A.s) / Math.max(1e-6, B.s - A.s), 0, 1);
      return ghost([lerp(A.pb[0], B.pb[0], u), lerp(A.pb[1], B.pb[1], u)], A.a + wrapPi(B.a - A.a) * u); };
    // (its tangent `look` on: between the ghost's fitted places - the body's own, off its fit by its springs, is not on
    // the way)
    const wayDir = () => { const P = way.pts; if (P.length < 3) return null; let m = 2;
      while (m < P.length - 1 && P[m].s - P[1].s < WAY.look) m++;
      const d = [P[m].pb[0] - P[1].pb[0], P[m].pb[1] - P[1].pb[1]], l = Math.hypot(d[0], d[1]); return l > 1e-6 ? [d[0] / l, d[1] / l] : null; };

    // ---- the keys' drive: along the body's way ahead (up a wall's foot as the ghost rises onto it: it drove its case
    // into the foot of the wall straight ahead, its front feet already up the wall, its roll behind them), slowing
    // toward its end - from where it would still stop braking at `aB` (sqrt(2 aB s)); as the keys point
    let want = [0, 0], capped = false, anticT = 0, postT = 1;
    // (stuck: pushed by the keys at half their speed or more, the body going on the drive's way - before the level turns
    // it aside - at under a quarter of it for 0.2 s (sliding down an overhang's slope it went, not on): its feet aimed as if it went
    // at it, a stride on, the way it is pushed. Wedged by its case's corner in a hollow under an overhang, the feet aimed
    // where it stood, it stood 1.4 s)
    const stalled = cl && (st.stallT || 0) > 0.2;
    let spW = sp;   // (the keys' speed, under a ceiling its walk's)
    if (cl) {
      want = st.latch ? [tB0[0] * st.latch * sp, tB0[1] * st.latch * sp] : [c[0] * sp, c[1] * sp];
      if (st.latch && !st.air) {
        const v0 = Math.hypot(st.vC[0], st.vC[1]);
        way = buildWay(v0, sp, gaitParams(rig, v0 / 25, optsG).Tsw);
        // (only where the way rises off the body's surface - a wall's foot, a step up; over an edge it goes on along its
        // body, out over the edge, its feet pulling it round: along the way, down the face, its case's back end was
        // driven into the edge, 6.6 s stuck there)
        const wd = wayDir(); if (wd && dot2(wd, nB0) > 0) want = [wd[0] * sp, wd[1] * sp];
        // (how far the way rises off the body's surface ahead - in half a second, 4 u at least: the crouch before it; and
        // how far it rises within `anticNear`: the body on its rise already - the crouch let go, the body up with it
        // (squash, then stretch). Held on the way up a wall, the hind legs folded under the lowered hips as they swung
        // past them: their knees whipped 1.5x as hard. Its speed's posture only where the way goes on straight: leaning
        // into it, its nose met the top of a wall it went over at 2 m/s)
        { const P = way.pts, tl = [tB0[0] * st.latch, tB0[1] * st.latch], sL = 0.5 * v0 + 4; let up = 0, upN = 0, bend = 0;
          for (let k = 1; k + 1 < P.length && P[k].s <= sL; k++) { const d = [P[k + 1].pb[0] - P[k].pb[0], P[k + 1].pb[1] - P[k].pb[1]];
            const r = Math.atan2(dot2(d, nB0), dot2(d, tl)); up = Math.max(up, r); bend = Math.max(bend, Math.abs(r)); if (P[k].s < BODY.anticNear) upN = Math.max(upN, r); }
          anticT = BODY.antic * smooth(up / (Math.PI / 4)) * (1 - smooth(upN / (Math.PI / 12))) * Math.min(1, v0 / 25);
          postT = 1 - smooth(bend / (Math.PI / 8)); }
        // (at `creep` of its speed at least: its legs' reach stops it - the way's end is the ghost's, its feet still held
        // it, round the end of a slab up onto its top: stopped there for good)
        if (way.end != null) { const vb = Math.sqrt(2 * aB * way.end), vc = Math.max(DRIVE.creep * sp, vb);
          if (vc < sp) want = [want[0] * vc / sp, want[1] * vc / sp]; capped = vb < 0.15 * sp; }
      }
      // (hanging - its surface's up turned down, under a ceiling or an overhang: no faster than its walk with one foot
      // up at a time, three always holding on (duty 0.7 at 1.3 m/s); trotting at 2.6 m/s under the attic's floor across
      // its trapdoor, two feet held, one let go, it fell)
      if (!st.air) { const hk = smooth((nB0[1] - DRIVE.hang[0]) / (DRIVE.hang[1] - DRIVE.hang[0])), wl = Math.hypot(want[0], want[1]);
        spW = lerp(sp, Math.min(sp, DRIVE.hangV * Math.sqrt(rig.s)), hk); if (wl > spW) want = [want[0] * spW / wl, want[1] * spW / wl]; }
    }
    // (against the level - its case touching it: along it, at the same speed - toward a wall with its nose up, up the wall)
    { const w0 = Math.hypot(want[0], want[1]); st.spW = spW; st.wantU = w0 > 0.5 * spW ? [want[0] / w0, want[1] / w0] : null;
      for (const nc of st.contacts) { const k = dot2(want, nc); if (k < 0) want = [want[0] - nc[0] * k, want[1] - nc[1] * k]; }
      const w1 = Math.hypot(want[0], want[1]); if (w1 > 0.15 * w0) want = [want[0] * w0 / w1, want[1] * w0 / w1];
      // (pushed and not going: into the level, held back by its legs' reach or stopped at its way's end - its feet look
      // for holds that way)
      st.blocked = (w0 > 0 && (w1 <= 0.15 * w0 || st.clipped)) || capped || stalled; }
    st.contacts = []; st.clipped = false; st.want = want.slice();
    // (where the feet aim: along the way at the speed it goes - stopped at its end, still ahead to it)
    const vAim = cl ? (capped ? sp : Math.hypot(want[0], want[1])) : 0;
    if (!st.air) { const wl = Math.hypot(want[0], want[1]), dx = want[0] - st.vC[0], dy = want[1] - st.vC[1], dl = Math.hypot(dx, dy);
      const am = (wl < Math.hypot(st.vC[0], st.vC[1]) ? aB : accel) * dt;
      if (dl > am) { st.vC[0] += dx / dl * am; st.vC[1] += dy / dl * am; } else st.vC = want.slice(); }
    // (the keys' own speed - started and stopped by them, at its acceleration and braking - and its rate along the body,
    // through 0.1 s: the body's nod and shift follow it. Not the drive's: slowed toward its way's end over the top of a
    // face, its body carried on over its feet, its legs reached less - its case held against the face's top 0.8 s)
    { const dv = clamp((cl && !st.air ? sp : 0) - (st.vK || 0), -aB * dt, accel * dt); st.vK = (st.vK || 0) + dv;
      if (dt > 0) st.aK = (st.aK || 0) + ((st.dir || 1) * dv / dt - (st.aK || 0)) * (1 - Math.exp(-dt / 0.1)); }
    // (the speed along the body: the leading end; the gait by the whole speed)
    const vAl = dot2(st.vC, tB0);
    if (Math.abs(vAl) > 2) st.dir = Math.sign(vAl);
    const vS = st.air ? 0 : Math.hypot(st.vC[0], st.vC[1]), v = vS / 25, gp = gaitParams(rig, v, { swing: inp.swing, step: inp.step }), moving = v > 0.03;

    // ---- holding on: on two standing feet at least (fewer for 0.05 s: it falls); Space lets go of everything, pushed off
    const nStance = () => feet.filter(F => F.mode === 'stance').length;
    const letGo = !!inp.letGo && !st.letGoHeld; st.letGoHeld = !!inp.letGo;   // (pressed, not held)
    if (letGo && !st.air && Math.cos(st.pitch) < 0.8) {
      st.air = true; st.noGrip = DRIVE.noGrip; st.v = [st.vC[0] + nB0[0] * DRIVE.letGoV, st.vC[1] + nB0[1] * DRIVE.letGoV];
    }
    // (lying on the level - its case on a floor - it stands up from there: its feet step to footholds)
    const rest = st.rest; st.rest = false;
    st.offT = nStance() >= DRIVE.keep || rest ? 0 : st.offT + dt;
    if (!st.air && st.offT > 0.05) { st.air = true; st.v = st.vC.slice(); }
    let impact = 0;
    if (st.air && st.noGrip <= 0 && (nStance() >= DRIVE.keep || rest)) {
      // (held on again: caught by the legs' spring at the speed into the surface; the speed along it kept up to `catchV` -
      // its feet came down where they met the level, not stepped for the speed: on at 3 m/s its legs were at their
      // limit in 0.1 s, let go, it held on again, 9 s along a floor; along its roll in the air, 33 m/s once)
      st.air = false; impact = Math.max(0, -dot2(st.v, nB0)); const k = dot2(st.v, nB0);
      st.vC = [st.v[0] - nB0[0] * k, st.v[1] - nB0[1] * k]; st.pv = [0, 0];
      // (its way along the body taken again from the keys - kept where they point across it: held on again down a
      // wall's face, the right key held, taken anew it drove the body off the wall, 13 s creeping, then a fall)
      if (!st.latch || (cl && Math.abs(dot2(c, tB0)) >= DRIVE.latch)) st.latch = null;
      { const vl = Math.hypot(st.vC[0], st.vC[1]), vm = Math.min(sp, DRIVE.catchV * Math.sqrt(rig.s)); if (vl > vm) st.vC = [st.vC[0] * vm / vl, st.vC[1] * vm / vl]; }
    }

    // ---- the body
    const legPos = (pb, a) => { const f = frame(a), x = st.sx + (st.ix || 0), h = st.bh - (st.bob || 0); return [pb[0] + f.n[0] * h + f.t[0] * x, pb[1] + f.n[1] * h + f.t[1] * x, st.sz]; };
    if (st.air) {
      // falling: the game's gravity, a little steering, turning upright; its case out of the level
      st.v[1] = Math.min(inp.maxFall || 1e9, st.v[1] + (inp.g || 0) * dt);
      if (cl) st.v[0] = clamp(st.v[0] + c[0] * accel * 0.3 * dt, -sp, sp);
      const n = Math.max(1, Math.ceil(Math.hypot(st.v[0], st.v[1]) * dt / 0.5));
      for (let k = 0; k < n; k++) { st.pb[0] += st.v[0] * dt / n; st.pb[1] += st.v[1] * dt / n; collide(rig, st, solid); }
      st.pitchT += wrapPi(-st.pitchT);
      st.vC = [0, 0]; st.pv = [0, 0]; st.rv = 0; st.stallT = 0;
    } else {
      // walking: the drive, no further than `keep` legs still reach their footholds - over no footing ahead (an edge,
      // the air) the body stops over its last support, the feet ahead reaching for some
      // (the share of a move d the body makes before fewer than `keep` legs reach their footholds - `hold` short of where
      // a leg lets go: the body stops first)
      const reachS = d => {
        const dd = dot2(d, d); if (dd <= 1e-12) return 1;
        const pos0 = legPos(st.pb, st.pitch), R0 = Rbody(st.pitch), Rm = 0.92 * reachOf(rig), ss = [];
        feet.forEach((F, i) => { if (F.mode !== 'stance') return;
          const h = toWorld(pos0, R0, rig.legs[i].hip), a = [F.pos[0] + F.an[0] * rig.ankle * S, F.pos[1] + F.an[1] * rig.ankle * S, F.pos[2]];
          const e = V.sub(h, a), ed = e[0] * d[0] + e[1] * d[1], e2 = V.dot(e, e);
          if (e2 >= Rm * Rm) ss.push(ed > 0 ? 0 : 1);
          else ss.push(Math.min(1, (-ed + Math.sqrt(Math.max(0, ed * ed - dd * (e2 - Rm * Rm)))) / dd)); });
        ss.sort((x, y) => y - x);
        return ss.length >= DRIVE.keep ? ss[DRIVE.keep - 1] : 1;
      };
      const pbW = st.pb.slice();
      let d = [st.vC[0] * dt, st.vC[1] * dt];
      { const s = reachS(d);
        d = [d[0] * s, d[1] * s];
        if (dt > 0 && s < 1) { st.vC[0] *= Math.max(s, 0.9); st.vC[1] *= Math.max(s, 0.9); st.clipped = s < 0.5; } }
      st.pb[0] += d[0]; st.pb[1] += d[1];
      // its place and roll: the legs' neutral stance fitted onto the feet's support (Kabsch 1976, in 2D: the rigid motion
      // that takes the neutral feet nearest to it) - a standing foot's place, a swinging one's moving from the one left to
      // the one reached as it goes: the body turns onto a wall as its front feet step onto it, spans a chimney with its feet
      // on both walls. Its roll follows; its place follows along the fitted up only (and not along the way it goes: the
      // keys move it there), through a critically damped spring
      const src = [], dst = [], w = [];
      let wSum = 0, nx = 0, ny = 0;
      feet.forEach((F, i) => {
        F.w += ((F.mode === 'air' ? 0 : 1) - F.w) * (1 - Math.exp(-dt / 0.08));
        if (F.mode === 'stance') { F.sp = [F.pos[0], F.pos[1]]; F.sn = F.nq; }
        else if (F.mode === 'swing') { const u = carryU(F.u); F.sp = [lerp(F.from[0], F.to[0], u), lerp(F.from[1], F.to[1], u)]; F.sn = swingN(F, u); }
        if (!F.sp) return;
        const m = rig.legs[i].neutral; src.push([m[0] * S, -m[1] * S]); dst.push(F.sp); w.push(F.w); wSum += F.w; nx += F.w * F.sn[0]; ny += F.w * F.sn[1];
      });
      const fit = wSum > 1.5 ? Rock.actor.math.fit2(src, dst, w) : null;
      if (fit) {
        const fp = fitPose(rig, fit, [nx / wSum, ny / wSum], st.pitchT, st.pb);
        st.pitchT = fp.a;
        let corr = fp.corr;
        // (raised over an edge: where its place will be, and where it goes in DRIVE.raiseT - at a rate of `raiseW` per u
        // still to rise, eased through a first-order filter; apart from the fit's spring, which takes nothing along the
        // way it goes: its case's belly on a step's corner, sliding down along it, the rise was taken out with that -
        // stuck there in 2 of 7 starts)
        let eR = 0;
        { const em = DRIVE.raise * rig.rideH * S, p0 = [st.pb[0] + corr[0], st.pb[1] + corr[1]];
          for (const tt of [0, DRIVE.raiseT]) { const r = clearUp(rig, solid, [p0[0] + st.vC[0] * tt, p0[1] + st.vC[1] * tt], st.pitchT, em); if (r) eR = Math.max(eR, r); } }
        if (vS > 1) { const u = [st.vC[0] / vS, st.vC[1] / vS], k = dot2(corr, u), kv = dot2(st.pv, u);
          corr = [corr[0] - u[0] * k, corr[1] - u[1] * k]; st.pv = [st.pv[0] - u[0] * kv, st.pv[1] - u[1] * kv]; }
        const W = DRIVE.fitOmega * mK;
        st.pv[0] += (W * W * corr[0] - 2 * W * st.pv[0]) * dt; st.pv[1] += (W * W * corr[1] - 2 * W * st.pv[1]) * dt;
        st.pb[0] += st.pv[0] * dt; st.pb[1] += st.pv[1] * dt;
        // (no further than the legs reach, as the drive: up a pillar under a slab the rise pushed the body off the pillar,
        // out of its feet's reach - they let go, it fell)
        const nf = frame(st.pitchT).n;
        st.rv = (st.rv || 0) + (DRIVE.raiseW * eR - (st.rv || 0)) * (1 - Math.exp(-dt / DRIVE.raiseTau));
        const sr = reachS([nf[0] * st.rv * dt, nf[1] * st.rv * dt]); st.rv *= sr;
        st.pb[0] += nf[0] * st.rv * dt; st.pb[1] += nf[1] * st.rv * dt;
      } else st.rv = 0;
      collide(rig, st, solid);
      if (way) way.off = Math.hypot(st.pb[0] - way.pb0[0], st.pb[1] - way.pb0[1]);
      if (dt > 0) st.stallT = cl && st.wantU && dot2([st.pb[0] - pbW[0], st.pb[1] - pbW[1]], st.wantU) < 0.25 * (st.spW || sp) * dt ? (st.stallT || 0) + dt : 0;
    }

    // ---- the body's springs: sagging along its up as legs leave the surface (heavier, more), caught on holding on,
    // its roll nodding with the acceleration; the way it faces
    let nLoad = 0;
    feet.forEach(F => { if (F.mode === 'stance') nLoad += 1; else if (F.mode === 'swing') nLoad += 1 - smooth(F.u / 0.15) * (1 - smooth((F.u - 0.85) / 0.15)); });
    const sag = st.air ? 0 : BODY.sag * rig.s * (rig.mass / BODY.mass0) * (4 / Math.max(1.5, nLoad) - 1);
    // (THE BODY'S DYNAMICS - the user, 2026-12-17: livelier and quicker, not jerky; it glided as on a rail, its own
    // acceleration 6 m/s^2 at the 99th percentile at every speed. The legs as springs loaded in turn: each touchdown a
    // dip of the body, down and up again over half the stance (min-jerk), deeper the faster it came down - the
    // spring-mass leg, Blickhan 1989 - and at the leg's end of the body, its roll rocking (not through the body's
    // springs: at ~2.5 Hz they kept 15 % of the crawl's ~7 Hz touchdowns, the body as before); lower and leaning into its way
    // at speed; along the body held back as the keys start it and carried on over its feet as they stop it, then back
    // (follow-through - Lasseter 1987), its roll nodding with it; crouched before the way rises ahead (anticipation). The
    // shift and the dip only as drawn - the case's place, its collisions and the way are the fit's; the legs reach for
    // the body as drawn, and the drive's clip by their reach takes it in)
    // (over half the stance as it was at the touchdown: by the stance now, it hurried as the body braked - a step in the
    // dip's speed, 3x the body's 99th percentile at 1/10x)
    let dip = 0, dipP = 0;
    feet.forEach((F, i) => { if (F.td == null) return; const u = (st.t - F.td) / F.tdT; if (u <= 0 || u >= 1) return;
      const p = ease.hump(u, BODY.bobRise, 1 - BODY.bobRise) * Math.min(F.tdV / 25, BODY.bobMax); dip += p; dipP -= rig.legs[i].fx * p; });
    // (saturated smoothly: cut at bobMax, two feet down at once at 2 m/s kinked the dip - 289 m/s^2 at 1/10x, 36 at 1x)
    // (the weight on the legs: all of it on a floor, half on a wall, none hanging from a ceiling - there the legs pull)
    const wG = 0.5 + 0.5 * Math.cos(st.pitch);
    st.bob = wG * BODY.bob * BODY.bobMax * Math.tanh(dip / BODY.bobMax) * rig.s * S; st.bobRoll = wG * BODY.bobPitch * BODY.bobMax * Math.tanh(dipP / BODY.bobMax) * D2R;
    const kA = 1 - Math.exp(-dt / BODY.anticTau);
    st.postK = (st.postK == null ? 1 : st.postK) + (postT - (st.postK == null ? 1 : st.postK)) * kA;
    const post = st.air ? 0 : st.postK * smooth((vS / 25 - BODY.postV[0]) / (BODY.postV[1] - BODY.postV[0]));
    st.antic = (st.antic || 0) + ((st.air ? 0 : anticT) - (st.antic || 0)) * kA;
    const down = (BODY.crouch * post + st.antic) * rig.s * S;
    // (held on after a fall: caught at the speed of the same drop under real gravity)
    if (impact > 0) st.bhv -= impact * Math.sqrt(G * 25 / Math.max(G * 25, inp.g || 2200));
    [st.bh, st.bhv] = spring(st.bh, st.bhv, -sag * S - down, BODY.omega * mK, st.air ? 0.9 : BODY.zeta, dt);
    // (the nod and the shift by the keys' acceleration, saturated smoothly - cut, they kinked as the body braked)
    const nod = st.air ? 0 : (8 * Math.tanh(BODY.nod * st.aK / 25 / 8) - st.dir * BODY.lean * post) * D2R;
    [st.pitch, st.pitchV] = spring(st.pitch, st.pitchV, st.pitchT + nod, BODY.pitchOmega * mK, 0.75, dt);
    { const im = BODY.inertMax * rig.s * S, ixT = st.air ? 0 : im * Math.tanh(-BODY.inert * rig.s * S * st.aK / 25 / im);
      [st.ix, st.ixV] = spring(st.ix || 0, st.ixV || 0, ixT, BODY.inertOmega * mK, BODY.inertZeta, dt); }
    // the way it faces (deg, 0: its +x end, -180: its -x end; through the viewer): the eyes at the body's ends cross-fade by it
    const faceT = st.dir < 0 ? -180 : 0;
    [st.facing, st.facingV] = spring(st.facing, st.facingV, faceT, BODY.faceOmega, 1, dt);
    if (Math.abs(st.facing - faceT) < 0.05 && Math.abs(st.facingV) < 0.5) st.facing = faceT;

    // ---- the clock (places as drawn: a foot's contact and its neutral place, along the surface it stands on)
    // (as drawn: its roll with the touchdowns' rocking)
    const pitchD = st.pitch + (st.bobRoll || 0);
    let { n: nB, t: tB } = frame(pitchD);
    let pos = legPos(st.pb, pitchD), R = Rbody(pitchD);
    const NW = rig.legs.map(leg => drawn(toWorld(pos, R, leg.neutral)));
    const offs = offsets(gp.lag, st.dir), tol = GAIT.tol * rig.reachH * S;
    const errs = feet.map((F, i) => F.mode === 'stance' ? Math.abs((F.q[0] - NW[i][0]) * -F.nq[1] + (F.q[1] - NW[i][1]) * F.nq[0]) : 0);
    const need = errs.some(e => e > tol) || feet.some(F => F.mode === 'swing') || (!st.air && st.blocked);
    const rate = st.air ? 0 : moving ? 1 / gp.T : need ? 1 / gp.Trest : 0;
    // (starting from a stop: the clock set just before the lift-off of the foot furthest behind where it goes - from
    // standing, a trailing hind foot, as the sequence starts; waiting for the offsets, the first foot lifted 0.75 s
    // after the start, 40 cm behind, its leg folded to its limit)
    if (rate > 0 && !st.running) {
      const u = vS > 1 ? [st.vC[0] / vS, st.vC[1] / vS] : tB;
      let best = -Infinity, first = 0;
      feet.forEach((F, i) => { if (F.mode !== 'stance') return; const lg = rig.legs[i], sc = -dot2([F.q[0] - NW[i][0], F.q[1] - NW[i][1]], u) + (lg.fx * st.dir < 0 ? 0.5 : 0) + (lg.sz < 0 ? 0.1 : 0);
        if (sc > best) { best = sc; first = i; } });
      st.phi = Math.floor(st.phi) + offs[first] - 1e-4; if (st.phi < 0) st.phi += 1;
    }
    st.running = rate > 0;
    const phi0 = st.phi;
    st.phi += rate * dt;
    // (the clockwork's gears: driven by the clock, signed by the way it goes; their speed eased - the clock's rate
    // steps at a start and a stop)
    st.gearW += (rate * st.dir - st.gearW) * (1 - Math.exp(-dt / BODY.gearTau));
    st.gear += st.gearW * dt;
    // (the crawl's sway: toward the feet it stands on, along the body, each leg unloaded a little before it lifts and
    // until it is down)
    const unload = offs.map(o => { const q = ((st.phi - o) % 1 + 1) % 1, sw = 1 - gp.duty, a = 0.1;
      return q < sw ? 1 : q < sw + a ? 1 - smooth((q - sw) / a) : q > 1 - a ? smooth((q - 1 + a) / a) : 0; });
    let cx = 0, cz = 0, cw = 0, mx4 = 0, mz4 = 0;
    feet.forEach((F, i) => { const w = 1 - unload[i], u = dot2(drawn(F.pos), tB); cx += w * u; cz += w * F.pos[2]; cw += w; mx4 += u / 4; mz4 += F.pos[2] / 4; });
    const swayK = BODY.sway * (1 - gp.k) * (rate > 0 ? 1 : 0), smax = BODY.swayMax * rig.reachH * S;
    let tx = cw > 0.5 ? (cx / cw - mx4) * swayK : 0, tz = cw > 0.5 ? (cz / cw - mz4) * swayK : 0;
    const tl = Math.hypot(tx, tz); if (tl > smax) { tx *= smax / tl; tz *= smax / tl; }
    if (st.air) { tx = 0; tz = 0; }
    [st.sx, st.sxV] = spring(st.sx, st.sxV, tx, BODY.swayOmega * mK, 1, dt);
    [st.sz, st.szV] = spring(st.sz, st.szV, tz, BODY.swayOmega * mK, 1, dt);
    pos = legPos(st.pb, pitchD);
    const hipW = rig.legs.map(leg => toWorld(pos, R, leg.hip));
    // (the body's velocity: a foot meeting the level in the air stands only if its leg will reach it `letGo` on)
    const vB = dt > 0 && st.lastPos ? V.scale(V.sub(pos, st.lastPos), 1 / dt) : [0, 0, 0];
    st.lastPos = pos.slice();
    // the ankle: over the foot's contact along the surface's normal there (an)
    const ankleW = (p, an) => [p[0] + an[0] * rig.ankle * S, p[1] + an[1] * rig.ankle * S, p[2]], ahead = p => V.sub(p, V.scale(vB, GAIT.letGo));
    // a swinging foot whose ankle is nearer its hip than the folded leg reaches: moved out to it sideways - in depth, its
    // leg spread out (the sprawled leg's abduction), along the projection's depth so that where it is drawn does not
    // change -, smooth (the polynomial smooth max over `kF`, C1: no kink in its path where it starts). In the plane it
    // could not: up a wall 15 cm from the hip every way along the wall turned over as the foot passed the hip, 41-73 cm
    // jumps; outward it is the one way, and the foot's drawn path, off the level, stays
    const rF = foldR(rig), kF = FOLD_K, kD = V.norm([-(inp.px || 0), inp.py != null ? inp.py : 0.4, 1]);
    const outOfFold = (i, p, an) => {
      const h = hipW[i], a = ankleW(p, an), e = V.sub(a, h), r = V.len(e); if (r > rF + kF) return [0, 0, 0];
      const g = clamp(0.5 + 0.5 * (r - rF) / kF, 0, 1), r2 = lerp(rF, r, g) + kF * g * (1 - g);
      const k = V.scale(kD, Math.sign(zL[i] - h[2]) || 1), b = V.dot(e, k), sl = -b + Math.sqrt(Math.max(0, b * b - r * r + r2 * r2));
      return V.scale(k, sl);
    };
    // (the way ahead, found before the drive - or now: the keys let go, the way it goes as it stops; as they point)
    const wayAhead = () => way || (way = buildWay(vS, vAim, gp.Tsw));
    // ---- the feet
    // where a swing aims: the leg's neutral place where the body will be at the touchdown, half the stance's travel
    // further (Raibert's neutral point) - along the way ahead -, on the surface nearest to it that the leg will reach
    // (`keep`: a swing's target - a fresh aim far from it, the one it has is kept while it is still footing the leg
    // reaches: down stairs the aim went from one step to the next two on mid-swing, 47 cm, the foot jerked after it)
    const aim = (i, tLeft, keep) => {
      // (where the keys want it: blocked, its feet look for holds that way - up into a chimney from under it)
      wayAhead();
      const tr = travel(stalled ? vAim : vS, vAim, tLeft), leg = rig.legs[i], sM = tr.s + halfStance(tr.v);
      let gM = wayAt(way.off + sM), gT = wayAt(way.off + tr.s);
      // (stuck where its way ends with the ghost wedged as the body - not where the footing ends: straight on the drive's
      // way, as it stands; at a slab's end, slowing to its way's end, it stepped on over the edge, fell)
      if (stalled && st.wantU && way.wedged && way.end - way.off < sM) {
        const gS = s => ghost([st.pb[0] + st.wantU[0] * s, st.pb[1] + st.wantU[1] * s], st.pitch); gM = gS(sM); gT = gS(tr.s); }
      const hT = drawn(toWorld(gT.p3, gT.R, leg.hip)), hM = drawn(toWorld(gM.p3, gM.R, leg.hip)), out = [gM.t[0] * leg.fx, gM.t[1] * leg.fx];
      let fh = foothold(rig, inp, drawn(toWorld(gM.p3, gM.R, leg.neutral)), hM, gM.n, dzOf(leg), out, hT);
      if (keep) { const kq = drawn(keep);
        if (!fh || Math.hypot(fh.q[0] - kq[0], fh.q[1] - kq[1]) > GAIT.jump * rig.reachH * S) {
          const kh = foothold(rig, inp, kq, hM, gM.n, dzOf(leg), out, hT);
          if (kh && Math.hypot(kh.q[0] - kq[0], kh.q[1] - kq[1]) < 1) fh = kh; } }
      return fh ? { q: fh.q, nrm: fh.nrm, z: zL[i], none: false, g: gT } : { none: true };
    };
    // a leg near its limits: the ankle nearer the hip than the folded leg reaches, or nearly as far as the stretched one
    const Dlim = (i, p, an, far) => { const F = feet[i], d = V.len(V.sub(ankleW(p || F.pos, an || F.an), hipW[i])) / S; return (!far && d < Math.abs(rig.f - rig.t) + 6) || d > 0.95 * (rig.f + rig.t); };
    const startSwing = (i, T, a) => {
      const F = feet[i];
      Object.assign(F, { mode: 'swing', u: 0, T, from: F.pos.slice(), nFrom: F.an.slice(), to: lift(a.q, a.z), nTo: a.nrm.slice(), H: null, lastLift: st.t, pend: null, snap: null, da: null });
      // (no quicker round its hip than a swing on flat ground at 2.5 m/s: its way from the hip - from where it stands to
      // where it lands, the body's then - turns at the rate of its length over its nearest pass by the hip; a longer
      // time where that is more, `turnMax` times at most. In the same 0.15 s a re-aimed swing from a floor to the face
      // over it, 2.4 m past its hip, whipped the knee round at 13 800 m/s^2 at 1/4x)
      { const leg = rig.legs[i], m0 = V.sub(toModel(pos, R, ankleW(F.from, F.nFrom)), leg.hip), g = a.g || { p3: pos, R };
        const m1 = V.sub(toModel(g.p3, g.R, ankleW(F.to, F.nTo)), leg.hip);
        const dm = V.sub(m1, m0), dd = V.dot(dm, dm), u = dd > 1e-9 ? clamp(-V.dot(m0, dm) / dd, 0, 1) : 0, dmin = V.len(V.madd(m0, dm, u));
        F.sweep = Math.sqrt(dd) / Math.max(dmin, 1); F.len = V.len(V.sub(F.to, F.from)) / S;
        F.T = T * clamp(F.sweep / GAIT.turn, 1, GAIT.turnMax); }
      F.aimF = F.to.slice(); F.nAimF = F.nTo.slice();
      // (the surfaces facing opposite ways - a thin plate's underside and top: round the end nearer the middle between
      // the two places, the way out of the level there; none there, over the body's up)
      let d = swingDa(F);
      if (Math.abs(d) > 170 * D2R) {
        const m = drawn(V.lerp(F.from, F.to, 0.5)), sides = [1, -1].map(sg => { const a = Math.atan2(F.nFrom[1], F.nFrom[0]) + sg * Math.PI / 2, u = [Math.cos(a), Math.sin(a)];
          const r = solid(m[0], m[1]) ? SF.leave(solid, m, u, 40) : null; return { sg, r: r == null ? Infinity : r, up: dot2(u, nB) }; });
        const b = sides[0].r !== sides[1].r ? (sides[0].r < sides[1].r ? sides[0] : sides[1]) : (sides[0].up >= sides[1].up ? sides[0] : sides[1]);
        d = b.sg * Math.abs(d);
      }
      F.da = d;
    };
    // a foot let go at its leg's limit is dragged by it: toward the hip, to `hold`; where that is inside the level, round
    // the circle of `hold` about the hip, up (the body's up), to the nearest free point - over the top, round its edge,
    // down its face (the nearer way out, up or sideways, switched as the foot went deeper: a 12 cm jump at a ledge's edge)
    const hold = 0.95 * reachOf(rig), inside = q => { const d = drawn(q); return !!solid && solid(d[0] + nB[0] * 0.3, d[1] + nB[1] * 0.3); };
    const dragTo = (i, p) => {
      const F = feet[i], h = hipW[i], a = ankleW(p, F.an), d = V.len(V.sub(a, h));
      // (its leg no longer stretched - the body come back over it: free, it reaches out and steps; kept there, a foot
      // dragged off a wall as the body fell stood on the floor under the hip, never stepping - two feet holding, the
      // body let go of a floor again and again at 3 m/s, 4 s in the air along it)
      if (d <= hold && !inside(p)) return { p, free: d < 0.85 * hold };
      const dz = a[2] - h[2], rho = Math.sqrt(Math.max(1e-6, hold * hold - dz * dz)), ang = Math.atan2(a[1] - h[1], a[0] - h[0]);
      const on = th => [h[0] + rho * Math.cos(th) - F.an[0] * rig.ankle * S, h[1] + rho * Math.sin(th) - F.an[1] * rig.ankle * S, p[2]];
      const q = on(ang);
      if (!inside(q)) return { p: q, free: true };
      const sg = -Math.sin(ang) * nB[0] + Math.cos(ang) * nB[1] > 0 ? 1 : -1;   // (the way round the circle that rises)
      for (let k = 1; k <= 120; k++) {
        if (inside(on(ang + sg * k * D2R))) continue;
        let lo = k - 1, hi = k;   // (the edge of the free part, to 1/16 deg)
        for (let n = 0; n < 4; n++) { const m = (lo + hi) / 2; if (inside(on(ang + sg * m * D2R))) lo = m; else hi = m; }
        return { p: on(ang + sg * hi * D2R), free: false };
      }
      return { p: q, free: false };
    };
    // a foot in the air reaches out below its hip (`airReach`), in the body's frame; one that meets the level stands
    // there - where its drawn point meets the profile -, or at its leg's limit is dragged; let go, it does not hold on
    const airFoot = i => {
      const F = feet[i], leg = rig.legs[i], p0 = F.pos.slice(), kD = 1 - Math.exp(-dt / GAIT.dragTau);
      // (let go standing: dragged if its leg is stretched - folded, it reaches down)
      if (F.mode !== 'air') { F.probe = false; F.drag = F.mode === 'stance' && V.len(V.sub(ankleW(F.pos, F.an), hipW[i])) > 0.9 * hold; F.fromM = F.drawnM || toModel(pos, R, F.pos); F.mode = 'air'; F.ta = 0; }
      F.ta += dt;
      if (F.drag) {
        // (eased there, through a first-order filter - and from where it was as it meets the level, dragged: let go on a
        // leg stretched to 99 %, the foot was put on the circle of `hold` at once - 7 cm in a frame, its knee 38 000 m/s^2
        // at 1/10x)
        const r = dragTo(i, F.pos); F.pos = V.lerp(F.pos, r.p, kD);
        // (pulled clear of the level - and there, but for the filter's lag: let go at once, it met the level where it
        // was, dragged again, to and fro in every frame, its leg stretched past its reach - the body let go of the
        // floor): it goes on with the body, reaching down
        if (r.free && V.len(V.sub(F.pos, r.p)) < 0.5 + 1.5 * V.len(vB) * GAIT.dragTau) { F.drag = false; F.fromM = toModel(pos, R, F.pos); F.ta = 0; }
        return;
      }
      const am = [leg.neutral[0], leg.neutral[1] - GAIT.airReach * rig.rideH, leg.neutral[2]];
      const w = toWorld(pos, R, V.lerp(F.fromM, am, smooth(F.ta / 0.25))), d = drawn(w);
      if (!solid || !solid(d[0], d[1])) { F.pos = w; return; }
      // (inside the level: out the nearer way - up (the body's up) onto its surface, or sideways toward the hip off its
      // face; off a ledge the hind feet went 88 cm down inside the cliff, then were lifted back onto its top)
      const hd = drawn(hipW[i]), sd = norm2(dot2([hd[0] - d[0], hd[1] - d[1]], tB) >= 0 ? tB : [-tB[0], -tB[1]]);
      const up = SF.along(solid, d, nB, 40, 0), side = SF.along(solid, d, sd, 40, 0);
      const du = up ? Math.hypot(up.q[0] - d[0], up.q[1] - d[1]) : Infinity, ds = side ? Math.hypot(side.q[0] - d[0], side.q[1] - d[1]) : Infinity;
      const ex = ds < du ? side : up;
      if (!ex) { F.pos = w; return; }
      F.pos = lift(ex.q, w[2]);
      if (st.noGrip > 0) return;
      // (folded is fine: falling onto it, the body is lifted off by the legs as they stand)
      if (!Dlim(i, F.pos, ex.nrm, true) && !Dlim(i, ahead(F.pos), ex.nrm, true)) { F.mode = 'stance'; F.q = ex.q; F.nq = ex.nrm; F.an = ex.nrm.slice(); } else { F.drag = true; F.pos = V.lerp(p0, dragTo(i, F.pos).p, kD); }
    };
    const swingT = () => gp.Tsw;
    if (st.air) {
      // (a foot standing - from before, or met the level in the air - stands while its leg reaches it: off a ledge the
      // hind feet on its edge, the body falling away; let go, none)
      for (let i = 0; i < 4; i++) if (!(feet[i].mode === 'stance' && !Dlim(i) && st.noGrip <= 0)) airFoot(i);
    } else {
      // the feet in the air - holding on again, or with no footing in reach (over an edge, a gap) - go on reaching out
      // until they meet the level; one hanging - not just landed - steps as soon as there is footing in reach
      for (let i = 0; i < 4; i++) { const F = feet[i]; if (F.mode !== 'air') continue;
        if (!F.drag && (F.probe || F.ta > 0.3)) { const T = swingT(), a = aim(i, T); if (!a.none) { startSwing(i, T, a); continue; } }
        airFoot(i); F.probe = true; }
      const nSw = () => feet.filter(F => F.mode === 'swing').length, maxSw = gp.duty >= 0.7 ? 1 : 2;
      // (the standing feet taken by their kinematic margin - how far the body can still go the way it goes before the
      // leg lets go at `hold` -, the least first: the free gait's rule, McGhee & Iswandhi 1979. Taken in their order,
      // the left front foot stepped again and again up a wall, the one swing of the crawl always its, while the right
      // front one, left at the wall's foot, waited 1.7 s, its leg stretched to its limit - then one 160 cm swing past
      // its hip, its knee whipped round at 6000 m/s^2 at 1/10x)
      const uV = vS > 1 ? [st.vC[0] / vS, st.vC[1] / vS] : null, Rm = 0.92 * reachOf(rig);
      const margin = i => { if (!uV || feet[i].mode !== 'stance') return Infinity;
        const e = V.sub(hipW[i], ankleW(feet[i].pos, feet[i].an)), ed = e[0] * uV[0] + e[1] * uV[1];
        return -ed + Math.sqrt(Math.max(0, ed * ed - (V.dot(e, e) - Rm * Rm))); };
      const order = [0, 1, 2, 3].map(i => [i, margin(i)]).sort((a, b) => a[1] - b[1]).map(o => o[0]);
      for (const i of order) {
        const F = feet[i];
        if (F.mode !== 'stance') continue;
        const crossed = Math.floor(phi0 - offs[i]) < Math.floor(st.phi - offs[i]);
        if (crossed && (moving || errs[i] > tol || st.blocked)) F.pend = st.phi;
        if (F.pend != null && st.phi - F.pend > 0.15) F.pend = null;
        // (out of the leg's reach, or far from its place - behind it, the way it goes: up now; a lift leaves `keep` feet
        // standing at least)
        // (or its leg near folded: lifted from nearer the hip, up a stair's step under it, the foot had no room to rise)
        // (ahead of it is where the way ahead puts a foot: up a wall's foot, the body still behind, a front foot was
        // lifted as soon as it was down)
        const over = Dlim(i), near = V.len(V.sub(ankleW(F.pos, F.an), hipW[i])) < rF + 0.5 * kF;
        const behind = !uV || !moving || dot2([F.q[0] - NW[i][0], F.q[1] - NW[i][1]], uV) < 0;
        const forced = over || near || (errs[i] > 0.55 * rig.reachH * S && behind), left = nStance() - 1 >= DRIVE.keep;
        if (!((F.pend != null && nSw() < maxSw && left) || (forced && nSw() < 2 && st.t - F.lastLift > 0.1 && (left || over)))) continue;
        const T = swingT(), a = aim(i, T);
        // (no footing in reach: a leg past its limit lets go, else it stands; footing where it stands: no step)
        if (a.none) { if (over) airFoot(i); else F.pend = null; continue; }
        if (!over && Math.hypot(a.q[0] - F.q[0], a.q[1] - F.q[1]) < (st.blocked ? 1 : 0.5) * tol) { F.pend = null; continue; }
        startSwing(i, T, a);
      }
      for (let i = 0; i < 4; i++) {
        const F = feet[i];
        if (F.mode !== 'swing') continue;
        F.u = Math.min(1, F.u + dt / F.T);
        if (F.u < GAIT.retarget) {
          // (re-aimed as the body goes on, smoothly - and less as it nears its end: stopped at once at 3/4, the foot's
          // speed stepped, 600 m/s^2 at 1/10x; none found: the one it goes to kept)
          const a = aim(i, (1 - F.u) * F.T, F.u > 0.25 ? F.to : null), k = (1 - Math.exp(-dt / 0.05)) * (1 - smooth((F.u - GAIT.retarget + 0.2) / 0.2));
          // (through two first-order filters: one of them stepped the foot's speed where the aim jumped, 1600 m/s^2 at
          // 1/10x)
          // (its normal too: the lift along it turned at once, 0.3 cm in a frame at 1/10x)
          if (!a.none) { const k1 = 1 - Math.exp(-dt / 0.03); F.aimF = V.lerp(F.aimF, lift(a.q, a.z), k1); F.nAimF = norm2([lerp(F.nAimF[0], a.nrm[0], k1), lerp(F.nAimF[1], a.nrm[1], k1)]); }
          F.to = V.lerp(F.to, F.aimF, k); F.nTo = norm2([lerp(F.nTo[0], F.nAimF[0], k), lerp(F.nTo[1], F.nAimF[1], k)]);
        } else {
          // (then onto the surface by the touchdown: re-aimed from one stair's step to the next, the eased target was
          // left in the corner between them - the foot stood 7 cm inside the step)
          if (!F.snap) { const h = SF.along(solid, drawn(F.to), F.nTo, 6, 6);
            F.snap = { u: F.u, p: F.to.slice(), n: F.nTo.slice(), q: h ? lift(h.q, F.to[2]) : F.to.slice(), nq: h ? h.nrm : F.nTo.slice() }; }
          const w = smooth((F.u - F.snap.u) / Math.max(1e-6, 1 - F.snap.u)), S0 = F.snap;
          F.to = V.lerp(S0.p, S0.q, w); F.nTo = norm2([lerp(S0.n[0], S0.nq[0], w), lerp(S0.n[1], S0.nq[1], w)]);
        }
        // the lift: off the surface it leaves, onto the one it reaches (along their normals, turned between as it is
        // carried), at least GAIT.lift, more where the level between is nearer than the path
        F.da = swingDa(F);
        let need = GAIT.lift * rig.kneeH * S;
        const at = u => V.lerp(F.from, F.to, carryU(u));
        for (let k = 1; k < 8; k++) {
          const u = k / 8, b = humpU(u); if (b < 0.25) continue;
          const nl = swingN(F, carryU(u)), d = drawn(at(u)), h = SF.along(solid, d, nl, 0.8 * rig.height * S, rig.height * S);
          if (!h) continue;
          need = Math.max(need, (GAIT.clear * rig.kneeH * S - dot2([d[0] - h.q[0], d[1] - h.q[1]], nl)) / b);
        }
        // (the lift follows what it needs through a critically damped filter: its speed does not step - a first-order
        // one turned the foot's path at once, a kink seen at 1/4x)
        if (F.H == null) { F.H = need; F.Hv = 0; } else [F.H, F.Hv] = spring(F.H, F.Hv, need, 45, 1, dt);
        { const nl = swingN(F, carryU(F.u)); F.pos = V.madd(at(F.u), [nl[0], nl[1], 0], Math.max(0, F.H) * humpU(F.u)); }
        // (its ankle kept out of the folded leg's reach about the hip: pushed off it in the leg's plane, by a smooth
        // max - a lift cut short for the whole swing where its end came under the hip, up a stair's step, dragged the
        // foot through the step's edge)
        // (none where it lifts off and comes down - footing the leg reaches: the push in at once from where it stood
        // stepped the foot 8 cm)
        { const o = outOfFold(i, F.pos, F.an), w = smooth(F.u / 0.15) * smooth((1 - F.u) / 0.15);
          F.pos = V.madd(F.pos, o, w); }
        if (F.u >= 1) { F.pos = F.to.slice(); F.mode = 'stance'; F.q = drawn(F.pos); F.nq = F.nTo.slice(); F.td = st.t; F.tdV = vS; F.tdT = clamp(0.5 * gp.Tst, 0.15, 0.3); }
      }
    }

    // ---- the feet's claws: spread on the surface (grip 1) along it, curled in as a foot swings; the ankle's normal
    // eased from the surface left to the one reached (smoothly)
    feet.forEach(F => {
      const gT = F.mode === 'stance' ? 1 : F.mode === 'swing' ? 1 - 0.85 * humpU(F.u) : 0.8, k = 1 - Math.exp(-dt / 0.04);
      const nT = F.mode === 'stance' ? F.nq : F.mode === 'swing' ? swingN(F, carryU(F.u)) : nB;
      F.grip += (gT - F.grip) * k; F.an = norm2([F.an[0] + (nT[0] - F.an[0]) * k, F.an[1] + (nT[1] - F.an[1]) * k]);
    });

    // ---- the legs to the ankles (in the body's frame: the hip's yaw, then the femur and the tibia in the leg's plane,
    // knee up - away from the surface); the ankle over the foot's contact
    const legs = rig.legs.map((leg, i) => {
      const F = feet[i], fm = toModel(pos, R, ankleW(F.pos, F.an)), h = leg.hip;
      const dx = fm[0] - h[0], dz = fm[2] - h[2], rH = Math.hypot(dx, dz);
      // (a foot near under the hip: its own direction, not a spin of the yaw)
      const w = smooth((rH - 0.5 * rig.c) / (1.5 * rig.c + 1e-6));
      let ux = lerp(leg.dir[0], rH > 1e-6 ? dx / rH : leg.dir[0], w), uz = lerp(leg.dir[2], rH > 1e-6 ? dz / rH : leg.dir[2], w);
      const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
      const base = [h[0] + ux * rig.c, h[1], h[2] + uz * rig.c], Dmin = Math.abs(rig.f - rig.t) + 1, Dmax = (rig.f + rig.t) * 0.999;
      // (the femur and the tibia: the shared two-bone reach, Rock.actor.ik.reach; the knee bent up in the leg's plane - its
      // pole the reach turned 90 deg up there, so it stays on the outer side as the foot passes under the hip)
      // (softly to its limits, within `GAIT.soft` cm of them: a swing lifting its foot off a ceiling past the leg's length
      // straightened it at once, and its knee came back in a frame - 3600 m/s^2 at 1/4x)
      const r = ux * (fm[0] - base[0]) + uz * (fm[2] - base[2]), dy = fm[1] - base[1];
      const ik = Rock.actor.ik.reach(base, fm, rig.f, rig.t, [-dy * ux, r, -dy * uz], { dmin: Dmin, dmax: Dmax, soft: GAIT.soft * rig.s, poleIfNone: () => [ux, 0, uz] });
      const knee = ik.knee, ank = ik.end, D = ik.dist;
      const ankle = toWorld(pos, R, ank), foot = [ankle[0] - F.an[0] * rig.ankle * S, ankle[1] - F.an[1] * rig.ankle * S, ankle[2]];
      // (where the foot was drawn, in the body's frame: a foot let go in the air starts from there)
      F.drawnM = toModel(pos, R, foot);
      return { id: leg.id, hip: toWorld(pos, R, h), base: toWorld(pos, R, base), knee: toWorld(pos, R, knee), ankle, foot,
        grip: F.grip, an: F.an.slice(), miss: Math.max(0, D - Dmax, Dmin - D), mode: F.mode, to: F.mode === 'swing' ? F.to.slice() : null };
    });
    // (the way ahead, as the feet were aimed by it this step - for the playground's overlay; held keys: every step)
    if (!st.air && cl) wayAhead();
    st.pose = { pos, R, pitch: pitchD, facing: st.facing, gear: st.gear, gearW: st.gearW, t: st.t, legs, gp, air: st.air, attached: !st.air,
      speed: st.air ? Math.hypot(st.v[0], st.v[1]) : vS, seat: toWorld(pos, R, rig.cradle.c),
      way: way ? way.pts.map(g => ({ p: g.pb.slice(), a: g.a })) : null };
    return st.pose;
  }

  // ---- drawing: parts for Rock.render.actor.draw, in depth order (Rock.actor.project.depthOrder)
  // RIOT ROOTS (the user, 2026-12-15): clockwork of patinated bronze, worn steel and brass; simple geometric shapes, no
  // textures. THE BODY (the user, 2026-12-17): ruled by a round, glowing blue energy core; several big gears turning;
  // nothing symmetric. The core is held between a heavy bronze block at its +x end (the big eye, her cradle on top) and
  // a smaller steel one at the other (a small lamp, an exhaust); a big gear on the near side of each block, a pinion
  // meshing with the front one, a crown gear behind the core. All of it inside the outline the old case was drawn with
  // (its top and bottom faces seen obliquely), so the case's collision outline and the motion are unchanged.
  const PALETTE = { patina: '#6b7759', bronze: '#9a6a3a', brass: '#c4a14c', steel: '#8b9094', steelDark: '#4e5459', iron: '#25221e',
    core: '#38a6ff', coreHot: '#e4f7ff', coreDeep: '#0b3a8a', lampOff: '#2c3a44', lampOn: '#8fd8ff', outline: 'rgba(14,12,10,0.8)' };
  // model cm at size 1 (X to the +x end, Y up, Z to the near side):
  //   core: the centre and radius; front / rear: the blocks, convex side profiles [x, y] over the depth -zw..zw;
  //   exhaust: out of the rear block's end, up and back; gears: centre (in its plane z), module m, teeth N, spokes (0: a
  //   plate with holes), colour, turns per turn of the main gear (drive) - or meshing with gear `mesh`, at `at` deg round
  //   it; eyes: P at the +x end, N at the other; cradle: on the front block's top; rings: the energy in the core - radius
  //   (of the core's), tilt (deg), turns per s (w0) and per gait cycle (w1), phase (rad); glow: its pulse (Hz, depth) and
  //   how much brighter it runs (at `speed` gait cycles per s)
  const LOOK = {
    core: { c: [-3, 1, 0], r: 15 },
    front: { prof: [[5, -4], [9, -11], [30, -11], [37, -4], [36, 3], [28, 10], [10, 10]], zw: 15 },
    rear: { prof: [[-16, -8], [-31, -9], [-37, -3], [-36, 4], [-29, 8], [-17, 6]], zw: 14 },
    exhaust: { a: [-34, 4, -5], b: [-41, 14, -5], r: 2.4 },
    gears: [
      { id: 'gearCrown', c: [-9, 4, -16], m: 2, N: 14, spokes: 5, col: 'brass', drive: -0.7 },
      { id: 'gearCrown2', mesh: 'gearCrown', at: 14, m: 2, N: 8, spokes: 0, col: 'steel' },
      { id: 'gearFront', c: [20, -0.4, 16.5], m: 1.8, N: 12, spokes: 4, col: 'steel', drive: 1 },
      { id: 'gearRear', c: [-24, 0.4, 16], m: 1.8, N: 10, spokes: 3, col: 'bronze', drive: -1.2, ph: 0.3 },
      { id: 'gearPinion', mesh: 'gearRear', at: 75, m: 1.8, N: 8, spokes: 0, col: 'brass' }],
    eyes: { P: { c: [37.5, -0.5, 7], r: 4.2 }, N: { c: [-37.2, 1.5, 6], r: 2.6 } },
    cradle: { c: [19, 10, 0], hl: 8, hw: 12 },
    rings: [{ r: 0.74, tilt: 62, w0: 0.21, w1: 0.45, ph: 0 }, { r: 0.56, tilt: -48, w0: -0.33, w1: -0.7, ph: 2 }],
    glow: { hz: 0.55, depth: 0.07, run: 0.3, speed: 2.5 } };
  const rgbOf = h => [1, 3, 5].map(o => parseInt(h.slice(o, o + 2), 16));
  const mixHex = (a, b, t) => { const A = rgbOf(a), B = rgbOf(b);
    return '#' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(t, 0, 1))).toString(16).padStart(2, '0')).join(''); };
  // a rounded rectangle (a superellipse of exponent 4) of half sizes a, b; a circle; a spur gear of N teeth on the pitch
  // radius rp turned by th (module 2 rp / N: gears of one module mesh) - [u, v] points
  const squircle = (a, b, n) => Array.from({ length: n }, (_, i) => { const t = 2 * Math.PI * i / n, c = Math.cos(t), s = Math.sin(t);
    return [a * Math.sign(c) * Math.sqrt(Math.abs(c)), b * Math.sign(s) * Math.sqrt(Math.abs(s))]; });
  const circle = (r, n, cx, cy) => Array.from({ length: n || 18 }, (_, i) => { const t = 2 * Math.PI * i / (n || 18); return [(cx || 0) + r * Math.cos(t), (cy || 0) + r * Math.sin(t)]; });
  const gearPts = (N, rp, th) => { const m = 2 * rp / N, p = 2 * Math.PI / N, ro = rp + 0.9 * m, rr = rp - m, out = [];
    for (let j = 0; j < N; j++) { const a = th + j * p;
      for (const [r, da] of [[rr, -0.32], [ro, -0.14], [ro, 0.14], [rr, 0.32]]) out.push([r * Math.cos(a + da * p), r * Math.sin(a + da * p)]); }
    return out; };
  // a gear as layers of [u, v] rings: the toothed rim round its spokes and hub (or a plate with five holes), the axle's
  // cap. Every ring runs the same way round, so overlapping pieces of one layer add up (nonzero); the rim's hole by evenodd
  const gearLayers = (N, rp, th, spokes) => {
    const m = 2 * rp / N, rim = gearPts(N, rp, th), axle = [{ rings: [circle(0.13 * rp + 0.5, 12)], col: 'steelDark' }];
    if (!spokes) {
      const holes = Array.from({ length: 5 }, (_, k) => { const a = th + 2 * Math.PI * k / 5; return circle(0.17 * rp, 12, 0.56 * rp * Math.cos(a), 0.56 * rp * Math.sin(a)); });
      return [{ rings: [rim].concat(holes), evenodd: true }].concat(axle);
    }
    const ri = rp - 1.25 * m - 0.12 * rp, rh = 0.3 * rp, w0 = 0.12 * rp, w1 = 0.07 * rp, sp = [];
    for (let k = 0; k < spokes; k++) {
      const a = th + (k + 0.5) * 2 * Math.PI / spokes, e = [Math.cos(a), Math.sin(a)], q = (r, w) => [r * e[0] - w * e[1], r * e[1] + w * e[0]];
      sp.push([q(0.6 * rh, -w0), q(ri + 0.4 * m, -w1), q(ri + 0.4 * m, w1), q(0.6 * rh, w0)]);
    }
    return [{ rings: [rim, circle(ri, 32)], evenodd: true }, { rings: sp.concat([circle(rh, 16)]) }].concat(axle);
  };

  function project(rig, pose, opts) {
    opts = opts || {};
    const px = opts.px != null ? opts.px : 0, py = opts.py != null ? opts.py : 0.4, z0 = 0;
    const { P, toViewer, sphere } = Rock.actor.project.projector(px, py, z0), hullOf = Rock.actor.project.hull;
    const { pos, R } = pose, W = m => toWorld(pos, R, m), PW = m => P(W(m)), parts = [], fixed = {};
    const cap = (id, a3, b3, ra, rb, col, extra) => parts.push(Object.assign({ id, type: 'capsule', a3, b3, ra: ra * S, rb: rb * S, col }, extra));
    const fix = (a, b) => { fixed[a + '|' + b] = 1; };   // a drawn before b
    const s = rig.s, sc = v => v.map(x => x * s), t = pose.t || 0, gear = pose.gear || 0;
    const top = V.dot(Q.rotate(R, [0, 1, 0]), toViewer) > 0.02;

    // ---- the blocks: convex side profiles over their depth - the outline (with the top or the bottom face seen
    // obliquely) and the near face; their axis along the body for the depth order
    const block = (id, B, cols) => {
      const zw = B.zw * s, pr = B.prof.map(sc), near = pr.map(([x, y]) => PW([x, y, zw])), far = pr.map(([x, y]) => PW([x, y, -zw]));
      const xs = pr.map(q => q[0]), ys = pr.map(q => q[1]), hh = (Math.max(...ys) - Math.min(...ys)) / 2, ym = Math.min(...ys) + hh;
      parts.push({ id, type: 'hulls', polys: [hullOf(near.concat(far)), near], cols, a3: W([Math.min(...xs) + hh, ym, 0]), b3: W([Math.max(...xs) - hh, ym, 0]),
        ra: hh * S, rb: hh * S, gr: hh * S });
    };
    block('rear', LOOK.rear, ['steelDark', 'steel']);
    block('front', LOOK.front, ['bronze', 'patina']);
    // (the exhaust out of the rear block's end, its lip; its root inside the block)
    const E = LOOK.exhaust, ea = W(sc(E.a)), eb = W(sc(E.b));
    cap('exhaust', ea, eb, E.r * s, 0.9 * E.r * s, 'steel'); cap('exhaustLip', V.lerp(ea, eb, 0.86), eb, 1.3 * E.r * s, 1.3 * E.r * s, 'brass');
    fix('exhaust', 'rear'); fix('exhaust', 'exhaustLip');
    // (her cradle on the front block's top: a brass rim round the dark well)
    if (top) {
      const C = LOOK.cradle, cc = sc(C.c), on = pts => pts.map(([u, v]) => PW([cc[0] + u, cc[1], cc[2] + v]));
      parts.push({ id: 'cradle', type: 'hulls', polys: [on(squircle(1.14 * C.hl * s, 1.16 * C.hw * s, 28)), on(squircle(C.hl * s, C.hw * s, 28))], cols: ['brass', 'iron'],
        a3: W([cc[0] - C.hl * s, cc[1], 0]), b3: W([cc[0] + C.hl * s, cc[1], 0]), ra: C.hw * S * s, rb: C.hw * S * s, gr: C.hw * S * s });
      fix('front', 'cradle');
    }

    // ---- the core: a sphere (its drawn outline: an ellipse), set in a dark socket between the blocks; the energy in it
    // two rings turning about its up, quicker as it goes (the far halves dimmer); brighter as it goes, a slow pulse
    const K = LOOK.core, kc = sc(K.c), rc = K.r * s, cW = W(kc), sp = sphere(cW, rc * S), gl = LOOK.glow;
    const ell = (o, n) => Array.from({ length: n }, (_, i) => { const a = 2 * Math.PI * i / n, u = o.a * Math.cos(a), v = o.b * Math.sin(a);
      return [o.c[0] + u * Math.cos(o.ang) - v * Math.sin(o.ang), o.c[1] + u * Math.sin(o.ang) + v * Math.cos(o.ang)]; });
    const so = sphere(cW, (rc + 1.6 * s) * S);
    parts.push({ id: 'socket', type: 'shape', layers: [{ rings: [ell(so, 40)], col: 'iron' }], a3: cW, b3: cW, ra: so.a, rb: so.a, gr: so.a });
    const arcs = [];
    for (const g of LOOK.rings) {
      const ph = 2 * Math.PI * (g.w0 * t + g.w1 * gear) + g.ph, tl = g.tilt * D2R, rr = g.r * rc;
      const u1 = [Math.cos(ph), 0, -Math.sin(ph)], u2 = [Math.sin(tl) * Math.sin(ph), Math.cos(tl), Math.sin(tl) * Math.cos(ph)];
      let run = null;
      for (let i = 0; i <= 40; i++) {
        const a = 2 * Math.PI * i / 40, o = V.add(V.scale(u1, rr * Math.cos(a)), V.scale(u2, rr * Math.sin(a))), q = PW(V.add(kc, o));
        const near = V.dot(Q.rotate(R, o), toViewer) > 0;
        if (!run || run.near !== near) { if (run) run.pts.push(q); run = { near, pts: [q], a: near ? 0.8 : 0.28, w: (near ? 1.4 : 0.8) * s * S }; arcs.push(run); }
        else run.pts.push(q);
      }
    }
    const glow = 1 + gl.depth * Math.sin(2 * Math.PI * gl.hz * t) + gl.run * clamp(Math.abs(pose.gearW || 0) / gl.speed, 0, 1);
    parts.push({ id: 'core', type: 'orb', a3: cW, b3: cW, ra: sp.a, rb: sp.a, c: sp.c, rx: sp.a, ry: sp.b, ang: sp.ang,
      col: 'core', hot: 'coreHot', deep: 'coreDeep', glow, arcs });
    fix('front', 'socket'); fix('rear', 'socket'); fix('socket', 'core'); fix('cradle', 'core');

    // ---- the gears, turned by the gait's clock (signed by the way it goes): the main one (drive 1) half a turn a cycle;
    // a meshing one opposite it, by the ratio of their teeth, its gap where the other has a tooth
    const th0 = -2 * Math.PI * BODY.gearTurn * gear, gs = {};
    for (const G of LOOK.gears) {
      const rp = G.m * G.N / 2 * s;
      let c, th;
      if (G.mesh) {
        const H = gs[G.mesh], al = G.at * D2R;
        c = [H.c[0] + (H.rp + rp) * Math.cos(al), H.c[1] + (H.rp + rp) * Math.sin(al), H.c[2]];
        th = al + Math.PI + Math.PI / G.N - (H.N / G.N) * (H.th - al);
      } else { c = sc(G.c); th = th0 * G.drive + (G.ph || 0); }
      gs[G.id] = { c, rp, th, N: G.N };
      const ro = rp + 0.9 * G.m * s, gW = W(c);
      parts.push({ id: G.id, type: 'shape', a3: gW, b3: gW, ra: ro * S, rb: ro * S, gr: ro * S,
        layers: gearLayers(G.N, rp, th, G.spokes).map(Ly => ({ rings: Ly.rings.map(r => r.map(([u, v]) => PW([c[0] + u, c[1] + v, c[2]]))), col: Ly.col || G.col, evenodd: Ly.evenodd })) });
      if (c[2] < 0) for (const id of ['front', 'rear', 'socket', 'core', 'exhaust']) fix(G.id, id);
      else for (const id of ['front', 'rear', 'socket', 'core', 'cradle']) fix(id, G.id);
    }

    // ---- the eyes: the big lens at the +x end, the small lamp at the other, the one the way it goes lit (cross-faded
    // as it turns), each in a brass collar
    const kP = (1 + Math.cos((pose.facing || 0) * D2R)) / 2;
    for (const [id, e, blk] of [['P', 1, 'front'], ['N', -1, 'rear']]) {
      const Y = LOOK.eyes[id], c = sc(Y.c), r = Y.r * s, b = W([c[0] - e * 0.8 * r, c[1], c[2]]);
      cap('eyeBase' + id, b, b, 1.3 * r, 1.3 * r, 'brass'); cap('eye' + id, W(c), W(c), r, r, 'lens' + id);
      fix(blk, 'eyeBase' + id); fix('eyeBase' + id, 'eye' + id);
    }

    // ---- the legs: a brass hip housing, the bronze femur, the brass knee hub and its axle, the tibia - a bronze sleeve
    // over the steel shank -, the brass ankle and three claws: fore and aft spread on the surface along it, one
    // under the ankle; curled in as the foot swings
    const rd = rig.radii, upW = Q.rotate(R, [0, 1, 0]);
    pose.legs.forEach((l, i) => {
      const id = l.id, chn = 'leg' + id, lk = link => ({ chain: chn, link });
      cap('hip' + id, l.hip, l.base, rd.hip, 0.92 * rd.hip, 'brass', lk(0));
      cap('femur' + id, l.base, l.knee, rd.femur[0], rd.femur[1], 'bronze', lk(1));
      cap('knee' + id, l.knee, l.knee, rd.knee, rd.knee, 'brass', lk(2));
      // (the axle: across the leg's plane, on the knee's side toward the viewer)
      let ax = V.cross(V.sub(l.base, l.hip), upW);
      if (V.len(ax) < 1e-6) ax = Q.rotate(R, [0, 0, 1]);
      ax = V.norm(ax); if (V.dot(ax, toViewer) < 0) ax = V.scale(ax, -1);
      const kc = V.madd(l.knee, ax, 0.62 * rd.knee * S);
      cap('cap' + id, kc, kc, rd.cap, rd.cap, 'steelDark');
      cap('sleeve' + id, l.knee, V.lerp(l.knee, l.ankle, 0.38), rd.sleeve[0], rd.sleeve[1], 'bronze', lk(3));
      cap('shank' + id, l.knee, l.ankle, rd.shank[0], rd.shank[1], 'steel', lk(4));
      cap('ankle' + id, l.ankle, l.ankle, rd.ankle, rd.ankle, 'brass', lk(5));
      // (along the surface at the contact: its normal `an`, its tangent tn)
      const an = l.an || [0, -1], tn = [-an[1], an[0]], C = l.foot, g = clamp(l.grip != null ? l.grip : 1, 0, 1), cl = rd.clawLen * S, ak = rig.ankle * S;
      const a0 = [l.ankle[0] - an[0] * 0.25 * ak, l.ankle[1] - an[1] * 0.25 * ak, l.ankle[2]];
      for (const [e, cid] of [[1, 'clawF'], [-1, 'clawB'], [0, 'clawM']]) {
        const spread = [C[0] + e * cl * tn[0], C[1] + e * cl * tn[1], C[2]], curl = [a0[0] + 0.3 * e * cl * tn[0] - an[0] * 0.45 * ak, a0[1] + 0.3 * e * cl * tn[1] - an[1] * 0.45 * ak, a0[2]];
        cap(cid + id, a0, V.lerp(curl, spread, g), rd.claw[0], rd.claw[1], 'steel', lk(6));
        fix(cid + id, 'ankle' + id); fix(cid + id, 'shank' + id);
      }
      fix('femur' + id, 'knee' + id); fix('knee' + id, 'cap' + id); fix('sleeve' + id, 'knee' + id); fix('shank' + id, 'knee' + id);
      fix('shank' + id, 'sleeve' + id); fix('shank' + id, 'ankle' + id);
    });
    for (const p of parts) { p.a = P(p.a3); p.b = P(p.b3); p.zm = (p.a3[2] + p.b3[2]) / 2; }
    const order = Rock.actor.project.depthOrder(parts, opts.state || {}, opts.hysteresis != null ? opts.hysteresis : 0.25, fixed);
    // (the colours of this frame: the lit eye)
    const palette = Object.assign({}, PALETTE, { lensP: mixHex(PALETTE.lampOff, PALETTE.lampOn, kP), lensN: mixHex(PALETTE.lampOff, PALETTE.lampOn, 1 - kP) });
    return { parts: order, S, zRef: pos[2], P, toViewer, palette };
  }

  Rock.crawler = Object.assign(Rock.crawler || {}, { DEFAULT, STANCE, GAIT, BODY, DRIVE, WAY, FOOT, PALETTE, build, gaitParams, create, place, step, project, frame });
  (Rock.modules = Rock.modules || {}).crawler = crawlerModule;
})(globalThis.Rock = globalThis.Rock || {});
