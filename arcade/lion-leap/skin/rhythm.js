// All times are seconds. The score, moving notes and hit tests use the same subdivision.
import { Group } from '../engine/rules.js';

export const ticks = [.2, .19, .18, .17, .162, .15];
export function cadence(round) {
  const tick = ticks[Math.min(4, Math.floor((round - 1) / 5))];
  const interval = tick * (round < 3 ? 6 : round < 11 ? 4 : round < 21 ? 3 : 2);
  const window = Math.min(interval * .46, Math.max(.144, .33 - (round - 1) * .009));
  return { tick, interval, window, lead: tick * (round < 3 ? 7 : round < 11 ? 6 : 5) };
}

export class BeatSequence extends Group {
  constructor(keys, round) {
    const grid = cadence(round);
    super(keys, grid.lead + (keys.length - 1) * grid.interval + grid.window);
    Object.assign(this, grid);
    this.fresh = true;
  }
  begin(t, align = 0) {
    super.begin(t);
    this.first = t + this.lead + align;
    this.limit += align;
  }
  target(i = this.at) { return this.first + this.interval * i; }
  due(i = this.at) { return this.target(i) + this.window; }
  press(dir, t) {
    if (this.fresh || this.over || t < this.start) return { kind: 'ignored' };
    const offset = t - this.target();
    if (offset > this.window) return this.fail('late');
    if (dir !== this.keys[this.at]) return this.fail('wrong');
    // A correctly read note before the ring stays in play. It cannot score until it reaches the ring.
    if (offset < -this.window) return { kind: 'early' };
    const hit = super.press(dir, t);
    hit.left = Math.max(0, 1 - Math.abs(offset) / this.window);
    hit.error = Math.abs(offset);
    return hit;
  }
}

// Position each note from the clock, so a resize or slow frame cannot change the hit time.
export function noteRail() {
  let row, notes, ring, center, travel, size, pulsed = -1, track;
  return {
    deal(el, keys, {glyph, upright, w, h, sequence}) {
      row = el;
      track = sequence;
      pulsed = -1;
      row.className = 'rhythm';
      size = Math.round(Math.max(26, Math.min(h * .56, w * .146, 78)));
      center = Math.min(w * .26, Math.max(size * 1.14, w * .14));
      const minGap = size * 1.31 / track.interval;
      travel = Math.max(minGap, (w - center - size * .65) / (track.lead + .42 + track.interval));
      row.style.setProperty('--note', size+'px');
      row.style.setProperty('--strike', center+'px');
      row.style.setProperty('--zone', 2 * track.window * travel+'px');
      row.innerHTML = '<div class="track"></div><div class="zone"></div><div class="ring" aria-hidden="true"></div>';
      ring = row.querySelector('.ring');
      notes = keys.map((dir, i) => {
        const note = document.createElement('div');
        note.dataset.k = dir;
        note.className = 'key'+(upright(dir) ? ' v' : '')+(i===track.at?' now':'')+(i<track.at?' done':'');
        note.innerHTML = glyph(dir);
        row.append(note);
        return note;
      });
      this.tick(track.fresh ? 0 : performance.now()/1000);
    },
    tick(t) {
      const remaining = track.fresh ? track.lead : track.first - t;
      for (let i = track.at; i < notes.length; i++) {
        const delta = remaining + i * track.interval;
        const x = center + travel * delta;
        const note = notes[i];
        note.style.transform = 'translate3d('+ (x - size/2).toFixed(2) +'px,0,0)';
        note.classList.toggle('hot', Math.abs(delta) <= track.window);
      }
      const gap = remaining + track.at * track.interval;
      row.classList.toggle('in-time', Math.abs(gap) <= track.window);
      if (!track.fresh && gap <= 0 && pulsed !== track.at) {
        pulsed = track.at;
        return true;
      }
      return false;
    },
    done(i) {
      notes[i].classList.remove('now');
      notes[i].classList.add('done');
      notes[i+1]?.classList.add('now');
      ring.animate([{filter:'brightness(2.3)'},{filter:'none'}], {duration:190});
    },
    lost(i) { notes[i]?.classList.add('lost'); }
  };
}
