// The accessible score table supplies all five polygons and their readouts.
(() => {
  'use strict';

  const root = document.getElementById('lb-polygons');
  const board = window.HeraBoard;
  if (!root || !board || board.agents.some(agent => !agent.capabilities)) return;
  const {agents, axes, colors, select} = board;
  const find = selector => root.querySelector(selector);
  const svg = find('.radar-svg');
  const rows = [...find('.lb-profiles').tBodies[0].rows];
  const visible = new Set(agents.keys());
  let axis = Math.max(0, axes.indexOf('Recovery'));

  function element(parent, tag, className, text) {
    const node = document.createElement(tag);
    if (tag === 'button') node.type = 'button';
    if (className) node.className = className;
    if (text) node.textContent = text;
    parent.append(node);
    return node;
  }

  function draw(parent, tag, attrs, text) {
    const node = document.createElementNS(svg.namespaceURI, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (text) node.textContent = text;
    parent.append(node);
    return node;
  }

  function point(i, fraction) {
    const angle = i * 2 * Math.PI / axes.length - Math.PI / 2;
    const r = 205 * fraction;
    return {x:340 + r * Math.cos(angle), y:290 + r * Math.sin(angle)};
  }

  function polygon(parent, className, ratios, attrs = {}) {
    const points = ratios.map((value, i) => {
      const {x, y} = point(i, value);
      return x.toFixed(1) + ',' + y.toFixed(1);
    });
    return draw(parent, 'polygon', {class:className, points:points.join(' '), ...attrs});
  }

  const ticks = [.25, .5, .75, 1].map(value => {
    polygon(find('#radarRings'), value === 1 ? 'radar-ring radar-ring-outer' : 'radar-ring', axes.map(() => value));
    const {x, y} = point(0, value);
    return draw(find('#radarRings'), 'text', {class:'radar-ring-label', x:x+5, y:y+3}, value * 100 + '%');
  });

  function choose(index) {
    axis = index;
    update();
  }

  function axisControl(node, i, key) {
    node.addEventListener('click', () => choose(i));
    node.addEventListener('keydown', event => {
      const delta = {ArrowLeft:-1, ArrowUp:-1, ArrowRight:1, ArrowDown:1}[event.key];
      if (delta) {
        event.preventDefault();
        choose((i + delta + axes.length) % axes.length);
        controls[axis][key].focus();
      } else if (key === 'label' && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        choose(i);
      }
    });
  }

  const controls = axes.map((name, i) => {
    const pill = element(find('.capability-pills'), 'button', 'cap-pill', name);
    const end = point(i, 1);
    const spoke = draw(find('#radarSpokes'), 'line', {
      class:'radar-spoke', x1:340, y1:290, x2:end.x, y2:end.y
    });
    const anchor = point(i, 1.13);
    const side = i === 0 ? 0 : i <= 4 ? 1 : -1;
    const x = anchor.x + side * 4, y = anchor.y + 4;
    const label = draw(find('#radarLabels'), 'text', {
      class:'radar-axis-label', 'text-anchor':['end','middle','start'][side+1], x, y,
      role:'button', 'aria-label':name, 'data-cap':i
    }, name);
    const cell = rows[i].cells[0];
    cell.replaceChildren();
    const matrix = element(cell, 'button', 'matrix-cap-name', name);
    axisControl(pill, i, 'pill');
    axisControl(label, i, 'label');
    axisControl(matrix, i, 'matrix');
    return {pill, label, matrix, spoke, x, y};
  });

  const markers = find('#radarActiveMarkers');
  const leader = draw(markers, 'line', {class:'leader-line', x1:340, y1:290});
  const headers = find('.lb-profiles thead tr').cells;
  const models = agents.map(({name, capabilities}, i) => {
    const color = colors[i];
    headers[i + 1].style.setProperty('--model-color', color);
    const ratios = capabilities.map(([, passed, scored]) => passed / scored);
    const shape = polygon(find('#radarPolygons'), 'model-polygon', ratios, {
      fill:color, stroke:color, 'fill-opacity':.07, 'data-agent-idx':i
    });
    const dot = draw(markers, 'circle', {
      class:'active-vertex-dot', fill:color, stroke:'#07101b', 'stroke-width':1.2
    });
    function modelName(parent, className) {
      const wrap = className ? element(parent, 'span', className) : parent;
      element(wrap, 'span', 'model-dot').style.background = color;
      element(wrap, 'span', '', name);
    }

    const row = element(find('.model-list'), 'li', 'model-row');
    const check = element(row, 'button', 'model-check-btn');
    check.setAttribute('role', 'checkbox');
    check.setAttribute('aria-label', 'Show ' + name + ' on chart');
    check.style.setProperty('--model-color', color);
    check.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
    check.addEventListener('click', () => {
      if (visible.has(i)) {
        if (visible.size === 1) return;
        visible.delete(i);
        if (board.selected === i) return select(null);
      } else visible.add(i);
      update();
    });

    const focus = element(row, 'button', 'model-focus-btn');
    modelName(focus, 'model-name-wrap');
    const stat = element(focus, 'span', 'model-row-stat');
    const legend = element(find('.chart-legend'), 'button', 'legend-item');
    modelName(legend);
    const card = element(find('.detail-cards'), 'button', 'detail-card');
    modelName(card, 'detail-card-model');
    const pct = element(card, 'span', 'detail-card-pct');
    const count = element(card, 'span', 'detail-card-count');
    const tr = element(find('.score-table tbody'), 'tr');
    const nameCell = element(tr, 'td', 'td-model');
    const tableButton = element(nameCell, 'button', 'td-model-inner');
    modelName(tableButton);
    const score = element(element(tr, 'td'), 'span', 'td-score-inner');
    const tablePct = element(score, 'span', 'td-pct');
    const tableCount = element(score, 'span', 'td-counts');
    for (const node of [shape, dot, focus, legend, card, tr]) node.addEventListener('click', () => select(i));
    return {ratios, shape, dot, row, check, focus, stat, legend, card, pct, count, tr, tableButton, tablePct, tableCount};
  });

  // Filtering is local to the radar. Highlighting follows the agent across the page.
  function update() {
    const selected = board.selected;
    if (selected !== null) visible.add(selected);
    find('#detailCapName').textContent = find('#tableCapHeader').textContent = axes[axis];
    controls.forEach(({pill, label, spoke, matrix}, i) => {
      const active = i === axis;
      for (const node of [pill, label, matrix]) node.setAttribute('aria-pressed', active);
      label.setAttribute('tabindex', active ? 0 : -1);
      label.classList.toggle('is-selected', active);
      spoke.classList.toggle('radar-spoke-active', active);
      rows[i].classList.toggle('is-active-cap', active);
    });
    const end = point(axis, 1.04);
    leader.setAttribute('x2', end.x);
    leader.setAttribute('y2', end.y);
    models.forEach((m, i) => {
      const shown = visible.has(i), active = i === selected;
      const dim = selected !== null && !active;
      const [percent, passed, scored] = agents[i].capabilities[axis];
      m.stat.textContent = m.pct.textContent = m.tablePct.textContent = percent.toFixed(1) + '%';
      m.count.textContent = m.tableCount.textContent = passed + '/' + scored + ' passed';
      m.check.setAttribute('aria-checked', shown);
      m.check.setAttribute('aria-disabled', shown && visible.size === 1);
      for (const node of [m.focus, m.legend, m.card, m.tableButton]) node.setAttribute('aria-pressed', active);
      for (const node of [m.row, m.legend, m.card, m.tr, m.shape]) {
        node.classList.toggle('is-highlighted', active);
        node.classList.toggle('is-dimmed', dim || !shown);
      }
      m.shape.classList.toggle('is-hidden', !shown);
      const {x, y} = point(axis, m.ratios[axis]);
      m.dot.setAttribute('cx', x);
      m.dot.setAttribute('cy', y);
      m.dot.setAttribute('r', active ? 5 : 3.8);
      m.dot.setAttribute('opacity', dim ? .2 : 1);
      m.dot.setAttribute('display', shown ? 'inline' : 'none');
    });
    // Exact ties share a vertex. Paint the selected marker last so it stays visible.
    if (selected !== null) markers.append(models[selected].dot);
  }

  find('.reset-btn').addEventListener('click', () => {
    agents.forEach((_, i) => visible.add(i));
    select(null);
  });
  document.addEventListener('hera:agent', update);

  // Prevent the SVG viewBox from shrinking text to a few pixels on phones.
  // Only the labels wrap. The plotted coordinates are independent of width.
  function fitLabels() {
    const w = svg.clientWidth;
    if (!w) return;
    const scale = w / 680, compact = w < 600;
    const pad = w < 400 ? 16 / scale : 0;
    svg.setAttribute('viewBox', [0, -pad, 680, 580 + 2 * pad].join(' '));
    const size = w < 300 ? 10.5 : 11;
    controls.forEach(({label, x, y}, i) => {
      label.style.fontSize = size / scale + 'px';
      label.textContent = axes[i];
      if (i === 0) label.setAttribute('y', compact ? y - 4 / scale : y);
      if (!compact || i === 0 || !axes[i].includes(' ')) return;
      const split = i === 8 ? axes[i].indexOf(' ') : axes[i].lastIndexOf(' ');
      const lines = [axes[i].slice(0, split), axes[i].slice(split + 1)];
      const shift = i === 3 || i === 6 ? 10 : 3;
      const below = i === 4 || i === 5;
      label.replaceChildren();
      lines.forEach((line, k) => draw(label, 'tspan', {
        x, y:y + (shift + (k - .5 + (below ? .65 : 0)) * (size + 2)) / scale
      }, line));
      const box = label.getBBox();
      const dx = Math.max(-5 / scale - box.x, Math.min(0, 680 + 5 / scale - box.x - box.width));
      for (const span of label.children) span.setAttribute('x', x + dx);
    });
    for (const tick of ticks) tick.style.fontSize = Math.max(9, 8.5 / scale) + 'px';
  }

  update();
  root.querySelectorAll('[hidden]').forEach(node => node.hidden = false);
  fitLabels();
  new ResizeObserver(fitLabels).observe(svg);
  document.fonts.ready.then(fitLabels);
})();
