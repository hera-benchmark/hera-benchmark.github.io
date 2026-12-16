(() => {
  'use strict';
  const pad = n => String(n).padStart(2, '0');
  const stamp = s => pad(Math.floor(s/60)) + ':' + pad(s%60);
  const make = (tag, cls, text) => {
    const el = document.createElement(tag);
    el.className = cls;
    if (text) el.textContent = text;
    return el;
  };

  // Route the sequence and one highlighted connection around the actual grid.
  // A long connection runs outside intervening rows, including on small screens.
  function drawBraid(stage, cards, labels, from, to) {
    const svg = stage.querySelector('svg');
    const bounds = stage.getBoundingClientRect();
    const width = bounds.width;
    if (!width) return;
    const boxes = cards.map(card => {
      const frame = card.firstElementChild.getBoundingClientRect();
      const top = frame.top - bounds.top, left = frame.left - bounds.left;
      return {top, left, right:left+frame.width, x:left+frame.width/2,
        y:top+frame.height/2, bottom:card.getBoundingClientRect().bottom-bounds.top};
    });
    svg.setAttribute('viewBox', [0, 0, width, bounds.height].join(' '));
    let paths = '<defs>';
    for (const [type,color] of [['flow','#918b98'],['link','#e0915e']]) {
      paths += '<marker id="arrow-'+type+'" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">'+
        '<path d="M1 1L8 5L1 9" fill="none" stroke="'+color+'" stroke-width="1.6"/></marker>';
    }
    paths += '</defs>';
    const position = (label,x,y) => {
      label.style.left = x+'px';
      label.style.top = y+'px';
    };
    for (let i=1; i<boxes.length; i++) {
      const a=boxes[i-1], b=boxes[i], label=labels[i-1];
      const same = a.top===b.top;
      let d;
      if (same) {
        d = 'M'+(a.right+3)+' '+a.y+' H'+(b.left-4);
        position(label, (a.right+b.left)/2, a.y-17);
      } else {
        const y=a.bottom+22;
        d = 'M'+a.x+' '+(a.bottom+2)+' V'+(y-10)+' Q'+a.x+' '+y+' '+(a.x-10)+' '+y+
          ' H'+(b.x+10)+' Q'+b.x+' '+y+' '+b.x+' '+(y+10)+' V'+(b.top-6);
        position(label, width*.6, y);
      }
      label.classList.toggle('in-row',same);
      paths += '<path d="'+d+'" fill="none" stroke="#918b98" stroke-width="1.3" '+
        (same?'':'stroke-dasharray="4 4" ')+'marker-end="url(#arrow-flow)"/>';
    }

    const a=boxes[from-1], b=boxes[to-1], y=b.top-30;
    const x1=a.x+(a.right-a.left)*.12, x2=b.x+(b.right-b.left)*.12;
    let d, center=(x1+x2)/2;
    if (a.top===b.top) {
      d='M'+x1+' '+(a.top-1)+' V'+y+' H'+x2;
    } else if (b.top-a.bottom < 120) {
      d='M'+x1+' '+(a.bottom+2)+' V'+y+' H'+x2;
    } else {
      const edge = center < width/2 ? -7 : width+7;
      d='M'+x1+' '+(a.bottom+2)+' V'+(a.bottom+52)+' H'+edge+' V'+y+' H'+x2;
      center=(edge+x2)/2;
    }
    d+=' V'+(b.top-6);
    paths += '<path d="'+d+'" stroke="#d47f4f" stroke-width="2" fill="none" stroke-linejoin="round" marker-end="url(#arrow-link)"/>'+
      '<path class="memory-pulse" d="'+d+'" stroke="#ffc992" stroke-dasharray="4 14" stroke-width="2" fill="none"/>';
    const highlight=labels.at(-1);
    const margin=highlight.offsetWidth/2+1;
    position(highlight, Math.max(margin,Math.min(center,width-margin)), y);
    svg.innerHTML = paths;
  }

  // options.logic opens the scenario logic first; options.onView hears each switch the reader makes.
  window.mountStoryboard = (root, scene, options = {}) => {
    const $ = id => root.querySelector('#'+id);
    const {from,to} = scene;
    const heading = window.heraTitleCase;
    const shots = scene.shots.map(shot => ({...shot, title:heading(shot.title), short:heading(shot.short)}));
    const count = shots.length;
    const controller = new AbortController();
    const on = (el,event,fn) => el.addEventListener(event,fn,{signal:controller.signal});
    const click = (id,fn) => on($(id),'click',fn);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const reveal = (el,block='nearest') => el.scrollIntoView({block,behavior:reduced.matches?'instant':'smooth'});
    const strip=$('filmstrip'), grid=$('braidGrid'), stage=$('braidStage');
    const evidence=$('evidencePanel'), logic=$('logic');
    const linked = n => n===from || n===to;
    const other = n => n===from ? to : from;
    const url = (n,small) => 'media/gallery/'+pad(scene.number)+'/'+pad(n)+(small?'-sm':'')+'.webp';
    const photo = (img,n,small=false) => {
      img.alt = small ? '' : shots[n-1].alt;
      const src=url(n,small);
      if (img.getAttribute('src')!==src) img.src=src;
    };
    let current=1, timer=null, focus=false;
    const thumbs=[], cards=[], labels=[];
    strip.style.setProperty('--count',count);
    strip.style.setProperty('--narrow',count<=6 || count===9 ? 3 : 4);
    // Stack invisible captions in a single grid cell so controls stay in place.
    const space = $('stageCaption').parentElement;
    space.replaceChildren($('stageCaption'));
    for (const shot of shots) {
      const measure = make('span','stage-caption',shot.caption);
      measure.setAttribute('aria-hidden','true');
      space.append(measure);
    }
    strip.replaceChildren();
    grid.replaceChildren();
    $('braidLabels').replaceChildren();

    shots.forEach((shot,i) => {
      const n=i+1;
      const thumb=make('button','thumb'), card=make('button','moment-card');
      for (const el of [thumb,card]) {
        el.type='button';
        el.title=shot.title;
        el.setAttribute('aria-label','Moment '+n+' of '+count+' · '+shot.title);
        on(el,'click',()=> {
          select(n);
          if (el===card) reveal(root.querySelector('.inspector-head').parentElement);
        });
      }
      const small=make('img','preview'), top=make('span','thumb-top');
      photo(small,n,true);
      top.append(make('span','thumb-num',pad(n)),make('span','thumb-dot'));
      thumb.append(small,top,make('span','thumb-label',shot.short));
      const frame=make('span','moment-frame'), caption=make('span','moment-caption-row');
      frame.append(small.cloneNode());
      if (linked(n)) {
        thumb.classList.add('has-memory');
        card.dataset.memoryNode='true';
        frame.append(make('span','memory-badge',n===from?'Earlier':'From '+pad(from)));
      }
      caption.append(make('span','moment-name',pad(n)+'. '+shot.title),make('span','moment-time',stamp(shot.seconds)));
      card.append(frame,caption);
      thumbs.push(thumb);
      cards.push(card);
      strip.append(thumb);
      grid.append(card);
      if (shot.next) labels.push(make('span','path-tag',heading(shot.next)));
    });
    const connection=make('button','path-tag is-memory',pad(from)+' → '+pad(to)+' · '+heading(scene.link));
    connection.type='button';
    connection.title=heading(scene.question);
    labels.push(connection);
    $('braidLabels').append(...labels);
    $('evidenceBtnText').textContent=$('evidenceHeading').textContent=connection.title;
    $('evLinkReason').textContent=heading(scene.link);
    for (const [key,n,copy] of [['Source',from,scene.earlier],['Current',to,scene.later]]) {
      $('ev'+key+'Role').textContent='Moment '+pad(n);
      $('ev'+key+'Time').textContent=stamp(shots[n-1].seconds);
      $('ev'+key+'Copy').textContent=copy;
      const jump='jump'+key+'Btn';
      $(jump).textContent='Go to moment '+n+' →';
      click(jump,()=>{
        select(n);
        thumbs[n-1].focus({preventScroll:true});
        reveal(strip.closest('section'),'start');
      });
    }
    function compare(open) {
      if (open) {
        pause();
        const images=evidence.querySelectorAll('img');
        photo(images[0],from);
        photo(images[1],to);
      }
      evidence.classList.toggle('is-open',open);
      $('evidenceBtn').setAttribute('aria-expanded',String(open));
      if (open) reveal(evidence);
    }
    function highlight(active) {
      focus=active;
      stage.classList.toggle('memory-focused',focus);
      $('memoryFocusBtn').setAttribute('aria-pressed',String(focus));
      $('memoryFocusBtn').textContent=focus?'Show all moments':'Focus on '+pad(from)+' → '+pad(to);
    }
    function select(n,playing=false) {
      if (!playing || n===count) pause();
      compare(false);
      current=Math.max(1,Math.min(n,count));
      if (!linked(current)) highlight(false);
      const shot=shots[current-1];
      for (const group of [thumbs,cards]) {
        group.forEach((el,i)=>{
          const active=i===current-1;
          el.classList.toggle('is-active',active);
          if (active) el.setAttribute('aria-current','step');
          else el.removeAttribute('aria-current');
        });
      }
      thumbs.forEach((el,i)=>el.classList.toggle('is-memory-linked',linked(current) && i+1===other(current)));
      for (const id of ['prevBtn','logicPrev']) $(id).disabled=current===1;
      for (const id of ['nextBtn','logicNext']) $(id).disabled=current===count;
      photo($('stagePhoto'),current);
      if ($('enlarged').open) photo($('largePhoto'),current);
      $('stageMomentLabel').textContent='Moment '+pad(current)+' / '+pad(count);
      $('stageTime').textContent=stamp(shot.seconds);
      $('stageCaption').textContent=shot.caption;
      $('memoryIndicator').classList.toggle('is-visible',linked(current));
      $('memoryIndicatorText').textContent=linked(current)?'Linked to '+pad(other(current)):'';
      if (!timer) $('playBtn').setAttribute('aria-label',current===count?'Replay sequence':'Play sequence');

      if (logic.hidden) return;
      $('stepCounter').textContent='Moment '+pad(current)+' / '+pad(count);
      photo($('viewerPhoto'),current);
      $('viewerTitle').textContent=pad(current)+'. '+shot.title;
      $('viewerCaption').textContent=shot.caption;
      $('viewerChips').replaceChildren(make('span','chip',shot.event),make('span','chip',shot.action));
      $('viewerMemoryText').textContent=shot.why;
      $('viewerMemoryCard').classList.toggle('is-linked',linked(current));
      $('memoryJumpBtn').hidden=!linked(current);
      $('memoryJumpBtn').textContent='See '+pad(other(current))+' →';
    }
    function pause() {
      clearInterval(timer);
      timer=null;
      $('playBtn').classList.remove('is-playing');
      $('playIcon').innerHTML='<path d="M7 4L20 12L7 20Z"/>';
      $('playBtn').setAttribute('aria-label',current===count?'Replay sequence':'Play sequence');
    }
    function play() {
      if (timer) return pause();
      compare(false);
      if (current===count) select(1);
      $('playIcon').innerHTML='<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>';
      $('playBtn').setAttribute('aria-label','Pause sequence');
      $('playBtn').classList.add('is-playing');
      timer=setInterval(()=>select(current+1,true),4000);
    }
    function layout() {
      if (logic.hidden || !grid.clientWidth || controller.signal.aborted) return;
      const cols=grid.clientWidth<560?2:grid.clientWidth<880 || [5,6,9].includes(count)?3:4;
      grid.style.setProperty('--cols',cols);
      stage.style.paddingTop=to<=cols?'54px':'0';
      drawBraid(stage,cards,labels,from,to);
    }
    function changeView(showLogic) {
      root.classList.toggle('show-logic',showLogic);
      logic.hidden=!showLogic;
      $('storyboard').hidden=showLogic;
      $('mode-switch').textContent=showLogic?'Back to Storyboard':'View Scenario Logic';
      highlight(false);
      select(current);
      layout();
    }
    for (const button of root.querySelectorAll('.enlarge')) {
      on(button,'click',()=>{
        pause();
        photo($('largePhoto'),current);
        $('enlarged').showModal();
      });
    }
    click('enlarged',()=>$('enlarged').close());
    click('mode-switch',()=>{
      changeView(logic.hidden);
      options.onView?.(!logic.hidden);
    });
    click('evidenceBtn',()=>compare(!evidence.classList.contains('is-open')));
    function closeEvidence() {
      compare(false);
      $('evidenceBtn').focus();
    }
    click('closeEvidenceBtn',closeEvidence);
    click('playBtn',play);
    for (const id of ['prevBtn','logicPrev']) click(id,()=>select(current-1));
    for (const id of ['nextBtn','logicNext']) click(id,()=>select(current+1));
    click('memoryFocusBtn',()=>{
      highlight(!focus);
      if (focus && !linked(current)) select(to);
    });
    on(connection,'click',()=>{
      highlight(true);
      select(current===to?from:to);
      reveal(cards[current-1]);
    });
    click('back-to-moments',()=>{
      cards[current-1].focus({preventScroll:true});
      reveal(cards[current-1],'center');
    });
    click('memoryJumpBtn',()=>select(other(current)));
    on(document,'keydown',e=>{
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented ||
        e.target.closest('input,select,textarea,[contenteditable],.navigation')) return;
      if (e.key==='Escape' && evidence.classList.contains('is-open')) return closeEvidence();
      if (e.key===' ' && logic.hidden && !e.target.closest('button,a')) {
        e.preventDefault();
        if (!e.repeat) play();
        return;
      }
      const dest={ArrowLeft:current-1,ArrowRight:current+1,Home:1,End:count}[e.key];
      if (!Number.isInteger(dest)) return;
      e.preventDefault();
      select(dest);
      if (e.target.closest('.thumb,.moment-card')) (logic.hidden?thumbs:cards)[current-1].focus();
    });
    on(document,'visibilitychange',()=>{if (document.hidden) pause()});
    on(window,'pagehide',pause);
    const observer=new ResizeObserver(layout);
    observer.observe(grid);
    document.fonts.ready.then(layout);
    changeView(Boolean(options.logic));
    return {destroy() {
      pause();
      $('enlarged').close();
      observer.disconnect();
      controller.abort();
    }};
  };
})();
