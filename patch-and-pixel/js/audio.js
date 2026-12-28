// PATCH & PIXEL — original procedural audio. Everything is synthesised with Web Audio at runtime:
// a cozy chord-loop soundtrack, office/server/rain ambience, footsteps, UI sounds and per-character dialogue voices.
let ctx = null, bus = {}, noiseBuf = null, amb = {}, musicTimer = null, cfg = null;

export function startAudio(settings, song) {
  cfg = settings; if (song) pendingSong = song;
  if (ctx) { ctx.resume?.(); setVolumes(settings); if (song) setSong(song); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  const master = ctx.createGain(); master.connect(ctx.destination);
  bus.master = master;
  for (const k of ["music", "ambient", "dialogue", "sfx"]) { bus[k] = ctx.createGain(); bus[k].connect(master); const an = ctx.createAnalyser(); an.fftSize = 1024; bus[k].connect(an); bus[k + "M"] = an; }
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); let last = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = w * 0.5 + last * 3; }
  setVolumes(settings);
  buildAmbience(); startMusic();
}
export function setVolumes(s) {
  cfg = s; if (!ctx) return;
  const q = s.quiet ? 0.45 : 1, t = ctx.currentTime;
  bus.master.gain.setTargetAtTime(s.master * q, t, .05);
  bus.music.gain.setTargetAtTime(s.music * 0.5, t, .2);
  bus.ambient.gain.setTargetAtTime(s.ambient * 0.6, t, .2);
  bus.dialogue.gain.setTargetAtTime(s.dialogue * 1.0, t, .05);
  bus.sfx.gain.setTargetAtTime(s.sfx * 1.0, t, .05);
}
const noise = () => { const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true; n.loopStart = Math.random(); return n; };

function buildAmbience() {
  const mk = (type, f, q) => { const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; if (q) fl.Q.value = q; return fl; };
  // office room tone
  const n1 = noise(), f1 = mk("lowpass", 260), g1 = ctx.createGain(); g1.gain.value = 0; n1.connect(f1).connect(g1).connect(bus.ambient); n1.start(); amb.office = g1;
  // server fans
  const n2 = noise(), f2 = mk("bandpass", 620, .8), g2 = ctx.createGain(); g2.gain.value = 0; n2.connect(f2).connect(g2).connect(bus.ambient); n2.start(); amb.server = g2;
  const o2 = ctx.createOscillator(), og = ctx.createGain(); o2.frequency.value = 118; og.gain.value = .015; o2.connect(og).connect(g2); o2.start();
  // rain
  const n3 = noise(), f3 = mk("highpass", 900), f3b = mk("lowpass", 7000), g3 = ctx.createGain(); g3.gain.value = 0; n3.connect(f3).connect(f3b).connect(g3).connect(bus.ambient); n3.start(); amb.rain = g3; amb.rainLP = f3b;
  // outdoor breeze
  const n4 = noise(), f4 = mk("bandpass", 400, .4), g4 = ctx.createGain(); g4.gain.value = 0; n4.connect(f4).connect(g4).connect(bus.ambient); n4.start(); amb.wind = g4;
}
let birdT = 0;
export function setScene({ indoor, rain, server, outdoor, pc }) {
  if (!ctx) return; const t = ctx.currentTime;
  amb.office.gain.setTargetAtTime(indoor ? 0.22 : 0.02, t, .6);
  amb.server.gain.setTargetAtTime(0.32 * server, t, .4);
  amb.rain.gain.setTargetAtTime(rain ? (indoor ? 0.10 : 0.30) : 0, t, .8);
  amb.rainLP.frequency.setTargetAtTime(indoor ? 1600 : 7000, t, .5);
  amb.wind.gain.setTargetAtTime(outdoor ? (rain ? 0.12 : 0.06) : 0, t, .8);
  if (outdoor && !rain && !pc && performance.now() > birdT) { birdT = performance.now() + 2500 + Math.random() * 5000; bird(); }
}
function bird() {
  const t = ctx.currentTime, n = 2 + (Math.random() * 3 | 0), base = 2200 + Math.random() * 1400;
  for (let i = 0; i < n; i++) { const o = ctx.createOscillator(), g = ctx.createGain(), s = t + i * .13; o.type = "sine"; o.frequency.setValueAtTime(base, s); o.frequency.exponentialRampToValueAtTime(base * 1.4, s + .06); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.05, s + .01); g.gain.exponentialRampToValueAtTime(.0001, s + .09); o.connect(g).connect(bus.ambient); o.start(s); o.stop(s + .1); }
}

// ---------- music: two original songs on one scheduler, crossfaded with setSong() ----------
// "day":  Fmaj7 – Dm9 – Bbmaj7 – C6 at 72 bpm, soft pad + bass + sparse pentatonic plucks.
// "menu" ("Lamplight"): a slow D-major waltz in 3/4 at 76 bpm — music-box melody, warm electric-piano
//         oom-pah-pah, soft pad, round bass and a faint fireplace crackle. Composed, not random, so it is hummable.
const CH = [[53, 57, 60, 64], [50, 53, 57, 64], [46, 50, 53, 57], [48, 52, 55, 57]], PENT = [65, 67, 69, 72, 74, 77, 79, 81];
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const MENU_CH = [ // [bass, voicing] per bar, 16 bars
  [50, [62, 66, 69, 73]], [50, [62, 66, 69, 73]], [47, [59, 62, 66, 69]], [47, [59, 62, 66, 69]],
  [43, [55, 59, 62, 66]], [43, [55, 59, 62, 66]], [45, [57, 61, 64, 66]], [45, [57, 61, 64, 66]],
  [50, [62, 66, 69, 73]], [50, [62, 66, 69, 73]], [42, [54, 57, 61, 64]], [42, [54, 57, 61, 64]],
  [40, [55, 59, 62, 64]], [40, [55, 59, 62, 64]], [45, [57, 62, 64, 67]], [45, [57, 61, 64, 67]]];
const MENU_MEL = [ // [midi, beat, beats] per bar
  [[81, 0, 1], [78, 1, 1], [76, 2, 1]], [[78, 0, 3]], [[74, 0, 1], [78, 1, 1], [81, 2, 1]], [[83, 0, 2], [81, 2, 1]],
  [[79, 0, 1.5], [78, 1.5, .5], [76, 2, 1]], [[74, 0, 2], [71, 2, 1]], [[73, 0, 1], [76, 1, 1], [78, 2, 1]], [[76, 0, 3]],
  [[81, 0, 1], [78, 1, 1], [81, 2, 1]], [[86, 0, 2], [85, 2, 1]], [[81, 0, 1.5], [78, 1.5, .5], [73, 2, 1]], [[76, 0, 3]],
  [[79, 0, 1], [78, 1, 1], [76, 2, 1]], [[71, 0, 1], [74, 1, 1], [79, 2, 1]], [[78, 0, 2], [76, 2, 1]], [[74, 0, 3]]];
const D_PENT = [86, 88, 90, 93, 95, 98];
const songs = {}; let cur = null, pendingSong = "day", sNext = 0, sStep = 0, sPass = 0;
function songOut(cut, echo, fbk, wet) {
  const g = ctx.createGain(); g.gain.value = 0; g.connect(bus.music);
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = cut; lp.connect(g);
  const dl = ctx.createDelay(1.5), fb = ctx.createGain(), dg = ctx.createGain(); dl.delayTime.value = echo; fb.gain.value = fbk; dg.gain.value = wet;
  dl.connect(fb).connect(dl); dl.connect(dg).connect(lp);
  return { g, lp, dl };
}
function startMusic() {
  songs.day = songOut(1800, (60 / 72) * .75, .35, .3);
  songs.menu = songOut(2600, (60 / 76) * 1.5, .3, .28);
  musicTimer = setInterval(tickMusic, 100);
  setSong(pendingSong);
}
export const songNow = () => cur;
export const _bus = () => ({ ctx, bus });
export function setSong(name) {
  pendingSong = name; if (!ctx || !songs.day || cur === name) return;
  const t = ctx.currentTime;
  for (const k in songs) { songs[k].g.gain.cancelScheduledValues(t); songs[k].g.gain.setTargetAtTime(k === name ? 1 : 0, t, k === name ? .8 : .35); }
  cur = name; sNext = t + .25; sStep = 0; sPass = 0;
}
function tickMusic() {
  if (!cur) return;
  if (cur === "day") {
    const beat = 60 / 72, o = songs.day;
    while (sNext < ctx.currentTime + .4) {
      const bar = Math.floor(sStep / 8) % 8, ch = CH[Math.floor(bar / 2)], e8 = sStep % 8;
      if (e8 === 0 && bar % 2 === 0) ch.forEach((m, i) => pad(hz(m), sNext, beat * 8, o.lp, i));
      if (e8 === 0 || e8 === 4) note(hz(ch[0] - 12), sNext, beat * 1.6, "sine", .10, o.lp);
      if (Math.random() < (e8 % 2 ? .18 : .32)) { const m = PENT[Math.random() * PENT.length | 0]; pluck(hz(m), sNext, o.dl, o.lp); }
      sNext += beat / 2; sStep++;
    }
  } else {
    const beat = 60 / 76, o = songs.menu;
    while (sNext < ctx.currentTime + .4) {
      const bar = Math.floor(sStep / 6) % 16, e = sStep % 6, t = sNext, [bass, v] = MENU_CH[bar];
      if (bar === 0 && e === 0 && sStep > 0) sPass++;
      if (e === 0) { note(hz(bass - 12), t, beat * 2.6, "sine", .11, o.lp); if (bar % 2 === 0) v.forEach((m, i) => pad(hz(m), t, beat * 6, o.lp, i, .022)); keys(hz(v[0]), t, beat * 1.4, o.lp, .045); }
      if (e === 2 || e === 4) { keys(hz(v[1]), t, beat * .9, o.lp, .03); keys(hz(v[2]), t, beat * .9, o.lp, .026); keys(hz(v[3]), t, beat * .9, o.lp, .02); }
      const quiet = sPass % 3 === 2; // every third pass the melody rests and only twinkles, so the loop breathes
      for (const [m, b, d] of MENU_MEL[bar]) if (Math.abs(b * 2 - e) < .01) { if (!quiet) musicBox(hz(m), t, beat * Math.max(1.2, d), o, .07); }
      if (e % 2 === 1 && (quiet ? Math.random() < .3 : (sPass > 0 && Math.random() < .07))) musicBox(hz(D_PENT[Math.random() * D_PENT.length | 0]), t, beat, o, .022);
      if (Math.random() < .35) crackle(t + Math.random() * beat / 2, o.g);
      sNext += beat / 2; sStep++;
    }
  }
}
function musicBox(f, t, d, o, v) { // bright tine: fundamental + soft 2nd and 5th partials, quick ping and long ring
  [[1, v], [2, v * .28], [5.04, v * .07]].forEach(([k, a], i) => { const os = ctx.createOscillator(), g = ctx.createGain(); os.type = "sine"; os.frequency.value = f * k;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + (i ? .5 : d + .9)); os.connect(g); g.connect(o.lp); if (!i) g.connect(o.dl); os.start(t); os.stop(t + d + 1); });
}
function keys(f, t, d, out, v) { // warm electric-piano: sine with a gentle tremolo and a soft bell overtone
  const os = ctx.createOscillator(), g = ctx.createGain(), tr = ctx.createOscillator(), tg = ctx.createGain(), ov = ctx.createOscillator(), og = ctx.createGain();
  os.type = "sine"; os.frequency.value = f; ov.type = "sine"; ov.frequency.value = f * 4; tr.frequency.value = 4.5; tg.gain.value = v * .25;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d + .4);
  og.gain.setValueAtTime(v * .12, t); og.gain.exponentialRampToValueAtTime(.0001, t + .25);
  tr.connect(tg).connect(g.gain); os.connect(g).connect(out); ov.connect(og).connect(out);
  [os, ov, tr].forEach(x => { x.start(t); x.stop(t + d + .5); });
}
function crackle(t, out) { const n = noise(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); fl.type = "bandpass"; fl.frequency.value = 1500 + Math.random() * 2500; fl.Q.value = 2;
  g.gain.setValueAtTime(.012 + Math.random() * .02, t); g.gain.exponentialRampToValueAtTime(.0001, t + .015 + Math.random() * .02); n.connect(fl).connect(g).connect(out); n.start(t); n.stop(t + .05); }
function pad(f, t, d, out, i, v = .035) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = i % 2 ? "triangle" : "sine"; o.frequency.value = f; o.detune.value = (i - 1.5) * 4; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 1.2); g.gain.setValueAtTime(v, t + d - 1.2); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .05); }
function note(f, t, d, type, v, out) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .05); }
function pluck(f, t, dl, out) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "triangle"; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.06, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + .7); o.connect(g); g.connect(out); g.connect(dl); o.start(t); o.stop(t + .75); }

// ---------- sfx ----------
function tone(f, d, { type = "sine", v = .12, at = 0, to, b = bus.sfx } = {}) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(b); o.start(t); o.stop(t + d + .02);
}
function burst(d, f, { v = .2, at = 0, type = "lowpass", q = 1, b = bus.sfx } = {}) {
  const t = ctx.currentTime + at, n = noise(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); n.connect(fl).connect(g).connect(b); n.start(t); n.stop(t + d + .02);
}
export function sfx(k) {
  if (!ctx) return;
  switch (k) {
    case "click": tone(1400, .03, { type: "square", v: .03 }); break;
    case "key": burst(.025, 3200, { v: .05, type: "bandpass", q: 2 }); break;
    case "open": tone(520, .08, { v: .06, to: 780 }); break;
    case "notify": tone(988, .18, { v: .07 }); tone(1319, .28, { v: .06, at: .12 }); break;
    case "startup": [0, 4, 7, 11, 16].forEach((s, i) => tone(hz(60 + s), 1.2, { type: "triangle", v: .05, at: i * .09 })); break;
    case "good": tone(784, .12, { v: .08 }); tone(1175, .2, { v: .07, at: .09 }); break;
    case "bad": tone(220, .25, { type: "triangle", v: .09, to: 160 }); break;
    case "complete": [0, 4, 7, 12].forEach((s, i) => tone(hz(72 + s), .3, { type: "triangle", v: .07, at: i * .08 })); break;
    case "levelup": [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => tone(hz(67 + s), .45, { type: "square", v: .04, at: i * .07 })); break;
    case "ach": [0, 7, 12].forEach((s, i) => tone(hz(76 + s), .5, { type: "sine", v: .07, at: i * .1 })); break;
    case "step": burst(.05, 380, { v: .06 }); break;
    case "stepgrass": burst(.07, 1400, { v: .03, type: "bandpass", q: .7 }); break;
    case "door": tone(140, .15, { type: "triangle", v: .08 }); burst(.25, 900, { v: .05, at: .02, type: "bandpass" }); break;
    case "coffee": burst(1.4, 500, { v: .08, type: "bandpass", q: 3 }); tone(90, 1.2, { type: "sawtooth", v: .02 }); break;
    case "printer": for (let i = 0; i < 4; i++) tone(180 + i * 20, .12, { type: "sawtooth", v: .025, at: i * .14 }); break;
    case "dlgopen": tone(660, .07, { v: .05, to: 880, b: bus.dialogue }); break;
    case "select": tone(990, .05, { v: .05, b: bus.dialogue }); break;
    case "story": [0, 7, 12, 16].forEach((s, i) => tone(hz(69 + s), .7, { type: "sine", v: .06, at: i * .12, b: bus.dialogue })); break;
    case "pickup": tone(1047, .1, { v: .07 }); tone(1568, .2, { v: .06, at: .08 }); break;
    case "talk": tone(520, .04, { type: "square", v: .03, b: bus.dialogue }); break;
  }
}
// ---------- dialogue typing voice ----------
// A soft tick (filtered click + short tonal pluck) per syllable-ish group of letters. Each character's voice sets
// pitch, timbre and speed. Ticks are tracked so skipping or closing dialogue silences them instantly.
const live = new Set(); let lastTick = 0, ducked = false;
export function blip(voice) {
  if (!ctx || !cfg || !cfg.typing) return;
  const now = ctx.currentTime; if (now - lastTick < 0.055) return; lastTick = now;
  const base = Math.max(340, Math.min(820, voice.f < 340 ? voice.f * 2.2 : voice.f));
  const f = base * (0.94 + Math.random() * 0.12), o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
  o.type = voice.wave === "square" ? "triangle" : voice.wave; o.frequency.setValueAtTime(f, now); o.frequency.exponentialRampToValueAtTime(f * 0.92, now + .05);
  lp.type = "lowpass"; lp.frequency.value = voice.wave === "square" ? 2600 : 1800;
  g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(0.16, now + .004); g.gain.exponentialRampToValueAtTime(.0001, now + .055);
  o.connect(lp).connect(g).connect(bus.dialogue); o.start(now); o.stop(now + .06);
  const n = ctx.createBufferSource(), ng = ctx.createGain(), bp = ctx.createBiquadFilter(); n.buffer = noiseBuf; bp.type = "bandpass"; bp.frequency.value = 3200; bp.Q.value = 1.2;
  ng.gain.setValueAtTime(0.05, now); ng.gain.exponentialRampToValueAtTime(.0001, now + .018); n.connect(bp).connect(ng).connect(bus.dialogue); n.start(now); n.stop(now + .02);
  const rec = { o, n }; live.add(rec); o.onended = () => live.delete(rec);
}
export function stopTyping() { if (!ctx) return; for (const r of live) { try { r.o.stop(); r.n.stop(); } catch (e) {} } live.clear(); }
export function duck(on) { if (!ctx || ducked === on) return; ducked = on; const s = cfg; bus.music.gain.setTargetAtTime((s.music * 0.5) * (on ? 0.45 : 1), ctx.currentTime, .15); }

// Level meter per bus (peak of the last ~20 ms). Used by automated tests to prove sound is actually produced.
export function meter() {
  if (!ctx) return null; const out = { state: ctx.state };
  for (const k of ["music", "ambient", "dialogue", "sfx"]) { const a = bus[k + "M"], d = new Float32Array(a.fftSize); a.getFloatTimeDomainData(d); out[k] = +Math.max(...d.map(Math.abs)).toFixed(4); }
  return out;
}
