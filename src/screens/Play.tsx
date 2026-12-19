import { useCallback, useEffect, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { Board } from '../components/Board';
import { EvalBar } from '../components/EvalBar';
import { CoachBubble, type Mood } from '../components/CoachBubble';
import { BOTS, botMove, type BotLevel } from '../engine/bots';
import { getEngine, type Line } from '../engine/engine';
import { classify, cpLoss, VERDICT_LABEL, winDrop } from '../coach/classify';
import { coachProvider as coach } from '../coach/ruleBased';
import type { HintSteps, Verdict } from '../coach/types';
import { useSettings } from '../store/settings';
import { GameReview, type Result } from '../components/GameReview';

interface Rec { uci: string; san: string; fenBefore: string; by: 'me' | 'bot' }
interface Say { tone: 'info' | 'good' | 'warn' | 'bad'; text: string[]; retry?: boolean; pending?: boolean; mood?: Mood }

const toUci = (from: string, to: string, fen: string, promotion = 'q') => {
  const p = new Chess(fen).get(from as Square);
  const promo = p?.type === 'p' && (to[1] === '8' || to[1] === '1') ? promotion : '';
  return from + to + promo;
};
/** Same position with the other side to move (for "what does the opponent threaten?"), or null when in check. */
const nullMove = (fen: string) => {
  const parts = fen.split(' ');
  parts[1] = parts[1] === 'w' ? 'b' : 'w';
  parts[3] = '-';
  try {
    const c = new Chess(parts.join(' '));
    return c.isGameOver() ? null : c.fen();
  } catch {
    return null;
  }
};
const apply = (chess: Chess, uci: string) =>
  chess.move({ from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square, promotion: uci[4] });

export function Play() {
  const { botLevel, coachMode, update } = useSettings();
  const [started, setStarted] = useState(false);
  const [color, setColor] = useState<'w' | 'b'>('w');
  const [fen, setFen] = useState(new Chess().fen());
  const [recs, setRecs] = useState<Rec[]>([]);
  const [evalLine, setEvalLine] = useState<Line>({ cp: 0, mate: null, depth: 0, pv: [] });
  const [say, setSay] = useState<Say | null>(null);
  const [hintStage, setHintStage] = useState(0);
  const [hint, setHint] = useState<HintSteps | null>(null);
  const [thinking, setThinking] = useState(false);
  const [paused, setPaused] = useState(false); // waiting for "Keep going" / "Try again"
  const [resigned, setResigned] = useState(false);
  const [gameNo, setGameNo] = useState(0); // remounts the review for every new game
  const pre = useRef<Promise<Line> | null>(null); // best line for the current position (my turn)
  const game = useRef(new Chess());
  // Bumped on every new game, takeback, resign and Menu: async engine work started before that is stale and must not
  // touch the board (otherwise a late critique could pause the game, or the bot could play from the wrong position).
  const gen = useRef(0);
  // botReply is memoised, so it reads the player's colour from a ref (a stale closure once said "You won!" after a loss)
  const colorRef = useRef<'w' | 'b'>('w');
  const level: BotLevel = BOTS.find((b) => b.elo === botLevel) ?? BOTS[1];

  const ended = new Chess(fen);
  const over = ended.isGameOver() || resigned;
  const result: Result = resigned ? 'resigned' : ended.isCheckmate() ? (ended.turn() === color ? 'loss' : 'win') : 'draw';
  const myTurn = new Chess(fen).turn() === color;

  const analyseMyTurn = useCallback((f: string) => {
    const g0 = gen.current;
    const p = getEngine().analyse(f, { depth: 12 }).then((l) => l[0]);
    pre.current = p;
    p.then((l) => g0 === gen.current && setEvalLine(l)).catch(() => {});
  }, []);

  const botReply = useCallback(
    async (f: string) => {
      if (new Chess(f).isGameOver()) return;
      const g0 = gen.current;
      setThinking(true);
      try {
        const uci = await botMove(f, level);
        if (g0 !== gen.current) return; // the game changed while the bot was thinking
        const g = game.current;
        if (g.fen() !== f) return;
        const before = g.fen();
        const m = apply(g, uci);
        setRecs((r) => [...r, { uci, san: m.san, fenBefore: before, by: 'bot' }]);
        setFen(g.fen());
        if (!g.isGameOver()) analyseMyTurn(g.fen());
        else endText(g);
      } finally {
        if (g0 === gen.current) setThinking(false);
      }
    },
    [level, analyseMyTurn],
  );

  function endText(g: Chess) {
    const color = colorRef.current;
    const msg = g.isCheckmate() ? (g.turn() === color ? 'Checkmate. You lost this one. Use Takeback and look at what happened!' : 'Checkmate! You won! 🎉') : 'The game is a draw.';
    setSay({ tone: g.isCheckmate() && g.turn() !== color ? 'good' : 'info', text: [msg] });
  }

  const start = (c: 'w' | 'b') => {
    gen.current++;
    getEngine().clearQueue();
    game.current = new Chess();
    colorRef.current = c;
    setColor(c);
    setFen(game.current.fen());
    setRecs([]);
    setSay({ tone: 'info', text: [`You are playing ${c === 'w' ? 'White' : 'Black'} against ${level.name} (≈${level.elo}). Think: checks, captures, threats!`] });
    setHint(null);
    setHintStage(0);
    setPaused(false);
    setResigned(false);
    setGameNo((n) => n + 1);
    setEvalLine({ cp: 0, mate: null, depth: 0, pv: [] });
    setStarted(true);
    if (c === 'w') analyseMyTurn(game.current.fen());
    else void botReply(game.current.fen()).catch(() => {});
  };

  useEffect(() => () => getEngine().clearQueue(), []);

  const onMove = (from: string, to: string, promotion?: string): boolean => {
    if (!myTurn || thinking || paused || over) return false;
    const g = game.current;
    const fenBefore = g.fen();
    const uci = toUci(from, to, fenBefore, promotion);
    let m;
    try {
      m = apply(g, uci);
    } catch {
      return false;
    }
    setRecs((r) => [...r, { uci, san: m.san, fenBefore, by: 'me' }]);
    setFen(g.fen());
    setHint(null);
    setHintStage(0);
    void critiqueMove(fenBefore, uci, g.fen(), m.san);
    return true;
  };

  async function critiqueMove(fenBefore: string, uci: string, fenAfter: string, san: string) {
    setSay({ tone: 'info', text: [`Checking ${san}…`], pending: true });
    const after = new Chess(fenAfter);
    const g0 = gen.current;
    const stale = () => g0 !== gen.current;
    try {
      const best = await (pre.current ?? getEngine().analyse(fenBefore, { depth: 12 }).then((l) => l[0]));
      const aft = after.isGameOver()
        ? { cp: after.isCheckmate() ? (color === 'w' ? 10000 : -10000) : 0, mate: null, depth: 0, pv: [] as string[] }
        : (await getEngine().analyse(fenAfter, { depth: 12 }))[0];
      if (stale()) return;
      setEvalLine(aft);
      if (after.isGameOver()) return endText(after);
      const verdict: Verdict = classify(winDrop(best.cp, aft.cp, color), best.pv[0] === uci, cpLoss(best.cp, aft.cp, color), aft.cp * (color === 'w' ? 1 : -1));
      const text = await coach.critique({ fenBefore, moveUci: uci, bestLine: best, afterLine: aft, verdict });
      if (stale()) return;
      // coach mode pauses on inaccuracies too, so the player can read what was wrong and try again
      const bad = verdict === 'inaccuracy' || verdict === 'mistake' || verdict === 'blunder';
      setSay({
        tone: verdict === 'best' ? 'good' : verdict === 'good' ? 'info' : verdict === 'inaccuracy' ? 'warn' : 'bad',
        text: [`${VERDICT_LABEL[verdict]}`, text],
        retry: verdict !== 'best' && verdict !== 'good',
      });
      if (bad && coachMode) {
        setPaused(true); // coach mode: wait for the player's decision before the bot replies
        return;
      }
      await botReply(fenAfter);
    } catch {
      /* cancelled by takeback */
    }
  }

  const resign = () => {
    gen.current++;
    getEngine().clearQueue();
    setThinking(false);
    setPaused(false);
    setResigned(true);
    setSay({ tone: 'info', text: ['You resigned. Everybody loses games, the review will show what to learn.'] });
  };

  const keepGoing = () => {
    setPaused(false);
    if (game.current.turn() === color || game.current.isGameOver()) return; // only the bot's turn needs a reply
    void botReply(game.current.fen()).catch(() => {});
  };

  /** Undo my last move (and the bot's reply if it already happened). */
  const takeBack = () => {
    gen.current++;
    getEngine().clearQueue();
    const g = game.current;
    const hist = g.history().length;
    if (!hist) return;
    const lastBy = recs[recs.length - 1]?.by;
    let n = lastBy === 'bot' ? 2 : 1;
    if (n > hist) n = hist;
    for (let i = 0; i < n; i++) g.undo();
    setRecs((r) => r.slice(0, r.length - n));
    setFen(g.fen());
    setPaused(false);
    setThinking(false);
    setHint(null);
    setHintStage(0);
    setSay({ tone: 'info', text: ['Move taken back. Try a different idea!'] });
    if (g.turn() === color && !g.isGameOver()) analyseMyTurn(g.fen());
  };

  const showHint = async () => {
    if (!myTurn || over) return;
    const best = await (pre.current ?? Promise.resolve(null));
    if (!best) return;
    const h = hint ?? (await coach.hint(fen, best));
    setHint(h);
    const next = Math.min(hintStage + 1, 3);
    setHintStage(next);
    setSay({ tone: 'info', mood: 'thinking', text: [`Hint ${next}/3`, next === 1 ? h.idea : next === 2 ? h.target : h.move] });
  };

  const showWhy = async () => {
    const best = await (pre.current ?? Promise.resolve(null));
    const last = recs[recs.length - 1];
    const parts: string[] = [];
    if (last?.by === 'bot') {
      // what would the bot do if it could move again? (engine "null move" search, skipped when in check)
      const nf = myTurn && !over ? nullMove(fen) : null;
      const g0 = gen.current;
      const threatLine = nf ? await getEngine().analyse(nf, { depth: 10 }).then((l) => l[0]).catch(() => undefined) : undefined;
      if (g0 !== gen.current) return;
      parts.push(await coach.whyOpponent({ fen, bestLine: best ?? evalLine, lastMoveUci: last.uci, fenBeforeLast: last.fenBefore, threatLine }));
    }
    if (best && myTurn && !over) parts.push(await coach.whyBest({ fen, bestLine: best }));
    setSay({ tone: 'info', mood: 'thinking', text: parts.length ? parts : ['Make a move first, then ask me why!'] });
  };

  const highlights: Record<string, string> = {};
  const arrows: { from: string; to: string }[] = [];
  if (hint && hintStage >= 2) highlights[hint.to] = 'rgba(255,170,0,0.55)';
  if (hint && hintStage >= 3) arrows.push({ from: hint.from, to: hint.to });
  const lastRec = recs[recs.length - 1];
  if (lastRec) {
    highlights[lastRec.uci.slice(0, 2)] = highlights[lastRec.uci.slice(0, 2)] ?? 'rgba(255,255,0,0.25)';
    highlights[lastRec.uci.slice(2, 4)] = highlights[lastRec.uci.slice(2, 4)] ?? 'rgba(255,255,0,0.35)';
  }

  if (!started)
    return (
      <div className="pad">
        <h1>Play</h1>
        <CoachBubble>Pick a bot. Start gentle — I'll explain your mistakes and you can always take moves back.</CoachBubble>
        <div className="levels">
          {BOTS.map((b) => (
            <button key={b.elo} className={`level ${b.elo === botLevel ? 'on' : ''}`} onClick={() => update({ botLevel: b.elo })}>
              <b>{b.name}</b>
              <span>≈{b.elo}</span>
            </button>
          ))}
        </div>
        <label className="toggle">
          <input type="checkbox" checked={coachMode} onChange={(e) => update({ coachMode: e.target.checked })} />
          Coach mode: pause when I make a mistake
        </label>
        <button className="cta" onClick={() => start('w')}>Play as White</button>
        <button className="cta alt" onClick={() => start('b')}>Play as Black</button>
      </div>
    );

  return (
    <div className="game">
      <div className="game-top">
        <span>{level.name} ≈{level.elo}{thinking ? ' · thinking…' : ''}</span>
        <span>
          {!over && recs.length > 0 && <button className="link" onClick={resign}>Resign</button>}
          <button className="link" onClick={() => { gen.current++; getEngine().clearQueue(); setThinking(false); setStarted(false); }}>Menu</button>
        </span>
      </div>
      <div className="board-row">
        <EvalBar cp={evalLine.cp} mate={evalLine.mate} orientation={color === 'w' ? 'white' : 'black'} />
        <Board fen={fen} orientation={color === 'w' ? 'white' : 'black'} onMove={onMove} disabled={!myTurn || thinking || paused || over} highlights={highlights} arrows={arrows} />
      </div>
      {say && (
        <CoachBubble tone={say.tone} mood={say.mood}>
          {say.text.map((t, i) => (i === 0 && say.text.length > 1 ? <b key={i} className="bt">{t}</b> : <p key={i}>{t}</p>))}
          {paused && (
            <div className="row">
              <button className="mini" onClick={takeBack}>Try again</button>
              <button className="mini ghost" onClick={keepGoing}>Keep going</button>
            </div>
          )}
        </CoachBubble>
      )}
      <div className="actions">
        <button onClick={showHint} disabled={!myTurn || over || thinking || paused}>💡 Hint{hintStage ? ` ${hintStage}/3` : ''}</button>
        <button onClick={showWhy} disabled={thinking && !recs.length}>❓ Why?</button>
        <button onClick={takeBack} disabled={!recs.length || thinking || over}>↩ Takeback</button>
        {over && <button className="primary" onClick={() => setStarted(false)}>New game</button>}
      </div>
      {over && <GameReview key={gameNo} recs={recs} finalFen={fen} color={color} result={result} elo={level.elo} />}
    </div>
  );
}
