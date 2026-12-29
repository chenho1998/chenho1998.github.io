// The usual way to show a group of keys: a row (or column) of tiles with a line crossing them.
// The eight keys of the final get the class .many on the row, so they can be drawn bolder.
// Style .key, .key.v (up and down), .key.now, #burn and #line in skin.css, or pass hooks for something richer.
import { calm } from './game.js';
export function bar({ ratio = 1.24, many = ratio, wide = .62, tall = .72, gap = [9, 5], edge = 18, column = false, tile, tick, trail = true } = {}) {
  let tiles = [], row, burn, line, g;
  return {
    deal(el, keys, o) {
      row = el; el.classList.toggle('many', keys.length > 5); const n = keys.length, full = n > 5, space = full ? gap[1] : gap[0], long = column ? o.h : o.w, short = column ? o.w : o.h;
      const a = Math.min(short * (column ? .82 : wide), (long - (full ? Math.min(edge, 10) : edge)) / n - space), w = a, h = column ? a : Math.min(short * tall, a * (full ? many : ratio)), step = (column ? h : w) + space;
      g = { x0: (long - n * step) / 2, step, space }; row.style.setProperty('--w', w + 'px'); row.style.setProperty('--h', h + 'px'); row.innerHTML = trail ? '<div id="burn"></div>' : ''; burn = row.querySelector('#burn');
      tiles = keys.map((k, i) => { const e = document.createElement('div'); e.className = `key ${o.upright(k) ? 'v' : 'h'}${i ? '' : ' now'}`; e.dataset.k = k; if (tile) tile(e, k, i, o); else e.innerHTML = o.glyph(k); e.style[column ? 'top' : 'left'] = g.x0 + i * step + space / 2 + 'px'; row.append(e); return e; });
      line = document.createElement('div'); line.id = 'line'; line.hidden = true; row.append(line); if (burn) burn.style.transform = 'scale(0)';
    },
    tick(s) {
      const x = g.x0 + Math.max(0, Math.min(s.n, s.elapsed / s.limit)) * g.step, from = g.x0 + s.at * g.step, len = Math.max(0, x - from) / 100; line.hidden = false; line.style.transform = column ? `translateY(${x}px)` : `translateX(${x}px)`;
      if (burn) burn.style.transform = column ? `translateY(${from}px) scaleY(${len})` : `translateX(${from}px) scaleX(${len})`; tick?.(s, tiles, g);
    },
    done(i, dir) {
      const e = tiles[i], dx = { left: -50, right: 50, up: 0, down: 0 }[dir]; e.classList.remove('now'); e.classList.add('done'); tiles[i + 1]?.classList.add('now'); if (i === tiles.length - 1) line.hidden = true;
      if (this.keep) return; e.animate(calm.matches ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px,-64px) rotate(${dx * .5 || 12}deg) scale(.8)`, opacity: 0 }], { duration: 230, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'forwards' });
    },
    lost(i) { tiles[i]?.classList.add('lost'); },
  };
}
