// Canvas helpers for the flat, illustrated games. Shapes are written as SVG path strings.
const cache = new Map();
export const P = d => { let p = cache.get(d); if (!p) { p = new Path2D(d); cache.set(d, p); } return p; };
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, q) => a + (b - a) * q;
export const ease = q => 1 - (1 - clamp(q, 0, 1)) ** 3, hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const ROT = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 };

export function pen(g) {
  const p = {
    g,
    fill(d, c, a) { if (a !== undefined) { g.save(); g.globalAlpha *= a; } g.fillStyle = c; g.fill(typeof d === 'string' ? P(d) : d); if (a !== undefined) g.restore(); },
    line(d, c, w, a) { if (a !== undefined) { g.save(); g.globalAlpha *= a; } g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(typeof d === 'string' ? P(d) : d); if (a !== undefined) g.restore(); },
    both(d, c, edge, w) { p.fill(d, c); p.line(d, edge, w); },
    rect(x, y, w, h, c, r = 0, edge, ew) { g.beginPath(); r ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); if (c) { g.fillStyle = c; g.fill(); } if (edge) { g.strokeStyle = edge; g.lineWidth = ew; g.lineJoin = 'round'; g.stroke(); } },
    oval(x, y, rx, ry, c, edge, ew) { g.beginPath(); g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, 7); if (c) { g.fillStyle = c; g.fill(); } if (edge) { g.strokeStyle = edge; g.lineWidth = ew; g.stroke(); } },
    dot(x, y, r, c, edge, ew) { p.oval(x, y, r, r, c, edge, ew); },
    poly(pts, c) { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fillStyle = c; g.fill(); },
    stroke(c, w, build) { g.beginPath(); build(g); g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(); },
    at(x, y, draw, rot = 0, sx = 1, sy = sx) { g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (sx !== 1 || sy !== 1) g.scale(sx, sy); draw(); g.restore(); },
    fade(a, draw) { g.save(); g.globalAlpha *= clamp(a, 0, 1); draw(); g.restore(); },
  };
  return p;
}

/** Sizes a canvas to the window and gives back a pen. */
export function stage(canvas) {
  const g = canvas.getContext('2d'), s = { g, pen: pen(g), w: 1, h: 1, dpr: 1, most: 2, area: { x: 0, y: 0, w: 1, h: 1 }, open: null,
    frame(w, h, area, open) { s.w = w; s.h = h; s.dpr = Math.min(s.most, devicePixelRatio || 1); const W = Math.round(w * s.dpr), H = Math.round(h * s.dpr); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } s.area = area; s.open = open; },
    start(shake = 0, t = 0) { g.setTransform(s.dpr, 0, 0, s.dpr, 0, 0); g.globalAlpha = 1; if (shake) g.translate(Math.sin(t * 71) * shake, Math.sin(t * 93) * shake * 0.7); },
    slowdown() { s.most = s.most > 1.5 ? 1.5 : 1; } };
  return s;
}

/** Little flying pieces: confetti, splashes, flour, sparks. Positions are in screen pixels. */
export function bits(max = 220) {
  const all = []; return {
    toss(n, x, y, colors, speed, o = {}) { for (let i = 0; i < n; i++) { const a = o.dir === undefined ? Math.random() * 6.283 : o.dir + (Math.random() - .5) * (o.spread ?? 1), v = speed * (.35 + Math.random() * .75); all.push({ x: x + (Math.random() - .5) * (o.wide || 0), y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.lift || 0), g: o.g ?? 900, life: (o.life || 1) * (.7 + Math.random() * .6), age: 0, r: (o.r || 5) * (.6 + Math.random() * .8), c: colors[i % colors.length], turn: Math.random() * 6, spin: (Math.random() - .5) * 14, shape: o.shape || 'dot', drag: o.drag ?? 1.2 }); } while (all.length > max) all.shift(); },
    step(dt) { for (let i = all.length - 1; i >= 0; i--) { const b = all[i]; b.age += dt; if (b.age > b.life) { all.splice(i, 1); continue; } const d = Math.exp(-dt * b.drag); b.vx *= d; b.vy = b.vy * d + b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.turn += b.spin * dt; } },
    draw(p) { const g = p.g; for (const b of all) { g.globalAlpha = clamp((b.life - b.age) * 4, 0, 1); if (b.shape === 'dot') p.dot(b.x, b.y, b.r, b.c); else if (b.shape === 'puff') p.dot(b.x, b.y, b.r * (1 + b.age * 2), b.c); else p.at(b.x, b.y, () => { g.fillStyle = b.c; g.fillRect(-b.r, -b.r * .6, b.r * 2, b.r * 1.2); }, b.turn); } g.globalAlpha = 1; },
    clear() { all.length = 0; },
  };
}
