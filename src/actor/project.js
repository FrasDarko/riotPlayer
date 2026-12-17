/*
 * actor/project.js - the 3D skeleton (Rock.actor.rig.fk) projected into the 2D world (pure, no DOM).
 * research_report.md "Project per bone, sort by z at the overlap, and mind which side the bat is on".
 *
 * PROJECTION: the scene's parallel oblique projection, (x, y, z) -> (x + px (z - z0), y - py (z - z0)); z0 = the depth of
 * the walk line the character stands on (0: the physics position is the screen position). A projection ray runs along
 * k = (-px, py, 1); the direction toward the viewer is -k / |k| (slightly from above: the viewer sees top faces).
 * PER BONE (bones2d): screen start and end, screen angle, foreshortening (screen length / 3D length), depth, and the
 * direction toward the viewer in the bone's own frame (to choose drawings: profile, three-quarter, front, back).
 * PARTS: the drawable pieces (limb capsules, the torso as the hulls of its cross-sections, head, the bat, any other
 * item a hand holds - Rock.actor.rig.ITEMS -, an empty hand's fingers bent by its curl) with their 3D axis for the depth
 * order.
 * DEPTH ORDER (McCann & Pollard 2009, local layering; the reduction is [D]): for every pair of parts that overlap on the
 * screen, compare z where they overlap (the closest points of their screen axes; parts sharing a joint compare their
 * mean z), draw the farther one first; topological sort of these relations, ties and cycles broken by the mean z (the
 * farthest first). Hysteresis: while two parts are within `hysteresis` world units of each other in depth their
 * previous relation is kept (opts.state), so near-equal layers do not flicker. Fixed relations: a hand is drawn over
 * the prop it holds.
 *
 * API (Rock.actor.project): project(rig, fkResult, opts) -> { parts (in draw order), bones2d, toViewer, z0, S }
 *   opts = { px, py, z0, state: {} (keep between frames), hysteresis (world units, default 0.25 = 1 cm) }
 * projector(px, py, z0) -> { P, lift, toViewer, sphere (a sphere's drawn outline) }; depthOrder(parts, state, hysteresis, fixed) -> parts in draw order
 *   (the Crawler's too); hull(points2d), closest(a, b, c, d)
 */
(function actorProjectModule(Rock) {
  'use strict';
  const { V, Q } = Rock.actor.math;

  // closest points of two 2D segments: parameters [s, t] and the distance
  function closest(a, b, c, d) {
    const ux = b[0] - a[0], uy = b[1] - a[1], vx = d[0] - c[0], vy = d[1] - c[1], wx = a[0] - c[0], wy = a[1] - c[1];
    const A = ux * ux + uy * uy, B = ux * vx + uy * vy, C = vx * vx + vy * vy, Dd = ux * wx + uy * wy, E = vx * wx + vy * wy;
    const den = A * C - B * B, cl = x => x < 0 ? 0 : x > 1 ? 1 : x;
    let s = den > 1e-12 ? cl((B * E - C * Dd) / den) : 0, t = C > 1e-12 ? (B * s + E) / C : 0;
    if (t < 0 || t > 1) { t = cl(t); s = A > 1e-12 ? cl((B * t - Dd) / A) : 0; }
    const dx = wx + ux * s - vx * t, dy = wy + uy * s - vy * t;
    return [s, t, Math.hypot(dx, dy)];
  }
  // convex hull (monotone chain) of 2D points
  function hull(pts) {
    const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (p.length < 3) return p;
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
    for (const q of p) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }

  function project(rig, r, opts) {
    opts = opts || {};
    const px = opts.px != null ? opts.px : 0, py = opts.py != null ? opts.py : 0.4, z0 = opts.z0 || 0, S = r.S, D = rig.desc;
    const { P, toViewer } = projector(px, py, z0);
    const at = (id, v) => V.madd(r.by[id].p, Q.rotate(r.by[id].R, v), S);
    // per bone
    const bones2d = r.bones.map(b => {
      const a = P(b.p), e = P(b.e), l3 = V.len(V.sub(b.e, b.p)), l2 = Math.hypot(e[0] - a[0], e[1] - a[1]);
      return { name: b.name, a, b: e, angle: Math.atan2(e[1] - a[1], e[0] - a[0]), fore: l3 > 1e-9 ? l2 / l3 : 1,
        z: (b.p[2] + b.e[2]) / 2, view: Q.rotate(Q.conj(b.R), toViewer) };
    });
    // parts
    const parts = [];
    const cap = (id, a3, b3, ra, rb, col, extra) => parts.push(Object.assign({ id, type: 'capsule', a3, b3, ra: ra * S, rb: rb * S, col }, extra));
    // torso: hulls of neighbouring cross-sections (the first, hips to waist, in the trousers' colour)
    // (breathing: the chest sections of spine3 grow by r.breath x the idle's chest expansion, Rock.actor.motion.IDLE)
    const BR = Rock.actor.motion ? Rock.actor.motion.IDLE.breath : null, br = r.breath || 0;
    // sections: horizontal rings (in the bone's x-z plane at height y) and vertical rings (y-z plane at x), 12 points
    const hring = (bn, cx, y, hw, hd, dx, dy, k, cz) => { const pts = []; k = k || 1;
      for (let i = 0; i < 12; i++) { const f = i * Math.PI / 6; pts.push(P(at(bn, [cx + (dx || 0) + hd * k * Math.cos(f), y + (dy || 0), (cz || 0) + hw * k * Math.sin(f)]))); }
      return pts; };
    // a limb drawn as the hulls of its sections along the bone (D.limbs: [t, half depth x, half width z, x, z], right side)
    const limb = (name, s, col, extra) => {
      const id = name + '_' + s, bone = rig.by[id], L = V.len(bone.to), sec = D.limbs && D.limbs[name], m = s === 'R' ? 1 : -1;
      const rings = sec.map(([t, hd, hw, cx, cz]) => hring(id, cx, -t * L, hw, hd, 0, 0, 1, m * cz));
      const polys = [];
      for (let i = 0; i + 1 < rings.length; i++) polys.push(hull(rings[i].concat(rings[i + 1])));
      const rmax = Math.max(...sec.map(x => Math.max(x[1], x[2]) + Math.abs(x[4]))) * S;
      parts.push(Object.assign({ id, type: 'hulls', polys, cols: polys.map(() => col), a3: r.by[id].p, b3: r.by[id].e, ra: rmax, rb: rmax, gr: rmax }, extra));
    };
    // an EMPTY HAND (rig DEFAULT.fingers): the palm as the fist's sections up to the knuckles, then the fingers' rings
    // at their joints, each across its phalanx (in the hand's y-z plane), bent by the hand's curl (r.curl)
    const openHand = s => {
      const id = 'hand_' + s, F = D.fingers, m = s === 'R' ? 1 : -1, L = V.len(rig.by[id].to), sec = D.limbs.hand.filter(x => x[0] < 1);
      const c = r.curl && r.curl[s] != null ? r.curl[s] : 1, pm = s === 'L' ? 1 : -1;
      // (a ring of half breadth hd along x, half thickness hw across the phalanx at the angle a from the hand's axis)
      const fring = (y, z, hd, hw, a) => { const pts = [], ny = pm * Math.sin(a), nz = Math.cos(a);
        for (let i = 0; i < 12; i++) { const f = i * Math.PI / 6; pts.push(P(at(id, [hd * Math.cos(f), y + hw * Math.sin(f) * ny, z + hw * Math.sin(f) * nz]))); }
        return pts; };
      const rings = sec.map(([t, hd, hw, cx, cz]) => hring(id, cx, -t * L, hw, hd, 0, 0, 1, m * cz));
      let y = -L, z = 0, a = 0;
      const k0 = D.limbs.hand.find(x => x[0] === 1) || [1, 4.0, 1.8, 0, 0];
      rings.push(fring(y, z, k0[1], k0[2], F.rest[0] * c * Math.PI / 360));
      for (let i = 0; i < 3; i++) { const a1 = a + F.rest[i] * c * Math.PI / 180, a2 = i < 2 ? a1 + F.rest[i + 1] * c * Math.PI / 180 : a1;
        y -= F.len[i] * Math.cos(a1); z += pm * F.len[i] * Math.sin(a1); a = a1; rings.push(fring(y, z, F.half[i], F.thick[i], (a1 + a2) / 2)); }
      const polys = [];
      for (let i = 0; i + 1 < rings.length; i++) polys.push(hull(rings[i].concat(rings[i + 1])));
      const rmax = 4.2 * S;
      parts.push({ id, type: 'hulls', polys, cols: polys.map(() => 'skin'), a3: r.by[id].p, b3: r.points['fingertip_' + s] || r.by[id].e, ra: rmax, rb: rmax, gr: rmax, side: s, chain: 'arm' + s, link: 2 });
    };
    const vring = (bn, x, yc, hw, hh) => { const pts = [];
      for (let i = 0; i < 12; i++) { const f = i * Math.PI / 6; pts.push(P(at(bn, [x, yc + hh * Math.cos(f), hw * Math.sin(f)]))); }
      return pts; };
    const rings = D.torso.map(([bn, cx, y, hw, hd]) => {
      if (BR && br && bn === 'spine3') { hd += BR.chestAP / 2 * br; hw += BR.chestLat / 2 * br; }
      return hring(bn, cx, y, hw, hd);
    });
    const polys = [];
    for (let i = 0; i + 1 < rings.length; i++) polys.push(hull(rings[i].concat(rings[i + 1])));
    parts.push({ id: 'torso', type: 'hulls', polys, cols: polys.map((_, i) => i ? 'top' : 'pants'), a3: r.by.pelvis.p, b3: r.by.spine3.e, ra: 12 * S, rb: 12 * S, gr: 12 * S });
    const R = D.radii;
    cap('neck', r.by.neck.p, r.by.neck.e, R.neck[0], R.neck[1], 'skin');
    // head: the hull of its sections; hair = the upper sections moved back and up, face = the lower ones moved forward
    const hc = r.points.headCentre, HS = D.head, all = [], hair = [], face = [];
    HS.forEach(([bn, cx, y, hw, hd], i) => {
      for (const q of hring(bn, cx, y, hw, hd)) all.push(q);
      if (i <= 3) for (const q of hring(bn, cx, y, hw, hd, -1.6, 0.5, 1.05)) hair.push(q);
      if (i >= 3) for (const q of hring(bn, cx, y, hw, hd, 0.6, 0)) face.push(q);
    });
    const hr = Math.max(...HS.map(h => h[4])) * S;
    parts.push({ id: 'head', type: 'head', a3: hc, b3: hc, ra: hr, rb: hr, c3: hc, R: r.by.head.R, skin: hull(all), hair: hull(hair), face: hull(face),
      eyes: D.eyes.map(v => ({ p: at('head', v), n: Q.rotate(r.by.head.R, V.norm([1, 0, v[2] / 4])) })) });
    if (D.ponytail) cap('ponytail', at('head', D.ponytail[0]), at('head', D.ponytail[1]), D.ponytail[2], D.ponytail[3], 'hair');
    // mohawk: one convex spike per arc segment (base on the scalp, the width of the crest, the tip out along the normal)
    const MH = D.mohawk;
    if (MH) {
      const [cx0, cy0] = MH.centre, [ax, ay] = MH.axes, n = MH.n, polys = [], w = MH.halfWidth;
      const arc = th => [cx0 + ax * Math.cos(th), cy0 + ay * Math.sin(th)], nrm = th => { const x = Math.cos(th) / ax, y = Math.sin(th) / ay, l = Math.hypot(x, y); return [x / l, y / l]; };
      for (let i = 0; i < n; i++) {
        const t0 = (MH.from + (MH.to - MH.from) * i / n) * Math.PI / 180, t1 = (MH.from + (MH.to - MH.from) * (i + 1) / n) * Math.PI / 180, tm = (t0 + t1) / 2;
        const u = (i + 0.5) / n, h = MH.height[0] + (MH.height[1] - MH.height[0]) * Math.sin(Math.PI * Math.min(1, u * 1.6));
        const a0 = arc(t0), a1 = arc(t1), am = arc(tm), nm = nrm(tm);
        // (the crest bends back / forward with pose.hairBend from the style layer, the spikes' tips more than their bases)
        const tv = [nm[0] * h - (a1[0] - a0[0]) * 0.6, nm[1] * h - (a1[1] - a0[1]) * 0.6], bd = (r.hairBend || 0) * Math.PI / 180;
        const tip = [am[0] + tv[0] * Math.cos(bd) - tv[1] * Math.sin(bd), am[1] + tv[0] * Math.sin(bd) + tv[1] * Math.cos(bd)];
        const pts = [[a0[0], a0[1], -w], [a0[0], a0[1], w], [a1[0], a1[1], -w], [a1[0], a1[1], w], [tip[0], tip[1], 0]].map(v => P(at('head', v)));
        polys.push(hull(pts));
      }
      const m0 = arc(MH.from * Math.PI / 180), m1 = arc(MH.to * Math.PI / 180);
      parts.push({ id: 'mohawk', type: 'polys', polys, col: 'mohawk', a3: at('head', [m0[0], m0[1], 0]), b3: at('head', [m1[0], m1[1], 0]), ra: 3 * S, rb: 3 * S, gr: 4 * S });
    }
    for (const s of ['R', 'L']) {
      const b = n => r.by[n + '_' + s], mz = v => s === 'R' ? v : [v[0], v[1], -v[2]];
      const LB = D.limbs || {}, limbOr = (name, col, link, chain, capFn) => LB[name] ? limb(name, s, col, { side: s, chain: chain + s, link }) : capFn();
      limbOr('upperarm', 'skin', 0, 'arm', () => cap('upperarm_' + s, b('upperarm').p, b('upperarm').e, R.upperarm[0], R.upperarm[1], 'skin', { side: s, chain: 'arm' + s, link: 0 }));
      limbOr('forearm', 'skin', 1, 'arm', () => cap('forearm_' + s, b('forearm').p, b('forearm').e, R.forearm[0], R.forearm[1], 'skin', { side: s, chain: 'arm' + s, link: 1 }));
      if (D.fingers && LB.hand && !Rock.actor.rig.held(D, 'hand_' + s)) openHand(s);
      else limbOr('hand', 'skin', 2, 'arm', () => cap('hand_' + s, b('hand').p, at('hand_' + s, mz([0, -8.5, -1])), R.hand[0], R.hand[1], 'skin', { side: s, chain: 'arm' + s, link: 2 }));
      limbOr('thigh', 'pants', 0, 'leg', () => cap('thigh_' + s, b('thigh').p, b('thigh').e, R.thigh[0], R.thigh[1], 'pants', { side: s, chain: 'leg' + s, link: 0 }));
      limbOr('shank', 'pants', 1, 'leg', () => cap('shank_' + s, b('shank').p, b('shank').e, R.shank[0], R.shank[1], 'pants', { side: s, chain: 'leg' + s, link: 1 }));
      // feet: hulls of their vertical sections (the ball section is shared by the foot and the toes)
      const fr = D.foot.map(([bn, x, yc, hw, hh]) => vring(bn + '_' + s, x, yc, hw, hh)), tr = D.toes.map(([bn, x, yc, hw, hh]) => vring(bn + '_' + s, x, yc, hw, hh));
      const heel = at('foot_' + s, [-6, -5, 0]), ball = at('toes_' + s, [0, -0.3, 0]), tip = at('toes_' + s, [7.9, -1.4, 0]);
      // the sole: the same sections cut to their lowest `sole` cm (a band drawn over the shoe)
      const so = D.sole || 0, soleRing = (bn, x, yc, hw, hh) => { const y0 = yc - hh; return vring(bn, x, y0 + so / 2, hw, so / 2); };
      const fs = so ? D.foot.map(([bn, x, yc, hw, hh]) => soleRing(bn + '_' + s, x, yc, hw, hh)) : null;
      const ts = so ? D.toes.map(([bn, x, yc, hw, hh]) => soleRing(bn + '_' + s, x, yc, hw, hh)) : null;
      parts.push({ id: 'foot_' + s, type: 'hulls', polys: so ? [hull([].concat(...fr)), hull([].concat(...fs))] : [hull([].concat(...fr))], cols: so ? ['shoe', 'sole'] : ['shoe'], a3: heel, b3: ball, ra: 4.8 * S, rb: 4.8 * S, gr: 3 * S, side: s, chain: 'leg' + s, link: 2 });
      parts.push({ id: 'toes_' + s, type: 'hulls', polys: so ? [hull([].concat(fr[fr.length - 1], ...tr)), hull([].concat(fs[fs.length - 1], ...ts))] : [hull([].concat(fr[fr.length - 1], ...tr))], cols: so ? ['shoe', 'sole'] : ['shoe'], a3: ball, b3: tip, ra: 4.8 * S, rb: 2.4 * S, gr: 2 * S, side: s, chain: 'leg' + s, link: 3 });
    }
    // props as profiles along their axis
    const prof = (id, pr, s0, s1, col) => {
      const rad = pr.def.radii, rAt = s => { for (let i = 1; i < rad.length; i++) if (s <= rad[i][0]) { const [a, ra] = rad[i - 1], [b, rb] = rad[i]; return ra + (rb - ra) * (s - a) / (b - a || 1); } return rad[rad.length - 1][1]; };
      const samples = [];
      for (const s of [s0].concat(rad.map(x => x[0]).filter(x => x > s0 && x < s1), [s1])) samples.push([V.madd(pr.start, pr.dir, s * S), rAt(s) * S]);
      parts.push({ id, type: 'profile', samples, a3: samples[0][0], b3: samples[samples.length - 1][0], ra: samples[0][1], rb: samples[samples.length - 1][1], col });
    };
    // (the bat in two parts; any other item - Rock.actor.rig.ITEMS - as one profile in its colour, `col` or glass, and its
    // rag if it has one; each drawn under the hand that holds it)
    const fixed = { 'head|mohawk': 1 };
    for (const k in r.props) { const pr = r.props[k], hand = pr.def.hand;
      if (k === 'bat') { prof('bat_handle', pr, 0, pr.def.split, 'bat'); prof('bat_barrel', pr, pr.def.split, pr.length, 'bat'); fixed['bat_handle|' + hand] = 1; continue; }
      prof(k, pr, 0, pr.length, pr.def.col || 'glass'); fixed[k + '|' + hand] = 1;
      if (pr.def.rag) { cap(k + '_rag', pr.end, V.madd(pr.end, pr.dir, pr.def.rag * S), 1.8, 1.5, 'rag'); fixed[k + '_rag|' + hand] = 1; } }
    for (const p of parts) { p.a = P(p.a3); p.b = P(p.b3); p.zm = (p.a3[2] + p.b3[2]) / 2; }
    const order = depthOrder(parts, opts.state || {}, opts.hysteresis != null ? opts.hysteresis : 0.25, fixed);
    return { parts: order, bones2d, toViewer, z0, S, com: P(r.com), zRef: r.by.pelvis.p[2], P };
  }
  // the depth order of projected parts (screen axis a -> b, 3D axis a3 -> b3, radii ra / rb, mean depth zm; a chain and a
  // link make neighbours in one limb): farther first where they overlap, the relations kept in st between frames within
  // H world units of depth; fixed: 'idA|idB' -> A always before B (also the Crawler's, Rock.crawler)
  // the scene's projection: P (3D -> the drawn 2D), lift (a drawn point at depth z -> its 3D point: where a foot at that
  // depth stands on the level's profile), toViewer (the unit direction to the viewer)
  // sphere(c, r): a sphere's outline as drawn - the ball's image under the projection M = [[1, 0, px], [0, 1, -py]] is the
  // ellipse of shape r^2 M M^T: its centre, semi-axes a >= b and the major axis' angle (an upright ellipse 1.08 times
  // taller than wide at py 0.4)
  function projector(px, py, z0) {
    z0 = z0 || 0;
    const A = 1 + px * px, B = -px * py, C = 1 + py * py, h = Math.hypot((A - C) / 2, B);
    const ka = Math.sqrt((A + C) / 2 + h), kb = Math.sqrt((A + C) / 2 - h), ang = 0.5 * Math.atan2(2 * B, A - C);
    const P = v => [v[0] + px * (v[2] - z0), v[1] - py * (v[2] - z0)];
    return { P, lift: (q, z) => [q[0] - px * (z - z0), q[1] + py * (z - z0), z],
      toViewer: V.norm([px, -py, -1]), sphere: (c, r) => ({ c: P(c), a: r * ka, b: r * kb, ang }) };
  }

  function depthOrder(parts, st, H, fixed) {
    const n = parts.length, rel = st.rel || {}, newRel = {};
    const before = Array.from({ length: n }, () => []), indeg = new Array(n).fill(0);
    const edge = (i, j) => { before[i].push(j); indeg[j]++; };   // i drawn before j
    fixed = fixed || {};
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const A = parts[i], B = parts[j], key = A.id + '|' + B.id, rkey = B.id + '|' + A.id;
      if (fixed[key]) { edge(i, j); continue; }
      if (fixed[rkey]) { edge(j, i); continue; }
      const [s, t, d] = closest(A.a, A.b, B.a, B.b);
      if (d > Math.max(A.ra, A.rb) + Math.max(B.ra, B.rb)) continue;
      const adjacent = A.chain && A.chain === B.chain && Math.abs(A.link - B.link) === 1;
      const za = adjacent ? A.zm : A.a3[2] + (A.b3[2] - A.a3[2]) * s, zb = adjacent ? B.zm : B.a3[2] + (B.b3[2] - B.a3[2]) * t;
      let sign = za > zb ? 1 : -1;   // 1: A is farther, drawn first
      if (Math.abs(za - zb) < H && rel[key]) sign = rel[key];
      newRel[key] = sign;
      if (sign > 0) edge(i, j); else edge(j, i);
    }
    st.rel = newRel;
    const done = new Array(n).fill(false), order = [];
    for (let k = 0; k < n; k++) {
      let pick = -1;
      for (let i = 0; i < n; i++) if (!done[i] && indeg[i] === 0 && (pick < 0 || parts[i].zm > parts[pick].zm)) pick = i;
      if (pick < 0) for (let i = 0; i < n; i++) if (!done[i] && (pick < 0 || parts[i].zm > parts[pick].zm)) pick = i;   // a cycle
      done[pick] = true; order.push(parts[pick]);
      for (const j of before[pick]) indeg[j]--;
    }
    return order;
  }

  Rock.actor = Rock.actor || {};
  Rock.actor.project = { project, projector, closest, hull, depthOrder };
  (Rock.modules = Rock.modules || {}).actorProject = actorProjectModule;
})(globalThis.Rock = globalThis.Rock || {});
