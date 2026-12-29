// The gameplay, with no drawing in it. Times are in seconds.
// Change a number here and every game changes once main is merged into its branch.
export const DIRS = ['left', 'up', 'down', 'right'];
export const LEAD = 0.15;                       // in the final, a first key this soon before "go" still counts

export const ROUNDS = [
  { limit: 1.50, groups: [1, 1, 1, 1, 1], hits: 2, gap: [0.55, 1.00] },
  { limit: 1.10, groups: [1, 1, 2, 1, 2], hits: 1, gap: [0.55, 1.00] },
  { limit: 0.80, groups: [1, 2, 1, 3, 2], hits: 1, gap: [0.50, 1.10] },
  { limit: 0.55, groups: [1, 2, 1, 3, 4], hits: 1, gap: [0.50, 1.20] },
  { limit: 0.26, groups: [8],             hits: 0, gap: [0.70, 0.70], look: 1 },   // look = seconds to read before "go"
];
export const LAST = ROUNDS.length - 1;

/** Random keys, never three the same in a row. `before` is what the player just had. */
export function deal(n, before = []) {
  const all = before.slice(-2), from = all.length;
  while (all.length < from + n) {
    const d = DIRS[Math.random() * 4 | 0], k = all.length;
    if (k < 2 || all[k - 1] !== d || all[k - 2] !== d) all.push(d);
  }
  return all.slice(from);
}

/** One group of keys on screen together. The timer crosses them one after another. */
export class Group {
  constructor(keys, limit, lead = 0) { Object.assign(this, { keys, limit, lead, start: Infinity, readyAt: Infinity, at: 0, last: 0, over: false }); }
  begin(t) {
    // After resuming, start the timer at the first unanswered key.
    this.readyAt = this.last = t;
    this.start = t - this.at * this.limit;
  }
  due(i = this.at) { return this.start + (i + 1) * this.limit; }
  press(dir, t) {
    if (this.over || t < this.readyAt - this.lead) return { kind: 'ignored' };
    if (t > this.due()) return this.fail('late');
    if (dir !== this.keys[this.at]) return this.fail('wrong');
    const left = Math.min(1, (this.due() - t) / this.limit), took = Math.max(0, t - this.last), first = this.at === 0;
    this.last = Math.max(t, this.start); this.at++; this.over = this.at === this.keys.length;
    return { kind: 'good', left, took, first, done: this.over };
  }
  fail(kind) { this.over = true; return { kind }; }
}

export const points = (round, left) => 100 * (round + 1) + Math.round(100 * (round + 1) * left);
export const noHitBonus = round => 500 * (round + 1);
export const halve = score => Math.floor(score / 2);
