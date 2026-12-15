// Each riser represents one solved episode. The animation shows totals only.
(() => {
  const { agents, colors, select } = window.HeraBoard;
  const stage = document.querySelector('.lb-stage');
  const svg = document.querySelector('#ascent-svg');
  const key = stage.querySelector('.lb-key');
  const replay = document.querySelector('#lb-replay');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 1070px)');
  const total = 80;
  const offsets = agents.map((_, i) => .76 * (2*i / (agents.length - 1) - 1));
  let tracks = [];
  let frame;
  let size;

  function draw(parent, tag, attrs, text) {
    const node = document.createElementNS(svg.namespaceURI, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (text !== undefined) node.textContent = text;
    parent.append(node);
    return node;
  }

  function highlight() {
    const active = window.HeraBoard.selected;
    tracks.forEach(({group}, i) => {
      group.classList.toggle('dimmed', active !== null && active !== i);
      group.setAttribute('aria-pressed', active === i);
      key.children[i].setAttribute('aria-pressed', active === i);
    });
  }

  for (const [i, agent] of agents.entries()) {
    const item = document.createElement('button');
    item.type = 'button';
    item.style.setProperty('--agent', colors[i]);
    const stat = document.createElement('small');
    stat.textContent = `${agent.solved}/80 · ${agent.sr.toFixed(1)}%`;
    item.append(agent.name, stat);
    item.addEventListener('click', () => select(i));
    key.append(item);
  }

  function layout() {
    const width = svg.clientWidth;
    const height = svg.clientHeight;
    const next = [width, height, compact.matches].join('/');
    if (size === next || !width) return;
    const first = !size;
    size = next;
    const narrow = width <= 730;
    const cx = width / 2, base = height - 16, summit = 16;
    const lower = Math.min(width * .415, cx - 45);
    const upper = width * (narrow ? .21 : .185);
    const y = step => base - (base - summit) * step / total;
    const half = step => lower + (upper - lower) * step / total;
    const focused = document.activeElement?.closest('[data-lane]')?.dataset.lane;
    svg.innerHTML = `<defs>
      <linearGradient id="lb-fill" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="#101d38" stop-opacity=".82"/>
        <stop offset=".55" stop-color="#071026" stop-opacity=".85"/>
        <stop offset="1" stop-color="#030818"/>
      </linearGradient>
    </defs>`;
    const steps = draw(svg, 'g', {'aria-hidden':true});
    draw(steps, 'polygon', {
      points:`${cx-upper},${summit} ${cx+upper},${summit} ${cx+lower},${base} ${cx-lower},${base}`,
      fill:'url(#lb-fill)', stroke:'#b96d2c', 'stroke-opacity':.4
    });
    for (let s = 1; s <= total; s++) {
      const major = s === total || s === total / 2;
      const tenth = s % 10 === 0;
      const left = cx - half(s);
      draw(steps, 'line', {
        x1:left, x2:width-left, y1:y(s), y2:y(s),
        stroke:major ? '#e6b578' : '#b96d2c',
        'stroke-opacity':major ? .94 : tenth ? .55 : .24,
        'stroke-width':major ? 1.8 : tenth ? 1.1 : .8
      });
      if (!tenth) continue;
      if (major && !narrow) {
        const box = s === total ? 112 : 120;
        const gap = s === 40 && !compact.matches ? 28 : 10;
        draw(steps,'rect',{x:left-box-gap,y:y(s)-13,width:box,height:26,rx:6,
          fill:'#071026',stroke:'#ba8a54'});
        draw(steps,'text',{x:left-box/2-gap,y:y(s)+4,'text-anchor':'middle',class:'lb-major'},
          s === total ? '80 · SUMMIT' : '40 · HALFWAY');
      } else {
        draw(steps,'text',{x:left-(s===40?16:10),y:y(s)+4,'text-anchor':'end',class:major?'lb-major':'lb-axis'},s);
      }
    }
    for (const s of [0, 40, 80]) {
      draw(steps,'text',{x:cx+half(s)+9,y:y(s)+4,class:s?'lb-major':'lb-axis'},100*s/total+'%');
    }
    tracks = agents.map((agent, idx) => {
      const color = colors[idx], off = offsets[idx] * (narrow ? 1.13 : 1);
      const start = cx + off * lower;
      const end = cx + off * half(agent.solved);
      const finalY = y(agent.solved);
      const rate = agent.sr.toFixed(1) + '%';
      draw(steps, 'line', {x1:start,y1:base,x2:cx+off*upper,y2:summit,
        stroke:'#374566','stroke-opacity':.5,'stroke-dasharray':'3 4'});
      const group = draw(svg,'g',{
        'data-lane':idx,role:'button',tabindex:0,
        'aria-label':`${agent.name}, ${agent.solved} of 80 episodes solved, ${rate}`
      });
      group.addEventListener('click', () => select(idx));
      group.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          select(idx);
        }
      });

      const line = draw(group,'g',{stroke:color,'stroke-linecap':'round',fill:'none'});
      const path = `M${start} ${base} L${end} ${finalY}`;
      draw(line,'path',{d:path,'stroke-width':24,'stroke-opacity':0,'pointer-events':'stroke'});
      draw(line,'path',{d:path,'stroke-width':8,'stroke-opacity':.58,style:'filter:blur(4px)'});
      draw(line,'path',{d:path,'stroke-width':2.6});
      const robot = draw(group,'g',{class:'lb-robot','data-final-y':finalY});
      draw(robot,'circle',{cy:-7,r:15,fill:color,'fill-opacity':.18});
      draw(robot,'rect',{x:-9,y:-5,width:18,height:5,rx:2.5,fill:'#0b1526',stroke:color,'stroke-width':1.6});
      draw(robot,'rect',{x:-5,y:-14,width:10,height:9,rx:2,fill:'#101d38',stroke:color,'stroke-width':1.6});
      draw(robot,'circle',{cy:-17,r:3.6,fill:color});

      // On a phone, keep the step number by the robot and put the full label below.
      const short = compact.matches;
      const bw = short ? 34 : Math.min(150, width * .12), bh = short ? 26 : 48;
      const label = draw(group,'g',{class:'lb-label',transform:`translate(${end} ${finalY-26-bh})`,
        'text-anchor':'middle'});
      draw(label,'rect',{x:-bw/2,y:0,width:bw,height:bh,rx:8,fill:'#030818',stroke:color,'stroke-opacity':.78});
      if (!short) draw(label,'text',{class:'lb-name',y:19},agent.name);
      draw(label,'text',{y:short?18:37,fill:color,'font-size':short?15:13},
        short ? agent.solved : `${agent.solved}/80 (${rate})`);
      return {group, line, robot, label, base, start, end, finalY, length:Math.hypot(end-start,finalY-base)};
    });
    highlight();
    if (focused !== undefined) tracks[focused]?.group.focus({preventScroll:true});
    animate(first);
  }

  function animate(play) {
    cancelAnimationFrame(frame);
    const start = performance.now();
    function tick(now) {
      const t = !play || still.matches ? 1 : Math.min(1,Math.max(0,(now-start)/1400));
      const p = t < .5 ? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2;
      for (const track of tracks) {
        const {line, robot, label, base, start, end, finalY, length} = track;
        const x = start + (end-start)*p, y = base + (finalY-base)*p;
        robot.setAttribute('transform', `translate(${x} ${y})`);
        line.style.strokeDasharray = length;
        line.style.strokeDashoffset = length*(1-p);
        label.style.opacity = Math.max(0,(t-.8)*5);
      }
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    tick(start);
  }

  document.addEventListener('hera:agent', highlight);
  replay.addEventListener('click', () => animate(true));
  still.addEventListener('change', () => animate(false));
  compact.addEventListener('change', layout);
  stage.hidden = false;
  layout();
  new ResizeObserver(layout).observe(svg);
})();
