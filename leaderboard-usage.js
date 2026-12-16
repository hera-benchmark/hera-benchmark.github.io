(() => {
  'use strict';

  const root = document.getElementById('lb-usage-plot');
  const { agents, colors, select } = window.HeraBoard;
  const metrics = {
    cost: { label:'API cost', axis:'estimated API cost per episode (USD)', step:1, format:v => '$' + v.toFixed(2) },
    minutes: { label:'Wall time', axis:'wall time per episode (min)', step:5, format:v => v.toFixed(1) + ' min' },
    calls: { label:'Tool calls', axis:'tool calls per episode', step:10, format:v => v.toFixed(1) + ' calls' },
    tokens: { label:'Tokens (M)', axis:'tokens per episode (millions)', step:1, format:v => v.toFixed(2) + 'M' }
  };

  root.innerHTML = `
    <div class="usage-controls" role="group" aria-label="Usage per episode">
      ${Object.entries(metrics).map(([key, metric]) =>
        `<button type="button" data-usage="${key}">${metric.label}</button>`
      ).join('')}
    </div>
    <div class="scatter-panel">
      <div class="scatter-note" id="scatter-subtitle" aria-live="polite">Success rate (%)<span></span></div>
      <svg id="scatter-svg" role="group" aria-labelledby="lb-usage scatter-subtitle"></svg>
    </div>`;

  const svg = root.querySelector('svg');
  const buttons = [...root.querySelectorAll('button')];
  const subtitle = root.querySelector('.scatter-note span');
  let metric = 'cost';

  function draw(parent, tag, attributes, text) {
    const item = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attributes)) item.setAttribute(key, value);
    if (text) item.textContent = text;
    parent.append(item);
    return item;
  }

  const grid = draw(svg, 'g', { class:'usage-grid', 'aria-hidden':true });
  const points = agents.map((agent, i) => {
    const group = draw(svg, 'g', {
      class:'scatter-point-group', 'data-agent-idx':i, color:colors[i],
      tabindex:0, role:'button', 'aria-pressed':false
    });
    group.addEventListener('click', () => select(i));
    group.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!e.repeat) select(i);
      }
    });
    return group;
  });

  document.addEventListener('hera:agent', ({ detail }) => {
    points.forEach((p, i) => {
      const active = i === detail;
      p.setAttribute('aria-pressed', String(active));
      p.classList.toggle('dimmed', detail !== null && !active);
    });
  });

  // Plot in CSS pixels, including on phones. The type stays the same size as
  // the axes move, and changing the resource never moves an agent vertically.
  function layout() {
    const width = svg.clientWidth;
    if (!width) return;
    const narrow = width < 540;
    const left = narrow ? 40 : 74;
    const right = width - (narrow ? 16 : 42);
    const top = narrow ? 16 : 24;
    const height = narrow ? 480 : 370;
    const bottom = top + height;
    const { step, format, axis } = metrics[metric];
    const usage = agents.map(a => a.usage[metric]);
    const xMin = Math.floor(Math.min(...usage) / step) * step;
    const xMax = Math.ceil(Math.max(...usage) / step) * step;
    const yMin = Math.floor(Math.min(...agents.map(a => a.sr)) / 5) * 5;
    const yMax = Math.ceil(Math.max(...agents.map(a => a.sr)) / 5) * 5;
    const x = v => left + (v - xMin) / (xMax - xMin) * (right - left);
    const y = sr => bottom - (sr - yMin) / (yMax - yMin) * height;
    const middle = (top + bottom) / 2;
    svg.setAttribute('height', bottom + 60);
    grid.replaceChildren();
    for (let v = yMin; v <= yMax; v += 5) {
      draw(grid, 'line', { x1:left, y1:y(v), x2:right, y2:y(v), class:v === yMin ? 'origin' : '' });
      draw(grid, 'text', { x:left-8, y:y(v)+5, 'text-anchor':'end' }, v + '%');
    }
    for (let v = xMin; v <= xMax; v += step) {
      draw(grid, 'line', { x1:x(v), y1:top, x2:x(v), y2:bottom, class:v === xMin ? 'origin' : '' });
      draw(grid, 'text', { x:x(v), y:bottom+23, 'text-anchor':'middle' }, metric === 'cost' ? '$' + v : String(v));
    }
    if (!narrow) {
      draw(grid, 'text', {
        class:'axis', x:17, y:middle, 'text-anchor':'middle', transform:`rotate(-90 17 ${middle})`
      }, 'Success rate (%)');
    }
    const shortLabel = {cost:'API cost (USD)', minutes:'Wall time (min)'}[metric] || metrics[metric].label;
    draw(grid, 'text', {
      class:'axis', x:narrow ? width / 2 : (left + right) / 2, y:bottom + 50, 'text-anchor':'middle'
    }, narrow ? shortLabel + ' per episode' : 'Mean ' + axis);

    const coords = agents.map((a, i) => ({ x:x(usage[i]), y:y(a.sr) }));
    const occupied = coords.map(p => ({ x:p.x-15, y:p.y-15, w:30, h:30 }));
    points.forEach((group, i) => {
      const a = agents[i];
      const {x:cx, y:cy} = coords[i];
      const rate = a.sr.toFixed(1) + '%';
      const value = format(usage[i]);
      group.setAttribute('aria-label', `${a.name}, ${rate} success rate, ${value} per episode`);
      group.replaceChildren();
      draw(group, 'circle', { class:'halo', cx, cy, r:14, fill:'currentColor', 'fill-opacity':.2 });
      draw(group, 'circle', { class:'point', cx, cy, r:5.5, fill:'currentColor', stroke:'#030818', 'stroke-width':1.5 });
      const label = draw(group, 'g', {});
      const hitArea = draw(label, 'rect', { x:-2, y:-3, height:42, fill:'transparent' });
      const name = draw(label, 'text', { class:'point-name', y:14 }, a.name);
      const stat = draw(label, 'text', { class:'point-value', y:32 }, rate + ' · ' + value);
      const w = Math.ceil(Math.max(name.getComputedTextLength(), stat.getComputedTextLength()));
      const h = 36;
      const centered = Math.min(width - w - 2, Math.max(left, cx - w / 2));
      const free = ([lx, ly]) => lx >= left && lx + w <= width - 2 && ly >= 0 && ly+h <= bottom &&
        occupied.every(b => lx >= b.x+b.w+3 || lx+w+3 <= b.x || ly >= b.y+b.h+3 || ly+h+3 <= b.y);
      // Keep adjacent agents legible when two means are nearly identical.
      const sides = offset => [[cx+18, cy+offset], [cx-w-18, cy+offset]];
      const above = [centered, cy-h-18];
      const positions = [
        ...sides(-h/2), ...sides(-h*2/3), ...sides(-h), above,
        [centered, cy+18], ...sides(4)
      ];
      // On phones, save the space between crowded rows for the next agent.
      if (narrow && coords[i+1]?.y - cy < h) positions.unshift(above);
      let position = positions.find(free);
      for (let gap = 24; !position && gap < height; gap += 6) {
        position = [[centered, cy+gap], [centered, cy-h-gap]].find(free);
      }
      const [lx, ly] = position || above;
      label.setAttribute('transform', `translate(${lx} ${ly})`);
      hitArea.setAttribute('width', w + 4);
      occupied.push({ x:lx, y:ly, w, h });
    });
  }

  function show(key) {
    metric = key;
    subtitle.textContent = ' vs. mean ' + metrics[key].axis;
    buttons.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.usage === key)));
    layout();
  }
  buttons.forEach(btn => btn.addEventListener('click', () => show(btn.dataset.usage)));
  show(metric);
  new ResizeObserver(layout).observe(svg);
  document.fonts.ready.then(layout);
})();
