'use strict';
/* "Where did they start?" Five real drawings, three possible starting points each. */
let game = null, seen = {}, anim = 0;
const ORDER = () => ['TW', 'DE', 'SA', ['JP', 'KR', 'US'][Math.floor(Math.random() * 3)], 'X'];
function draw(k) { // no house twice until all of a place have been used
  const s = seen[k] = seen[k] && seen[k].length < ROUNDS[k].length ? seen[k] : []; let i; do i = Math.floor(Math.random() * ROUNDS[k].length); while (s.includes(i)); s.push(i); return ROUNDS[k][i];
}
function newGame(quiet, same) { // same: the friend gets the same five houses, in another order, the crossed one stays last
  cancelAnimationFrame(anim); result = null; const four = same && same.slice(0, 4).sort(() => Math.random() - .5);
  game = { hints: 0, list: same ? [...four, same[4]].map(q => ({ k: q.k, r: q.r, hit: null })) : ORDER().map(k => ({ k, r: draw(k), hit: null })), i: 0 }; showRound(); if (!quiet) { $('game').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' }); $('game-head').focus({ preventScroll: true }); } }
const at255 = (w, p) => [w * .1 + p[0] / 255 * w * .8, w * .1 + p[1] / 255 * w * .8];
function paintStage(upto) { // upto: length already redrawn, undefined = the finished house
  const [g, w] = fit($('stage')), d = game.list[game.i].r.d, f = p => at255(w, p); g.strokeStyle = g.fillStyle = upto === undefined ? INK : '#d5dbd0'; g.lineWidth = 5; trace(g, d, f); if (upto === undefined) { if (game.list[game.i].hint && game.list[game.i].k !== 'X') cloud(g, w, game.list[game.i]); return; }
  g.strokeStyle = YOU; g.lineWidth = 6; let left = upto;
  for (const s of d) { if (left <= 0) break; g.beginPath(); g.moveTo(...f(s[0])); for (let i = 1; i < s.length && left > 0; i++) { const a = s[i - 1], b = s[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = Math.min(1, left / l); g.lineTo(...f([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u])); left -= l; } g.stroke(); }
}
const placeName = q => D.land[q.k === 'X' ? 'DE' : q.k].name;
const placeLabel = k => k === 'X' ? 'Germany, in one line' : D.land[k].name;
function score() {
  $('score').innerHTML = game.list.map(q => `<svg viewBox="0 0 32 32" class="${q.hit === null ? '' : q.hit ? 'hit' : 'miss'}"><path d="M5 28V13L16 4l11 9v15z"/></svg>`).join(''); const n = game.list.filter(q => q.hit).length, m = game.list.filter(q => q.hit !== null).length; $('score').setAttribute('aria-label', `${n} right out of ${m} played, five in all`);
}
function showRound() {
  const q = game.list[game.i]; score(); $('place').textContent = placeLabel(q.k); $('fact').textContent = ''; $('next').hidden = true; $('hint').hidden = false; $('hint').disabled = false;
  $('stage').setAttribute('aria-label', `House ${game.i + 1} of 5, drawn in ${placeName(q)}`); $('spots').textContent = '';
  q.r.dots.forEach((p, i) => { const b = document.createElement('button'); b.type = 'button'; b.style.left = 10 + p[0] / 255 * 80 + '%'; b.style.top = 10 + p[1] / 255 * 80 + '%'; const low = p[1] > box(q.r.d).y + box(q.r.d).h * .8, z = zoneOf(q.r, p); b.setAttribute('aria-label', `It started ${z === 'right' && low ? 'at the bottom right' : { peak: 'at the top', eave: 'on the left, partway up', foot: 'at the bottom left', right: 'on the right side' }[z] || 'here'}`); b.onclick = () => guess(i); $('spots').append(b); });
  paintStage();
}
function zoneOf(r, p) { const b = box(r.d); return zone([(p[0] - b.x) / b.w, (p[1] - b.y) / b.h]); }
// the hint: where hundreds of other drawings from the same place began, stretched onto this house
function hint() {
  const q = game.list[game.i]; if (q.hit !== null) return; game.hints++; q.hint = true; inView(); $('hint').disabled = true; Sound.play('tick', 1);
  if (q.k === 'X') { $('fact').textContent = 'Count the lines that meet at each corner. To trace every line once, you have to start where that number is odd.'; return; }
  paintStage(); $('fact').textContent = `The blue cloud shows where ${num(bytes(D.starts[q.k]).length / 2)} houses from ${the(q.k)} began.`;
}
function cloud(g, w, q) { const b = box(q.r.d), c = bytes(D.starts[q.k]); g.fillStyle = PEAK; g.globalAlpha = .3; for (let i = 0; i < c.length; i += 2) { const p = at255(w, [b.x + c[i] / 255 * b.w, b.y + c[i + 1] / 255 * b.h]); g.beginPath(); g.arc(p[0], p[1], 4, 0, 7); g.fill(); } g.globalAlpha = 1; }
function fact(q) {
  if (q.k === 'X') return 'Without retracing a line, this puzzle only works from a bottom corner. In Germany, one house in nine is crossed like this.';
  const l = D.land[q.k], v = l[q.r.z] / l.n, w = D.all[q.r.z] / D.all.n;
  if (v > 2 * w && v < .4) return `${pct(v)} of houses in ${the(q.k)} start ${PHRASE[q.r.z]}. Among all houses it is only ${pct(w)}.`;
  return `${v < .15 ? 'Rare there: only' : v < .35 ? 'Not the usual spot there:' : 'Common there:'} ${pct(v)} of houses in ${the(q.k)} start ${PHRASE[q.r.z]}.`;
}
// a round is exactly one screen; if it is only partly visible, bring it in, otherwise nothing moves
function inView() { const r = $('game').getBoundingClientRect(); if (r.top < -8 || r.bottom > innerHeight + 8) $('game').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' }); }
function guess(i) {
  const q = game.list[game.i]; if (q.hit !== null) return; q.hit = i === q.r.ok; inView(); Sound.play(q.hit ? 'good' : 'bad');
  [...$('spots').children].forEach((b, k) => { b.disabled = true; if (k === q.r.ok) b.classList.add('yes'); else if (k === i) b.classList.add('no'); });
  score(); $('fact').textContent = (q.hit ? 'Yes. ' : 'No, it was the red dot. ') + fact(q); $('fact').focus({ preventScroll: true });
  const last = game.i === 4; $('next').textContent = last ? 'Now try it yourself' : 'Next house'; $('next').hidden = false; $('hint').hidden = true; if (last) { result = game.list.filter(x => x.hit).length; update(); }
  let len = 0; for (const s of q.r.d) for (let k = 1; k < s.length; k++) len += Math.hypot(s[k][0] - s[k - 1][0], s[k][1] - s[k - 1][1]);
  if (still.matches) return paintStage(len); const t0 = performance.now() + 350; let ping = 0;
  const run = t => { const u = Math.min(1, Math.max(0, (t - t0) / 1300)); paintStage(u * len); if (u > 0 && u < 1 && t - ping > 45) { ping = t; Sound.play('pen', .45); } if (u < 1) anim = requestAnimationFrame(run); }; anim = requestAnimationFrame(run);
}
$('next').onclick = () => { cancelAnimationFrame(anim); if (game.i < 4) { game.i++; showRound(); inView(); } else $('nikolaus').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' }); };
$('hint').onclick = hint;
$('replay').onclick = () => newGame();
$('explore').addEventListener('toggle', () => { if ($('explore').open) { drawStarts(); chart(); } });
newGame(true); new ResizeObserver(() => paintStage(game.list[game.i].hit === null ? undefined : 1e9)).observe($('stagebox'));
let greeted = false; new IntersectionObserver(e => { if (e.some(x => x.isIntersecting) && !greeted && (mine || result !== null)) { greeted = true; Sound.play('home', result || 1); } }, { threshold: .6 }).observe($('lot2'));
