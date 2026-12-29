// Decoration for the Luxury lion. These maps and meshes are shared with its
// bronze and silver companions, and are only made when the costume is worn.
const TAU = Math.PI * 2;
function fabric(T, size, paint) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = size;
  paint(tile.getContext('2d'));
  const map = new T.CanvasTexture(tile);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// A lacquered glass eye. Map the side of the eye as well as the front so
// the iris still reads when the lion turns to look at its next pole.
function glass(T) {
  const eye = fabric(T, 512, c => {
    c.translate(256, 256);
    const disk = (radius, fill) => {
      c.beginPath();
      c.arc(0, 0, radius, 0, TAU);
      c.fillStyle = fill;
      c.fill();
    };
    const gradient = stops => {
      const g = c.createLinearGradient(0, -180, 0, 180);
      for (const [at, colour] of stops) g.addColorStop(at, colour);
      return g;
    };
    c.fillStyle = '#69152a';
    c.fillRect(-256, -256, 512, 512);
    disk(246, '#bc2f26');
    disk(226, '#7a270e');
    disk(222, gradient([[0,'#8c4112'], [.35,'#ffca57'], [.7,'#f4a01c'], [1,'#ffdc78']]));
    disk(210, '#302123');
    disk(200, '#ffefc4');
    disk(191, '#08313e');
    disk(187, gradient([[0,'#072532'], [.45,'#0e6f72'], [1,'#16c6bc']]));
    disk(161, '#6d260a');
    disk(157, gradient([[0,'#5b280e'], [.45,'#d07913'], [.82,'#ffcf5b'], [1,'#f88a11']]));
    disk(139, '#48160a');
    disk(136, gradient([[0,'#210e0b'], [.55,'#673113'], [1,'#dc7b26']]));
    for (let i = 0; i < 176; i++) {
      c.rotate(TAU / 176);
      c.fillStyle = i % 3 ? '#37140990' : '#fcc95f8a';
      c.fillRect(107, 0, 22 + 6 * Math.sin(7 * i), 1.8);
      c.fillStyle = i % 2 ? '#fff1ad99' : '#ff920880';
      c.fillRect(143 + 3 * Math.sin(3.9 * i), 0, 10, 2);
    }
    disk(111, '#401d0b');
    disk(106, gradient([[0,'#382227'], [.48,'#0b070b'], [.65,'#130909'], [1,'#35120a']]));
    const sky = c.createRadialGradient(-13, 90, 10, -13, 90, 200);
    sky.addColorStop(0,'#a3e4f500');
    sky.addColorStop(.87,'#bbe2ff00');
    sky.addColorStop(1,'#c5dff240');
    disk(137, sky);
  });
  const globe = new T.SphereGeometry(.2, 48, 32), { position, uv } = globe.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i);
    const arc = Math.acos(Math.min(1, Math.max(-1, position.getZ(i) / .2)));
    const k = Math.min(.5, arc / 2.39) / (Math.hypot(x, y) || 1);
    uv.setXY(i, .5 + x * k, .5 + y * k);
  }
  return { eye, globe };
}

// Mirrored coils of couched gold thread on vermilion silk. The same
// lightness values give the brocade relief as the light moves over it.
function brocade(T) {
  const map = fabric(T, 512, c => {
    const dye = c.createLinearGradient(0, 0, 0, 512);
    for (const [at, colour] of [[0,'#a30e12'], [.42,'#df391a'], [.67,'#b5190f'], [.84,'#7e0a13'], [1,'#bf3317']]) dye.addColorStop(at, colour);
    c.fillStyle = dye;
    c.fillRect(0,0,512,512);
    for (let y = -512; y < 512; y += 4) {
      c.strokeStyle = '#ffc1a016';
      c.beginPath(); c.moveTo(0, y); c.lineTo(512, y + 512); c.stroke();
    }
    c.lineJoin = c.lineCap = 'round';
    const braid = (path, width) => {
      for (const [colour, weight, off] of [['#610c0a', 1.55, 3], ['#d78419', 1.2, 0], ['#ffcd53', .74, -1], ['#fff3a4', .18, -3]]) {
        c.save(); c.translate(0, off); c.lineWidth = width * weight; c.strokeStyle = colour;
        c.beginPath(); path(); c.stroke(); c.restore();
      }
    };
    for (const direction of [-1,1]) {
      c.save(); c.translate(256,0); c.scale(direction,1);
      for (let y = 14; y < 400; y += 119) {
        braid(() => {
          c.moveTo(0,y+74);
          c.bezierCurveTo(24,y+57, 57,y+58, 82,y+77);
          c.bezierCurveTo(145,y+123, 235,y+69, 201,y+28);
          c.bezierCurveTo(171,y-4, 119,y+15, 131,y+43);
          c.bezierCurveTo(135,y+61, 166,y+56, 165,y+37);
        }, 11);
        braid(() => {
          c.moveTo(76, y+44); c.quadraticCurveTo(80,y+2, 25,y+21);
          c.quadraticCurveTo(34,y+47, 76,y+44);
        }, 6);
        c.fillStyle = '#ffd04c'; c.beginPath(); c.arc(225, y+89, 9, 0, TAU); c.fill();
        c.fillStyle = '#19766a'; c.beginPath(); c.arc(225, y+88, 5, 0, TAU); c.fill();
      }
      c.restore();
    }
    for (const [y, size] of [[309, 7], [342, 6], [468, 10]]) braid(() => { c.moveTo(0,y); c.lineTo(512,y); }, size);
    for (let i = 0; i < 32; i++) {
      c.fillStyle = i % 2 ? '#ffe179' : '#d58c25'; c.beginPath(); c.arc(i*16+8,326,5,0,TAU); c.fill();
    }
  });
  map.wrapS = T.RepeatWrapping;
  return map;
}

export function costume(T, K) {
  const { BALL, PUFF, BEAD, P, bake, turned, wire } = K;
  const gold = 0xffbe37, pale = 0xffe394, dark = 0xb35615, jade = 0x008979;
  const bells = [], enamel = [], pads = [], upper = [], lower = [];
  const beads = (n, f) => { for (let i = 0; i < n; i++) f(i / n * TAU); };
  const rim = (r, w) => new T.TorusGeometry(r,w,6,28);
  // A band of alternating jade and gold petals round the pompom.
  bells.push(P(rim(.145,.01),gold,0,.614,.045,1,[Math.PI/2,0,0]));
  beads(16, a => {
    const x = .137 * Math.sin(a), z = .045 + .137 * Math.cos(a);
    bells.push(P(PUFF, gold, x,.646,z,[.022,.037,.013],[0,a,0]));
    enamel.push(P(BEAD, jade, x*1.086,.644,.045+(z-.045)*1.086,[.012,.022,.008],[0,a,0]));
  });
  // Tassels, with twisted silk below the metal ferrules.
  for (const k of [-1,1]) {
    const x = .588*k;
    bells.push(P(rim(.038,.008),pale,x,-.305,-.05,1,[Math.PI/2,0,0]));
    bells.push(P(rim(.055,.006),gold,x,-.433,-.05,1,[Math.PI/2,0,0]));
    beads(10, a => {
      const dx = Math.cos(a), dz = Math.sin(a);
      enamel.push(P(wire([[x+.014*dx,-.28,-.05+.014*dz],[x+.038*dx,-.36,-.05+.038*dz],[x+.058*dx,-.478,-.05+.058*dz]],.01,4,4),dx>.25 ? 0xdf4111 : 0xb81312));
    });
    // Rounded, slightly hooked ivory canines.
    const fang = turned([[.001,-.06],[.011,-.05],[.027,-.013],[.033,.025],[.02,.043],[.001,.046]],12);
    upper.push(P(fang,0xfff5d9,k*.266,-.328,.524,1,[0,0,-k*.24]));
    lower.push(P(fang,0xfff5d9,k*.225,-.058,.44,1,[Math.PI,0,-k*.23]));
    for (const x of [.138,.199]) upper.push(P(PUFF,0xfff5e2,k*x,-.282,.626-x*x,[.033,.046,.029],[0,k*.36,0]));
    lower.push(P(PUFF,0xfff7e8,k*.284,-.074,.352,[.032,.04,.029],[0,k*.75,0]));
  }
  for (const x of [-.155,-.093,-.031,.031,.093,.155]) {
    const z = .17 + .355 * Math.sqrt(1-(x/.345)**2);
    lower.push(P(PUFF,0xfff7e8,x,-.07,z,[.033,.044,.028],[0,x*2.2,0]));
  }
  // The soft pads face forward and down, so they read when the feet lift.
  pads.push(P(BALL,0x7b190f,0,-.488,.094,[.097,.027,.082],[.16,0,0]));
  for (const x of [-.09,0,.09]) pads.push(P(PUFF,0x9e2616,x,-.446,.239-Math.abs(x)*.38,[.038,.043,.028],[.62,0,0]));
  const ear = bake([
    P(wire([[-.07,.11,.045],[-.065,.208,.041],[0,.3,.03],[.063,.208,.041],[.07,.11,.045]],.008,20),gold),
    P(PUFF,dark,0,.17,.044,[.046,.068,.011]),
    P(PUFF,pale,0,.17,.05,[.038,.062,.01]),
    P(PUFF,jade,0,.17,.055,[.028,.046,.012])
  ]);
  return { ...glass(T), silk: brocade(T), ear, gold: bake(bells), enamel: bake(enamel), upper: bake(upper), lower: bake(lower), pads: bake(pads) };
}
