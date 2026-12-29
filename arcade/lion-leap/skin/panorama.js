// The painted backdrops, brought to life. A small map lies over each painting (docs/motion-maps.py): near things slide past far ones,
// water ripples, clouds drift, and lamps burn brighter than the paper can show. The dancer, the route, fireworks and weather are real 3D
// in front of it. `rich` is the Luxury film look; without it the painting is shown as it is.
const chapters = ['court', 'roofs', 'river', 'peaks', 'palace', 'palace'];
// where the moon is painted: across and up from the bottom left, and its size, in parts of the picture's height. mist: the haze that rolls in front
const MOON = { court: [.674, .8, .087], roofs: [.229, .828, .106], river: [.82, .868, .108], peaks: [.852, .87, .106], palace: [.138, .8, .212], festival: [.785, .8, .2], portrait: [.61, .872, .12] };
const HAZE = { court: [.2, .42, .2], roofs: [.1, .42, .34], river: [.24, .42, .26], peaks: [0, .4, .5], palace: [0, .4, .55], festival: [0, .3, .3], portrait: [.05, .42, .2] };

export function panorama(T, scene, town, gl) {
  const loader = new T.TextureLoader(), blank = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true; let wanted, current, shown = null; const shelf = new Map();
  const u = { art: { value: blank }, map: { value: blank }, fit: { value: new T.Vector4(1, 1, 0, 0) }, t: { value: 0 }, view: { value: new T.Vector2() }, moon: { value: new T.Vector3() }, haze: { value: new T.Vector3() }, tall: { value: 1 }, lamp: { value: 0 }, live: { value: 1 }, flash: { value: new T.Color(0) } };
  const wall = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, fog: false,
    vertexShader: 'varying vec2 at; void main(){ at = uv; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `uniform sampler2D art, map; uniform vec4 fit; uniform float t, tall, lamp, live; uniform vec2 view; uniform vec3 moon, haze, flash; varying vec2 at;
      float dice(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float cloud(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(dice(i), dice(i + vec2(1, 0)), f.x), mix(dice(i + vec2(0, 1)), dice(i + vec2(1, 1)), f.x), f.y); }
      float roll(vec2 p){ return cloud(p) * .5 + cloud(p * 2.03 + 7.1) * .28 + cloud(p * 4.1 + 3.7) * .15 + cloud(p * 8.3) * .07; }
      void main(){
        vec2 p = at * fit.xy + fit.zw, dx = dFdx(p), dy = dFdy(p); vec3 m = texture2D(map, p).rgb; p += view * (m.r - .3); m = texture2D(map, p).rgb;
        float wind = live * sin(t * 1.25 + p.y * 7. + p.x * 3.) * m.r * m.r; p.x += wind * .0016;
        if (m.g > .02) { float reach = m.g * live, near = 1. - p.y; p.x += (cloud(vec2(p.x * 26., p.y * 210. / (.4 + near) + t * 2.6)) - .5) * .0075 * reach; p.y += (cloud(vec2(p.x * 40. + t * .5, p.y * 160. - t * 1.7)) - .5) * .0034 * reach; }
        vec3 c = textureGrad(art, p, dx, dy).rgb; float warm = smoothstep(.4, .72, (c.r - c.b) / (c.r + .02));
        float drift = m.b * live * (1. - warm);
        if (drift > .02) { float a = fract(t / 17.), b = fract(a + .5); vec2 way = vec2(.034, .004) * drift; vec3 one = textureGrad(art, p - way * (a - .5), dx, dy).rgb, two = textureGrad(art, p - way * (b - .5), dx, dy).rgb; c = mix(one, two, abs(a * 2. - 1.)); }
        vec2 far = (p - moon.xy) * vec2(tall, 1.); float disc = length(far) / moon.z;
        // lamps, windows and candles: each one flickers on its own
        float hot = smoothstep(.6, 1., max(c.r, c.g * 1.2)) * warm, beat = .8 + .34 * cloud(vec2(dice(floor(p * vec2(34., 20.))) * 90., t * 2.1)); c += c * hot * lamp * beat * (1.25 - .45 * smoothstep(1.1, .9, disc));
        c += c * m.g * lamp * 1.1 * smoothstep(.12, .5, c.r) * cloud(vec2(p.x * 70., p.y * 150. + t * 2.2));
        c *= 1. + lamp * .42 * smoothstep(1.02, .9, disc); c += lamp * vec3(.20, .15, .085) * exp(-max(disc - .96, 0.) * 1.9) * smoothstep(.95, 1.05, disc);
        // mist rolls over the valley, lit from below by the town
        float band = smoothstep(haze.x - .08, haze.x + .1, p.y) * (1. - smoothstep(haze.y - .16, haze.y + .12, p.y)) * (1. - m.r * .75), thick = roll(vec2(p.x * 3.1 * tall * .6 - t * .021, p.y * 6.2 + t * .008)); thick = smoothstep(.36, .8, thick) * band * haze.z * live;
        c = mix(c, mix(vec3(.026, .098, .125), vec3(.2, .125, .07), smoothstep(haze.y, haze.x, p.y) * .55), thick);
        c += mix(flash, vec3(dot(flash, vec3(.33))) * vec3(.8, .95, 1.), .6) * (.02 + .09 * smoothstep(.45, 1., p.y)) * (1. - m.r * .6);
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` })); wall.frustumCulled = false; wall.renderOrder = -50; wall.visible = false; scene.add(wall);
  const get = name => shelf.get(name) || shelf.set(name, Promise.all(['', '.map'].map(x => loader.loadAsync(new URL('./art/' + name + x + '.webp', import.meta.url).href))).then(([art, map]) => { art.colorSpace = T.SRGBColorSpace; art.generateMipmaps = true; art.anisotropy = 4; gl.initTexture(art); return { name, art, map }; })).get(name);
  function clear() { wanted = current = shown = null; wall.visible = false; town.visible = true; }
  // Only the places in use stay on the graphics card. A picture that can't load leaves the town made in code
  function hang(name) {
    if (name === wanted) return; wanted = name;
    get(name).then(got => { if (name !== wanted) return; for (const [k, v] of shelf) if (k !== name && k !== 'court') { shelf.delete(k); v.then(o => { o.art.dispose(); o.map.dispose(); }, () => {}); } current = name; shown = got; u.art.value = got.art; u.map.value = got.map; u.moon.value.set(...MOON[name]); u.haze.value.set(...HAZE[name]); wall.visible = true; town.visible = false; api.changed?.(got); },
      () => { shelf.delete(name); if (wanted === name) clear(); });
  }
  const at = { x: 0, y: 0, k: 0 };
  const api = {
    show(floor, luxury) { luxury ? hang(chapters[floor]) : clear(); }, title(tall) { hang(tall ? 'portrait' : 'festival'); }, changed: null, wall,
    get name() { return shown ? current + '.webp' : ''; }, get art() { return shown; }, get titled() { return current === 'festival' || current === 'portrait'; },
    /** Where the moon stands on the screen, for the light shafts: [across, up, how much of it is in view]. */
    get moon() { return [at.x, at.y, at.k]; },
    frame(camera, view, floor, rise, still, deep, t, rich, tilt) {
      if (!shown) return; const { width, height } = shown.art.image, aspect = width / height, wide = camera.aspect; let x, y, ox, oy;
      if (api.titled) {                                    // the same crop as the picture behind the menu (festival.css)
        const stretch = wide < 1.5 && wide > 1.1, zoom = still ? 1 : .955; x = (stretch ? 1 : Math.min(1, wide / aspect)) * zoom; y = (stretch ? 1 : Math.min(1, aspect / wide)) * zoom; ox = (1 - x) * .5; oy = aspect < 1 ? 1 - y - (1 - zoom) * .5 : (1 - y) * (wide > 2 ? .8 : .7); ox += tilt.x * .006; oy += tilt.y * .004;
      } else {
        const margin = (still ? .99 : .94) - (floor === 4 ? Math.min(deep, 5) * .024 : 0), portrait = wide < 1, anchor = portrait ? [.68, .24, .78, .22, .79, .19][floor] : .5; x = margin * Math.min(1, wide / aspect); y = margin * Math.min(1, aspect / wide);
        ox = (1 - x) * anchor + (still ? 0 : .021 * Math.tanh(view.x / 6)); oy = (1 - y) * (still ? .5 : .29 + .53 * Math.tanh(Math.max(0, rise) / 5));
      }
      u.fit.value.set(x, y, ox, oy); u.view.value.set(tilt.x * .02, tilt.y * .012); u.t.value = t % 6120; u.tall.value = aspect; u.lamp.value = rich ? (api.titled ? .7 : 1) : 0; u.live.value = still ? 0 : 1;
      const [mx, my, r] = MOON[current]; at.x = (mx - ox) / x; at.y = (my - oy) / y; const out = Math.max(Math.abs(at.x - .5), Math.abs(at.y - .5)) - .5 - r / 2; at.k = Math.max(0, Math.min(1, 1 - out * 5));
    },
    set flash(c) { u.flash.value.copy(c); },
  };
  return api;
}
