// Shared by index.html, index-it.html, index-es.html.
// Loaded with `defer`, so the DOM is ready when this runs.

// ─── Theme toggle (Light ↔ Dark) ──────────────────────────────────────
// The initial theme is set by a tiny inline script in <head> (saved choice,
// else system setting) so the page never flashes the wrong theme.
// Button labels come from data-label-light / data-label-dark, per language.
const root = document.documentElement;
const btn  = document.getElementById('theme-toggle');

function syncLabel() {
  btn.textContent = root.dataset.theme === 'light' ? btn.dataset.labelDark : btn.dataset.labelLight;
}
syncLabel();

btn.addEventListener('click', () => {
  const next = root.dataset.theme === 'light' ? 'dark' : 'light';
  root.dataset.theme = next;
  localStorage.setItem('fa-theme', next);
  if (window.setPixelTheme) window.setPixelTheme(next);
  syncLabel();
});


// ─── Navbar brand swap ────────────────────────────────────────────────
// Once the cover is out of view, the HART brand fades out and
// "Fabio Antonucci" fades in.
const navbar = document.getElementById('navbar');
const cover  = document.getElementById('cover-gallery');
if (navbar && cover) {
  new IntersectionObserver(([entry]) => {
    navbar.classList.toggle('hero-pinned', !entry.isIntersecting);
  }, { threshold: 0 }).observe(cover);
}


// ─── Scroll reveal ────────────────────────────────────────────────────
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.06, rootMargin: '0px 0px -30px 0px' });

document.querySelectorAll('.reveal').forEach((el, i) => {
  el.style.transitionDelay = (i % 5) * 0.06 + 's';
  revealObserver.observe(el);
});


// ─── Badge tap-to-show tooltip (touch screens have no hover) ─────────
document.querySelectorAll('.life-cert-badge').forEach(badge => {
  badge.addEventListener('click', e => {
    const isActive = badge.classList.contains('active');
    document.querySelectorAll('.life-cert-badge.active').forEach(b => b.classList.remove('active'));
    if (!isActive) badge.classList.add('active');
    e.stopPropagation();
  });
});
document.addEventListener('click', () => {
  document.querySelectorAll('.life-cert-badge.active').forEach(b => b.classList.remove('active'));
});


// ─── About-me timeline: click-through card stack ─────────────────────
(function () {
  const stackEl = document.querySelector('.tl-stack');
  if (!stackEl) return;

  const deck    = stackEl.querySelector('.tl-deck');
  const cards   = Array.from(deck.querySelectorAll('.tl-card-stacked'));
  const dots    = Array.from(stackEl.querySelectorAll('.tl-dot-btn'));
  const prevBtn = stackEl.querySelector('.tl-nav-prev');
  const nextBtn = stackEl.querySelector('.tl-nav-next');
  const counter = stackEl.querySelector('.tl-counter');
  const total   = cards.length;
  let current   = 0;

  function render() {
    cards.forEach((card, i) => {
      const offset = i - current;
      card.classList.toggle('is-current', offset === 0);
      card.classList.toggle('is-prev',    offset < 0);
      card.classList.toggle('is-peek-1',  offset === 1);
      card.classList.toggle('is-peek-2',  offset === 2);
      card.classList.toggle('is-peek-3',  offset === 3);
      card.classList.toggle('is-hidden',  offset > 3);
      card.setAttribute('aria-hidden', offset === 0 ? 'false' : 'true');
    });
    dots.forEach((dot, i) => {
      dot.classList.toggle('is-active', i === current);
      dot.classList.toggle('is-seen', i < current);
      dot.setAttribute('aria-selected', i === current ? 'true' : 'false');
    });
    if (counter) counter.textContent = (current + 1) + ' / ' + total;
    if (prevBtn) prevBtn.disabled = current === 0;
    if (nextBtn) nextBtn.disabled = current === total - 1;
    deck.classList.toggle('at-end', current === total - 1);
  }

  // Deck is sized once to the tallest card, so the controls row below
  // never jumps while stepping through cards of different heights.
  function syncDeckHeight() {
    deck.style.height = Math.max(...cards.map(c => c.offsetHeight)) + 'px';
  }

  function goTo(index) {
    current = Math.max(0, Math.min(total - 1, index));
    render();
  }

  deck.addEventListener('click', e => {
    if (e.target.closest('a, .life-cert-badge')) return;
    if (current < total - 1) goTo(current + 1);
  });
  deck.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      goTo(current + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goTo(current - 1);
    }
  });
  prevBtn && prevBtn.addEventListener('click', () => goTo(current - 1));
  nextBtn && nextBtn.addEventListener('click', () => goTo(current + 1));
  dots.forEach((dot, i) => dot.addEventListener('click', () => goTo(i)));
  window.addEventListener('resize', syncDeckHeight);

  render();
  syncDeckHeight();
})();


// ─── Scrollspy ────────────────────────────────────────────────────────
// A section becomes active once its top crosses 35% of the viewport;
// at the very bottom of the page the last section wins.
const spyPairs = [...document.querySelectorAll('.nav-links > a[href^="#"]')]
  .map(link => [document.querySelector(link.getAttribute('href')), link])
  .filter(([section]) => section);

function updateSpy() {
  const probe    = window.scrollY + window.innerHeight * 0.35;
  const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  let active = null;
  for (const [section] of spyPairs) {
    if (section.getBoundingClientRect().top + window.scrollY <= probe) active = section;
  }
  if (atBottom && spyPairs.length) active = spyPairs[spyPairs.length - 1][0];
  for (const [section, link] of spyPairs) link.classList.toggle('is-active', section === active);
}

let spyQueued = false;
window.addEventListener('scroll', () => {
  if (spyQueued) return;
  spyQueued = true;
  requestAnimationFrame(() => { updateSpy(); spyQueued = false; });
}, { passive: true });
window.addEventListener('resize', updateSpy, { passive: true });
updateSpy();


// ─── Cover: pixel mosaic over the artwork ─────────────────────────────
// Each cell of the mosaic is a square that shrinks away under the pointer,
// revealing the sharp artwork beneath, then pops back in the same order it was
// uncovered, so the stroke closes from its start. The render loop only runs while
// something is animating, so an idle cover costs nothing.
(() => {
  const IMAGES = {
    light: 'Resources/artworkLight.webp',
    dark:  'Resources/artworkDark.webp'
  };
  const CELL      = 24;    // mosaic cell size, px
  const RADIUS    = 2.6;   // brush radius, in cells
  const OUT_MS    = 180;   // cell shrink duration
  const IN_MS     = 320;   // cell pop-back duration
  const IDLE_MS   = 650;   // pointer still this long → mosaic closes again
  const CLOSE_MS  = 700;   // max time for the whole trail to close again
  const INTRO_MS  = 9;     // intro wave delay per diagonal step
  const MAX_W     = 1600;

  const section = document.getElementById('cover-gallery');
  const canvas  = document.getElementById('pixelCanvas');
  if (!section || !canvas) return;
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let img, small, W, H, IH, cols, rows, bg;
  let p, from, to, start, dur;     // per-cell: coverage 0..1 and its tween
  let erasedAt;                    // per-cell: when the pointer uncovered it
  let intro = !reduced, raf = 0, idleTimer = 0, px = 0, py = 0;

  // ease-out-back: a little overshoot makes cells "pop" in
  const popIn  = t => { const c = 1.7; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
  const easeIn = t => t * t;

  function layout() {
    W = Math.max(1, Math.ceil(section.clientWidth));
    IH = Math.max(1, Math.round(W * img.height / img.width));   // artwork height
    cols = Math.ceil(W / CELL);
    rows = Math.ceil(IH / CELL) + 2;   // 2 spare rows: cover the artwork's ragged bottom edge
    H = rows * CELL;
    canvas.width = W; canvas.height = H;
    bg = getComputedStyle(document.body).backgroundColor;
    const n = cols * rows;
    p = new Float32Array(n).fill(1);
    from = new Float32Array(n).fill(1);
    to = new Float32Array(n).fill(1);
    start = new Float64Array(n);
    dur = new Float32Array(n);
    erasedAt = new Float64Array(n);
    // one colour per cell; the image is mapped onto the fractional grid so
    // the last (partial) row and column sample the real bottom/right edge
    small = document.createElement('canvas');
    small.width = cols; small.height = rows;
    // page colour underneath, so transparent parts of the artwork become
    // cells that blend into the background instead of holes
    const sctx = small.getContext('2d');
    sctx.fillStyle = bg;
    sctx.fillRect(0, 0, cols, rows);
    sctx.drawImage(img, 0, 0, W / CELL, IH / CELL);
  }

  function tween(i, target, delay, ms, now) {
    if (to[i] === target) return;
    from[i] = p[i]; to[i] = target; start[i] = now + delay; dur[i] = reduced ? 1 : ms;
  }

  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  function playIntro() {
    const now = performance.now();
    p.fill(0);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      from[i] = 0; to[i] = 1; start[i] = now + (x + y) * INTRO_MS; dur[i] = IN_MS;
    }
    kick();
  }

  function erase(cx, cy) {
    const now = performance.now(), r = Math.ceil(RADIUS);
    for (let y = Math.max(0, (cy | 0) - r); y <= Math.min(rows - 1, (cy | 0) + r); y++)
      for (let x = Math.max(0, (cx | 0) - r); x <= Math.min(cols - 1, (cx | 0) + r); x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (d > RADIUS) continue;
        const i = y * cols + x;
        if (to[i] !== 0) erasedAt[i] = now;
        tween(i, 0, d * 15, OUT_MS, now);   // centre first
      }
    kick();
  }

  // cells close in the order they were uncovered: the start of the stroke
  // first, replayed (compressed to CLOSE_MS at most) up to the last position
  function close() {
    const now = performance.now();
    let t0 = Infinity, t1 = -Infinity;
    for (let i = 0; i < p.length; i++) if (to[i] === 0) {
      t0 = Math.min(t0, erasedAt[i]); t1 = Math.max(t1, erasedAt[i]);
    }
    const k = Math.min(1, CLOSE_MS / Math.max(1, t1 - t0));
    for (let i = 0; i < p.length; i++) {
      if (to[i] === 0) tween(i, 1, (erasedAt[i] - t0) * k, IN_MS, now);
    }
    kick();
  }

  function frame(now) {
    raf = 0;
    let busy = false;
    for (let i = 0; i < p.length; i++) {
      if (p[i] === to[i]) continue;
      const t = (now - start[i]) / dur[i];
      if (t <= 0) { busy = true; continue; }
      if (t >= 1) { p[i] = to[i]; continue; }
      const e = to[i] > from[i] ? popIn(t) : easeIn(t);
      p[i] = from[i] + (to[i] - from[i]) * e;
      busy = true;
    }

    if (intro) ctx.clearRect(0, 0, W, H);
    else {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(img, 0, 0, W, IH);
    }

    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const v = p[y * cols + x];
      if (v <= 0.01) continue;
      if (Math.abs(v - 1) < 0.001) { ctx.drawImage(small, x, y, 1, 1, x * CELL, y * CELL, CELL, CELL); continue; }
      const s = CELL * v, o = (CELL - s) / 2;   // shrink around the cell centre
      ctx.drawImage(small, x, y, 1, 1, x * CELL + o, y * CELL + o, s, s);
    }

    if (busy) raf = requestAnimationFrame(frame);
    else if (intro) { intro = false; kick(); }   // one last frame with the sharp layer
  }

  function loadImage(theme, withIntro) {
    return fetch(IMAGES[theme])
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); })
      .then(blob => createImageBitmap(blob, { resizeWidth: MAX_W, resizeQuality: 'medium' }))
      .then(bitmap => {
        img = bitmap;
        layout();
        if (withIntro && intro) playIntro(); else { intro = false; kick(); }
      })
      .catch(e => console.error('Image load failed:', e));
  }

  window.setPixelTheme = theme => {
    if (theme === 'light' || theme === 'dark') loadImage(theme, false);
  };
  loadImage(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark', true);

  let resizeTimer = 0;
  addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if (img) { layout(); kick(); } }, 120);
  });

  canvas.addEventListener('pointermove', e => {
    if (!img || intro) return;
    const rect = canvas.getBoundingClientRect();
    px = (e.clientX - rect.left) / rect.width  * W / CELL;
    py = (e.clientY - rect.top)  / rect.height * H / CELL;
    erase(px, py);
    clearTimeout(idleTimer);
    idleTimer = setTimeout(close, IDLE_MS);
  });
  canvas.addEventListener('pointerleave', () => { clearTimeout(idleTimer); idleTimer = setTimeout(close, 200); });
})();
