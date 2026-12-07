import { local } from '../data/safeStorage';
import { festivalOf } from '../game/festival';

/** All sound is synthesised in the browser (Web Audio) — no audio files, no licensed music.
 *  Christmas melodies are public-domain carols (Jingle Bells 1857, We Wish You a Merry Christmas — traditional). */
export type MusicChoice = 'auto' | 'scifi' | 'xmas' | 'off';
export interface SoundPrefs { music: MusicChoice; volume: number; sfx: boolean }
const KEY = 'ddpcity.sound';
export function getPrefs(): SoundPrefs {
  try { return { music: 'auto', volume: 0.35, sfx: true, ...JSON.parse(local.getItem(KEY) ?? '{}') }; } catch { return { music: 'auto', volume: 0.35, sfx: true }; }
}
export function setPrefs(p: SoundPrefs) { local.setItem(KEY, JSON.stringify(p)); applyPrefs(); window.dispatchEvent(new Event('ddp:sound')); }

let ctx: AudioContext | null = null; let master: GainNode; let musicBus: GainNode; let sfxBus: GainNode; let echo: DelayNode;
function ensure(): AudioContext | null {
  if (ctx) return ctx;
  const AC = (window as any).AudioContext || (window as any).webkitAudioContext; if (!AC) return null;
  ctx = new AC() as AudioContext; master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
  musicBus = ctx.createGain(); sfxBus = ctx.createGain(); musicBus.connect(master); sfxBus.connect(master);
  // a soft space echo shared by the sci-fi sounds
  echo = ctx.createDelay(1); echo.delayTime.value = 0.32; const fb = ctx.createGain(); fb.gain.value = 0.32; const wet = ctx.createGain(); wet.gain.value = 0.35;
  echo.connect(fb); fb.connect(echo); echo.connect(wet); wet.connect(master);
  applyPrefs(); return ctx;
}
function applyPrefs() { if (!ctx) return; const p = getPrefs(); musicBus.gain.setTargetAtTime(p.music === 'off' ? 0 : p.volume * 0.5, ctx.currentTime, 0.2); sfxBus.gain.value = p.sfx ? 0.55 : 0; restartMusic(); }

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);
function tone(t: number, freq: number, dur: number, o: { type?: OscillatorType; vol?: number; attack?: number; bus?: AudioNode; glideTo?: number; echo?: boolean; filter?: number } = {}) {
  if (!ctx) return; const osc = ctx.createOscillator(); const g = ctx.createGain();
  osc.type = o.type ?? 'sine'; osc.frequency.setValueAtTime(freq, t); if (o.glideTo) osc.frequency.exponentialRampToValueAtTime(o.glideTo, t + dur);
  const v = o.vol ?? 0.3, a = o.attack ?? 0.008;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node: AudioNode = osc; if (o.filter) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.filter; osc.connect(f); node = f; }
  node.connect(g); g.connect(o.bus ?? sfxBus); if (o.echo) g.connect(echo);
  osc.start(t); osc.stop(t + dur + 0.05);
}
function noise(t: number, dur: number, vol: number, hp = 6000, bus?: AudioNode) {
  if (!ctx) return; const len = Math.ceil(ctx.sampleRate * dur); const buf = ctx.createBuffer(1, len, ctx.sampleRate); const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf; const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(bus ?? sfxBus); src.start(t);
}

export type Sfx = 'tap' | 'success' | 'coin' | 'error' | 'notify' | 'news' | 'award' | 'fireworks' | 'join';
export function sfx(name: Sfx) {
  if (!getPrefs().sfx || !ensure() || ctx!.state !== 'running') return; const t = ctx!.currentTime + 0.01;
  switch (name) {
    case 'tap': tone(t, 1250, 0.07, { vol: 0.08, glideTo: 1800 }); break;
    case 'notify': tone(t, 880, 0.12, { vol: 0.1, type: 'triangle' }); tone(t + 0.08, 1320, 0.16, { vol: 0.08, type: 'triangle' }); break;
    case 'success': [72, 76, 79].forEach((m, i) => tone(t + i * 0.07, hz(m), 0.3, { vol: 0.16, type: 'triangle', echo: true })); break;
    case 'coin': [84, 88, 91, 96].forEach((m, i) => tone(t + 0.12 + i * 0.055, hz(m), 0.22, { vol: 0.11, echo: true })); noise(t + 0.12, 0.25, 0.05, 9000); break;
    case 'error': tone(t, 220, 0.18, { vol: 0.12, type: 'square', filter: 900 }); tone(t + 0.12, 165, 0.22, { vol: 0.12, type: 'square', filter: 900 }); break;
    case 'news': tone(t, 600, 0.25, { vol: 0.1, glideTo: 2400, type: 'sawtooth', filter: 2600, echo: true }); tone(t + 0.22, 1800, 0.12, { vol: 0.07 }); break;
    case 'join': [60, 67, 72, 79].forEach((m, i) => tone(t + i * 0.09, hz(m), 0.6, { vol: 0.1, type: 'triangle', echo: true })); break;
    case 'fireworks': tone(t, 300, 0.6, { vol: 0.07, glideTo: 1400, type: 'sawtooth', filter: 1500 }); noise(t + 0.6, 0.9, 0.22, 900); noise(t + 0.75, 0.6, 0.08, 5000); break;
    case 'award': {
      // fanfare: brassy triad climb, a held chord, sparkles and a crowd-like shimmer
      const brass = (m: number, at: number, d: number, v = 0.12) => { tone(t + at, hz(m), d, { vol: v, type: 'sawtooth', filter: 2200, attack: 0.03 }); tone(t + at, hz(m) * 1.004, d, { vol: v * 0.6, type: 'square', filter: 1600, attack: 0.03 }); };
      brass(67, 0, 0.18); brass(67, 0.18, 0.12); brass(67, 0.3, 0.12); brass(72, 0.45, 0.9, 0.14);
      [76, 79, 84].forEach(m => brass(m, 0.45, 0.9, 0.08));
      [91, 96, 100, 103, 108].forEach((m, i) => tone(t + 0.55 + i * 0.07, hz(m), 0.35, { vol: 0.06, echo: true }));
      noise(t + 0.45, 1.4, 0.06, 4000); break;
    }
  }
}

// ---------------- background music ----------------
let timer: number | null = null; let nextT = 0; let step = 0; let playing: 'scifi' | 'xmas' | null = null;
const resolved = (): 'scifi' | 'xmas' | null => { const m = getPrefs().music; return m === 'off' ? null : m === 'auto' ? (festivalOf(new Date()) === 'christmas' ? 'xmas' : 'scifi') : m; };
function restartMusic() {
  const want = document.hidden ? null : resolved();
  if (want === playing && timer != null) return;
  if (timer != null) { clearInterval(timer); timer = null; } playing = want; if (!want || !ctx) return;
  step = 0; nextT = ctx.currentTime + 0.2; timer = window.setInterval(schedule, 100);
}
// Jingle Bells (chorus) + We Wish You a Merry Christmas — [midi, beats]; 0 = rest
const JINGLE: [number, number][] = [[76,1],[76,1],[76,2],[76,1],[76,1],[76,2],[76,1],[79,1],[72,1.5],[74,.5],[76,4],[77,1],[77,1],[77,1.5],[77,.5],[77,1],[76,1],[76,1],[76,.5],[76,.5],[76,1],[74,1],[74,1],[76,1],[74,2],[79,2],
  [76,1],[76,1],[76,2],[76,1],[76,1],[76,2],[76,1],[79,1],[72,1.5],[74,.5],[76,4],[77,1],[77,1],[77,1.5],[77,.5],[77,1],[76,1],[76,1],[76,.5],[76,.5],[79,1],[79,1],[77,1],[74,1],[72,4]];
const WISH: [number, number][] = [[67,1],[72,1],[72,.5],[74,.5],[72,.5],[71,.5],[69,1],[69,1],[69,1],[74,1],[74,.5],[76,.5],[74,.5],[72,.5],[71,1],[67,1],[67,1],[76,1],[76,.5],[77,.5],[76,.5],[74,.5],[72,1],[69,1],[67,.5],[67,.5],[69,1],[74,1],[71,1],[72,3],[0,1]];
const XMAS = [...JINGLE, [0, 2] as [number, number], ...WISH, [0, 2] as [number, number]];
const BASS_OF = (m: number) => (m >= 76 || m === 72 || m === 67 ? 48 : m === 77 || m === 69 ? 53 : 55);
// Sci-fi: slow pad chords (Am – F – C – G) with sparse echoing pings
const PADS = [[57, 60, 64], [53, 57, 60], [48, 55, 64], [55, 59, 62]];
function schedule() {
  if (!ctx || !playing) return;
  while (nextT < ctx.currentTime + 0.4) {
    if (playing === 'xmas') {
      const beat = 0.5; const [m, b] = XMAS[step % XMAS.length];
      if (m) { tone(nextT, hz(m + 12), b * beat * 1.6, { vol: 0.18, bus: musicBus }); tone(nextT, hz(m + 24), b * beat, { vol: 0.04, bus: musicBus }); // music box + shine
        if (b >= 1) tone(nextT, hz(BASS_OF(m)), b * beat * 0.9, { vol: 0.1, type: 'triangle', bus: musicBus, attack: 0.02 }); }
      if (step % 2 === 0) noise(nextT, 0.12, 0.025, 8000, musicBus); // sleigh bells
      nextT += b * beat; step++;
    } else {
      const bar = 4; const chord = PADS[step % PADS.length];
      chord.forEach(m => { tone(nextT, hz(m), bar + 0.6, { vol: 0.07, type: 'triangle', bus: musicBus, attack: 1.2, filter: 1200 }); tone(nextT, hz(m) * 1.006, bar + 0.6, { vol: 0.04, type: 'sine', bus: musicBus, attack: 1.4 }); });
      [0, 1.5, 2.5].forEach((off, i) => { if ((step + i) % 2 === 0) tone(nextT + off, hz(chord[(step + i) % 3] + 24), 0.4, { vol: 0.035, bus: musicBus, echo: true }); });
      nextT += bar; step++;
    }
  }
}

/** Browsers only allow sound after the first tap: unlock then, plus a soft click on every button. */
export function installSound() {
  const unlock = () => { const c = ensure(); if (c && c.state !== 'running') c.resume().then(restartMusic); else restartMusic(); };
  window.addEventListener('pointerdown', unlock, { capture: true });
  window.addEventListener('keydown', unlock, { capture: true, once: true });
  document.addEventListener('click', e => { if ((e.target as HTMLElement)?.closest?.('button, select, .news-head')) sfx('tap'); }, { capture: true });
  document.addEventListener('visibilitychange', () => restartMusic());
  window.addEventListener('ddp:toast', e => { const d = (e as CustomEvent).detail; sfx(d?.good ? 'success' : 'notify'); });
}
export const nowPlaying = () => playing;
