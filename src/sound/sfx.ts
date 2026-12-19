import { useSettings } from '../store/settings';

/** Tiny synthesized sound effects (Web Audio, no files). Silent when muted in Settings. */
type Name = 'good' | 'wrong' | 'solved' | 'star' | 'unit' | 'level' | 'tap';
const NOTES: Record<Name, { f: number; t: number; d: number; type?: OscillatorType; v?: number }[]> = {
  tap: [{ f: 520, t: 0, d: 0.06, type: 'triangle', v: 0.08 }],
  good: [{ f: 660, t: 0, d: 0.09, type: 'triangle' }, { f: 880, t: 0.08, d: 0.12, type: 'triangle' }],
  wrong: [{ f: 220, t: 0, d: 0.16, type: 'sawtooth', v: 0.07 }, { f: 165, t: 0.12, d: 0.2, type: 'sawtooth', v: 0.07 }],
  solved: [{ f: 523, t: 0, d: 0.1 }, { f: 659, t: 0.09, d: 0.1 }, { f: 784, t: 0.18, d: 0.2 }],
  star: [{ f: 988, t: 0, d: 0.12, type: 'triangle' }, { f: 1319, t: 0.08, d: 0.2, type: 'triangle' }],
  unit: [{ f: 523, t: 0, d: 0.12 }, { f: 659, t: 0.12, d: 0.12 }, { f: 784, t: 0.24, d: 0.12 }, { f: 1047, t: 0.36, d: 0.4 }],
  level: [{ f: 392, t: 0, d: 0.1 }, { f: 523, t: 0.1, d: 0.1 }, { f: 659, t: 0.2, d: 0.1 }, { f: 784, t: 0.3, d: 0.1 }, { f: 1047, t: 0.4, d: 0.5 }],
};

let ctx: AudioContext | null = null;

export function play(name: Name) {
  if (!useSettings.getState().sound) return;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    if (ctx.state === 'suspended') void ctx.resume(); // iOS: allowed because we are inside a tap
    const now = ctx.currentTime;
    for (const n of NOTES[name]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = n.type ?? 'sine';
      o.frequency.value = n.f;
      const v = n.v ?? 0.12;
      g.gain.setValueAtTime(0.0001, now + n.t);
      g.gain.exponentialRampToValueAtTime(v, now + n.t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
      o.connect(g).connect(ctx.destination);
      o.start(now + n.t);
      o.stop(now + n.t + n.d + 0.05);
    }
  } catch {
    /* audio is a bonus, never an error */
  }
}
