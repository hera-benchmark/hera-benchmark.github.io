(() => {
  const root = document.querySelector('#workload [data-profile]');
  const { scenarios } = window.HERA_DESIGN;
  const metrics = [
    ['open', 'Peak open', 'Requests open at once'],
    ['linked', 'Largest linked set', 'Requests sharing an object, resource, rule or method'],
    ['revisions', 'Revisions', 'Changes to instructions or plans'],
    ['facts', 'Facts retained', 'Facts needed later']
  ];
  const pressure = ['None', 'Spoken urgency', 'One deadline', 'Competing deadlines'];
  const scenarioName = s => `Scenario ${String(s.number).padStart(2, '0')} · ${s.title}`;
  const maxima = metrics.map(([key]) => Math.max(...scenarios.map(s => s[key])));
  const mark = label => `<span class="pressure-mark p${pressure.indexOf(label)}" aria-hidden="true"></span>`;

  // Each column is a single control, including its pressure mark and all four bars.
  root.innerHTML = `
    <p class="workload-note">The reference trajectory gives the peak number of open requests, the largest linked set and the facts the robot must retain. Revisions and time pressure also include possible corrections after a mistake or delay.</p>
    <p class="empty-profile">No scenarios match these filters. Remove a selection or choose “Show all 40” above.</p>
    <div class="workload-scroll">
      <div class="workload-chart" role="group" aria-label="Workload by scenario" aria-describedby="workload-help">
        <div class="workload-labels">
          <span class="workload-number">Scenario #</span>
          ${metrics.map(([,label,sub]) => `<span class="workload-label">${label}<small>${sub}</small></span>`).join('')}
          <span class="workload-label">Time pressure<small>Urgency and deadlines</small></span>
        </div>
        ${scenarios.map((s, i) => `
          <button type="button" class="workload-column" data-sc="${s.number}" tabindex="${i ? -1 : 0}">
            <span class="workload-number">${s.number}</span>
            ${metrics.map(([key], j) => `
              <span class="bar-cell">
                <span class="bar-val">${s[key]}</span>
                <span class="bar-fill" style="height:${s[key] / maxima[j] * 52}px; background:var(--bar-${key})"></span>
              </span>`).join('')}
            <span class="pressure-cell">${mark(s.pressure)}</span>
          </button>`).join('')}
      </div>
    </div>
    <div class="pressure-legend">
      ${pressure.map(label => `<span>${mark(label)}${label}</span>`).join('')}
    </div>
    <p id="workload-help">Select a column to pin a scenario for comparison. <span>Use the arrow keys to move between columns.</span></p>
    <section id="workload-comparison" aria-labelledby="compare-question">
      <h4 id="compare-question"></h4>
      <p class="compare-prose"></p>
      <div class="compare-layout">
        <figure>
          <div class="compare-still-wrap"><img loading="lazy" width="1280" height="720" alt=""></div>
          <figcaption></figcaption>
        </figure>
        <div>
          <div class="compare-header">
            ${['A','B'].map(slot => `
              <label class="pin-badge">
                <span class="pin-swatch"></span>
                <select class="pin-select" aria-label="Pinned scenario ${slot}"></select>
              </label>`).join('')}
          </div>
          <div aria-live="polite" aria-atomic="true">
            <div class="compare-metrics"></div>
            <div class="compare-pressure-row"></div>
          </div>
        </div>
      </div>
    </section>`;

  const columns = [...root.querySelectorAll('.workload-column')];
  const selectors = [...root.querySelectorAll('.pin-select')];
  const emit = (name, detail) => document.dispatchEvent(new CustomEvent(name, { detail }));
  const compact = matchMedia('(max-width:700px)');
  let current = columns[0];
  let visible = columns;
  function syncKeyboard() {
    visible = compact.matches ? columns.filter(c => !c.classList.contains('is-dim')) : columns;
    if (visible.includes(current)) return;
    if (current) current.tabIndex = -1;
    current = visible[0];
    if (current) current.tabIndex = 0;
  }
  compact.addEventListener('change', syncKeyboard);
  columns.forEach((column, i) => {
    const s = scenarios[i];
    const values = metrics.map(([key, label]) => `${label} ${s[key]}`).join(', ');
    column.title = `${scenarioName(s)}\n${values}\nTime pressure · ${s.pressure}`;
    column.setAttribute('aria-label', column.title);
    column.addEventListener('click', () => emit('hera:pin', { number: s.number }));
    column.addEventListener('pointerenter', () => emit('hera:hover', s.number));
    column.addEventListener('focus', () => {
      if (current) current.tabIndex = -1;
      current = column;
      column.tabIndex = 0;
      emit('hera:hover', s.number);
    });
    column.addEventListener('blur', () => emit('hera:hover', null));
    column.addEventListener('keydown', event => {
      const index = visible.indexOf(column);
      const target = {ArrowLeft:index-1, ArrowRight:index+1, Home:0, End:visible.length-1}[event.key];
      if (target === undefined) return;
      event.preventDefault();
      visible[target]?.focus();
    });
  });
  root.querySelector('.workload-chart').addEventListener('pointerleave', () => emit('hera:hover', null));
  selectors.forEach((select, slot) => {
    scenarios.forEach(s => select.add(new Option(scenarioName(s), s.number)));
    select.addEventListener('change', () => emit('hera:pin', { number: Number(select.value), slot }));
  });

  function comparison(pins) {
    const pair = pins.map(n => scenarios[n-1]);
    const tray = pins.includes(31);
    const razor = pins.includes(33);
    let question = 'How do the workloads compare?';
    let explanation = 'The first bar in each pair shows the first scenario. Both scenarios use the same scale across all four counts.';
    if (tray && razor) {
      question = 'Can three requests be linked if only one is open at a time?';
      explanation = 'In Scenario 31, the robot uses a tray to pull a tin within reach, carry fruit and push a plant into place. In Scenario 33, three requests overlap, but only the shaver and cosmetics errands are linked. The child’s toy request is independent.';
    } else if (razor && pins.includes(38)) {
      question = 'What changes when time matters?';
      explanation = 'Both scenarios have three requests open at once and two linked requests. In Scenario 33, someone says she is late for work. In Scenario 38, the robot must weigh a bus departure against a TV replay.';
    }
    root.querySelector('#compare-question').textContent = question;
    root.querySelector('.compare-prose').textContent = explanation;
    const still = root.querySelector('figure');
    still.hidden = !tray && !razor;
    if (!still.hidden) {
      const image = still.querySelector('img');
      image.src = `media/scenario-design/${tray ? 'tray' : 'drawer'}.jpg`;
      image.alt = tray ? 'The robot pulls the tray to bring the biscuit tin within reach.' :
        'Opening the drawer for the cosmetics errand reveals a spare razor.';
      still.querySelector('figcaption').textContent = scenarioName(scenarios[tray ? 30 : 32]);
    }
    selectors.forEach((select, i) => {
      select.value = pins[i];
      for (const option of select.options) option.disabled = Number(option.value) === pins[1-i];
    });

    // One scale for the pair. Zero has a printed count and no bar.
    const max = Math.max(1, ...metrics.flatMap(([key]) => pair.map(s => s[key])));
    root.querySelector('.compare-metrics').innerHTML = metrics.map(([key, label]) => `
      <div class="compare-metric-col" role="img" aria-label="${label}. ${pair.map(s => `Scenario ${s.number}, ${s[key]}`).join('. ')}">
        <div class="compare-pair">
          ${pair.map(s => {
            const height = 108 * s[key] / max;
            return `<div class="compare-bar${height < 24 ? ' short' : ''}" style="height:${height}px"><span>${s[key]}</span></div>`;
          }).join('')}
        </div>
        <div class="compare-metric-label">${label}</div>
      </div>`).join('');
    root.querySelector('.compare-pressure-row').innerHTML = pair.map(s => `
      <div class="compare-pressure-box"><span>Scenario ${String(s.number).padStart(2, '0')} · Time pressure</span>${s.pressure}</div>`).join('');
  }

  let lastPair = '';
  let lastMatches;
  let lastHover;
  function update({ matches, pins, hover }) {
    if (hover !== lastHover) {
      columns[lastHover - 1]?.classList.remove('is-col-hover');
      columns[hover - 1]?.classList.add('is-col-hover');
      lastHover = hover;
    }
    if (matches !== lastMatches) {
      root.style.setProperty('--workload-count', matches.size);
      root.classList.toggle('no-matches', !matches.size);
      columns.forEach((column, i) => column.classList.toggle('is-dim', !matches.has(i + 1)));
      syncKeyboard();
      lastMatches = matches;
    }
    if (lastPair !== pins.join()) {
      columns.forEach((column, i) => {
        column.classList.toggle('is-pinned-a', i + 1 === pins[0]);
        column.classList.toggle('is-pinned-b', i + 1 === pins[1]);
        column.setAttribute('aria-pressed', String(pins.includes(i + 1)));
      });
      comparison(pins);
      lastPair = pins.join();
    }
  }
  window.HeraWorkload = { update };
})();
