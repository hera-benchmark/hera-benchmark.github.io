// Scroll-spy for the Overview chapter bar, the section tabs and the primary navigation.
// Every selector is optional, so the same file serves any page that carries only some of them.
(() => {
  const root = document.documentElement;
  const subnav = document.querySelector('.subnav');
  // Preserve links to the evaluation sections that moved off the overview.
  if (subnav && ['#metrics','#coverage','#example-29','#comparison','#checkpoints','#reference-route'].includes(location.hash)) {
    const target = ['#metrics','#coverage'].includes(location.hash) ? location.hash : '';
    location.replace('evaluation.html' + target);
    return;
  }
  // Fallback for browsers without :has(); benchmark.css reads either signal.
  if (subnav) root.classList.add('has-subnav');

  const page = url => url.split('#')[0];
  const targetOf = link => {
    if (link.hash.length < 2 || page(link.href) !== page(location.href)) return null;
    try { return document.getElementById(decodeURIComponent(link.hash.slice(1))); }
    catch { return null; }
  };
  const group = (nav, options) => {
    const items = [...nav.querySelectorAll('a')].map(link => ({link, el: targetOf(link)})).filter(item => item.el);
    return {items, current: undefined, fallback: null, onChange: null, ...options(items)};
  };

  // The primary navigation marks the page, except while a chapter it links to directly is being read.
  const pageLink = document.querySelector('#nav-links a[aria-current="page"]');
  const chapterLinks = pageLink
    ? [...document.querySelectorAll('#nav-links a')].filter(link =>
        link !== pageLink && link.hash.length > 1 && link.pathname === pageLink.pathname)
    : [];
  function markPrimary(item) {
    if (!pageLink) return;
    const active = item && chapterLinks.find(link => link.hash === '#' + item.el.id);
    for (const link of chapterLinks) {
      if (link === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    if (active) pageLink.removeAttribute('aria-current');
    else pageLink.setAttribute('aria-current', 'page');
  }
  // Keep the current chapter link inside the bar when the bar itself scrolls sideways.
  function reveal(item) {
    if (!item) return;
    const bar = item.link.parentElement;
    if (bar.scrollWidth <= bar.clientWidth) return;
    const left = item.link.offsetLeft - 28;
    const right = item.link.offsetLeft + item.link.offsetWidth + 28;
    if (left < bar.scrollLeft) bar.scrollLeft = left;
    else if (right > bar.scrollLeft + bar.clientWidth) bar.scrollLeft = right - bar.clientWidth;
  }

  const groups = [];
  if (subnav) groups.push(group(subnav, () => ({onChange: item => { reveal(item); markPrimary(item); }})));
  for (const tabs of document.querySelectorAll('.section-tabs')) {
    groups.push(group(tabs, items => ({fallback: items[0] || null})));
  }
  const tracked = groups.filter(g => g.items.length);

  const pinnedTop = () => parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
  const rendered = el => el.getClientRects().length > 0;

  // A link to a section too close to the end of the page cannot bring it up to the reading line.
  // Remember that choice while the page rests at its end, so the bar shows what was asked for.
  let asked = null;
  let wasAtEnd = false;
  function ask(id) {
    const el = id && document.getElementById(id);
    const furthest = root.scrollHeight - innerHeight;
    asked = el && rendered(el) && el.getBoundingClientRect().top + scrollY - pinnedTop() > furthest ? el : null;
  }

  function update() {
    queued = false;
    const top = pinnedTop();
    // A section is current once its top passes a line a little below the pinned bars.
    const line = top + Math.max(24, Math.min(innerHeight * 0.25, 160));
    const atEnd = innerHeight + scrollY >= root.scrollHeight - 2;
    if (wasAtEnd && !atEnd) asked = null;
    wasAtEnd = atEnd;
    const inView = el => {
      const box = el.getBoundingClientRect();
      return box.bottom > top && box.top < innerHeight;
    };
    for (const g of tracked) {
      let current = null;
      for (const item of g.items) {
        if (rendered(item.el) && item.el.getBoundingClientRect().top <= line) current = item;
      }
      if (atEnd) {
        const seen = g.items.filter(item => rendered(item.el) && inView(item.el));
        const last = g.items[g.items.length - 1];
        current = (asked && seen.find(item => item.el.contains(asked)))
          || (seen.includes(last) ? last : current);
      }
      current = current || g.fallback;
      if (current === g.current) continue;
      g.current = current;
      for (const item of g.items) {
        if (item === current) item.link.setAttribute('aria-current', 'location');
        else item.link.removeAttribute('aria-current');
      }
      if (g.onChange) g.onChange(current);
    }
  }

  let queued = false;
  const request = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };

  // Older links to the route figure still open it where it is a disclosure.
  function showRoute() {
    const route = document.querySelector('#route');
    if (route && 'open' in route && location.hash === '#route') route.open = true;
  }
  showRoute();
  window.addEventListener('hashchange', showRoute);

  if (!tracked.length) return;
  ask(location.hash.slice(1));
  update();
  window.addEventListener('scroll', request, {passive: true});
  window.addEventListener('resize', request);
  window.addEventListener('load', request);
  window.addEventListener('hashchange', () => { ask(location.hash.slice(1)); request(); });
  document.addEventListener('click', event => {
    const link = event.target.closest && event.target.closest('a[href*="#"]');
    if (link && targetOf(link)) { ask(link.hash.slice(1)); request(); }
  });
  // Figures mount after this script and fonts arrive later; both move the sections.
  if ('ResizeObserver' in window) new ResizeObserver(request).observe(document.body);
})();
