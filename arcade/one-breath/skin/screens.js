const $ = id => document.getElementById(id);
const icon = d => `<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const settings = icon('M3 7h5m4 0h9M3 17h10m5 0h3M10 4a3 3 0 1 1 0 6 3 3 0 1 1 0-6M16 14a3 3 0 1 1 0 6 3 3 0 1 1 0-6');
const trophy = icon('M6 3H18V7Q18 14 12 15Q6 14 6 7ZM6 5H2Q2 11 6 11M18 5H22Q22 11 18 11M12 15V20M8 21H16');
const katana = icon('M2 22L8 16M4 14L10 20M7 15L20 2L22 2L21 6L9 17M3 19L5 21');

// Keep preferences available without putting a form between the player and the first duel.
export function install({ pause, home, store }) {
  $('hud').insertAdjacentHTML('afterbegin',`
    <div id="best">${trophy}<span>Best</span><b id="record"></b></div>
    <button type="button" id="setup" aria-label="Player settings">${settings}</button>
    <button type="button" id="pause" aria-label="Pause duel">${icon('M8 5V19M16 5V19')}</button>`);
  $('app').insertAdjacentHTML('beforeend',`
    <dialog id="prefs" aria-labelledby="prefsTitle">
      <form method="dialog" id="options" class="card">
        <h2 id="prefsTitle">Player settings</h2>
        <button class="btn go" id="save" value="save">Done</button>
      </form>
    </dialog>`);
  $('pGo').insertAdjacentHTML('afterend', '<button class="btn" type="button" id="leave">End duel</button>');
  $('save').before($('name').parentElement, $('keysLab').parentElement);
  $('name').placeholder = 'Ronin';
  $('name').required = false;
  // Older versions could save partial names while typing into the launch form.
  if (store.name && store.name.trim().length < 3) store.name = '';
  $('name').oninput = () => { $('nameErr').hidden = true; };
  $('options').onsubmit = e => {
    const n = $('name').value.trim().replace(/\s+/g, ' ');
    if (n && n.length < 3) {
      e.preventDefault();
      $('name').focus();
      $('nameErr').hidden = false;
    } else store.name = n;
  };
  $('setup').onclick = () => {
    $('nameErr').hidden = true;
    $('name').value = store.name;
    $('prefs').showModal();
  };
  $('prefs').onclose = () => { $('name').value = store.name; };
  addEventListener('keydown', event => {
    if (event.code === 'Enter' && event.target === document.body && !$('menu').hidden && !$('prefs').open && !event.repeat) {
      event.preventDefault();
      $('start').click();
    }
  });
  $('pause').onclick = pause;
  $('leave').onclick = home;
  $('start').insertAdjacentHTML('afterend', '<span id="sword" aria-hidden="true">'+katana+'</span>');
  const refresh = () => {
    $('record').textContent = (store.board[0]?.s || 0).toLocaleString('en-US');
    $('rBack').textContent = 'Main menu';
  };
  refresh();
  new MutationObserver(refresh).observe($('app'), {attributes: true, attributeFilter:['data-open']});
}

export function hud({ run, turn, groups }) {
  const parts = [ 'Morning mist', 'Rain', 'Falling leaves', 'First snow', 'Black moon' ];
  $('pname').textContent = parts[run.round];
  $('where').textContent = run.practice ? 'Practice' : `Round ${run.round+1} / 5`;
  $('dots').innerHTML = Array.from({length: groups}, (_,i) =>
    `<i class="${i < turn ? 'done' : i === turn ? 'now' : ''}"></i>`).join('');
}
