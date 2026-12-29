// The 3D models of Lion Leap, sculpted in code when the game loads. No drawing loop in here; world.js places and moves them.
// Three ways to make a shape: P() places a simple solid, sculpt() melts blobs into one smooth skin, fur() grows a pelt on rolls of padding.
import { clamp, mix } from '../engine/pen.js';
import { costume } from './lion-detail.js';

export const HUE = { wine: 0x2a0b1c, maroon: 0x5a1114, red: 0xd22c1c, redDeep: 0x96221c, gold: 0xf6b93a, goldDeep: 0xc8801f, leafGold: 0xffc552, cream: 0xfff2dc, jade: 0x2a8f86, pink: 0xf4698a, leaf: 0x7fd143, ink: 0x1d1020 };
const ZERO = [0, 0, 0], TAU = Math.PI * 2, ease = (a, b, x) => { const q = clamp((x - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };

/* ---------- tools ---------- */
export function kit(T) {
  const sphere = (a = 18, b = 14) => new T.SphereGeometry(1, a, b);
  const G = { BALL: sphere(), PUFF: sphere(9, 7), BEAD: sphere(6, 4), BOX: new T.BoxGeometry(1, 1, 1), REED: new T.CylinderGeometry(1, 1, 1, 7), TUBE: new T.CylinderGeometry(1, 1, 1, 18), CONE: new T.ConeGeometry(1, 1, 14) };
  /** A solid: geometry, colour (or [root, tip] for shapes with a `tone`), place, size, turn. */
  const P = (g, c, x = 0, y = 0, z = 0, s = 1, r = ZERO) => ({ g, c, p: [x, y, z], s: Array.isArray(s) ? s : [s, s, s], r });
  const under = (parts, x, y, z, ry = 0, s = 1) => { const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s)); return parts.map(p => ({ ...p, m: p.m ? m.clone().multiply(p.m) : m })); };
  /** Many parts, one mesh. Colours are kept per corner, and for people also the rig: which dye and which limb. */
  function bake(parts) {
    const pos = [], nor = [], col = [], rig = parts.some(p => p.rig) && [], idx = [], m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), c = new T.Color(), d = new T.Color(), v = new T.Vector3();
    for (const a of parts) {
      const g = a.g.index && !rig ? a.g.toNonIndexed() : a.g.clone(), first = pos.length / 3, own = g.attributes.color, tone = g.attributes.tone, two = Array.isArray(a.c); m.compose(v.set(...a.p), q.setFromEuler(e.set(...a.r)), new T.Vector3(...a.s)); if (a.m) m.premultiply(a.m); g.applyMatrix4(m); c.set(two ? a.c[0] : a.c ?? 0xffffff); d.set(two ? a.c[1] : a.c ?? 0xffffff);
      const A = g.attributes.position.array, B = g.attributes.normal.array;
      for (let i = 0, k = 0; i < A.length; i += 3, k++) { pos.push(A[i], A[i + 1], A[i + 2]); nor.push(B[i], B[i + 1], B[i + 2]); const t = tone ? tone.getX(k) : 1; let r = mix(c.r, d.r, t), l = mix(c.g, d.g, t), b = mix(c.b, d.b, t); if (own) { r *= own.getX(k); l *= own.getY(k); b *= own.getZ(k); } col.push(r, l, b); if (rig) rig.push(...(a.rig || [0, 0])); }
      if (rig) for (const i of g.index.array) idx.push(first + i);
    }
    const out = new T.BufferGeometry(); if (rig) { out.setAttribute('rig', new T.Float32BufferAttribute(rig, 2)); out.setIndex(idx); } out.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return out;
  }
  /** A grid bent into a surface. f(u, v) gives [x, y, z, tone], u and v from 0 to 1. */
  function sheet(nu, nv, f) {
    const pos = [], tone = [], idx = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [x, y, z, t = 1] = f(i / nu, j / nv); pos.push(x, y, z); tone.push(t); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('tone', new T.Float32BufferAttribute(tone, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const turned = (points, n = 20) => new T.LatheGeometry((points[0][1] > points[points.length - 1][1] ? [...points].reverse() : points).map(p => new T.Vector2(...p)), n);   // always faces outwards
  const wire = (points, r, n = 24, sides = 5, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), closed), n, r, sides, closed);

  /* blobs: { at, r, c, k = how softly it melts in, twin = mirrored, cut = carves instead, turn } */
  function clay(blobs) {
    const list = blobs.map(b => ({ k: .08, ...b, inv: b.turn && new T.Matrix4().makeRotationFromEuler(new T.Euler(...b.turn)).invert().elements, col: new T.Color(b.c) }));
    const one = (b, x, y, z) => { x = (b.twin ? Math.abs(x) : x) - b.at[0]; y -= b.at[1]; z -= b.at[2]; if (b.inv) { const e = b.inv, X = e[0] * x + e[4] * y + e[8] * z, Y = e[1] * x + e[5] * y + e[9] * z; z = e[2] * x + e[6] * y + e[10] * z; x = X; y = Y; } const [r, s, t] = b.r, k0 = Math.hypot(x / r, y / s, z / t), k1 = Math.hypot(x / r / r, y / s / s, z / t / t); return k1 < 1e-6 ? -Math.min(r, s, t) : k0 * (k0 - 1) / k1; };
    function field(x, y, z) { let d = 9; for (const b of list) { const e = one(b, x, y, z), k = b.k; if (b.cut) { const h = clamp(.5 - .5 * (d + e) / k, 0, 1); d = mix(d, -e, h) + k * h * (1 - h); } else { const h = clamp(.5 + .5 * (d - e) / k, 0, 1); d = mix(d, e, h) - k * h * (1 - h); } } return d; }
    function paint(x, y, z, out) { let d = 9; for (const b of list) { const e = one(b, x, y, z), k = b.k; let h; if (b.cut) { h = clamp(.5 - .5 * (d + e) / k, 0, 1); d = mix(d, -e, h) + k * h * (1 - h); } else { h = clamp(.5 + .5 * (d - e) / k, 0, 1); d = mix(d, e, h) - k * h * (1 - h); } out.lerp(b.col, ease(.3, .7, h)); } return out; }
    const slope = (x, y, z, e = .004) => { const a = field(x + e, y, z) - field(x - e, y, z), b = field(x, y + e, z) - field(x, y - e, z), c = field(x, y, z + e) - field(x, y, z - e), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
    /** How far forward the surface is at (x, y), looked at from the front. */
    const front = (x, y, from = 1.2) => { let z = from; for (let i = 0; i < 60; i++) { const d = field(x, y, z); if (d < .001) break; z -= d * .8; } return z; };
    return { field, paint, slope, front };
  }
  /** Turns clay into a mesh: a corner in every grid cell the skin runs through, pulled onto the skin, then joined up. */
  function sculpt({ field, paint, slope }, [x0, y0, z0, x1, y1, z1], cell, shade = .1) {
    const nx = Math.ceil((x1 - x0) / cell) + 1, ny = Math.ceil((y1 - y0) / cell) + 1, nz = Math.ceil((z1 - z0) / cell) + 1, F = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), at = (i, j, k) => i + nx * (j + ny * k), pos = [], nor = [], col = [], idx = [], c = new T.Color();
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[at(i, j, k)] = field(x0 + i * cell, y0 + j * cell, z0 + k * cell);
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let n = 0, sx = 0, sy = 0, sz = 0; const f = q => F[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))];
      for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) { if (a & bit) continue; const b = a | bit, p = f(a), q = f(b); if (p < 0 === q < 0) continue; const t = p / (p - q); n++; sx += (a & 1) + (bit === 1 ? t : 0); sy += (a >> 1 & 1) + (bit === 2 ? t : 0); sz += (a >> 2) + (bit === 4 ? t : 0); }
      if (!n) continue; let x = x0 + (i + sx / n) * cell, y = y0 + (j + sy / n) * cell, z = z0 + (k + sz / n) * cell, s = slope(x, y, z); const d = clamp(field(x, y, z), -cell, cell); x -= s[0] * d; y -= s[1] * d; z -= s[2] * d; s = slope(x, y, z);
      const dark = clamp(.5 + .5 * field(x + s[0] * shade, y + s[1] * shade, z + s[2] * shade) / shade, .35, 1); paint(x, y, z, c.set(0xffffff)); id[at(i, j, k)] = pos.length / 3; pos.push(x, y, z); nor.push(...s); col.push(c.r * dark, c.g * dark, c.b * dark);
    }
    const quad = (a, b, c, d, flip) => flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d);
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const o = F[at(i, j, k)] < 0;
      if (o !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !o);
      if (o !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !o);
      if (o !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !o);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
  }
  return { ...G, sphere, P, under, bake, sheet, turned, wire, clay, sculpt };
}

/* ---------- the finishes. Gold needs something to reflect: a small bright courtyard ---------- */
export function finishes(T, gl) {
  const room = new T.Scene(), glowing = (c, k, x, y, z, s) => { const o = new T.Mesh(new T.SphereGeometry(s, 10, 8), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) })); o.position.set(x, y, z); room.add(o); };
  const dome = new T.SphereGeometry(20, 24, 16), p = dome.attributes.position, col = [], c = new T.Color(), up = new T.Color(0x9fb6b8), mid = new T.Color(0xd9ccb0), low = new T.Color(0x6e4a35); for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 20; c.copy(mid).lerp(y > 0 ? up : low, Math.min(1, Math.abs(y) * 2)); col.push(c.r, c.g, c.b); } dome.setAttribute('color', new T.Float32BufferAttribute(col, 3)); room.add(new T.Mesh(dome, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  glowing(0xfff0d0, 14, 6, 9, 9, 2.4); glowing(0xffe2b8, 5, -10, 4, 6, 2); glowing(0xfff6e4, 5, 0, 13, 0, 3);
  const pm = new T.PMREMGenerator(gl), env = pm.fromScene(room, .03).texture; pm.dispose();
  const std = o => new T.MeshStandardMaterial({ vertexColors: true, ...o });
  // walls, roofs and leaves are never one flat colour: patches, brush marks and rain stains
  const matte = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); matte.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying vec3 vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vUp = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vAt; varying vec3 vUp; float dice(vec3 p){ return fract(sin(dot(p, vec3(12.98, 78.23, 37.72))) * 43758.5); } float patchy(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(dice(i), dice(i + vec3(1,0,0)), f.x), mix(dice(i + vec3(0,1,0)), dice(i + vec3(1,1,0)), f.x), f.y), mix(mix(dice(i + vec3(0,0,1)), dice(i + vec3(1,0,1)), f.x), mix(dice(i + vec3(0,1,1)), dice(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float worn = patchy(vAt * .9) * .55 + patchy(vAt * vec3(5., .7, 5.)) * .3 * (1. - abs(vUp.y)) + patchy(vAt * 7.) * .2; diffuseColor.rgb *= .74 + .5 * worn; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.33))), .16 * patchy(vAt * .5));`); };
  return { env, clay: std({ roughness: .55 }), fur: furMaterial(T), gild: std({ roughness: .25, metalness: .63, envMapIntensity: 1.5 }), gloss: std({ roughness: .1 }), matte, glow: new T.MeshBasicMaterial({ vertexColors: true }), lit: new T.MeshLambertMaterial({ vertexColors: true, emissive: 0xff5a1e, emissiveIntensity: .3 }) };
}

/* ---------- fur: the same skin drawn many times, each layer a little further out, showing only the strands that reach that far ---------- */
export const SHELLS = 32;
/** A small 3D block of strands that repeats. Red: how tall the strand is here. Green: which strand. */
function strands(T) {
  const N = 64, G = 16, cell = N / G, seed = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, dots = Array.from({ length: G ** 3 }, (_, i) => [seed(i * 4), seed(i * 4 + 1), seed(i * 4 + 2), seed(i * 4 + 3)]), data = new Uint8Array(N ** 3 * 2);
  for (let z = 0, o = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, o += 2) {
    const cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell); let best = 9, id = 0;
    for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const d = dots[(cx + i + G) % G + G * ((cy + j + G) % G + G * ((cz + k + G) % G))], r = (cx + i + d[0] - x / cell) ** 2 + (cy + j + d[1] - y / cell) ** 2 + (cz + k + d[2] - z / cell) ** 2; if (r < best) { best = r; id = d[3]; } }
    data[o] = 255 * clamp((1 - best * 1.5) * (.62 + id * .38), 0, 1); data[o + 1] = id * 255;
  }
  const t = new T.Data3DTexture(data, N, N, N); t.format = T.RGFormat; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
export function furMaterial(T) {
  const push = { value: new T.Vector3() }, lux = { value: 0 }, groom = { value: 0 }, tex = { value: strands(T) }, m = new T.MeshLambertMaterial({ vertexColors: true, alphaToCoverage: true });
  m.onBeforeCompile = s => {
    s.uniforms.uPush = push; s.uniforms.uStrand = tex; s.uniforms.uLux = lux; s.uniforms.uGroom = groom;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aComb; attribute float aShell; uniform vec3 uPush; uniform float uGroom; varying vec3 vRest, vComb; varying float vH;`)
      .replace('#include <beginnormal_vertex>', `vRest = position; vH = aShell;
      vec3 lean = aComb.xyz + .34 * vec3(sin(position.y * 31. + position.z * 17.), sin(position.z * 27. + position.x * 23.), sin(position.x * 33. + position.y * 19.)) + transpose(mat3(modelMatrix)) * uPush;
      // Twist the comb at the tips of each lock. Moving the roots as well makes the pelt slide.
      if (uGroom > .5) {
        float w = dot(position, vec3(54., 27., 22.)) + 1.3 * aShell;
        lean += .26 * aShell * vec3(sin(w), cos(w + position.x * 21.), sin(w + position.z * 18.));
      }
      vec3 objectNormal = normalize(normal + lean * aShell * .35); vComb = mat3(modelViewMatrix) * (normal * .5 + lean * (.6 + aShell));`)
      .replace('#include <begin_vertex>', `vec3 transformed = position + aComb.w * (normal * aShell * .8 + lean * (aShell * .6 + aShell * aShell * .4)) * .66 * (.82 + .3 * sin(position.x * 41. + position.y * 37. + position.z * 29.));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform highp sampler3D uStrand; uniform float uLux; varying vec3 vRest, vComb; varying float vH;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 hair = texture(uStrand, vRest * 5.2, .5).rg; float lock = texture(uStrand, vRest * .95).r; float tall = hair.r * (.72 + .5 * lock); if (uLux > .5) tall *= .64 + .62 * texture(uStrand, vRest * 11.7 + 3.1).r;
      float edge = (tall - vH * .8) / max(fwidth(tall), .05); if (edge < -.5) discard; diffuseColor.a = clamp(edge + .5, 0., 1.);
      diffuseColor.rgb *= mix(mix(vec3(.74, .56, .43), vec3(.40, .31, .25), uLux), vec3(1.), smoothstep(0., .8, vH)) * (1. + uLux * vec3(.1, .13, .17)) * (.87 + .13 * hair.g) * (.93 + .13 * lock);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float rim = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 2.5); totalEmissiveRadiance += diffuseColor.rgb * (rim * .58 + .08) * vH * (1. - uLux * .82);
      if (uLux > .5) {   // Luxury: each hair shines along its length, and light from behind glows through the tips
        vec3 eyeTo = normalize(vViewPosition), hairTo = normalize(vComb);
        for (int i = 0; i < 2; i++) { vec3 to = directionalLights[i].direction, bis = normalize(to + eyeTo); float th = dot(hairTo, bis), s = sqrt(max(0., 1. - th * th)); if (emissive.r > .001) totalEmissiveRadiance += directionalLights[i].color * mix(diffuseColor.rgb, vec3(1.), .18) * vH * (pow(s, 90.) * .5 + pow(s, 16.) * .13) * smoothstep(-.4, .6, dot(normal, to)); totalEmissiveRadiance += directionalLights[i].color * vH * ((pow(s, 110.) * .05 + pow(s, 22.) * .022 * hair.g) * smoothstep(-.3, .5, dot(normal, to)) + diffuseColor.rgb * rim * vH * smoothstep(-.55, .75, dot(-eyeTo, to)) * .42); }
      }`);
  };
  m.userData.push = push.value; m.userData.lux = lux; m.userData.groom = groom; return m;
}

/* ---------- cloth, painted on canvas when the game loads: thread work, sequins, painted eyes ---------- */
const hex = c => '#' + c.toString(16).padStart(6, '0');
function paintings(T) {
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(77);
  const art = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  const weave = (k, w, h, a = .1) => { for (let i = 0; i < w * h / 26; i++) { k.fillStyle = rnd() < .5 ? `rgba(60,10,0,${a})` : `rgba(255,220,170,${a * .8})`; k.fillRect(rnd() * w, rnd() * h, 2.4, 1.1); } };
  const sequins = (k, x, y, r, n) => { for (let i = 0; i < n; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * r; k.fillStyle = ['#fff3b8', '#ffd45e', '#c97a12', '#f7b52f'][rnd() * 4 | 0]; k.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, 2.2, 2.2); } };
  /** One stitched line: dark underlay, gold thread, light on top. */
  const thread = (k, wide, path) => { for (const [c, w, o] of [['#8c3208', 1.7, 1.5], ['#e39a1c', 1.15, 0], ['#ffdc7a', .42, -.8]]) { k.save(); k.translate(0, o); k.strokeStyle = c; k.lineWidth = wide * w; k.lineCap = k.lineJoin = 'round'; k.beginPath(); path(k); k.stroke(); k.restore(); } };
  const curl = (x, y, r, turns, from, way = 1) => k => { for (let i = 0; i <= 44; i++) { const q = i / 44, a = from + way * q * turns * TAU, d = r * (1 - q * .86); k[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d); } };
  /** Coat cloth. u runs round the body and repeats, v runs from the spine to the hem. */
  const cloth = (top, low) => { const t = art(512, 512, (k, w, h) => {
    const g = k.createLinearGradient(0, 0, 0, h); g.addColorStop(0, hex(top)); g.addColorStop(1, hex(low)); k.fillStyle = g; k.fillRect(0, 0, w, h);
    k.globalAlpha = .13; k.strokeStyle = '#ffd98a'; k.lineWidth = 3; for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { k.beginPath(); k.arc(x * 64 + (y % 2) * 32, y * 60, 20, 0, 7); k.moveTo(x * 64 + (y % 2) * 32 + 9, y * 60); k.arc(x * 64 + (y % 2) * 32, y * 60, 9, 0, 7); k.stroke(); } k.globalAlpha = 1; weave(k, w, h);
    for (const s of [0, 256]) { thread(k, 7, curl(s + 84, 262, 48, 1.7, 1.2)); thread(k, 7, curl(s + 176, 300, 36, 1.6, 2, -1)); thread(k, 6, c => { c.moveTo(s + 100, 308); c.quadraticCurveTo(s + 128, 352, s + 160, 332); }); thread(k, 5, curl(s + 128, 196, 22, 1.5, 0)); }
    for (const [y, a, l] of [[404, 15, 8], [434, 15, 5]]) thread(k, l, c => { for (let x = -10; x <= 522; x += 8) c[x < 0 ? 'moveTo' : 'lineTo'](x, y + Math.sin(x / 512 * TAU * 4) * a); });
  }); t.wrapS = T.RepeatWrapping; return t; };
  /** The crown of the head: red felt with a mirrored spray of curls. */
  const crown = art(1024, 1024, (k, w, h) => { k.fillStyle = '#cf2a17'; k.fillRect(0, 0, w, h); weave(k, w, h, .13); for (const m of [1, -1]) { k.save(); k.translate(512, 0); k.scale(m, 1);
    const spray = y => { thread(k, 9, curl(92, y, 44, 1.6, 2.6)); thread(k, 9, curl(200, y - 26, 54, 1.7, 2.4)); thread(k, 8, curl(312, y + 14, 42, 1.5, 3)); thread(k, 8, c => { c.moveTo(16, y + 52); c.bezierCurveTo(110, y + 92, 190, y + 14, 330, y + 72); }); thread(k, 6, curl(140, y + 98, 26, 1.4, 1)); thread(k, 6, curl(252, y + 96, 24, 1.4, 2, -1)); };
    spray(330); spray(560); spray(800); k.restore(); } });
  /** The eye, from the reference: pink, dark teal, white, teal, sequins, brown and a big wet pupil. */
  const eye = art(512, 512, (k) => { const ring = (r, c) => { k.fillStyle = c; k.beginPath(); k.arc(256, 256, r, 0, 7); k.fill(); }; k.fillStyle = '#e8486a'; k.fillRect(0, 0, 512, 512);
    ring(236, '#0f5d6d'); ring(216, '#fffdf6'); ring(184, '#138b8d'); ring(162, '#0b5a63'); ring(154, '#e9a326'); sequins(k, 256, 256, 152, 2600);
    const b = k.createRadialGradient(256, 290, 20, 256, 256, 126); b.addColorStop(0, '#a4551d'); b.addColorStop(.6, '#5e2510'); b.addColorStop(1, '#2d0f08'); ring(126, b); ring(80, '#170706'); const s = k.createLinearGradient(0, 30, 0, 250); s.addColorStop(0, 'rgba(30,5,20,.6)'); s.addColorStop(1, 'rgba(30,5,20,0)'); ring(256, s); });
  const glitter = (base) => art(256, 256, (k) => { k.fillStyle = base; k.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { k.fillStyle = `rgba(${rnd() < .6 ? '255,250,215' : '150,75,0'},${.12 + rnd() * .4})`; k.fillRect(rnd() * 256, rnd() * 256, 2.4, 2.4); } });
  return { cloth, crown, eye, gold: glitter('#f7b32c'), jade: glitter('#1d9c8d') };
}

/* ---------- the lion ---------- */
export function buildLion(T, K, F) {
  const { BALL, PUFF, BEAD, TUBE, CONE, P, bake, turned, wire, sheet, clay, sculpt } = K, art = paintings(T);
  const lion = new T.Group(), body = new T.Group(), head = new T.Group(), jaw = new T.Group(), tail = new T.Group(), hideMat = F.clay.clone(); hideMat.userData.skin = true; lion.add(body); head.name = 'head'; jaw.name = 'jaw'; tail.name = 'tail'; body.add(head, tail); head.add(jaw);
  const add = (to, mat, parts) => { const o = new T.Mesh(Array.isArray(parts) ? bake(parts) : parts, typeof mat === 'string' ? F[mat] : mat); o.castShadow = mat !== 'gloss'; o.receiveShadow = true; to.add(o); return o; };
  const cloths = [];
  const each = (n, f) => Array.from({ length: n }, (_, i) => f(i, i / n)).flat(), pair = f => [-1, 1].flatMap(f), felt = (map, o) => { const m = new T.MeshStandardMaterial({ map, roughness: .78, side: T.DoubleSide, ...o }); m.userData.felt = true; if (map !== art.crown) cloths.push([m, map]); return m; };
  const RED = 0xcf2a17, ORANGE = 0xdf5f16, IVORY = 0xf4e6cf, BROWN = 0x3a1c12;

  /* A roll of padding along a line, thick where you say. Fur is combed along it (`along`), and by `way`. */
  const roll = (points, thick, { n = 18, sides = 9, closed = false, len = .08, along = 0, way = [0, 0, 0], split = 0, c = IVORY } = {}) => {
    const line = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), closed), pos = [], nor = [], comb = [], idx = [], X = new T.Vector3(), Y = new T.Vector3(), frames = line.computeFrenetFrames(n, closed), fat = q => { if (typeof thick === 'number') return thick; const a = q * (thick.length - 1), i = Math.min(thick.length - 2, Math.floor(a)), s = a - i, e = s * s * (3 - 2 * s); return mix(thick[i], thick[i + 1], e); };
    for (let j = 0; j <= n; j++) { const q = j / n, p = line.getPointAt(q), t = frames.tangents[j], r = fat(q), dir = split ? clamp((q - .5) * 9, -1, 1) : 1; X.copy(frames.normals[j]); Y.copy(frames.binormals[j]); for (let i = 0; i <= sides; i++) { const a = i / sides * TAU, x = X.x * Math.cos(a) + Y.x * Math.sin(a), y = X.y * Math.cos(a) + Y.y * Math.sin(a), z = X.z * Math.cos(a) + Y.z * Math.sin(a); pos.push(p.x + x * r, p.y + y * r, p.z + z * r); nor.push(x, y, z); const w = typeof way === 'function' ? way(p.x, p.y, p.z, x, y, z) : way; comb.push(t.x * along * dir + w[0], t.y * along * dir + w[1], t.z * along * dir + w[2], len * clamp(r * 26, .35, 1)); } }
    for (let j = 0; j < n; j++) for (let i = 0; i < sides; i++) { const a = j * (sides + 1) + i, b = a + 1, d = a + sides + 1; idx.push(a, b, d + 1, a, d + 1, d); }
    if (!closed) for (const [j, k] of [[0, 1], [n, -1]]) { const p = line.getPointAt(j / n), t = frames.tangents[j], at = pos.length / 3, r = fat(j / n); pos.push(p.x - t.x * r * .5 * k, p.y - t.y * r * .5 * k, p.z - t.z * r * .5 * k); nor.push(-t.x * k, -t.y * k, -t.z * k); comb.push(0, 0, 0, len * .6); for (let i = 0; i < sides; i++) { const a = j * (sides + 1) + i; k > 0 ? idx.push(at, a + 1, a) : idx.push(at, a, a + 1); } }
    return { pos, nor, comb, idx, c };
  };
  /** Fur on a ready-made shape. */
  const hide = (geo, { len = .08, way = [0, 0, 0], c = IVORY } = {}) => { const p = geo.attributes.position, m = geo.attributes.normal, comb = []; for (let i = 0; i < p.count; i++) { const w = typeof way === 'function' ? way(p.getX(i), p.getY(i), p.getZ(i), m.getX(i), m.getY(i), m.getZ(i)) : way; comb.push(w[0], w[1], w[2], len); } return { pos: Array.from(p.array), nor: Array.from(m.array), comb, idx: Array.from(geo.index.array), c }; };
  const pelts = [];
  /** Sews rolls and hides into one pelt: a solid skin that throws the shadow, and the fur layers over it. */
  function fur(to, parts, at = [0, 0, 0]) {
    const pos = [], nor = [], comb = [], col = [], idx = [], c = new T.Color(); for (const p of parts) { const from = pos.length / 3; c.set(p.c); for (let i = 0; i < p.pos.length; i += 3) { pos.push(p.pos[i] + at[0], p.pos[i + 1] + at[1], p.pos[i + 2] + at[2]); col.push(c.r, c.g, c.b); } nor.push(...p.nor); comb.push(...p.comb); for (const i of p.idx) idx.push(i + from); }
    const f = (a, n) => new T.Float32BufferAttribute(a, n), skin = new T.BufferGeometry(); skin.setAttribute('position', f(pos, 3)); skin.setAttribute('normal', f(nor, 3)); skin.setAttribute('color', f(col.map((v, i) => v * [.72, .6, .52][i % 3]), 3)); skin.setIndex(idx); const base = new T.Mesh(skin, hideMat); base.castShadow = true;
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', skin.attributes.position); g.setAttribute('normal', skin.attributes.normal); g.setAttribute('color', f(col, 3)); g.setAttribute('aComb', f(comb, 4)); g.setIndex(skin.index); g.setAttribute('aShell', new T.InstancedBufferAttribute(new Float32Array(SHELLS), 1));
    const o = new T.Mesh(g, F.fur); o.frustumCulled = false; o.receiveShadow = true; to.add(base, o); pelts.push(g); return o;
  }
  /** How many layers to draw. The outermost goes first, so it hides the ones below. */
  const layers = n => { for (const g of pelts) { if (g.instanceCount === n) continue; const a = g.attributes.aShell; for (let i = 0; i < n; i++) a.array[i] = (n - i) / n; a.needsUpdate = true; g.instanceCount = n; } };
  const ring = (r, y, n = 12, x = 0, z = 0, flat = 1) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * r, y, z + Math.sin(i / n * TAU) * r * flat]);

  /* body: a red vest under three saddle cloths with wavy, fur-trimmed hems */
  const torso = clay([{ at: [0, .6, .14], r: [.36, .34, .32], c: RED }, { at: [0, .66, -.26], r: [.4, .37, .44], c: RED, k: .16 }, { at: [0, .62, -.62], r: [.36, .35, .31], c: ORANGE, k: .16 }]);
  add(body, 'clay', [P(sculpt(torso, [-.5, .15, -1.05, .5, 1.12, .56], .06))]);
  const onBody = (from, th, ph, lift) => { const d = [Math.cos(ph) * Math.sin(th), Math.sin(ph), Math.cos(ph) * Math.cos(th)]; let s = .1; for (let i = 0; i < 22; i++) s -= (torso.field(from[0] + d[0] * s, from[1] + d[1] * s, from[2] + d[2] * s) - lift); return [from[0] + d[0] * s, from[1] + d[1] * s, from[2] + d[2] * s]; };
  const saddle = (map, from, low, waves, high, lift, trim) => {
    const hem = th => low + Math.sin(th * waves) * high, flare = v => lift + v ** 3 * .035, g = sheet(54, 9, (u, v) => { const th = u * TAU; return onBody(from, th, mix(Math.PI / 2 - .02, hem(th), v), flare(v)); }), uv = []; for (let j = 0; j <= 9; j++) for (let i = 0; i <= 54; i++) uv.push(i / 54 * 4, 1 - j / 9); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); add(body, felt(map), g);
    return roll(Array.from({ length: 40 }, (_, i) => { const th = i / 40 * TAU; return onBody(from, th, hem(th), flare(1) + .004); }), trim, { n: 76, sides: 7, closed: true, len: .062, way: (x, y, z, a, b, c) => [a * .2, -.75, c * .2] });
  };
  fur(body, [saddle(art.cloth(0xd9480f, 0xe0661a), [0, .62, -.28], -.34, 9, .11, .035, .043), saddle(art.cloth(0xf0a01e, 0xe58a17), [0, .64, -.26], .05, 8, .12, .07, .043), saddle(art.cloth(0xd13c12, 0xdb5a14), [0, .7, .1], .52, 7, .14, .1, .045)]);

  /* head */
  head.position.set(0, 1.0, .42); head.scale.set(1.08, .96, 1);
  const EYE = [.3, .13, .37], skull = clay([{ at: [0, .14, -.02], r: [.53, .45, .47], c: RED }, { at: [0, .02, .3], r: [.42, .27, .3], c: RED, k: .12 }, { at: [0, .2, .42], r: [.13, .24, .16], c: RED, k: .08 }, { at: [0, -.3, .4], r: [.35, .17, .44], c: 0x4a0a10, k: .03, cut: true }, { at: EYE, r: [.215, .215, .2], c: 0xe8486a, k: .02, twin: true, cut: true }]);
  { const g = sculpt(skull, [-.62, -.42, -.56, .62, .66, .7], .04, .07), p = g.attributes.position, uv = []; for (let i = 0; i < p.count; i++) uv.push(.5 + p.getX(i) / 1.24, .5 + Math.atan2(p.getZ(i) + .02, p.getY(i) - .1) / -4.4); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); const c = g.attributes.color; for (let i = 0; i < c.count; i++) { const k = clamp(c.getX(i) / .62, .45, 1), deep = c.getY(i) < .012 && p.getY(i) < -.1 && p.getZ(i) > 0 ? .4 : 1; c.setXYZ(i, k * deep, k * deep, k * deep); } add(head, felt(art.crown, { vertexColors: true, side: T.FrontSide }), g); }
  const front = (x, y, lift = .01) => [x, y, skull.front(x, y) + lift];
  add(head, 'clay', [P(BALL, 0x5c0d12, 0, -.24, .2, [.38, .15, .34])]).name = 'mouth';
  // the fur of the face: brows that sweep up from the nose, a soft ring under each eye, and one great moustache
  fur(head, [
    ...pair(k => [roll([[k * .127, .23, .56], [k * .224, .39, .58], [k * .36, .445, .47], [k * .52, .396, .3], [k * .6, .22, .17], [k * .61, .06, .13]], [.045, .097, .132, .13, .108, .064], { n: 22, sides: 10, len: .138, along: .85, way: [k * .25, .28, .1] }),
      roll([[k * .1, .02, .6], [k * .2, -.07, .6], [k * .35, -.09, .53], [k * .5, -.01, .37], [k * .6, .08, .18]], [.028, .05, .06, .062, .05], { n: 16, sides: 8, len: .075, along: .8, way: [k * .2, -.4, 0] })]),
    roll([[-.6, -.19, .2], [-.48, -.172, .42], [-.26, -.125, .61], [0, -.09, .68], [.26, -.125, .61], [.48, -.172, .42], [.6, -.19, .2]], [.05, .12, .14, .105, .14, .12, .05], { n: 34, sides: 11, len: .115, along: .85, split: 1, way: [0, -.45, .05] }),
    // the ruff where the head meets the body
    roll(Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU; return [Math.cos(a) * .4, .1 + Math.sin(a) * .36, -.36]; }), .105, { n: 34, sides: 8, closed: true, len: .12, way: (x, y) => [x * 1.1, (y - .1) * 1.1 - .2, -.9] }),
    // The little tuft on the crown.
    hide(new T.SphereGeometry(.132, 16, 12).scale(1,.86,1).translate(0,.835,.065), { len:.09, way:(x,y,z)=>[x,1,z] }),
    // horn trim
    roll(ring(.172, .535, 12, 0, .04), .052, { n: 22, sides: 7, closed: true, len: .06, way: (x, y, z) => [x * 2, -.3, (z - .04) * 2] }), roll(ring(.108, .7, 10, 0, .055), .043, { n: 18, sides: 7, closed: true, len: .05, way: (x, y, z) => [x * 2, -.3, (z - .05) * 2] }),
    // round the jewel over each ear
    ...pair(k => roll(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU; return [k * (.555 - Math.abs(Math.cos(a)) * .012), -.08 + Math.sin(a) * .125, -.04 + Math.cos(a) * .115]; }), .05, { n: 22, sides: 7, closed: true, len: .07, way: (x, y, z) => [k * .2, (y + .08) * 6, (z + .04) * 6] })),
  ]);
  // horn, brow jewel, ear jewels, feelers
  add(head, 'clay', [P(turned([[.17, 0], [.15, .08], [.11, .2], [.1, .24]], 20), RED, 0, .53, .045), P(turned([[.1, 0], [.108, .025], [.098, .09], [.09, .1]], 20), 0xe8690f, 0, .75, .055), ...pair(k => [P(new T.TorusGeometry(.083, .014, 8, 26), 0xd52a55, k * .592, -.08, -.04, 1, [0, k * Math.PI / 2, 0]), P(BALL, 0xe8690f, k * .3, .535, .1, [.05, .045, .045]), P(turned([[.02, 0], [.045, -.05], [.055, -.2], [.001, -.2]], 9), [0xb83a08, 0xf07a1c], k * .585, -.27, -.05)]), P(new T.TorusGeometry(.108, .013, 8, 34), 0xc4203c, ...front(0, .33, .024), 1, [-.36, 0, 0])]);
  const petals = each(20, i => { const a = i / 20 * TAU, [x, y, z] = front(0, .33, .004), s = Math.sin(a) * .134; return P(PUFF, 0xf3b52e, x + Math.cos(a) * .134, y + s * .936, z + s * -.35, [.03, .021, .026], [-.36, 0, a]); });
  add(head, 'gild', [...petals, ...pair(k => [P(BALL, 0xf0a51f, k * .335, .6, .1, .05), P(new T.TorusGeometry(.062, .015, 8, 24), 0xf3b52e, k * .592, -.08, -.04, 1, [0, k * Math.PI / 2, 0]), P(TUBE, 0xd98a18, k * .588, -.255, -.05, [.022, .03, .022])])]);
  const gem = (map) => new T.MeshPhysicalMaterial({ map, roughness: .3, clearcoat: 1, clearcoatRoughness: .12 }), jade = gem(art.jade), gold = new T.MeshStandardMaterial({ map: art.gold, roughness: .38, metalness: .35 });
  { const m = add(head, jade, new T.SphereGeometry(.1, 28, 18)); m.name = 'mirror'; m.position.set(...front(0, .33, .012)); m.scale.z = .5; m.rotation.x = -.36; const tip = add(head, gold, turned([[.09, 0], [.092, .04], [.075, .1], [.04, .14], [.001, .152]], 20)); tip.position.set(0, .825, .06); tip.scale.y = .52; }
  pair(k => { const m = add(head, jade, BALL); m.scale.set(.032, .056, .052); m.position.set(k * .596, -.08, -.04); return []; });
  add(head, 'gloss', pair(k => each(12, i => { const a = i / 12 * TAU; return P(BEAD, 0xffc9d4, k * .605, -.08 + Math.sin(a) * .083, -.04 + Math.cos(a) * .083, .009); })));
  // the nose: a gold drum between two jade scrolls, with a pompom each side
  { const y = .045, z = .7, drum = add(head, gold, turned([[.052, -.1], [.074, -.07], [.082, 0], [.074, .07], [.052, .1]], 24)); drum.rotation.z = Math.PI / 2; drum.position.set(0, y, z);
    const across = [0, 0, Math.PI / 2], spiral = k => wire(Array.from({ length: 26 }, (_, i) => { const q = i / 25, a = (k > 0 ? 0 : Math.PI) + k * q * 11, r = .062 * (1 - q * .85); return [k * .215 + Math.cos(a) * r, y - .012 + Math.sin(a) * r, z - .005 + q * .02]; }), .0105, 60, 6);
    add(head, 'gild', pair(k => [P(new T.TorusGeometry(.064, .015, 8, 22), 0xe8780f, k * .104, y, z, 1, [0, Math.PI / 2, 0]), P(new T.TorusGeometry(.057, .013, 8, 22), 0xf3b52e, k * .125, y, z, 1, [0, Math.PI / 2, 0]), P(spiral(k), 0xf0a51f)]));
    add(head, 'clay', pair(k => [P(turned([[.052, -.03], [.066, -.012], [.066, .012], [.052, .03]], 20), 0x0f8478, k * .15, y - .004, z - .005, 1, across), P(BALL, 0x0f8478, k * .215, y - .012, z - .025, [.08, .08, .045])]));
    add(head, 'clay', pair(k => { const at = [k * .13, y + .105, z - .025]; return each(90, i => { const q = 1 - (i + .5) / 45, a = i * 2.4, r = Math.sqrt(1 - q * q), d = [Math.cos(a) * r, Math.sin(a) * r, q], c = d[2] > .86 ? 0xe8361c : d[2] > .55 ? 0xf6b02a : 0xe2325c; return P(BEAD, c, at[0] + d[0] * .044, at[1] + d[1] * .044, at[2] + d[2] * .044, .0155); }); })); }
  // upper teeth, half hidden by the moustache
  const block = (x, y, z, w, h, turn) => P(PUFF, 0xfffaee, x, y, z, [w, h, .026], [0, turn, 0]);
  add(head, 'gloss', pair(k => [P(CONE, 0xfffaee, k * .27, -.32, .52, [.036, .11, .034], [Math.PI, 0, 0]), block(k * .19, -.285, .59, .034, .04, k * .4)])).name = 'upper';

  /* jaw: a thick red lip, square teeth, two fangs, a tongue, and a beard */
  jaw.position.set(0, -.27, .12);
  const arc = (r, y, d, n = 13, from = -.18) => Array.from({ length: n }, (_, i) => { const a = from + i / (n - 1) * (Math.PI - 2 * from); return [Math.cos(a) * r, y, .17 + Math.sin(a) * d]; });
  const lipLine = roll(arc(.345, -.12, .38), [.03, .046, .05, .05, .046, .03], { n: 26, sides: 9 }), lipGeo = new T.BufferGeometry(); lipGeo.setAttribute('position', new T.Float32BufferAttribute(lipLine.pos, 3)); lipGeo.setAttribute('normal', new T.Float32BufferAttribute(lipLine.nor, 3)); lipGeo.setIndex(lipLine.idx);
  const bowl = clay([{ at: [0, -.18, .2], r: [.37, .13, .38], c: 0xb51d18 }, { at: [0, -.08, .2], r: [.33, .1, .34], c: 0x6b1015, k: .03, cut: true }]), tongue = clay([{ at: [0, -.13, .24], r: [.17, .05, .24], c: 0xc92d2b }, { at: [0, -.085, .28], r: [.012, .025, .2], c: 0x8e1a1c, k: .03, cut: true }]);
  add(jaw, 'clay', [P(sculpt(bowl, [-.44, -.36, -.24, .44, .0, .64], .036, .05)), P(sculpt(tongue, [-.22, -.22, -.04, .22, -.04, .52], .024, .03)), P(lipGeo, 0xc81f1a)]);
  add(jaw, 'gloss', [...[-.155, -.093, -.031, .031, .093, .155].map(x => block(x, -.068, .17 + .355 * Math.sqrt(1 - (x / .345) ** 2), .0335, .045, x * 2.2)), ...pair(k => [P(CONE, 0xfffaee, k * .225, -.045, .17 + .355 * .74, [.04, .12, .036]), block(k * .285, -.075, .345, .03, .036, k * 1)])]).name = 'lower';
  fur(jaw, [roll(arc(.37, -.215, .375, 13, -.05), [.05, .08, .085, .085, .08, .05], { n: 24, sides: 8, len: .085, way: (x, y, z, a, b, c) => [a * .3, -.8, c * .2] }), ...[[0, .2, .15], [-.13, .15, .13], [.13, .15, .13], [-.25, .09, .1], [.25, .09, .1]].map(([x, l, r]) => roll([[x, -.2, .4 - x * x * 2], [x * 1.05, -.3, .43 - x * x * 2.4], [x * .98, -.33 - l * .6, .42 - x * x * 2.4], [x * .8, -.36 - l, .38 - x * x * 2]], [r * .55, r * .72, r * .5, .008], { n: 11, sides: 8, len: .12, along: 1.1, way: [0, -.2, .1] }))]);

  /* eyes and lids */
  const wet = new T.MeshPhysicalMaterial({ map: art.eye, roughness: .22, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: .8 }), ball = new T.SphereGeometry(.2, 40, 28); { const p = ball.attributes.position, uv = ball.attributes.uv; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) / .2, a = Math.acos(clamp(z, -1, 1)) / 1.02, l = Math.hypot(p.getX(i), p.getY(i)) || 1; uv.setXY(i, .5 + p.getX(i) / l * Math.min(.5, a * .5), .5 + p.getY(i) / l * Math.min(.5, a * .5)); } }
  const eyes = pair(k => { const e = new T.Group(); add(e, wet, ball).name = 'iris'; const shine = new T.Mesh(bake([P(PUFF, 0xffffff, -.025, .062, .186, [.036, .038, .012]), P(BEAD, 0xffffff, .042, -.048, .188, .0115)]), F.glow); e.add(shine); e.position.set(k * EYE[0], EYE[1], EYE[2]); e.rotation.set(0, k * .2, 0); head.add(e); return [e]; });
  const lids = pair(k => { const e = new T.Group(); e.name = 'lid'; add(e, 'clay', [P(new T.SphereGeometry(.212, 24, 10, 0, TAU, 0, 1.5), RED)]); add(e, 'gild', [P(new T.TorusGeometry(.212, .01, 6, 34), 0xf3b52e, 0, .016, 0, 1, [Math.PI / 2, 0, 0])]); e.position.set(k * EYE[0], EYE[1], EYE[2]); head.add(e); return [e]; });

  /* ears: red felt inside a thick fur edge */
  const earFur = [roll([[-.1, -.02, 0], [-.145, .13, .0], [-.09, .29, .0], [0, .4, .0], [.09, .29, .0], [.145, .13, .0], [.1, -.02, 0]], [.05, .058, .055, .035, .055, .058, .05], { n: 24, sides: 8, len: .1, way: (x, y) => [x * 3, .75, -.1] }), hide(new T.SphereGeometry(1, 14, 10).scale(.12, .2, .045).translate(0, .16, -.035), { len: .1, way: (x) => [x * 3, .8, -.2] })];
  const ears = pair(k => { const e = new T.Group(); e.name = 'ear'; e.scale.set(1.15,.94,1); add(e, 'clay', [P(BALL, 0xb8201a, 0, .16, .012, [.105, .18, .03])]); fur(e, earFur); e.position.set(k * .51, .44, -.02); e.rotation.z = -k * .8; head.add(e); return [e]; });

  /* tail: one tall plume, licked up like a flame */
  tail.position.set(0, .74, -.9);
  fur(tail, [roll([[0, -.04, .05], [0, .08, -.12], [0, .25, -.2], [0, .43, -.17], [.02, .6, -.05]], [.05, .11, .145, .105, .012], { n: 18, sides: 11, len: .16, along: 1, way: [0, .2, -.15] }), roll([[0, .1, -.12], [-.05, .27, -.22], [-.12, .43, -.2]], [.08, .09, .01], { n: 10, sides: 8, len: .15, along: 1 }), roll([[0, .1, -.12], [.06, .3, -.24], [.13, .5, -.24]], [.08, .09, .01], { n: 10, sides: 8, len: .15, along: 1 })]);

  /* legs: orange trousers, two bands of fur, and a paw with dark claws */
  const paw = clay([{ at: [0, -.395, .05], r: [.145, .085, .17], c: ORANGE }, ...[-.085, 0, .085].map(x => ({ at: [x, -.405, .2 - Math.abs(x) * .45], r: [.05, .06, .065], c: ORANGE, k: .025 }))]), pawGeo = sculpt(paw, [-.2, -.5, -.18, .2, -.27, .32], .034, .05), trouser = turned([[.15, .06], [.15, -.05], [.135, -.2], [.13, -.34]], 18), legCloth = felt(art.cloth(0xdb5512, 0xdf6416));
  const legFur = [roll(ring(.135, -.13, 10), .046, { n: 20, sides: 7, closed: true, len: .058, way: (x, y, z) => [x * 2, -.7, z * 2] }), roll(ring(.135, -.29, 10), .07, { n: 22, sides: 8, closed: true, len: .075, way: (x, y, z) => [x * 2.4, -.65, z * 2.4] })], claws = bake([-.085, 0, .085].map(x => P(PUFF, BROWN, x, -.42, .262 - Math.abs(x) * .45, [.018, .03, .024], [.3, 0, 0])));
  const legs = [[-.24, .22], [.24, .22], [-.24, -.52], [.24, -.52]].map(([x, z]) => { const m = new T.Group(); m.name = 'leg'; add(m, legCloth, trouser); add(m, 'clay', [P(pawGeo)]).name = 'foot'; add(m, 'gloss', claws).name = 'claws'; fur(m, legFur); m.position.set(x, .475, z); body.add(m); return m; });
  /** A skin for the best three: fur, cloth and face in one metal, the embroidery raised like a coin. Eyes, teeth, mouth and gems stay. '' takes it off. */
  const METAL = { gold: [0xffc02e, 0xffb01c, .26], silver: [0xf1f6ff, 0xdbe4ee, .24], bronze: [0xd47a41, 0xc9662f, .32] }, metals = {}, dressed = new Map(); let sheen = null;
  const FINE = { gold: [0xffd661, 0xffd068], silver: [0xf1f6ff, 0xe4ebf2], bronze: [0xdc8a4c, 0xdc8850] };   // Luxury: under its warm lanterns the metals need a paler, yellower tone
  const suit = (root, kind) => { const [hair, plate] = (sheen ? FINE : METAL)[kind] || [0xffffff], rough = METAL[kind]?.[2], made = metals[kind] ||= new Map(), metal = m => { if (!made.has(m)) made.set(m, new T.MeshStandardMaterial({ color: plate, metalness: 1, roughness: rough, envMap: sheen, envMapIntensity: sheen ? 1.5 : 2.6, side: m.side, ...(m.map ? { bumpMap: m.map, bumpScale: 3 } : {}) })); return made.get(m); };
    dressed.set(root, kind); root.traverse(m => { if (!m.isMesh) return; const was = m.userData.was ||= m.material; if (m.geometry.attributes.aShell) { m.material.color.set(hair); m.material.emissive.set(kind ? plate : 0).multiplyScalar(kind ? .1 : 0); } else if (was.userData.skin) was.color.set(hair); else if (was === F.gild || was.userData.felt || was === F.clay && m.name !== 'mouth' && m.parent.name !== 'jaw') m.material = kind ? metal(was) : was; }); };
  /** Another lion of the same shapes with fur of its own colour, so it costs no loading time. */
  const twin = kind => {
    const o = lion.clone(true), coat = F.fur.clone(), under = hideMat.clone(); coat.onBeforeCompile = F.fur.onBeforeCompile;
    o.traverse(m => { if (m.material === F.fur) m.material = coat; else if (m.material === hideMat) m.material = under; }); suit(o, kind); return { lion: o, head: o.getObjectByName('head'), jaw: o.getObjectByName('jaw'), tail: o.getObjectByName('tail'), lids: o.getObjectsByProperty('name', 'lid') };
  };
  // Each of the three rigs shares the geometry and maps. The shoes, enamel,
  // and new ivory teeth move with the same bones as the original costume.
  let rich = null, wearing = false;
  function tailor() {
    const trim = costume(T, K), show = [], hideInLuxury = [], irises = [], mirrors = [];
    const plush = new T.Group();
    const sole = new T.SphereGeometry(1, 12, 8).scale(.155, .087, .177).translate(0, -.391, .076);
    fur(plush, [hide(sole, { len: .053, way: (x, y, z) => [x * 2.2, -.23, .38 + z * 1.6] })]);
    layers(pelts[0].instanceCount);
    const stitch = (node, material, geometry) => { const m = add(node, material, geometry); show.push(m); return m; };
    const all = [lion, ...Array.from(dressed.keys()).filter(root => root !== lion)];
    for (const root of all) {
      const find = name => root.getObjectsByProperty('name', name);
      const h = root.getObjectByName('head'), j = root.getObjectByName('jaw');
      const coat = h.children.find(m => m.geometry?.attributes.aShell).material;
      const base = h.children.find(m => m.material?.userData.skin).material;
      hideInLuxury.push(...find('upper'), ...find('lower'), ...find('foot'), ...find('claws'));
      irises.push(...find('iris')); mirrors.push(...find('mirror'));
      stitch(h, 'gild', trim.gold); stitch(h, 'clay', trim.enamel);
      stitch(h, 'gloss', trim.upper); stitch(j, 'gloss', trim.lower);
      for (const e of find('ear')) stitch(e, 'clay', trim.ear);
      for (const leg of find('leg')) {
        stitch(leg, 'clay', trim.pads);
        stitch(leg, base, plush.children[0].geometry);
        const hair = stitch(leg, coat, plush.children[1].geometry);
        hair.castShadow = false; hair.frustumCulled = false;
      }
    }
    // A shorter rounded chin exposes the red bib and front paws. Only the
    // jaw's position buffer is changed, shared by the shadow, fur and twins.
    const chin = jaw.children.find(m => m.geometry?.attributes.aShell).geometry.attributes.position;
    const old = chin.array.slice(), rounded = old.slice();
    for (let i = 1; i < rounded.length; i += 3) if (rounded[i] < -.28) rounded[i] = -.28 + (rounded[i] + .28) * .56;
    return enabled => {
      chin.array.set(enabled ? rounded : old); chin.needsUpdate = true;
      for (const m of show) m.visible = enabled;
      for (const m of hideInLuxury) m.visible = !enabled;
      for (const iris of irises) {
        iris.geometry = enabled ? trim.globe : ball;
        iris.parent.rotation.y = Math.sign(iris.parent.position.x) * (enabled ? .12 : .2);
      }
      for (const m of mirrors) m.scale.set(...(enabled ? [1.14, 1.14, .72] : [1, 1, .5]));
      wet.map = enabled ? trim.eye : art.eye;
      for (const [m, map] of cloths) {
        m.map = enabled ? trim.silk : map;
        m.bumpMap = enabled ? trim.silk : null;
        m.bumpScale = .014; m.roughness = enabled ? .5 : .78; m.needsUpdate = true;
        for (const made of Object.values(metals)) if (made.has(m)) made.get(m).bumpMap = m.map;
      }
      for (const [root, kind] of dressed) suit(root, kind);
    };
  }
  function setLuxury(enabled) {
    if (wearing === enabled) return;
    rich ||= tailor();
    F.fur.userData.groom.value = enabled ? 1 : 0;
    rich(enabled); wearing = enabled;
  }
  layers(SHELLS); return { lion, body, head, jaw, tail, eyes, lids, ears, legs, layers, suit, twin, setLuxury, reflect(tex) { sheen = tex; for (const [root, kind] of dressed) suit(root, kind); for (const [kind, made] of Object.entries(metals)) for (const m of made.values()) { m.color.set((tex ? FINE : METAL)[kind]?.[1] ?? 0xffffff); m.envMap = tex; m.envMapIntensity = tex ? 1.5 : 2.6; m.needsUpdate = true; } }, push: F.fur.userData.push };
}

/* ---------- everything round it ---------- */
/** The top of a pole: a turned gold cap, a lotus on a red felt pad, and cloth bands round the pole. Gives { gild, clay }. */
export function poleTop(T, K) {
  const { BALL, PUFF, BEAD, CONE, P, turned, bake, sheet } = K;
  const capRim = turned([[.6, .012], [.645, .03], [.69, .015], [.705, -.03], [.69, -.075], [.64, -.095], [.6, -.13], [.58, -.18], [.5, -.24], [.43, -.27], [.4, -.31], [.34, -.33], [.3, -.38], [.27, -.42]], 30), band = turned([[.281, -.04], [.301, -.028], [.301, .03], [.281, .04]], 32);
  const petal = sheet(4, 4, (u, v) => { const w = Math.sin(Math.PI * Math.min(1, v * .92 + .06)) * .085, x = (u - .5) * 2; return [x * w, .014 + (1 - x * x) * .012, -(.16 + v * .27), v]; });
  return {
    gild: bake([P(capRim, HUE.leafGold), ...[-.45, -.71, -.81, -1.75, -1.87, -3.75].map(y => P(band, HUE.leafGold, 0, y, 0)), P(new T.TorusGeometry(.115, .018, 6, 22), HUE.leafGold, 0, .02, 0, 1, [Math.PI / 2, 0, 0]), P(new T.TorusGeometry(.49, .012, 5, 34), HUE.leafGold, 0, .016, 0, 1, [Math.PI / 2, 0, 0]), ...Array.from({ length: 16 }, (_, i) => P(BEAD, 0xffe08a, Math.cos(i * TAU / 16) * .7, -.03, Math.sin(i * TAU / 16) * .7, .036))]),
    clay: bake([P(new T.CylinderGeometry(.615, .6, .04, 30), HUE.redDeep, 0, -.012, 0), P(new T.CylinderGeometry(.47, .47, .02, 30), 0xb8351f, 0, .003, 0), ...Array.from({ length: 10 }, (_, i) => P(petal, [0xd8752c, 0xf0d9a4], 0, 0, 0, 1, [0, i * TAU / 10, 0])), P(BALL, 0x2f8a7e, 0, .012, 0, [.095, .03, .095]), P(turned([[.31, -.05], [.285, -.1], [.262, -.2]], 16), HUE.redDeep, 0, -.32, 0), ...[-.58, -1.81].map((y, i) => P(new T.CylinderGeometry(.286, .286, .16, 32), i % 2 ? 0x940d10 : 0x9c170f, 0, y, 0))]),
  };
}

/** A tiled roof with lifted corners, 1.44 wide and deep, .86 tall. ridge = half the length of the top edge. */
export function tiledRoof(K, ribs, ridge = 0, steps = 6) {
  const { sheet, bake, P } = K, n = ribs * 4, side = (turn, top) => sheet(n, steps, (u, v) => { const x = u * 2 - 1, in_ = 1 - v, half = mix(top, .72, in_ ** .85), y = .86 * v ** 1.7 + Math.abs(x) ** 5 * .13 * in_ ** 2, out = turn % 2 ? mix(ridge, .72, in_ ** .85) : .72 * in_ ** .85, rib = Math.cos(u * ribs * TAU); return [x * half, y + rib * .011, out, .35 + .5 * (rib * .5 + .5) + .15 * v]; });
  const under = sheet(6, 1, (u, v) => [(u * 2 - 1) * .7, Math.abs(u * 2 - 1) ** 5 * .13 - .015, (v * 2 - 1) * -.7, 0]);
  const parts = [0, 1, 2, 3].map(t => P(side(t, t % 2 ? 0 : ridge), null, 0, 0, 0, 1, [0, t * Math.PI / 2, 0]));
  return (dark, light, floor = HUE.maroon) => [...parts.map(p => ({ ...p, c: [dark, light] })), P(under, floor)];
}

/** Paper lantern with ribs, gold ends and a tassel. */
export function lantern(T, K) {
  const { P, bake, turned, REED, BEAD } = K, n = 11, ribbed = turned(Array.from({ length: n }, (_, i) => { const a = -1.15 + i / (n - 1) * 2.3; return [Math.cos(a) * .37 * (i % 2 ? 1 : .955), Math.sin(a) * .32]; }), 12), p = ribbed.attributes.position; ribbed.setAttribute('tone', new T.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => clamp(1 - Math.abs(p.getY(i) + .03) / .34, 0, 1) * (Math.round(i % n) % 2 ? 1 : .72)), 1));
  return bake([P(ribbed, [0x8f2016, 0xd9553a]), ...[.3, -.3].flatMap(y => [P(REED, HUE.gold, 0, y, 0, [.175, .05, .175]), P(REED, HUE.goldDeep, 0, y * 1.13, 0, [.13, .05, .13])]), P(BEAD, HUE.gold, 0, -.42, 0, .05), P(turned([[.02, 0], [.05, -.06], [.075, -.34], [.001, -.34]], 8), [HUE.red, HUE.gold], 0, -.44, 0)]);
}

/** Two clouds, each one smooth shape. */
export function clouds(K) {
  const puff = (...b) => { const c = K.clay(b.map(([x, y, z, r]) => ({ at: [x, y, z], r: [r, r * .66, r], c: 0xffffff, k: .34 }))); return K.sculpt(c, [-2.9, -.95, -1.3, 2.9, 1.35, 1.3], .19, .5); };
  return [puff([0, 0, 0, 1], [1.15, -.12, .1, .78], [-1.2, -.14, 0, .74], [.55, .42, -.1, .72], [-.5, .36, .1, .62], [2.05, -.26, 0, .5], [-2.05, -.28, .1, .46]), puff([-.4, .1, 0, 1], [.9, .2, 0, .85], [1.75, -.15, .1, .62], [.3, .6, -.1, .6], [-1.55, -.1, 0, .7], [-2.2, -.28, .1, .4], [.3, -.1, .5, .7])];
}

/** A head of lettuce: ruffled leaves in four layers, on a red string with a bow. */
export function buildLettuce(T, K, F) {
  const { P, bake, sheet, BALL, PUFF, TUBE, wire } = K, g = new T.Group();
  // every leaf wraps round the ball from the stalk up; the outer ones let go at the edge and ruffle
  const leaves = [[7, .36, 1.8, .24, .66, 0x2f7a3a, 0x86bf55], [7, .34, 2.1, .17, .6, 0x3f8c40, 0x9ccc62], [6, .31, 2.4, .1, .6, 0x6aa850, 0xc0df8a], [5, .27, 2.75, .04, .66, 0x96c272, 0xe6f2c0]].flatMap(([n, size, reach, flare, wide, a, b], r) => { const leaf = sheet(24, 8, (u, v) => { const x = u * 2 - 1, up = v * reach, round = (u - .5) * 2 * wide * Math.sin(Math.PI * (.3 + v * .42)) ** .7 * 1.25, edge = Math.max(x * x * v, v ** 4), wave = Math.sin(u * TAU * 3.5 + r) * .062 * edge, k = size * (1 - x * x * .06) + flare * v ** 5 + wave, y = -Math.cos(up) * k * .84; return [Math.sin(up) * Math.sin(round) * k, y, Math.sin(up) * Math.cos(round) * k, clamp(.05 + v * v * .8 + (Math.abs(x) < .12 ? .45 * (1 - v * .6) : 0) + wave * 7, 0, 1)]; }); return Array.from({ length: n }, (_, i) => P(leaf, [a, b], 0, 0, 0, 1, [0, (i + r * .4) / n * TAU, 0])); });
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: T.DoubleSide, emissive: 0x4a7a2a, emissiveIntensity: .16 }), o = new T.Mesh(bake(leaves), mat); o.castShadow = true; o.rotation.x = 1.05;   // its heart faces the player
  const loop = k => wire([[0, 0, 0], [k * .1, .1, .03], [k * .24, .11, .02], [k * .25, -.01, 0], [k * .1, -.02, 0]], .034, 18, 6, true), bow = new T.Mesh(bake([P(TUBE, HUE.red, 0, 3.4, 0, [.014, 6, .014]), P(PUFF, HUE.red, 0, .36, .02, .06), ...[-1, 1].flatMap(k => [P(loop(k), HUE.red, 0, .36, .02), P(wire([[0, 0, 0], [k * .08, -.1, .05], [k * .11, -.22, .04], [k * .17, -.3, .06]], .026, 12, 5), HUE.redDeep, 0, .36, .02)])]), F.clay);
  const bell = new T.Mesh(bake([P(BALL, HUE.leafGold, 0, .43, .02, .045)]), F.gild); g.add(o, bow, bell); return g;
}
