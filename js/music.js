/* =====================================================================
   MUSIC AND PLACE SOUNDS, all made in code. Each track has its own key, speed and style.
   A tune is built once from the track's own fixed random numbers, so it is always the same tune.
   ===================================================================== */
const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], phrygian: [0, 1, 4, 5, 7, 8, 10] };
const CHORDS = { major: [[0, 4, 5, 3], [0, 5, 3, 4]], minor: [[0, 5, 2, 6], [0, 3, 5, 6]], phrygian: [[0, 1, 0, 6], [0, 5, 1, 0]] };
// patterns are 16 steps: x = hit, o = soft hit
const STYLES = {
  menu:       { kick: 'x.......x.......', snare: '....x.......x...', hat: 'o.o.o.o.o.o.o.o.', bass: 'x...x.x.x...x.x.', bw: 'triangle', lw: 'triangle', cw: 'sine', stab: '..x...x...x...x.', lead: 0.45, arp: 0, oct: 12 },
  bouncy:     { kick: 'x...x...x...x...', snare: '..o.x..o..o.x...', hat: 'x.o.x.o.x.o.x.o.', bass: 'x..x..x.x..x..x.', bw: 'triangle', lw: 'square', cw: 'triangle', stab: '..x...x...x...x.', lead: 0.6, arp: 0, oct: 12 },
  toy:        { kick: 'x.....x.x.......', snare: '....x.......x..o', hat: 'x.x.x.x.x.x.x.x.', bass: 'x...x...x...x...', bw: 'square', lw: 'sine', cw: 'triangle', stab: '..x.....x.x.....', lead: 0.75, arp: 1, oct: 24 },
  desert:     { kick: 'x..x..x...x.....', snare: '......x.......x.', hat: 'o.oxo.oxo.oxo.ox', bass: 'x..x..x.x.x.....', bw: 'sawtooth', lw: 'sawtooth', cw: 'triangle', stab: 'x.......x.......', lead: 0.55, arp: 0, oct: 12, slide: 1 },
  synth:      { kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', bass: 'x.xxx.xxx.xxx.xx', bw: 'sawtooth', lw: 'sawtooth', cw: 'sawtooth', stab: 'x.....x.........', lead: 0.4, arp: 1, oct: 12 },
  folk:       { kick: 'x.......x.......', snare: '....o..o....o..o', hat: 'x..ox..ox..ox..o', bass: 'x.......x...x...', bw: 'triangle', lw: 'triangle', cw: 'triangle', stab: '....x..x....x..x', lead: 0.7, arp: 0, oct: 24 },
  industrial: { kick: 'x..xx...x..xx...', snare: '....x.......x.x.', hat: 'xxoxxxoxxxoxxxox', bass: 'x.xx..x.x.xx..x.', bw: 'sawtooth', lw: 'square', cw: 'sawtooth', stab: 'x...........x...', lead: 0.35, arp: 0, oct: 12, clank: 1 }
};
const MUS = { on: false, key: '', step: 0, next: 0, rate: 1, song: null };
const midi = n => 440 * Math.pow(2, (n - 69) / 12);
function makeSong(M, seed) {
  let s = seed * 7919 + 17; const rnd = () => { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6D2B79F5 | 0; return ((s ^ s >>> 13) >>> 0) / 4294967296; };
  const st = STYLES[M.style], sc = SCALES[M.scale], prog = CHORDS[M.scale], deg = d => M.root + 12 * Math.floor(d / 7) + sc[(d % 7 + 7) % 7], bars = [];
  const phrase = c => { const out = Array(32).fill(null); let d = 4 + Math.floor(rnd() * 3); for (let i = 0; i < 32; i += 2) { if (rnd() < st.lead * (i % 8 === 0 ? 1.4 : i % 4 === 0 ? 1.1 : 0.75)) { d += Math.floor(rnd() * 5) - 2; d = clamp(d, 0, 9); if (i % 8 === 0) { const t = [0, 2, 4, 7].map(q => q + c); d = t.reduce((a, b) => Math.abs(b - d) < Math.abs(a - d) ? b : a); } out[i] = d; } } return out; };
  const A = phrase(prog[0][0]), B = phrase(prog[1][1]), C = phrase(prog[0][2]);
  // sixteen bars: A A B A with two chord progressions
  for (let b = 0; b < 16; b++) { const P = prog[b >= 8 && b < 12 ? 1 : 0][b % 4], ph = [A, A, B, C][Math.floor(b / 2) % 4], sec = Math.floor(b / 4); bars.push({ chord: P, lead: sec === 0 ? null : ph.slice((b % 2) * 16, (b % 2) * 16 + 16), full: sec > 0 }); }
  return { st, deg, bars, bpm: M.bpm };
}
function note(f, t, dur, type, vol, cut = 0, slide = 0) {
  const c = SFX.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(slide ? f * slide : f, t); if (slide) o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g);
  if (cut) { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = cut; g.connect(q); q.connect(SFX.music); } else g.connect(SFX.music); o.start(t); o.stop(t + dur + 0.03);
}
function hit(t, freq, q, dur, vol, type = 'bandpass') { const c = SFX.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = SFX.noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f); f.connect(g); g.connect(SFX.music); s.start(t, (t * 7.3) % 1.4, dur + 0.05); }
function playStep(S, i, t, len) {
  const { st, deg, bars } = S, b = bars[Math.floor(i / 16) % bars.length], k = i % 16, c = b.chord, on = (p, v) => p[k] === 'x' ? v : p[k] === 'o' ? v * 0.45 : 0;
  let v = on(st.kick, 0.55); if (v) { const x = SFX.ctx, o = x.createOscillator(), g = x.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.11); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); o.connect(g); g.connect(SFX.music); o.start(t); o.stop(t + 0.22); }
  if ((v = on(st.snare, 0.3))) { hit(t, 1900, 0.7, 0.14, v); note(190, t, 0.08, 'triangle', v * 0.5); }
  if (b.full && (v = on(st.hat, 0.09))) hit(t, 7800, 0.8, 0.045, v, 'highpass');
  if ((v = on(st.bass, 0.24))) note(midi(deg(c) - 24 + (k % 8 === 6 ? 12 : 0)), t, len * 1.7, st.bw, v * (st.bw === 'triangle' ? 1.5 : 0.62), st.bw === 'triangle' ? 0 : 620);
  if ((v = on(st.stab, 0.075))) for (const d of [0, 2, 4]) note(midi(deg(c + d)), t, len * (st.cw === 'sawtooth' ? 5 : 2.6), st.cw, v * (st.cw === 'sawtooth' ? 0.4 : 1), st.cw === 'sawtooth' ? 1500 : 0);
  if (st.arp && b.full && k % 2 === 0) note(midi(deg(c + [0, 2, 4, 7, 4, 2, 7, 4][k / 2]) + 12), t, len * 1.4, 'triangle', 0.045);
  if (b.lead && b.lead[k] !== null) { const f = midi(deg(b.lead[k]) + st.oct); note(f, t, len * 3.2, st.lw, st.lw === 'square' ? 0.045 : st.lw === 'sawtooth' ? 0.05 : 0.12, st.lw === 'sawtooth' || st.lw === 'square' ? 2600 : 0, st.slide ? 0.94 : 0); note(f * 1.004, t + 0.012, len * 2.6, 'triangle', 0.03); }
  if (st.clank && k === 10) { hit(t, 2600, 9, 0.18, 0.22); note(410, t, 0.12, 'square', 0.025); }
}
function musicTempo(r) { MUS.rate = r; }
const MUSIC_VOL = { off: 0, low: 0.4, full: 0.8 };
function updateMusic() {
  const c = SFX.ctx; if (!c) return;
  if (!SFX.music) {   // set up once: music bus, tyre squeal, and the sound of the place
    SFX.music = c.createGain(); SFX.music.gain.value = 0; SFX.music.connect(SFX.master);
    const loop = (type, f, q) => { const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = SFX.noiseBuf; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(SFX.master); s.start(); return { fl, g }; }; SFX.skid = loop('bandpass', 1900, 5); SFX.air = loop('lowpass', 400, 0.4);
  }
  const inMenu = state === 'menu', M = inMenu ? { bpm: 108, root: 55, scale: 'major', style: 'menu' } : L.music || RALLY_MUSIC[L.id], key = inMenu ? 'menu' : 'L' + L.id, t = c.currentTime;
  if (MUS.key !== key) { MUS.key = key; MUS.song = makeSong(M, inMenu ? 3 : L.id * 5 + 1); MUS.step = 0; MUS.next = t + 0.15; MUS.rate = 1; }
  const vol = MUSIC_VOL[save.music || 'full'] * (paused ? 0.35 : state === 'countdown' ? 0.55 : inMenu ? 0.7 : 1); SFX.music.gain.setTargetAtTime(vol, t, 0.2);
  if (MUS.next < t - 0.3) MUS.next = t + 0.05; const len = 60 / MUS.song.bpm / 4 / MUS.rate; if (vol > 0) while (MUS.next < t + 0.14) { playStep(MUS.song, MUS.step, MUS.next, len); MUS.step++; MUS.next += len; }
  const p = player, go = p && !paused && (state === 'racing' || state === 'finished'); SFX.skid.g.gain.setTargetAtTime(go && (p.drift || p.slip > 0) && p.y < 0.2 ? (p.def.hover ? 0.05 : 0.13) : 0, t, 0.05); SFX.skid.fl.frequency.setTargetAtTime(1500 + Math.max(0, driftLevel(p || {})) * 420 + Math.sin(time * 31) * 160, t, 0.04);
  const wind = go ? clamp(p.fwd / 60, 0, 1) : 0, A = { wind: [0.1, 520], city: [0.05, 220], factory: [0.08, 180], kitchen: [0.03, 900], birds: [0.03, 700], toys: [0.02, 600] }[L.amb] || [0.05, 500]; SFX.air.g.gain.setTargetAtTime(inMenu || paused ? 0 : A[0] + wind * 0.09, t, 0.3); SFX.air.fl.frequency.setTargetAtTime(A[1] + wind * 900, t, 0.3);
  if (go && Math.random() < 0.006) { const v = 0.05; ({ birds: () => { for (let i = 0; i < 4; i++) tone(random(2200, 3400), 0.08, 'sine', v, random(2600, 4200), i * 0.1); }, kitchen: () => sweep(5200, 3000, 0.9, 0.05, 0.6), factory: () => { tone(320, 0.25, 'square', 0.02, 180); sweep(2400, 1200, 0.4, 0.08, 6); }, city: () => tone(random(500, 700), 0.5, 'sine', 0.03, random(300, 420)), toys: () => { tone(988, 0.12, 'triangle', v); tone(1319, 0.16, 'triangle', v, null, 0.12); }, wind: () => sweep(300, 900, 1.8, 0.12, 2) }[L.amb] || (() => {}))(); }
}
const RALLY_MUSIC = { 1: { bpm: 122, root: 57, scale: 'major', style: 'bouncy' }, 2: { bpm: 124, root: 52, scale: 'phrygian', style: 'desert' }, 3: { bpm: 132, root: 54, scale: 'minor', style: 'synth' }, 4: { bpm: 130, root: 60, scale: 'major', style: 'folk' } };
