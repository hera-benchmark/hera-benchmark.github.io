// The same scenario number connects the story, membership matrix and workload chart.
(() => {
  const root = document.querySelector('#scenario-design');
  const find = selector => root.querySelector(selector);
  const {motifs, patterns, scenarios} = window.HERA_DESIGN;
  const pad = n => String(n).padStart(2, '0');
  const name = s => `Scenario ${pad(s.number)} · ${s.title}`;
  const compact = matchMedia('(max-width:700px)');
  const coordinated = new Set(patterns.flatMap(row => row.members)).size;
  const byName = new Map([...motifs, ...patterns].map(row => [row.label, row]));
  // Build the grid once. Filtering changes emphasis, never the order of the columns.
  const selected = new Set();
  const rows = new Map();
  const state = {matches:new Set(), hover:null};
  const matrix = find('#sd-scroll');
  const matrixHeader = find('.matrix-header');
  const profile = find('.workload-scroll');
  const filters = find('#sd-filters');
  const mobileList = find('#sd-matches');
  const headers = find('.col-num-row');
  const rowGroup = find('#sd-rows');
  const guides = new Set([6, 11, 16, 24, 29, 37]);
  const galleryLink = s => {
    const link = document.createElement('a');
    link.href = 'gallery.html#scenario-' + pad(s.number);
    link.dataset.col = s.number;
    link.title = name(s);
    return link;
  };
  const columns = scenarios.map((s, i) => {
    const link = galleryLink(s);
    link.className = 'col-num-link';
    link.classList.toggle('is-group-start', i === 18 || i === 32);
    link.classList.toggle('is-guide', guides.has(s.number));
    link.tabIndex = i ? -1 : 0;
    link.textContent = s.number;
    link.setAttribute('aria-label', 'Open ' + name(s) + ' in the gallery');
    headers.append(link);
    return {link, cells:[]};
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
      const {link, cells} = columns[n-1];
      [link, ...cells].forEach(el => el.classList.toggle('is-col-hover', n === number));
    }
    state.hover = number;
    window.HeraWorkload.update(state);
  }

  // Keep scenario numbers visible below the current filter explanation.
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
      const card = galleryLink(s);
      card.className = 'mobile-match-card';
      card.textContent = name(s);
      const meta = document.createElement('small');
      meta.textContent = `${s.users} ${s.users === 1 ? 'User' : 'Users'} · ${s.open} Open · ${s.linked} Linked · ${window.HeraWorkload.pressureLabel(s.pressure)}`;
      card.append(meta);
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
    columns.forEach(({link,cells}, i) => {
      const match = state.matches.has(i+1);
      link.classList.toggle('is-dim', !match);
      cells.forEach(cell => cell.classList.toggle('is-dim', !match));
    });
    const labels = [...selected].join(' + ');
    find('#sd-selection').textContent = labels || 'All 40 Scenarios';
    find('#sd-workload-filter').textContent = labels
      ? `${matches.length} of 40 Scenarios · ${labels}` : 'All 40 Scenarios · Filter by Motif or Pattern';
    find('#sd-workload-reset').hidden = !selected.size;
    find('#sd-all').disabled = !selected.size;
    find('#sd-definition').textContent = lastLabel ? byName.get(lastLabel).definition :
      coordinated + ' scenarios contain at least one coordination pattern.';
    const count = matches.length;
    find('#sd-count').textContent = !selected.size ? '' : count === 0 ? 'No matches. Try removing a filter.' :
      `${count} ${count === 1 ? 'Match' : 'Matches'}` + (count <= 8 ? ' · ' + [...state.matches].map(pad).join(', ') : '');
    showResults();
    window.HeraWorkload.update(state);
  }

  // The reference film links each live motif or pattern to its coverage across scenarios.
  window.HERA_SELECT_MOTIF = label => {
    if (!byName.has(label)) return;
    selected.clear();
    selected.add(label);
    filters.open = true;
    filterRows(label);
  };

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
  headers.addEventListener('focusin', e => {
    for (const {link} of columns) link.tabIndex = link === e.target ? 0 : -1;
    highlight(Number(e.target.dataset.col));
  });
  headers.addEventListener('focusout', () => highlight(null));
  headers.addEventListener('keydown', e => {
    const i = Number(e.target.dataset.col)-1;
    const target = {ArrowLeft:i-1, ArrowRight:i+1, Home:0, End:columns.length-1}[e.key];
    if (target === undefined) return;
    e.preventDefault();
    const link = columns[target]?.link;
    if (link) {
      link.focus({preventScroll:true});
      link.scrollIntoView({block:'nearest', inline:'nearest'});
    }
  });
  filters.addEventListener('pointerover', e => highlight(Number(e.target.closest('[data-col]')?.dataset.col) || null));
  filters.addEventListener('pointerleave', () => highlight(null));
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
  });
  filters.open = !compact.matches;
  filterRows();
})();
