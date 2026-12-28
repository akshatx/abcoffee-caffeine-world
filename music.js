// abfm stations, the pickup song and street sounds. Every tune here is original and synthesised as it plays.
'use strict';
const hz = n => 440 * pow(2, (n - 69) / 12), rnd = Math.random;
/* ---------- instruments: each writes to a given output at an exact time ---------- */
const INS = {
  note(o, f, t, d, v, ty = 'triangle', cut = 1300, a = .015, to) { const c = SND.ac, s = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = cut; s.type = ty; s.frequency.setValueAtTime(f, t); if (to) s.frequency.exponentialRampToValueAtTime(to, t + d * .8); s.detune.value = rnd() * 8 - 4; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0006, t + d); s.connect(l); l.connect(g); g.connect(o); s.start(t); s.stop(t + d + .08); },
  noise(o, t, d, v, f, ty = 'bandpass', q = 1) { const c = SND.ac, s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); s.buffer = SND.nb; l.type = ty; l.frequency.value = f; l.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0006, t + d); s.connect(l); l.connect(g); g.connect(o); s.start(t, rnd()); s.stop(t + d + .05); },
  kick(o, t, v = .42) { this.note(o, 125, t, .26, v, 'sine', 900, .003, 42); }, clap(o, t, v = .2) { for (const q of [0, .012, .024]) this.noise(o, t + q, .13, v * .6, 1700, 'bandpass', .8); }, hat(o, t, v = .05, d = .04) { this.noise(o, t, d, v, 7400, 'highpass'); },
  bass(o, n, t, d, v = .2) { this.note(o, hz(n), t, d, v, 'sine', 900, .008); this.note(o, hz(n), t, d * .8, v * .32, 'sawtooth', 380, .008); },
  pluck(o, n, t, d, v, bend) { const f = hz(n); this.note(o, bend ? f * .945 : f, t, d, v, 'sawtooth', 2100, .004, f); this.note(o, f * 2.003, t, d * .5, v * .35, 'triangle', 4200, .003); },
  bell(o, n, t, d, v) { const f = hz(n); this.note(o, f, t, d, v, 'sine', 6000, .003); this.note(o, f * 2.76, t, d * .4, v * .3, 'sine', 9000, .002); this.note(o, f * 1.004, t + .055, d * .8, v * .5, 'sine', 6000, .003); },
  /* tabla strokes: na, tin and ka on the small drum, ge on the big one */
  tab(o, k, t, v = .3) { if (/n|D/.test(k)) { this.note(o, 392, t, .16, v * .55, 'triangle', 2600, .002); this.note(o, 784, t, .09, v * .3, 'sine', 5000, .002); this.noise(o, t, .02, v * .4, 3200); } if (/t|H/.test(k)) this.note(o, 330, t, .32, v * .5, 'triangle', 1500, .002, 326); if (/g|D|H/.test(k)) this.note(o, 78, t, .36, v * 1.1, 'sine', 700, .004, 112); if (k === 'k') this.noise(o, t, .05, v * .6, 520, 'lowpass'); },
};
/* ---------- stations: play(i, t, o) is called once per step ---------- */
const CHORD = { lofi: [[57, 60, 64, 67, 71], [50, 57, 60, 65, 69], [55, 59, 62, 65, 69], [48, 55, 59, 64, 67]], disco: [[46, 62, 65, 69, 74], [48, 64, 67, 72, 76], [45, 60, 64, 67, 72], [50, 62, 65, 69, 72]], rain: [[50, 57, 62, 64, 69], [48, 55, 60, 65, 67], [43, 55, 62, 65, 69], [45, 57, 60, 65, 67]] };
/* keherwa for Mumbai, dhol chaal for Delhi, a mridangam-style adi pattern for Bengaluru; D and H are dha and dhin */
const TAAL = { mumbai: 'Dgn-tnkH', ncr: 'D--nnDDnD--nnDn-', bangalore: 'tkHgtkDntngktDnk' }, RAGA = { mumbai: [0, 2, 4, 7, 9], ncr: [0, 2, 5, 7, 10], bangalore: [0, 2, 4, 7, 11] };
let walkN = 5; const STATION = {
  lofi: { n: 'Lo-fi chai', s: 'Slow keys, soft drums', bpm: 78, div: 2, play(b, t, o, sp) { const i = b % 8, c = CHORD.lofi[(b >> 3) % 4]; if (i % 2) t += sp * .16; if (i === 0 || i === 3) c.forEach((n, k) => INS.note(o, hz(n), t + k * .012, i ? 1.1 : 2.2, .05)); if (i === 0 || i === 5) INS.note(o, hz(c[0] - 12), t, .6, .22, 'sine'); if (i === 0 || i === 4 && (b >> 3) % 2 || i === 5) INS.kick(o, t, .4); if (i === 2 || i === 6) INS.noise(o, t, .15, .13, 1700); INS.hat(o, t, .045); if (rnd() < .34) INS.note(o, hz(c[1 + floor(rnd() * 4)] + 12), t, .7, .045, 'sine'); } },
  disco: { n: 'Rooftop disco', s: 'Four on the floor, top down', bpm: 118, div: 4, play(b, t, o) { const i = b % 16, bar = (b >> 4) % 8, c = CHORD.disco[bar % 4]; if (i % 4 === 0) INS.kick(o, t, .36); if (i === 4 || i === 12) INS.clap(o, t, .17); if (i % 4 === 2) INS.hat(o, t, .06, .12); else INS.hat(o, t, .022, .03); if ([0, 3, 6, 8, 11, 14].includes(i)) INS.bass(o, c[0] - 12 + (i === 6 || i === 14 ? 12 : 0), t, .2, .2); if ([2, 5, 10, 13].includes(i)) c.slice(1).forEach(n => INS.note(o, hz(n), t, .16, .035, 'sawtooth', 1900, .004)); if (bar > 3 && i % 4 === 2 && rnd() < .8) INS.note(o, hz(c[1 + floor(rnd() * 4)] + 12), t, .3, .05, 'square', 2200, .01); } },
  desi: { n: 'Desi beats', s: 'City taal with a plucked lead', bpm: 96, div: 4, play(b, t, o, sp) { const T_ = TAAL[W.id], k = T_[b % T_.length], c = b % 32; if (k !== '-') INS.tab(o, k, t, b % 4 ? .24 : .34); if (c % 16 === 0) for (const [n, q] of [[45, 0], [50, .35], [50, .7], [38, 1.05]]) INS.note(o, hz(n), t + q, 2.4, .045, 'sawtooth', 900, .02); if (c % 2 === 0 && (c % 32 < 14 || c % 32 > 17) && rnd() < .62) { const R = RAGA[W.id]; walkN = clamp(walkN + floor(rnd() * 5) - 2, 0, 12); if (c === 0) walkN = 5; INS.pluck(o, 62 + R[walkN % 5] + 12 * floor(walkN / 5) - 12, t, rnd() < .3 ? .9 : .42, .07, rnd() < .35); } } },
  rain: { n: 'Monsoon unplugged', s: 'Santoor, pads and rain', bpm: 66, div: 4, play(b, t, o) { const i = b % 16, c = CHORD.rain[(b >> 4) % 4]; if (i === 0) c.forEach((n, k) => INS.note(o, hz(n), t + k * .03, 3.8, .04, 'triangle', 700, .9)); if (rnd() < (i % 2 ? .22 : .55)) INS.bell(o, c[1 + floor(rnd() * 4)] + 12, t + rnd() * .02, 1.5, .05); if (i === 0 || i === 10) INS.note(o, hz(c[0] - 12), t, 1.4, .16, 'sine', 500, .05); } },
};
/* ---------- the pickup song: "Double Shot Disco", written for this game ---------- */
const LEAD = [[69, 0, 72, 74, 0, 72, 69, 0], [67, 67, 0, 69, 72, 0, 0, 0], [76, 0, 74, 72, 0, 69, 72, 0], [74, 0, 0, 69, 65, 0, 67, 0], [69, 72, 74, 0, 77, 0, 74, 0], [76, 0, 72, 0, 67, 0, 69, 0], [72, 0, 69, 65, 0, 67, 69, 0], [65, 0, 0, 0, 0, 0, 0, 0]], JCH = [0, 1, 2, 3, 0, 1, 3, 4];
/* your own song, if you add one: it stays in this browser */
const SONG = { url: null, name: '', el: null,
  db(f) { return new Promise((ok, no) => { const r = indexedDB.open('ab-city', 1); r.onupgradeneeded = () => r.result.createObjectStore('song'); r.onerror = () => no(r.error); r.onsuccess = () => { const q = f(r.result.transaction('song', 'readwrite').objectStore('song')); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }; }); },
  use(file) { if (this.url) URL.revokeObjectURL(this.url); this.url = file ? URL.createObjectURL(file) : null; this.name = file ? String(file.name || 'Your song').replace(/\.[a-z0-9]+$/i, '').slice(0, 60) : ''; },
  async load() { try { const f = await this.db(s => s.get('pickup')); if (f) this.use(f); } catch { } },
  async set(file) { this.use(file); try { await this.db(s => file ? s.put(file, 'pickup') : s.delete('pickup')); return true; } catch { return !file; } } };
SONG.load();
Object.assign(SND, {
  st: 0, beat: 0,
  /* k is a station key, or '' for off */
  tune(k) { this.radio = STATION[k] ? k : ''; if (this.ac) { this.rg.gain.setTargetAtTime(this.radio && !this.song ? .42 : 0, this.ac.currentTime, .25); this.next = this.ac.currentTime + .12; this.beat = 0; } },
  tick() { if (!this.ac || !this.radio || !W) return; const S = STATION[this.radio], sp = 60 / S.bpm / S.div, now = this.ac.currentTime; if (this.next < now - .5) this.next = now + .05; while (this.next < now + .25) { S.play(this.beat++, this.next, this.rg, sp); this.next += sp; } },
  duck(v) { if (this.ac) this.rg.gain.setTargetAtTime(this.radio && !v ? .42 : 0, this.ac.currentTime, .3); },
  jingle() {
    const a = this.ac, o = this.jg = a.createGain(), sp = 60 / 120 / 4, t0 = a.currentTime + .06; o.gain.value = .8; o.connect(this.m); const CH = [...CHORD.disco, [53, 60, 65, 69, 72]];
    for (let b = 0; b < 8; b++) { const c = CH[JCH[b]], end = b === 7; for (let i = 0; i < 16; i++) { const t = t0 + (b * 16 + i) * sp; if (end && i > 0) break; if (i % 4 === 0) INS.kick(o, t, .4); if (i === 4 || i === 12) INS.clap(o, t, .2); if (i % 4 === 2) INS.hat(o, t, .07, .12); if ([0, 3, 6, 10, 12, 14].includes(i)) INS.bass(o, c[0] - 12 + (i === 6 || i === 14 ? 12 : 0), t, end ? .9 : .2, .22); if (b > 1 && [2, 5, 10, 13].includes(i) || end) c.slice(1).forEach(n => INS.note(o, hz(n), t, end ? 1.8 : .15, .04, 'sawtooth', 2100, .004)); if (i % 2 === 0 && LEAD[b][i / 2]) { const n = LEAD[b][i / 2], d = end ? 1.6 : .26; INS.note(o, hz(n), t, d, .1, 'square', 2600, .008); INS.note(o, hz(n + 12), t, d, .05, 'triangle', 5000, .005); if (b > 3) INS.note(o, hz(n - 5), t, d, .035, 'square', 1800, .01); } } }
    return 7 * 16 * sp + 2.2;
  },
  /* a song you choose in settings: ab, disco or own. It repeats until you turn it off */
  play(k) {
    this.start(); if (!this.ac || this.song === k) return; this.stopSong(true); if (k === 'own' && !SONG.url || k === 'ab' && typeof PICKUP_SONG !== 'string') { this.duck(0); return; } this.song = k; this.duck(1);
    if (k === 'disco') { const go = () => { if (this.jg) this.jg.disconnect(); this.sT = setTimeout(go, this.jingle() * 1000); }; go(); } else { const e = SONG.el = new Audio(k === 'own' ? SONG.url : PICKUP_SONG); e.loop = true; e.volume = .8; e.muted = !this.on; e.onerror = () => { if (SONG.el !== e) return; this.stopSong(); toast('That song file would not play', 'Try an MP3 or WAV in settings'); }; e.play().catch(() => { if (SONG.el === e) this.stopSong(); }); }
    $('#np').hidden = false; $('#np b').textContent = { ab: 'Espresso', disco: 'Double Shot Disco', own: SONG.name }[k]; $('#np small').textContent = { ab: 'Sabrina Carpenter', disco: 'Made for this game', own: 'Your song' }[k]; this.songSync();
  },
  stopSong(quiet) { clearTimeout(this.sT); if (SONG.el) { const e = SONG.el; SONG.el = null; e.pause(); } if (this.jg) { const g = this.jg; this.jg = null; g.gain.setTargetAtTime(0, this.ac.currentTime, .06); setTimeout(() => g.disconnect(), 400); } if (this.song) { this.song = ''; if (!quiet) this.duck(0); } $('#np').hidden = true; this.songSync(); },
  songSync() { document.querySelectorAll('#opts [data-g=song] button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === (this.song || ''))); if (G.state === 'home' && !G.panel) homeBar(); },
  /* the barista says welcome (w) or thank you (t). Each deck keeps its own voice and take */
  vb: {}, async say(kind, id) {
    if (!this.ac || !this.on || typeof VOICE !== 'object') return; const i = max(0, OUTLETS.findIndex(o => o.id === id)), k = kind + ((id % 3 === 1 ? 0 : 2) + (i >> 1) % 2) + (i % 3); this.said = k;
    try { const b = this.vb[k] || (this.vb[k] = await this.ac.decodeAudioData(Uint8Array.from(atob(VOICE[k]), c => c.charCodeAt(0)).buffer)); if (this.said !== k || !this.on) return; if (this.vs) try { this.vs.stop(); } catch { } const s = this.vs = this.ac.createBufferSource(), g = this.ac.createGain(); g.gain.value = 1.5; s.buffer = b; s.connect(g); g.connect(this.m); s.start(); this.duck(1); if (SONG.el) SONG.el.volume = .22; if (this.jg) this.jg.gain.setTargetAtTime(.2, this.ac.currentTime, .05); s.onended = () => { if (this.vs !== s) return; this.vs = null; if (!this.song) this.duck(0); if (SONG.el) SONG.el.volume = .8; if (this.jg) this.jg.gain.setTargetAtTime(.8, this.ac.currentTime, .2); }; } catch (e) { console.warn('voice', e); }
  },
  /* one-off sounds */
  at(f) { if (this.ac) f(this.ac.currentTime + .01, this.m); },
  fanfare() { this.at((t, o) => [65, 69, 72, 77].forEach((n, i) => { INS.note(o, hz(n), t + i * .1, i === 3 ? 1.1 : .22, .1, 'square', 2400, .01); INS.note(o, hz(n - 12), t + i * .1, i === 3 ? 1.1 : .22, .1, 'triangle', 1800, .01); })); },
  doorbell() { this.at((t, o) => { INS.bell(o, 76, t, 1.1, .16); INS.bell(o, 72, t + .5, 1.5, .16); }); },
  ping() { this.at((t, o) => { INS.bell(o, 81, t, .3, .1); INS.bell(o, 88, t + .12, .5, .1); }); },
  grind() { this.at((t, o) => { INS.note(o, 118, t, 1.3, .06, 'sawtooth', 900, .1); INS.noise(o, t, 1.3, .12, 2300, 'bandpass', .7); }); },
  clink() { this.at((t, o) => { INS.bell(o, 93, t, .35, .07); INS.bell(o, 98, t + .05, .3, .05); }); },
  purr() { this.at((t, o) => { for (let i = 0; i < 44; i++) INS.note(o, 46 + (i % 2) * 5, t + i * .05, .06, .11, 'sawtooth', 210, .01); }); },
  latch() { this.at((t, o) => { INS.noise(o, t, .05, .3, 900); INS.note(o, 150, t + .05, .5, .03, 'sawtooth', 700, .05, 210); }); },
  rustle() { this.at((t, o) => { for (let i = 0; i < 5; i++) INS.noise(o, t + i * .07 + rnd() * .03, .06, .1, 3600 + rnd() * 1500); }); },
  /* street life: a murmur that follows the crowd, crickets after dark, and something in the distance every few seconds */
  street(dt, c) {
    if (!this.ac) return; if (!this.mur) { const mk = (f, q) => { const s = this.ac.createBufferSource(), l = this.ac.createBiquadFilter(), g = this.ac.createGain(); s.buffer = this.nb; s.loop = true; l.type = 'bandpass'; l.frequency.value = f; l.Q.value = q; g.gain.value = 0; s.connect(l); l.connect(g); g.connect(this.m); s.start(); return g.gain; }; this.mur = mk(430, 1.1); this.cri = mk(4600, 14); this.jam = mk(150, .7); }
    const t = this.ac.currentTime, dim = c.in ? .25 : 1, set = (g, v) => g.setTargetAtTime(v, t, .4); set(this.mur, c.crowd * .05 * dim * (.75 + .25 * sin(t * 1.7) * sin(t * .6))); set(this.cri, c.night * (1 - c.rain) * .05 * dim * (sin(t * 21) > 0 ? 1 : .3)); set(this.jam, c.road * .16 * dim * (1 - c.night * .5));
    if ((this.st -= dt) > 0) return; this.st = 1.8 + rnd() * 4.2; const o = this.ac.createGain(), pan = this.ac.createStereoPanner ? this.ac.createStereoPanner() : null; o.gain.value = dim * (.35 + rnd() * .5); if (pan) { pan.pan.value = rnd() * 1.6 - .8; o.connect(pan); pan.connect(this.m); } else o.connect(this.m); setTimeout(() => { o.disconnect(); pan && pan.disconnect(); }, 5000); const q = t + .02, r = rnd(), day = c.night < .5;
    if (r < .3) { const k = [[392, 494], [620, 780], [700, 880], [233, 294], [415, 523]][floor(rnd() * 5)], n = rnd() < .5 ? 2 : 1; for (let i = 0; i < n; i++) k.forEach(f => INS.note(o, f, q + i * .24, .2, .03, 'square', 1100)); }
    else if (day && c.rain < .3 && r < .55) for (let i = 0, n = 2 + floor(rnd() * 3); i < n; i++) { INS.note(o, 760, q + i * .42, .26, .035, 'sawtooth', 1500, .02, 520); INS.noise(o, q + i * .42, .24, .05, 1300, 'bandpass', 3); }
    else if (day && c.rain < .3 && r < .8) for (let i = 0, n = 4 + floor(rnd() * 5); i < n; i++) INS.note(o, 3000 + rnd() * 1300, q + i * .11 + rnd() * .04, .07, .03, 'sine', 9000, .008, 3600 + rnd() * 900);
    else if (day && r < .88) for (let i = 0; i < 4; i++) INS.note(o, 880 + i * 45, q + i * .62, .42, .05, 'sine', 4000, .05, 1240 + i * 50);
    else if (!day && r < .62) for (let i = 0; i < 3; i++) { INS.note(o, 420, q + i * .3, .13, .06, 'sawtooth', 900, .01, 230); INS.noise(o, q + i * .3, .1, .06, 700); }
    else if (r < .95) for (let i = 0; i < 3; i++) INS.bell(o, 96, q + i * .16, .3, .025); else INS.noise(o, q, 1.6, .05, 3100, 'bandpass', 9);
  },
});
/* nothing keeps playing in a tab you are not looking at */
document.addEventListener('visibilitychange', () => { const h = document.hidden; if (h && SND.song === 'disco') SND.stopSong(); if (SONG.el) h ? SONG.el.pause() : SONG.el.play().catch(() => SND.stopSong()); if (SND.ac) h ? SND.ac.suspend() : SND.ac.resume(); });
