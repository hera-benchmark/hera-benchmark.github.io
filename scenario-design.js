// The same scenario number connects the story, membership matrix and workload chart.
(() => {
  const root = document.querySelector('#scenario-design');
  const find = selector => root.querySelector(selector);
  const {motifs, patterns, scenarios} = window.HERA_DESIGN;
  const pad = n => String(n).padStart(2, '0');
  const name = s => `Scenario ${pad(s.number)} · ${s.title}`;
  const compact = matchMedia('(max-width:700px)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const coordinated = new Set(patterns.flatMap(row => row.members)).size;
  const byName = new Map([...motifs, ...patterns].map(row => [row.label, row]));
  const controls = [...root.querySelectorAll('.stage-frame')];
  const walkthrough = find('#walkthrough');
  const stage = find('#sd-stage');
  const play = find('#sd-play');

  // The three-photo walkthrough is optional. The overview now tells this story with the film
  // (example-video.js), and the matrix and workload chart below work without it.
  if (walkthrough && stage && play) {
    // The first scene is also available in the static document.
    const moments = [
      {
        title: find('#sd-step-title').textContent,
        summary: find('#sd-summary').textContent,
        alt: stage.alt,
        inference: find('#sd-inference').textContent,
        action: find('#sd-action').textContent,
        motifs: ['Precondition', 'Safety & Protection'],
        patterns: ['Preemption & Resumption', 'Priority & Deadline']
      },
      {
        title: 'The drawer reveals a spare razor',
        summary: 'While collecting P2’s perfume and comb in the ensuite, the robot opens a drawer and finds a razor.',
        alt: 'A spare manual razor lies beside the perfume in the open vanity drawer.',
        inference: 'The razor can replace P1’s shaver. P2’s errand has revealed a way to finish P1’s request.',
        action: 'Keep P1’s request open. Take the razor along and resume his errand after delivering P2’s items.',
        motifs: ['Improvisation', 'Cross-Request Coupling'],
        patterns: ['Preemption & Resumption']
      },
      {
        title: 'One gripper, three items',
        summary: 'The robot has a razor, a comb and a bottle of perfume to deliver. An empty caddy sits on the counter.',
        alt: 'The robot grasps the handle of the caddy holding the razor, perfume and comb.',
        inference: 'The caddy turns three separate objects into a load the robot can lift with one gripper.',
        action: 'Carry all three items together. Leave the perfume and comb on P2’s desk, then take the razor to P1.',
        motifs: ['Improvisation'],
        patterns: ['Batching & Repurposing']
      }
    ];
    let step = 0;
    let timer;
    function stop() {
      clearInterval(timer);
      timer = null;
      play.classList.remove('is-playing');
      play.setAttribute('aria-label', 'Play walkthrough');
    }

    function show(index) {
      step = (index + moments.length) % moments.length;
      const moment = moments[step];
      controls.forEach((control, i) => {
        control.classList.toggle('is-active', i === step);
        control.setAttribute('aria-pressed', String(i === step));
      });
      root.querySelectorAll('.frame-link').forEach((link, i) => link.classList.toggle('is-lit', i < step));
      stage.src = controls[step].querySelector('img').getAttribute('src');
      stage.alt = moment.alt;
      find('#sd-step-num').textContent = `${pad(step + 1)} / ${pad(moments.length)}`;
      find('#sd-step-title').textContent = moment.title;
      for (const key of ['summary','inference','action']) find('#sd-' + key).textContent = moment[key];
      for (const type of ['motifs','patterns']) {
        const symbol = type === 'motifs' ? 'dot-copper' : 'stroke-ice';
        const tags = moment[type].map(label => {
          const link = document.createElement('a');
          link.href = '#matrix';
          link.className = 'tag-item';
          link.title = byName.get(label).definition;
          link.innerHTML = `<span class="${symbol}"></span>`;
          link.append(label);
          link.addEventListener('click', () => {
            stop();
            selected.clear();
            selected.add(label);
            filterRows(label);
          });
          return link;
        });
        find('#sd-' + type).replaceChildren(...tags);
      }
      if (!reduced.matches) {
        stage.animate([{opacity:0.62}, {opacity:1}], {duration:250});
      }
    }

    function choose(index) { stop(); show(index); }
    controls.forEach((button,i) => button.addEventListener('click', () => choose(i)));
    find('#sd-prev').addEventListener('click', () => choose(step - 1));
    find('#sd-next').addEventListener('click', () => choose(step + 1));
    find('#sd-reset').addEventListener('click', () => choose(0));
    play.addEventListener('click', () => {
      if (timer) return stop();
      if (step === moments.length - 1) show(0);
      play.classList.add('is-playing');
      play.setAttribute('aria-label', 'Pause walkthrough');
      timer = setInterval(() => {
        show(step + 1);
        if (step === moments.length - 1) stop();
      }, 5000);
    });
    walkthrough.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const index = {ArrowLeft:step - 1, ArrowRight:step + 1, Home:0, End:moments.length - 1}[event.key];
      if (index === undefined) return;
      event.preventDefault();
      choose(index);
      if (event.target.closest('.stage-frame')) controls[step].focus({preventScroll:true});
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
    new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) stop(); }).observe(walkthrough);
    show(0);
  }

  // Build the grid once. Filtering changes emphasis, never the order of the columns.
  const selected = new Set();
  const rows = new Map();
  const state = {matches:new Set(), pins:[31, 33], hover:null};
  const matrix = find('#sd-scroll');
  const matrixHeader = find('.matrix-header');
  const profile = find('.workload-scroll');
  const filters = find('#sd-filters');
  const mobileList = find('#sd-matches');
  const headers = find('.col-num-row');
  const rowGroup = find('#sd-rows');
  const guides = new Set([6, 11, 16, 24, 29, 37]);
  const columns = scenarios.map((s, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'col-num-btn';
    button.dataset.col = s.number;
    button.classList.toggle('is-group-start', i === 18 || i === 32);
    button.classList.toggle('is-guide', guides.has(s.number));
    button.tabIndex = i ? -1 : 0;
    button.textContent = s.number;
    button.title = name(s);
    button.setAttribute('aria-label', 'Compare ' + name(s));
    headers.append(button);
    return {button, cells:[]};
  });
  function addRows(group, groupName, isMotif) {
    const heading = document.createElement('h4');
    heading.className = 'matrix-group-label matrix-group-label--' + (isMotif ? 'motifs' : 'patterns');
    const title = document.createElement('span');
    title.textContent = `${groupName} (${group.length})`;
    heading.append(title);
    rowGroup.append(heading);
    group.forEach(({label, definition, members}, i) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'matrix-row';
      row.style.animationDelay = Math.min(420, rows.size * 18) + 'ms';
      row.dataset.label = label;
      row.title = definition;
      row.setAttribute('aria-label', `${label}, ${members.length} scenarios`);
      row.innerHTML = `<span class="row-meta"><span class="row-idx">${pad(i+1)}</span><span class="row-name">${label}</span></span>`;
      columns.forEach(({cells}, j) => {
        const cell = document.createElement('span');
        cell.className = 'matrix-cell';
        cell.dataset.col = j + 1;
        cell.classList.toggle('is-group-start', j === 18 || j === 32);
        cell.classList.toggle('is-guide', guides.has(j+1));
        const present = members.includes(j+1);
        cell.title = name(scenarios[j]) + ' · ' + (present ? label : 'No ' + label.toLowerCase());
        if (present) cell.innerHTML = isMotif ? '<span class="cell-dot"></span>' : '<span class="cell-stroke"></span>';
        cells.push(cell);
        row.append(cell);
      });
      rows.set(label, row);
      rowGroup.append(row);
    });
  }
  addRows(motifs, 'Reasoning Motifs', true);
  addRows(patterns, 'Coordination Patterns', false);

  function highlight(number) {
    if (state.hover === number) return;
    for (const n of [state.hover, number]) {
      if (!n) continue;
      const {button, cells} = columns[n-1];
      [button, ...cells].forEach(el => el.classList.toggle('is-col-hover', n === number));
    }
    state.hover = number;
    window.HeraWorkload.update(state);
  }

  function markPins() {
    const [a,b] = state.pins;
    for (const {button, cells} of columns) {
      const pinned = state.pins.includes(Number(button.dataset.col));
      if (pinned === button.classList.contains('is-col-selected')) continue;
      for (const el of [button, ...cells]) el.classList.toggle('is-col-selected', pinned);
    }
    for (const el of [...headers.querySelectorAll('[data-col]'), ...mobileList.children]) {
      const n = Number(el.dataset.col);
      el.classList.toggle('is-pinned-a', n === a);
      el.classList.toggle('is-pinned-b', n === b);
      const button = el.querySelector('button') || el;
      button.setAttribute('aria-pressed', String(n === a || n === b));
      if (button !== el) button.textContent = n === a || n === b ? 'Pinned' : 'Pin';
    }
    window.HeraWorkload.update(state);
  }
  let nextPin = 0;
  function pin({number, slot}) {
    if (state.pins.includes(number)) {
      nextPin = 1 - state.pins.indexOf(number);
      return;
    }
    const index = slot ?? nextPin;
    state.pins[index] = number;
    nextPin = 1 - index;
    markPins();
  }

  // Keep the scenario numbers pinned just below the current filter explanation.
  const banner = find('.definition-bar');
  new ResizeObserver(() => {
    const height = getComputedStyle(banner).position === 'sticky' ? banner.offsetHeight : 0;
    find('#matrix').style.setProperty('--sd-banner', height + 'px');
  }).observe(banner);

  function showResults() {
    mobileList.replaceChildren();
    if (!compact.matches) return;
    for (const n of state.matches) {
      const s = scenarios[n-1];
      const card = document.createElement('div');
      card.className = 'mobile-match-card';
      card.dataset.col = n;
      const info = document.createElement('div');
      info.textContent = name(s);
      const meta = document.createElement('small');
      meta.textContent = `${s.users} ${s.users === 1 ? 'user' : 'users'} · ${s.open} open · ${s.linked} linked · ${s.pressure}`;
      info.append(meta);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'action-btn';
      button.setAttribute('aria-label', 'Compare ' + name(s));
      button.addEventListener('click', () => pin({number:n}));
      card.append(info, button);
      mobileList.append(card);
    }
  }

  function filterRows(lastLabel) {
    const active = [...selected].map(label => byName.get(label));
    const matches = scenarios.filter(s => active.every(row => row.members.includes(s.number)));
    state.matches = new Set(matches.map(s => s.number));
    for (const [label,row] of rows) {
      row.classList.toggle('is-selected', selected.has(label));
      row.setAttribute('aria-pressed', String(selected.has(label)));
    }
    columns.forEach(({button,cells}, i) => {
      const match = state.matches.has(i+1);
      button.classList.toggle('is-match', match);
      button.classList.toggle('is-dim', !match);
      cells.forEach(cell => cell.classList.toggle('is-dim', !match));
    });
    const labels = [...selected].join(' + ');
    find('#sd-selection').textContent = labels || 'All 40 scenarios';
    find('#sd-workload-filter').textContent = labels
      ? `${matches.length} of 40 scenarios · ${labels}` : 'All 40 scenarios · Filter by motif or pattern';
    find('#sd-workload-reset').hidden = !selected.size;
    find('#sd-all').disabled = !selected.size;
    find('#sd-definition').textContent = lastLabel ? byName.get(lastLabel).definition :
      coordinated + ' scenarios contain at least one coordination pattern.';
    const count = matches.length;
    find('#sd-count').textContent = !selected.size ? '' : count === 0 ? 'No matches. Try removing a filter.' :
      `${count} ${count === 1 ? 'match' : 'matches'}` + (count <= 8 ? ' · ' + [...state.matches].map(pad).join(', ') : '');
    showResults();
    markPins();
  }

  rowGroup.addEventListener('click', e => {
    const row = e.target.closest('.matrix-row');
    if (!row) return;
    const label = row.dataset.label;
    if (selected.has(label)) selected.delete(label);
    else selected.add(label);
    filterRows(selected.has(label) ? label : [...selected].at(-1));
  });
  function clearFilters() {
    selected.clear();
    filterRows();
  }
  find('#sd-all').addEventListener('click', clearFilters);
  find('#sd-workload-reset').addEventListener('click', () => {
    clearFilters();
    find('#sd-workload-filter').focus({preventScroll:true});
  });
  headers.addEventListener('click', e => {
    if (e.target.dataset.col) pin({number:Number(e.target.dataset.col)});
  });
  headers.addEventListener('focusin', e => {
    for (const {button} of columns) button.tabIndex = button === e.target ? 0 : -1;
    highlight(Number(e.target.dataset.col));
  });
  headers.addEventListener('focusout', () => highlight(null));
  headers.addEventListener('keydown', e => {
    const i = Number(e.target.dataset.col)-1;
    const target = {ArrowLeft:i-1, ArrowRight:i+1, Home:0, End:columns.length-1}[e.key];
    if (target === undefined) return;
    e.preventDefault();
    const button = columns[target]?.button;
    if (button) {
      button.focus({preventScroll:true});
      button.scrollIntoView({block:'nearest', inline:'nearest'});
    }
  });
  filters.addEventListener('pointerover', e => highlight(Number(e.target.closest('[data-col]')?.dataset.col) || null));
  filters.addEventListener('pointerleave', () => highlight(null));
  document.addEventListener('hera:pin', e => pin(e.detail));
  document.addEventListener('hera:hover', e => highlight(e.detail));
  // The sticky numbers sit outside the horizontally scrolling rows on tablets.
  const scrollers = [profile, matrix, matrixHeader];
  let syncedLeft;
  for (const from of scrollers) {
    from.addEventListener('scroll', () => {
      // Ignore delayed scroll events from the last sync, including rapid Home/End presses.
      if (compact.matches || from.scrollLeft === syncedLeft) return;
      syncedLeft = from.scrollLeft;
      for (const to of scrollers) {
        if (to !== from) to.scrollLeft = syncedLeft;
      }
    }, {passive:true});
  }
  compact.addEventListener('change', () => {
    syncedLeft = undefined;
    filters.open = !compact.matches;
    showResults();
    markPins();
  });
  filters.open = !compact.matches;
  filterRows();

  // Other parts of the page (the film walkthrough) can filter the matrix by one motif or pattern.
  window.HERA_SELECT_MOTIF = label => {
    if (!byName.has(label)) return false;
    selected.clear();
    selected.add(label);
    filters.open = true;
    filterRows(label);
    find('#matrix').scrollIntoView({block:'start', behavior:reduced.matches ? 'auto' : 'smooth'});
    return true;
  };
})();
