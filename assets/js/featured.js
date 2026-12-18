// Featured artwork on the home page: arrows, arrow keys and swipe. It never moves by itself.
const root = document.querySelector('.featured');
const area = root.querySelector('.slides');
const slides = [...area.querySelectorAll('a')];
const count = root.querySelector('.label');
const title = root.querySelector('.featured-title');
let at = 0, wanted = 0;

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
  slides[at].hidden = true;
  at = target;
  slides[at].hidden = false;
  title.textContent = slides[at].dataset.title;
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
  go(e.key === 'ArrowRight' ? 1 : -1).then(() => { if (onLink) slides[at].focus(); });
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
area.addEventListener('click', (e) => { if (swiped) { e.preventDefault(); swiped = false; } });
if (document.readyState === 'complete') ready(1); else addEventListener('load', () => ready(1));
