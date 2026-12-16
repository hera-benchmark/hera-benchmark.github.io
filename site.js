(() => {
  // The gallery and film trackers share short headings from sentence-case source data.
  // Preserve names, acronyms and contractions, and leave the accompanying captions intact.
  const minorWords = new Set(['a','an','and','as','at','by','for','from','in','of','on','or','per','the','to','with']);
  window.heraTitleCase = text => text.replace(/[A-Za-z0-9]+(?:[’'][A-Za-z]+)*/g, (word, offset) => {
    if (offset && minorWords.has(word) && /[A-Za-z0-9]/.test(text.slice(offset + word.length))) return word;
    return word.charAt(0).toUpperCase() + word.slice(1);
  });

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
