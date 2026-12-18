// Storyboard player. Markup: <section class="player" data-board="unsettled" data-title="Unsettled">
const ICON = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3v18l15-9z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h5v18H5zM14 3h5v18h-5z"/></svg>',
  prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 4v16L5 12zM18 4h2v16h-2z" transform="translate(-1)"/></svg>',
  next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4v16l11-8zM4 4h2v16H4z" transform="translate(1)"/></svg>',
  expand: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h7v2H5v5H3zM14 3h7v7h-2V5h-5zM3 14h2v5h5v2H3zM19 14h2v7h-7v-2h5z"/></svg>',
};
const SPEEDS = [1, 1.5, 2, .5];

async function setUp(root) {
  const { board, title } = root.dataset;
  const { frames } = await (await fetch(`/assets/data/${board}.json`)).json();
  const stage = root.querySelector('.stage');
  const image = stage.querySelector('img');
  const silent = !frames.some((f) => f.c);
  root.classList.toggle('silent', silent);
  stage.insertAdjacentHTML('beforeend', '<span class="stage-start" aria-hidden="true">Play storyboard</span>');
  stage.insertAdjacentHTML('afterend', `
    <p class="caption"></p>
    <div class="controls">
      <button type="button" class="prev" aria-label="Previous frame">${ICON.prev}</button>
      <button type="button" class="play" aria-label="Play">${ICON.play}</button>
      <button type="button" class="fwd" aria-label="Next frame">${ICON.next}</button>
      <div class="scrub"><input type="range" min="0" max="${frames.length - 1}" value="0" step="1" aria-label="Frame"></div>
      <span class="count" aria-hidden="true"></span>
      <button type="button" class="speed"></button>
      <button type="button" class="all" aria-expanded="false">All frames</button>
      <button type="button" class="expand" aria-label="Full screen" aria-pressed="false">${ICON.expand}</button>
    </div>
    <div class="sheet" hidden role="group" aria-label="All frames"></div>
    <p class="visually-hidden" aria-live="polite"></p>`);
  const $ = (s) => root.querySelector(s);
  const ui = { caption: $('.caption'), play: $('.play'), range: $('input'), count: $('.count'), speed: $('.speed'), all: $('.all'), expand: $('.expand'), sheet: $('.sheet'), live: $('[aria-live]') };

  let at = 0, playing = false, timer = 0, speed = 0, wanted = 0;
  const cache = new Map();
  const size = () => (stage.clientWidth > 500 ? 1280 : 640);
  const url = (i, s = size()) => `/assets/img/boards/${board}/${s}/${String(frames[i].n).padStart(3, '0')}.webp`;
  const load = (i) => {
    const src = url(i);
    if (!cache.has(src)) {
      const img = new Image();
      img.src = src;
      cache.set(src, img.decode().then(() => src, () => { cache.delete(src); return src; }));
      if (cache.size > 80) cache.delete(cache.keys().next().value);
    }
    return cache.get(src);
  };
  const hold = (i) => {
    const words = frames[i].c?.length || 0;
    return Math.max(420, words ? 650 + words * 38 : 0) / SPEEDS[speed];
  };

  async function show(i, { announce = true } = {}) {
    at = Math.min(frames.length - 1, Math.max(0, i));
    const ticket = ++wanted;
    ui.range.value = at;
    ui.range.style.setProperty('--at', `${(at / (frames.length - 1)) * 100}%`);
    ui.range.setAttribute('aria-valuetext', `Frame ${at + 1} of ${frames.length}`);
    ui.count.textContent = `${at + 1} / ${frames.length}`;
    const src = await load(at);
    if (ticket !== wanted) return false;
    image.removeAttribute('srcset'); // the poster's srcset would win over src
    image.src = src;
    image.alt = `${title}, frame ${at + 1} of ${frames.length}`;
    ui.caption.textContent = frames[at].c || '';
    if (announce && !playing) ui.live.textContent = `Frame ${at + 1}. ${frames[at].c || ''}`;
    ui.sheet.querySelector('[aria-current]')?.removeAttribute('aria-current');
    ui.sheet.children[at]?.setAttribute('aria-current', 'true');
    for (let n = 1; n <= (playing ? 6 : 2); n++) if (at + n < frames.length) load(at + n);
    return true;
  }
  function setPlaying(on) {
    clearTimeout(timer);
    playing = on;
    ui.play.innerHTML = on ? ICON.pause : ICON.play;
    ui.play.setAttribute('aria-label', on ? 'Pause' : 'Play');
    if (!on) return;
    root.classList.add('started');
    if (at === frames.length - 1) at = -1;
    const step = async () => {
      if (!playing) return;
      const ok = await show(at + 1);
      if (!playing || !ok) return;
      if (at === frames.length - 1) return setPlaying(false);
      timer = setTimeout(step, hold(at));
    };
    if (at === -1) step(); else timer = setTimeout(step, 200);
  }
  const move = (by) => { setPlaying(false); root.classList.add('started'); show(at + by); };
  const setSpeed = () => {
    ui.speed.textContent = `${SPEEDS[speed]}×`;
    ui.speed.setAttribute('aria-label', `Speed ${SPEEDS[speed]} times`);
  };

  ui.play.addEventListener('click', () => setPlaying(!playing));
  $('.prev').addEventListener('click', () => move(-1));
  $('.fwd').addEventListener('click', () => move(1));
  ui.speed.addEventListener('click', () => { speed = (speed + 1) % SPEEDS.length; setSpeed(); });
  ui.range.addEventListener('input', () => { setPlaying(false); root.classList.add('started'); show(Number(ui.range.value), { announce: false }); });
  root.addEventListener('keydown', (e) => {
    if (e.target === ui.range || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); move(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); }
    if (e.key === 'Escape' && root.classList.contains('full')) setFull(false);
  });

  // Tap to play or pause, swipe to change frame.
  let down = null;
  stage.addEventListener('pointerdown', (e) => { down = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY } : null; });
  stage.addEventListener('pointercancel', () => { down = null; });
  stage.addEventListener('pointerup', (e) => {
    if (!down || !e.isPrimary) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    down = null;
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
    else if (Math.hypot(dx, dy) < 10) setPlaying(!playing);
  });

  ui.all.addEventListener('click', () => {
    const open = ui.sheet.hidden;
    if (open && !ui.sheet.children.length) {
      ui.sheet.append(...frames.map((f, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', `Go to frame ${i + 1}`);
        b.innerHTML = `<img src="${url(i, 640)}" alt="" loading="lazy" width="640" height="358">`;
        b.addEventListener('click', () => {
          setPlaying(false); root.classList.add('started'); show(i);
          stage.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        });
        return b;
      }));
      ui.sheet.children[Math.max(at, 0)].setAttribute('aria-current', 'true');
    }
    ui.sheet.hidden = !open;
    ui.all.setAttribute('aria-expanded', open);
    if (open) {
      const current = ui.sheet.children[Math.max(at, 0)];
      ui.sheet.scrollTop = current.offsetTop - ui.sheet.offsetTop - ui.sheet.clientHeight / 2;
    }
  });

  // iPhones can't put a section into native full screen, so the class does the work either way.
  function setFull(on) {
    root.classList.toggle('full', on);
    ui.expand.setAttribute('aria-pressed', on);
    ui.expand.setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen');
    document.documentElement.style.overflow = on ? 'hidden' : '';
    for (const el of document.querySelectorAll('.site-header, .site-footer')) el.inert = on;
    for (const el of root.parentElement.children) if (el !== root) el.inert = on;
    if (on) root.requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen();
    show(Math.max(at, 0), { announce: false });
  }
  ui.expand.addEventListener('click', () => setFull(!root.classList.contains('full')));
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && root.classList.contains('full')) setFull(false);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) setPlaying(false); });
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && playing) setPlaying(false); }).observe(stage);

  setSpeed();
  // Keep the poster until someone starts watching.
  ui.count.textContent = `1 / ${frames.length}`;
  ui.range.setAttribute('aria-valuetext', `Frame 1 of ${frames.length}`);
  ui.play.addEventListener('pointerenter', () => load(0), { once: true });
  at = -1; // the first press shows frame 1
}

for (const root of document.querySelectorAll('.player')) {
  setUp(root).catch(() => {
    root.insertAdjacentHTML('beforeend', '<p class="caption">The storyboard could not load. Please refresh the page to try again.</p>');
  });
}
