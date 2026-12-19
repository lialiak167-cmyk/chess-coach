import { useEffect, useMemo, useState } from 'react';
import { useCelebrate, type Overlay } from '../store/celebrate';
import { useProgress } from '../store/progress';
import { levelOf } from '../progress/xp';
import { unlockedAt } from '../rewards/items';
import { play } from '../sound/sfx';
import { Coach } from './Coach';
import { Flame } from './Flame';

const COLORS = ['var(--confetti-1)', 'var(--confetti-2)', 'var(--confetti-3)', 'var(--confetti-4)', 'var(--confetti-5)'];
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

const STAR = 'M0-9l2.6 5.6 6.1.8-4.5 4.2 1.1 6L0 4.5l-5.3 3.1 1.1-6L-8.7-3.6l6.1-.8z';

/** Confetti (rectangles) or star burst, fired from the middle of the screen. Pure CSS animation. */
export function Burst({ kind, big }: { kind: 'stars' | 'confetti'; big?: boolean }) {
  const parts = useMemo(() => {
    const n = kind === 'confetti' ? (big ? 56 : 34) : big ? 16 : 10;
    return Array.from({ length: n }, (_, i) => {
      const a = kind === 'stars' ? (i / n) * Math.PI * 2 : rnd(-Math.PI * 0.95, -Math.PI * 0.05);
      const d = kind === 'stars' ? rnd(90, 150) : rnd(120, 320);
      return {
        dx: Math.cos(a) * d, dy: Math.sin(a) * d * (kind === 'stars' ? 1 : 1.1), fall: kind === 'stars' ? 20 : rnd(200, 420),
        rot: rnd(-540, 540), c: COLORS[i % COLORS.length], delay: rnd(0, kind === 'stars' ? 0.08 : 0.25), w: rnd(7, 12), s: rnd(0.8, 1.5),
      };
    });
  }, [kind, big]);
  if (reduced()) return null;
  return (
    <div className={`burst ${kind}`} aria-hidden>
      {parts.map((p, i) => (
        <i
          key={i}
          style={{ ['--dx' as string]: `${p.dx}px`, ['--dy' as string]: `${p.dy}px`, ['--fall' as string]: `${p.fall}px`, ['--rot' as string]: `${p.rot}deg`, ['--c' as string]: p.c, ['--w' as string]: `${p.w}px`, ['--s' as string]: p.s, animationDelay: `${p.delay}s` }}
        >
          {kind === 'stars' && <svg viewBox="-10 -10 20 20" width="22" height="22"><path d={STAR} fill="var(--c)" stroke="var(--gold-edge)" strokeWidth="1" /></svg>}
        </i>
      ))}
    </div>
  );
}

/** Counts from 0 to `to` in ~900ms. */
function useCount(to: number, delay = 500) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (reduced()) { setN(to); return; }
    let raf = 0;
    const t0 = performance.now() + delay;
    const tick = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 900));
      setN(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, delay]);
  return n;
}

function Stars({ n }: { n: 1 | 2 | 3 }) {
  return (
    <div className="stars-row" aria-label={`${n} of 3 stars`}>
      {[1, 2, 3].map((k) => (
        <svg key={k} className={`bigstar ${k <= n ? 'on' : ''}`} style={{ animationDelay: `${0.25 + k * 0.28}s` }} viewBox="-10 -10 20 20" width="76" height="76">
          <path d={STAR} />
        </svg>
      ))}
    </div>
  );
}

function UnitDone({ o, onClose }: { o: Extract<Overlay, { kind: 'unit' }>; onClose: () => void }) {
  const xp = useCount(o.gained);
  const lv = levelOf(o.xpFrom + xp);
  useEffect(() => {
    play('unit');
    const ts = [1, 2, 3].filter((k) => k <= o.stars).map((k) => setTimeout(() => play('star'), 250 + k * 280));
    return () => ts.forEach(clearTimeout);
  }, [o.stars]);
  return (
    <div className="ov-card">
      <Burst kind="confetti" big />
      <Coach mood="proud" size={84} />
      <h1 className="ov-title">Unit complete!</h1>
      <p className="muted">“{o.title}”</p>
      <Stars n={o.stars} />
      {o.gained > 0 && (
        <>
          <div className="xp-count"><b>+{xp}</b> XP</div>
          <div className="bar"><i style={{ width: `${(100 * lv.into) / lv.need}%` }} /></div>
          <div className="muted small">Level {lv.level} · {lv.need - lv.into} XP to go</div>
        </>
      )}
      {o.streak ? (
        <div className="streak-row"><Flame size={44} /><div><b>{o.streak}-day streak!</b><br /><span className="muted small">Come back tomorrow to keep it burning.</span></div></div>
      ) : null}
      <p className="muted">{o.next}</p>
      <button className="cta gold" onClick={onClose}>Continue</button>
    </div>
  );
}

function LevelUp({ o, onClose }: { o: Extract<Overlay, { kind: 'level' }>; onClose: () => void }) {
  const unlocks = unlockedAt(o.level);
  useEffect(() => play('level'), []);
  return (
    <div className="ov-card">
      <Burst kind="stars" big />
      <Burst kind="confetti" />
      <div className="level-badge"><span>{o.level}</span></div>
      <h1 className="ov-title">Level up!</h1>
      <p>You reached <b className="gold">level {o.level}</b>.</p>
      {unlocks.length > 0 && (
        <div className="card unlocks">
          <b>🎁 New in your Collection</b>
          <ul>{unlocks.map((u) => <li key={u.name}>{u.kind}: {u.name}</li>)}</ul>
        </div>
      )}
      <button className="cta gold" onClick={onClose}>Awesome!</button>
    </div>
  );
}

/** Mounted once in App: bursts, the streak flame pop and the full-screen overlays (one at a time). */
export function Celebrations() {
  const { overlays, dismiss, burstId, burstKind, flame, clearFlame } = useCelebrate();
  const first = overlays[0];
  const loaded = useProgress((s) => s.loaded);
  const [live, setLive] = useState(0); // burst currently flying (so it never replays when an overlay closes)
  useEffect(() => {
    if (!burstId) return;
    setLive(burstId);
    const t = setTimeout(() => setLive(0), 2200);
    return () => clearTimeout(t);
  }, [burstId]);
  return (
    <>
      {live > 0 && !first && <Burst key={live} kind={burstKind} />}
      {flame && !first && loaded && (
        <button className="flame-pop" onClick={clearFlame} aria-label={`${flame} day streak`}>
          <Flame size={40} />
          <span><b>{flame}-day streak!</b></span>
        </button>
      )}
      {first && (
        <div className="overlay" role="dialog" aria-modal="true">
          {first.kind === 'unit' ? <UnitDone key={overlays.length + first.title} o={first} onClose={dismiss} /> : <LevelUp key={first.level} o={first} onClose={dismiss} />}
        </div>
      )}
    </>
  );
}
