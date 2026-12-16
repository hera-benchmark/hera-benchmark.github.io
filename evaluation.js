(() => {
  'use strict';
  const root = document.getElementById('evaluation');
  const find = selector => root.querySelector(selector);
  const all = selector => Array.from(root.querySelectorAll(selector));
  const data = window.HERA_EVALUATION;
  const two = n => String(n).padStart(2, '0');

  const {agents, capabilities} = data;
  const aspects = data.aspects.map(name => name.replace(/\b[a-z]/g, letter => letter.toUpperCase()));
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
      <span>Steer · 80 Episodes</span>
    </div>
    <div class="ev-matrices">
      <div class="ev-aspects">
        <h4>Four Evaluation Aspects</h4>
        <table>
          <thead><tr><th scope="col">Aspect</th><th scope="col">Authored</th><th scope="col">Passed / Evaluated</th></tr></thead>
          <tbody>${aspects.map((name,i) => `
            <tr><th scope="row">${name}</th><td>${inventory[i]}</td><td class="ev-ratio"></td></tr>`).join('')}
          </tbody>
          <tfoot><tr><th scope="row">All Aspects</th><td>598</td><td class="ev-ratio"></td></tr></tfoot>
        </table>
        <p id="ev-coverage-note"></p>
      </div>
      <div class="ev-capabilities">
        <h4>Nine Capabilities</h4>
        <p>Select a marked cell to see its checkpoints and scenarios.</p>
        <table>
          <thead><tr><th scope="col">Capability</th>
            ${aspects.map(name => `<th scope="col" aria-label="${name}" title="${name}">${short(name)}</th>`).join('')}
            <th scope="col">Passed / Evaluated</th>
          </tr></thead>
          <tbody>${capabilities.map(({label,authored},c) => `
            <tr><th scope="row">${label}</th>
              ${authored.map((n,a) => n
                ? `<td><button type="button" data-cap="${c}" data-aspect="${a}" aria-controls="ev-inspect" aria-pressed="false"></button></td>`
                : '<td class="ev-absent" aria-label="No Checkpoint">–</td>').join('')}
              <td class="ev-ratio"></td>
            </tr>`).join('')}
          </tbody>
        </table>
        <p class="ev-short">G · Goal &nbsp; P · Process &nbsp; E · Event Handling &nbsp; N · Navigation</p>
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

  function noVerdict(profile) {
    if (!profile) return 'Checkpoint verdicts are unavailable for this agent.';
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
                        : `<b>—</b> ${noVerdict(profile)}`;
    finding.innerHTML = `<strong>${label} · ${aspects[a]}</strong><span>${report}</span>`;
    detail.querySelector('summary').textContent = authored[a] +
      (authored[a] === 1 ? ' Authored Checkpoint' : ' Authored Checkpoints') + ' Across ' +
      scenarios[a].length + (scenarios[a].length === 1 ? ' Scenario' : ' Scenarios');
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
      el.title = pair ? '' : noVerdict(profile);
    });
    totals.forEach((el,i) => {
      const pair = profile?.totals[i];
      el.textContent = fraction(pair);
      el.title = pair ? '' : noVerdict(profile);
    });
    cells.forEach(cell => {
      const {cap:c,aspect:a} = cell.dataset;
      const pair = profile?.cells[c][a];
      const report = pair ? fraction(pair) + ' passed' : noVerdict(profile);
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
})();
