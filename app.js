const $ = id => document.getElementById(id);
const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
const round = v => Math.round(v * 10) / 10;
const clone = o => JSON.parse(JSON.stringify(o));
const randHex = () => '#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const DEFAULT = {
  type: 'linear', angle: 135,
  stops: [
    { color: '#B91C1C', pos: 0 },
    { color: '#FB923C', pos: 55 },
    { color: '#FDE047', pos: 100 }
  ],
  anim: false, speed: 6, grain: false, glow: false, ambient: 0.6,
  overlay: { color: '#000000', op: 0, blend: 'normal' }
};

const PRESETS = {
  'Ember':      { type: 'linear', angle: 135, stops: [{ color: '#111111', pos: 0 }, { color: '#B91C1C', pos: 100 }] },
  'Sunset':     { type: 'linear', angle: 90,  stops: [{ color: '#FDE047', pos: 0 }, { color: '#FB923C', pos: 50 }, { color: '#EF4444', pos: 100 }] },
  'Midnight':   { type: 'radial', angle: 0,   stops: [{ color: '#1f2937', pos: 0 }, { color: '#111111', pos: 100 }] },
  'Core':       { type: 'radial', angle: 0,   stops: [{ color: '#FACC15', pos: 0 }, { color: '#FB923C', pos: 35 }, { color: '#B91C1C', pos: 70 }, { color: '#111111', pos: 100 }] },
  'Neon Conic': { type: 'conic',  angle: 0,   stops: [{ color: '#B91C1C', pos: 0 }, { color: '#FB923C', pos: 33 }, { color: '#FDE047', pos: 66 }, { color: '#B91C1C', pos: 100 }] },
  'Ink':        { type: 'linear', angle: 180, stops: [{ color: '#ff4d5a', pos: 0 }, { color: '#111111', pos: 60 }, { color: '#111111', pos: 100 }] },
  'Ash':        { type: 'linear', angle: 45,  stops: [{ color: '#f5f5f5', pos: 0 }, { color: '#6b7280', pos: 50 }, { color: '#111111', pos: 100 }] },
  'Ember Glow': { type: 'radial', angle: 0,   stops: [{ color: '#FDE047', pos: 0 }, { color: '#EF4444', pos: 45 }, { color: '#450a0a', pos: 100 }] }
};

let state = clone(DEFAULT);
let lastSaved = JSON.stringify(state);
const undoStack = [], redoStack = [];
let dragIdx = -1;

// Colour maths
function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgba(h, a) { const [r, g, b] = hexToRgb(h); return `rgba(${r},${g},${b},${a})`; }
function lum(h) {
  const [r, g, b] = hexToRgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); }

// CSS builders (take any state-like object so presets and saves can reuse them)
const sortedOf = st => [...st.stops].sort((a, b) => a.pos - b.pos);
const stopListOf = st => sortedOf(st).map(s => `${s.color} ${round(s.pos)}%`).join(', ');
function gradientOf(st) {
  if (st.type === 'radial') return `radial-gradient(circle at center, ${stopListOf(st)})`;
  if (st.type === 'conic') return `conic-gradient(from ${st.angle}deg, ${stopListOf(st)})`;
  return `linear-gradient(${st.angle}deg, ${stopListOf(st)})`;
}
function layersCSS() {
  const g = gradientOf(state);
  const o = state.overlay;
  if (o.op <= 0) return g;
  const wash = rgba(o.color, o.op);
  return `linear-gradient(${wash}, ${wash}), ${g}`;
}

// Painting
function paint() {
  const el = $('preview');
  el.style.backgroundImage = layersCSS();
  el.style.backgroundBlendMode = state.overlay.op > 0 ? `${state.overlay.blend}, normal` : 'normal';
  el.classList.toggle('grain', state.grain);
  el.classList.toggle('animate', state.anim);
  el.style.setProperty('--speed', `${state.speed}s`);
  el.style.boxShadow = state.glow ? `0 0 90px ${sortedOf(state)[0].color}` : 'none';

  document.querySelectorAll('[data-type]').forEach(b => b.classList.toggle('on', b.dataset.type === state.type));
  $('angle').value = state.angle;
  $('angle').disabled = state.type === 'radial';
  $('angleVal').textContent = `${state.angle}°`;

  $('anim').checked = state.anim;
  $('speed').value = state.speed;
  $('speedVal').textContent = `${state.speed}s`;
  $('grain').checked = state.grain;
  $('glow').checked = state.glow;
  $('ambient').value = state.ambient;
  $('ambientVal').textContent = `${Math.round(state.ambient * 100)}%`;

  $('overlayColor').value = state.overlay.color;
  $('overlayOp').value = state.overlay.op;
  $('overlayVal').textContent = `${Math.round(state.overlay.op * 100)}%`;
  $('blend').value = state.overlay.blend;

  $('count').textContent = `${state.stops.length} stops`;
  $('reverse').disabled = false;

  paintBar();
  paintSwatches();
  paintContrast();
  renderOutput();
  $('liveCss').textContent = `background: ${layersCSS()};`;
  ambientColors = state.stops.map(s => s.color);
}

function paintBar() {
  const bar = $('bar');
  bar.style.backgroundImage = `linear-gradient(90deg, ${stopListOf(state)})`;
  bar.innerHTML = '';
  state.stops.forEach((s, i) => {
    const m = document.createElement('div');
    m.className = 'marker';
    m.dataset.i = i;
    m.style.left = `${s.pos}%`;
    m.style.background = s.color;
    m.title = `${s.color} at ${round(s.pos)}%`;
    bar.appendChild(m);
  });
}

function paintSwatches() {
  $('swatches').innerHTML = sortedOf(state).map(s => `<div style="background:${s.color}" title="${s.color}"></div>`).join('');
}

function paintContrast() {
  const text = $('textColor').value;
  $('sample').style.color = text;
  const worst = Math.min(...state.stops.map(s => ratio(s.color, text)));
  const grade = worst >= 7 ? 'AAA' : worst >= 4.5 ? 'AA' : worst >= 3 ? 'AA large text only' : 'fails';
  $('contrast').textContent = `Worst case across stops: ${worst.toFixed(2)}:1 (${grade})`;
}

function renderStops() {
  $('stops').innerHTML = state.stops.map((s, i) => `
    <div class="stop">
      <input type="color" data-role="color" data-i="${i}" value="${s.color}">
      <input type="text" data-role="hex" data-i="${i}" value="${s.color}">
      <input type="number" min="0" max="100" step="1" data-role="pos" data-i="${i}" value="${round(s.pos)}">
      <button data-role="remove" data-i="${i}" ${state.stops.length <= 2 ? 'disabled' : ''}>✕</button>
    </div>`).join('');
}

function renderOutput() {
  const fmt = $('format').value;
  let text = '';
  if (fmt === 'css') {
    text = `background: ${layersCSS()};`;
    if (state.overlay.op > 0) text += `\nbackground-blend-mode: ${state.overlay.blend}, normal;`;
  }
  if (fmt === 'tailwind') text = `bg-[${layersCSS().replace(/ /g, '_')}]`;
  if (fmt === 'svg') {
    const a = state.angle * Math.PI / 180;
    const dx = Math.sin(a), dy = -Math.cos(a);
    const [x1, y1, x2, y2] = [0.5 - dx / 2, 0.5 - dy / 2, 0.5 + dx / 2, 0.5 + dy / 2].map(v => v.toFixed(3));
    const stops = sortedOf(state).map(s => `      <stop offset="${round(s.pos) / 100}" stop-color="${s.color}"/>`).join('\n');
    text = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200">\n  <defs>\n    <linearGradient id="g" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">\n${stops}\n    </linearGradient>\n  </defs>\n  <rect width="100%" height="100%" fill="url(#g)"/>\n</svg>`;
  }
  if (fmt === 'hex') text = sortedOf(state).map(s => s.color).join('\n');
  $('out').value = text;
}

function live() { paint(); }

// History
function commit() {
  const now = JSON.stringify(state);
  if (now !== lastSaved) {
    undoStack.push(lastSaved);
    if (undoStack.length > 80) undoStack.shift();
    lastSaved = now;
    redoStack.length = 0;
  }
}
function structural() { renderStops(); live(); commit(); }
function setState(next) { state = next; structural(); }
function restore(json) { state = JSON.parse(json); lastSaved = json; renderStops(); live(); }
function undo() {
  if (!undoStack.length) return toast('Nothing to undo');
  redoStack.push(JSON.stringify(state));
  restore(undoStack.pop());
}
function redo() {
  if (!redoStack.length) return toast('Nothing to redo');
  undoStack.push(JSON.stringify(state));
  restore(redoStack.pop());
}
$('undo').onclick = undo;
$('redo').onclick = redo;

// Panel switching
function showPanel(name) {
  document.querySelectorAll('.rail button').forEach(b => b.classList.toggle('active', b.dataset.panel === name));
  document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === `panel-${name}`));
}
document.querySelectorAll('.rail button').forEach(b => b.onclick = () => showPanel(b.dataset.panel));

// Type
document.querySelectorAll('[data-type]').forEach(b => b.onclick = () => {
  state.type = b.dataset.type; live(); commit();
});
$('angle').oninput = e => { state.angle = +e.target.value; live(); };
$('angle').onchange = commit;

// Stops: list controls
$('stops').addEventListener('input', e => {
  const i = +e.target.dataset.i, role = e.target.dataset.role;
  if (role === 'color') {
    state.stops[i].color = e.target.value;
    e.target.parentElement.querySelector('[data-role=hex]').value = e.target.value;
    live();
  }
  if (role === 'pos') { state.stops[i].pos = clamp(+e.target.value); live(); }
});
$('stops').addEventListener('change', e => {
  const i = +e.target.dataset.i, role = e.target.dataset.role;
  if (role === 'hex' && /^#[0-9a-fA-F]{6}$/.test(e.target.value.trim())) {
    state.stops[i].color = e.target.value.trim().toLowerCase();
  }
  if (role === 'pos') state.stops[i].pos = clamp(+e.target.value);
  if (role) structural();
});
$('stops').addEventListener('click', e => {
  if (e.target.dataset.role === 'remove' && state.stops.length > 2) {
    state.stops.splice(+e.target.dataset.i, 1);
    structural();
  }
});
$('addStop').onclick = () => {
  if (state.stops.length >= 6) return toast('Maximum 6 stops');
  state.stops.push({ color: randHex(), pos: 50 });
  structural();
};
$('reverse').onclick = () => {
  state.stops.forEach(s => s.pos = 100 - s.pos);
  structural();
  toast('Stops reversed');
};
$('even').onclick = () => {
  const n = state.stops.length;
  state.stops = sortedOf(state).map((s, i) => ({ color: s.color, pos: Math.round(i * 100 / (n - 1)) }));
  structural();
  toast('Stops spaced evenly');
};

// Draggable markers on the bar
$('bar').addEventListener('pointerdown', e => {
  const m = e.target.closest('.marker');
  if (m) { dragIdx = +m.dataset.i; e.preventDefault(); return; }
  if (state.stops.length >= 6) return toast('Maximum 6 stops');
  const r = $('bar').getBoundingClientRect();
  state.stops.push({ color: randHex(), pos: Math.round(clamp((e.clientX - r.left) / r.width * 100)) });
  structural();
});
window.addEventListener('pointermove', e => {
  if (dragIdx < 0) return;
  const r = $('bar').getBoundingClientRect();
  const pos = Math.round(clamp((e.clientX - r.left) / r.width * 100));
  state.stops[dragIdx].pos = pos;
  const input = document.querySelector(`[data-role=pos][data-i="${dragIdx}"]`);
  if (input) input.value = pos;
  live();
});
window.addEventListener('pointerup', () => {
  if (dragIdx >= 0) { dragIdx = -1; structural(); }
});

// Motion
$('anim').onchange = e => { state.anim = e.target.checked; live(); commit(); };
$('speed').oninput = e => { state.speed = +e.target.value; live(); };
$('speed').onchange = commit;
$('grain').onchange = e => { state.grain = e.target.checked; live(); commit(); };
$('glow').onchange = e => { state.glow = e.target.checked; live(); commit(); };
$('ambient').oninput = e => { state.ambient = +e.target.value; live(); };
$('ambient').onchange = commit;

// Overlay
$('overlayColor').oninput = e => { state.overlay.color = e.target.value; live(); };
$('overlayColor').onchange = commit;
$('overlayOp').oninput = e => { state.overlay.op = +e.target.value; live(); };
$('overlayOp').onchange = commit;
$('blend').onchange = e => { state.overlay.blend = e.target.value; live(); commit(); };

// Presets and shuffle
function renderPresets() {
  $('presets').innerHTML = Object.keys(PRESETS).map(n => {
    const css = gradientOf(PRESETS[n]);
    return `<button data-preset="${esc(n)}" style="background:${css}">${esc(n)}</button>`;
  }).join('');
}
$('presets').addEventListener('click', e => {
  const name = e.target.dataset.preset;
  if (!name) return;
  const p = clone(PRESETS[name]);
  setState({ ...clone(state), type: p.type, angle: p.angle, stops: p.stops });
  toast(`Preset: ${name}`);
});
function shuffle() {
  const types = ['linear', 'radial', 'conic'];
  const n = 2 + Math.floor(Math.random() * 4);
  setState({
    ...clone(state),
    type: types[Math.floor(Math.random() * types.length)],
    angle: Math.floor(Math.random() * 360),
    stops: Array.from({ length: n }, (_, i) => ({ color: randHex(), pos: Math.round(i * 100 / (n - 1)) }))
  });
}
$('shuffle').onclick = shuffle;

// Contrast
$('textColor').oninput = paintContrast;

// Export
$('format').onchange = renderOutput;
$('copy').onclick = () => copyText($('out').value);
$('download').onclick = () => {
  const fmt = $('format').value;
  const files = {
    css: ['gradient.css', 'text/css'],
    tailwind: ['gradient.txt', 'text/plain'],
    svg: ['gradient.svg', 'image/svg+xml'],
    hex: ['palette.txt', 'text/plain']
  };
  const [name, type] = files[fmt];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([$('out').value], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast(`Downloaded ${name}`);
};
function copyText(t) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(t).then(() => toast('Copied to clipboard'), () => fallbackCopy(t));
  } else {
    fallbackCopy(t);
  }
}
function fallbackCopy(t) {
  const ta = document.createElement('textarea');
  ta.value = t;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand('copy');
  ta.remove();
  toast(ok ? 'Copied to clipboard' : 'Copy failed. Select the text and copy it manually');
}

// Saved gradients (this browser only)
const favs = () => { try { return JSON.parse(localStorage.getItem('gs-favs') || '[]'); } catch { return []; } };
const saveFavs = list => { try { localStorage.setItem('gs-favs', JSON.stringify(list)); } catch {} };
function renderFavs() {
  const list = favs();
  $('favs').innerHTML = list.length
    ? list.map((f, i) => `<span class="chip"><button data-load="${i}">${esc(f.name)}</button><button data-del="${i}">✕</button></span>`).join('')
    : '<span class="note">No saved gradients yet.</span>';
}
$('saveFav').onclick = () => {
  const name = prompt('Name this gradient:', `Gradient ${favs().length + 1}`);
  if (!name) return;
  const list = favs();
  list.unshift({ name: name.trim().slice(0, 30), state: clone(state) });
  saveFavs(list.slice(0, 12));
  renderFavs();
  toast('Saved');
};
$('favs').addEventListener('click', e => {
  const load = e.target.dataset.load, del = e.target.dataset.del;
  if (load !== undefined) setState(clone(favs()[+load].state));
  if (del !== undefined) {
    const list = favs();
    list.splice(+del, 1);
    saveFavs(list);
    renderFavs();
  }
});

// Keyboard shortcuts
const PANELS = ['type', 'stops', 'motion', 'overlay', 'presets', 'contrast', 'favs', 'export'];
document.addEventListener('keydown', e => {
  if (e.target.matches('input, textarea, select')) return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); undo(); }
  else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); redo(); }
  else if (k === 'r') shuffle();
  else if (/^[1-8]$/.test(k)) showPanel(PANELS[+k - 1]);
});

// Toast
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('show'), 1600);
}

// Ambient background: drifting glows in the gradient's colours, plus a grid and sparks
const bg = $('bg'), g = bg.getContext('2d');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let ambientColors = ['#B91C1C'];
const blobs = Array.from({ length: 6 }, (_, i) => ({
  sp: 0.05 + Math.random() * 0.07,
  ph: Math.random() * Math.PI * 2,
  r: 0.35 + Math.random() * 0.3,
  i
}));
const sparks = Array.from({ length: 70 }, () => ({
  x: Math.random(), y: Math.random(), v: 0.0002 + Math.random() * 0.0006,
  s: 1 + Math.random() * 2, tw: 1 + Math.random() * 2, ph: Math.random() * 6
}));

function resizeBg() { bg.width = innerWidth; bg.height = innerHeight; }
resizeBg();
addEventListener('resize', resizeBg);

function drawBg(t) {
  const W = bg.width, H = bg.height;
  g.fillStyle = '#0a0a0a';
  g.fillRect(0, 0, W, H);

  const amt = state.ambient;
  if (amt > 0) {
    const cols = ambientColors.length ? ambientColors : ['#B91C1C'];
    blobs.forEach(b => {
      const cx = (0.5 + 0.42 * Math.sin(t * b.sp + b.ph)) * W;
      const cy = (0.5 + 0.38 * Math.cos(t * b.sp * 0.7 + b.ph * 1.3)) * H;
      const r = b.r * Math.max(W, H);
      const c = cols[b.i % cols.length];
      const grd = g.createRadialGradient(cx, cy, 0, cx, cy, r);
      grd.addColorStop(0, rgba(c, 0.26 * amt));
      grd.addColorStop(1, rgba(c, 0));
      g.fillStyle = grd;
      g.fillRect(0, 0, W, H);
    });
  }

  g.strokeStyle = 'rgba(255,255,255,0.035)';
  g.lineWidth = 1;
  g.beginPath();
  for (let x = 0; x < W; x += 48) { g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, H); }
  for (let y = 0; y < H; y += 48) { g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); }
  g.stroke();

  sparks.forEach(s => {
    if (!reduceMotion) { s.y -= s.v; if (s.y < 0) { s.y = 1; s.x = Math.random(); } }
    const a = (0.3 + 0.7 * Math.abs(Math.sin(t * s.tw + s.ph))) * amt;
    g.fillStyle = `rgba(255,255,255,${0.5 * a})`;
    g.fillRect(s.x * W, s.y * H, s.s, s.s);
  });
}

function frame(ms) {
  drawBg(ms / 1000);
  if (!reduceMotion) requestAnimationFrame(frame);
}

// Start
renderStops();
renderPresets();
renderFavs();
live();
requestAnimationFrame(frame);