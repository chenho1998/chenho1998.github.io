// This preference only affects rendering. Loading the artwork never gates the first input.
export function qualityPicker(store, refresh) {
  const app = document.getElementById('app');
  const edition = document.documentElement.dataset.edition;
  if (edition) {
    // A packaged game always starts its own edition, even with a previous graphics preference.
    app.dataset.quality = edition;
    if (store.quality !== edition) store.quality = edition;
    const local = ['127.0.0.1', 'localhost'].includes(location.hostname)
      && location.pathname.startsWith('/lion-leap-' + edition + '/');
    const badge = document.createElement(local ? 'a' : 'span');
    badge.id = 'editionBack';
    if (local) badge.href = '../lion-leap/';
    app.append(badge);
    return (_, basic = 'Basic', luxury = 'Luxury') => {
      badge.textContent = (local ? '‹  ' : '') + (edition === 'basic' ? basic : luxury);
    };
  }
  const bar = document.createElement('div');
  bar.id = 'graphics';
  bar.setAttribute('role','group');
  bar.innerHTML = '<button type="button" data-quality="basic"><span></span></button><button type="button" data-quality="luxury"><svg viewBox="0 0 22 20" aria-hidden="true"><path d="M1 7 6 1h10l5 6-10 12zM1 7h20M6 1l5 18L16 1" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="none"/></svg><span></span></button>';
  app.append(bar);
  const buttons = Array.from(bar.querySelectorAll('button'));
  function apply(choice) {
    app.dataset.quality = choice;
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.quality === choice));
  }
  for (const b of buttons) b.onclick = () => {
    if (app.dataset.quality === b.dataset.quality) return;
    store.quality = b.dataset.quality;
    apply(store.quality);
    refresh(store.quality === 'luxury');
  };
  apply(store.quality === 'basic' ? 'basic' : 'luxury');
  return (name='Graphics quality', basic='Basic', luxury='Luxury') => {
    bar.setAttribute('aria-label', name);
    buttons[0].querySelector('span').textContent = basic;
    buttons[1].querySelector('span').textContent = luxury;
  };
}
