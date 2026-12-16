(() => {
  const root = document.querySelector('#workload [data-profile]');
  const { scenarios } = window.HERA_DESIGN;
  const metrics = [
    ['open', 'Peak Open', 'Requests open at once'],
    ['linked', 'Largest Linked Set', 'Requests sharing an object, resource, rule or method'],
    ['revisions', 'Revisions', 'Changes to instructions or plans'],
    ['facts', 'Facts Retained', 'Facts needed later']
  ];
  const pressure = ['None', 'Spoken urgency', 'One deadline', 'Competing deadlines'];
  const pressureLabel = label => label.replace(/ [a-z]/g, initial => initial.toUpperCase());
  const scenarioName = s => `Scenario ${String(s.number).padStart(2, '0')} · ${s.title}`;
  const maxima = metrics.map(([key]) => Math.max(...scenarios.map(s => s[key])));
  const mark = label => `<span class="pressure-mark p${pressure.indexOf(label)}" aria-hidden="true"></span>`;

  // Each column is a single control, including its pressure mark and all four bars.
  root.innerHTML = `
    <p class="workload-note">The reference trajectory gives the peak number of open requests, the largest linked set and the facts the robot must retain. Revisions and time pressure also include possible corrections after a mistake or delay.</p>
    <p class="empty-profile">No scenarios match these filters. Remove a selection or choose “Show All 40” above.</p>
    <p id="workload-help">Select a column for details. <span>Use the arrow keys to move between columns.</span></p>
    <div class="workload-scroll">
      <div class="workload-chart" role="group" aria-label="Workload by Scenario" aria-describedby="workload-help">
        <div class="workload-labels">
          <span class="workload-number">Scenario #</span>
          ${metrics.map(([,label,sub]) => `<span class="workload-label">${label}<small>${sub}</small></span>`).join('')}
          <span class="workload-label">Time Pressure<small>Urgency and deadlines</small></span>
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
      ${pressure.map(label => `<span>${mark(label)}${pressureLabel(label)}</span>`).join('')}
    </div>`;

  const columns = [...root.querySelectorAll('.workload-column')];
  const help = root.querySelector('#workload-help');
  const instructions = [...help.childNodes];
  const highlight = detail => document.dispatchEvent(new CustomEvent('hera:hover', {detail}));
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
    column.setAttribute('aria-label', `${scenarioName(s)}, ${values}, Time Pressure · ${pressureLabel(s.pressure)}`);
    column.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'touch') highlight(s.number);
    });
    column.addEventListener('pointerleave', () => highlight(
      current === document.activeElement ? Number(current.dataset.sc) : null
    ));
    column.addEventListener('click', () => {
      column.focus({preventScroll:true});
      highlight(s.number);
    });
    column.addEventListener('focus', () => {
      if (current) current.tabIndex = -1;
      current = column;
      column.tabIndex = 0;
      highlight(s.number);
    });
    column.addEventListener('blur', () => highlight(null));
    column.addEventListener('keydown', event => {
      const index = visible.indexOf(column);
      const target = {ArrowLeft:index-1, ArrowRight:index+1, Home:0, End:visible.length-1}[event.key];
      if (target === undefined) return;
      event.preventDefault();
      visible[target]?.focus();
    });
  });
  let lastMatches;
  let lastHover;
  function update({ matches, hover }) {
    if (hover !== lastHover) {
      columns[lastHover - 1]?.classList.remove('is-col-hover');
      columns[hover - 1]?.classList.add('is-col-hover');
      const s = scenarios[hover - 1];
      if (s) help.textContent = `${scenarioName(s)} · ${pressureLabel(s.pressure)}`;
      else help.replaceChildren(...instructions);
      lastHover = hover;
    }
    if (matches !== lastMatches) {
      root.style.setProperty('--workload-count', matches.size);
      root.classList.toggle('no-matches', !matches.size);
      columns.forEach((column, i) => column.classList.toggle('is-dim', !matches.has(i + 1)));
      syncKeyboard();
      lastMatches = matches;
    }
  }
  window.HeraWorkload = { update, pressureLabel };
})();
