(() => {
  'use strict';
  const scenarios = window.HERA_STORIES.map(story => {
    const base = window.HERA_SCENARIOS.find(s => s.number === story.number);
    return {...base, searchTitle: base.title, ...story};
  });
  const get = selector => document.querySelector(selector);
  const catalog = get('#catalog'), viewer = get('#viewer'), grid = get('.cards');
  const search = get('#query'), people = get('#people');
  const params = new URLSearchParams(location.search);
  search.value = params.get('q') || '';
  if (['1','2','3'].includes(params.get('users'))) people.value = params.get('users');
  const userCount = n => n === 1 ? '1 user' : n + ' users';
  const pad = n => String(n).padStart(2,'0');

  const scenarioLabel = scene => 'Scenario ' + pad(scene.number);
  const scenarioHash = scene => '#scenario-' + pad(scene.number);

  const entries = scenarios.map(scene => {
    const link = get('#card').content.firstElementChild.cloneNode(true);
    link.href = scenarioHash(scene);
    link.dataset.case = scene.id;
    link.querySelector('.eyebrow').textContent = scenarioLabel(scene);
    link.querySelector('.users').textContent = userCount(scene.users);
    link.querySelector('h2').textContent = scene.title;
    link.querySelector('p').textContent = scene.summary;
    const cover = link.querySelector('.cover');
    cover.src = 'media/gallery/'+pad(scene.number)+'/'+pad(scene.cover)+'-cover.webp';
    cover.alt = scene.shots[scene.cover-1].alt;
    grid.appendChild(link);
    const text = [scene.id, 'scenario '+scene.number, pad(scene.number), scene.title, scene.summary, scene.searchTitle,
      ...scene.shots.flatMap(s=>[s.title, s.caption, s.alt, s.event, s.action]),
      ...scene.stages, ...scene.nodes.map(n=>n.label), ...scene.links.map(l=>l.label)].join(' ').toLowerCase();
    return {link, scene, text};
  });

  let results = [], player, lastCase;
  function filter() {
    const query = search.value.trim().toLowerCase();
    const terms = query.split(/\s+/);
    const number = query.match(/^(?:scenario\s*)?(\d+)$/);
    results = [];
    entries.forEach(({link, scene, text}) => {
      const matches = !people.value || Math.min(scene.users,3) === Number(people.value);
      const found = number ? scene.number === Number(number[1]) : terms.every(term=>text.includes(term));
      link.hidden = !(matches && found);
      if (!link.hidden) results.push(scene);
    });
    get('.results-count').textContent = results.length ? results.length+' of '+entries.length+' scenarios' :
      'No scenarios match. Try another search or reset the filters.';
  }
  function changeFilter() {
    filter();
    const params = new URLSearchParams();
    if (people.value) params.set('users',people.value);
    if (search.value.trim()) params.set('q',search.value.trim());
    try {
      history.replaceState(null,'',location.pathname + (params.size ? '?' + params : ''));
    } catch {
      // Local file URLs can disallow query replacement. Filtering still works.
    }
  }
  // "?view=logic" (or a "-logic" suffix on the fragment) opens a scenario on its logic braid.
  // The address follows the mode switch, so a copied link reopens the view it was copied from.
  function setView(showLogic) {
    const params = new URLSearchParams(location.search);
    if (showLogic) params.set('view','logic');
    else params.delete('view');
    try {
      history.replaceState(null,'',location.pathname + (params.size ? '?' + params : '') +
        location.hash.replace(/-logic$/i,''));
    } catch {
      // Local file URLs can disallow query replacement. The switch still works.
    }
  }
  function route() {
    // Existing bookmarks and internal case keys still resolve.
    const hash = location.hash.toLowerCase().replace(/-logic$/,'');
    const showLogic = hash !== location.hash.toLowerCase() ||
      new URLSearchParams(location.search).get('view') === 'logic';
    const scene = scenarios.find(s=>scenarioHash(s)===hash || '#'+s.id.toLowerCase()===hash);
    if (player) { player.destroy(); player = null; }
    catalog.hidden = Boolean(scene);
    viewer.hidden = !scene;
    if (!scene) {
      // Cards in the catalog open the storyboard, as they always have.
      if (showLogic) setView(false);
      document.title='Scenario Gallery · HERA';
      if (lastCase) {
        const card = entries.find(e=>e.scene.id===lastCase).link;
        if (!card.hidden) {
          card.focus({preventScroll:true});
          card.scrollIntoView({block:'center'});
        } else search.focus();
        lastCase = null;
      }
      return;
    }
    lastCase = scene.id;
    const list = results.includes(scene) ? results : scenarios;
    const index = list.indexOf(scene);
    get('#return-list').href = '#catalog';
    get('#return-list span:last-child').textContent = list.length===scenarios.length ? 'All Scenarios' : 'Results';
    get('#position').textContent = (index+1)+' / '+list.length;
    get('.return>div').hidden = list.length < 2;
    get('#previous-case').href=scenarioHash(list[(index+list.length-1)%list.length]);
    get('#next-case').href=scenarioHash(list[(index+1)%list.length]);
    get('#scenario-label').textContent=[scenarioLabel(scene), userCount(scene.users),
      scene.checkpoints+' checkpoints'].join(' · ');
    document.title = scenarioLabel(scene)+' · '+scene.title+' · HERA';
    const title = get('#viewer h1');
    title.textContent = scene.title;
    get('#viewer .scenario-summary').textContent = scene.summary;
    get('#layout-info').textContent = 'Isaac Sim · Layout '+scene.layout+' · Room '+scene.room+
      ' · '+scene.shots.length+' moments';
    get('#go-to-route').hidden=scene.number!==33;
    player = window.mountStoryboard(viewer,scene,{logic:showLogic, onView:setView});
    title.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  search.addEventListener('input',changeFilter);
  people.addEventListener('change',changeFilter);
  get('.filters').addEventListener('submit',e=>{e.preventDefault();changeFilter()});
  get('.filters').addEventListener('reset',e=>{
    e.preventDefault();
    search.value=''; people.value='';
    changeFilter(); search.focus();
  });
  // A scenario owns its URL fragment. Page jumps must preserve the active case.
  for (const link of document.querySelectorAll('a[href="#top"],a[href="#main"]')) {
    link.addEventListener('click', event => {
      event.preventDefault();
      get(viewer.hidden ? '#catalog h1' : '#viewer h1').focus({preventScroll:true});
      window.scrollTo(0,0);
    });
  }
  window.addEventListener('hashchange',route);
  filter();
  route();
})();
