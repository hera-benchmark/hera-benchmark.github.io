(() => {
  'use strict';
  const get = selector => document.querySelector(selector);
  const catalog = get('#catalog'), viewer = get('#viewer'), stage = get('#film-stage');
  const pad = n => String(n).padStart(2, '0');
  const time = t => Math.floor(t / 60) + ':' + pad(Math.floor(t % 60)) + (t % 1 ? String(t % 1).slice(1) : '');
  const entries = window.HERA_FILMS.map(story => {
    const scene = window.HERA_SCENARIOS.find(s => s.number === story.number);
    const label = 'Scenario ' + pad(scene.number);
    const hash = '#scenario-' + pad(scene.number);
    const file = 'media/highlights/Scenario-' + pad(scene.number);
    const link = get('#card').content.firstElementChild.cloneNode(true);
    link.href = hash;
    link.querySelector('img').src = file + '-still.jpg';
    link.querySelector('.eyebrow').textContent = label;
    link.querySelector('.duration').textContent = time(story.duration);
    link.querySelector('h2').textContent = scene.title;
    link.querySelector('p').textContent = scene.summary;
    get('.cards').append(link);
    return {scene, story, label, hash, file, link};
  });

  // The catalog loads stills only. The selected film owns its media and tracker.
  function mount({scene, story, label, file}) {
    const {beats, chapters, clock} = story;
    const film = get('#player').content.firstElementChild.cloneNode(true);
    const video = film.querySelector('video');
    const error = film.querySelector('.review-error');
    film.setAttribute('aria-label', label + ' reference animation');
    film.querySelector('.review-transcript').href = file + '.txt';
    error.querySelector('a').href = file + '.mp4';
    video.setAttribute('aria-label', label + ', ' + scene.title + ', layout A');
    video.poster = file + '.jpg';
    // Local HTML cannot load sibling VTT files in some browsers.
    const local = location.protocol === 'file:';
    const trackFile = local ? URL.createObjectURL(new Blob([story.captions], {type:'text/vtt'})) : file + '.vtt';
    const trackNode = document.createElement('track');
    trackNode.kind = 'captions';
    trackNode.srclang = 'en';
    trackNode.label = 'English';
    trackNode.src = trackFile;
    video.append(trackNode);
    stage.append(film);
    const chapterBar = film.querySelector('.review-cues');
    const cues = chapters.map(({at, label}) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.time = at;
      const timestamp = document.createElement('span');
      timestamp.textContent = time(at);
      button.append(timestamp, ' ' + label);
      chapterBar.append(button);
      return button;
    });
    const mirror = film.querySelector('.review-mirror');
    const speaker = mirror.querySelector('.review-speaker');
    const caption = mirror.querySelector('.review-caption');
    const bubble = mirror.querySelector('.review-bubble');
    const groups = ['requests', 'state', 'implications'].map(key => ({
      key, list: mirror.querySelector('.review-' + key)
    }));
    function showRows(list, rows = [], rule) {
      list.parentElement.hidden = !rows.length;
      list.replaceChildren(...rows.map(([name, value], index) => {
        const row = document.createElement('div');
        const term = document.createElement('dt');
        const detail = document.createElement('dd');
        term.textContent = window.heraTitleCase(name);
        detail.textContent = value;
        row.append(term, detail);
        if (rule && index === 0) {
          const constraint = document.createElement('dd');
          constraint.className = 'review-rule';
          constraint.textContent = rule;
          row.append(constraint);
        }
        return row;
      }));
    }

    let currentBeat, currentCue, clockFrame;
    function updateClocks(t) {
      if(!currentBeat?.timers?.length) return;
      const cells = mirror.querySelectorAll('.review-state dd');
      currentBeat.timers.forEach((deadline,i)=>{
        const value = remainingTime(clock,deadline,t);
        if(cells[i].textContent !== value) cells[i].textContent = value;
        cells[i].classList.add('review-timer');
      });
    }
    function update() {
      const t = video.currentTime;
      let active;
      for (const cue of cues) {
        if (Number(cue.dataset.time) <= t) active = cue;
      }
      if (active !== currentCue) {
        currentCue?.removeAttribute('aria-current');
        active?.setAttribute('aria-current', 'time');
        currentCue = active;
      }
      let beat = beats[0];
      for (const next of beats) {
        if (next.at > t) break;
        beat = next;
      }
      if (currentBeat === beat) return updateClocks(t);
      currentBeat = beat;
      speaker.textContent = beat.speaker;
      caption.textContent = beat.text;
      bubble.textContent = beat.bubble || '';
      bubble.hidden = !beat.bubble;
      for (const {key, list} of groups) showRows(list, beat[key], key === 'requests' && beat.rule);
      groups[0].list.previousElementSibling.textContent = beat.progress ? 'Request List · ' + beat.progress : 'Request List';
      updateClocks(t);
    }
    // Timeupdate handles paused seeks. Match the rapidly advancing clocks to
    // displayed frames during playback, without rebuilding the caption panel.
    if(clock && video.requestVideoFrameCallback) {
      const tick=(_,frame)=>{
        updateClocks(frame.mediaTime);
        clockFrame=video.requestVideoFrameCallback(tick);
      };
      clockFrame=video.requestVideoFrameCallback(tick);
    }
    const track = video.textTracks[0];
    if (track && track.mode === 'disabled') track.mode = 'hidden';
    track?.addEventListener('cuechange', update);
    for (const event of ['loadedmetadata', 'timeupdate', 'seeking', 'seeked']) {
      video.addEventListener(event, update);
    }
    update();
    video.addEventListener('error', () => { error.hidden = false; });
    video.addEventListener('playing', () => { error.hidden = true; });
    for (const cue of cues) {
      cue.addEventListener('click', () => {
        video.currentTime = Number(cue.dataset.time);
        update();
        const bounds = video.getBoundingClientRect();
        if (bounds.top < get('.navigation').getBoundingClientRect().bottom || bounds.bottom > innerHeight) {
          video.scrollIntoView({block:'start'});
        }
        video.play().catch(e => {
          if (e.name !== 'AbortError') error.hidden = false;
        });
      });
    }
    video.src = file + '.mp4';
    return () => {
      if (clockFrame != null) video.cancelVideoFrameCallback(clockFrame);
      video.pause();
      video.removeAttribute('src');
      video.load();
      if (local) URL.revokeObjectURL(trackFile);
      stage.replaceChildren();
    };
  }

  let release, current;
  function route() {
    const index = entries.findIndex(entry => entry.hash === location.hash.toLowerCase());
    release?.();
    release = null;
    catalog.hidden = index >= 0;
    viewer.hidden = index < 0;
    if (index < 0) {
      document.title = 'Scenario Highlights · HERA';
      if (current) {
        current.link.focus({preventScroll:true});
        current.link.scrollIntoView({block:'center'});
        current = null;
      }
      return;
    }

    current = entries[index];
    const {scene, label, hash} = current;
    document.title = label + ' · ' + scene.title + ' · HERA';
    get('#scenario-label').textContent = label + ' · Reference Animation · Layout A';
    get('#position').textContent = (index + 1) + ' / ' + entries.length;
    get('#previous-case').href = entries[(index + entries.length - 1) % entries.length].hash;
    get('#next-case').href = entries[(index + 1) % entries.length].hash;
    get('#view-braid').href = 'gallery.html' + hash;
    get('#viewer .lead').textContent = scene.summary;
    get('#layout-info').textContent = scene.users + (scene.users === 1 ? ' user' : ' users') +
      ' · ' + scene.checkpoints + ' checkpoints · Room ' + scene.layouts[0];
    const title = get('#viewer h1');
    title.textContent = scene.title;
    release = mount(current);
    title.focus({preventScroll:true});
    window.scrollTo(0, 0);
  }

  // Do not change the selected movie when using skip or back-to-top links.
  for (const link of document.querySelectorAll('a[href="#top"],a[href="#main"]')) {
    link.addEventListener('click', event => {
      event.preventDefault();
      get(current ? '#viewer h1' : '#catalog h1').focus({preventScroll:true});
      window.scrollTo(0, 0);
    });
  }
  window.addEventListener('hashchange', route);
  window.addEventListener('pagehide', () => stage.querySelector('video')?.pause());
  route();
})();
