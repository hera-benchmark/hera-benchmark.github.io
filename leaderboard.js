// Read the accessible tables once, before sorting or enhancing them.
(() => {
  const table = document.querySelector('.lb-scores');
  const rows = Array.from(table.tBodies[0].rows);
  const headers = Array.from(table.querySelectorAll('th[data-name]'));
  const profiles = Array.from(document.querySelectorAll('.lb-profiles tbody tr'));
  const usage = Array.from(document.querySelectorAll('.lb-usage tbody tr'));
  const axes = profiles.map(row => row.cells[0].textContent);
  const palette = {
    'GPT-6.3 Astra': '#c084fc', 'GPT-6.2 Astra': '#f3d471', 'GPT-6.2 Sol': '#5ec98a',
    'Gemini 4 Carbon': '#49aaf8', 'Claude Fable 5.2': '#ff9849'
  };
  const colors = rows.map(row => palette[row.querySelector('th').textContent]);
  const agents = rows.map((row, idx) => {
    const name = row.querySelector('th').textContent;
    // The earlier evaluation has its own success rates for the usage chart.
    const entry = usage.find(r => r.cells[0].textContent === name);
    let historical = null;
    if (entry) {
      const [sr, minutes, calls, tokens, cost] = Array.from(entry.cells).slice(1)
        .map(cell => parseFloat(cell.textContent.replace('$', '')));
      historical = {sr, minutes, calls, tokens, cost};
    }
    const metrics = Array.from(row.querySelectorAll('td[data-metric]')).map(cell =>
      [cell.dataset.metric.toLowerCase(), cell.textContent.trim() === '—' ? null : parseFloat(cell.textContent)]);
    const scoreCells = profiles.map(profile => profile.cells[idx + 1]);
    const capabilities = scoreCells.every(cell => cell.querySelector('small')) ? scoreCells.map(cell => {
      const counts = cell.querySelector('small').textContent.split('/').map(Number);
      return [parseFloat(cell.textContent), ...counts];
    }) : null;
    return {
      name, harness: row.querySelector('.lb-harness').textContent,
      effort: row.querySelector('.lb-effort').textContent,
      solved: parseInt(row.querySelector('.lb-solved').textContent, 10),
      ...Object.fromEntries(metrics), usage:historical, capabilities
    };
  });

  const focus = document.querySelector('.lb-focus');
  const clear = focus.querySelector('button');
  const status = focus.querySelector('[role="status"]');
  const hint = status.textContent;
  let selected = null;
  function select(idx) {
    selected = selected === idx ? null : idx;
    rows.forEach((row, i) => {
      row.classList.toggle('is-selected', i === selected);
      row.querySelector('th button').setAttribute('aria-pressed', i === selected);
    });
    status.textContent = selected === null ? hint : 'Highlighting ' + agents[selected].name + ' wherever it appears.';
    clear.hidden = selected === null;
    document.dispatchEvent(new CustomEvent('hera:agent', { detail: selected }));
  }
  window.HeraBoard = {agents, axes, colors, select, get selected() { return selected; }};
  focus.hidden = false;
  clear.addEventListener('click', () => {
    const trigger = rows[selected].querySelector('button');
    select(null);
    trigger.focus({preventScroll: true});
  });
  rows.forEach((row, i) => {
    row.style.setProperty('--agent', colors[i]);
    const solved = row.querySelector('.lb-solved small');
    const unit = document.createElement('span');
    unit.textContent = ' solved';
    solved.replaceChildren(agents[i].solved + '/80', unit);
    const name = document.createElement('button');
    name.type = 'button';
    name.textContent = agents[i].name;
    name.setAttribute('aria-pressed', 'false');
    row.querySelector('th').replaceChildren(name);
    row.addEventListener('click', () => select(i));
  });

  const controls = document.querySelector('.lb-controls');
  const options = controls.querySelector('.lb-sort-options');
  const note = document.querySelector('.lb-note');
  const mobileLabel = document.createElement('label');
  const picker = document.createElement('select');
  mobileLabel.className = 'lb-mobile-order';
  mobileLabel.append('Rank by', picker);
  controls.append(mobileLabel);
  controls.hidden = false;

  function sortBy(header, reverse) {
    const score = row => parseFloat(row.cells[header.cellIndex].textContent);
    const sorted = rows.filter(row => Number.isFinite(score(row))).sort((a, b) => score(b) - score(a));
    const missing = rows.filter(row => !Number.isFinite(score(row)));
    for (const row of missing) row.cells[0].textContent = '—';
    // Keep competition ranks stable even if the user reads the table bottom up.
    for (const row of sorted) {
      const rank = sorted.findIndex(other => score(other) === score(row)) + 1;
      row.cells[0].textContent = rank;
    }
    table.tBodies[0].append(...(reverse ? sorted.reverse() : sorted), ...missing);
    headers.forEach((other, i) => {
      other.removeAttribute('aria-sort');
      options.children[i].setAttribute('aria-pressed', other === header);
    });
    header.setAttribute('aria-sort', reverse ? 'ascending' : 'descending');
    picker.selectedIndex = headers.indexOf(header);
    const title = document.createElement('strong');
    title.textContent = header.dataset.name;
    note.replaceChildren(title, ' ' + header.dataset.description);
  }

  headers.forEach((header, i) => {
    const short = header.textContent;
    header.setAttribute('aria-label', header.dataset.name);
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = short;
    button.title = header.dataset.name;
    button.setAttribute('aria-label', 'Sort by ' + short + ', ' + header.dataset.name);
    const chip = button.cloneNode(true);
    chip.setAttribute('aria-pressed', i === 0);
    const toggle = () => sortBy(header, header.getAttribute('aria-sort') === 'descending');
    button.addEventListener('click', toggle);
    chip.addEventListener('click', toggle);
    header.replaceChildren(button);
    options.append(chip);
    picker.add(new Option(short + ' · ' + header.dataset.name));
  });
  picker.addEventListener('change', () => sortBy(headers[picker.selectedIndex], false));
})();
