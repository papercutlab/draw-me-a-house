'use strict';
/* All sounds are made in the browser, no files, no third-party music. Each one is a plain function of (context, start time, output, value),
   so the same code also renders the sound of the gameplay video. */
const FX = (() => {
  const noise = c => { if (c.noise) return c.noise; const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); let s = 7; for (let i = 0; i < d.length; i++) { s = s * 16807 % 2147483647; d[i] = s / 1073741823.5 - 1; } return c.noise = b; };
  const hiss = (c, t, o, f, q, vol, len, at = 0) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise(c); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.012, len / 3)); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b).connect(g).connect(o); s.start(t, at % .8, len + .02); };
  const tone = (c, t, o, f, vol, len, type = 'triangle') => { const s = c.createOscillator(), g = c.createGain(); s.type = type; s.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(g).connect(o); s.start(t); s.stop(t + len + .02); };
  const wood = (c, t, o, f, vol) => { tone(c, t, o, f, vol, .13, 'sine'); tone(c, t, o, f * 2.76, vol * .35, .06, 'sine'); hiss(c, t, o, f * 3, 2, vol * .3, .03); };
  const SCALE = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 783.99];
  return {
    pen: (c, t, o, v) => hiss(c, t, o, 2300 + 1500 * v, .9, .05 + .13 * v, .055, t * 7.3),
    tick: (c, t, o, n) => wood(c, t, o, 620 + 90 * n, .2 + .05 * n),
    done: (c, t, o) => { wood(c, t, o, 196, .45); wood(c, t + .09, o, 294, .3); },
    rain: (c, t, o) => { for (let i = 0; i < 90; i++) { const u = Math.pow(i / 90, .62) * 1.6; hiss(c, t + u, o, 900 + (i * 733 % 2600), 1.4, .02 + .05 * i / 90, .05, i * .37); } [130.81, 196, 261.63, 329.63, 392].forEach((f, i) => tone(c, t + 1.45 + i * .035, o, f, .11, 2.2)); },
    good: (c, t, o) => { wood(c, t, o, 523.25, .36); wood(c, t + .11, o, 783.99, .36); },
    bad: (c, t, o) => wood(c, t, o, 130, .4),
    note: (c, t, o, i) => { tone(c, t, o, SCALE[i], .26, .55); wood(c, t, o, SCALE[i], .12); if (i === 7) [261.63, 329.63, 392, 523.25].forEach((f, k) => tone(c, t + .22 + k * .05, o, f, .15, 1.8)); },
    home: (c, t, o, n) => { for (let i = 0; i <= n; i++) wood(c, t + i * .12, o, SCALE[Math.min(7, i + 1)], .3); }
  };
})();
const Sound = {
  ctx: null, out: null, on: true, log: null,
  wake() { if (!this.ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; this.ctx = new A(); this.out = this.master(this.ctx); } if (this.ctx.state === 'suspended') this.ctx.resume(); },
  master(c) { const l = c.createDynamicsCompressor(), g = c.createGain(); g.gain.value = 1.7; g.connect(l).connect(c.destination); return g; },
  play(n, v = 0) { if (this.log) this.log.push([performance.now(), n, v]); if (this.on && this.ctx && this.ctx.state === 'running') FX[n](this.ctx, this.ctx.currentTime, this.out, v); }
};
addEventListener('pointerdown', () => Sound.wake(), { capture: true }); addEventListener('keydown', () => Sound.wake(), { capture: true });
document.getElementById('mute').onclick = e => { Sound.on = !Sound.on; e.currentTarget.setAttribute('aria-pressed', String(Sound.on)); };
