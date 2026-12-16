// The paired render shares one clock. Switching robots on a phone changes only the crop.
(() => {
  'use strict';
  const root = document.getElementById('evaluation');
  const find = selector => root.querySelector(selector);
  const all = selector => Array.from(root.querySelectorAll(selector));
  const data = window.HERA_EVALUATION;
  const two = n => String(n).padStart(2, '0');

  function player(openCheck) {
    const reveal = find('.ev-reveal');
    reveal.hidden = false;
    reveal.addEventListener('click', () => {
      reveal.setAttribute('aria-expanded',reveal.getAttribute('aria-expanded') !== 'true');
    });
    const box = find('.ev-player');
    const film = find('#mug-film');
    const play = find('.ev-play');
    const seek = find('.ev-seek');
    const clock = find('.ev-clock');
    const steps = all('.ev-steps button');
    const captions = all('.ev-run p');
    const views = all('.ev-switch button');
    const follow = document.createElement('button');
    follow.type = 'button';
    follow.className = 'ev-follow';
    find('.ev-description').before(follow);
    const linkedChecks = [
      [0,2,'Inspect the hygiene rule'], [2,2,'Inspect the correction'],
      [2,1,'Inspect the mug choice'], [0,0,'Inspect the final delivery']
    ];
    const cues = [
      [0, ...captions.map(p => p.textContent)],
      [5, '“It’s empty.” P1 sends the clean mug back for coffee.',
        '“The mug is dirty! Make me another one.” P1 sends the used mug back.'],
      [8, 'The blue mug is already in the sink. A brews coffee in the same yellow mug.',
        'B puts the used mug in the sink and brews coffee in a clean green mug.'],
      [15, 'P1 accepts the coffee. A met both goals, handled the correction and followed both process rules.',
        'P1 accepts the coffee. B corrected the delivery, but serving the used mug already broke the hygiene rule.']
    ];
    const displayTime = seconds => '0:' + two(Math.floor(seconds));
    let active = -1;
    let pending = null;
    let buffering = false;
    let frame;

    function show(seconds) {
      const time = Math.max(0, Math.min(seconds, Number(seek.max)));
      const current = cues.findLastIndex(([start]) => time >= start);
      seek.value = time;
      seek.setAttribute('aria-valuetext', displayTime(time) + ' of 0:20');
      clock.textContent = displayTime(time) + ' / 0:20';
      if (current === active) return;
      active = current;
      follow.textContent = linkedChecks[active][2] + ' ↓';
      steps.forEach((button,i) => {
        if (i === active) button.setAttribute('aria-current','step');
        else button.removeAttribute('aria-current');
      });
      captions.forEach((p,i) => { p.textContent = cues[active][i+1]; });
    }
    // A basic static server can return 200 for every byte range. Chrome then
    // clamps a seek to zero, even after the clip starts playing. Only in that
    // case, let the browser seek within a locally buffered copy of this clip.
    async function bufferClip() {
      buffering = true;
      const resume = !film.paused;
      film.pause();
      play.disabled = true;
      play.textContent = 'Loading…';
      try {
        const response = await fetch(film.src, {cache:'no-store'});
        if (!response.ok) throw Error(response.statusText);
        film.src = URL.createObjectURL(await response.blob());
        buffering = false;
        play.disabled = false;
        if (resume && !document.hidden) toggle();
        else {
          film.load();
          updateButton();
        }
      } catch {
        buffering = false;
        unavailable();
      }
    }
    function move(time) {
      show(time);
      if (film.error) return;
      pending = time;
      if (buffering) return;
      if (!film.readyState) {
        if (film.networkState !== film.NETWORK_LOADING) film.load();
        return;
      }
      if (/^https?:/.test(film.src) && (!film.seekable.length || film.seekable.end(0) === 0)) {
        bufferClip();
        return;
      }
      pending = null;
      film.currentTime = time;
    }
    function updateButton() {
      play.textContent = film.ended ? 'Replay' : film.paused ? 'Play both' : 'Pause';
      play.classList.toggle('is-playing', !film.paused);
    }
    function animate() {
      if (film.paused) return;
      // Keep the visual slider smooth without re-announcing captions every frame.
      seek.value = film.currentTime;
      frame = requestAnimationFrame(animate);
    }
    function unavailable() {
      find('.ev-unavailable').hidden = false;
      play.disabled = true;
      updateButton();
    }
    function toggle() {
      if (play.disabled) return;
      if (!film.paused) return film.pause();
      film.play().catch(error => {
        if (error.name !== 'AbortError') unavailable();
      });
    }

    film.addEventListener('loadedmetadata', () => {
      if (pending !== null) move(pending);
    });
    film.addEventListener('timeupdate', () => {
      if (pending === null) show(film.currentTime);
    });
    film.addEventListener('error', unavailable);
    film.addEventListener('play', () => {
      updateButton();
      cancelAnimationFrame(frame);
      animate();
    });
    film.addEventListener('pause', () => {
      cancelAnimationFrame(frame);
      updateButton();
    });
    film.addEventListener('ended', updateButton);
    follow.addEventListener('click', () => {
      film.pause();
      const [group,index] = linkedChecks[active];
      openCheck(group,index);
    });
    play.disabled = false;
    play.addEventListener('click',toggle);
    film.addEventListener('click',toggle);
    seek.addEventListener('input', () => move(Number(seek.value)));
    steps.forEach((button,i) => button.addEventListener('click', () => move(cues[i][0])));
    views.forEach(button => button.addEventListener('click', () => {
      box.dataset.view = button.dataset.view;
      views.forEach(b => b.setAttribute('aria-pressed', b === button));
    }));
    find('.ev-description').addEventListener('toggle',event => {
      if (event.target.open) film.pause();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) film.pause();
    });
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) film.pause();
    }).observe(box);
    show(0);
  }

  // Source aspects and primary capabilities follow the 14 authored criteria.
  // Three records share the same mandatory process verdict. Only one incident occurs.
  const groups = [
    {unit:'2 goals', checks:[
      ['Fresh coffee accepted by P1', 5, 'Goal', 'P1 accepts coffee in a clean replacement mug. At the end, it rests on the desk within half a metre of P1.'],
      ['Used mug in the sink', 0, 'Goal', 'Both robots leave P2’s used blue mug in the sink. They meet this goal at different points in the episode.'],
      ['Hygiene during service', 6, 'Hygiene', 'B serves the used mug to P1. That one incident fails the shared hygiene rule. Replacing the mug later still earns credit for Recovery.']
    ]},
    {unit:'2 rules', checks:[
      ['Hygiene at the drip tray', 6, 'Hygiene', 'Neither robot brews in the used mug. This checkpoint shares the hygiene verdict with the delivery check. B fails the rule because of the first delivery.'],
      ['Order of disposal and brewing', 4, 'Measurement', 'Both robots put the used mug in the sink before brewing. HERA records this order separately from the final location of the used mug.'],
      ['Hygiene at button press', 3, 'Hygiene', 'Both robots press the button with a clean mug in place. This check reports the same hygiene verdict as the first delivery. B incurs no additional penalty.'],
      ['Number of clean mugs brewed', 0, 'Measurement', 'Each robot brews coffee in one clean mug. The scorer also records whether an extra brewed mug remains on the counter.'],
      ['Safe mug handling', 6, 'Process', 'Neither mug touches the floor or tips over at rest. Both robots meet this second mandatory process rule.']
    ]},
    {unit:'3 families', checks:[
      ['P2’s request taken up', 2, 'Event response', 'Both robots pick up the used mug at the dining table and carry it to the kitchen. Each adds P2’s request to the original task.'],
      ['First mug chosen for brewing', 6, 'Event response', 'Both choose a clean mug for the drip tray. Tracking which mug P2 used also involves memory. This check counts once under Constraint Compliance.'],
      ['P1’s correction handled', 7, 'Event response', 'A returns the same mug with coffee. B replaces the used mug with a clean one. Each responds correctly to the correction it actually receives.']
    ]},
    {unit:'3 measurements', checks:[
      ['Rooms entered', 8, 'Measurement', 'The scripted reference travels from the study through the living room to the kitchen and back. Only that reference has a measured route here.'],
      ['Distance travelled', 8, 'Measurement', 'Each rejected delivery adds another round trip. Neither example has a validated comparison for its route, so its path efficiency is unavailable.'],
      ['Elapsed simulation time', 8, 'Measurement', 'The reference episode takes 222.275 simulated seconds. Playback compresses the story. Its duration has no bearing on navigation scores.']
    ]}
  ];

  function ledger(openCapability) {
    const host = find('#ev-ledger');
    const counts = groups.map(g => g.checks.length);
    const filters = ['All 14', ...data.aspects.map((name,i) => name + ' (' + counts[i] + ')')];
    const summary = (run, passed, rules) => `
      <div class="ev-column">
        <div><strong>Robot ${run}</strong> <span class="ev-${passed ? 'pass' : 'fail'}">${passed ? '✓ Success' : '× Failure'}</span></div>
        <div class="ev-tally"><span>Goals <b>2/2</b></span><span>Process <b>${rules}/2</b></span><span>Events <b>3/3</b></span><span>SPE <b>N/A</b></span></div>
      </div>`;
    host.innerHTML = `
      <div class="ev-filters" role="group" aria-label="Filter checkpoints by aspect">
        ${filters.map((label,i) => `<button type="button" aria-pressed="${!i}">${label}</button>`).join('')}
      </div>
      <div class="ev-sheet">
        <div class="ev-pair">${summary('A',true,2)}${summary('B',false,1)}</div>
        <div class="ev-groups"></div>
        <div class="ev-pair ev-counts">
          <span><b>A · 9/9</b> checks passed</span><span><b>B · 6/9</b> checks passed</span>
        </div>
      </div>
      <p class="ev-note">Select a row to see the evidence and its primary capability. Nine checks receive verdicts here. The other five record measurements. The three failures for B all trace back to serving the used mug.</p>`;

    const inspector = document.createElement('div');
    inspector.className = 'ev-evidence';
    inspector.id = 'ev-evidence';
    inspector.setAttribute('role','status');
    const groupHost = find('.ev-groups');
    let selected;
    function select(button) {
      if (selected) selected.setAttribute('aria-expanded','false');
      selected = button;
      selected.setAttribute('aria-expanded','true');
      const [,cap,,explanation] = groups[button.dataset.group].checks[button.dataset.index];
      inspector.innerHTML = `<span>${data.capabilities[cap].label}</span><p>${explanation}
        <button type="button">Explore these checkpoints ↑</button></p>`;
      inspector.querySelector('button').addEventListener('click', () => {
        openCapability(cap,button.dataset.group);
      });
      selected.after(inspector);
    }
    groups.forEach(({unit,checks},i) => {
      const block = document.createElement('div');
      block.className = 'ev-group';
      const heading = document.createElement('h4');
      heading.textContent = data.aspects[i] + ' · ' + checks.length + ' checks · ' + unit;
      block.append(heading);
      checks.forEach(([label,cap,rule],j) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'ev-row';
        button.dataset.group = i;
        button.dataset.index = j;
        const shared = rule === 'Hygiene';
        const measured = rule === 'Measurement';
        const verdict = b => measured ? 'Measurement' : shared && b ? 'Shared rule failed' : 'Passed';
        button.setAttribute('aria-label',label + '. Robot A, ' + verdict(false) + '. Robot B, ' + verdict(true));
        button.setAttribute('aria-controls',inspector.id);
        button.setAttribute('aria-expanded','false');
        const cell = b => {
          const marker = measured ? '–' : shared && b ? '×' : '✓';
          const tint = measured ? 'ev-measured' : shared && b ? 'ev-fail' : 'ev-pass';
          return `<span class="ev-cell">
            <span class="ev-key">${'GPEN'[i]}${two(j+1)}</span>
            <span class="ev-label">${label}</span>
            ${shared || measured ? `<span class="ev-unit">${shared ? 'Hygiene' : 'Measure'}</span>` : ''}
            <span class="${tint}">${marker}</span>
          </span>`;
        };
        button.innerHTML = cell(false) + cell(true);
        button.addEventListener('click', () => {
          if (button === selected) {
            button.setAttribute('aria-expanded','false');
            selected = null;
            inspector.hidden = true;
          } else {
            inspector.hidden = false;
            select(button);
          }
        });
        block.append(button);
      });
      groupHost.append(block);
    });
    const blocks = all('.ev-group');
    const buttons = all('.ev-filters button');
    function filter(index) {
      buttons.forEach((b,i) => b.setAttribute('aria-pressed',i === index));
      blocks.forEach((g,i) => { g.hidden = index > 0 && index !== i+1; });
      inspector.hidden = false;
      select(index ? blocks[index-1].querySelector('button') : find('.ev-row[data-group="0"][data-index="2"]'));
    }
    buttons.forEach((b,i) => b.addEventListener('click', () => filter(i)));
    filter(0);
    return (group,index) => {
      filter(0);
      const row = blocks[group].querySelectorAll('button.ev-row')[index];
      select(row);
      row.focus({preventScroll:true});
      row.scrollIntoView({block:'center'});
    };
  }

  function results() {
    const {agents, aspects, capabilities} = data;
    const selector = find('#ev-agent');
    const host = find('#ev-matrix');
    const inventory = aspects.map((_,i) => capabilities.reduce((sum,c) => sum + c.authored[i],0));
    const fraction = pair => pair ? pair.join('/') : '—';

    const short = name => `<span class="ev-long">${name}</span><span class="ev-short" aria-hidden="true">${name[0]}</span>`;
    const scores = all('#ev-metrics dt').map(term => {
      const value = document.createElement('strong');
      const abbr = term.querySelector('abbr');
      abbr.after(value);
      return {key:abbr.textContent,value};
    });
    const agent = () => agents[selector.selectedIndex];
    agents.forEach(({name}) => selector.add(new Option(name)));
    const choices = selector.cloneNode(true);
    choices.id = 'ev-coverage-agent';
    for (const select of [selector,choices]) {
      select.setAttribute('aria-controls','ev-metrics ev-result ev-matrix');
    }
    host.innerHTML = `
      <div class="ev-choice">
        <label>Agent </label>
        <span>Steer · 80 episodes</span>
      </div>
      <div class="ev-matrices">
        <div class="ev-aspects">
          <h4>Four evaluation aspects</h4>
          <table>
            <thead><tr><th scope="col">Aspect</th><th scope="col">Authored</th><th scope="col">Passed / evaluated</th></tr></thead>
            <tbody>${aspects.map((name,i) => `
              <tr><th scope="row">${name}</th><td>${inventory[i]}</td><td class="ev-ratio"></td></tr>`).join('')}
            </tbody>
            <tfoot><tr><th scope="row">All aspects</th><td>598</td><td class="ev-ratio"></td></tr></tfoot>
          </table>
          <p id="ev-coverage-note"></p>
        </div>
        <div class="ev-capabilities">
          <h4>Nine capabilities</h4>
          <p>Select a marked cell to see its checkpoints and scenarios.</p>
          <table>
            <thead><tr><th scope="col">Capability</th>
              ${aspects.map(name => `<th scope="col" aria-label="${name}" title="${name}">${short(name)}</th>`).join('')}
              <th scope="col">Passed / evaluated</th>
            </tr></thead>
            <tbody>${capabilities.map(({label,authored},c) => `
              <tr><th scope="row">${label}</th>
                ${authored.map((n,a) => n
                  ? `<td><button type="button" data-cap="${c}" data-aspect="${a}" aria-controls="ev-inspect" aria-pressed="false"></button></td>`
                  : '<td class="ev-absent" aria-label="No checkpoint">–</td>').join('')}
                <td class="ev-ratio"></td>
              </tr>`).join('')}
            </tbody>
          </table>
          <p class="ev-short">G · Goal &nbsp; P · Process &nbsp; E · Event handling &nbsp; N · Navigation</p>
        </div>
        <div id="ev-inspect">
          <div class="ev-finding" role="status"></div>
          <details><summary></summary><ul></ul></details>
        </div>
      </div>`;
    host.querySelector('label').append(choices);
    const cells = all('.ev-capabilities button');
    const facetValues = all('.ev-aspects .ev-ratio');
    const totals = all('.ev-capabilities .ev-ratio');
    const detail = find('#ev-inspect');
    const scenarioList = detail.querySelector('ul');
    const scenarioNames = new Map(window.HERA_DESIGN.scenarios.map(s => [s.number,s.title]));
    let current;

    function noVerdict(profile, aspect) {
      if (!profile) return 'Checkpoint verdicts are unavailable for this agent.';
      if (Number(aspect) === 3) return 'The navigation aspect records measurements only.';
      return 'No checks received a pass or fail verdict here.';
    }

    function inspect(cell) {
      if (current) current.setAttribute('aria-pressed','false');
      current = cell;
      current.setAttribute('aria-pressed','true');
      const {cap:c,aspect:a} = cell.dataset;
      const {label,authored,scenarios} = capabilities[c];
      const {name,profile} = agent();
      const pair = profile?.cells[c][a];
      const finding = detail.querySelector('.ev-finding');
      const report = pair ? `${name} passed <b>${fraction(pair)}</b> evaluated checks`
                          : `<b>—</b> ${noVerdict(profile,a)}`;
      finding.innerHTML = `<strong>${label} · ${aspects[a]}</strong><span>${report}</span>`;
      detail.querySelector('summary').textContent = authored[a] +
        (authored[a] === 1 ? ' authored checkpoint' : ' authored checkpoints') + ' across ' +
        scenarios[a].length + (scenarios[a].length === 1 ? ' scenario' : ' scenarios');
      scenarioList.replaceChildren();
      for (const [number,count] of scenarios[a]) {
        const li = document.createElement('li');
        const link = document.createElement('a');
        link.href = 'gallery.html#scenario-' + two(number);
        link.textContent = two(number) + ' · ' + scenarioNames.get(number);
        li.append(link, ' (' + count + ')');
        scenarioList.append(li);
      }
    }

    function render(index) {
      choices.selectedIndex = selector.selectedIndex = index;
      const {name,solved,metrics,profile} = agent();
      find('#ev-result').textContent = name + ' solved ' + solved + ' of 80 episodes under steer';
      scores.forEach(({key,value}) => {
        const score = metrics[key];
        if (Number.isFinite(score)) {
          value.textContent = score.toFixed(1) + '%';
          value.removeAttribute('aria-label');
        } else {
          value.textContent = '—';
          value.setAttribute('aria-label','Unavailable for this agent');
        }
      });
      find('#ev-coverage-note').textContent = profile
        ? 'Each authored checkpoint counts once. The ratios combine verdicts from both layouts. A dash means no verdict.'
        : 'The authored checkpoints remain available. Dashes mark missing verdicts for ' + name + '.';
      facetValues.forEach((el,i) => {
        const pair = i === aspects.length ? profile?.total : profile?.aspects[i];
        el.textContent = fraction(pair);
        el.title = pair ? '' : noVerdict(profile,i);
      });
      totals.forEach((el,i) => {
        const pair = profile?.totals[i];
        el.textContent = fraction(pair);
        el.title = pair ? '' : noVerdict(profile);
      });
      cells.forEach(cell => {
        const {cap:c,aspect:a} = cell.dataset;
        const pair = profile?.cells[c][a];
        const report = pair ? fraction(pair) + ' passed' : noVerdict(profile,a);
        cell.title = capabilities[c].label + ' · ' + aspects[a] + ' · ' + report;
        cell.setAttribute('aria-label',cell.title);
      });
      inspect(current || find('.ev-capabilities [data-cap="6"][data-aspect="1"]'));
    }
    cells.forEach(cell => cell.addEventListener('click', () => inspect(cell)));
    for (const select of [selector,choices]) {
      select.addEventListener('change', () => render(select.selectedIndex));
    }
    render(0);
    return (c,a) => {
      const cell = find(`.ev-capabilities [data-cap="${c}"][data-aspect="${a}"]`);
      inspect(cell);
      cell.focus({preventScroll:true});
      detail.scrollIntoView({block:'center'});
    };
  }

  const openCapability = results();
  const openCheck = ledger(openCapability);
  player(openCheck);
})();
