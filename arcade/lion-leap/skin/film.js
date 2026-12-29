// The film look of the Luxury setting. The scene is drawn with real light values, brighter than a screen can show, and then "developed":
// glow round lanterns and sparks, shafts of moonlight, warm and cool grading, a soft edge and fine grain. Basic never loads this file.
const PASS = 'out vec2 at; void main(){ at = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(at * 2. - 1., 0., 1.); }';

export function film(T, gl) {
  const ext = gl.getContext(); if (!ext.getExtension('EXT_color_buffer_float') && !ext.getExtension('EXT_color_buffer_half_float')) return null;
  const target = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false, ...o });
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(9), 3));
  const flat = new T.OrthographicCamera(), room = new T.Scene(), quad = new T.Mesh(geo); quad.frustumCulled = false; room.add(quad);
  const pass = (uniforms, frag, o = {}) => new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms, vertexShader: PASS, fragmentShader: `precision highp float; in vec2 at; out vec4 ink; ${frag}`, depthTest: false, depthWrite: false, toneMapped: false, ...o });
  const run = (mat, to) => { quad.material = mat; gl.setRenderTarget(to); gl.render(room, flat); };

  // what is brighter than paper white glows. The first step down is weighted, so a single hot dot can't flicker
  const down = pass({ map: { value: null }, px: { value: new T.Vector2() }, first: { value: 0 } }, `uniform sampler2D map; uniform vec2 px; uniform float first;
    vec3 tap(float x, float y){ vec3 c = min(texture(map, at + vec2(x, y) * px).rgb, vec3(24.)); if (first > .5) { float l = max(c.r, max(c.g, c.b)); if (!(l > 0.)) return vec3(0.); float k = max(l - 1.02, 0.); c *= k / max(l, 1e-4); c /= 1. + max(c.r, max(c.g, c.b)) * .35; } return c; }
    void main(){ vec3 c = tap(0., 0.) * .125 + (tap(-2., -2.) + tap(2., -2.) + tap(-2., 2.) + tap(2., 2.)) * .03125 + (tap(-2., 0.) + tap(2., 0.) + tap(0., -2.) + tap(0., 2.)) * .0625 + (tap(-1., -1.) + tap(1., -1.) + tap(-1., 1.) + tap(1., 1.)) * .125; ink = vec4(c, 1.); }`);
  const up = pass({ map: { value: null }, px: { value: new T.Vector2() }, k: { value: 1 } }, `uniform sampler2D map; uniform vec2 px; uniform float k;
    void main(){ vec3 c = texture(map, at).rgb * 4.; for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708; vec2 d = vec2(cos(a), sin(a)); c += texture(map, at + d * px).rgb * 2.; c += texture(map, at + vec2(d.x - d.y, d.x + d.y) * px).rgb; } ink = vec4(c / 16. * k, 1.); }`, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, transparent: true });
  // shafts: the glow is smeared away from the moon. Whatever stands before the moon cuts the light
  const beam = pass({ map: { value: null }, sun: { value: new T.Vector2() }, gap: { value: 1 }, soft: { value: 1 } }, `uniform sampler2D map; uniform vec2 sun; uniform float gap, soft;
    void main(){ vec2 d = (sun - at) * gap / 8.; vec3 c = vec3(0.); float w = 1., all = 0.; for (int i = 0; i < 8; i++) { c += min(texture(map, at + d * float(i)).rgb, vec3(3.)) * w; all += w; w = soft > .5 ? pow(1. - float(i + 1) / 8., 1.6) : 1.; } ink = vec4(c / all, 1.); }`);
  const develop = pass({ map: { value: null }, glow: { value: null }, rays: { value: null }, k: { value: new T.Vector3(.5, .5, 1) }, t: { value: 0 }, hit: { value: 0 }, rush: { value: 0 }, mid: { value: new T.Vector2(.5, .5) }, wide: { value: 1 }, dim: { value: 1 } }, `uniform sampler2D map, glow, rays; uniform vec3 k; uniform float t, hit, rush, wide, dim; uniform vec2 mid;
    float dice(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main(){
      vec2 off = at - .5, far = at - mid; float edge = dot(off * vec2(min(wide, 1.6), 1.), off * vec2(min(wide, 1.6), 1.)); vec3 c;
      float split = hit * .012 + edge * .0012; c = vec3(texture(map, at + off * split).r, texture(map, at).g, texture(map, at - off * split).b);
      if (rush > .01) { vec3 s = c; for (int i = 1; i < 7; i++) s += texture(map, at - far * rush * .022 * float(i)).rgb; c = mix(c, s / 7., smoothstep(.05, .38, length(far * vec2(wide, 1.)))); }
      if (!(c.r + c.g + c.b >= 0.)) c = vec3(0.);   // a broken dot must never spread
      c += texture(glow, at).rgb * k.x; c += texture(rays, at).rgb * k.y * vec3(1., .9, .72);
      c *= dim * (1. - smoothstep(.12, .78, edge) * .36);
      // grading: shadows lean to teal, lights to lantern gold, and a little more contrast in the middle
      float l = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(l), c, 1.1), 0.); c *= mix(vec3(.93, 1.01, 1.05), vec3(1.015, 1., .985), smoothstep(.02, .5, l)); c *= pow(clamp(l, .004, 1.4) / .2, .13);
      // film: everything below the shoulder keeps its colour, what is above it rolls off to a warm white
      float p = max(c.r, max(c.g, c.b)), a = .7; if (p > a) { float d = 1. - a, n = 1. - d * d / (p + d - a); c *= n / p; c = mix(vec3(n), c, 1. / (1. + .12 * (p - n))); }
      c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
      float g = dice(gl_FragCoord.xy + fract(t * 7.13) * 511.) + dice(gl_FragCoord.xy + fract(t * 5.77) * 313.) - 1.; c += g * (.0045 + .016 * k.z * (1. - l) * smoothstep(0., .08, l + .03));
      ink = vec4(c, 1.); }`);

  let W = 0, H = 0, level = -1, shot = null, steps = [], raysA = null, raysB = null; const size = new T.Vector2(), black = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
  function fit(to) {
    gl.getDrawingBufferSize(size); if (shot && size.x === W && size.y === H && level === to) return; W = size.x; H = size.y; level = to; free();
    shot = target({ depthBuffer: true, samples: 4 }); shot.setSize(W, H); let w = W, h = H; const n = to > 1 ? 6 : 5;
    steps = Array.from({ length: n }, () => { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); const s = target(); s.setSize(w, h); return s; });
    if (to > 2) { raysA = target(); raysB = target(); raysA.setSize(steps[1].width, steps[1].height); raysB.setSize(steps[1].width, steps[1].height); }
  }
  function free() { for (const x of [shot, raysA, raysB, ...steps]) x?.dispose(); shot = raysA = raysB = null; steps = []; }
  /** look: { t, moon: [x, y, strength] on the screen, hit, rush, dim, mid } */
  function shoot(scene, cam, to, look) {
    fit(to); gl.setRenderTarget(shot); gl.clear(); gl.render(scene, cam); const auto = gl.autoClear, u = develop.uniforms; gl.autoClear = false;
    let from = shot; steps.forEach((s, i) => { down.uniforms.map.value = from.texture; down.uniforms.px.value.set(1 / from.width, 1 / from.height); down.uniforms.first.value = i ? 0 : 1; run(down, s); from = s; });
    const moon = look.moon, rays = raysA && moon && moon[2] > .02; if (rays) { beam.uniforms.sun.value.set(moon[0], moon[1]); beam.uniforms.map.value = steps[1].texture; beam.uniforms.gap.value = .8; beam.uniforms.soft.value = 1; run(beam, raysA); beam.uniforms.map.value = raysA.texture; beam.uniforms.gap.value = .1; beam.uniforms.soft.value = 0; run(beam, raysB); }
    for (let i = steps.length - 1; i; i--) { up.uniforms.map.value = steps[i].texture; up.uniforms.px.value.set(1 / steps[i].width, 1 / steps[i].height); up.uniforms.k.value = .78; run(up, steps[i - 1]); }
    u.map.value = shot.texture; u.glow.value = steps[0].texture; u.rays.value = rays ? raysB.texture : black; u.k.value.set(.085, rays ? moon[2] : 0, to > 1 ? 1 : 0); u.t.value = look.t % 61; u.hit.value = look.hit || 0; u.rush.value = look.rush || 0; u.dim.value = look.dim ?? 1; u.mid.value.set(...(look.mid || [.5, .5])); u.wide.value = W / H;
    run(develop, null); gl.autoClear = auto;
  }
  return { shoot, free, get level() { return level; }, get memory() { return [W, H]; } };
}
