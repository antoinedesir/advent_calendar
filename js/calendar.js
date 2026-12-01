import { DAYS, IMAGE_PATH, cardPath, parseCard, renderMarkdown } from './card-format.js';

// ---------- settings ----------

const YEAR = 2026;
// The GitHub repository. It is used by the "add your card" links.
const REPO_URL = 'https://github.com/antoinedesir/advent_calendar';

// ---------- which doors may be opened ----------
// Door N opens on December N. Everything is unlocked on your own machine
// (localhost) and with ?preview. Use ?date=2026-12-07 to simulate a day.

const params = new URLSearchParams(location.search);
const isLocal = ['localhost', '127.0.0.1', ''].includes(location.hostname);
const simulated = params.get('date') ? new Date(`${params.get('date')}T12:00:00`) : null;
const now = simulated && !isNaN(simulated) ? simulated : new Date();
const unlockAll = params.has('preview') || (isLocal && !simulated);

const doorDate = (day) => new Date(YEAR, 11, day);
const isUnlocked = (day) => unlockAll || now >= doorDate(day);
const isToday = (day) =>
  now.getFullYear() === YEAR && now.getMonth() === 11 && now.getDate() === day;

// ---------- doors already opened by this visitor ----------

const STORE = `advent-${YEAR}-opened`;
let opened = new Set();
try {
  opened = new Set(JSON.parse(localStorage.getItem(STORE) || '[]'));
} catch { /* storage unavailable: doors simply look unopened */ }
const remember = (day) => {
  opened.add(day);
  try { localStorage.setItem(STORE, JSON.stringify([...opened])); } catch { /* ignore */ }
};

// ---------- load the 25 cards ----------

const grid = document.getElementById('grid');
const notice = document.getElementById('notice');
const cards = new Map();

async function loadCard(day) {
  try {
    const res = await fetch(cardPath(day), { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status);
    return parseCard(await res.text());
  } catch {
    return { error: 'unreachable' };
  }
}

function renderDoor(day) {
  const card = cards.get(day);
  const filled = card && card.filled && !card.error;
  const unlocked = isUnlocked(day);
  const door = document.createElement('button');
  door.type = 'button';
  door.className = 'door';
  door.dataset.day = day;

  let state, label;
  if (!filled) { state = 'free'; label = 'free'; }
  else if (!unlocked) { state = 'sealed'; label = 'sealed'; }
  else if (opened.has(day)) { state = 'opened'; label = card.from; }
  else { state = 'ready'; label = 'open me'; }
  door.classList.add(`is-${state}`);
  if (!unlocked) door.classList.add('is-locked');
  if (isToday(day)) door.classList.add('is-today');

  const num = document.createElement('span');
  num.className = 'num';
  num.textContent = day;
  const meta = document.createElement('span');
  meta.className = 'meta';
  meta.textContent = label;
  door.append(num, meta);

  door.setAttribute(
    'aria-label',
    unlocked ? `Door ${day}: ${label}` : `Door ${day}, opens on December ${day}`
  );
  if (!unlocked) door.title = `Opens on December ${day}`;
  door.addEventListener('click', () => (unlocked ? openDoor(day) : refuse(door)));
  return door;
}

function refuse(door) {
  door.classList.remove('shake');
  void door.offsetWidth; // restart the animation
  door.classList.add('shake');
}

function renderGrid() {
  grid.replaceChildren(...Array.from({ length: DAYS }, (_, i) => renderDoor(i + 1)));
}

// ---------- the card viewer ----------

const viewer = document.getElementById('viewer');
const flip = viewer.querySelector('.flip');
const frontNum = viewer.querySelector('.front .num');
const back = viewer.querySelector('.back-content');
let flipTimer;

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
};

function fillBack(day) {
  const card = cards.get(day);
  back.replaceChildren();
  back.classList.toggle('is-message', Boolean(card && card.message && !card.error));
  if (!card || card.error || !card.filled) {
    back.append(
      el('p', 'eyebrow', `Dec ${day}`),
      el('h2', '', 'This door is still empty'),
      el('p', 'empty', 'Nobody has claimed it yet. It could be yours.')
    );
    if (REPO_URL) {
      const p = el('p', 'more');
      const a = el('a', '', 'Add your card');
      a.href = `${REPO_URL}#readme`;
      p.append(a);
      back.append(p);
    }
    return;
  }
  back.append(el('p', 'eyebrow', `Dec ${day}`));
  if (card.title) back.append(el('h2', '', card.title));
  const byline = [card.by, card.year].filter(Boolean).join(' · ');
  if (byline) back.append(el('p', 'byline', byline));
  if (IMAGE_PATH.test(card.image)) {
    const a = el('a', 'picture');
    a.href = card.image;
    a.target = '_blank';
    a.rel = 'noopener';
    a.title = 'See the picture full size';
    const img = el('img');
    img.src = card.image;
    img.alt = card.body.replace(/[*_>]/g, '').slice(0, 120);
    a.append(img);
    back.append(a);
  }
  const body = el('div', 'text');
  body.innerHTML = renderMarkdown(card.body); // renderMarkdown escapes all HTML
  back.append(body);
  if (/^https?:\/\//.test(card.link)) {
    const p = el('p', 'more');
    const a = el('a', '', 'Follow the link');
    a.href = card.link;
    a.target = '_blank';
    a.rel = 'noopener';
    p.append(a);
    back.append(p);
  }
  if (card.from) back.append(el('p', 'author', `— ${card.from}`));
}

function openDoor(day) {
  frontNum.textContent = day;
  fillBack(day);
  flip.classList.remove('flipped');
  viewer.showModal();
  clearTimeout(flipTimer);
  flipTimer = setTimeout(() => flip.classList.add('flipped'), 450);
  const card = cards.get(day);
  if (card && card.filled && !card.error && !opened.has(day)) {
    remember(day);
    grid.querySelector(`[data-day="${day}"]`)?.replaceWith(renderDoor(day));
  }
}

viewer.querySelector('.front').addEventListener('click', () => flip.classList.add('flipped'));
viewer.querySelector('.close').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', (e) => { if (e.target === viewer) viewer.close(); });
viewer.addEventListener('close', () => clearTimeout(flipTimer));

// ---------- start ----------

// Cards are reloaded every minute, so a calendar left open on a screen
// fills in by itself as pull requests are merged.
const REFRESH_MS = 60_000;
let snapshot = '';

async function refresh() {
  const loaded = await Promise.all(Array.from({ length: DAYS }, (_, i) => loadCard(i + 1)));
  const unreachable = loaded.every((c) => c.error === 'unreachable');
  if (unreachable && snapshot) return; // a network blip: keep what is on screen
  notice.hidden = !unreachable;
  if (unreachable) {
    notice.textContent =
      'The cards could not be loaded. If you opened index.html directly, run ' +
      '"python3 -m http.server" in this folder and visit http://localhost:8000 instead.';
  }
  const next = JSON.stringify(loaded);
  if (next === snapshot) return;
  snapshot = next;
  loaded.forEach((card, i) => cards.set(i + 1, card));
  renderGrid();
}

renderGrid(); // doors appear immediately, then fill in
refresh();
setInterval(() => { if (!document.hidden) refresh(); }, REFRESH_MS);

if (REPO_URL) {
  for (const a of document.querySelectorAll('[data-repo]')) {
    a.href = REPO_URL + (a.dataset.repo || '');
    a.hidden = false;
  }
}

// ---------- theme ----------

const root = document.documentElement;
document.getElementById('theme').addEventListener('click', () => {
  const dark = root.dataset.theme
    ? root.dataset.theme === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark';
  try { localStorage.setItem('advent-theme', root.dataset.theme); } catch { /* ignore */ }
});

// ---------- snow ----------

const canvas = document.getElementById('snow');
const ctx = canvas.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)');
let flakes = [];
let width = 0;
let height = 0;
let frame;

function resize() {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  width = innerWidth;
  height = innerHeight;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  const count = Math.round(Math.min(140, (width * height) / 9000));
  flakes = Array.from({ length: count }, () => newFlake(true));
}

function newFlake(anywhere) {
  const depth = Math.random(); // 0 = far, 1 = near
  return {
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : -8,
    r: 0.8 + depth * 2.4,
    speed: 0.25 + depth * 0.9,
    sway: Math.random() * Math.PI * 2,
    swaySpeed: 0.004 + Math.random() * 0.012,
    alpha: 0.35 + depth * 0.55,
  };
}

function draw() {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = getComputedStyle(root).getPropertyValue('--snow').trim() || '#fff';
  for (const f of flakes) {
    ctx.globalAlpha = f.alpha;
    ctx.beginPath();
    ctx.arc(f.x + Math.sin(f.sway) * 12 * (f.r / 3), f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function tick() {
  for (let i = 0; i < flakes.length; i++) {
    const f = flakes[i];
    f.y += f.speed;
    f.sway += f.swaySpeed;
    if (f.y > height + 8) flakes[i] = newFlake(false);
  }
  draw();
  frame = requestAnimationFrame(tick);
}

function startSnow() {
  cancelAnimationFrame(frame);
  resize();
  if (still.matches) draw(); // a still snowfall, no motion
  else tick();
}

addEventListener('resize', startSnow);
still.addEventListener('change', startSnow);
document.addEventListener('visibilitychange', () => {
  cancelAnimationFrame(frame);
  if (!document.hidden && !still.matches) tick();
});
startSnow();
