// The start screen and the actions that belong to it. All controls remain native buttons.
const icon = path => `<svg viewBox="0 0 32 32" aria-hidden="true">${path}</svg>`;
const play = icon('<path d="M7 6Q7 2 11 4L28 14Q31 16 28 18L11 28Q7 30 7 26Z"/>');
const cup = icon('<path d="M7 3h18v3h5v4c0 6-4 9-10 10l-2 2v3h5v4H9v-4h5v-3l-2-2C6 19 2 16 2 10V6h5zm0 6H5c0 4 1 6 4 7zm18 0-2 7q4-1 4-7zm-9-3-1.5 3.4-3.5.5 2.6 2.5-.6 3.6 3-1.7 3 1.7-.6-3.6 2.6-2.5-3.5-.5z" fill-rule="evenodd"/>');
const pen = icon('<path d="M4 22 20 6l6 6-16 16-7 1zm18-18 2-2q2-2 4 0l2 2q2 2 0 4l-2 2z"/>');

export const menu = `
<div class="sparks" aria-hidden="true">${Array.from({length: 28}, (_, i) =>
    `<i style="left:${(i*41)%100}%;animation-duration:${7+i%6}s;animation-delay:-${(i*1.41)%11}s"></i>`).join('')}</div>
<section class="panel" id="menu">

  <div id="launch">
    <div id="title"><h1></h1></div>
    <p id="hint"></p>
    <div id="ways">
      <button type="button" class="way" id="start" data-way="combo" disabled>${play}<b data-w="start"></b></button>
    </div>
    <button id="all" type="button">${cup}<span data-w="board"></span></button>
  </div>
</section>
<section id="profile" class="panel" hidden>
  <form class="card" id="form" novalidate>
    <h2><label for="name" data-w="yourName"></label></h2>
    <input id="name" name="nickname" maxlength="12" autocomplete="nickname" autocapitalize="words" spellcheck="false" aria-describedby="nameErr">
    <p id="nameErr" role="alert" hidden></p>
    <p id="publicNotice" class="note" data-w="online" hidden></p>
    <button class="btn go" id="saveName" type="submit" data-w="save"></button>
    <button type="button" class="btn" id="back" data-w="back"></button>
  </form>
</section>`;

export const podium = `<ol id="top3" data-l="best3"></ol>`;
export const profileButton = `<button type="button" class="btn" id="alias"><span></span>${pen}</button>`;
