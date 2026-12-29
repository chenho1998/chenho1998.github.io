import { clamp, mix } from '../engine/pen.js';
import { HUE, kit, finishes, buildLion, buildLettuce, poleTop, tiledRoof, lantern, clouds } from './models.js';
import { people, lively, ACT } from './people.js';
import { panorama } from './panorama.js';
import { places } from './places.js';
import { buildLowLion } from './low-lion.js';
/* ---------- the 3D festival: places the models from models.js and moves them. One metre = one unit ----------
   A lantern-lit stage set against the illustrated night festival. */
// Where the lion stands in the free part of the window, and how big one metre is there.
function boxFor(w, h, a, open) {
  const wide = w > 820 || open === 'menu' && a.w < w, cx = a.x + a.w / 2;
  if (open === 'stage') { const ppm = Math.min(a.w / (w > 820 ? 5.5 : 4.9), (a.h - 70) / 2.75, (a.h - 14) / 3.5, h * .24, 170), tag = clamp(ppm * .76, 58, 92); const top = a.y + (a.h - 2.9 * ppm - tag) / 2; return { cx, cy: top + 1.12 * ppm, ppm, foot: top + 2.9 * ppm + tag }; }   // three lions, and room for their names
  if (open && wide) return open === 'menu' ? { cx, cy: h * .55, ppm: Math.min(h * .3, a.w * .3) } : { cx, cy: h * .5, ppm: Math.min(120, h * .15) };
  if (open === 'menu') return { cx, cy: Math.max(a.y + 40, a.y + a.h / 2 + 8), ppm: clamp(a.h / 2.05, 62, 170) };
  if (open) return { cx, cy: Math.max(90, a.h * .52), ppm: clamp(a.h / 3.6, 46, 85) };
  return { cx, cy: a.y + a.h * .443, ppm: clamp(Math.min(a.w / 3.52, a.h / 2.94), 30, 252) };
}
// The hour of the player's own clock sets the light. sky: top, middle, horizon. sun: colour and strength. air: light from above and below, and strength. hill: the painted hills. cloud: colour.
// town: what everything behind the lion is dyed with, so by night only the lion stays bright. disc: sun or moon (how solid, how high, colour). lamp: how much the lanterns glow. stars: how many of them show
const HOURS = {
  dawn: { sky: [0x6f9ba8, 0xb9c4b4, 0xf0cfa8], sun: [0xffdcae, 2.4], air: [0xdadfdc, 0xa88a6c, 1.35], hill: 0x5f8480, cloud: 0xd9cbb6, town: 0xf2e2d2, water: 0x5d8c86, disc: [.9, 15, 0xffeec2], lamp: .35, stars: 0 },
  day: { sky: [0x6aa0b0, 0xaac8c4, 0xe9e2c9], sun: [0xfff0d4, 2.55], air: [0xdce8ea, 0xa88f70, 1.45], hill: 0x5a817f, cloud: 0xcfd6cd, town: 0xffffff, water: 0x4f8d88, disc: [.55, 27, 0xfff6dc], lamp: 0, stars: 0 },
  dusk: { sky: [0x47717f, 0xc49c7c, 0xf0ab6c], sun: [0xffcf9e, 2.35], air: [0xdccbbc, 0x8f7059, 1.3], hill: 0x6b6152, cloud: 0xb3a39c, town: 0xe6cdb8, water: 0x7f7258, disc: [.95, 11, 0xffd08a], lamp: .75, stars: 0 },
  night: { sky: [0x0c1724, 0x1c3246, 0x455d6c], sun: [0xf5ecd6, 2.15], air: [0xa3b4c6, 0x64594e, 1.15], hill: 0x1b3244, cloud: 0x5f7689, town: 0x6e8094, water: 0x16324a, disc: [1, 20, 0xffffff], lamp: 1, stars: 1 },
}, CLOCK = [[0, 'night'], [5.2, 'night'], [6.6, 'dawn'], [8.4, 'day'], [16.2, 'day'], [18.2, 'dusk'], [19.6, 'night'], [24, 'night']];
/** The hour now, 0 to 24. ?hour=20 in the address sets it by hand, for tests and pictures. */
const hourNow = () => { const by = parseFloat(new URLSearchParams(location.search).get('hour')), d = new Date(); return by >= 0 && by <= 24 ? by : d.getHours() + d.getMinutes() / 60; };
// One place for each chapter. up: height of the poles. follow: how much of the climb the scenery makes with the lion. disc: sun or moon (across, size). air: the colours of this height, and how strongly they show by day and by night
const FLOORS = [
  { up: 1.1, tilt: 15, follow: 0, disc: [0, 0] },                                                            // the courtyard
  { up: 10.5, tilt: 14, follow: .5, disc: [9, 7] },                                                          // over the rooftops
  { up: 19, tilt: 9, follow: .8, disc: [-13, 7], air: [[0x6d9f9c, 0xadc4b0, 0xe6dcba], .5, .1] },            // the lantern river
  { up: 30, tilt: 8, follow: .86, disc: [15, 9], air: [[0x3f86a4, 0x8abccb, 0xdce6dc], .75, .15] },          // the stone peaks, over the clouds
  { up: 41, tilt: 6, follow: .94, disc: [0, 31], air: [[0x12333f, 0x2b5c66, 0x86a59d], .92, .3] },           // the moon
  { up: 30, tilt: 11, follow: .9, disc: [0, 44], air: [[0x2f6f68, 0x7aa58c, 0xecd08e], .8, .12] },           // the golden stairs
], GOLD = FLOORS.length - 1;
// Past round 25 the moon stays, but every five rounds the sky behind it changes, and the moon comes nearer
const BEYOND = [[0x35201a, 0x7d4a30, 0xd59a5e], [0x0f3b33, 0x2f6d58, 0x9dbb8a], [0x142c48, 0x37658a, 0xb4c6c0], [0x3a1a1c, 0x8a3b2c, 0xd8a86a], [0x232a2c, 0x56666a, 0xb9bdb0]];

// How far the Luxury picture goes on this device. 3: everything. 2: no light shafts, fewer pixels. 1: fewer pixels and hairs, no shadows. 0: no film at all, for computers without a graphics card.
const DPR = [1, 1.2, 1.75, 2], DOTS = [1.4e6, 1.8e6, 2.6e6, 4.2e6], FOV = 50;

export async function buildWorld({ canvas, calm, Sound, luxury = true, film = '' }) {
  const T = await import('../vendor/three.module.min.js');
  const quality = { dpr: 2, fur: 1 }, gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  gl.toneMapping = T.NeutralToneMapping; gl.toneMappingExposure = 1; gl.shadowMap.enabled = luxury; gl.shadowMap.type = T.PCFShadowMap;
  const card = (() => { const g = gl.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); })(), asked = parseInt(new URLSearchParams(location.search).get('film'));
  const best = asked >= 0 && asked <= 3 ? asked : /swiftshader|llvmpipe|software|basic render/i.test(card) ? 0 : matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4 ? navigator.deviceMemory <= 3 || /CrOS/.test(navigator.userAgent) ? 1 : 2 : 3; let tier = typeof film === 'number' && !(asked >= 0) ? Math.min(best, Math.max(0, film)) : best, rich = null;   // ?film=0 to 3 sets it by hand, for tests and pictures
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 1, 0.1, 400);
  scene.fog = new T.Fog(0xeadfc4, 14, 92);
  const hemi = new T.HemisphereLight(), key = new T.DirectionalLight(), back = new T.DirectionalLight(0xfff0d8, 1.1);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 30 }); key.shadow.bias = -0.0015; key.shadow.normalBias = 0.03;
  scene.add(hemi, key, key.target, back, back.target);

  const model = kit(T), F = finishes(T, gl), { clay, matte, glow } = F, { BALL, PUFF, BEAD, BOX, REED, TUBE, CONE, sphere, P, under, bake, turned } = model; scene.environment = F.env; scene.environmentIntensity = luxury ? .78 : .5;
  const ROOF = (() => { const g = new T.LatheGeometry([[1.03, .14], [.92, .02], [.68, .12], [.44, .34], [.26, .62], [.17, .84], [0, .86]].map(p => new T.Vector2(...p)), 4, Math.PI / 4).toNonIndexed(); g.computeVertexNormals(); return g; })();
  const mesh = (parts, mat = clay, shade = false) => { const o = new T.Mesh(bake(parts), mat); o.castShadow = shade; return o; };
  const many = (geo, mat, n) => { const o = new T.InstancedMesh(geo, mat, n); o.frustumCulled = false; scene.add(o); return o; };
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), A = new T.Vector3(), B = new T.Vector3(), K = new T.Color();
  const put = (o, i, x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => o.setMatrixAt(i, M.compose(A.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), B.set(sx, sy, sz)));
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(20268);   // same festival every time


  /* sky */
  const sky = new T.Mesh(new T.SphereGeometry(300, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, c: { value: new T.Color() } },
    vertexShader: 'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 a,b,c; varying vec3 v; void main(){ float y=normalize(v).y; vec3 k=mix(c,b,smoothstep(-.01,.16,y)); gl_FragColor=vec4(mix(k,a,smoothstep(.14,.5,y)),1.);\n#include <colorspace_fragment>\n}' }));
  sky.renderOrder = -2; scene.add(sky);
  const moon = new T.Mesh(new T.CircleGeometry(1, 64), new T.MeshBasicMaterial({ transparent: true, fog: false, depthWrite: false })), moonArt = {}; moon.renderOrder = -1; scene.add(moon);
  { const c = document.createElement('canvas'); c.width = c.height = 512; const k = c.getContext('2d'), g = k.createRadialGradient(200, 190, 40, 256, 256, 262); g.addColorStop(0, '#fffbe6'); g.addColorStop(.6, '#ffeebb'); g.addColorStop(1, '#eec98a'); k.fillStyle = g; k.fillRect(0, 0, 512, 512); k.filter = 'blur(9px)'; for (const [x, y, w, h, a] of [[170, 160, 62, 48, .32], [235, 125, 40, 30, .26], [330, 285, 74, 52, .26], [230, 370, 52, 36, .24], [120, 290, 34, 46, .22], [370, 170, 30, 26, .2], [300, 210, 30, 22, .16]]) { k.fillStyle = `rgba(196,150,96,${a})`; k.beginPath(); k.ellipse(x, y, w, h, .4, 0, 7); k.fill(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; moonArt.moon = t; }
  const starry = new T.BufferGeometry(); { const p = []; for (let i = 0; i < 150; i++) { const a = -Math.PI * rnd(), y = .1 + rnd() * .8, k = Math.sqrt(1 - y * y); p.push(Math.cos(a) * k * 250, y * 250, Math.sin(a) * k * 250); } starry.setAttribute('position', new T.Float32BufferAttribute(p, 3)); } const stars = new T.Points(starry, new T.PointsMaterial({ color: 0xe9e4cf, size: 2.2, sizeAttenuation: false, transparent: true, opacity: .7, fog: false, depthWrite: false })); stars.renderOrder = -1; scene.add(stars);
  /* hills, like an ink painting: three ridges, each darker at the top and lost in mist below */
  const mist = { value: new T.Color() }, ink = { value: new T.Color() }, ridges = (rows, shape) => { const hills = new T.Group(); rows.forEach(([far, tall, seed, dark]) => {
    const peak = a => tall * (shape(a, seed) + .035 * Math.sin(a * 37 + seed) + .02 * Math.sin(a * 91));
    const g = model.sheet(320, 10, (u, v) => { const a = u * 6.283; return [Math.cos(a) * far, peak(a) * v, Math.sin(a) * far, v]; }), o = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, depthWrite: true, uniforms: { mist, ink, dark: { value: dark } }, vertexShader: 'attribute float tone; varying float v; varying vec3 w; void main(){ v=tone; w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform vec3 mist,ink; uniform float dark; varying float v; varying vec3 w; float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } void main(){ vec2 q=vec2(atan(w.z,w.x)*46.,w.y*.32); float wash=n(q)*.6+n(q*vec2(3.1,1.7))*.4; gl_FragColor=vec4(mix(mist,ink,dark*smoothstep(.12,1.,v)*(.62+.6*wash)),1.);\n#include <colorspace_fragment>\n}' })); o.renderOrder = -1; hills.add(o); }); return hills; };
  const hills = ridges([[74, 15, 1, .5], [104, 27, 2.3, .33], [140, 43, 4.1, .2]], (a, seed) => { let y = .16; for (let i = 0; i < 11; i++) { const at = Math.sin(seed * 9.1 + i * 78.2) * .5 + i * .571 + .1, w = .1 + .085 * Math.abs(Math.sin(seed + i * 3.7)), h = .38 + .62 * Math.abs(Math.sin(seed * 2 + i * 1.9)); let d = Math.abs(a - at); d = Math.abs(Math.min(d, 6.283 - d)); y = Math.max(y, h * Math.exp(-((d / w) ** 2.6))); } return y; }); scene.add(hills);

  /* town: temple, shophouses, pagodas, far city, hills. One mesh. */
  const OLD = { green: 1, slate: 2, brick: 3, jade: 4, stone: 0xb3aa96, plaster: 0xcdbf9f, wood: 0x6b3a28, column: 0xa03c28, brass: 0xb98f49, dark: 0x3d2a22, rail: 0x5f7d73 };   // chalky colours for the town
  const plain = (w, d, h, c, y, x = 0, z = 0) => P(ROOF, c, x, y, z, [w / 1.44, h, d / 1.44]), TILES = new Map([[OLD.green, [0x33483f, 0x7c917d]], [OLD.slate, [0x45433e, 0x968d7d]], [OLD.brick, [0x6d3e2b, 0xb67a5c]], [OLD.jade, [0x24504e, 0x7fae9f]]]), fine = tiledRoof(model, 14, .4, 7), coarse = tiledRoof(model, 5, .12, 3);
  const roof = (w, d, h, c, y, x = 0, z = 0) => under((w > 9 ? fine : coarse)(...TILES.get(c)), x, y, z, 0, [w / 1.44, h, d / 1.44]);
  const temple = [P(BOX, OLD.stone, 0, .3, 0, [15, .6, 8]), P(BOX, OLD.plaster, 0, .75, 0, [13.6, .4, 7]), P(BOX, OLD.stone, 0, .3, 4.6, [5, .6, 1.4]), P(BOX, OLD.wood, 0, 2.7, -.8, [11, 3.6, 4]), P(BOX, OLD.dark, 0, 2.3, 1.25, [2.6, 2.8, .1]), P(BOX, OLD.brass, 0, 2.3, 1.2, [3, 3.1, .1]),
    ...[-5.4, -3.2, 3.2, 5.4, -1.9, 1.9].map(x => P(TUBE, OLD.column, x, 2.7, 2.7, [.27, 3.6, .27])), ...[-5.4, -3.2, 3.2, 5.4, -1.9, 1.9].map(x => P(TUBE, OLD.brass, x, 1.05, 2.7, [.36, .24, .36])), P(BOX, OLD.rail, 0, 4.35, 2.7, [12.4, .42, .5]), P(BOX, OLD.brass, 0, 4.05, 2.72, [12.2, .16, .42]),
    ...[-4.3, 4.3].map(x => P(BOX, OLD.brass, x, 2.6, 1.22, [1.5, 1.7, .1])), ...[-4.3, 4.3].flatMap(x => [P(BOX, 0xd9c79b, x, 2.6, 1.28, [1.2, 1.4, .1]), ...[-.3, 0, .3].map(k => P(BOX, OLD.wood, x + k, 2.6, 1.34, [.06, 1.4, .06])), ...[-.35, 0, .35].map(k => P(BOX, OLD.wood, x, 2.6 + k, 1.34, [1.2, .06, .06]))]),
    ...roof(17, 10.5, 2.9, OLD.green, 4.5), P(BOX, OLD.brass, 0, 7.02, 0, [3.3, .22, .5]), P(BOX, OLD.plaster, 0, 7.5, 0, [6.4, 1.7, 3]), P(BOX, OLD.wood, 0, 7.5, 1.52, [5.6, 1.1, .06]), P(BOX, OLD.brass, 0, 7.5, 1.56, [2.3, .85, .08]), P(BOX, OLD.dark, 0, 7.5, 1.6, [2, .6, .08]), ...roof(10, 6, 2.6, OLD.green, 8.2), P(BOX, OLD.brass, 0, 10.46, 0, [2, .2, .4]), P(BALL, OLD.brass, 0, 10.85, 0, .36),
    ...[-1, 1].flatMap(k => [P(CONE, OLD.brass, k * 8.4, 5.3, 5.1, [.16, .9, .16], [0, 0, -k * .7]), P(CONE, OLD.brass, k * 4.9, 8.95, 2.9, [.12, .7, .12], [0, 0, -k * .7]), P(BALL, OLD.brass, k * .95, 10.7, 0, .22)])];
  const house = (c, h, sh) => [P(BOX, c, 0, h / 2, -2.5, [4.1, h, 5]), P(BOX, OLD.dark, 0, 1.3, .02, [3.3, 2.4, .08]), P(BOX, OLD.brass, 0, 2.85, .1, [3.7, .6, .16]), P(BOX, OLD.dark, 0, 2.85, .2, [2.4, .34, .06]), ...[-1.15, 0, 1.15].flatMap(x => [P(BOX, OLD.plaster, x, h - 1.75, .04, [.92, 1.75, .08]), P(BOX, sh, x, h - 1.75, .1, [.7, 1.5, .08]), P(BOX, OLD.plaster, x, h - 1.75, .15, [.06, 1.5, .04])]), P(BOX, OLD.plaster, 0, h - .25, .1, [4.3, .3, .3]), P(BOX, OLD.plaster, 0, 3.4, .1, [4.2, .16, .22]), ...roof(5.2, 6.4, 1.5, sh === 0x7a4a38 ? OLD.brick : OLD.slate, h, 0, -2.5)];
  const pagoda = (n, c) => [P(BOX, OLD.stone, 0, .4, 0, [6.6, .8, 6.6]), ...Array.from({ length: n }, (_, i) => { const w = 4.6 - i * .42, y = .8 + i * 2.7; return [P(BOX, OLD.plaster, 0, y + .9, 0, [w, 1.8, w]), P(BOX, OLD.column, 0, y + .85, 0, [w * .34, 1.2, w + .06]), P(BOX, OLD.column, 0, y + .85, 0, [w + .06, 1.2, w * .34]), ...roof(w + 2.5, w + 2.5, 1.15, c, y + 1.75)]; }).flat(), P(CONE, OLD.brass, 0, .8 + n * 2.7 + 1.3, 0, [.3, 2.2, .3]), P(BALL, OLD.brass, 0, .8 + n * 2.7 + .6, 0, .42)];
  const wall = [0xd3c3a2, 0xbf9c78, 0xa8b3a4, 0xc4a08a, 0xc9b27f], doors = [0x5f7d73, 0x7a4a38, 0x55707c], town = [...under(temple, 0, 0, -17)];
  const tree = (x, z, s, c, near) => { const n = near ? 120 : 20, lean = rnd() * .3 - .15, tone = new T.Color(); return under([P(REED, 0x5f4a3a, lean * .5, 1, 0, [.12, 2.3, .12], [0, 0, -lean]), P(REED, 0x5f4a3a, lean + .3, 2, 0, [.06, 1.2, .06], [0, 0, -.7]), P(REED, 0x5f4a3a, lean - .3, 2.1, .1, [.06, 1.2, .06], [.2, 0, .7]), ...Array.from({ length: n }, (_, i) => { const q = (i + .5) / n, a = i * 2.4, y = 1 - q * 1.7, k = Math.sqrt(Math.max(0, 1 - y * y)) * (.75 + rnd() * .45), f = near ? .25 : .58; tone.set(c).offsetHSL((rnd() - .5) * .03, 0, y * .05 + (rnd() - .5) * .05); return P(near ? PUFF : BEAD, tone.getHex(), lean + Math.cos(a) * k * 1.25, 2.75 + y * .78, Math.sin(a) * k * 1.25, [f * (.8 + rnd() * .5), f * .55, f * (.8 + rnd() * .5)], [rnd() - .5, rnd() * 3, rnd() - .5]); })], x, 0, z, rnd() * 6, s); };
  for (let i = 0; i < 6; i++) { town.push(...under(house(wall[i % 5], 5.6 + (i * 3 % 4) * .6, doors[i % 3]), -11.4 - (i * 5 % 3) * .35, 0, -11 + i * 4.25, Math.PI / 2), ...under(house(wall[(i + 2) % 5], 5.6 + (i * 5 % 4) * .6, doors[(i + 1) % 3]), 11.4 + (i * 7 % 3) * .35, 0, -11 + i * 4.25, -Math.PI / 2)); }
  town.push(...under(pagoda(6, OLD.slate), -20, 0, -38), ...under(pagoda(4, OLD.brick), 27, 0, -30));
  const LEAF = [0x6d7f5b, 0x5b7158, 0x7f8a5f, 0x8b8a5c], BLOSSOM = [0xcf8e86, 0xd9a59a];
  for (const [x, z, s, c] of [[-8.6, -8.4, 1.25, BLOSSOM[0]], [8.7, -9.6, 1.5, LEAF[1]], [-9.4, -13.2, 1.7, LEAF[0]], [9.6, -13.8, 1.35, BLOSSOM[1]], [-8.9, 1.8, 1.1, LEAF[2]], [8.9, -1.6, 1.2, LEAF[3]]]) town.push(...tree(x, z, s, c, true));
  for (let i = 0; i < 150; i++) { const a = rnd() * 6.28, r = 27 + rnd() ** .8 * 44, x = Math.cos(a) * r, z = Math.sin(a) * r - 8; if (Math.abs(x) < 17 && z > -27) continue; if (i % 3 === 0) { town.push(...tree(x, z, 1.5 + rnd() * 1.7, LEAF[i % 4])); continue; } const tall = 2.4 + rnd() ** 2 * 3.4, w = 3.4 + rnd() * 3, deep = w * (.8 + rnd() * .5), turn = Math.round(rnd() * 2) * .5 - .5; town.push(...under([P(BOX, wall[i % 5], 0, tall / 2, 0, [w, tall, deep]), P(BOX, OLD.dark, 0, tall * .55, deep / 2, [w * .5, .8, .08]), P(BOX, OLD.dark, w / 2, tall * .55, 0, [.08, .8, deep * .4]), ...roof(w + 1.5, deep + 1.5, 1.25, i % 4 ? OLD.slate : OLD.brick, tall)], x, 0, z, turn)); }
  scene.add(mesh(town, matte));
  // the lights in the windows, from dusk to dawn
  const homes = [...Array(6).keys()].flatMap(i => [[-11.4 - (i * 5 % 3) * .35, i, Math.PI / 2, 5.6 + (i * 3 % 4) * .6], [11.4 + (i * 7 % 3) * .35, i, -Math.PI / 2, 5.6 + (i * 5 % 4) * .6]]), bars = (x, y, z, w, h, n) => [...Array.from({ length: n }, (_, i) => P(BOX, 0x4a2a1c, x + ((i + 1) / (n + 1) - .5) * w, y, z, [.07, h, .03])), P(BOX, 0x4a2a1c, x, y + h * .18, z, [w, .07, .03])], glass = mesh([P(BOX, 0xb06a30, 0, 2.3, -15.68, [2.5, 2.7, .04]), ...bars(0, 2.3, -15.64, 2.5, 2.7, 3), ...[-4.3, 4.3].map(x => P(BOX, 0xe6a452, x, 2.6, -15.7, [1.2, 1.4, .06])), P(BOX, 0xd89446, 0, 7.5, -15.38, [2, .6, .04]), ...homes.flatMap(([x, i, turn, h]) => under([P(BOX, 0x9a5a28, 0, 1.3, .08, [3, 2.1, .04]), ...bars(0, 1.3, .11, 3, 2.1, 3), ...[-1.15, 0, 1.15].filter((_, k) => (i * 2 + k + (x > 0)) % 4).map(k => P(BOX, 0xe6a452, k, h - 1.75, .145, [.66, 1.44, .02]))], x, 0, -11 + i * 4.25, turn))], new T.MeshBasicMaterial({ vertexColors: true })); scene.add(glass);
  // paved ground
  const tile = document.createElement('canvas'); tile.width = tile.height = 1024; { const k = tile.getContext('2d'); k.fillStyle = '#857e6c'; k.fillRect(0, 0, 1024, 1024); for (let y = 0; y < 22; y++) for (let x = -1; x < 12; x++) { const v = rnd(), g = 158 + v * 30; k.fillStyle = `rgb(${g},${g - 7},${g - 24})`; k.fillRect(x * 94 + (y % 2) * 47 + 1.5, y * 47 + 1.5, 91, 44); for (let i = 0; i < 9; i++) { k.fillStyle = rnd() < .5 ? 'rgba(70,64,50,.09)' : 'rgba(255,250,235,.1)'; k.fillRect(x * 94 + (y % 2) * 47 + rnd() * 80, y * 47 + rnd() * 38, 4 + rnd() * 14, 2 + rnd() * 5); } } k.translate(512, 512); for (const [r, c] of [[214, '#9a4a38'], [196, '#b9b098'], [190, '#a8a088'], [92, '#9a4a38'], [84, '#b5ac94']]) { k.fillStyle = c; k.beginPath(); k.arc(0, 0, r, 0, 7); k.fill(); } k.globalAlpha = .12; for (let i = 0; i < 2600; i++) { const a = rnd() * 7, d = Math.sqrt(rnd()) * 212; k.fillStyle = rnd() < .5 ? '#fff' : '#2a0c06'; k.fillRect(Math.cos(a) * d, Math.sin(a) * d, 7, 1.6); } }
  const paving = new T.CanvasTexture(tile); paving.colorSpace = T.SRGBColorSpace; paving.anisotropy = 4;
  const plaza = new T.Mesh(new T.PlaneGeometry(24, 24), new T.MeshLambertMaterial({ map: paving })); plaza.rotation.x = -Math.PI / 2; plaza.position.y = .02; plaza.receiveShadow = true;
  const land = new T.Mesh(new T.CircleGeometry(190, 40), new T.MeshLambertMaterial({ color: 0xa0a693 })); land.rotation.x = -Math.PI / 2; land.position.y = -.03; scene.add(plaza, land);
  // big drum, and the box its drummer stands on
  scene.add(Object.assign(mesh([P(TUBE, 0xa8321f, 0, .95, 0, [.8, 1.1, .8]), P(TUBE, HUE.cream, 0, 1.51, 0, [.76, .06, .76]), P(TUBE, HUE.gold, 0, 1.42, 0, [.84, .1, .84]), P(TUBE, HUE.gold, 0, .5, 0, [.84, .1, .84]), P(BOX, HUE.maroon, 0, .2, 0, [1.5, .4, 1.5]), ...Array.from({ length: 22 }, (_, i) => P(BEAD, 0xe8cf8a, Math.sin(i * .2856) * .84, 1.42, Math.cos(i * .2856) * .84, .034)), P(BOX, OLD.wood, 0, .45, -1.1, [.9, .9, .62]), P(BOX, OLD.brass, 0, .92, -1.1, [.98, .06, .7])], clay, true), {}).translateX(-5.2).translateZ(-6.2));

  /* crowd, lanterns, sky lanterns, clouds, kites */
  const { mat: folkMat, live } = lively(T), who = people(T, model), dice = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(1288), CLOTHES = {   // first and second cloth. Duller than the lion, like the town
    girl: [[0xe0d2b4, 0xa8604c], [0xd6b9a4, 0x6d8c84], [0xcdbf92, 0x8f5a50]], lady: [[0x6f8f88, 0xd8c8a8], [0xb27a62, 0xcfc3a6], [0x8594a0, 0xd9c6a2]], boy: [[0x5f7888, 0xb89a62], [0x8a9478, 0x5a4c48], [0xb9905a, 0x4f6577]], man: [[0x7d8c72, 0x54463f], [0x62788a, 0x3f3a40], [0x9a8a74, 0x5a4a44]],
    elder: [[0xae9468, 0x6b4a3a], [0x8c9a92, 0x5b5348], [0xa8806a, 0x54443c]], farmer: [[0xbfb08e, 0x58707a], [0xa9a184, 0x6a5846], [0x9fae9c, 0x5c5a62]], child: [[0xa8503c, 0x4f6a72], [0xc09a58, 0x7a4a3c], [0x6b8c82, 0xa88858]], drummer: [[0xa83c2a, 0xbf9650]], cymbals: [[0xa83c2a, 0xbf9650]] }, KINDS = ['girl', 'boy', 'lady', 'farmer', 'man', 'child', 'elder'], TALL = { child: .72, girl: .9, elder: .94, lady: .97 };
  const stand = []; for (let i = 0; i < 4000 && stand.length < 74; i++) { const a = dice() * 6.28, r = 7.3 + dice() ** 1.6 * 4, x = Math.cos(a) * r, z = Math.sin(a) * r - 1; if (z > 4 || Math.abs(x) > 10.3 || (x < -2.9 && x > -7.6 && z < -4 && z > -9) || stand.some(p => Math.hypot(p.x - x, p.z - z) < .74)) continue; stand.push({ x, z, r }); }
  stand.sort((a, b) => a.r - b.r).forEach((p, i) => { const near = i < 30; p.kind = near && i % 3 === 0 ? 'child' : KINDS[(i * 5 + (i >> 3)) % (near ? 5 : 7)]; if (p.kind === 'child' && !near) p.kind = 'man'; p.act = { girl: 'hold', lady: 'hold', boy: i % 2 ? 'hold' : 'wave', man: i % 2 ? 'clap' : 'fold', elder: 'hold', farmer: i % 2 ? 'wave' : 'clap', child: 'hold' }[p.kind]; });
  stand.push({ x: -5.2, y: .95, z: -7.27, kind: 'drummer', act: 'drum', face: 0 }, { x: -3.6, z: -6.3, kind: 'cymbals', act: 'cymbals', face: .35 }, { x: -6.85, z: -6.1, kind: 'cymbals', act: 'cymbals', face: .3 });
  const crowd = Object.keys(who).map(kind => {
    const list = stand.filter(p => p.kind === kind), g = who[kind], o = many(g, folkMat, list.length), give = (name, size, f) => g.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(list.flatMap(f)), size)), cloth = i => CLOTHES[kind][i % CLOTHES[kind].length];
    list.forEach((p, i) => put(o, i, p.x, p.y || 0, p.z, (TALL[kind] || 1) * (p.act === 'drum' ? 1 : .94 + dice() * .13), undefined, undefined, 0, p.face ?? Math.atan2(-p.x, 1 - p.z) + (dice() - .5) * .3));
    give('dyeA', 3, (p, i) => K.set(cloth(i)[0]).toArray()); give('dyeB', 3, (p, i) => K.set(cloth(i)[1]).toArray()); give('dyeS', 3, () => K.set([0xf3c79c, 0xe4b083, 0xcf9868, 0xf6d3ac][dice() * 4 | 0]).toArray()); give('soul', 2, p => [dice() * 6.28, ACT[p.act]]); return o; });
  const lampGeo = lantern(T, model);
  const ropes = [], lampAt = [], rope = (x0, y0, z0, x1, y1, z1, sag, n) => { let was = null; for (let i = 0; i <= n; i++) { const q = i / n, x = mix(x0, x1, q), y = mix(y0, y1, q) - sag * 4 * q * (1 - q), z = mix(z0, z1, q); if (was) ropes.push(...was, x, y, z); was = [x, y, z]; if (i && i < n) lampAt.push([x, y - .36, z, 1]); } };
  for (const z of [-8.6, -3.4]) rope(-11.2, 7.6, z, 11.2, 6.9, z + 1.4, 1.5, 7);
  for (const [z, y] of [[-7, 21.6], [-12, 23.4], [-19, 25.6], [-4.4, 15.4]]) rope(-22, y + 1, z, 22, y + 1.6, z + 2.5, 2.2, 13);
  const lamps = many(lampGeo, F.lit, lampAt.length + 4); lampAt.push([-4.3, 3.6, -13.7, 1.9], [4.3, 3.6, -13.7, 1.9], [-6.8, 3.5, -13.6, 1.5], [6.8, 3.5, -13.6, 1.5]);
  { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(ropes, 3)); scene.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: HUE.wine }))); }
  const sheetLamp = turned([[.001, .5], [.2, .48], [.36, .38], [.42, .2], [.39, -.05], [.31, -.32], [.26, -.5]], 10); { const p = sheetLamp.attributes.position; sheetLamp.setAttribute('tone', new T.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => clamp(.75 - p.getY(i) * 1.1, 0, 1)), 1)); }
  const soft = document.createElement('canvas'); soft.width = soft.height = 64; { const k = soft.getContext('2d'), g = k.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(.35, 'rgba(255,255,255,.24)'); g.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = g; k.fillRect(0, 0, 64, 64); } const softTex = new T.CanvasTexture(soft);
  const feet = many(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x2e2118, map: softTex, transparent: true, opacity: .85, depthWrite: false }), stand.length), mood = { joy: 0, shock: 0 }; stand.forEach((p, i) => put(feet, i, p.x, (p.y || 0) + .036, p.z, p.kind === 'child' ? .85 : 1.15));   // soft shadows, so nobody floats
  const shine = (n, color, size) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); const o = new T.Points(g, new T.PointsMaterial({ color, size, map: softTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); o.frustumCulled = false; scene.add(o); return o; };
  const lampShine = shine(lampAt.length, 0xff8a40, 2.1); lampAt.forEach(([x, y, z], i) => lampShine.geometry.attributes.position.setXYZ(i, x, y, z));
  const floatGeo = bake([P(sheetLamp, [0xf08a2c, 0xfff0b4]), P(REED, 0x9a4a1c, 0, -.5, 0, [.25, .03, .25]), P(PUFF, 0xfff8d8, 0, -.42, 0, [.1, .12, .1])]);
  const kite = (c, d) => mesh([P(new T.OctahedronGeometry(1), c, 0, 0, 0, [.8, 1.1, .06]), P(new T.OctahedronGeometry(1), d, 0, .1, .04, [.4, .6, .05]), ...[1, 2, 3, 4].map(i => P(new T.OctahedronGeometry(1), i % 2 ? d : c, Math.sin(i) * .18, -1 - i * .42, 0, [.2, .11, .03]))], matte), kites = [[-6, 15.5, -12, 0xb5523c, 0xe2d2ac], [7, 14, -16, 0x5f7f7a, 0xe2d2ac], [-8, 26, -16, 0xc49a52, 0xa03c28]].map(([x, y, z, a, b]) => { const o = kite(a, b); o.position.set(x, y, z); o.scale.setScalar(1.2); o.userData = { x, y }; scene.add(o); return o; });

  /* everything so far except the lights and the sky is the town. It moves as one, and so does every other place. Only the place of the chapter is drawn */
  const far = new T.Group(), fixed = [hemi, key, key.target, back, back.target, sky, moon, stars]; far.add(...scene.children.filter(o => !fixed.includes(o))); scene.add(far);
  const above = places(T, { model, F, mesh, put, house, roof, tree, lampGeo, floatGeo, softTex, OLD, wall, doors, ridges }), { river, peaks, palace } = above; scene.add(river, peaks, palace);
  /* the sea of clouds under the high places. It lies far below the lion's feet, so it never hides anything */
  const puffs = [[], []]; for (let i = 0; i < 96; i++) { const q = (i + .5) / 96, z = -3 - q ** 1.5 * 74, wide = 13 + q * 60, r = 2 + q * 3.4 + rnd() * 1.6; puffs[i % 2].push([((i * .618) % 1 - .5) * 2 * wide, -11.6 - rnd() * .8, z, r]); }
  for (let i = 0; i < 18; i++) puffs[i % 2].push([-34 + i * 4 + rnd() * 2, -9.6 - rnd() * .7, -19.5 - (i * 7 % 5) * .7, 2.5 + rnd() * 1.1]);   // round the edge of the moon palace
  const sea = new T.Group(), cloudMat = new T.MeshLambertMaterial({ vertexColors: true }); scene.add(sea); clouds(model).forEach((g, k) => { const o = many(g, cloudMat, puffs[k].length); puffs[k].forEach(([x, y, z, r], i) => put(o, i, x, y, z, r * (i % 3 ? 1 : -1), r * .8, r)); sea.add(o); });
  /* floating lanterns, from dusk to dawn */
  const WISH = 32, aloft = new T.Group(), wish = many(floatGeo, glow, WISH), wishShine = shine(WISH, 0xffa040, 2), wishes = Array.from({ length: WISH }, () => [(rnd() - .5) * 46, rnd() * 26, -14 - rnd() * 27, .7 + rnd() * .7, rnd() * 6]); aloft.add(wish, wishShine); scene.add(aloft);
  const townSet = new T.Group();
  townSet.add(sky, moon, stars, far, river, peaks, palace, sea, aloft);
  scene.add(townSet);
  const night = panorama(T, scene, townSet, gl);
  /* the golden stairs: rows of lantern strings to jump past. They wrap round, so they never end */
  const STRING = 44, SPAN = 25, strung = many(lampGeo, F.lit, STRING), cord = new T.Mesh(new T.CylinderGeometry(.02, .02, 60, 5), new T.MeshBasicMaterial({ color: 0x5a2a1c })), cords = [cord, cord.clone(), cord.clone(), cord.clone()]; scene.add(...cords);
  /* the poles */
  const MAX = 60, post = many(new T.CylinderGeometry(.28, .3, 1, 40).translate(0, -.5, 0), new T.MeshStandardMaterial({ color: 0xc12110, metalness: .4, roughness: .21 }), MAX), top = poleTop(T, model), rims = many(top.gild, F.gild, MAX), tops = many(top.clay, clay, MAX);
  rims.castShadow = rims.receiveShadow = tops.receiveShadow = true;
  // A raised cloud-scroll collar on the lacquered festival poles.
  const band = document.createElement('canvas'); band.width = 1024; band.height = 96;
  const ctx = band.getContext('2d');
  ctx.fillStyle = '#a20909'; ctx.fillRect(0,0,1024,96);
  ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.strokeStyle = '#ffce52';
  for (let x = 0; x < 1024; x += 128) {
    ctx.save(); ctx.translate(x,0);
    ctx.stroke(new Path2D('M0 56Q25 70 53 43C92 6 120 48 99 62Q82 70 80 55Q81 46 90 49M0 56Q-17 47 -4 36M128 56Q111 47 124 36M16 39Q26 9 48 25L25 38Z'));
    ctx.restore();
  }
  const embroidery = new T.CanvasTexture(band); embroidery.colorSpace = T.SRGBColorSpace;
  const collars = many(new T.CylinderGeometry(.291,.291,.193,48,1,true).translate(0,-.578,0),
    new T.MeshStandardMaterial({map:embroidery, metalness:.32, roughness:.26, emissiveMap:embroidery, emissive:0x633300}),MAX);
  collars.instanceMatrix = tops.instanceMatrix;
  // Luxury: deep lacquer that mirrors the lanterns, and the poles sink into the mist of the valley
  const haze = { y: { value: 0 }, dye: { value: new T.Color(0x0b3140) } }, lacquer = new T.MeshPhysicalMaterial({ color: 0x8c0c05, roughness: .45, clearcoat: 1, clearcoatRoughness: .1, envMapIntensity: 1.15 }), plain0 = post.material, velvet = new T.MeshStandardMaterial({ vertexColors: true, color: 0xb4988c, roughness: 1, envMapIntensity: .1 });
  const cap = { value: 1e4 }; F.gild.onBeforeCompile = s => { s.uniforms.uCap = cap; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uCap;').replace('#include <opaque_fragment>', 'outgoingLight = clamp(outgoingLight, vec3(0.), vec3(uCap));\n#include <opaque_fragment>'); };   // a tiny mirror of a bright lamp would sparkle like dust
  lacquer.onBeforeCompile = s => { s.uniforms.uDeep = haze.y; s.uniforms.uDye = haze.dye; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = (modelMatrix * instanceMatrix * vec4(position, 1.)).y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp; uniform float uDeep; uniform vec3 uDye;').replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, uDye * .5 + outgoingLight * .24, smoothstep(.6, 5.2, uDeep - vUp) * .92);\n#include <opaque_fragment>'); };
  const poles = Array.from({ length: MAX }, () => ({ id: '', x: 0, z: 0, y: -50, goal: -50, top: 1, dip: 0, dipV: 0, used: 0, keep: false }));
  const halo = new T.Mesh(new T.RingGeometry(.73, .86, 48), new T.MeshBasicMaterial({ color: 0xfff6dc, transparent: true, opacity: .95, side: T.DoubleSide, depthWrite: false, toneMapped: false })); halo.rotation.x = -Math.PI / 2; halo.visible = false; scene.add(halo);

  /* the lion and its prize */
  const STEP = [[-1.62, -.42], [1.62, -.68]];
  let staged = 0, worn = '';
  // Both costumes use the same animation pivots. Build the expensive rig only
  // on demand and retain it for later switches, even during a paused game.
  const rigs = new Map();
  let lion, body, head, jaw, tail, eyes, lids, ears, legs, layers, suit, push, reflect, mates;
  function chooseLion() {
    const lowPoly = !luxury && document.documentElement.hasAttribute('data-live');
    if (lion) scene.remove(lion, ...mates.map(m => m.lion));
    if (!rigs.has(lowPoly)) {
      const rig = lowPoly ? buildLowLion(T, model) : buildLion(T, model, F);
      rig.mates = [rig.twin('silver'), rig.twin('bronze')];
      rigs.set(lowPoly, rig);
    }
    const rig = rigs.get(lowPoly);
    rig.setLuxury(luxury);
    ({ lion, body, head, jaw, tail, eyes, lids, ears, legs, layers, suit, push, reflect, mates } = rig);
    suit(lion, worn);
    scene.add(lion);
    for (const m of mates) { m.lion.visible = false; scene.add(m.lion); }
  }
  chooseLion();
  const lettuce = buildLettuce(T, model, F); lettuce.visible = false; scene.add(lettuce);
  const scrollArt = document.createElement('canvas'); scrollArt.width = 256; scrollArt.height = 512; const scrollTex = new T.CanvasTexture(scrollArt); document.fonts?.load('40px "Dela Gothic One"', '福').catch(() => {}); scrollTex.colorSpace = T.SRGBColorSpace;
  const paperGeo = new T.PlaneGeometry(.95, 1.9, 1, 14).translate(0, -.95, 0); { const p = paperGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(-p.getY(i) * 2.2) * .07); }
  const scroll = new T.Mesh(paperGeo, new T.MeshBasicMaterial({ map: scrollTex, side: T.DoubleSide })), rod = y => [P(TUBE, HUE.red, 0, y, 0, [.055, 1.02, .055], [0, 0, Math.PI / 2]), ...[-1, 1].flatMap(k => [P(TUBE, HUE.leafGold, k * .54, y, 0, [.075, .08, .075], [0, 0, Math.PI / 2]), P(BALL, HUE.leafGold, k * .61, y, 0, .06)])]; scroll.add(mesh([...rod(0), ...rod(-1.9)], F.gild, true)); scroll.visible = false; scene.add(scroll);
  function paintScroll(name, [a, b]) { const k = scrollArt.getContext('2d'), f = getComputedStyle(document.documentElement).getPropertyValue('--display'), fat = t => /[\u2e80-\u9fff]/.test(t) ? 900 : 400; const red = k.createLinearGradient(0, 0, 0, 512); red.addColorStop(0, '#a3201a'); red.addColorStop(.3, '#d8371f'); red.addColorStop(1, '#a3201a'); k.fillStyle = red; k.fillRect(0, 0, 256, 512); k.strokeStyle = '#f0c25a'; k.lineWidth = 8; k.strokeRect(14, 14, 228, 484); k.fillStyle = '#f0c25a'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = `${/^zh/.test(document.documentElement.lang) ? 900 : 400} 150px ${f}`; k.fillText('福', 128, 130); let s = 46; do k.font = `${fat(name)} ${s--}px ${f}`; while (k.measureText(name).width > 200); k.fillText(name, 128, 290); k.fillStyle = '#fff0d4'; k.font = `${fat(a)} 28px ${f}`; k.fillText(a, 128, 370); k.fillText(b, 128, 404); scrollTex.needsUpdate = true; }

  /* loose paper and fireworks */
  const PAPER = 170, paper = many(new T.PlaneGeometry(.17, .11), new T.MeshBasicMaterial({ side: T.DoubleSide }), PAPER), bits = Array.from({ length: PAPER }, () => ({ life: 0 })); let nextBit = 0;
  function toss(n, x, y, z, cols, v) { for (let i = 0; i < n; i++) { const b = bits[nextBit], a = Math.random() * 6.28, u = v * (.35 + Math.random() * .75); Object.assign(b, { x, y, z, vx: Math.cos(a) * u, vz: Math.sin(a) * u, vy: v * (.3 + Math.random() * .9), life: 1.3 + Math.random() * .8, s: .7 + Math.random() * .9, r: Math.random() * 9 }); paper.setColorAt(nextBit, K.set(cols[i % cols.length])); nextBit = (nextBit + 1) % PAPER; } paper.instanceColor.needsUpdate = true; }
  const SPARKS = 420, spos = new Float32Array(SPARKS * 3), scol = new Float32Array(SPARKS * 3), svel = new Float32Array(SPARKS * 3), sfull = new Float32Array(SPARKS * 3), slife = new Float32Array(SPARKS), sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(spos, 3)); sg.setAttribute('color', new T.BufferAttribute(scol, 3));
  const dot = document.createElement('canvas'); dot.width = dot.height = 32; { const k = dot.getContext('2d'); k.fillStyle = '#fff'; k.beginPath(); k.arc(16, 16, 13, 0, 7); k.fill(); }
  const sparks = new T.Points(sg, new T.PointsMaterial({ size: .62, map: new T.CanvasTexture(dot), vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); sparks.frustumCulled = false; scene.add(sparks); let nextSpark = 0;
  function firework(x, y, z, size = 1) { const c = K.set([HUE.gold, 0xff6d4a, 0x9fd6c8, HUE.cream, 0xf0a08c, 0xffe3a0][Math.random() * 6 | 0]); for (let i = 0; i < 70; i++) { const j = nextSpark, a = Math.random() * 6.28, b = Math.acos(2 * Math.random() - 1), v = (6.5 + Math.random() * 1.4) * size; spos.set([x, y, z], j * 3); svel.set([Math.sin(b) * Math.cos(a) * v, Math.cos(b) * v, Math.sin(b) * Math.sin(a) * v], j * 3); sfull.set([c.r, c.g, c.b], j * 3); slife[j] = 1.5; nextSpark = (nextSpark + 1) % SPARKS; } }

  const EMBERS = 180, epos = new Float32Array(EMBERS * 3).fill(-99), ecol = new Float32Array(EMBERS * 3), evel = new Float32Array(EMBERS * 3), efull = new Float32Array(EMBERS * 3), elife = new Float32Array(EMBERS), eg = new T.BufferGeometry(); eg.setAttribute('position', new T.BufferAttribute(epos, 3)); eg.setAttribute('color', new T.BufferAttribute(ecol, 3)); let nextEmber = 0;
  const embers = new T.Points(eg, new T.PointsMaterial({ size: .3, map: softTex, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); embers.frustumCulled = false; scene.add(embers);
  const HEAT = [[HUE.gold], [HUE.gold, 0xfff0b0], [0xff9a3c, HUE.gold], [0xff5a6a, 0xff9a3c], [0xfff0b0, 0xff8a3c, 0xffffff]];
  function ember(n, v, up = .4) { const cols = HEAT[L.heat]; for (let i = 0; i < n; i++) { const j = nextEmber, a = Math.random() * 6.28, u = v * (.3 + Math.random()); epos.set([L.x + Math.cos(a) * .3, L.y + .25 + Math.random() * .7, L.z + Math.sin(a) * .3], j * 3); evel.set([Math.cos(a) * u, up + Math.random() * v * .6, Math.sin(a) * u], j * 3); K.set(cols[i % cols.length]); efull.set([K.r, K.g, K.b], j * 3); elife[j] = .7; nextEmber = (nextEmber + 1) % EMBERS; } }

  /* Luxury: the film look, the air, and light that comes from the painting behind the lion. Loaded only when it is wanted */
  const foil = new T.MeshStandardMaterial({ side: T.DoubleSide, metalness: .85, roughness: .32, envMapIntensity: 2.2 }), plainPaper = paper.material, pointer = { x: 0, y: 0 }, tilt = { x: 0, y: 0 }, NIGHTS = { court: 0xffe6c4, roofs: 0xffecd0, river: 0xffe9ca, peaks: 0xf4ecdc, palace: 0xffdcae }; let loading = null, env = null, lens = null;
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { pointer.x = e.clientX / innerWidth * 2 - 1; pointer.y = 1 - e.clientY / innerHeight * 2; } }, { passive: true });
  const enrich = () => loading ||= Promise.all([import('./film.js'), import('./atmosphere.js')]).then(([f, a]) => { const reel = f.film(T, gl); if (!reel) tier = 0; const air = a.atmosphere(T, { lantern: floatGeo }); scene.add(air.group); rich = { reel, air }; }).catch(e => { console.warn('The Luxury picture could not load.', e); loading = null; });
  // The gold, the lacquer and the eyes mirror the place they are in: the painting is wrapped round the lion, with a lantern and the moon as lamps
  const dab = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  function mirror(got) {
    try { const i = got.art.image; dab.drawImage(i, i.width * .36, i.height * .74, i.width * .28, i.height * .2, 0, 0, 1, 1); const [r, g, b] = dab.getImageData(0, 0, 1, 1).data; haze.dye.value.setRGB(r / 255, g / 255, b / 255, T.SRGBColorSpace); } catch {}   // the poles sink into the painting's own colour
    if (!lens) { const ball = new T.Mesh(new T.SphereGeometry(10, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { art: { value: null }, side: { value: 1 } }, vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform sampler2D art; uniform float side; varying vec3 v; float lamp(vec3 n, vec3 to, float size){ return smoothstep(size, size + .02, dot(n, normalize(to))); }
        void main(){ vec3 n = normalize(v); float a = atan(n.x, -n.z) / 3.14159, u = .5 + a * .9; u = 1. - abs(1. - mod(u, 2.)); vec3 c = texture2D(art, vec2(clamp(u, .02, .98), clamp(.42 + n.y * .56, .03, .97))).rgb; float warm = smoothstep(.05, .4, c.r - c.b); c *= 1. + warm * 2.6; c = mix(c, vec3(.09, .028, .014), smoothstep(-.35, -.9, n.y));
        c += vec3(1., .88, .7) * 15. * lamp(n, vec3(-.62, .6, .75), .955) + vec3(1., .72, .46) * 5. * lamp(n, vec3(.95, .25, .45), .965) + vec3(.9, .93, 1.) * 9. * lamp(n, vec3(side, .62, -.8), .97) + vec3(1., .86, .66) * 3.2 * lamp(n, vec3(0., 1., .25), .9); gl_FragColor = vec4(c, 1.); }` })); const room = new T.Scene(); room.add(ball); lens = { room, ball, pm: new T.PMREMGenerator(gl) }; }
    lens.ball.material.uniforms.art.value = got.art; lens.ball.material.uniforms.side.value = night.moon[0] > .5 || !night.moon[0] ? .7 : -.7; const old = env; env = lens.pm.fromScene(lens.room, .012); scene.environment = env.texture; for (const m of [F.gild, lacquer, foil]) m.envMap = env.texture; reflect(env.texture); old?.dispose();
  }
  night.changed = got => { if (tier > 0 && luxury) mirror(got); };
  /** Puts on the light, the materials and the air of this quality. */
  function dressUp() {
    const on = luxury && tier > 0 && !!rich, film = on; F.fur.userData.lux.value = film ? 1 : 0; post.material = film ? lacquer : plain0; tops.material = film ? velvet : clay; cap.value = film ? 2.4 : 1e4; paper.material = film ? foil : plainPaper; embers.material.size = film ? .15 : .3; embers.material.color.setScalar(film ? 3.4 : 1); if (rich) { rich.air.group.visible = on; rich.air.set([0, .4, .75, 1][tier], floor); }
    Object.assign(F.gild, film ? { metalness: 1, roughness: .23, envMapIntensity: 1.35 } : { metalness: .63, roughness: .25, envMapIntensity: 1.5 });
    gl.shadowMap.enabled = luxury && (tier !== 1); if (film && night.art) mirror(night.art); else if (!film) { scene.environment = F.env; for (const m of [F.gild, lacquer, foil]) m.envMap = null; reflect(null); } scene.environmentIntensity = film ? .5 : luxury ? .78 : .5; quality.dpr = luxury ? DPR[tier] : 1; quality.fur = luxury && tier < 2 ? .7 : 1; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); if (!film) rich?.reel?.free();
  }
  const filmed = () => luxury && tier > 0 && !!rich?.reel;

  /* ---------- motion ---------- */
  const L = { x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 0, tx: 0, tz: 0, cx: 0, cz: 0, t0: -9, len: .2, arc: 1, flip: null, yaw: 0, want: 0, sq: 0, sqV: 0, mode: 'idle', since: 0, on: null, heat: 0 }, view = { mode: 'menu', x: 0, y: 0, z: 0, d: 6, tilt: 8, ox: 0, oy: 0, lift: 0, snap: true, wide: 1, since: -9, kick: 0, roll: 0, drop: 0, side: 1 };
  let floor = 0, deep = 0, S = null, nextSky = 0, now = 0, shake = 0, route = [], how = { rise: .35, gap: 1.8, top: 1 }, turn = 0, nextBoom = 0, menuLion = true, W = 1, H = 1, frameBox = { cx: .5, cy: .4, ppm: 85 }, blink = 2, slow = 0, seen = 0, lastReal = 0;
  const cell = (cx, cz) => `${turn}:${cx},${cz}`, base = () => FLOORS[floor].up, height = () => L.on ? L.on.goal : base();
  function pole(cx, cz) {                                    // cells are counted from the lion, so the gaps can change from round to round
    let p = poles.find(q => q.id === cell(cx, cz)); if (!p) { p = poles.filter(q => !q.keep && q !== L.on).sort((a, b) => a.used - b.used)[0]; Object.assign(p, { id: cell(cx, cz), x: (L.on ? L.on.x : 0) + (cx - L.cx) * how.gap, z: (L.on ? L.on.z : 0) + (cz - L.cz) * how.gap, y: height() - 4, goal: height(), top: how.top, dip: 0, dipV: 0 }); }
    p.used = now; return p;
  }
  function rise() {                                          // a pole nearer than the lion stays low until it is jumped to, so it never hides the lion
    const met = new Set([L.on]); for (const s of route) if (!met.has(s.p)) { met.add(s.p); s.p.goal = s.cz > L.cz ? Math.min(s.y, height() - .2) : s.y; }
  }
  const letGo = () => { for (const s of route) { s.p.keep = false; s.p.used = now; } route = []; };
  const colour = (a, b, q) => new T.Color(a).lerp(K.set(b), q);
  function skyAt(h) {                                        // the light between two hours is a mix of both
    let i = 1; while (CLOCK[i][0] < h) i++; const [h0, n0] = CLOCK[i - 1], [h1, n1] = CLOCK[i], q = (h - h0) / (h1 - h0 || 1), a = HOURS[n0], b = HOURS[n1], f = FLOORS[floor], m = (x, y) => mix(x, y, q), c = (x, y) => colour(x, y, q), moonlit = (q > .5 ? n1 : n0) === 'night';
    const s = { sky: a.sky.map((x, j) => c(x, b.sky[j])), sun: [c(a.sun[0], b.sun[0]), m(a.sun[1], b.sun[1])], air: [c(a.air[0], b.air[0]), c(a.air[1], b.air[1]), m(a.air[2], b.air[2])], disc: [m(a.disc[0], b.disc[0]), m(a.disc[1], b.disc[1]), moonlit ? new T.Color(0xffffff) : c(n0 === 'night' ? b.disc[2] : a.disc[2], n1 === 'night' ? a.disc[2] : b.disc[2])], moonlit }; for (const k of ['hill', 'cloud', 'town', 'water']) s[k] = c(a[k], b[k]); for (const k of ['lamp', 'stars']) s[k] = m(a[k], b[k]);
    const own = floor === 4 && deep ? [BEYOND[(deep - 1) % BEYOND.length], .92, .85] : f.air; if (own) s.sky.forEach((x, j) => x.lerp(K.set(own[0][j]).multiplyScalar(own === f.air ? 1 : 1 - .72 * s.stars), mix(own[1], own[2], s.stars)));
    if (floor === 4) { s.stars = Math.max(s.stars, .55); s.lamp = Math.max(s.lamp, .3); s.town.lerp(K.set(0xa9b8b6), .5); s.disc = [1, 15 + Math.min(deep, 5), new T.Color(0xe9dfc4).lerp(K.set(0xffffff), s.stars * .4)]; s.moonlit = true; s.cloud.lerp(K.set(0x8ba3a5), .6 * (1 - s.stars)); }
    if (floor === GOLD) { s.disc = [1, 12, new T.Color(0xf6dc98)]; s.lamp = Math.max(s.lamp, .45); s.moonlit = false; s.cloud.lerp(K.set(0xc9a878), .55); }
    s.fog = s.sky[2].clone().lerp(s.sky[1], .45); s.cloudFloor = s.cloud.clone().lerp(s.fog, .35); return s;
  }
  function dressSky() {
    S = skyAt(hourNow()); const f = FLOORS[floor], high = floor > 2; ['a', 'b', 'c'].forEach((k, i) => sky.material.uniforms[k].value.copy(S.sky[i])); scene.fog.color.copy(S.fog); scene.fog.near = high ? 18 : floor === 2 ? 22 : 13; scene.fog.far = high ? 88 : floor === 2 ? 96 : 84; mist.value.copy(S.fog); ink.value.copy(S.hill);
    const size = f.disc[1] + (floor === 4 ? Math.min(deep, 5) * 2.4 : 0), map = S.moonlit ? moonArt.moon : null; moon.visible = size > 0; moon.scale.setScalar(size || 1); moon.material.opacity = S.disc[0]; moon.material.color.copy(S.disc[2]); if (moon.material.map !== map) { moon.material.map = map; moon.material.needsUpdate = true; }
    stars.visible = S.stars > .05; stars.material.opacity = S.stars * .8; hemi.color.copy(S.air[0]); hemi.groundColor.copy(S.air[1]); hemi.intensity = S.air[2]; key.color.copy(S.sun[0]); key.intensity = S.sun[1]; back.color.copy(S.sky[2]).lerp(K.set(0xffffff), .3);
    matte.color.copy(S.town); folkMat.color.copy(S.town).lerp(K.set(0xffffff), .4); plaza.material.color.copy(S.town); land.material.color.set(0xa0a693).multiply(S.town); cloudMat.color.copy(S.cloud); F.lit.emissiveIntensity = S.lamp * .42; glass.visible = S.lamp > .2; glass.material.color.setScalar(Math.min(1, S.lamp * 1.1)); lampShine.material.opacity = S.lamp; lampShine.visible = S.lamp > .2;
    aloft.visible = S.lamp > .4 && floor !== GOLD && floor !== 0; far.visible = floor < 2; river.visible = floor === 2; peaks.visible = floor === 3; palace.visible = floor === 4; sea.visible = high; for (const o of kites) o.visible = S.lamp < .5; hills.position.y = floor ? base() - 9 : -1; above.dress(S);
  }
  function settle(r, round = 1) {                          // put the lion on a fresh pole at this height
    floor = r; night.show(floor, luxury); view.since = now; view.side = -view.side; view.kick = view.roll = view.drop = 0; rich?.air.set([0, .4, .75, 1][tier], floor); deep = Math.max(0, Math.floor((round - 21) / 5)); for (const p of poles) Object.assign(p, { id: '', y: -60, goal: -60, keep: false, used: 0 }); route = []; dressSky();
    Object.assign(L, { cx: 0, cz: 0, x: 0, z: 0, tx: 0, tz: 0, t0: -9, yaw: 0, want: 0, mode: 'idle', flip: null, on: null }); how = { ...how, top: 1 }; L.on = pole(0, 0); L.on.y = L.on.goal - 4; L.y = L.on.y; lettuce.visible = scroll.visible = halo.visible = false; body.rotation.set(0, 0, 0); body.visible = true; view.snap = true; view.wide = 1; suit(lion, worn); for (const m of mates) m.lion.visible = false;
  }
  function stage() {                                        // sets up the poles for as many lions as there are scores
    if (!staged) return; suit(lion, 'gold'); const top = L.on; top.goal = top.y = height() + .45;
    mates.forEach((m, i) => { m.lion.visible = i < staged - 1; if (!m.lion.visible) return; const p = m.on = poles.filter(q => q !== top && !q.keep)[0]; Object.assign(p, { id: 'stage' + i, x: STEP[i][0], z: 0, y: top.goal + STEP[i][1], goal: top.goal + STEP[i][1], top: 1, dip: 0, dipV: 0, keep: true }); m.lion.rotation.y = i ? -.2 : .2; });
  }
  /** On the start screen the big painting takes the whole window; the lion of the game waits outside. */
  function picture() { const on = filmed() && view.mode === 'menu' && !staged; if (on) night.title(W / H <= 1.1); else if (view.mode === 'menu') night.show(floor, luxury); lion.visible = post.visible = rims.visible = tops.visible = !on; rich?.air.title(on); if (on) { halo.visible = false; collars.visible = false; } }
  const SPOT = new T.Vector3(), DX = { left: [-1, 0, -1.25], right: [1, 0, 1.25], up: [0, -1, 2.75], down: [0, 1, 0] };
  const api = {
    ready: true, settle,
    quality(on) {
      luxury = on; tier = best; chooseLion();
      night.show(floor, luxury);
      back.intensity = 1.1;
      dressUp(); dressSky(); picture();
      view.snap = true;
      if (on && best && !rich) enrich().then(() => { if (luxury) { dressUp(); picture(); } });
    },
    get tier() { return luxury ? tier : -1; },
    /** True while the start screen's picture is alive in the 3D window, so the still one behind the menu can go. */
    get titled() { return filmed() && night.titled && view.mode === 'menu' && !staged; },
    menu() { settle(0); L.on.y = L.on.goal; view.mode = 'menu'; stage(); picture(); },
    // the skin the lion plays in: '', or gold, silver or bronze for the best three. shown: put it on now, with a burst
    wear(kind, shown) { if (shown && kind && kind !== worn) { suit(lion, kind); L.sqV += 5; mood.joy = 1.5; ember(80, 3.6, 1.6); toss(40, L.x, L.y + 1, L.z, [HUE.gold, HUE.cream, 0xfff0b0], 4); } worn = kind; },
    podium(n) { if (n === staged) return; staged = n; if (view.mode === 'menu') api.menu(); },
    // where the names go, in pixels: gold, silver, bronze
    names() { cam.updateMatrixWorld(); return [L.on, ...mates.map(m => m.on)].slice(0, staged).map(p => { SPOT.set(p.x, p.y + p.dip - .16, .3).project(cam); return [(SPOT.x + 1) / 2 * W, (1 - SPOT.y) / 2 * H]; }); }, get ppm() { return frameBox.ppm; }, get foot() { return frameBox.foot; }, look(mode) { view.mode = mode; picture(); },
    frame(w, h, a, open) { if (open === 'stage') view.snap = true;
      const wide = w / h > 1.1;
      const box = open === 'menu' && !luxury
        ? { cx: w * (wide ? .744 : .5), cy: h * (wide ? .51 : .26), ppm: Math.min(wide ? .2 * w : .34 * w, h * (wide ? .32 : .151), 300) }
        : boxFor(w, h, a, open);
      layers(Math.round((luxury ? clamp(box.ppm / 5, 18, 32) : 9) * quality.fur));
      if (luxury && view.mode === 'menu') { W === w && H === h || queueMicrotask(picture); } const d = Math.min(luxury ? Math.min(quality.dpr, Math.sqrt(DOTS[tier] / Math.max(1, w * h))) : 1, devicePixelRatio || 1); if (w !== W || h !== H || gl.getPixelRatio() !== d) { W = w; H = h; gl.setPixelRatio(d); gl.setSize(w, h, false); } frameBox = box; },
    // the poles for these keys. Every one is higher than the one before. stairs: these keys are a flight of stairs, and each flight starts one row back
    path(keys, last, jump = how, stairs = 0) {
      letGo(); how = jump; turn++; if (L.on) L.on.id = cell(L.cx, L.cz); let x = L.cx, z = L.cz, y = height();
      route = keys.map((k, i) => { x += DX[k][0]; z += stairs ? (i || stairs < 2 ? 0 : -1) : DX[k][1]; y += how.rise; const p = pole(x, z); p.keep = true; return { p, y, cx: x, cz: z }; }); rise();   // a pole that comes up twice grows after the lion leaves it
      view.wide = (stairs ? .8 : keys.length > 4 ? .9 : keys.length > 2 ? .96 : 1) * (1.8 / how.gap) ** .43; if (last) { lettuce.visible = true; const s = route[route.length - 1]; lettuce.userData = { x: s.p.x, y: s.y + 2.75, z: s.p.z + .5 }; }
    },
    // how many metres these keys would carry the lion past the open space round the start. 0 is best
    strays(keys, gap) { let x = L.on ? L.on.x : 0, z = L.on ? L.on.z : 0, worst = 0; for (const k of keys) { x += DX[k][0] * gap; z += DX[k][1] * gap; worst = Math.max(worst, Math.abs(x) - 5.5, -z - 6, z - 4); } return Math.max(0, worst); },
    act(k, flip = 0) {
      const q = clamp((now - L.t0) / L.len, 0, 1), from = L.on; if (q < 1 && from) from.dipV -= 1.2;
      let s = route.shift(); if (!s) { s = { cx: L.cx + DX[k][0], cz: L.cz + DX[k][1], y: height() + how.rise }; s.p = pole(s.cx, s.cz); } s.p.goal = s.y; s.p.keep = true;
      if (from) { from.keep = route.some(r => r.p === from); from.used = now; }
      if (calm.matches) flip = 0; if (flip) { L.flip = { t0: now, len: flip > 1 ? .52 : .4, turns: 1, twist: flip > 1 ? 1 : 0 }; toss(flip * 9, L.x, L.y + .8, L.z, HEAT[L.heat], 2.4 + flip); ember(flip * 22, 1.8 + flip * .7, .9); view.kick = Math.max(view.kick, .35 + flip * .3); }
      Object.assign(L, { cx: s.cx, cz: s.cz, fx: L.x, fy: L.y, fz: L.z, tx: s.p.x, tz: s.p.z, t0: now, len: flip ? L.flip.len * .92 : .2, arc: .5 + how.rise * .8 + flip * .2, want: DX[k][2], mode: 'hop', on: s.p }); view.lean = DX[k][0]; rise(); toss(4, L.x, L.y + .1, L.z, [HUE.gold, HUE.cream], 1.6);
    },
    slip() { mood.shock = .8; L.mode = 'fright'; L.since = now; L.flip = null; L.sqV -= 3; if (L.on) L.on.dipV -= 4; toss(8, L.x, L.y + .2, L.z, [HUE.cream, HUE.red], 2); },
    bang() { mood.shock = 1.3; mood.joy = 0; letGo(); view.wide = 1; L.flip = null; shake = 1; L.mode = 'fright'; L.since = now; toss(46, L.x, L.y + .6, L.z + .5, [HUE.red, HUE.redDeep, HUE.gold, HUE.red], 4.6); if (L.on) L.on.dipV -= 3; },
    combo(level, up) { L.heat = level; rich?.air.heat(level); if (up) { view.kick = 1; rich?.air.land(L.x, L.on ? L.on.goal : L.y, L.z, 2 + level); mood.joy = 1.3; ember(60, 3.4, 1.4); L.sqV += 3; toss(14, L.x, L.y + 1, L.z, HEAT[level], 3.2); } },   // 0 is no combo, 4 is the top
    fall() { L.flip = null; L.mode = 'fall'; L.since = now; L.vy = 3.4; },
    glad() { mood.joy = 1.3; mood.shock = 0; },
    cheer() { toss(40, L.x, L.y + 1.6, L.z, [HUE.gold, HUE.cream, HUE.pink, HUE.jade], 4); L.sqV = 5; mood.joy = 1.5; },
    win(name, words) { paintScroll(name, words); L.mode = 'win'; L.since = now; lettuce.visible = false; toss(70, L.x, L.y + 2, L.z + .4, [HUE.leaf, 0xb9e36c, HUE.leaf, HUE.gold], 5); nextBoom = 0; view.wide = .95; },
    update(t, dt) {
      now = t; const k = r => 1 - Math.exp(-dt * r), still = calm.matches;
      // poles rise, dip under the lion and sink away
      let up = 0; poles.forEach((p, i) => { if (!p.keep && p !== L.on && p.id && t - p.used > .7) { p.goal = height() - 9; if (t - p.used > 2) p.id = ''; } p.y = mix(p.y, p.goal, k(p.goal < p.y ? 3 : 15)); p.dipV += (-p.dip * 260 - p.dipV * 15) * dt; p.dip += p.dipV * dt; const y = p.y + p.dip, on = p.id ? 1 : 0; if (on) { const s = p.top; put(post, up, p.x, y - .1, p.z, s, 34, s); put(rims, up, p.x, y, p.z, s, 1, s, 0, i * 2.4); put(tops, up++, p.x, y, p.z, s, 1, s); } }); post.count = rims.count = tops.count = collars.count = up; collars.visible = luxury && post.visible; haze.y.value = view.y;
      post.instanceMatrix.needsUpdate = rims.instanceMatrix.needsUpdate = tops.instanceMatrix.needsUpdate = true;
      const aim = route[0]?.p; halo.visible = !!aim; if (aim) { const s = still ? 1 : 1 + Math.sin(t * 16) * .06; halo.position.set(aim.x, aim.y + aim.dip + .05, aim.z); halo.scale.set(s * aim.top, s * aim.top, 1); } const gilded = filmed(); if (rich) { rich.air.mark.visible = gilded && !!aim; if (aim) { rich.air.mark.position.copy(halo.position); rich.air.mark.scale.setScalar(halo.scale.x); } if (gilded) halo.visible = false; }
      // the lion
      const stand = L.on ? L.on.y + L.on.dip : base(), age = t - L.since; let q = clamp((t - L.t0) / L.len, 0, 1), air = 0, legSwing = 0, open = .31 + Math.max(0, Math.sin(t * 5.2)) * .11, eye = 1.126, lid = -.08, nod = still ? 0 : Math.sin(t * 5.2) * .05, roll = still ? 0 : Math.sin(t * 2.6) * .09, pitch = 0;
      if (L.mode === 'hop') {
        air = Math.sin(Math.PI * q); const e = q * q * (3 - 2 * q); L.x = mix(L.fx, L.tx, e); L.z = mix(L.fz, L.tz, e); L.y = mix(L.fy, stand, e) + air * L.arc; legSwing = air; open = .4 * air + .22; pitch = Math.cos(Math.PI * q) * -.28;
        if (q >= 1) { L.mode = 'idle'; L.since = t; L.sqV = -5.5; if (L.on) L.on.dipV -= 2.6; if (gilded) rich.air.land(L.x, stand, L.z, .4 + L.heat * .5); toss(5, L.x, stand + .06, L.z, [HUE.cream, HUE.gold], 1.7); }
      } else if (L.mode === 'fright') { const j = clamp(age / .42, 0, 1); L.y = stand + Math.sin(Math.PI * j) * .85; eye = 1.3; lid = -.5; open = .75; roll = Math.sin(t * 46) * .16 * (1 - j); legSwing = Math.sin(Math.PI * j) * 1.2; if (age > .7) L.mode = 'idle'; }
      else if (L.mode === 'fall') { L.vy -= 15 * dt; L.y += L.vy * dt; body.rotation.z += dt * 5.5; body.rotation.x -= dt * 2.4; eye = 1.35; lid = -.5; open = .8; legSwing = Math.sin(t * 30); }
      else if (L.mode === 'win') { L.y = stand + Math.abs(Math.sin(age * 5)) * .22 * clamp(2.4 - age, 0, 1); pitch = -.42 * clamp(age * 4, 0, 1); open = age < .9 ? Math.abs(Math.sin(age * 16)) * .8 : .75; const s = clamp((age - .8) / .5, 0, 1); scroll.visible = s > 0; scroll.scale.y = 1 - (1 - s) ** 3 + .001; scroll.position.set(L.x, L.y + 1.32, L.z + 1.28); }
      else { L.x = L.tx; L.z = L.tz; L.y = stand; if (t - L.since > .22) L.want = 0; }
      if (L.mode === 'win' || L.mode === 'fright') L.want = 0;
      let dy = L.want - L.yaw; dy -= Math.round(dy / 6.2832) * 6.2832; L.yaw += dy * k(24); L.sqV += (-L.sq * 330 - L.sqV * 19) * dt; L.sq = clamp(L.sq + L.sqV * dt, -.35, .35); const sq = L.sq + air * .13;
      lion.position.set(L.x, L.y, L.z); lion.rotation.y = L.yaw; lion.scale.set(1 - sq * .5, 1 + sq, 1 - sq * .5); if (L.mode !== 'fall') body.rotation.set(pitch, 0, L.mode === 'fright' ? roll : 0);
      { let a = 0; if (L.flip) { const f = clamp((t - L.flip.t0) / L.flip.len, 0, 1), e = f * f * (3 - 2 * f) * Math.PI * 2; a = e * L.flip.turns; lion.rotation.y += e * L.flip.twist; if (f >= 1) L.flip = null; } if (L.mode !== 'fall') { body.rotation.x += a; body.position.set(0, .72 * (1 - Math.cos(a)) - .2 * Math.sin(a), -.2 * (1 - Math.cos(a)) - .72 * Math.sin(a)); } }   // somersault, turning round the middle of the body

      head.rotation.set(nod - .075 - air * .12 - pitch * .5, still ? 0 : Math.sin(t * 1.3) * .13 + (view.mode === 'play' ? .17 : 0), roll); head.position.y = 1.06 + (still ? 0 : Math.sin(t * 5.2) * .018); jaw.rotation.x = open; tail.rotation.set(Math.sin(t * 7) * .1, 0, still ? 0 : Math.sin(t * 9) * .4); legs.forEach((m, i) => { m.rotation.x = (i < 2 ? -1.05 : 1.05) * legSwing; });
      if (t > blink) blink = t + 1.6 + Math.random() * 2.6; const wink = blink - t < .13 ? 1 : 0; lids.forEach(m => { m.rotation.x = wink ? 1.35 : -1.3 + lid; }); eyes.forEach(m => m.scale.setScalar(wink ? .96 : eye)); ears.forEach((m, i) => { m.rotation.x = Math.sin(t * 8 + i * 2) * .12; m.rotation.z = (i ? -1 : 1) * (.83 + air * .5 + (L.mode === 'fright' ? -.6 : 0)); });
      { const v = 1 / Math.max(dt, .008); for (const a of ['x', 'y', 'z']) { const go = clamp((L[a] - (L['w' + a] ?? L[a])) * v * -.11, -1.1, 1.1); push[a] = mix(push[a], still ? 0 : go + (a === 'x' ? Math.sin(t * 1.9) * .1 : 0), k(11)); L['w' + a] = L[a]; } }   // the fur trails behind, and stirs in the breeze
      if (view.mode === 'menu') mates.forEach((m, i) => { if (!m.lion.visible) return; const s = t + 1.7 * (i + 1); m.lion.position.set(m.on.x, m.on.y + m.on.dip, 0); m.lids.forEach(e => { e.rotation.x = !still && s % 4.3 < .13 ? 1.35 : -1.25; }); if (still) return; m.head.rotation.set(Math.sin(s * 4.6) * .05, Math.sin(s * 1.1) * .14, Math.sin(s * 2.3) * .08); m.jaw.rotation.x = .2 + Math.max(0, Math.sin(s * 4.6)) * .12; m.tail.rotation.set(0, 0, Math.sin(s * 8) * .35); });
      if (lettuce.visible) { const p = lettuce.userData; lettuce.position.set(p.x, p.y, p.z); lettuce.rotation.z = still ? 0 : Math.sin(t * 2.2) * .12; }
      // festival life
      if (t > nextSky) { nextSky = t + 30; dressSky(); }                // the clock goes on while the page is open
      if (townSet.visible) {
        above.update(floor, t, still); if (!still) sea.position.x = Math.sin(t * .05) * 3;
      if (still) mood.joy = mood.shock = 0; else { live.uT.value = t; live.uBeat.value = t * 10.4; } mood.joy = Math.max(L.mode === 'win' ? 1.4 : 0, mood.joy - dt * .8); mood.shock = Math.max(L.mode === 'fall' ? 1 : 0, mood.shock - dt * 1.1); for (const m of ['joy', 'shock']) live[m].value = mix(live[m].value, clamp(mood[m], 0, 1), k(9));   // the crowd feels with the lion
      if (far.visible) lampAt.forEach(([x, y, z, s], i) => put(lamps, i, x, y, z, s, s, s, 0, 0, still ? 0 : Math.sin(t * 1.7 + i) * .1)); lamps.instanceMatrix.needsUpdate = true;
      if (aloft.visible) { wishes.forEach(([x, y, z, s, f], i) => { const wx = x + Math.sin(t * .4 + f) * .7, wy = -8 + (y + t * .55) % 26; put(wish, i, wx, wy, z, s); wishShine.geometry.attributes.position.setXYZ(i, wx, wy - .2 * s, z); }); wish.instanceMatrix.needsUpdate = wishShine.geometry.attributes.position.needsUpdate = true; }
      kites.forEach((o, i) => { o.position.x = o.userData.x + Math.sin(t * .7 + i) * .7; o.position.y = o.userData.y + Math.sin(t * 1.1 + i * 2) * .4; o.rotation.z = Math.sin(t * .9 + i) * .25; });
      }
      bits.forEach((b, i) => { if (b.life > 0) { b.life -= dt; b.vy -= 5.2 * dt; const d = Math.exp(-dt * 1.4); b.vx *= d; b.vz *= d; b.vy = Math.max(b.vy, -1.7); b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.r += dt * 7; put(paper, i, b.x, b.y, b.z, b.s * (gilded ? .55 : 1) * clamp(b.life * 3, 0, 1), undefined, undefined, b.r, b.r * .7, b.r * .4); } else put(paper, i, 0, -99, 0, 0); }); paper.instanceMatrix.needsUpdate = true;
      if (t > nextBoom && !still && townSet.visible && S.lamp < .5) { nextBoom = t + .3; if (L.mode === 'win') { toss(16, L.x + (Math.random() - .5) * 4, L.y + 2.6, L.z - 1, [HUE.red, HUE.gold, HUE.red, HUE.cream], 3.4); Sound.firework(); } }
      if (t > nextBoom && !still && lion.visible && (floor || gilded || L.mode === 'win')) { const won = L.mode === 'win', near = floor > 0; nextBoom = t + (won ? .3 : 1.7) + Math.random() * .9; if (gilded) rich.air.firework(L.x + (Math.random() - .5) * 19, view.y + 1.5 + Math.random() * 6, L.z - 13 - Math.random() * 9, won ? .8 : .52 + Math.random() * .2, won); else firework(L.x + (Math.random() - .5) * (near ? 17 : 30), view.y + (near ? 3 : 12) + Math.random() * 8, L.z - (near ? 14 : 34) - Math.random() * 9, (won ? 1.25 : .85) * (near ? 1 : 1.5)); if (won) Sound.firework(); }
      if (!still && L.mode === 'hop' && (luxury || L.heat || worn)) ember(L.heat + (luxury ? 4 : worn ? 2 : 1), luxury ? .9 : .5);
      for (let i = 0; i < EMBERS; i++) if (elife[i] > 0) { elife[i] -= dt; const a = Math.max(0, elife[i] / .7); for (let j = 0; j < 3; j++) { evel[i * 3 + j] *= Math.exp(-dt * 2.4); epos[i * 3 + j] += evel[i * 3 + j] * dt; ecol[i * 3 + j] = efull[i * 3 + j] * a; } } eg.attributes.position.needsUpdate = eg.attributes.color.needsUpdate = true;
      for (let i = 0; i < SPARKS; i++) if (slife[i] > 0) { slife[i] -= dt; const d = Math.exp(-dt * 1.9), a = Math.max(0, slife[i] / 1.5); for (let j = 0; j < 3; j++) { svel[i * 3 + j] *= d; spos[i * 3 + j] += svel[i * 3 + j] * dt; scol[i * 3 + j] = sfull[i * 3 + j] * a; } svel[i * 3 + 1] -= 2.6 * dt; } sg.attributes.position.needsUpdate = sg.attributes.color.needsUpdate = true;
      // camera: keeps the lion in its box on screen, whatever the shape of the window
      const f = FLOORS[floor], half = Math.tan(FOV * Math.PI / 360), near = view.mode === 'menu', ppm = frameBox.ppm * (near ? 1 : view.wide), c = view.snap ? 1 : 1; view.d = mix(view.d, H / (2 * half * ppm), view.snap ? 1 : k(5)); view.tilt = mix(view.tilt, near ? 5 : f.tilt, view.snap ? 1 : k(5));
      const lead = L.mode === 'hop' ? .55 : 0, gx = mix(L.x, L.tx, lead), gz = mix(L.z, L.tz, lead), gy = L.mode === 'fall' ? view.y : (L.on ? L.on.goal : base()); view.x = mix(view.x, gx, view.snap ? 1 : k(W < 821 ? 15 : 10)); view.z = mix(view.z, gz, view.snap ? 1 : k(9)); view.y = mix(view.y, gy, view.snap ? 1 : k(7)); { const climbed = (view.y - f.up) * f.follow; far.position.y = climbed; for (const o of [river, peaks, palace, sea, aloft]) o.position.y = f.up + climbed; }
      { const on = floor === GOLD; strung.visible = on; cords.forEach((o, i) => { o.visible = on; o.position.set((Math.round(view.x / 6) + i - 1.5) * 6, view.y, view.z - 7); }); if (on) { for (let i = 0; i < STRING; i++) { const o = cords[i % 4].position, y0 = ((i >> 2) + (i % 2) / 2) * SPAN / (STRING / 4), y = y0 + Math.ceil((view.y - SPAN * .4 - y0) / SPAN) * SPAN; put(strung, i, o.x, y, o.z, 1.45, 1.45, 1.45, 0, 0, still ? 0 : Math.sin(t * 1.7 + i) * .06); } strung.instanceMatrix.needsUpdate = true; } }
      view.ox = mix(view.ox, W / 2 - frameBox.cx, view.snap ? 1 : k(7)); view.oy = mix(view.oy, H / 2 - frameBox.cy, view.snap ? 1 : k(7)); view.snap = false; shake = Math.max(0, shake - dt * 2.8); view.lift = still ? 0 : mix(view.lift, air * (.75 + how.rise * .36), k(15)); const sh = still ? 0 : shake * shake * .22, a = view.tilt * Math.PI / 180 + (gilded && !still && !near ? clamp(1 - (t - view.since) / 1.4, 0, 1) ** 3 * .3 + Math.sin(t * .29) * .008 : 0), fy = view.y + .86 + view.lift;
      // Look across the grid so a pole nearer the camera cannot hide the dancer.
      // Luxury films it like a scene: it sweeps in when a place opens, breathes with the lion, leans into a leap and circles the winner.
      const film = gilded && !still && !near, open1 = film ? clamp(1 - (t - view.since) / 1.4, 0, 1) ** 3 : 0, won = film && L.mode === 'win' ? 1 - Math.exp(-age * .8) : 0; view.kick *= Math.exp(-dt * 5.5); view.roll = mix(view.roll, film ? (L.mode === 'fall' ? .16 : L.mode === 'hop' ? -(view.lean || 0) * .022 : 0) : 0, k(8)); view.drop = mix(view.drop, film && L.mode === 'fall' ? 1.5 : 0, k(2.4));
      const angle = (near ? (!staged && !luxury ? .32 : 0) : .42) + (film ? open1 * .75 * view.side + Math.sin(t * .37) * .022 - won * .5 : 0), distance = (view.d + view.lift * .6) * (1 + open1 * .75 - won * .16);
      cam.position.set(view.x + Math.sin(angle) * Math.cos(a) * distance + Math.sin(t * 83) * sh + (near && !still ? Math.sin(t * .5) * .35 : 0), fy + Math.sin(a) * distance + Math.sin(t * 97) * sh, view.z + Math.cos(angle) * Math.cos(a) * distance); cam.lookAt(view.x, fy - view.drop, view.z); if (view.roll) cam.rotateZ(view.roll); cam.fov = FOV * (1 + (still ? 0 : view.kick * .045));
      cam.aspect = W / H; cam.setViewOffset(W, H, view.ox, view.oy, W, H);
      key.position.set(view.x - 5, view.y + 7, view.z + 8); key.target.position.set(view.x, view.y, view.z); back.position.set(view.x + 5, view.y + 6, view.z - 6); back.target.position.copy(key.target.position); sky.position.copy(cam.position);
      if (!townSet.visible) {
        tilt.x = mix(tilt.x, still ? 0 : (near ? pointer.x + Math.sin(t * .23) * .5 : Math.sin(t * .37) * .3 + (angle - .42) * -1.3), k(near ? 3 : 9)); tilt.y = mix(tilt.y, still ? 0 : near ? pointer.y * .7 + Math.sin(t * .31) * .4 : view.lift * -.5, k(near ? 3 : 9));
        night.frame(cam, view, floor, view.y - f.up, still, deep, t, gilded, tilt);
        // Amber festival light with a cool skylight and a bright rim for the fur.
        hemi.color.set(0xe1f4ff); hemi.groundColor.set(0xffb578); hemi.intensity = 1.17;
        key.color.set(0xffeed7); key.intensity = 2.41;
        back.color.set(0xffd28c); back.intensity = 4.1;
        scene.fog.color.set(0x0a4253); scene.fog.near = view.d + 1; scene.fog.far = view.d + 17;
        if (gilded) {
          // Three lights, like on a film set: a lantern from the left, the painted moon behind the lion on its own side, and a cool, dark sky to fill
          const [mx, my] = night.moon, side = clamp((mx - .5) * 2.4, -1, 1) || .6, c = rich.air.flash; hemi.color.set(0x9cc6d6); hemi.groundColor.set(0x8b6c58); hemi.intensity = .82; hemi.color.r += c.r * .8; hemi.color.g += c.g * .8; hemi.color.b += c.b * .8;
          key.color.set(0xfff5e8); key.intensity = 2.5; key.position.set(view.x - 5.5, view.y + 6.4, view.z + 6.4); back.color.set(NIGHTS[night.name.split('.')[0]] || 0xffe9ca); back.intensity = 7.4; back.color.r += c.r * .35; back.color.g += c.g * .35; back.color.b += c.b * .35; back.position.set(view.x + side * 6, view.y + 4 + my * 2.5, view.z - 6.5);
          scene.fog.near = view.d + 3; scene.fog.far = view.d + 24; night.flash = c;
        }
      }
      if (gilded) { cam.updateMatrixWorld(); const back1 = Math.sin(L.yaw) * -.34, back2 = Math.cos(L.yaw) * -.34; rich.air.update(t, view, distance, still); rich.air.follow(L.x + back1, L.y + .62, L.z + back2, !still && (L.mode === 'hop' || !!L.flip) && lion.visible, cam); }
      stars.position.copy(cam.position); moon.position.set(cam.position.x + f.disc[0] * (W < H ? .8 : 2.2), cam.position.y + S.disc[1], cam.position.z - 160); moon.lookAt(cam.position); if (floor === GOLD) moon.scale.setScalar(f.disc[1] * (W < H ? .5 : .85));
    },
    draw() {
      if (!filmed()) return gl.render(scene, cam); const still = calm.matches, mid = view.mode === 'menu' ? [.5, .5] : [frameBox.cx / W, 1 - frameBox.cy / H], [mx, my, seen] = night.moon;
      rich.reel.shoot(scene, cam, tier, { t: now, moon: [mx, my, (view.mode === 'menu' ? .16 : .34) * seen], hit: still ? 0 : shake * shake, rush: still ? 0 : Math.max(0, view.kick - .3) * .9, mid });
    },
    get backdrop() { return night.name; }, get rich() { return rich; },
    warm() { gl.compile(scene, cam); },
    /** Called when the picture can't keep up. Luxury gives up its dearest effects first, and stays Luxury. */
    slowdown() { if (luxury && tier > 0) { tier--; dressUp(); picture(); return; } quality.fur = Math.max(.5, quality.fur - .25); quality.dpr = quality.dpr > 1.5 ? 1.5 : quality.dpr > 1.1 ? 1.1 : quality.dpr; if (quality.dpr <= 1.1) { gl.shadowMap.enabled = false; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); } },
    info: () => gl.info.render, get skin() { return worn; }, get light() { return { hour: hourNow(), lamp: S.lamp, stars: S.stars, place: floor }; }, get height() { return height(); }, get pole() { return L.on && { x: L.on.x, z: L.on.z, y: L.on.y, goal: L.on.goal, top: L.on.top }; }, get flipping() { return !!L.flip; }, timer() {},
  };
  if (luxury && tier > 0) { await enrich(); if (luxury) dressUp(); }
  api.warm(); return api;
}
