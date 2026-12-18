// Menu, scrub-on-hover panels, and the click-to-load film.
const button = document.querySelector('.menu-button');
const nav = document.querySelector('.site-nav');
const setMenu = (open) => {
  nav.classList.toggle('open', open);
  button.setAttribute('aria-expanded', open);
  button.textContent = open ? 'Close' : 'Menu';
};
button.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); button.focus(); }
});
document.addEventListener('click', (e) => {
  if (nav.classList.contains('open') && !e.target.closest('.site-header')) setMenu(false);
});
nav.addEventListener('focusout', (e) => {
  if (e.relatedTarget && !e.relatedTarget.closest('.site-header')) setMenu(false);
});
window.addEventListener('pageshow', () => setMenu(false));

// Moving the pointer across a board's panel runs through a few of its frames.
const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (canHover && !calm) {
  for (const holder of document.querySelectorAll('[data-scrub]')) {
    const img = holder.querySelector('img');
    const bar = holder.querySelector('.scrub-bar');
    const original = { src: img.src, srcset: img.srcset };
    const size = holder.clientWidth > 700 ? 1280 : 640;
    const [board, list] = holder.dataset.scrub.split(':');
    const sources = list.split(',').map((n) => `/assets/img/boards/${board}/${size}/${n.padStart(3, '0')}.webp`);
    const loaded = new Map();
    holder.addEventListener('pointerenter', () => {
      for (const src of sources) {
        if (loaded.has(src)) continue;
        const i = new Image();
        loaded.set(src, false);
        i.onload = () => loaded.set(src, true);
        i.src = src;
      }
    });
    holder.addEventListener('pointermove', (e) => {
      const box = holder.getBoundingClientRect();
      const at = Math.min(.999, Math.max(0, (e.clientX - box.left) / box.width));
      const src = sources[Math.floor(at * sources.length)];
      if (loaded.get(src)) { img.removeAttribute('srcset'); img.src = src; }
      bar.style.transform = `scaleX(${at})`;
    });
    holder.addEventListener('pointerleave', () => { img.srcset = original.srcset; img.src = original.src; bar.style.transform = ''; });
  }
}

for (const start of document.querySelectorAll('.film-start')) {
  start.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${start.dataset.video}?autoplay=1&rel=0`;
    frame.title = start.dataset.title;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.tabIndex = -1;
    start.replaceWith(frame);
    frame.focus();
  });
}
