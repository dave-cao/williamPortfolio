// Featured work on the home page: arrows, arrow keys and swipe. It never moves by itself.
// The first slide is a storyboard that plays in place when pressed.
const root = document.querySelector('.featured');
const area = root.querySelector('.slides');
const slides = [...area.querySelectorAll('.slide')];
const count = root.querySelector('.label');
const title = root.querySelector('.featured-title');
let at = 0, wanted = 0;

const film = (() => {
  const slide = area.querySelector('.film-slide');
  const image = slide.querySelector('img'), button = slide.querySelector('button'), label = button.querySelector('span');
  const { board, title: name } = slide.dataset;
  const poster = { src: image.src, srcset: image.srcset };
  let frames, n = 0, playing = false, timer = 0, run = 0;
  const load = (i) => {
    const img = new Image();
    img.src = `/assets/img/boards/${board}/${slide.clientWidth > 700 ? 1280 : 640}/${String(frames[i].n).padStart(3, '0')}.webp`;
    return img.decode().then(() => img.src);
  };
  const say = (text) => { label.textContent = `${text} storyboard`; button.setAttribute('aria-label', `${text} storyboard: ${name}`); };
  function pause() {
    run++;
    clearTimeout(timer);
    if (!playing) return;
    playing = false;
    slide.classList.remove('playing');
    say('Resume');
  }
  function stop() {
    pause();
    n = 0;
    slide.classList.remove('started');
    if (image.src !== poster.src) { image.srcset = poster.srcset; image.src = poster.src; }
    say('Play');
  }
  async function play() {
    const mine = ++run;
    playing = true;
    slide.classList.add('playing');
    say('Pause');
    try {
      frames ??= (await (await fetch(`/assets/data/${board}.json`)).json()).frames;
      let next = load(n);
      while (mine === run) {
        const src = await next;
        if (mine !== run) return;
        slide.classList.add('started');
        image.removeAttribute('srcset'); // the poster's srcset would win over src
        image.src = src;
        n++;
        if (n === frames.length) { await new Promise((r) => { timer = setTimeout(r, 1500); }); if (mine === run) stop(); return; }
        next = load(n);
        next.catch(() => {});
        for (let k = 1; k < 5; k++) if (n + k < frames.length) load(n + k).catch(() => {});
        await new Promise((r) => { timer = setTimeout(r, 420); });
      }
    } catch {
      if (mine === run) location.href = slide.dataset.link; // the full page explains any problem
    }
  }
  button.addEventListener('click', () => (playing ? pause() : play()));
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && !slide.hidden) pause(); }).observe(slide);
  return { stop };
})();

const ready = (i) => {
  const img = slides[(i + slides.length) % slides.length].querySelector('img');
  img.loading = 'eager';
  return img.decode().catch(() => {});
};
async function go(by) {
  wanted = (wanted + by + slides.length) % slides.length;
  const target = wanted;
  await ready(target); // swap only when the next picture can be drawn
  if (target !== wanted) return;
  film.stop();
  slides[at].hidden = true;
  at = target;
  slides[at].hidden = false;
  title.textContent = slides[at].dataset.title;
  title.href = slides[at].dataset.link;
  count.textContent = `${at + 1} / ${slides.length}`;
  ready(at + 1);
}
root.querySelector('.prev').addEventListener('click', () => go(-1));
root.querySelector('.fwd').addEventListener('click', () => go(1));
root.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  e.preventDefault();
  const onLink = area.contains(document.activeElement);
  go(e.key === 'ArrowRight' ? 1 : -1).then(() => { if (onLink) (slides[at].querySelector('button') || slides[at]).focus(); });
});

let down = null, swiped = false;
area.addEventListener('dragstart', (e) => e.preventDefault());
area.addEventListener('pointerdown', (e) => { swiped = false; down = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY } : null; });
area.addEventListener('pointercancel', () => { down = null; });
area.addEventListener('pointerup', (e) => {
  if (!down) return;
  const dx = e.clientX - down.x, dy = e.clientY - down.y;
  down = null;
  if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) { swiped = true; go(dx < 0 ? 1 : -1); }
});
// Capture, so a swipe never also opens or plays the slide it started on.
area.addEventListener('click', (e) => { if (swiped) { e.preventDefault(); e.stopPropagation(); swiped = false; } }, true);
if (document.readyState === 'complete') ready(1); else addEventListener('load', () => ready(1));
