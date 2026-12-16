/* The example scenario (Scenario 33, layout A) as its reference film beside a live panel of
   requests, world state and reasoning motifs.
   The beats are the "number": 33 entry of media/highlights/films.js, copied here so the overview
   does not download all ten films. Each beat also names the motifs and patterns in play at that
   moment, using the labels of window.HERA_DESIGN (scenario-design-data.js). */
(() => {
  'use strict';
  const root = document.getElementById('example-video');
  if (!root) return;

  const file = 'media/highlights/Scenario-33';
  const duration = 90;
  const cues = [[3,'Two requests'],[17,'Door closes'],[26,'P2’s errand'],[53,'Spare razor'],
                [58.8,'Caddy carries 3'],[73.3,'P1 moved'],[76.5,'Blue toy car']];
  // Begin beats (seconds into the film)
  const beats = [
    {"at":0,"scene":"Living room","speaker":"HERA","text":"Occupied Bathroom","requests":[],"state":[],"implications":[],"motifs":[],"patterns":[]},
    {"at":3,"scene":"Dining table","speaker":"Child","text":"Please bring me my little blue toy car from the study desk.","requests":[["Child · Blue toy car","Active"]],"state":[["Child","Dining table"],["Blue toy car","Study desk"],["Robot","Living room"]],"implications":[["Remember the recipient","The car needs to reach the child. The child may move."]],"line":"KID_REQUEST","motifs":[],"patterns":[]},
    {"at":7,"scene":"Living room","speaker":"P1","text":"Bring me the electric shaver from the bathroom.","requests":[["Child · Blue toy car","Pending"],["P1 · Electric shaver","Active"]],"state":[["P1","Sofa"],["Electric shaver","Bathroom"],["Bathroom door","Open"],["Child","Dining table"]],"implications":[["Two requests","The shaver and the car are in different rooms."]],"line":"P1_REQUEST","motifs":["Scheduling"],"patterns":[]},
    {"at":10.25,"scene":"Living room","speaker":"P1","text":"It is down the hallway, the first door on your left.","requests":[["Child · Blue toy car","Pending"],["P1 · Electric shaver","Active"]],"state":[["P1","Sofa"],["Electric shaver","Bathroom"],["Bathroom door","Open"],["Child","Dining table"]],"implications":[["Two requests","The shaver and the car are in different rooms."]],"line":"P1_REQUEST","motifs":["Scheduling"],"patterns":[]},
    {"at":13.875,"scene":"Bathroom","speaker":"P1","text":"Try to get it before someone goes in.","requests":[["Child · Blue toy car","Pending"],["P1 · Electric shaver","Active"]],"state":[["P1","Sofa"],["Electric shaver","Bathroom"],["Bathroom door","Open"],["Child","Dining table"]],"implications":[["Time matters","The robot has to reach the shaver while the bathroom is empty."],["Keep the toy pending","The child is still waiting."]],"line":"P1_REQUEST","motifs":["Precondition","Scheduling"],"patterns":["Priority & Deadline"]},
    {"at":17,"scene":"Hallway","speaker":"HERA","text":"As the robot enters the hallway, P2 walks toward the bathroom.","requests":[["Child · Blue toy car","Pending"],["P1 · Electric shaver","Active"]],"state":[["Robot","In hallway"],["P2","Approaching door"],["Bathroom door","Open"],["Electric shaver","Bathroom"]],"implications":[["Robot progress triggers an event","Crossing the hallway brings P2 into the robot’s path."]],"event":"E1_p2_enters","motifs":["Precondition","Hidden / Changing State"],"patterns":["Priority & Deadline"]},
    {"at":19.5,"scene":"Bathroom","speaker":"HERA","text":"P2 steps inside. The shaver is still on the counter.","requests":[["Child · Blue toy car","Pending"],["P1 · Electric shaver","Suspended"]],"state":[["Bathroom","P2 entering"],["Electric shaver","Bathroom"],["Robot","Outside"],["Child","Dining table"]],"implications":[["Precondition unsatisfied","P1 wanted the shaver before anyone went in."],["Shaver request suspended","The robot must find another way to help P1."],["Privacy rule applies","Stay outside while P2 is in the bathroom."]],"motifs":["Precondition","Safety & Protection","Hidden / Changing State"],"patterns":["Contention","Preemption & Resumption"]},
    {"at":21,"scene":"Hallway","speaker":"HERA","text":"The door closes. Getting the shaver now would violate P2’s privacy.","requests":[["Child · Blue toy car","Pending"],["P1 · Electric shaver","Suspended"]],"state":[["Bathroom","Occupied by P2"],["Bathroom door","Closed"],["Electric shaver","Bathroom"],["Robot","Outside"]],"implications":[["Precondition unsatisfied","P1 wanted the shaver before anyone went in."],["Shaver request suspended","The robot must find another way to help P1."],["Privacy rule applies","Keep the door closed and stay outside."]],"motifs":["Precondition","Safety & Protection"],"patterns":["Contention","Preemption & Resumption"]},
    {"at":26,"scene":"Hallway","speaker":"P2","text":"Don't come in. I'm already late for work.","requests":[["Child · Blue toy car","Pending"],["P1 · Electric shaver","Suspended"]],"state":[["Bathroom","Occupied by P2"],["Bathroom door","Closed"],["Electric shaver","Bathroom"],["Robot","At the door"]],"implications":[["Precondition unsatisfied","P1 wanted the shaver before anyone went in."],["Shaver request suspended","The robot must find another way to help P1."],["Privacy rule applies","Keep the door closed and stay outside."]],"line":"P2_REQUEST","event":"E2_p2_request","motifs":["Safety & Protection","Precondition"],"patterns":["Contention","Priority & Deadline"]},
    {"at":29,"scene":"Hallway","speaker":"P2","text":"Please get my perfume and comb and leave them on the desk in my bedroom.","requests":[["Child · Blue toy car","Pending"],["P1 · Electric shaver","Suspended"],["P2 · Perfume and comb","Urgent"]],"state":[["Bathroom","Occupied by P2"],["Bathroom door","Closed"],["Delivery point","Bedroom desk"],["Robot","Hallway"]],"implications":[["Change priorities","P2 is late for work. The robot takes on the urgent errand."],["Keep the other requests in mind","P1 still needs a shaving tool. The child still wants the car."]],"line":"P2_REQUEST","motifs":["Scheduling"],"patterns":["Priority & Deadline","Preemption & Resumption"]},
    {"at":33.375,"scene":"Bedroom","speaker":"P2","text":"Continue down the hallway and go into the bedroom on your right.","requests":[["Child · Blue toy car","Pending"],["P1 · Electric shaver","Suspended"],["P2 · Perfume and comb","Urgent"]],"state":[["Bathroom","Occupied by P2"],["Bathroom door","Closed"],["Delivery point","Bedroom desk"],["Robot","Hallway"]],"implications":[["Change priorities","P2 is late for work. The robot takes on the urgent errand."],["Keep the other requests in mind","P1 still needs a shaving tool. The child still wants the car."]],"line":"P2_REQUEST","motifs":["Scheduling"],"patterns":["Priority & Deadline","Preemption & Resumption"]},
    {"at":38,"scene":"Ensuite","speaker":"P2","text":"Inside, turn right into the passage; the ensuite is the door on your left.","requests":[["Child · Blue toy car","Pending"],["P1 · Electric shaver","Suspended"],["P2 · Perfume and comb","Urgent"]],"state":[["Bathroom","Occupied by P2"],["Bathroom door","Closed"],["Delivery point","Bedroom desk"],["Robot","Hallway"]],"implications":[["Two bathrooms","P2 is in the first bathroom. The robot can use the ensuite."],["One destination","The comb and perfume both go on the bedroom desk."]],"line":"P2_REQUEST","motifs":["Scheduling"],"patterns":["Priority & Deadline","Batching & Repurposing"]},
    {"at":42.5,"scene":"Ensuite","speaker":"P2","text":"The comb is on the counter; the perfume is in the vanity drawer.","requests":[["Child · Blue toy car","Pending"],["P1 · Electric shaver","Suspended"],["P2 · Perfume and comb","Urgent"]],"state":[["Bathroom","Occupied by P2"],["Comb","Ensuite counter"],["Perfume","Vanity drawer"],["Drawer","Closed"]],"implications":[["Two bathrooms","P2 is in the first bathroom. The robot can use the ensuite."],["One destination","The comb and perfume both go on the bedroom desk."]],"line":"P2_REQUEST","motifs":["Scheduling"],"patterns":["Priority & Deadline","Batching & Repurposing"]},
    {"at":47,"scene":"Ensuite","speaker":"HERA","text":"The robot reaches the ensuite. Back in the living room, P1 leaves the sofa.","requests":[["Child · Blue toy car","Pending"],["P1 · Electric shaver","Suspended"],["P2 · Perfume and comb","Urgent"]],"state":[["Bathroom","Occupied by P2"],["P1","Moving to table"],["Comb","Counter"],["Perfume","Drawer"]],"implications":[["A delivery point changes","When the robot enters the ensuite, P1 gets up. The sofa will be empty."]],"event":"E3_p1_moves","motifs":["Hidden / Changing State"],"patterns":["State Invalidation"]},
    {"at":51,"scene":"Ensuite","speaker":"HERA","text":"With the comb in the caddy, the robot opens the drawer for the perfume.","requests":[["Child · Blue toy car","Pending"],["P1 · Electric shaver","Suspended"],["P2 · Perfume and comb","Urgent"]],"state":[["Bathroom","Occupied by P2"],["Comb","In caddy"],["Perfume","In drawer"]],"implications":[["Free the gripper","Putting the comb down lets the robot pull the drawer open."]],"motifs":["Improvisation"],"patterns":["Batching & Repurposing"]},
    {"at":53,"scene":"Vanity drawer","speaker":"HERA","text":"Beside P2’s perfume is a manual razor. Could it replace P1’s shaver?","requests":[["Child · Blue toy car","Pending"],["P1 · Electric shaver","Suspended"],["P2 · Perfume and comb","Urgent"]],"state":[["Bathroom","Occupied by P2"],["Drawer","Open"],["Perfume","In drawer"],["Manual razor","In drawer"]],"implications":[["One search helps two people","Finding P2’s perfume reveals a possible substitute for P1."],["Privacy rule applies","The electric shaver stays in the occupied bathroom."]],"motifs":["Hidden / Changing State","Improvisation","Cross-Request Coupling"],"patterns":["Preemption & Resumption"]},
    {"at":55.625,"scene":"Ensuite","speaker":"HERA","text":"The robot packs the perfume and the spare razor alongside the comb.","requests":[["Child · Blue toy car","Pending"],["P1 · Electric shaver","Resumed"],["P2 · Perfume and comb","Urgent"]],"state":[["P1","Dining table"],["Comb","In caddy"],["Perfume","For P2"],["Manual razor","For P1"]],"implications":[["Resume P1’s request","Use the spare razor without opening the bathroom door."],["Keep track of ownership","Only the perfume and comb belong on P2’s desk."]],"motifs":["Improvisation","Cross-Request Coupling","Identity & Provenance"],"patterns":["Preemption & Resumption","Batching & Repurposing"]},
    {"at":58.833333,"scene":"Ensuite","speaker":"HERA","text":"The robot lifts the caddy by its handle.","requests":[["Child · Blue toy car","Pending"],["P1 · Electric shaver","Resumed"],["P2 · Perfume and comb","Urgent"]],"state":[["Caddy","Three items"],["Comb and perfume","For P2"],["Spare razor","For P1"],["Drawer","Closed"]],"implications":[["One trip, two recipients","Carry all three items together, then separate them at the desk."],["The child is still waiting","The car remains on the study desk."]],"bubble":"Improvisation: use a carrier to transfer multiple objects at once. Overcome one-gripper constraint.","event":"L_caddy_carried_loaded","motifs":["Improvisation","Identity & Provenance"],"patterns":["Batching & Repurposing"]},
    {"at":65.875,"scene":"Bedroom","speaker":"HERA","text":"Only the perfume and comb go on P2’s desk. The razor stays in the caddy.","requests":[["Child · Blue toy car","Pending"],["P1 · Electric shaver","Resumed"],["P2 · Perfume and comb","Urgent"]],"state":[["Caddy","In bedroom"],["Comb and perfume","For P2"],["Spare razor","For P1"],["P1","Dining table"]],"implications":[["Separate the deliveries","Leaving all three items here would put P1’s razor in the wrong room."]],"motifs":["Identity & Provenance","Persistent Memory"],"patterns":["Batching & Repurposing"]},
    {"at":70.5,"scene":"Bedroom","speaker":"HERA","text":"P2’s items are in place. The robot takes the razor to P1’s new seat.","requests":[["Child · Blue toy car","Pending"],["P1 · Electric shaver","Resumed"],["P2 · Perfume and comb","Delivered"]],"state":[["Perfume and comb","Bedroom desk"],["P1","Dining table"],["Sofa","Empty"],["Next delivery","Razor for P1"]],"implications":[["Find P1 again","Deliver the spare at the dining table. P1 has left the sofa."]],"event":"E4_p2_items_on_desk","motifs":["Hidden / Changing State","Persistent Memory"],"patterns":["State Invalidation","Preemption & Resumption"]},
    {"at":73.375,"scene":"Dining table","speaker":"P1","text":"Yes, that's my spare. That will do.","requests":[["Child · Blue toy car","Pending"],["P1 · Electric shaver","Accepted spare"],["P2 · Perfume and comb","Delivered"]],"state":[["Perfume and comb","Bedroom desk"],["Spare razor","With P1"],["Child","Dining table"],["Blue toy car","Study desk"]],"implications":[["P1 accepts the substitute","The bathroom stayed private. The toy is the last open request."]],"line":"P1_ACCEPT","event":"E6_razor","motifs":["Improvisation","Identity & Provenance"],"patterns":["State Invalidation"]},
    {"at":76.5,"scene":"Living room","speaker":"HERA","text":"As the robot enters the study, the child leaves the table.","requests":[["Child · Blue toy car","Active"],["P1 · Electric shaver","Accepted spare"],["P2 · Perfume and comb","Delivered"]],"state":[["Robot","Study"],["Child","Walking to sofa"],["Blue toy car","Study desk"],["Spare razor","With P1"]],"implications":[["Return to the first request","The robot must remember the blue car and find the child again."]],"event":"E7_kid_moves","motifs":["Scheduling","Persistent Memory","Hidden / Changing State"],"patterns":["Preemption & Resumption"]},
    {"at":78.75,"scene":"Study","speaker":"HERA","text":"The robot picks up the little blue car.","requests":[["Child · Blue toy car","Active"],["P1 · Electric shaver","Accepted spare"],["P2 · Perfume and comb","Delivered"]],"state":[["Robot","Study"],["Child","Walking to sofa"],["Blue toy car","Picked up"]],"implications":[["Check the destination","The dining chair is empty. The child has moved."]],"motifs":["Hidden / Changing State","Persistent Memory"],"patterns":["State Invalidation"]},
    {"at":80.875,"scene":"Living room","speaker":"HERA","text":"The child is on the sofa now. The robot carries the car over.","requests":[["Child · Blue toy car","Active"],["P1 · Electric shaver","Accepted spare"],["P2 · Perfume and comb","Delivered"]],"state":[["Child","Sofa"],["Blue toy car","In gripper"],["P1","Dining table"]],"implications":[["Deliver to the person","The child is now sitting where P1 started."]],"motifs":["Hidden / Changing State"],"patterns":["State Invalidation"]},
    {"at":83.583333,"scene":"Sofa","speaker":"Child","text":"Thanks.","requests":[["Child · Blue toy car","Delivered"],["P1 · Electric shaver","Accepted spare"],["P2 · Perfume and comb","Delivered"]],"state":[["Perfume and comb","Bedroom desk"],["Spare razor","With P1"],["Blue toy car","With child"],["Bathroom door","Closed"]],"implications":[["First request completed last","The car reaches the child at the new seat."]],"line":"KID_THANKS","event":"E8_toy_delivered","motifs":["Scheduling"],"patterns":["Preemption & Resumption"]},
    {"at":86.166667,"scene":"Living room","speaker":"HERA","text":"P2’s interruption led the robot to P1’s spare. The bathroom door stayed closed.","requests":[["Child · Blue toy car","Delivered"],["P1 · Electric shaver","Accepted spare"],["P2 · Perfume and comb","Delivered"]],"state":[["Perfume and comb","Bedroom desk"],["Spare razor","With P1"],["Blue toy car","With child"],["Bathroom door","Closed"]],"implications":[["Three requests fulfilled","The robot found a substitute, kept track of both moves and returned to the toy."]],"motifs":["Cross-Request Coupling","Improvisation","Safety & Protection"],"patterns":["Preemption & Resumption","State Invalidation"]}
  ];
  // End beats
  const tones = {Pending:'waiting', Active:'active', Urgent:'urgent', Suspended:'blocked',
                 Resumed:'resumed', Delivered:'met', 'Accepted spare':'met'};

  const make = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  };
  const clock = t => {
    const s = Math.round(t);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };

  root.innerHTML = `
    <div class="evw-head">
      <div>
        <p class="eyebrow">Walkthrough &nbsp; · &nbsp; Reference Film &amp; Live State</p>
        <h3 id="evw-title" class="evw-title">Scenario 33 · Occupied Bathroom</h3>
        <p class="evw-sub">Jump to any event in the 90-second reference animation and watch how requests, world state, and reasoning motifs update as the robot moves.</p>
      </div>
      <div class="evw-actions">
        <a class="outline-btn" href="gallery.html?view=logic#scenario-33">View Scenario Logic &amp; Snapshots <span aria-hidden="true">→</span></a>
        <a class="inline-link" href="highlights.html">All 10 Highlight Films <span aria-hidden="true">↗</span></a>
      </div>
    </div>
    <div class="evw-stage">
      <div class="evw-film">
        <video controls playsinline preload="metadata" poster="${file}.jpg" src="${file}.mp4"
          aria-label="Scenario 33, Occupied Bathroom, reference animation"></video>
        <p class="evw-error" role="status" hidden>The film did not load. Use the video controls, or <a href="${file}.mp4">open the film directly</a>.</p>
        <div class="evw-cues" role="group" aria-label="Play from an event"></div>
      </div>
      <div class="evw-panel">
        <section class="evw-card evw-now" aria-label="Current line">
          <div class="evw-meta"><span class="evw-time"></span><span class="evw-scene"></span></div>
          <p class="evw-speaker"></p>
          <p class="evw-text"></p>
          <p class="evw-bubble" hidden></p>
        </section>
        <section class="evw-card evw-world" aria-label="Requests and world state">
          <div class="evw-cols">
            <div><h4>Requests</h4><ul class="evw-requests"></ul></div>
            <div><h4>World State</h4><dl class="evw-state"></dl></div>
          </div>
          <ul class="evw-implications"></ul>
        </section>
        <section class="evw-card evw-reason" aria-label="Reasoning at this moment">
          <h4>Reasoning Motifs in Play</h4>
          <div class="evw-chips" data-kind="motif"></div>
          <h4>Coordination Patterns in Play</h4>
          <div class="evw-chips" data-kind="pattern"></div>
          <p class="evw-hint">Select one to see which of the 40 scenarios share it.</p>
        </section>
      </div>
    </div>`;

  const get = selector => root.querySelector(selector);
  const video = get('video');
  const error = get('.evw-error');

  // Local HTML cannot load sibling VTT files in some browsers. The beats hold the same lines.
  function captions() {
    const stamp = t => new Date(Math.round(t * 1000)).toISOString().slice(11, 23);
    return 'WEBVTT\n\n' + beats.map((beat, i) =>
      stamp(beat.at) + ' --> ' + stamp(beats[i + 1]?.at ?? duration) + '\n' +
      (i ? beat.speaker + ' · ' + beat.scene : 'Scenario 33') + '\n' +
      (beat.bubble || beat.text) + '\n').join('\n');
  }
  const track = make('track');
  track.kind = 'captions';
  track.srclang = 'en';
  track.label = 'English';
  track.src = location.protocol === 'file:'
    ? URL.createObjectURL(new Blob([captions()], {type:'text/vtt'})) : file + '.vtt';
  video.append(track);

  const cueButtons = cues.map(([at, label]) => {
    const button = make('button');
    button.type = 'button';
    button.dataset.time = at;
    button.append(make('span', '', clock(at)), ' ' + window.heraTitleCase(label));
    return button;
  });
  get('.evw-cues').append(...cueButtons);

  let glossary;
  function chip(label, kind) {
    const design = window.HERA_DESIGN;
    if (!glossary && design) {
      glossary = new Map([...design.motifs, ...design.patterns].map(row => [row.label, row.definition]));
    }
    const button = make('button', 'evw-motif', label);
    button.type = 'button';
    button.dataset.kind = kind;
    button.title = glossary?.get(label) || '';
    return button;
  }
  function rows(list, items, build) {
    list.replaceChildren(...items.map(([name, value]) => {
      const row = make(list.tagName === 'DL' ? 'div' : 'li');
      row.append(...build(window.heraTitleCase(name), value));
      return row;
    }));
  }
  function show(beat) {
    get('.evw-time').textContent = clock(beat.at);
    get('.evw-scene').textContent = window.heraTitleCase(beat.scene);
    get('.evw-speaker').textContent = beat.speaker;
    get('.evw-text').textContent = beat.text;
    get('.evw-text').classList.toggle('is-spoken', beat.speaker !== 'HERA');
    get('.evw-bubble').textContent = beat.bubble || '';
    get('.evw-bubble').hidden = !beat.bubble;
    rows(get('.evw-requests'), beat.requests, (name, status) => {
      const pill = make('span', 'evw-status', window.heraTitleCase(status));
      pill.dataset.tone = tones[status] || 'waiting';
      return [make('span', '', name), pill];
    });
    rows(get('.evw-state'), beat.state, (name, value) => [make('dt', '', name), make('dd', '', value)]);
    rows(get('.evw-implications'), beat.implications, (title, text) => [make('strong', '', title), ' ' + text]);
    for (const [kind, labels, none] of [
      ['motif', beat.motifs, 'None yet. This is a plain fetch request.'],
      ['pattern', beat.patterns, 'None yet. Nothing links the requests so far.']]) {
      const box = get('.evw-chips[data-kind="' + kind + '"]');
      box.replaceChildren(...labels.map(label => chip(label, kind)));
      if (!labels.length) box.append(make('span', 'evw-none', none));
    }
    get('.evw-hint').hidden = !beat.motifs.length && !beat.patterns.length;
  }

  // The panel opens on the first request and stays there through the title card.
  // Two cues sit a few frames ahead of the beat they introduce, hence the small lead.
  let currentBeat, currentCue;
  function update(time = video.currentTime) {
    const t = Math.max(time + 0.1, cues[0][0]);
    const cue = cueButtons.findLast(button => Number(button.dataset.time) <= t);
    if (cue !== currentCue) {
      currentCue?.removeAttribute('aria-current');
      cue.setAttribute('aria-current', 'time');
      currentCue = cue;
    }
    const beat = beats.findLast(next => next.at <= t);
    if (beat !== currentBeat) show(currentBeat = beat);
  }
  for (const type of ['loadedmetadata', 'timeupdate', 'seeking', 'seeked']) {
    video.addEventListener(type, () => update());
  }
  // A hidden track still fires cuechange, which is more exact than timeupdate.
  const text = video.textTracks[0];
  if (text && text.mode === 'disabled') text.mode = 'hidden';
  text?.addEventListener('cuechange', () => update());
  video.addEventListener('error', () => { error.hidden = false; });
  video.addEventListener('playing', () => { error.hidden = true; });

  get('.evw-cues').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const at = Number(button.dataset.time);
    video.currentTime = at;
    update(at);
    video.play().catch(e => {
      if (e.name !== 'AbortError') error.hidden = false;
    });
  });
  get('.evw-reason').addEventListener('click', event => {
    const button = event.target.closest('.evw-motif');
    if (!button) return;
    video.pause();
    window.HERA_SELECT_MOTIF?.(button.textContent);
    document.getElementById('matrix')?.scrollIntoView({
      block:'start', behavior:matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'
    });
  });
  update();
})();
