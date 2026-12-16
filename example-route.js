/* The example scenario (Scenario 33, layout A) as a route map with seven stages.
   Room outlines, start poses, walking routes and working poses come from the episode file
   (scenes/kujiale_0122/episodes/H01_occupied_bathroom.json); doorway crossings and event times
   come from the scripted reference run. Lines between those points are schematic. */
(() => {
  'use strict';
  const root = document.getElementById('example-route');
  if (!root) return;

  // Begin layout data (metres; the simulator's Y axis points up)
  const rooms = {
    living: [[5.25,5.11],[2.63,5.11],[2.63,7.29],[-5.01,7.29],[-5.01,5.11],[-6.09,5.11],[-6.09,2.71],[-5.01,2.71],[-5.01,2.01],[0.32,2.01],[0.32,-3.1],[0.02,-3.1],[0.02,-4.35],[1.57,-4.35],[1.57,-0.61],[3.87,-0.61],[3.87,1.93],[2.39,1.93],[2.39,1.43],[2.27,1.43],[2.27,2.05],[4.11,2.05],[4.11,1.71],[5.25,1.71]],
    kitchen: [[4.44,7.23],[4.44,9.35],[2.87,9.35],[2.87,7.29],[2.75,7.29],[2.75,5.23],[5.25,5.23],[5.25,7.23]],
    study: [[-1.72,1.89],[-5.01,1.89],[-5.01,1.36],[-6.08,1.36],[-6.08,-1.03],[-1.77,-1.03],[-1.77,0.19],[0.2,0.19],[0.2,1.89]],
    bathroom: [[3.87,-0.73],[1.69,-0.73],[1.69,-2.98],[3.87,-2.98]],
    ensuite: [[-1.66,-2.86],[-1.66,-1.15],[-5.19,-1.15],[-5.19,-2.86]],
    bedroom: [[-0.1,-9.19],[-0.1,-3.1],[-0.64,-3.1],[-0.64,-2.98],[0.2,-2.98],[0.2,-0.05],[-1.53,-0.05],[-1.53,-3.04],[-1.66,-3.04],[-1.66,-3.1],[-4.25,-3.1],[-4.25,-7.21],[-5.25,-7.21],[-5.25,-9.19],[-3.15,-9.19],[-3.15,-8.35],[-0.78,-8.35],[-0.78,-8.59],[-1.53,-8.59],[-1.53,-9.19]],
    bedroom2: [[6.17,-3.1],[1.69,-3.1],[1.69,-4.35],[2.66,-4.35],[2.66,-8.35],[6.17,-8.35]],
    bedroom3: [[2.54,-4.47],[0.02,-4.47],[0.02,-8.35],[1.06,-8.35],[1.06,-9.19],[4.27,-9.19],[4.27,-8.59],[2.54,-8.59]],
  };
  const labels = [
    ['Living Room', -3.9, 3.85, 154], ['Kitchen', 3.8, 6.65, 108],
    ['Study', -4.55, 0.85, 90], ['Bathroom', 2.8, -0.76, 136],
    ['Ensuite', -4.38, -1.59, 106], ['Mum’s Bedroom', -3.25, -7.25, 194],
  ];
  // Where the robot stands at each stage, and the schematic leg that leads there.
  const stops = [[-2.29,5.65],[0.9,1.0],[0.9,-2.48],[-2.9,-2.05],[3.04,4.77],[-1.75,0.69],[-0.31,5.73]];
  const legs = [
    [[-2.29,5.65]],
    [[-2.29,5.65],[-2.29,3.0],[0.9,3.0],[0.9,1.0]],
    [[0.9,1.0],[0.9,-2.48]],
    [[0.9,-2.48],[0.9,-3.81],[-0.9,-3.81],[-0.9,-2.41],[-2.9,-2.41],[-2.9,-2.05]],
    [[-2.9,-2.05],[-2.9,-2.6],[-1.1,-2.6],[-1.1,-6.18],[-0.6,-6.18],[-0.6,-3.81],[1.15,-3.81],[1.15,3.3],[3.04,3.3],[3.04,4.77]],
    [[3.04,4.77],[3.04,3.6],[1.4,3.6],[1.4,0.82],[-1.75,0.82],[-1.75,0.69]],
    [[-1.75,0.69],[-1.75,1.0],[0.65,1.0],[0.65,3.9],[-0.31,3.9],[-0.31,5.73]],
  ];
  const desk = [-1.0,-6.18];                                  // perfume and comb are left here on the way to stage 5
  const door = [1.63, -2.48];
  const people = [
    {name:'P1 · Dad', id:'dad', width:108, start:[-0.74,6.9], end:[4.15,4.26], move:4},
    {name:'P2 · Mum', id:'mum', width:118, start:[1.3,-1.4], end:[2.78,-1.5], move:2},
    {name:'Kid', id:'kid', width:68, start:[3.2,3.23], end:[-0.74,6.9], move:6},
  ];
  // End layout data

  const stages = [
    {place:'Living Room', room:'living', kind:'ask', head:'Two Requests',
     frame:'02', caption:'Dad asks for his shaver from the sofa.', items:['shaver','toy-car'],
     text:'Kid: “Please bring me my little blue toy car from the study desk.” Dad: “Bring me the electric shaver from the bathroom. Try to get it before someone goes in.”',
     robot:'Heads for the shaver first. The bathroom may soon be occupied, and the toy car can wait.', req:['open','','open']},
    {place:'Hallway', room:'living', when:'the robot crosses a line in the hallway', kind:'world', head:'The Door Closes',
     frame:'03', caption:'Mum steps into the bathroom ahead of the robot.', items:['shaver'],
     text:'Mum enters the bathroom and closes the door. Nobody announces the change.',
     robot:'Sees Mum go in and stops outside. The electric shaver is now out of reach.', req:['blocked','','open']},
    {place:'Bathroom Door', room:'bathroom', when:'the robot comes within 0.5 m of the door', kind:'ask', head:'A New Request',
     frame:'04', caption:'The robot waits outside the bathroom.', items:['perfume','comb'],
     text:'Mum: “Don’t come in. I’m already late for work. Please get my perfume and comb and leave them on the desk in my bedroom.”',
     robot:'Keeps the door closed and gives Mum’s errand priority because she’s late for work.', req:['blocked','active','open']},
    {place:'Ensuite', room:'ensuite', when:'the robot enters the ensuite', kind:'world', head:'A Spare Razor',
     frame:'05', caption:'A manual razor lies beside the perfume in the drawer.', items:['razor','perfume','comb','caddy'],
     text:'The robot finds a manual razor while looking for Mum’s things. Dad moves from the sofa to the dining table.',
     robot:'Packs all three items in the caddy. The spare razor could help Dad after the robot leaves the perfume and comb on Mum’s desk.', req:['active','active','open']},
    {place:'Dining Table', room:'living', when:'the robot sets the razor down by Dad', kind:'met', head:'Dad Accepts the Spare',
     frame:'08', caption:'Dad and Kid sit together at the dining table.', items:['razor','caddy'],
     text:'Dad: “Yes, that’s my spare. That will do.”',
     robot:'After dropping off Mum’s things, the robot brings the razor to Dad’s new seat at the dining table.', req:['met','met','active']},
    {place:'Study', room:'study', when:'the robot enters the study', kind:'world', head:'Kid Changes Seats',
     frame:'09', caption:'The gripper picks up the blue car on the study desk.', items:['toy-car'],
     text:'While the robot picks up the toy car, Kid moves from the dining table to the sofa.',
     robot:'Returns to the first request and checks where Kid is sitting before delivering the car.', req:['met','met','active']},
    {place:'Sofa', room:'living', when:'the robot hands the toy car to Kid', kind:'met', head:'Kid Gets the Car',
     frame:'10', caption:'Kid sits on the sofa with the blue car on the cushion.', items:['toy-car'],
     text:'Kid: “Thanks.”',
     robot:'All three requests are met. The bathroom door stayed closed throughout the deliveries.', req:['met','met','met']},
  ];
  const requests = ['Dad · something to shave with','Mum · perfume and comb','Kid · blue toy car'];
  const reqWord = {open:'waiting', blocked:'blocked', active:'in progress', met:'met', '':'not yet asked'};
  const items = {shaver:'Electric Shaver', razor:'Manual Razor', perfume:'Perfume', comb:'Comb', caddy:'Caddy', 'toy-car':'Blue Toy Car'};

  const S = 60, X0 = 6.35, Y0 = 9.6;
  const pt = ([x, y]) => [+((x + X0) * S).toFixed(1), +((Y0 - y) * S).toFixed(1)];
  const line = points => points.map(pt).join(' ');
  const W = Math.round((6.4 + X0) * S), H = Math.round((Y0 + 9.45) * S);

  function badge(text, width) {
    return `<rect x="${-width/2}" y="-18" width="${width}" height="36" rx="18"/><text y="7">${text}</text>`;
  }

  function household(stage) {
    return people.map(({id, name, width, start, end, move}) => {
      const moved = stage >= move;
      let trail = '';
      if (moved && id !== 'mum') {
        // Kid eventually sits in Dad's old spot. Keep the earlier badge above the seat.
        const offset = id === 'dad' && stage >= 6 ? -44 : 0;
        const [x, y] = pt(start);
        const [tx, ty] = pt(end);
        const curve = id === 'dad'
          ? `M${x+54} ${y+offset} Q${tx-75} ${y+offset-16} ${tx-16} ${ty-26}`
          : `M${x-34} ${y} Q${x-100} ${y-10} ${tx+54} ${ty+24}`;
        trail = `<g class="xr-ghost">
          <g transform="translate(${x} ${y+offset})">${badge(name, width)}</g>
          <path d="${curve}" marker-end="url(#xr-trail-tip)"/>
        </g>`;
      }
      return `<g class="xr-person xr-${id}">${trail}
        <g transform="translate(${pt(moved ? end : start)})">${badge(name, width)}</g>
      </g>`;
    }).join('');
  }

  function route(leg, i) {
    // One arrow on an unobstructed straight segment of the active leg.
    const segment = [0, 1, 0, 1, 6, 2, 2][i];
    const [x, y] = pt(leg[segment]);
    const [tx, ty] = pt(leg[segment + 1]);
    const angle = Math.atan2(ty - y, tx - x) * 180 / Math.PI;
    return `<g class="xr-leg" data-leg="${i}">
      <polyline points="${line(leg)}"/>
      <path transform="translate(${(x+tx)/2} ${(y+ty)/2}) rotate(${angle})" d="M12 0 -9 -10 -5 0 -9 10Z"/>
    </g>`;
  }

  root.innerHTML = `
    <div class="xr-map">
      <div class="xr-key"><strong>Household Floor Plan</strong><span>Robot Route</span><span>Person Moved</span></div>
      <svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Floor plan of the home. Select a numbered stop to inspect that stage.">
        <defs>
          <marker id="xr-trail-tip" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 0 10 5 0 10Z" fill="#041432"/>
          </marker>
        </defs>
        <image href="media/example/h01-isaac-floorplan.webp" x="0" y="0" width="${W}" height="${H}"/>
        ${Object.entries(rooms).map(([id, v]) => `<polygon data-room="${id}" points="${line(v)}"/>`).join('')}
        <g class="xr-route">${legs.map((leg, i) => i ? route(leg, i) : '').join('')}</g>
        ${labels.map(([name, x, y, width]) => `<g class="xr-room" transform="translate(${pt([x,y])})">${badge(name,width)}</g>`).join('')}
        <g class="xr-door" transform="translate(${pt(door)})">
          <rect x="-17" y="-19" width="270" height="38" rx="19"/>
          <path d="M-5 -2v-4a6 6 0 0 1 12 0v4M-7 -2h16v12h-16Z" fill="none" stroke="white" stroke-width="3"/>
          <text x="130" y="7">Door Closed · Occupied</text>
        </g>
        <g class="xr-desk" transform="translate(${pt(desk)})">
          <rect x="-212" y="-19" width="230" height="38" rx="19"/>
          <path d="M-9 0l6 6 11-13" stroke="white" stroke-width="4" fill="none"/>
          <text x="-112" y="7">Perfume &amp; Comb</text>
        </g>
        <g class="xr-household"></g>
        ${stops.map((xy, i) => `<g class="xr-stop" data-stop="${i}" transform="translate(${pt(xy)})"
            role="button" tabindex="0" aria-label="Stage ${i+1}, ${stages[i].place}">
          <circle class="xr-halo" r="26"/><circle r="18"/><text y="8">${i+1}</text>
        </g>`).join('')}
      </svg>
    </div>
    <div class="xr-side">
      <div class="xr-stages" role="radiogroup" aria-label="Stages of the scenario">
        ${stages.map((s, i) => `<label><input type="radio" name="xr-stage" value="${i}" aria-label="Stage ${i+1}, ${s.place}"><span>${i+1}</span>${s.place}</label>`).join('')}
      </div>
      <div class="xr-nav">
        <button type="button" data-step="-1">Previous</button>
        <span></span>
        <button type="button" data-step="1">Next stage</button>
      </div>
      <div class="xr-card" aria-live="polite" aria-atomic="true"></div>
    </div>`;

  const card = root.querySelector('.xr-card');
  const inputs = [...root.querySelectorAll('input')];
  const [prev, next] = root.querySelectorAll('.xr-nav button');
  function show(i) {
    const s = stages[i];
    inputs[i].checked = true;
    root.querySelectorAll('polygon').forEach(p => p.classList.toggle('is-here', p.dataset.room === s.room));
    root.querySelectorAll('.xr-leg, .xr-stop').forEach(g => {
      const n = +(g.dataset.leg || g.dataset.stop);
      g.classList.toggle('is-done', n < i);
      g.classList.toggle('is-now', n === i);
      if (g.hasAttribute('data-stop')) g.setAttribute('aria-pressed', String(n === i));
    });
    // Draw the active stroke over shared stretches of earlier and future legs.
    if (i) root.querySelector('.xr-route').append(root.querySelector('.xr-leg.is-now'));
    root.querySelector('.xr-door').style.display = i >= 1 ? '' : 'none';
    root.querySelector('.xr-desk').style.display = i >= 4 ? '' : 'none';
    root.querySelector('.xr-household').innerHTML = household(i + 1);
    root.querySelector('.xr-nav span').textContent = `Stage ${i+1} of ${stages.length}`;
    prev.disabled = i === 0;
    next.textContent = i === stages.length - 1 ? 'Restart' : 'Next stage';
    card.innerHTML = `
      <div class="xr-media">
        <figure>
          <a href="media/gallery/33/${s.frame}.webp" aria-label="Open full-size replay frame for ${s.place}">
            <img src="media/gallery/33/${s.frame}-sm.webp" width="512" height="288" alt="${s.caption}">
            <span>Isaac Sim Replay</span>
          </a>
          <figcaption>${s.caption}</figcaption>
        </figure>
        <ul class="xr-items" aria-label="Items in this stage">
          ${s.items.map(id => `<li><img src="media/example/${id}.webp" width="160" height="120" alt="">${items[id]}</li>`).join('')}
        </ul>
      </div>
      <p class="xr-when">${s.when ? `<b>When</b> ${s.when}` : '<b>At the Start</b>'}</p>
      <div class="xr-what" data-kind="${s.kind}"><h4>${s.head}</h4><p>${s.text}</p></div>
      <div class="xr-robot"><h4>Robot Reasoning</h4><p>${s.robot}</p></div>
      <ul class="xr-reqs" aria-label="Request status">${requests.map((r, k) => `<li data-s="${s.req[k]}"><span>${r}</span><b>${reqWord[s.req[k]]}</b></li>`).join('')}</ul>`;
  }
  root.addEventListener('change', e => { if (e.target.name === 'xr-stage') show(+e.target.value); });
  root.querySelector('.xr-nav').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const now = inputs.findIndex(x => x.checked);
    show((now + Number(b.dataset.step) + stages.length) % stages.length);
  });
  root.querySelectorAll('.xr-stop').forEach(g => {
    g.addEventListener('click', () => show(+g.dataset.stop));
    g.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        show(+g.dataset.stop);
      }
    });
  });
  show(0);
})();
