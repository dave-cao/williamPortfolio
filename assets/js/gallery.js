// Illustration wall: a slight tilt under the pointer, and a full-screen viewer with swipe and pinch.
const links = [...document.querySelectorAll('.wall a')];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !calm) {
  for (const link of links) {
    link.addEventListener('pointermove', (e) => {
      const b = link.getBoundingClientRect();
      link.style.setProperty('--ry', `${((e.clientX - b.left) / b.width - .5) * 9}deg`);
      link.style.setProperty('--rx', `${((e.clientY - b.top) / b.height - .5) * -9}deg`);
    });
    link.addEventListener('pointerleave', () => { link.style.removeProperty('--rx'); link.style.removeProperty('--ry'); });
  }
}

const arrow = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const viewer = document.createElement('dialog');
viewer.className = 'viewer';
viewer.setAttribute('aria-label', 'Illustration viewer');
viewer.innerHTML = `
  <div class="viewer-stage"><img alt=""></div>
  <div class="viewer-bar">
    <p aria-live="polite"></p>
    <button type="button" class="prev" aria-label="Previous illustration">${arrow('M16 3 6 12l10 9z')}</button>
    <button type="button" class="fwd" aria-label="Next illustration">${arrow('M8 3l10 9-10 9z')}</button>
    <button type="button" class="close">Close</button>
  </div>`;
document.body.append(viewer);
const stage = viewer.querySelector('.viewer-stage');
const image = stage.querySelector('img');
const label = viewer.querySelector('p');
let at = 0, scale = 1, x = 0, y = 0;

function place(animate = false) {
  const maxX = (stage.clientWidth * (scale - 1)) / 2, maxY = (stage.clientHeight * (scale - 1)) / 2;
  if (scale > 1) { x = Math.min(maxX, Math.max(-maxX, x)); y = Math.min(maxY, Math.max(-maxY, y)); }
  image.style.transition = animate && !calm ? 'transform .25s' : 'none';
  image.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  stage.style.cursor = scale > 1 ? 'grab' : 'zoom-in';
}
function reset(animate) { scale = 1; x = y = 0; place(animate); }
function show(i) {
  at = (i + links.length) % links.length;
  const link = links[at], thumb = link.querySelector('img');
  reset();
  image.src = thumb.currentSrc || thumb.src; // shown at once, replaced when the large one is ready
  image.alt = thumb.alt;
  const big = new Image();
  big.src = innerWidth * devicePixelRatio > 1300 ? link.href : link.href.replace('-2200', '-1200');
  big.decode().then(() => { if (links[at] === link) image.src = big.src; }, () => {});
  label.innerHTML = '';
  label.append(link.dataset.title, Object.assign(document.createElement('span'), { textContent: `${at + 1} / ${links.length}` }));
}
links.forEach((link, i) => link.addEventListener('click', (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  viewer.showModal();
  document.documentElement.style.overflow = 'hidden';
  show(i);
}));
viewer.addEventListener('close', () => {
  document.documentElement.style.overflow = '';
  links[at].focus();
});
viewer.querySelector('.close').addEventListener('click', () => viewer.close());
viewer.querySelector('.prev').addEventListener('click', () => show(at - 1));
viewer.querySelector('.fwd').addEventListener('click', () => show(at + 1));
viewer.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') show(at + 1);
  if (e.key === 'ArrowLeft') show(at - 1);
});

const zoomAt = (next, cx, cy) => {
  const b = stage.getBoundingClientRect();
  const px = cx - b.left - b.width / 2, py = cy - b.top - b.height / 2;
  next = Math.min(5, Math.max(1, next));
  x = px - (px - x) * (next / scale); y = py - (py - y) * (next / scale);
  scale = next;
  if (scale === 1) x = y = 0;
};
const touches = new Map();
let gesture = null;
const read = () => {
  const p = [...touches.values()];
  return p.length > 1
    ? { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), cx: (p[0].x + p[1].x) / 2, cy: (p[0].y + p[1].y) / 2 }
    : { cx: p[0].x, cy: p[0].y };
};
stage.addEventListener('pointerdown', (e) => {
  stage.setPointerCapture(e.pointerId);
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const now = read();
  gesture = { ...now, x, y, moved: gesture?.moved && touches.size > 1, sx: now.cx, sy: now.cy, pinched: touches.size > 1 || (gesture?.pinched && touches.size > 1) };
});
stage.addEventListener('pointermove', (e) => {
  if (!touches.has(e.pointerId) || !gesture) return;
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const now = read();
  if (Math.hypot(now.cx - gesture.sx, now.cy - gesture.sy) > 8) gesture.moved = true;
  if (now.d && gesture.d) { zoomAt(scale * (now.d / gesture.d), now.cx, now.cy); gesture.pinched = true; }
  if (scale > 1) { x += now.cx - gesture.cx; y += now.cy - gesture.cy; }
  else if (!now.d) x = now.cx - gesture.sx;
  Object.assign(gesture, now);
  place();
});
const lift = (e) => {
  if (!touches.delete(e.pointerId) || !gesture) return;
  if (touches.size) { const now = read(); Object.assign(gesture, now, { d: undefined, sx: now.cx, sy: now.cy }); return; }
  const dx = e.clientX - gesture.sx, g = gesture;
  gesture = null;
  if (e.type === 'pointercancel') return reset(true);
  if (!g.moved && !g.pinched) { if (scale > 1) reset(true); else { zoomAt(2.5, e.clientX, e.clientY); place(true); } return; }
  if (scale === 1) { if (!g.pinched && Math.abs(dx) > 50) show(at + (dx < 0 ? 1 : -1)); else reset(true); }
};
stage.addEventListener('pointerup', lift);
stage.addEventListener('pointercancel', lift);
stage.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY); place(); }, { passive: false });
