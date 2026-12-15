/* Scenario 29, layout A. Regenerate the embedded samples with evaluation/build_route.py. */
(() => {
  'use strict';
  const root = document.getElementById('evaluation-route');
  if (!root) return;

  // Begin recorded data
  const distance = 24.859, duration = 222.275;
  const rooms = {
    "Study": [[-9.685, 8.755], [-6.031, 8.755], [-6.031, 11.899], [-6.031, 13.098], [-9.685, 13.098]],
    "Living room": [[-5.791, 12.019], [-3.917, 12.019], [-3.917, 13.338], [1.699, 13.338], [1.699, 17.479], [-5.749, 17.479], [-9.685, 17.479], [-9.685, 13.338], [-5.791, 13.338]],
    "Kitchen": [[-5.869, 17.719], [-5.869, 20.041], [-9.685, 20.041], [-9.685, 17.719]],
  };
  // Seconds, x and y in metres, optional event and room.
  const samples = [
    [0, -6.785, 11.355, "P1 requests coffee", "Study"],
    [13.0417, -6.03, 12.5337],
    [13.8333, -5.7897, 12.7399],
    [26.425, -5.64, 13.758, "P2 asks to clear the mug", "Living room"],
    [34.0583, -5.9573, 14.3037],
    [43.6917, -6.4132, 15.3041],
    [51.25, -6.4134, 15.306],
    [61.275, -6.3958, 17.4791],
    [61.875, -6.3939, 17.7194],
    [66.075, -6.3877, 18.4767],
    [72.675, -7.211, 18.954, "Used mug in the sink", "Kitchen"],
    [77.875, -6.387, 18.4785],
    [90.1167, -8.2209, 18.0104],
    [98.9083, -8.2209, 18.01],
    [103.775, -8.4579, 18.0071],
    [110.3083, -8.458, 18.0065],
    [117.3917, -8.433, 17.9965],
    [121.8667, -8.835, 17.978, "Fresh coffee brewed", "Kitchen"],
    [126.1333, -8.4323, 17.996],
    [134.7417, -8.4623, 18.0589],
    [140.925, -8.4596, 18.0067],
    [172.0583, -7.6264, 17.7163],
    [172.6667, -7.5785, 17.4784],
    [197.7917, -5.7931, 12.7155],
    [198.475, -6.0338, 12.586],
    [216.475, -8.2822, 11.4371],
    [221.275, -8.407, 11.599, "P1 accepts the coffee", "Study"],
    [222.275, -8.3479, 11.5211, "Episode ends", "Study"],
  ];
  // End recorded data

  // Preserve equal scales along both axes. The simulator's Y axis points up.
  const project = ([x, y]) => [(x + 9.685) * 24 + 13, (20.041 - y) * 24 + 14];
  const positions = samples.map(([, x, y]) => project([x, y]));
  const events = samples.flatMap(([seconds, , , label, room], index) =>
    label ? [{seconds, label, room, index}] : []);
  const brew = events[3].index;
  const outward = positions.slice(0, brew + 1);
  const returning = positions.slice(brew);

  // Bends from the scripted plan guide the schematic line through the doorway.
  // Only recorded positions get dots. Distance comes from the simulator.
  outward.splice(3, 0, project([-5.545, 12.967]), project([-5.545, 13.567]));
  returning.splice(-5, 0, project([-5.545, 13.487]), project([-5.545, 12.847]));

  root.innerHTML = `
    <figure>
      <h4>Layout A · ${distance} m in ${duration} s</h4>
      <p>Choose an event to locate the robot. Times are in simulated seconds.</p>
      <div class="er-view">
        <svg viewBox="0 0 300 300" role="img" aria-label="The robot leaves the study, crosses the living room, visits the kitchen and returns through the living room to the study.">
          ${Object.entries(rooms).map(([room, vertices]) =>
            `<polygon data-room="${room}" points="${vertices.map(project).join(' ')}"/>`).join('')}
          <text x="19" y="34">Kitchen</text>
          <text x="153" y="121">Living room</text>
          <text x="24" y="257">Study</text>
          <polyline points="${outward.join(' ')}"/>
          <polyline points="${returning.join(' ')}" stroke-dasharray="6 4"/>
          ${positions.map(([x, y], i) =>
            `<circle cx="${x}" cy="${y}" r="${samples[i][3] ? 4.5 : 2.4}">
              <title>${samples[i][0]} s · ${samples[i][3] || 'Recorded position'}</title>
            </circle>`).join('')}
          <g class="er-cursor">
            <circle r="10" fill="none" stroke="currentColor" stroke-width="2"/>
            <circle r="4.5" fill="currentColor"/>
          </g>
        </svg>
        <div class="er-times" role="radiogroup" aria-label="Recorded events">
          ${events.map(({seconds, label, room}, i) => `
            <label>
              <input type="radio" name="route-event" value="${i}" ${i === 0 ? 'checked' : ''}
                aria-label="${seconds.toFixed(3)} seconds, ${label}, ${room}">
              <span>${seconds.toFixed(3)} s</span>${label}
            </label>`).join('')}
        </div>
      </div>
      <figcaption>
        <span>${samples.length} recorded positions</span>
        <span>Schematic lines, dashed on return</span>
      </figcaption>
    </figure>
    <div class="er-score">
      <h4>Success-weighted path efficiency</h4>
      <p>HERA compares routes in the same layout. A successful run earns 1.00 if it travels no farther than its reference.</p>
      <dl>
        <div>
          <dt>Scripted reference <strong>SPE 1.00</strong></dt>
          <dd>The first delivery succeeds. The robot travels ${distance} m, matching the reference distance.</dd>
        </div>
        <div>
          <dt>Robot A <span>SPE unavailable</span></dt>
          <dd>The robot goes back to fill the empty mug. The scorer has no measured reference for this longer route.</dd>
        </div>
        <div>
          <dt>Robot B <span>SPE unavailable</span></dt>
          <dd>The robot returns to replace the used mug. Its failed episode would score zero with a matching reference.</dd>
        </div>
      </dl>
    </div>`;

  const cursor = root.querySelector('.er-cursor');
  function locate() {
    const event = events[root.querySelector('input:checked').value];
    cursor.setAttribute('transform', `translate(${positions[event.index]})`);
    root.querySelectorAll('polygon').forEach(shape => {
      shape.classList.toggle('er-active', shape.dataset.room === event.room);
    });
  }
  root.addEventListener('change', locate);
  locate();
})();
