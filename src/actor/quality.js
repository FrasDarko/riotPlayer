/*
 * actor/quality.js - objective checks of motion quality (pure, no DOM). Definitions and thresholds:
 * docs/animation/notes/motion_quality_metrics.md.
 *
 * sparc(speed, dt, fc, thr) -> spectral arc length of a speed profile (Balasubramanian et al. 2012, 2015): the arc length
 *   of the normalised Fourier magnitude spectrum up to the adaptive cutoff (fc Hz at most, magnitude above thr); closer
 *   to 0 = smoother. Reaching movements ~ -1.6 (Balasubramanian 2015); minimum jerk -1.40 [our computation].
 * ldlj(speed, dt) -> log dimensionless jerk of a speed profile (Hogan & Sternad 2009, the speed-based form):
 *   -ln(T^3 / vpeak^2 x integral of (d^2 v / dt^2)^2 dt); closer to 0 = smoother; a single-sample spike drops it sharply
 *   (pops), which SPARC does not see.
 * scenario(rig, opts) -> measurements of the gait over a speed ramp (accelerate, cruise, brake): contact drift per
 *   stance pivot, ground penetration, the largest one-frame jump of an ankle beyond what the body's speed explains (pops),
 *   IK misses, the vertical smoothness of the pelvis (SPARC / LDLJ per stride). opts.ground (cm -> cm, y down, null =
 *   no ground) puts the walk on uneven ground: the physics stands on the highest ground under its box (as a platformer
 *   body does), the gait gets the ground query; penetration (the shorter of the vertical and the horizontal depth) and
 *   hover (a planted pivot above the ground) are measured against that ground.
 * TERRAINS: synthetic ground profiles (not any one level) for the terrain checks - steps up and down, slopes, bumps,
 *   gaps.
 */
(function actorQualityModule(Rock) {
  'use strict';
  const { V } = Rock.actor.math;

  function sparc(speed, dt, fc, thr) {
    fc = fc || 20; thr = thr || 0.05;
    let n = 1; while (n < speed.length * 4) n <<= 1;
    const re = new Float64Array(n), im = new Float64Array(n);
    for (let i = 0; i < speed.length; i++) re[i] = speed[i];
    // radix-2 FFT
    for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
    for (let len = 2; len <= n; len <<= 1) {
      const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
      for (let i = 0; i < n; i += len) { let cr = 1, ci = 0;
        for (let k = 0; k < len / 2; k++) { const ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
          re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } }
    }
    const df = 1 / (n * dt), kmax = Math.min(n / 2, Math.floor(fc / df)), M0 = Math.hypot(re[0], im[0]) || 1;
    const mag = []; for (let k = 0; k <= kmax; k++) mag.push(Math.hypot(re[k], im[k]) / M0);
    let last = 0; for (let k = 0; k <= kmax; k++) if (mag[k] >= thr) last = k;
    let s = 0; for (let k = 1; k <= last; k++) s -= Math.hypot(df / (last * df || 1), mag[k] - mag[k - 1]);
    return s;
  }
  function ldlj(speed, dt) {
    const n = speed.length, T = n * dt;
    let vp = 0; for (const v of speed) vp = Math.max(vp, Math.abs(v));
    if (n < 5 || vp < 1e-9) return 0;
    let J = 0; for (let i = 1; i < n - 1; i++) { const a2 = (speed[i + 1] - 2 * speed[i] + speed[i - 1]) / (dt * dt); J += a2 * a2 * dt; }
    return -Math.log(Math.max(1e-12, T * T * T / (vp * vp) * J));
  }

  // the gait over a speed ramp: accelerate from v0 to v1, cruise, brake back (m/s, m/s^2, s), 120 Hz
  function scenario(rig, opts) {
    opts = opts || {};
    const R = Rock.actor.rig, M = Rock.actor.motion, S = rig.S, dt = 1 / 120, fo = { cheat: { pelvis: 10, chest: 20, head: 25 } };
    const v0 = opts.v0 != null ? opts.v0 : 0.3, v1 = opts.v1 != null ? opts.v1 : 8, acc = opts.acc || 6, cruise = opts.cruise != null ? opts.cruise : 1;
    const st = {}, gcm = opts.ground, gr = gcm ? xu => { const g = gcm(xu / S); return g == null ? null : g * S; } : null;
    const boxY = xu => { let m = Infinity; for (let d = -9; d <= 9; d += 0.5) { const g = gr(xu + d); if (g != null) m = Math.min(m, g); } return m === Infinity ? 0 : m; };
    const below = pt => gr ? gr(pt[0]) : 0;
    // penetration depth of a point: the vertical depth, or the horizontal distance to where the ground is below the
    // point if that is shorter (a point grazing the corner of a step is not 'deep')
    const depth = pt => { const g = below(pt); if (g == null || pt[1] <= g) return g == null ? 0 : pt[1] - g; const dv = pt[1] - g;
      for (let d = 0.25 * S; d < dv; d += 0.25 * S) for (const sx of [-1, 1]) { const h = gr ? gr(pt[0] + sx * d) : 0; if (h == null || h >= pt[1]) return d; }
      return dv; };
    let x = 0, v = v0, phase = 'acc', tc = 0, prev = null;
    const out = { drift: 0, penetration: 0, hover: 0, pop: 0, popAt: 0, ikMiss: 0, frames: 0, vy: [] };
    const piv = { R: null, L: null };
    for (let i = 0; i < 120 * 12; i++) {
      if (phase === 'acc') { v = Math.min(v1, v + acc * dt); if (v >= v1) phase = 'cruise'; }
      else if (phase === 'cruise') { tc += dt; if (tc >= cruise) phase = 'brake'; }
      else if (phase === 'brake') { v = Math.max(v0, v - acc * dt); if (v <= v0) phase = 'end'; }
      else break;
      const vu = v * 100 * S; x += vu * dt;
      const inp = gr ? { x, y: boxY(x), ground: gr } : { x, y: 0 };
      const pose = M.gait(rig, st, Object.assign(inp, { vx: vu, dt, yaw: 0, cheat: fo.cheat }, opts.input)), r = R.fk(rig, pose, fo);
      out.frames++;
      for (const s of ['R', 'L']) {
        const f = st.feet[s], key = f.stance ? f.pivot : null, pt = key === 'heel' ? r.points['heel_' + s] : key === 'tip' ? r.points['tip_' + s] : r.points['ball_' + s];
        if (f.stance) {
          if (!piv[s] || piv[s].key !== key) piv[s] = { key, p: pt.slice() };
          else out.drift = Math.max(out.drift, V.len(V.sub(pt, piv[s].p)) / S);
          const g = below(pt); if (g != null) out.hover = Math.max(out.hover, (g - pt[1]) / S);
        } else piv[s] = null;
        for (const k of ['heel_', 'ball_', 'tip_']) out.penetration = Math.max(out.penetration, depth(r.points[k + s]) / S);
        if (f.ankle) out.ikMiss = Math.max(out.ikMiss, V.len(V.sub(r.by['shank_' + s].e, f.ankle)) / S);
        // pops: an ankle that moves more in one frame than the body's speed plus a swing allowance (4 x the speed) explains
        if (prev) { const d = V.len(V.sub(r.by['shank_' + s].e, prev[s])) / S, allow = 5 * v * 100 * dt + 1; if (d - allow > out.pop) { out.pop = d - allow; out.popAt = i * dt; } }
      }
      out.vy.push(prev ? (r.by.pelvis.p[1] - prev.py) / S / dt : 0);
      prev = { R: r.by.shank_R.e.slice(), L: r.by.shank_L.e.slice(), py: r.by.pelvis.p[1] };
    }
    const vs = out.vy.slice(1).map(Math.abs);
    out.pelvisLDLJ = ldlj(out.vy.slice(1), dt); out.pelvisSPARC = sparc(vs, dt, 20);
    delete out.vy;
    return out;
  }

  Rock.actor = Rock.actor || {};
  // synthetic ground profiles in cm (x -> y, y down, 0 = the start level; null = a gap), irregular so no stride fits them
  const TERRAINS = {
    flat: () => 0,
    steps: (() => { const h = [0, -10, -30, -15, 10, 0, -20, -5, 15, 5, -12, 0]; return x => h[Math.floor(Math.max(0, x) / 137) % h.length]; })(),
    slopes: (() => { const a = [0, 10, 20, -20, -10, 25, -25, 15, 0]; const seg = 180; return x => { let y = 0, i = 0, xx = Math.max(0, x);
      for (; xx > seg; xx -= seg, i++) y -= Math.tan(a[i % a.length] * Math.PI / 180) * seg; return y - Math.tan(a[i % a.length] * Math.PI / 180) * xx; }; })(),
    bumps: x => 2.5 * Math.sin(x / 23) + 1.5 * Math.sin(x / 7.3 + 1) - 4,
    gaps: x => { const m = ((x % 113) + 113) % 113; return m > 95 ? null : 0; }
  };

  Rock.actor.quality = { sparc, ldlj, scenario, TERRAINS };
  (Rock.modules = Rock.modules || {}).actorQuality = actorQualityModule;
})(globalThis.Rock = globalThis.Rock || {});
