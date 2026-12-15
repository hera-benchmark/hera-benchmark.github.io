// The final frame works on its own. Skip motion on history navigation and when requested.
(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches || !Element.prototype.animate ||
      performance.getEntriesByType('navigation')[0]?.type === 'back_forward') return;
  document.documentElement.classList.add('starting');
  document.addEventListener('DOMContentLoaded', reveal, {once:true});

  async function reveal() {
    const intro = document.querySelector('.entrance');
    const skip = document.getElementById('skip');
    const brand = intro.querySelector('.mc-brand');
    const mark = brand.querySelector('.mc-mark');
    const word = brand.querySelector('.mc-word');
    const fly = [];
    const animations = [];
    const controller = new AbortController();
    const { signal } = controller;
    const finished = window.setTimeout(finish, 7350);
    const width = innerWidth;
    const height = innerHeight;
    function finish() {
      if (signal.aborted) return;
      controller.abort();
      window.clearTimeout(finished);
      intro.classList.remove('revealing');
      document.documentElement.classList.remove('starting');
      skip.hidden = true;
      fly.forEach(node => node.remove());
      animations.forEach(animation => animation.cancel());
    }
    function skipIntro() {
      finish();
      intro.querySelector('.explore').focus({preventScroll:true});
    }
    intro.classList.add('revealing');
    skip.hidden = false;
    skip.addEventListener('click', skipIntro, {signal});
    document.addEventListener('keydown', e => { if (e.key === 'Escape') skipIntro(); }, {signal});
    intro.addEventListener('focusin', e => { if (e.target !== skip) finish(); }, {signal});
    motion.addEventListener('change', finish, {signal});
    window.addEventListener('pagehide', finish, {signal});
    window.addEventListener('resize', () => {
      if (innerWidth !== width || Math.abs(innerHeight - height) > 120) finish();
    }, {signal});

    const smooth = 'cubic-bezier(.55,0,.16,1)';
    function cue(node, delay, duration, keys, easing = smooth) {
      const animation = node.animate(keys, {delay, duration, easing, fill:'both'});
      animations.push(animation);
      return animation;
    }
    const fade = (selector, delay, duration) =>
      cue(intro.querySelector(selector), delay, duration, [{opacity:0}, {opacity:1}]);

    try {
      // Use the actual line breaks and letterforms when the title wraps on smaller screens.
      await Promise.all([document.fonts.load('20px "Cormorant Garamond"'), word.decode()]);
      if (signal.aborted) return;
      const bounds = intro.getBoundingClientRect();
      const box = brand.getBoundingClientRect();
      const scale = Math.min(width * .80, height * 1.10, 720) / box.width;
      const x = width / 2 - box.left - box.width / 2;
      const y = height / 2 - box.top - box.height / 2;
      const shift = (box.width - mark.getBoundingClientRect().width) / 2;
      const samples = Array.from(intro.querySelectorAll('.term b'), (source, index) => {
        const src = source.getBoundingClientRect();
        const target = intro.querySelectorAll('h1 span')[index];
        const dest = target.getBoundingClientRect();
        const letter = document.createElement('span');
        letter.className = 'flying-initial';
        letter.setAttribute('aria-hidden', 'true');
        letter.textContent = source.textContent;
        Object.assign(letter.style, {
          top: (src.top - bounds.top) + 'px', left:(src.left - bounds.left) + 'px',
          fontSize:getComputedStyle(source).fontSize, lineHeight:src.height+'px'
        });
        intro.append(letter);
        fly.push(letter);
        const dx = dest.left + dest.width/2 - src.left - src.width/2;
        const dy = dest.top + dest.height/2 - src.top - src.height/2;
        const zoom = dest.height * 1.25 / src.height;
        const horizontal = Math.min(zoom, dest.width * .96 / src.width);
        return {source, target, letter, dx, dy, zoom, horizontal};
      });

      // Two strokes, a turning square and a leftward move to reveal the original wordmark.
      cue(brand, 2120, 820, [
        {transform:`translate(${x}px, ${y}px) scale(${scale})`}, {transform:'none'}
      ]);
      cue(mark, 870, 560, [{transform:`translateX(${shift}px)`}, {transform:'none'}]);
      const travel = height * .7 / scale;
      for (const [part,sign] of [['.mc-left',-1],['.mc-right',1]]) {
        cue(mark.querySelector(part), 0, 650, [
          {transform:`translateY(${sign*travel}px)`},
          {transform:`translateY(${-sign*3}%)`,offset:.8}, {transform:'none'}
        ],'cubic-bezier(.30,.08,.22,1)');
      }
      cue(mark.querySelector('.mc-square'),520,380,[
        {opacity:0,transform:'rotate(-100deg) scale(.2)'},
        {opacity:1,transform:'rotate(9deg) scale(1.15)',offset:.72}, {opacity:1,transform:'none'}
      ]);
      cue(word,1130,530,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)'}]);
      cue(brand,1550,590,[
        {maskPosition:'100% 0'}, {maskPosition:'0% 0'}
      ],'linear');

      cue(intro.querySelector('.presentation'),2550,680,[
        {opacity:0,transform:'translateY(8px)'}, {opacity:1,transform:'none'}
      ]);
      fade('.portrait', 2840, 2220);
      fade('.glow', 3660, 1360);
      fade('.rays', 3970, 1440);
      samples.forEach(({source,target,letter,dx,dy,zoom,horizontal},i) => {
        const launch = 3650 + i*90;
        // A gold copy leaves each word. Its printed initial remains readable underneath.
        cue(source, 2920 + i*90, 510, [
          {color:'#f8f5ef',textShadow:'none'},
          {color:'#ffe9a2',textShadow:'0 0 12px #ffa339'}, {color:'#ffcf6e'}
        ]);
        const landing = `translate(${dx}px,${dy}px) scale(${horizontal},${zoom})`;
        cue(letter,launch,1100,[
          {opacity:0,transform:'none'}, {opacity:1,transform:'none',offset:.04},
          {opacity:1,transform:landing}
        ]);
        // Share one moving boundary between the gold type and the engraved artwork.
        cue(letter,5070 + i*90,950,[
          {clipPath:'inset(10% 0 0)',filter:'brightness(1)'},
          {clipPath:'inset(90% 0 0)',filter:'brightness(1.6)'}
        ]);
        cue(target.querySelector('img'),5070 + i*90,950,[
          {clipPath:'inset(0 0 100%)'}, {clipPath:'inset(0 0 0%)'}
        ]);
      });
      fade('.tagline',5480,850);
      fade('nav',5700,760);
      const end = cue(intro.querySelector('.explore'),5850,1000,[
        {opacity:0,boxShadow:'0 0 4px #ffdf98'},
        {opacity:1,boxShadow:'0 0 55px #ffdf98, 0 0 24px #ff642a',offset:.6},
        {opacity:1,boxShadow:'0 0 35px rgba(255,223,152,.95)'}
      ]);
      document.documentElement.classList.remove('starting');
      await end.finished;
    } catch (error) {
      if (!signal.aborted) console.warn('Using the still HERA opening.', error);
    } finally {
      finish();
    }
  }
})();
