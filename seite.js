'use strict';
const D = window.HOUSE, $ = i => document.getElementById(i), INK = '#14281b', YOU = '#e8401c', PEAK = '#2458d6', RIGHT = '#a8329a';
const still = matchMedia('(prefers-reduced-motion:reduce)');
const num = n => n.toLocaleString('en-US'), pct = v => v === 0 ? '0%' : (100 * v).toFixed(100 * v < 1 ? 2 : 1) + '%';
const the = c => (/^(United|Netherlands|Philippines)/.test(D.land[c].name) ? 'the ' : '') + D.land[c].name;

/* ---------- data ---------- */
function bytes(b64) { return Uint8Array.from(atob(b64), c => c.charCodeAt(0)); }
function unpack(b64) {
  const b = bytes(b64), r = []; let i = 0;
  while (i < b.length) {
    const c = D.codes[b[i++]], n = b[i++], d = [];
    for (let j = 0; j < n; j++) { const m = b[i++], p = []; for (let k = 0; k < m; k++) p.push([b[i++], b[i++]]); d.push(p); }
    r.push({ c, d });
  }
  return r;
}
const ALL = unpack(D.houses), CROSSED = unpack(D.xhouses);

/* ---------- geometry (same rules as skripte/kern.py and skripte/zonen.py) ---------- */
function rdp(p, eps) {
  if (p.length < 3) return p.slice();
  const [ax, ay] = p[0], [bx, by] = p[p.length - 1], n = Math.hypot(bx - ax, by - ay); let m = 0, k = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const d = n > 1 ? Math.abs((bx - ax) * (ay - p[i][1]) - (ax - p[i][0]) * (by - ay)) / n : Math.hypot(p[i][0] - ax, p[i][1] - ay);
    if (d > m) { m = d; k = i; }
  }
  return m > eps ? rdp(p.slice(0, k + 1), eps).slice(0, -1).concat(rdp(p.slice(k), eps)) : [p[0], p[p.length - 1]];
}
function box(d) {
  let a = 1e9, b = 1e9, c = -1e9, e = -1e9;
  for (const s of d) for (const [x, y] of s) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); e = Math.max(e, y); }
  return { x: a, y: b, w: Math.max(1, c - a), h: Math.max(1, e - b) };
}
function norm(d) { const b = box(d), f = 255 / Math.max(b.w, b.h); return d.map(s => s.map(([x, y]) => [(x - b.x) * f + (255 - b.w * f) / 2, 255 - (b.y + b.h - y) * f])); }
function first(d) { const b = box(d), [x, y] = d[0][0]; return [(x - b.x) / b.w, (y - b.y) / b.h]; }
function zone([x, y]) { return y < .2 ? 'peak' : x >= .65 ? 'right' : x < .35 && y < .8 ? 'eave' : x < .35 ? 'foot' : 'mid'; }
function crossed(d) {
  const meets = (a, b, c, e) => {
    const ax = b[0] - a[0], ay = b[1] - a[1], bx = e[0] - c[0], by = e[1] - c[1], n = ax * by - ay * bx; if (!n) return null;
    const cx = c[0] - a[0], cy = c[1] - a[1]; return [(cx * by - cy * bx) / n, (cx * ay - cy * ax) / n];
  };
  const B = box(d), P = [];
  for (const s of d) for (let i = 1; i < s.length; i++) { const [a, b] = [s[i - 1], s[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); for (let k = 0; k <= n; k++) P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
  for (const eps of [8, 14, 22]) {
    const f = [], g = [];
    d.forEach((s, i) => { const q = rdp(s, eps); for (let k = 1; k < q.length; k++) { let a = q[k - 1], b = q[k]; const t = (b[0] - a[0]) * (b[1] - a[1]); if (!t) continue; if (a[1] > b[1]) [a, b] = [b, a]; (t > 0 ? f : g).push([a, b, i]); } });
    for (const [a, b, i] of f) for (const [c, e, j] of g) {
      const z = meets(a, b, c, e); if (!z || z.some(v => v < .12 || v > .88)) continue;
      const w = (c[0] + b[0] - a[0] - e[0]) / 2, h = (b[1] + e[1] - a[1] - c[1]) / 2; if (w < 10 || h < 10) continue;
      const mid = Math.max(Math.abs(z[0] - .5), Math.abs(z[1] - .5)), foot = (B.y + B.h - Math.max(b[1], e[1])) / B.h;
      if (w / B.w < .48 || h / B.h < .25 || foot > .3 || mid > (i === j ? .36 : .3)) continue;
      const tol = .13 * Math.max(w, h) + 2; let ok = 0;
      for (const [u, v] of [[a, e], [c, b], [a, c], [e, b]]) for (let k = 0; k < 9; k++) { const t = (k + .5) / 9, x = u[0] + t * (v[0] - u[0]), y = u[1] + t * (v[1] - u[1]); if (P.some(p => Math.abs(p[0] - x) < tol && Math.abs(p[1] - y) < tol)) ok++; }
      const top = Math.min(...P.filter(p => p[0] >= a[0] - .3 * w && p[0] <= c[0] + .3 * w).map(p => p[1]));
      const skew = Math.max(Math.abs(a[0] - e[0]) / w, Math.abs(c[0] - b[0]) / w, Math.abs(a[1] - c[1]) / h, Math.abs(b[1] - e[1]) / h);
      if (ok / 36 >= (i === j ? .6 : .7) && (Math.min(a[1], c[1]) - top) / h >= .12 && (i === j || skew <= .6)) return true;
    }
  }
  return false;
}
/* ---------- canvas helpers ---------- */
function fit(c) { const w = c.clientWidth, h = c.clientHeight, q = Math.min(2, devicePixelRatio || 1); c.width = Math.round(w * q); c.height = Math.round(h * q); const g = c.getContext('2d'); g.scale(q, q); g.lineJoin = g.lineCap = 'round'; return [g, w, h]; }
function trace(g, d, f) { for (const s of d) { if (s.length === 1) { const p = f(s[0]); g.beginPath(); g.arc(p[0], p[1], g.lineWidth / 2, 0, 7); g.fill(); continue; } g.beginPath(); s.forEach((p, k) => k ? g.lineTo(...f(p)) : g.moveTo(...f(p))); g.stroke(); } }
function hull(p) {
  p = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const h = q => { const r = []; for (const v of q) { while (r.length > 1 && x(r[r.length - 2], r[r.length - 1], v) <= 0) r.pop(); r.push(v); } r.pop(); return r; };
  return h(p).concat(h(p.reverse()));
}
function house(g, d, x, y, size, line, colour, fill = '#fff') {
  const s = size / 255, f = p => [x + p[0] * s, y - (255 - p[1]) * s], h = hull(d.flat());
  if (h.length > 2) { g.beginPath(); h.forEach((p, k) => k ? g.lineTo(...f(p)) : g.moveTo(...f(p))); g.closePath(); g.fillStyle = fill; g.fill(); }
  g.strokeStyle = g.fillStyle = colour; g.lineWidth = line; trace(g, d, f);
}
function town(g, w, h, hole, z, k = 0) {
  const row = z * 1.28; let i = 0;
  for (let y = row * .8, r = 0; y < h + row; y += row, r++) {
    g.fillStyle = '#8cc276'; g.fillRect(0, y - 1, w, z * .11);
    for (let x = -z * .3 - r % 2 * z / 2; x < w + z; x += z * 1.1) {
      const o = ALL[i++ % ALL.length], s = z * .86 * (.86 + i * 37 % 10 / 50);
      if (hole && x + s > hole.x - 4 && x < hole.x + hole.w + 4 && y > hole.y - 2 && y - s < hole.y + hole.h + 4) continue;
      const far = Math.hypot(x - w / 2, y - h / 2) / Math.max(w, h), u = k ? Math.min(1, Math.max(0, k * 2.2 - far * 1.8)) : 0;
      house(g, o.d, x, y - Math.sin(u * Math.PI) * z * .28, s, 1.25, INK);
    }
  }
}
function hop() { // the neighbours jump when a new house is finished
  if (still.matches) return; const s = performance.now(), run = t => { const k = (t - s) / 800; paintTown($('town'), $('lot'), k < 1 ? k : 0); if (k < 1) requestAnimationFrame(run); }; requestAnimationFrame(run);
}
function paintTown(c, lot, k = 0) { const [g, w, h] = fit(c), a = c.getBoundingClientRect(), b = lot.getBoundingClientRect(); town(g, w, h, { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height }, w < 600 ? 46 : 64, k); }

/* ---------- the red house ---------- */
const GOOD = ALL.map((h, i) => i).filter(i => { const d = ALL[i].d, n = d.flat().length; return d.length > 1 && d.length < 7 && n > 9 && n < 40 && box(d).h > 170 && box(d).w > 140; });
let mine = false, pick = 937 /* a plain house with a door, drawn in Brazil */, red = ALL[pick].d, at = first(red), from = ALL[pick].c;
const PHRASE = { peak: 'at the top', eave: 'on the left, partway up', foot: 'at the bottom left', right: 'on the right side', mid: 'between the left and the right side' };

function drawPile(n) {
  const c = $('pile'), [g, w, h] = fit(c), m = w * .04, s = (w - 2 * m) / 255, f = p => [m + p[0] * s, m + p[1] * s];
  if (!drawPile.back || drawPile.w !== w) { drawPile.back = document.createElement('canvas'); drawPile.back.width = c.width; drawPile.back.height = c.height; drawPile.w = w; drawPile.done = 0; }
  const b = drawPile.back.getContext('2d'), q = c.width / w; b.setTransform(q, 0, 0, q, 0, 0); b.lineJoin = b.lineCap = 'round'; b.lineWidth = 1; b.strokeStyle = `rgba(20,40,27,${Math.min(.03, w * .00006)})`; b.fillStyle = 'transparent';
  for (; drawPile.done < n; drawPile.done++) trace(b, ALL[drawPile.done].d, f);
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(drawPile.back, 0, 0); g.setTransform(q, 0, 0, q, 0, 0);
  g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 8; trace(g, red, f); g.strokeStyle = g.fillStyle = YOU; g.lineWidth = 4; trace(g, red, f); { const p = f(red[0][0]); dot(g, p[0], p[1], Math.max(8, w * .02)); }
}
function silhouette(g, x, y, w, h) { g.strokeStyle = '#b9c4b6'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y + h * .42); g.lineTo(x + w * .5, y); g.lineTo(x + w, y + h * .42); g.closePath(); g.moveTo(x + w * .06, y + h * .42); g.lineTo(x + w * .06, y + h); g.lineTo(x + w * .94, y + h); g.lineTo(x + w * .94, y + h * .42); g.stroke(); }
function drawStarts() {
  const c = $('with').value, [g, w, h] = fit($('starts')), m = 22, s = w - 2 * m; silhouette(g, m, m, s, s); g.fillStyle = c ? 'rgba(20,40,27,.45)' : 'rgba(20,40,27,.3)';
  const P = []; if (c) { const b = bytes(D.starts[c]); for (let i = 0; i < b.length; i += 2) P.push([b[i] / 255, b[i + 1] / 255]); } else for (const o of ALL) P.push(first(o.d));
  for (const p of P) { g.beginPath(); g.arc(m + p[0] * s, m + p[1] * s, c ? 3.4 : 2.4, 0, 7); g.fill(); }
  dot(g, m + at[0] * s, m + at[1] * s, 11);
  $('starts-cap').textContent = `Each dot marks where one drawing began, ${num(P.length)} from ${c ? the(c) : '41 countries and territories'}. Drawings are stretched to one frame, the outline is only a guide.`;
  const z = zone(at), l = D.land[c]; $('with-say').textContent = c ? `${pct(l[z] / l.n)} of houses in ${the(c)} begin where ${mine ? 'yours' : 'the red one'} does.` : '';
}
function dot(g, x, y, r) { g.beginPath(); g.arc(x, y, r + 3, 0, 7); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = YOU; g.fill(); }
function withStart(g, d, x, y, size, line, r) { house(g, d, x, y, size, line, YOU); const p = d[0][0], s = size / 255; dot(g, x + p[0] * s, y - (255 - p[1]) * s, r); }
let result = null, before = null; // the first player's drawing when the page is passed on
function update() {
  const z = zone(at), A = D.all, share = c => D.land[c][z] / D.land[c].n, rank = D.codes.slice().sort((a, b) => share(b) - share(a)), hi = rank[0], lo = rank[rank.length - 1];
  $('stack-text').textContent = 'These are 3,000 real houses from an online drawing game, by players in 41 countries and territories, laid on top of each other. A box, a pointed roof. ' + (mine ? 'Yours is the red one.' : `The red one is a single house from the pile, drawn in ${the(from)}.`);
  $('stack-dot').textContent = `The dot marks where it began. ${mine ? 'You started' : 'This one starts'} ${PHRASE[z]}. So ${mine ? 'did' : 'do'} ${pct(A[z] / A.n)} of all ${num(A.n)} houses in the data.`;
  $('touch-text').textContent = 'The finished houses look much alike. Where they begin is one thing that differs from place to place.';
  // the full range for "top" would give away the question that follows
  $('touch-land').textContent = z === 'peak' ? `In some places, hardly anyone starts where ${mine ? 'you' : 'this one'} did. In others, most people do.` : `The share that starts where ${mine ? 'you' : 'the red one'} did runs from ${pct(share(lo))} in ${the(lo)} to ${pct(share(hi))} in ${the(hi)}.`;
  $('touch-head').textContent = 'Where did everyone else begin?';
  const x = $('crossed-you'); x.hidden = !(mine && crossed(red)); x.textContent = 'Your own drawing looks like one of these.';
  const two = mine && before;
  $('end-head').textContent = two ? 'Two houses, one lot.' : mine ? 'You live here now.' : 'Someone lives here now.';
  $('end-text').textContent = two ? (zone(before.at) === z ? `You both started ${PHRASE[z]}.` : `The first house starts ${PHRASE[zone(before.at)]}, the second ${PHRASE[z]}.`) : mine ? `You started ${PHRASE[z]}. Where would a friend start?` : 'Same request, similar houses, different starting points. Where would yours begin?';
  if (result !== null) { const n = v => `${v} out of 5`; $('end-text').textContent = two && before.score != null ? (result === before.score ? `Same five houses, same score: ${n(result)}.` : `Same five houses. First player: ${n(before.score)}. Second player: ${n(result)}.`) : `You got ${n(result)} right${game.hints ? ` with ${game.hints} ${game.hints === 1 ? 'hint' : 'hints'}` : ' without a hint'}. Random guessing averages 1.7.`; }
  $('friend').hidden = !mine; $('save').textContent = mine ? 'Save my house' : 'Save as picture';
  $('home').setAttribute('aria-label', two ? 'Two houses side by side' : mine ? 'Your house on its lot' : 'The red house on its lot');
  $('home').style.height = two ? '180px' : '';
  { const [g, w, h] = fit($('home')), s = Math.min(two ? w / 2 : w, h) - 26; if (two) { withStart(g, before.d, 8, h - 13, s, 4, 8); withStart(g, red, w / 2 + 10, h - 13, s, 4, 8); } else withStart(g, red, (w - s) / 2, h - 13, s, 4, 8); }
  if (drawPile.done) drawPile(drawPile.done); drawStarts(); paintTown($('town2'), $('lot2'));
}

/* ---------- drawing ---------- */
let poor = false, turn = false, strokes = [], pen = null, t0 = 0, over = false, limit = true, jump;
const pad = $('pad'), field = pad.parentNode;
function paintPad() { const [g] = fit(pad); g.strokeStyle = g.fillStyle = YOU; g.lineWidth = 5; trace(g, strokes, p => p); }
function clear() {
  clearTimeout(jump); strokes = []; pen = null; t0 = 0; over = false; field.classList.remove('live'); $('clock').textContent = limit ? '5.0' : '';
  $('done').hidden = $('see').hidden = $('again').hidden = true; $('borrow').hidden = $('noclock').hidden = false; pad.style.cursor = ''; paintPad();
  $('lot-text').textContent = before && !over && turn ? 'Now your friend. Five seconds, starting with the first line.' : limit ? 'Five seconds, starting with your first line. Then read the hands of strangers.' : 'All the time you need. Then read the hands of strangers.';
}
function finish() {
  if (over || !t0) return; over = true; pen = null; field.classList.remove('live'); $('done').hidden = true; pad.style.cursor = 'default';
  let len = 0; for (const s of strokes) for (let i = 1; i < s.length; i++) len += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
  $('again').hidden = false;
  const e = box(strokes); poor = len < 60 || Math.min(e.w, e.h) < .15 * Math.max(e.w, e.h) || Math.max(e.w, e.h) < 25;
  if (poor) { $('lot-text').textContent = 'A little more house, please. Go again.'; $('borrow').hidden = false; $('say').textContent = 'Too little was drawn.'; return; }
  Sound.play('done'); hop(); mine = true; turn = false; const b = box(strokes), f = 255 / Math.max(b.w, b.h);
  red = norm(strokes.filter(s => s.length).map(s => rdp(s.map(p => [p[0] * f, p[1] * f]), 2))); at = first(red); from = null;
  $('borrow').hidden = $('noclock').hidden = true; $('see').hidden = false; $('see').textContent = 'See what everyone else drew'; $('lot-text').textContent = 'Done. Now see what everyone else drew.'; $('say').textContent = 'Drawing finished. The story below now uses your house.';
  setTimeout(() => { update(); if (!still.matches && $('lot').getBoundingClientRect().bottom > innerHeight * .4) jump = setTimeout(go, 1300); }, 30);
}
function tick() { if (over || !t0) return; const r = 5 - (performance.now() - t0) / 1000; if (limit) { { const n = Math.ceil(r); if (n !== tick.n) { if (n < tick.n && n <= 3 && n > 0) Sound.play('tick', 3 - n); tick.n = n; } } $('clock').textContent = Math.max(0, r).toFixed(1); if (r <= 0) return finish(); } requestAnimationFrame(tick); }
function go() { clearTimeout(jump); const two = false; $(two ? 'end' : 'stack').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' }); $(two ? 'end-head' : 'stack-head').focus({ preventScroll: true }); }
for (const n of ['wheel', 'touchmove', 'keydown', 'pointerdown']) addEventListener(n, () => clearTimeout(jump), { passive: true, capture: true }); // whoever moves on their own is not pulled back
const spot = e => { const r = pad.getBoundingClientRect(); return [Math.min(r.width - 2, Math.max(2, e.clientX - r.left)), Math.min(r.height - 2, Math.max(2, e.clientY - r.top))]; };
pad.addEventListener('pointerdown', e => {
  if (over && poor) clear();
  if (over || pen !== null || e.button) return; e.preventDefault(); pen = e.pointerId; try { pad.setPointerCapture(pen); } catch (_) { }
  if (!t0) { t0 = performance.now(); field.classList.add('live'); $('done').hidden = false; $('borrow').hidden = $('noclock').hidden = true; tick(); }
  Sound.wake(); strokes.push([spot(e)]); paintPad();
});
pad.addEventListener('pointermove', e => {
  if (e.pointerId !== pen || over) return; const s = strokes[strokes.length - 1], g = pad.getContext('2d');
  for (const v of (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e])) { const p = spot(v), q = s[s.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.5) continue; g.beginPath(); g.moveTo(...q); g.lineTo(...p); g.stroke(); Sound.play('pen', Math.min(1, Math.hypot(p[0] - q[0], p[1] - q[1]) / 26)); s.push(p); }
});
for (const n of ['pointerup', 'pointercancel']) pad.addEventListener(n, e => { if (e.pointerId === pen) pen = null; });
$('done').onclick = finish; $('see').onclick = go; $('again').onclick = () => { turn = !!before; clear(); };
$('noclock').onclick = e => { limit = !limit; e.currentTarget.setAttribute('aria-pressed', String(!limit)); clear(); };
$('borrow').onclick = () => {
  if (turn && before) { red = before.d; at = before.at; before = null; turn = false; mine = true; clear(); update(); return go(); } // the friend passes, the first house stays
  mine = turn = false; before = null; pick = GOOD[Math.floor(Math.random() * GOOD.length)]; red = ALL[pick].d; at = first(red); from = ALL[pick].c; update(); go(); };
function goTop() { $('lot-section').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' }); $('borrow').focus({ preventScroll: true }); }
const PICK = pick;
function restart() {
  before = null; turn = mine = false; limit = true; pick = PICK; red = ALL[pick].d; at = first(red); from = ALL[pick].c; $('noclock').setAttribute('aria-pressed', 'false');
  $('with').value = ''; $('land').value = 'US'; mode = 'x'; document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === 'x'))); document.querySelectorAll('details').forEach(d => { d.open = false; });
  newGame(true); reset(); chart(); clear(); update(); goTop();
}
$('restart').onclick = restart;
// for a conference screen: open index.html#kiosk. After two minutes without input the page returns to the start; outside links and saving are off
if (location.hash === '#kiosk') {
  let idle; document.body.classList.add('kiosk'); document.querySelectorAll('a[href^=http]').forEach(a => { a.tabIndex = -1; });
  const wake = () => { clearTimeout(idle); idle = setTimeout(() => { if (scrollY > 50 || t0 || before || turn || mine || !limit) restart(); }, 120000); };
  for (const n of ['pointerdown', 'pointermove', 'keydown', 'scroll']) addEventListener(n, wake, { passive: true });
}
$('friend').onclick = () => { before = { d: red, at, score: result }; newGame(true, game.list); turn = true; clear(); goTop(); };

/* ---------- panels ---------- */
for (const c of ['TW', 'DE', 'SA', 'US']) {
  const l = D.land[c], f = document.createElement('figure'), k = document.createElement('canvas'), t = document.createElement('figcaption'), b = document.createElement('b');
  b.textContent = l.name; t.append(b, c === 'SA' ? `${pct(l.right / l.n)} start on the right` : `${pct(l.peak / l.n)} start at the top`); k.setAttribute('role', 'img'); k.setAttribute('aria-label', `First touches in ${l.name}: ${pct(l.peak / l.n)} at the top, ${pct((l.eave + l.foot) / l.n)} on the left, ${pct(l.right / l.n)} on the right.`); k.dataset.c = c; f.append(k, t); $('panels').append(f);
}
function drawPanels() {
  for (const k of document.querySelectorAll('canvas[data-c]')) {
    const [g, w] = fit(k), m = 12, s = w - 2 * m, b = bytes(D.starts[k.dataset.c]); silhouette(g, m, m, s, s);
    for (let i = 0; i < b.length; i += 2) { const p = [b[i] / 255, b[i + 1] / 255], z = zone(p); g.globalAlpha = z === 'peak' || z === 'right' ? .6 : .3; g.fillStyle = z === 'peak' ? PEAK : z === 'right' ? RIGHT : INK; g.beginPath(); g.arc(m + p[0] * s, m + p[1] * s, 2.6, 0, 7); g.fill(); }
  }
}
/* ---------- one line, eight strokes ---------- */
const NODE = { bl: [30, 235, 'bottom left corner'], br: [170, 235, 'bottom right corner'], tl: [30, 100, 'top left corner'], tr: [170, 100, 'top right corner'], a: [100, 22, 'roof peak'] };
const EDGES = ['bl-br', 'bl-tl', 'bl-tr', 'br-tr', 'br-tl', 'tl-tr', 'tl-a', 'tr-a'], edge = (p, q) => EDGES.find(e => e === p + '-' + q || e === q + '-' + p);
const SAY = ['', 'Das', 'Das ist', 'Das ist das', 'Das ist das Haus', 'Das ist das Haus vom', 'Das ist das Haus vom Ni', 'Das ist das Haus vom Niko'];
let here = null, begun = null, used = new Set(), play, playing = false;
function board() {
  $('lines').textContent = ''; for (const e of used) { const [p, q] = e.split('-').map(k => NODE[k]), l = document.createElementNS('http://www.w3.org/2000/svg', 'line'); l.setAttribute('x1', p[0]); l.setAttribute('y1', p[1]); l.setAttribute('x2', q[0]); l.setAttribute('y2', q[1]); $('lines').append(l); }
  for (const b of $('board').querySelectorAll('button')) b.classList.toggle('here', b.dataset.k === here);
  $('rhyme').classList.toggle('run', here !== null); $('rhyme').querySelectorAll('span').forEach((s, i) => s.classList.toggle('on', i < used.size));
}
function step(k, silent) {
  let m; if (here === null) { here = begun = k; m = `Started at the ${NODE[k][2]}. Now tap the next dot.`; } else if (k === here) return; else {
    const e = edge(here, k); if (!e) m = 'No line runs between those two.'; else if (used.has(e)) { m = 'That line is already there.'; Sound.play('bad'); } else {
      used.add(e); here = k; Sound.play('note', used.size - 1); const left = 8 - used.size;
      m = !left ? 'Das ist das Haus vom Nikolaus! That is one of 88 ways to do it.' : EDGES.some(x => x.split('-').includes(k) && !used.has(x)) ? `${SAY[used.size]} … ${used.size} of 8 lines.` : `Stuck with ${left} ${left === 1 ? 'line' : 'lines'} missing. ${begun[0] === 'b' ? 'Start over and take another route.' : 'It only works from a bottom corner.'}`;
    }
  }
  if (!silent) $('puzzle-say').textContent = m; board();
}
function reset() { clearInterval(play); playing = false; here = begun = null; used = new Set(); board(); $('puzzle-say').textContent = 'Can you draw all eight lines without lifting your pen or tracing a line twice? Tap a dot to start.'; }
for (const [k, [x, y, n]] of Object.entries(NODE)) { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-label', n); b.style.left = x / 2 + '%'; b.style.top = y / 2.6 + '%'; b.addEventListener('pointerdown', e => { if (e.button) return; if (playing || used.size === 8) reset(); step(k); drag = e.pointerId; }); b.onclick = e => { if (e.detail) return; if (playing || used.size === 8) reset(); step(k); }; /* detail 0 = keyboard */ $('board').append(b); }
let drag = null;
addEventListener('pointermove', e => {
  if (e.pointerId !== drag) { ghostLine(); return; } const r = $('board').getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 200, y = (e.clientY - r.top) / r.height * 260;
  for (const [k, n] of Object.entries(NODE)) if (k !== here && Math.hypot(n[0] - x, n[1] - y) < 20) { const q = edge(here, k); if (q && !used.has(q)) step(k); }
  ghostLine(x, y);
});
function ghostLine(x, y) { let l = $('rubber'); if (x === undefined || here === null) { if (l) l.remove(); return; } if (!l) { l = document.createElementNS('http://www.w3.org/2000/svg', 'line'); l.id = 'rubber'; l.style.opacity = .45; $('lines').parentNode.append(l); } const n = NODE[here]; l.setAttribute('x1', n[0]); l.setAttribute('y1', n[1]); l.setAttribute('x2', x); l.setAttribute('y2', y); }
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { drag = null; ghostLine(); });
$('reset').onclick = reset;
$('show').onclick = () => {
  reset(); const way = ['bl', 'tl', 'tr', 'br', 'bl', 'tr', 'a', 'tl', 'br'], end = () => { $('puzzle-say').textContent = 'Eight syllables, eight lines. Your turn.'; };
  if (still.matches) { way.forEach(k => step(k, true)); return end(); }
  let i = 0; $('puzzle-say').textContent = 'Starting at the bottom left.'; step(way[i++], true); playing = true; play = setInterval(() => { step(way[i++], true); if (i === way.length) { clearInterval(play); playing = false; end(); } }, 480);
};

/* ---------- two towns ---------- */
function twoTowns() {
  const per = innerWidth <= 800 ? 40 : 32;
  for (const [id, c] of [['tde', 'DE'], ['tus', 'US']]) {
    const t = D.towns[c], H = twoTowns[c] = twoTowns[c] || unpack(t.h), [g, w, h] = fit($(id)), z = w / per, hit = new Map(t.pl.map((p, i) => [p, i])); let o = t.m;
    for (let i = 0; i < 1120; i++) { // every house has the same size, crossed ones are only filled
      const q = hit.has(i), x = i % per * z, y = (Math.floor(i / per) + 1) * h / (1120 / per) - 1, d = H[q ? hit.get(i) : o++].d;
      house(g, d, x + 1, y, z - 2, q ? 1.1 : .7, q ? INK : '#8a7530', q ? INK : 'transparent');
      if (q) { const s = (z - 2) / 255; g.strokeStyle = '#ffd84d'; g.lineWidth = z > 12 ? 1 : .6; trace(g, d, p => [x + 1 + p[0] * s, y - (255 - p[1]) * s]); }
      if (q && t.m === 1) { g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.arc(x + z / 2, y - z / 2, z * 1.1, 0, 7); g.stroke(); }
    }
  }
}

/* ---------- look-up ---------- */
const M = { x: { get: l => l.x, ci: 'xCI', max: .14, col: INK, say: 'houses are crossed' }, peak: { get: l => l.peak, ci: 'peakCI', max: .75, col: PEAK, say: 'houses start at the top' }, right: { get: l => l.right, ci: 'rightCI', max: .32, col: RIGHT, say: 'houses start on the right' } };
let mode = 'x';
for (const c of D.codes.slice().sort((a, b) => D.land[a].name.localeCompare(D.land[b].name))) $('land').add(new Option(D.land[c].name, c, false, c === 'US'));
function chart() {
  const m = M[mode], sel = $('land').value, share = c => m.get(D.land[c]) / D.land[c].n; $('chart').textContent = '';
  for (const c of D.codes.slice().sort((a, b) => share(b) - share(a) || D.land[a].name.localeCompare(D.land[b].name))) {
    const l = D.land[c], r = document.createElement('div'), n = document.createElement('span'), v = document.createElement('span'), s = v => (100 * v / m.max).toFixed(2) + '%'; r.className = 'bar' + (c === sel ? ' on' : ''); n.textContent = l.name; v.textContent = pct(share(c));
    r.append(n); r.insertAdjacentHTML('beforeend', `<svg aria-hidden="true"><line x1="0" x2="100%" y1="13.5" y2="13.5" stroke="#dfe5dc"/><line x1="${s(l[m.ci][0])}" x2="${s(l[m.ci][1])}" y1="13.5" y2="13.5" stroke="${m.col}" stroke-width="2"/><circle cx="${s(share(c))}" cy="13.5" r="5" fill="${m.col}"/></svg>`); r.append(v); r.title = `${num(m.get(l))} of ${num(l.n)}, 95% range ${pct(l[m.ci][0])} to ${pct(l[m.ci][1])}`; $('chart').append(r);
  }
  const l = D.land[sel]; $('readout').textContent = `${l.name}: ${num(m.get(l))} of ${num(l.n)} ${m.say}, or ${pct(share(sel))}. Allowing for chance, the share lies between ${pct(l[m.ci][0])} and ${pct(l[m.ci][1])}.`;
}
$('land').onchange = chart;
$('with').add(new Option('everywhere', '')); for (const o of $('land').options) $('with').add(new Option(o.text, o.value)); $('with').onchange = drawStarts;
for (const b of document.querySelectorAll('.tabs button')) b.onclick = () => { mode = b.dataset.m; document.querySelectorAll('.tabs button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); chart(); };
$('table').innerHTML = '<thead><tr><th scope="col">Country or territory</th><th scope="col">Houses</th><th scope="col">Crossed</th><th scope="col">Share</th><th scope="col">in one line</th><th scope="col">Start: top</th><th scope="col">left</th><th scope="col">bottom left</th><th scope="col">right</th><th scope="col">middle</th></tr></thead><tbody>' + D.codes.slice().sort((a, b) => D.land[b].x / D.land[b].n - D.land[a].x / D.land[a].n).map(c => { const l = D.land[c], p = k => pct(l[k] / l.n); return `<tr><td>${l.name}</td><td>${num(l.n)}</td><td>${l.x}</td><td>${p('x')}</td><td>${l.line}</td><td>${p('peak')}</td><td>${p('eave')}</td><td>${p('foot')}</td><td>${p('right')}</td><td>${p('mid')}</td></tr>`; }).join('') + '</tbody>';

/* ---------- save ---------- */
$('save').onclick = () => {
  const c = document.createElement('canvas'), W = 1200; c.width = c.height = W; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; g.fillStyle = '#9fd08a'; g.fillRect(0, 0, W, W);
  const o = { x: 300, y: 250, w: 600, h: 720 }, z = zone(at), A = D.all; town(g, W, W, o, 86); g.fillStyle = '#fdf6cf'; g.fillRect(o.x, o.y, o.w, o.h); g.fillStyle = INK;
  const text = (t, y, size, weight) => { g.font = `${weight} ${size}px Bricolage, sans-serif`; g.fillStyle = INK; g.fillText(t, o.x + 38, y, o.w - 76); };
  const two = mine && before, web = /^http/.test(location.protocol) ? location.host + location.pathname.replace(/index\.html$/, '') : '';
  text(two ? 'Two houses, one lot.' : mine ? `I started ${PHRASE[z]}.` : 'Draw me a house.', o.y + 74, 46, 800); text(two ? `The first starts ${PHRASE[zone(before.at)]},` : mine ? `So did ${pct(A[z] / A.n)} of ${num(A.n)} houses.` : 'Where would your pen start?', o.y + 118, 26, 400); if (mine) text(two ? `the second ${PHRASE[z]}.` : 'Where would you start?', o.y + 152, 26, 400);
  if (two) { withStart(g, before.d, o.x + 36, o.y + o.h - 190, 250, 7, 13); withStart(g, red, o.x + 314, o.y + o.h - 190, 250, 7, 13); } else withStart(g, red, o.x + 80, o.y + o.h - 92, 440, 9, 17);
  text((web || 'Draw Me a House') + '. Town: Quick, Draw! dataset by Google, CC BY 4.0', o.y + o.h - 28, 18, 400);
  c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'my-house.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
};

/* ---------- start ---------- */
function pile() { Sound.play('rain'); if (still.matches) return drawPile(ALL.length); const s = performance.now(), run = t => { const n = Math.min(ALL.length, Math.ceil(ALL.length * Math.max(.01, (t - s) / 1500) ** 1.6)); drawPile(n); if (n < ALL.length) requestAnimationFrame(run); }; requestAnimationFrame(run); }
let width = 0;
function layout() { if (innerWidth === width) return; const old = width; width = innerWidth; if (!t0) clear(); paintTown($('town'), $('lot')); if (old) drawPile(ALL.length); update(); drawPanels(); twoTowns(); }
layout(); chart(); board();
new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); if (!drawPile.done) pile(); } }, { threshold: .25 }).observe($('pile'));
let later; addEventListener('resize', () => { clearTimeout(later); later = setTimeout(layout, 150); });
document.fonts && document.fonts.ready.then(() => { paintTown($('town'), $('lot')); paintTown($('town2'), $('lot2')); });
