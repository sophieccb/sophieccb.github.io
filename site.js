// Shared by every page: footer clock, pencil borders, dots, rules and scroll reveals
const dateEl = document.getElementById('date');
const timeEl = document.getElementById('time');
function tick() {
  if (!dateEl || !timeEl) return;
  const now = new Date();
  dateEl.textContent = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  timeEl.textContent = now.toLocaleTimeString('en-US');
}
tick();
setInterval(tick, 1000);

// Fade the scroll hint once you start scrolling
const hint = document.querySelector('.scroll-hint');
if (hint) addEventListener('scroll', () => hint.classList.toggle('hidden', scrollY > 40), { passive: true });

// Hand-drawn pencil borders. Each .sketch box gets a wobbly rounded rectangle,
// redrawn when it resizes, and re-sketched every 0.25s while hovered.
const SVGNS = 'http://www.w3.org/2000/svg';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function outline(w, h, r) {
  const pts = [], step = 28;
  const line = (x1, y1, x2, y2) => {
    const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / step));
    for (let i = 0; i < n; i++) pts.push([x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n]);
  };
  const arc = (cx, cy, a0) => {
    for (let i = 0; i < 4; i++) {
      const a = (a0 + 90 * i / 4) * Math.PI / 180;
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  };
  line(r, 0, w - r, 0);     arc(w - r, r, -90);
  line(w, r, w, h - r);     arc(w - r, h - r, 0);
  line(w - r, h, r, h);     arc(r, h - r, 90);
  line(0, h - r, 0, r);     arc(r, r, 180);
  return pts;
}

function roughPath(w, h, r, wobble) {
  const base = outline(w, h, r);
  // overlap the start a little, like a pencil line that doesn't quite close neatly
  const pts = base.concat(base.slice(0, 3));
  let dx = 0, dy = 0;
  const p = pts.map(([x, y]) => {
    dx = dx * 0.55 + (Math.random() - 0.5) * wobble;
    dy = dy * 0.55 + (Math.random() - 0.5) * wobble;
    return [x + dx, y + dy];
  });
  p[0][0] += 2; p[p.length - 1][0] += 6 * Math.random();
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

function sketch(el) {
  let svg = el.querySelector(':scope > .sketch-line');
  if (!svg) {
    svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('class', 'sketch-line');
    svg.setAttribute('aria-hidden', 'true');
    svg.append(document.createElementNS(SVGNS, 'path'), document.createElementNS(SVGNS, 'path'));
    el.prepend(svg);
  }
  const w = el.offsetWidth, h = el.offsetHeight;
  const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 24, w / 2, h / 2);
  svg.setAttribute('viewBox', `-4 -4 ${w + 8} ${h + 8}`);
  const [a, b] = svg.children;
  a.setAttribute('d', roughPath(w, h, r, 2.4));
  b.setAttribute('d', roughPath(w, h, r, 3.2));
}

const boxes = document.querySelectorAll('.sketch');
const ro = new ResizeObserver(entries => entries.forEach(e => sketch(e.target)));
boxes.forEach(el => { sketch(el); ro.observe(el); });

// Notepad paper behind the photo: pencil ruled lines and a margin line.
// It sits underneath the picture, which is shown exactly as it is.
function drawNotepad(el) {
  let svg = el.querySelector(':scope > .notepad');
  if (!svg) {
    svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('class', 'notepad');
    svg.setAttribute('aria-hidden', 'true');
    el.prepend(svg);
  }
  const w = el.offsetWidth, h = el.offsetHeight, gap = 22;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  let html = '';
  for (let y = gap * 1.6; y < h - 8; y += gap) {
    html += `<path class="rule" transform="translate(0 ${(y - 3).toFixed(1)})" d="${roughLine(w, 1.4)}"/>`;
  }
  const m = Math.round(w * 0.14);
  html += `<path class="margin" transform="translate(${m + 3} 0) rotate(90)" d="${roughLine(h, 1.4)}"/>`;
  svg.innerHTML = html;
}

// The photo frame and its paper wobble all the time; the other boxes only while hovered
document.querySelectorAll('.photo-frame').forEach(el => {
  drawNotepad(el);
  new ResizeObserver(() => drawNotepad(el)).observe(el);
  if (!calm) setInterval(() => { sketch(el); drawNotepad(el); }, 250);
});

document.querySelectorAll('.sketch:not(.photo-frame)').forEach(el => {
  let timer;
  const start = () => { if (calm || timer) return; sketch(el); timer = setInterval(() => sketch(el), 250); };
  const stop = () => { clearInterval(timer); timer = null; };
  el.addEventListener('mouseenter', start);
  el.addEventListener('mouseleave', stop);
  el.addEventListener('focus', start);
  el.addEventListener('blur', stop);
});

// Pencil stars (the little separators), each drawn slightly differently
function scribbleStar() {
  const j = () => (Math.random() - 0.5) * 0.7;
  const tilt = (Math.random() - 0.5) * 0.35, pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 1.9 : 4.4, a = -Math.PI / 2 + tilt + i * Math.PI / 5;
    pts.push([5 + r * Math.cos(a) + j(), 5.3 + r * Math.sin(a) + j()]);
  }
  pts.push([pts[0][0] + 0.5 + j(), pts[0][1] + 0.6 + j()]); // overshoot, like a pencil that doesn't quite close
  return 'M' + pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join(' L');
}
document.querySelectorAll('.pdot').forEach(el => {
  el.innerHTML = `<svg viewBox="0 0 10 10"><path d="${scribbleStar()}"/></svg>`;
});

// Pencil divider lines between entries
function roughLine(w, wobble) {
  const n = Math.max(2, Math.round(w / 30)), p = [];
  let dy = 0;
  for (let i = 0; i <= n; i++) {
    dy = dy * 0.6 + (Math.random() - 0.5) * wobble;
    p.push([w * i / n + (Math.random() - 0.5) * 2, 3 + dy]);
  }
  p[0][0] = -2 + Math.random() * 3; p[n][0] = w + Math.random() * 3 - 1;
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
    d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}
function drawRule(el) {
  let svg = el.querySelector(':scope > .pline');
  if (!svg) {
    svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('class', 'pline');
    svg.setAttribute('aria-hidden', 'true');
    svg.append(document.createElementNS(SVGNS, 'path'), document.createElementNS(SVGNS, 'path'));
    el.prepend(svg);
  }
  const w = el.offsetWidth;
  svg.setAttribute('viewBox', `0 0 ${w} 6`);
  svg.children[0].setAttribute('d', roughLine(w, 1.6));
  svg.children[1].setAttribute('d', roughLine(w, 2));
}
const rules = document.querySelectorAll('.entry + .entry, .crow + .crow');
const rro = new ResizeObserver(entries => entries.forEach(e => drawRule(e.target)));
rules.forEach(el => { drawRule(el); rro.observe(el); });

// Sections ease in as they come into view
const io = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));
