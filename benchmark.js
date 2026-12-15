(() => {
  const route = document.querySelector('#route');
  function showSection() {
    if (location.hash === '#route') route.open = true;
    const section = document.getElementById(location.hash.slice(1));
    for (const nav of document.querySelectorAll('.section-tabs')) {
      const links = [...nav.querySelectorAll('a')];
      const current = links.find(link => document.querySelector(link.hash).contains(section))
        || (['#checkpoints', '#reference-route'].includes(location.hash)
          && links.find(link => link.hash === '#example-29'))
        || links[0];
      for (const link of links) {
        if (link === current) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    }
  }
  document.addEventListener('DOMContentLoaded', showSection);
  window.addEventListener('hashchange', showSection);
})();
