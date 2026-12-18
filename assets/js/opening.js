// Home opening: William's panels start loose in space and fall into sequence on scroll.
const opening = document.querySelector('.opening');
const stage = opening.querySelector('.opening-stage');
const text = opening.querySelector('.opening-text');
const images = [...opening.querySelectorAll('.panels img')];
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// How each panel hangs before it settles: shift in panel widths, depth in px, rotation in degrees.
const HANG = [
  [.16, -.10, 70, 8, -22, 5], [.20, .12, -150, -10, -28, -6], [-.12, .16, 150, 6, -14, -4], [.24, -.06, 20, 12, -32, 7],
  [.10, .20, -70, -12, 14, -7], [-.16, .10, 120, 12, -18, 5], [.14, .22, 90, 10, 22, -6], [-.10, .06, -60, 16, 26, 8],
  [.22, .18, 40, 14, 8, 4], [-.14, .24, -120, -8, 28, -9], [.06, .14, 140, 12, -12, 6], [.18, .26, -40, 10, 24, -5],
  [-.18, .12, 60, -8, 18, 7], [.12, .28, 110, 14, -20, -6], [-.08, .20, -90, 10, 16, 5], [.20, .10, 30, 12, -26, -7],
];
const RATIO = 1280 / 716;

// A storyboard page with the name in its first cells and panels in the rest.
// Tries a few column counts and keeps the one that covers the most of the screen.
function pageGrid(width, height, nameW, nameH, gap) {
  let best = { area: 0, cells: [], w: 0, h: 0 };
  for (const columns of innerWidth <= 700 ? [2] : [3, 4, 5, 6]) {
    const w = (width - gap * (columns - 1)) / columns;
    const h = w / RATIO;
    const rows = Math.floor((height + gap) / (h + gap));
    const takenColumns = Math.ceil((nameW + gap) / (w + gap));
    const takenRows = Math.ceil((nameH + gap) / (h + gap));
    const beside = takenColumns < columns;
    const cells = [];
    if (beside) {
      for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) {
        if (r >= takenRows || c >= takenColumns) cells.push({ x: c * (w + gap), y: r * (h + gap) });
      }
    } else {
      const top = nameH + gap * 2;
      const under = Math.floor((height - top + gap) / (h + gap));
      for (let r = 0; r < under; r++) for (let c = 0; c < columns; c++) cells.push({ x: c * (w + gap), y: top + r * (h + gap) });
    }
    if (cells.length > images.length) continue;
    const area = cells.length * w * h;
    if (area > best.area) best = { area, cells, w, h };
  }
  return best;
}

let layout = [];
let box = { w: 0, h: 0 };
let pointer = { x: 0, y: 0 };
let eased = { x: 0, y: 0 };
let queued = false;
const enterAt = performance.now();
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const clamp = (t) => Math.min(1, Math.max(0, t));

function measure() {
  box = { w: stage.clientWidth, h: stage.clientHeight };
  const style = getComputedStyle(stage);
  const left = parseFloat(style.paddingLeft), top = text.offsetTop;
  const gap = Math.min(16, Math.max(8, box.w * .012));
  const { cells, w, h } = pageGrid(box.w - left - parseFloat(style.paddingRight), box.h - top - gap * 2, text.offsetWidth, text.offsetHeight, gap);
  const step = [7, 5, 3, 1].find((s) => cells.length % s || s === 1);
  layout = images.slice(0, cells.length).map((img, i) => {
    img.style.width = `${w}px`;
    img.style.visibility = '';
    const [sx, sy, z, rx, ry, rz] = HANG[i % HANG.length];
    const start = cells[(i * step) % cells.length]; // out of story order
    return {
      img, z, rx, ry, rz, order: i / cells.length,
      from: { x: left + start.x + sx * w, y: top + start.y + sy * h },
      to: { x: left + cells[i].x, y: top + cells[i].y },
    };
  });
  for (const img of images.slice(cells.length)) img.style.visibility = 'hidden';
  request();
}

function draw(now) {
  queued = false;
  const travel = opening.offsetHeight - box.h;
  const progress = clamp((scrollY - opening.offsetTop) / (travel * .8));
  const enter = clamp((now - enterAt) / 1100);
  eased.x = mix(eased.x, pointer.x, .12);
  eased.y = mix(eased.y, pointer.y, .12);
  for (const p of layout) {
    // Panels settle one after another, in story order.
    const raw = clamp((progress - p.order * .35) / .65);
    const t = smooth(raw);
    const a = smooth(clamp(enter * 1.6 - p.order * .6));
    // Panels moving down drop first and then slide, so they go around the name, not over it.
    const falls = p.to.y > p.from.y;
    const down = falls ? smooth(clamp(raw * 1.8)) : smooth(clamp(raw * 1.8 - .8));
    const across = falls ? smooth(clamp(raw * 1.8 - .8)) : smooth(clamp(raw * 1.8));
    const loose = 1 - t;
    const depth = (p.z + 300) / 300;
    const x = mix(p.from.x, p.to.x, across) - eased.x * 22 * depth * loose;
    const y = mix(p.from.y, p.to.y, down) - eased.y * 16 * depth * loose;
    const z = p.z * loose - (1 - a) * 500;
    p.img.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateX(${(p.rx * loose).toFixed(2)}deg) rotateY(${(p.ry * loose).toFixed(2)}deg) rotateZ(${(p.rz * loose).toFixed(2)}deg)`;
    p.img.style.opacity = a;
  }
  if (enter < 1 || Math.abs(eased.x - pointer.x) + Math.abs(eased.y - pointer.y) > .004) request();
}
function request() { if (!queued) { queued = true; requestAnimationFrame(draw); } }

let running = false;
function start() {
  const on = !calm.matches && innerHeight > 480;
  document.documentElement.classList.toggle('is-3d', on);
  if (!on) { images.forEach((i) => i.removeAttribute('style')); layout = []; return; }
  measure();
  if (running) return;
  running = true;
  addEventListener('scroll', () => { if (scrollY < opening.offsetTop + opening.offsetHeight) request(); }, { passive: true });
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    stage.addEventListener('pointermove', (e) => {
      pointer = { x: (e.clientX / box.w) * 2 - 1, y: (e.clientY / box.h) * 2 - 1 };
      request();
    });
  }
}
start();
// Phone browser bars change the height while scrolling; only re-measure on real changes.
let width = innerWidth, height = innerHeight;
addEventListener('resize', () => {
  if (innerWidth === width && Math.abs(innerHeight - height) < 140) return;
  width = innerWidth; height = innerHeight;
  start();
});
calm.addEventListener('change', start);
document.fonts?.ready.then(() => { if (layout.length) measure(); });
