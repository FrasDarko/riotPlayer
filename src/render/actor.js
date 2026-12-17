/*
 * render/actor.js - Canvas2D drawing of the projected player (Rock.actor.project): phase 1's debug look, shaded
 * capsules (docs/animation/PLAN.md, open decision 7). Draws in the coordinates of the projection (world units); the
 * caller sets the canvas transform.
 *
 * Shading: every capsule gets a gradient across its screen axis, lit on the side facing the scene's light (its x, y
 * components), and the parts on the far side of the body are darker (far = larger z than the pelvis), so near and far
 * limbs read apart in the side view. The head shows where she looks: face and eyes are drawn only on the side facing
 * the viewer.
 * Part types: capsule, hulls (convex pieces, one outline), polys, profile, head (hers), shape (layers of rings filled as
 * one path each, evenodd for holes: the Crawler's gears), orb (a glowing sphere: its drawn ellipse c, rx, ry, ang; the
 * light it adds round it, before it and, softly, over everything after it; energy arcs inside it; p.glow its brightness).
 *
 * API (Rock.render.actor): draw(ctx, proj, opts)   opts = { light: [lx, ly, lz], palette, outline (world units),
 *   debug: { joints, order, com } }; PALETTE
 */
(function renderActorModule(Rock) {
  'use strict';
  // clothes: a sleeveless top, cargo trousers, trainers with light soles; hair: a red mohawk, the shaved sides as stubble
  const PALETTE = { skin: '#c98d6a', top: '#33414f', pants: '#4a4a36', shoe: '#3a2c24', sole: '#d8d1c2', hair: '#6e4a3a', mohawk: '#cf2a1f', bat: '#c79c63',
    glass: '#5f8f57', rag: '#d9cfb0', eye: '#1a1410', outline: 'rgba(18,12,8,0.75)' };
  const rgbCache = {};
  const rgb = h => rgbCache[h] || (rgbCache[h] = [1, 3, 5].map(o => parseInt(h.slice(o, o + 2), 16)));
  const shade = (h, k) => { const c = rgb(h); return 'rgb(' + c.map(v => Math.max(0, Math.min(255, Math.round(v * k)))).join(',') + ')'; };

  function draw(ctx, proj, opts) {
    opts = opts || {};
    const pal = Object.assign({}, PALETTE, opts.palette), L = opts.light || [-0.4, -0.85, 0.37], S = proj.S;
    const ll = Math.hypot(L[0], L[1]) || 1, lx = L[0] / ll, ly = L[1] / ll, ow = opts.outline != null ? opts.outline : 0.3;
    const depthK = p => { const d = (p.zm - proj.zRef) / (14 * S); return 1 - 0.2 * Math.max(0, Math.min(1, d)) + 0.04 * Math.max(0, Math.min(1, -d)); };
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = pal.outline; ctx.lineWidth = ow;
    const fillLit = (col, k, ax, ay, bx, by, r) => {
      // gradient across the axis a -> b, lit edge toward the light
      let nx = -(by - ay), ny = bx - ax;
      const nl = Math.hypot(nx, ny);
      if (nl < 1e-6) { nx = lx; ny = ly; } else { nx /= nl; ny /= nl; if (nx * lx + ny * ly < 0) { nx = -nx; ny = -ny; } }
      const mx = (ax + bx) / 2, my = (ay + by) / 2, g = ctx.createLinearGradient(mx + nx * r, my + ny * r, mx - nx * r, my - ny * r);
      g.addColorStop(0, shade(col, 1.18 * k)); g.addColorStop(0.45, shade(col, 0.98 * k)); g.addColorStop(1, shade(col, 0.66 * k));
      return g;
    };
    const capsule = (a, b, ra, rb) => {
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      ctx.beginPath();
      ctx.arc(a[0], a[1], ra, ang + Math.PI / 2, ang + Math.PI * 1.5);
      ctx.arc(b[0], b[1], rb, ang - Math.PI / 2, ang + Math.PI / 2);
      ctx.closePath();
    };
    for (const p of proj.parts) {
      const k = depthK(p), col = pal[p.col] || '#888';
      if (p.type === 'capsule') {
        capsule(p.a, p.b, p.ra, p.rb);
        ctx.fillStyle = fillLit(col, k, p.a[0], p.a[1], p.b[0], p.b[1], Math.max(p.ra, p.rb));
        ctx.fill(); ctx.stroke();
      } else if (p.type === 'hulls') {
        // one silhouette: outline all hulls first, then fill them (no seams between the sections)
        ctx.beginPath();
        for (const poly of p.polys) { ctx.moveTo(poly[0][0], poly[0][1]); for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]); ctx.closePath(); }
        ctx.stroke();
        p.polys.forEach((poly, i) => {
          ctx.beginPath(); ctx.moveTo(poly[0][0], poly[0][1]); for (let q = 1; q < poly.length; q++) ctx.lineTo(poly[q][0], poly[q][1]); ctx.closePath();
          ctx.fillStyle = fillLit(pal[p.cols[i]], k, p.a[0], p.a[1], p.b[0], p.b[1], p.gr || 12 * S); ctx.fill();
        });
      } else if (p.type === 'polys') {   // separate convex pieces in one colour (the mohawk's spikes)
        ctx.fillStyle = fillLit(col, k, p.a[0], p.a[1], p.b[0], p.b[1], p.gr || 3 * S);
        for (const poly of p.polys) { ctx.beginPath(); ctx.moveTo(poly[0][0], poly[0][1]); for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      } else if (p.type === 'profile') {
        const sm = p.samples.map(([c, r]) => [proj.P(c), r]), a = sm[0][0], b = sm[sm.length - 1][0];
        let nx = -(b[1] - a[1]), ny = b[0] - a[0];
        const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
        ctx.beginPath();
        sm.forEach(([c, r], i) => { const x = c[0] + nx * r, y = c[1] + ny * r; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
        for (let i = sm.length - 1; i >= 0; i--) { const [c, r] = sm[i]; ctx.lineTo(c[0] - nx * r, c[1] - ny * r); }
        ctx.closePath();
        ctx.fillStyle = fillLit(col, k, a[0], a[1], b[0], b[1], Math.max(p.ra, p.rb));
        ctx.fill(); ctx.stroke();
      } else if (p.type === 'shape') {
        // layers of rings, each filled as one path (evenodd: holes - a gear's rim round its spokes) and outlined
        for (const Ly of p.layers) {
          ctx.beginPath();
          for (const ring of Ly.rings) { ctx.moveTo(ring[0][0], ring[0][1]); for (let i = 1; i < ring.length; i++) ctx.lineTo(ring[i][0], ring[i][1]); ctx.closePath(); }
          ctx.fillStyle = fillLit(pal[Ly.col] || col, k, p.a[0], p.a[1], p.b[0], p.b[1], p.gr || p.ra);
          ctx.fill(Ly.evenodd ? 'evenodd' : 'nonzero'); ctx.stroke();
        }
      } else if (p.type === 'orb') {
        // a glowing sphere (its drawn outline: the ellipse c, rx, ry, ang - Rock.actor.project's sphere): its light on what
        // lies behind it (added), the body hot at its heart, the energy inside it (rings added, clipped to it, the far
        // halves dimmer), a gloss toward the light; p.glow: its brightness (1 at rest)
        const g = p.glow != null ? p.glow : 1, c = p.c, base = ctx.getTransform(), an = p.ang || 0;
        ctx.translate(c[0], c[1]); ctx.rotate(an); ctx.scale(1, p.ry / p.rx);
        // (the light's way in the ellipse's own frame)
        const llx = lx * Math.cos(an) + ly * Math.sin(an), lly = -lx * Math.sin(an) + ly * Math.cos(an);
        const r = p.rx, halo = (r0, r1, al) => { const h = ctx.createRadialGradient(0, 0, r0, 0, 0, r1), cc = rgb(pal[p.col]);
          h.addColorStop(0, 'rgba(' + cc.join(',') + ',' + al + ')'); h.addColorStop(1, 'rgba(' + cc.join(',') + ',0)');
          ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = h; ctx.beginPath(); ctx.arc(0, 0, r1, 0, Math.PI * 2); ctx.fill();
          ctx.globalCompositeOperation = 'source-over'; };
        halo(0.85 * r, 1.8 * r, Math.min(0.45, 0.3 * g));
        const body = ctx.createRadialGradient(0.14 * r * llx, 0.14 * r * lly, 0, 0, 0, r);
        body.addColorStop(0, shade(pal[p.hot], Math.min(1.1, 0.9 + 0.1 * g))); body.addColorStop(0.3, shade(pal[p.col], 0.95 + 0.3 * g));
        body.addColorStop(0.78, shade(pal[p.col], 0.6 + 0.2 * g)); body.addColorStop(1, shade(pal[p.deep], 0.8 + 0.2 * g));
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = body; ctx.fill();
        ctx.save(); ctx.clip(); ctx.setTransform(base);
        ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = shade(pal[p.hot], 1);
        for (const a of p.arcs || []) {
          ctx.globalAlpha = Math.min(1, a.a * g); ctx.lineWidth = a.w;
          ctx.beginPath(); a.pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke();
        }
        ctx.restore();
        // (the gloss: toward the scene's light)
        const gl = ctx.createRadialGradient(0.42 * r * llx, 0.42 * r * lly, 0, 0.42 * r * llx, 0.42 * r * lly, 0.38 * r);
        gl.addColorStop(0, 'rgba(255,255,255,0.55)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = gl; ctx.fill();
        ctx.strokeStyle = shade(pal[p.deep], 0.7); ctx.stroke();
        ctx.setTransform(base); ctx.strokeStyle = pal.outline;
      } else if (p.type === 'head') {
        // skin silhouette (outline), then hair and face in the order of where she looks
        const c = proj.P(p.c3), fwd = Rock.actor.math.Q.rotate(p.R, [1, 0, 0]), rr = p.ra;
        const facing = fwd[0] * proj.toViewer[0] + fwd[1] * proj.toViewer[1] + fwd[2] * proj.toViewer[2];
        const poly = (pts, fill) => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } };
        const skin = fillLit(pal.skin, k, c[0], c[1] - 1, c[0], c[1] + 1, rr), hairF = fillLit(pal.hair, k, c[0], c[1] - 1, c[0], c[1] + 1, rr);
        poly(p.skin, skin); ctx.stroke();
        if (facing > -0.2) { poly(p.hair, hairF); poly(p.face, skin); } else { poly(p.face, skin); poly(p.hair, hairF); }
        for (const e of p.eyes) {
          const v = e.n[0] * proj.toViewer[0] + e.n[1] * proj.toViewer[1] + e.n[2] * proj.toViewer[2];
          if (v <= 0.05) continue;
          const q = proj.P(e.p);
          ctx.beginPath(); ctx.arc(q[0], q[1], 1.1 * S * Math.min(1, 0.4 + v), 0, Math.PI * 2); ctx.fillStyle = pal.eye; ctx.fill();
        }
      }
    }
    // (a glowing part's light over everything in front of it too: added, softly)
    for (const p of proj.parts) {
      if (p.type !== 'orb') continue;
      const g = p.glow != null ? p.glow : 1, cc = rgb(pal[p.col]), r1 = 2.4 * p.rx, h = ctx.createRadialGradient(p.c[0], p.c[1], 0.6 * p.rx, p.c[0], p.c[1], r1);
      h.addColorStop(0, 'rgba(' + cc.join(',') + ',' + Math.min(0.24, 0.12 * g) + ')'); h.addColorStop(1, 'rgba(' + cc.join(',') + ',0)');
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = h; ctx.beginPath(); ctx.arc(p.c[0], p.c[1], r1, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    const dbg = opts.debug || {};
    if (dbg.joints && proj.bones2d) {
      ctx.fillStyle = '#ffde59';
      for (const b of proj.bones2d) { ctx.beginPath(); ctx.arc(b.a[0], b.a[1], 0.5 * S * 2, 0, Math.PI * 2); ctx.fill(); }
    }
    if (dbg.com && proj.com) {
      const c = proj.com, r = 2.5 * S;
      ctx.strokeStyle = '#ff3b3b'; ctx.lineWidth = ow * 1.5;
      ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, Math.PI * 2); ctx.moveTo(c[0] - r * 1.6, c[1]); ctx.lineTo(c[0] + r * 1.6, c[1]); ctx.moveTo(c[0], c[1] - r * 1.6); ctx.lineTo(c[0], c[1] + r * 1.6); ctx.stroke();
    }
    if (dbg.order) {
      ctx.fillStyle = '#fff'; ctx.font = (3 * S * 4) + 'px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      proj.parts.forEach((p, i) => { ctx.fillText(String(i), (p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2); });
    }
    ctx.restore();
  }

  Rock.render = Rock.render || {};
  Rock.render.actor = { draw, PALETTE };
})(globalThis.Rock = globalThis.Rock || {});
