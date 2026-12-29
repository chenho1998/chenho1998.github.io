// The people of the town, as painted clay figures: seven kinds of townsfolk and the drum troupe. world.js says where they stand.
// Everybody has the same shoulders, elbows and neck, so one small program on the graphics card moves them all: they sway, clap, wave, cheer and gasp.
import { mix } from '../engine/pen.js';
import { HUE } from './models.js';

const TAU = Math.PI * 2, SHOULDER = [.15, .885], ELBOW = .715, HAND = .53, NECK = 1, HEAD = [0, 1.165, 0], FACE = [.178, .186, .17];
const A = 1, B = 2, SKIN = 3;                                                              // dyes: first cloth, second cloth, skin. Each person has their own
const LEFT = 1, RIGHT = 2, TOP = 3;                                                        // moving parts: arms and head. The rest is body
export const ACT = { clap: 0, wave: 1, hold: 2, fold: 3, drum: 4, cymbals: 5 };
const INK = 0x2b1a1c, HAIR = 0x33211f, GREY = 0xd9d2c4, CREAM = 0xf0e2c4, GOLD = 0xc99a45, WINE = 0x7c2a22, RED = 0xb23a26, CLOTH = [0x9c8f92, 0xffffff], FLESH = [0xe9c9bd, 0xffffff];

/** The clay for one kind of person. */
function parts(T, K) {
  const { P, sheet, turned, sphere, under, BOX } = K, BALL = sphere(10, 7), PUFF = sphere(7, 5), BEAD = sphere(5, 4), REED = new T.CylinderGeometry(1, 1, 1, 5, 1), wire = (points, r, n) => K.wire(points, r, Math.max(2, Math.round(n * .7)), 4);   // small on screen and many of them, so few corners each
  const on = (dye, limb, list) => [list].flat(9).map(p => ({ ...p, rig: [dye || p.rig?.[0] || 0, limb || p.rig?.[1] || 0] }));
  /** Cloth pulled through rings: rows of [height, half width, half depth, shift forward]. Pleats run down it, deepest at the hem. */
  const loft = (rows, n = 12, pleats = 0, deep = 0) => { const m = rows.length - 1, lo = Math.min(...rows.map(r => r[0])), hi = Math.max(...rows.map(r => r[0])), flip = rows[0][0] > rows[m][0] ? -1 : 1; return sheet(n, m, (u, v) => { const [y, w, d = w, z = 0] = rows[Math.round(v * m)], a = Math.PI + u * TAU * flip, low = 1 - (y - lo) / (hi - lo || 1), f = Math.cos(a * pleats), k = 1 + deep * low * f; return [Math.sin(a) * w * k, y, Math.cos(a) * d * k + z, (.45 + .55 * (1 - low)) * (pleats ? .72 + .28 * f : 1)]; }); };
  const ring = (y, h, w, d, out = .008) => loft([[y, w, d], [y + h * .2, w + out, d + out], [y + h * .8, w + out, d + out], [y + h, w, d]], 12);
  const skull = (() => { const g = sphere(14, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + .075 * Math.exp(-(((y + .38) / .34) ** 2)) - .1 * Math.max(0, -y - .62); p.setXYZ(i, p.getX(i) * k * FACE[0], y * FACE[1], p.getZ(i) * k * FACE[2]); } g.computeVertexNormals(); return g; })();
  /** Hair or a hood with an opening for the face. low: how far down the forehead, side: how far down the cheeks. */
  const mop = (low = .42, side = -.25, fat = 1.09) => { const g = sphere(16, 11), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), line = mix(low, side, Math.min(1, Math.abs(x) / .82) ** 3), k = z > -.12 && y < line ? .9 : y < -.62 ? .9 : fat; p.setXYZ(i, x * k * FACE[0], y * k * FACE[1], z * k * FACE[2] - .004); } g.computeVertexNormals(); return g; };
  const z = (x, y, out = 0) => (FACE[2] + out) * Math.sqrt(Math.max(0, 1 - (x / FACE[0]) ** 2 - ((y - HEAD[1]) / FACE[1]) ** 2)) * 1.03;
  const arc = (r, thick) => new T.TorusGeometry(r, thick, 3, 5, Math.PI), half = new T.CircleGeometry(1, 7, Math.PI, Math.PI);

  /** eyes: 'open' or 'glad' (shut and smiling). mouth: 'open' or 'smile'. */
  const face = ({ eyes = 'open', mouth = 'smile', brow = HAIR, lips = 0xa8483a } = {}) => on(0, TOP, [
    on(SKIN, TOP, [P(skull, 0xffffff, ...HEAD), P(BEAD, 0xf2cfc2, 0, 1.142, z(0, 1.142) + .004, [.017, .015, .017]), ...[-1, 1].map(k => P(PUFF, 0xf4d6ca, k * .18, 1.15, -.012, [.022, .04, .026]))]),
    ...[-1, 1].flatMap(k => [
      eyes === 'open' ? [P(PUFF, INK, k * .068, 1.172, z(.068, 1.172) - .003, [.018, .029, .011], [0, k * .3, 0]), P(BEAD, 0xffffff, k * .068 + .006, 1.184, z(.068, 1.184) + .007, .0062)] : P(arc(.026, .0062), INK, k * .07, 1.163, z(.07, 1.17) + .001, 1, [0, k * .32, 0]),
      P(PUFF, brow, k * .07, 1.226, z(.07, 1.226), [.026, .0065, .008], [0, k * .35, k * -.12]), on(SKIN, TOP, P(new T.CircleGeometry(1, 9), 0xf4a898, k * .11, 1.12, z(.11, 1.12) + .006, [.03, .019, 1], [.2, k * .78, 0]))]),
    mouth === 'open' ? [P(half, WINE, 0, 1.108, z(0, 1.09) + .004, [.036, .034, 1], [.12, 0, 0]), P(half, 0xd9776a, 0, 1.092, z(0, 1.085) + .006, [.02, .014, 1], [.12, 0, 0])] : P(arc(.026, .0058), lips, 0, 1.107, z(0, 1.09) + .001, 1, [0, 0, Math.PI])]);

  /* clothes */
  const cross = (dye, colour) => on(dye, 0, [P(wire([[-.062, .985, .03], [-.05, .93, .086], [-.012, .86, .124], [.012, .83, .132]], .0155, 6, 5), colour), P(wire([[.062, .985, .03], [.052, .93, .09], [.012, .85, .134], [-.052, .74, .137], [-.1, .665, .112]], .0165, 9, 5), colour)]);
  const jacket = on(A, 0, [P(loft([[.45, .14, .1], [.435, .186, .15], [.5, .184, .147], [.6, .163, .13], [.72, .169, .131], [.83, .172, .127], [.905, .143, .108], [.955, .08, .072], [.985, .058, .056]], 13), CLOTH)]);
  const gown = on(A, 0, [P(loft([[.06, .1, .1], [.045, .222, .19], [.16, .214, .182], [.4, .188, .156], [.6, .165, .133], [.72, .169, .131], [.83, .172, .127], [.905, .143, .108], [.955, .08, .072], [.985, .058, .056]], 18, 6, .035), CLOTH)]);
  const bodice = on(A, 0, [P(loft([[.68, .15, .124], [.76, .163, .13], [.83, .168, .127], [.905, .14, .106], [.955, .078, .07], [.985, .056, .054]], 12), CLOTH)]);
  const skirt = on(B, 0, [P(loft([[.05, .12, .12], [.03, .298, .272], [.13, .272, .248], [.34, .222, .198], [.56, .176, .152], [.72, .16, .135], [.765, .166, .138]], 36, 9, .085), CLOTH)]);
  const slippers = c => [-1, 1].flatMap(k => [P(PUFF, c, k * .085, .04, .1, [.055, .04, .115]), P(PUFF, 0xe8dcc4, k * .085, .014, .1, [.058, .016, .118])]);
  const legs = (cuff = CREAM) => [on(B, 0, [-1, 1].map(k => P(loft([[.115, .05, .05], [.16, .082, .085], [.3, .09, .094], [.5, .084, .092]], 10), CLOTH, k * .088))), [-1, 1].map(k => P(loft([[.05, .047, .05], [.125, .054, .056]], 9), cuff, k * .088)), slippers(INK)];
  const sash = (dye, colour, y = .6) => on(dye, 0, [P(ring(y, .062, .166, .133, .012), colour), P(PUFF, colour, .085, y + .03, .128, [.032, .028, .02]), P(wire([[.085, y + .02, .135], [.1, y - .07, .158], [.094, y - .19, .165]], .0145, 5, 4), colour), P(wire([[.08, y + .02, .135], [.066, y - .06, .16], [.052, y - .145, .166]], .0145, 5, 4), colour)]);
  const hem = (dye, colour, y, w, d) => on(dye, 0, P(ring(y, .034, w, d, .007), colour));
  const buttons = [P(wire([[0, .975, .06], [0, .9, .112], [0, .8, .134], [0, .7, .134], [0, .6, .134], [0, .46, .152]], .0062, 9, 4), CREAM), ...[.9, .81, .72, .63, .54].map(y => P(BOX, CREAM, 0, y, .137 - Math.max(0, y - .8) * .2 + Math.max(0, .62 - y) * .16, [.062, .0125, .014]))];
  const collar = (dye, colour) => on(dye, 0, P(ring(.95, .052, .066, .064, .008), colour));

  /** An arm hanging straight down. wide: how far the sleeve opens at the wrist. bare: rolled up to the shoulder. */
  const arm = (k, { wide = .062, cuff = CREAM, bare = false, extra = [] } = {}) => { const x = k * SHOULDER[0], limb = k < 0 ? LEFT : RIGHT, skin = [P(PUFF, 0xffffff, x, HAND, .004, [.037, .046, .042]), P(BEAD, FLESH[0], x - k * .03, HAND + .012, .026, [.014, .026, .015])];
    const tube = (r0, r1, end = .575) => loft([[.935, .03], [.9, r0], [.82, r0], [.755, mix(r0, r1, .35)], [ELBOW, mix(r0, r1, .45)], [.675, mix(r0, r1, .6)], [end, r1, r1 * 1.08]], wide > .07 ? 12 : 8), lining = (r1, end = .575) => P(new T.CircleGeometry(1, 10), 0x54443f, x, end + .012, 0, [r1 * .97, r1 * 1.05, 1], [Math.PI / 2, 0, 0]);
    return on(0, limb, [on(SKIN, limb, bare ? [skin, P(tube(.05, .038, .53), FLESH, x)] : [skin, P(REED, FLESH[0], x, .58, 0, [.03, .06, .03])]), bare ? [] : [on(A, limb, [P(tube(.058, wide), CLOTH, x), lining(wide)]), P(loft([[.572, wide * .98, wide * 1.06], [.576, wide + .007, wide * 1.08 + .007], [.602, wide + .006, wide * 1.08 + .005], [.606, wide * .96, wide * 1.03]], wide > .07 ? 12 : 8), cuff, x)], under(extra, x, HAND, .02)]); };
  const neck = on(SKIN, 0, P(REED, 0xf0d2c6, 0, .985, 0, [.05, .1, .05]));

  /* heads */
  const hair = (c, ...a) => on(0, TOP, P(mop(...a), c, ...HEAD)), top = list => on(0, TOP, list);
  const fringe = c => [-.105, -.055, 0, .055, .105].map((x, i) => P(PUFF, c, x, 1.262 - Math.abs(x) * .28, z(x, 1.25) - .004, [.034, .043, .017], [-.3, x * 4, -x * 2.4]));
  const bow = (x, y, zz, s = 1) => [P(PUFF, RED, x - .03 * s, y, zz, [.03 * s, .02 * s, .012], [0, 0, .4]), P(PUFF, RED, x + .03 * s, y, zz, [.03 * s, .02 * s, .012], [0, 0, -.4]), P(BEAD, GOLD, x, y, zz + .01, .011 * s)];
  const kid = list => list.map(p => p.rig?.[1] === TOP ? { ...p, m: new T.Matrix4().makeTranslation(0, NECK * -.2, 0).multiply(new T.Matrix4().makeScale(1.2, 1.2, 1.2)).multiply(p.m || new T.Matrix4()) } : p);   // a child has a bigger head

  /* things to hold. They point forward while the arm hangs, and up once the elbow bends */
  const stick = (from, to, r = .0085, c = 0x8a5a34) => P(REED, c, 0, 0, (from + to) / 2, [r, to - from, r], [Math.PI / 2, 0, 0]);
  const pinwheel = [stick(-.08, .3), ...Array.from({ length: 6 }, (_, i) => { const a = i * TAU / 6; return P(PUFF, [0xc8503a, 0xe0b04e, 0x5f8a7e][i % 3], Math.cos(a) * .058, .012, .31 + Math.sin(a) * .058, [.05, .008, .027], [0, -a - .5, 0]); }), P(BEAD, CREAM, 0, .022, .31, .016)];
  const flag = [stick(-.1, .42), P(sheet(5, 3, (u, v) => { const tall = .1 * (1 - u); return [u * .2, Math.sin(u * 5) * .012, .3 + (v - .5) * 2 * tall, .6 + .4 * Math.cos(u * 5)]; }), [0x8d2c1e, RED]), P(sheet(5, 3, (u, v) => { const tall = .1 * (1 - u); return [(1 - v < 0 ? 0 : u) * .2, Math.sin(u * 5) * .012 - .003, .3 - (v - .5) * 2 * tall, .6 + .4 * Math.cos(u * 5)]; }), [0x8d2c1e, RED]), P(BEAD, GOLD, 0, 0, .425, .016)];
  const roundFan = [stick(-.05, .12, .008), P(BALL, 0xf0e4c8, 0, 0, .21, [.088, .006, .096]), P(new T.TorusGeometry(.092, .007, 3, 14), GOLD, 0, 0, .21, 1, [Math.PI / 2, 0, 0]), ...[[0, .225], [.025, .2], [-.024, .205]].map(([x, y]) => P(PUFF, 0xc8604e, x, .006, y, [.018, .006, .018]))];
  const haws = [stick(-.06, .34, .007, 0xd8b980), ...[.1, .155, .21, .265, .32].map((q, i) => P(PUFF, i % 2 ? 0xb5301f : 0xc23a26, 0, 0, q, .032))];
  const cane = [stick(-.62, .16, .014, 0x7a4c2c), P(PUFF, 0xb98a48, 0, 0, .17, [.034, .034, .04]), P(PUFF, 0xb98a48, 0, 0, .225, [.024, .024, .028])];
  const beater = under([stick(-.05, .24, .011, 0xe0c79a), P(PUFF, 0xe0c79a, 0, 0, .245, .02), P(REED, RED, 0, 0, -.06, [.012, .02, .012], [Math.PI / 2, 0, 0])].map(p => ({ ...p, m: new T.Matrix4().makeRotationX(1.2) })), 0, 0, 0);
  const cymbal = k => [P(turned([[.001, .03], [.032, .026], [.045, .004], [.12, -.006], [.122, -.012], [.001, -.01]], 14), [0xb9862f, 0xe0b552], -k * .03, 0, 0, 1, [0, 0, k * Math.PI / 2]), P(PUFF, RED, k * .005, 0, 0, .016)];

  return {
    girl: [skirt, bodice, cross(B, CLOTH), slippers(WINE), on(B, 0, P(ring(.735, .05, .163, .136, .01), 0xffffff)), [-.03, .03].map(x => P(wire([[x * .4, .76, .152], [x, .62, .182], [x * 1.5, .44, .218]], .0105, 6, 4), CREAM)), neck, arm(-1, { wide: .088 }), arm(1, { wide: .088, extra: pinwheel }), face({ mouth: 'open' }), hair(HAIR, .5, -.35),
      top([fringe(HAIR), [-1, 1].map(k => [P(BALL, HAIR, k * .145, 1.325, -.03, [.07, .066, .066]), P(new T.TorusGeometry(.043, .013, 4, 9), RED, k * .118, 1.288, -.024, 1, [1.1, k * .5, 0]), bow(k * .162, 1.268, .035), P(wire([[k * .165, 1.265, .02], [k * .2, 1.19, .03], [k * .19, 1.1, .02]], .0095, 5, 4), RED)])])],
    lady: [skirt, bodice, cross(0, CREAM), slippers(0x8a4a3c), hem(0, GOLD, .74, .163, .136), P(wire([[0, .76, .152], [.012, .58, .19], [0, .36, .232]], .013, 6, 4), RED), P(new T.TorusGeometry(.022, .008, 3, 8), 0x6fa394, 0, .56, .196), neck, arm(-1, { wide: .1, cuff: GOLD }), arm(1, { wide: .1, cuff: GOLD, extra: roundFan }), face({ eyes: 'glad', lips: 0xb8372a }), hair(HAIR, .36, -.42),
      top([[-1, 1].map(k => P(PUFF, HAIR, k * .078, 1.268, .102, [.078, .044, .05], [.2, k * .5, k * -.5])), P(BALL, HAIR, 0, 1.385, -.045, [.086, .072, .078]), P(BALL, HAIR, 0, 1.462, -.05, [.052, .042, .05]), P(REED, GOLD, 0, 1.405, -.03, [.0075, .28, .0075], [0, 0, 1.45]), [.128, .15].map((x, i) => P(PUFF, [0xc8604e, 0xe6c9a0][i], x, 1.36 + i * .035, .02, .026)), P(wire([[.142, 1.41, -.02], [.16, 1.34, 0], [.158, 1.27, .01]], .0045, 5, 4), GOLD), P(BEAD, RED, .158, 1.262, .01, .013), [-1, 1].map(k => P(BEAD, 0x6fa394, k * .187, 1.095, 0, [.01, .017, .01]))])],
    boy: [legs(), jacket, buttons, collar(B, CLOTH), hem(B, CLOTH, .438, .184, .148), neck, arm(-1, { wide: .06 }), arm(1, { wide: .06, extra: flag }), face({ mouth: 'open' }), hair(HAIR, .5, -.1),
      top([P(turned([[.194, 0], [.2, .035], [.19, .085], [.15, .14], [.08, .172], [.001, .18]], 16), [0x57201c, 0x8b2f25], 0, 1.232, -.004), P(turned([[.196, -.006], [.206, .008], [.206, .034], [.196, .046]], 16), GOLD, 0, 1.228, -.004), P(PUFF, RED, 0, 1.425, -.004, .03), [0, 1, 2, 3, 4, 5].map(i => P(wire([[0, 1.418, 0], [Math.sin(i * TAU / 6) * .14, 1.372, Math.cos(i * TAU / 6) * .14], [Math.sin(i * TAU / 6) * .196, 1.28, Math.cos(i * TAU / 6) * .196]], .0042, 5, 3), GOLD, 0, 0, -.004)), P(PUFF, 0x6fa394, 0, 1.254, .204, [.018, .018, .009])])],
    man: [gown, cross(0, CREAM), sash(B, CLOTH), slippers(INK), hem(B, CLOTH, .046, .218, .187), neck, arm(-1, { wide: .092 }), arm(1, { wide: .092 }), face({ eyes: 'open' }), hair(HAIR, .44, -.15),
      top([P(loft([[1.225, .19, .184], [1.29, .194, .186], [1.4, .176, .162, -.012], [1.408, .15, .135, -.012], [1.405, .02, .02, -.012]], 14), [0x2a2328, 0x4a3f44]), P(ring(1.222, .042, .188, .182, .009), 0x5b4a48), P(BOX, 0x6fa394, 0, 1.244, .196, [.03, .028, .012]), [-1, 1].map(k => P(wire([[k * .05, 1.27, -.18], [k * .085, 1.14, -.215], [k * .095, .98, -.2]], .013, 6, 4), 0x3a3034)), [-1, 1].map(k => P(PUFF, HAIR, k * .022, 1.117, z(.02, 1.117) + .002, [.024, .006, .007], [0, 0, k * -.35]))])],
    elder: [gown, cross(B, CLOTH), sash(0, 0x8a6a3e), slippers(0x5a4338), hem(0, GOLD, .046, .218, .187), neck, arm(-1, { wide: .095, cuff: GOLD }), arm(1, { wide: .095, cuff: GOLD, extra: cane }), face({ eyes: 'glad', brow: 0xf2ece0 }), hair(GREY, .52, -.2),
      top([P(BALL, GREY, 0, 1.4, -.02, [.06, .055, .058]), P(REED, 0x6fa394, 0, 1.395, -.02, [.009, .2, .009], [0, 0, 1.5]), P(ring(1.342, .03, .04, .04, .008), WINE, 0, 0, -.02), P(sheet(6, 5, (u, v) => { const w = .105 * Math.sin(Math.PI * Math.min(1, .28 + v * .74)) ** .7, x = (u - .5) * 2; return [-x * w, 1.112 - v * .3, .15 + .045 * Math.sin(v * 2.2) + (1 - x * x) * .035 - Math.max(0, .25 - v) * .1, .62 + .38 * Math.abs(Math.cos(u * 11))]; }), [0xc9c0b0, 0xf6f1e6]), [-1, 1].map(k => [P(PUFF, 0xf6f1e6, k * .036, 1.112, z(.036, 1.112) + .008, [.042, .013, .014], [0, k * .3, k * -.45]), P(PUFF, 0xf6f1e6, k * .1, 1.212, z(.1, 1.212) - .002, [.022, .011, .012], [0, k * .5, k * -.75])])])],
    farmer: [legs(0xd8cba8), jacket, cross(0, CREAM), sash(B, CLOTH, .56), neck, arm(-1, { wide: .056, cuff: 0xd8cba8 }), arm(1, { wide: .056, cuff: 0xd8cba8 }), face({ mouth: 'open' }), hair(HAIR, .4, -.1),
      top([P(turned([[.335, 0], [.24, .075], [.13, .155], [.045, .215], [.001, .226]], 16), [0xa98a54, 0xe0c88e], 0, 1.262, -.01, 1, [-.1, 0, 0]), P(turned([[.001, .14], [.13, .1], [.325, -.002]], 16), 0x7a6238, 0, 1.262, -.01, 1, [-.1, 0, 0]), [.32, .235, .15].map((r, i) => P(new T.TorusGeometry(r, .0062, 3, 16), 0x957543, 0, 1.268 + [.006, .077, .143][i], -.01 - [0, .008, .015][i], 1, [Math.PI / 2 - .1, 0, 0])), [-1, 1].map(k => P(wire([[k * .19, 1.29, .02], [k * .172, 1.14, .06], [k * .06, .995, .085]], .0062, 6, 3), WINE))])],
    child: kid([legs(CREAM), jacket, buttons, collar(0, GOLD), hem(0, GOLD, .438, .184, .148), neck, arm(-1, { wide: .066, cuff: GOLD }), arm(1, { wide: .066, cuff: GOLD, extra: haws }), face({ mouth: 'open' }), hair(0xc98a34, .42, -.62, 1.13),
      top([[-1, 1].map(k => [P(BALL, 0xc98a34, k * .135, 1.352, -.02, [.055, .055, .03], [0, 0, k * -.3]), P(PUFF, 0xe9b9a0, k * .135, 1.35, .004, [.034, .034, .016]), P(PUFF, 0xf4ead2, k * .06, 1.316, .142, [.026, .03, .014]), P(PUFF, INK, k * .058, 1.314, .156, [.012, .016, .008]), P(wire([[k * .175, 1.19, .07], [k * .2, 1.14, .075], [k * .19, 1.06, .085]], .016, 5, 5), CREAM), [1.23, 1.19].map(y => P(wire([[k * .186, y, .02], [k * .197, y + .012, -.05]], .0075, 3, 4), 0x5a3420))]), [1.372, 1.35, 1.328].map((y, i) => P(BOX, 0x5a3420, 0, y, [.09, .118, .14][i], [[.05, .038, .05][i], .0085, .012], [-.7, 0, 0])), P(BOX, 0x5a3420, 0, 1.35, .118, [.0085, .05, .012], [-.75, 0, 0]), P(PUFF, 0xc8604e, 0, 1.288, .166, [.017, .012, .012])])].flat(9)),
    drummer: troupe(beater, beater), cymbals: troupe(cymbal(-1), cymbal(1)),
  };

  function troupe(left, right) {
    return [legs(0xf4ead6), [-1, 1].map(k => [P(ring(.115, .055, .07, .072, .022), 0xf4ead6, k * .088), P(ring(.32, .045, .09, .092, .018), 0xf4ead6, k * .088)]), jacket, buttons, hem(0, GOLD, .438, .184, .148), collar(0, GOLD), sash(0, GOLD), neck, arm(-1, { bare: true, extra: left }), arm(1, { bare: true, extra: right }), [-1, 1].map(k => on(0, k < 0 ? LEFT : RIGHT, [P(PUFF, RED, k * SHOULDER[0], .888, 0, [.066, .062, .066]), P(ring(.838, .024, .054, .054, .008), GOLD, k * SHOULDER[0]), P(ring(.585, .05, .04, .042, .01), INK, k * SHOULDER[0])])), face({ mouth: 'open' }), hair(HAIR, .5, -.05),
      top([P(ring(1.236, .042, .186, .178, .012), RED), P(PUFF, HAIR, 0, 1.375, -.02, [.052, .05, .052]), P(ring(1.33, .024, .036, .036, .008), RED, 0, 0, -.02), P(PUFF, RED, .02, 1.255, -.195, [.03, .024, .02]), [.05, -.012].map((x, i) => P(wire([[.02, 1.25, -.2], [x, 1.14, -.235], [x * 1.4, 1.02 + i * .04, -.225]], .0135, 5, 4), RED))])];
  }
}

/** Every kind of person as one mesh: { girl, lady, boy, man, elder, farmer, child, drummer, cymbals }. */
export function people(T, K) { return Object.fromEntries(Object.entries(parts(T, K)).map(([k, list]) => [k, K.bake([list].flat(9))])); }

/** The paint and the moves. `joy` and `shock` go from 0 to 1. */
export function lively(T) {
  const live = { uT: { value: 0 }, uBeat: { value: 0 }, joy: { value: 0 }, shock: { value: 0 } }, mat = new T.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, live);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec2 rig; attribute vec3 dyeA, dyeB, dyeS; attribute vec2 soul; uniform float uT, uBeat, joy, shock;
      mat3 rx(float a) { float s = sin(a), c = cos(a); return mat3(1., 0., 0., 0., c, s, 0., -s, c); }
      mat3 ry(float a) { float s = sin(a), c = cos(a); return mat3(c, 0., -s, 0., 1., 0., s, 0., c); }
      mat3 rz(float a) { float s = sin(a), c = cos(a); return mat3(c, s, 0., -s, c, 0., 0., 0., 1.); }
      // how an arm is held: raised to the side, raised to the front, turned inwards, elbow
      vec4 pose(float act, float right, float p) {
        float s = sin(p * 2.), c = .5 + .5 * s;
        if (act < .5) return vec4(.06, .62, mix(.16, .5, c), 1.35);
        if (act < 1.5) return right > .5 ? vec4(2.45 + .3 * s, 0., 0., .35) : vec4(.2, .1, .1, .5);
        if (act < 2.5) return right > .5 ? vec4(.16, .5 + .12 * s, .05, 1.35 + .16 * s) : vec4(.17, .06 + .05 * s, .1, .42);
        if (act < 3.5) return vec4(.05, .42, .62, 1.42);
        if (act < 4.5) { float h = .5 + .5 * sin(uBeat + right * 3.1416); return vec4(.2 + h * .2, .35 + h * .75, .12, .75 + h * .75); }
        float h = .5 + .5 * sin(uBeat); return vec4(.1, .8, mix(-.35, .3, h), 1.2);
      }`)
      .replace('#include <beginnormal_vertex>', `
        float ph = uT * 1.8 + soul.x, limb = rig.y, busy = step(3.5, soul.y), cheer = joy * (1. - busy), gasp = shock * (1. - busy), hop = abs(sin(uT * 5.2 + soul.x)) * .24 * cheer;
        mat3 bone = mat3(1.), fore = mat3(1.); vec3 hinge = vec3(0.), elbow = vec3(0.);
        if (limb > .5 && limb < 2.5) {
          float right = limb - 1., side = right * 2. - 1.; vec4 a = pose(soul.y, right, ph);
          a = mix(a, vec4(2.5 + .28 * sin(uT * 9. + soul.x + right), .1, 0., .4), cheer); a = mix(a, vec4(.5, 1.05, .35, 2.2), gasp);
          hinge = vec3(side * ${SHOULDER[0]}, ${SHOULDER[1]}, 0.); elbow = vec3(hinge.x, ${ELBOW}, 0.); bone = rz(side * a.x) * ry(-side * a.z) * rx(-a.y); fore = rx(-a.w * smoothstep(${ELBOW + .035}, ${ELBOW - .035}, position.y));
        } else if (limb > 2.5) { hinge = elbow = vec3(0., ${NECK.toFixed(1)}, 0.); bone = rz(.07 * sin(ph + .6)) * rx(.05 * sin(ph * 2.) - .16 * cheer - .1 * gasp) * ry(.16 * sin(ph * .43 + soul.x)); }
        vec3 objectNormal = bone * (fore * normal);`)
      .replace('#include <begin_vertex>', `vec3 transformed = bone * (fore * (position - elbow) + elbow - hinge) + hinge;
        { float up = max(0., transformed.y - .06), lean = .05 * sin(ph) * (1. - busy); transformed.x += lean * up * up; transformed.z -= gasp * .12 * up * up; transformed.y += hop - up * .018 * (1. + cos(ph * 2.)); }`)
      .replace('#include <color_vertex>', `#include <color_vertex>
        vColor.rgb *= rig.x < .5 ? vec3(1.) : rig.x < 1.5 ? dyeA : rig.x < 2.5 ? dyeB : dyeS;`);
  };
  return { mat, live };
}
