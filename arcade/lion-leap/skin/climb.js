// Lion Leap's own rules: endless rounds, each harder than the last. No drawing in here. Times are in seconds.
// The other games keep the five shared rounds in engine/rules.js.
import { cadence } from './rhythm.js';
import { Group, points, noHitBonus } from '../engine/rules.js';

export const STAGE = 5;            // rounds in one place; a lettuce hangs at the end of each
export const PLACES = 5;           // courtyard, rooftops, lantern river, stone peaks over the clouds, moon. The moon goes on for ever
export const MAX_KEYS = 8;         // as many as fit on a small phone

/** The game uses the combo score key. Keep steady available to the ranking API for legacy scores. */
export const WAYS = {
  steady: { steps: [] },
  combo: { steps: [5, 12, 20, 30, 45, 60, 80] },
};

// The deadline for the last note includes its late window. Each note has its own deadline.
export function level(n) {
  const keys = Math.min(MAX_KEYS, 2 + Math.floor((n - 1) / 2));
  const {lead, interval, window} = cadence(n);
  return {keys, time:lead + (keys - 1) * interval + window};
}
export const place = n => Math.min(PLACES - 1, Math.floor((n - 1) / STAGE));
export const isLettuce = n => n % STAGE === 0;

/** How many times over a key scores, with this many right keys in a row. A single miss ends the run. */
export const times = (chain, way) => 1 + WAYS[way].steps.filter(n => chain >= n).length;

/** The jumps, in metres: each pole is higher than the last, and round by round they stand further apart and get smaller. top: 1 is full size. */
export const leap = n => { const q = Math.min(1, (n - 1) / 19); return { rise: .35 + .4 * q, gap: 1.8 + .7 * q, top: 1 - .42 * q }; };

/** Combo only: which jumps are a somersault. 0 none, 1 a flip, 2 a big one because the points just went up. At x8 every jump flips. */
const EVERY = [0, 0, 5, 4, 4, 3, 3, 2, 1];
export const flips = chain => { const x = times(chain, 'combo'); return x < 2 ? 0 : x > times(chain - 1, 'combo') ? 2 : chain % EVERY[x] ? 0 : 1; };

/** Combo only: the golden stairs, a bonus after the third round in each place. The same key `run` times, then the other way, until the time is up.
    The timer ends the bonus. A wrong direction ends the entire run. */
export const STAIRS = { after: 3, run: 5, time: 7 };
export const hasStairs = (n, way) => way === 'combo' && n % STAGE === STAIRS.after;
export const stair = (round, last) => 25 * round + (last ? 100 * round : 0);   // the last step of each flight pays extra

/** For the ranking server. The most points a game that ended in round n could have: no player is this good, but a made-up score often is higher. */
export const mostPoints = (n, way) => {
  const x = WAYS[way].steps.length + 1, full = i => level(i, way).keys * points(i - 1, 1) * x; let all = 0;  // No retries or extra lives can add to this score.
  for (let i = 1; i <= n; i++) all += full(i) + (isLettuce(i) ? noHitBonus(i / STAGE - 1) : 0) + (hasStairs(i - 1, way) ? STAIRS.time * (15 * stair(i) + 3 * (stair(i, true) - stair(i))) * x : 0);   // 15 keys a second on the stairs
  return all;
};
/** Conservative lower bound on time for a completed sequence of beats. */
export const leastTime = n => (n - 1) * 1.4;

/** All the keys of a round, against one clock. */
export class Sequence extends Group {
  due() { return this.start + this.limit; }
}

/** How two names are compared: Mei, MEI and mei are one name, and it belongs to one player. */
export const same = n => String(n ?? '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();

/** A name needs three letters, or two characters in Chinese, Japanese or Korean, and has twelve at most. The ranking server asks the same. */
export const nameFits = n => n.length <= 12 && [...n].reduce((s, c) => s + (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7ff\uf900-\ufaff\u{20000}-\u{3ffff}]/u.test(c) ? 2 : 1), 0) >= 3;
