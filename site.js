(() => {
  const nav = document.querySelector('.navigation');
  const menu = nav && nav.querySelector('.menu-toggle');
  if (!menu) return;
  const compact = matchMedia('(max-width:1139px)');
  const close = () => menu.setAttribute('aria-expanded','false');
  const sync = () => { menu.hidden = !compact.matches; close(); };
  compact.addEventListener('change', sync);
  sync();
  menu.addEventListener('click', () => {
    menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) close();
  });
  document.addEventListener('focusin', event => {
    if (!nav.contains(event.target)) close();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      close();
      menu.focus();
    }
  });
})();
