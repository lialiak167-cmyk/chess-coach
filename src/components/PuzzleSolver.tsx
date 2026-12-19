import { useEffect, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { Board } from './Board';
import { CoachBubble, type Mood } from './CoachBubble';
import { getEngine, type Line } from '../engine/engine';
import { coachProvider as coach } from '../coach/ruleBased';
import type { HintSteps } from '../coach/types';
import { applyUci, judge, toUci } from '../puzzles/judge';
import { themeLabel, type Puzzle } from '../puzzles/types';
import { useCelebrate } from '../store/celebrate';
import { play } from '../sound/sfx';

export interface PuzzleResult { score: number; failed: boolean }
interface Say { tone: 'info' | 'good' | 'warn' | 'bad'; text: string[]; retry?: boolean; mood?: Mood }

const lineOf = (pv: string[]): Line => ({ cp: 0, mate: null, depth: 0, pv });
const OPP_DELAY = 450;

/**
 * Plays one puzzle. Hint (3 stages), Why?, critique of a wrong move with "Try again", and "Show solution".
 * In `rush` mode there is no help and the first wrong move ends the puzzle at once.
 */
export function PuzzleSolver({ puzzle, rush, lesson, onDone, onNext, nextLabel = 'Next puzzle' }: {
  puzzle: Puzzle;
  rush?: boolean;
  /** Learn mode: hand-written texts replace the engine-based ones, and puzzle rating/themes are hidden. */
  lesson?: { prompt: string; why: string; miss: string; /** optional per-ply explanations, aligned with puzzle.solution (used by opening drills) */ notes?: string[] };
  onDone: (r: PuzzleResult) => void;
  onNext?: () => void;
  nextLabel?: string;
}) {
  const chess = useRef(new Chess(puzzle.fen));
  const [fen, setFen] = useState(puzzle.fen);
  const [idx, setIdx] = useState(0); // index in puzzle.solution of the move the player must find
  const [status, setStatus] = useState<'play' | 'solved' | 'shown'>('play');
  const [wrong, setWrong] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hintStage, setHintStage] = useState(0);
  const [hint, setHint] = useState<HintSteps | null>(null);
  const [lastUci, setLastUci] = useState(puzzle.last);
  const [say, setSay] = useState<Say | null>(null);
  const reported = useRef(false);
  const alive = useRef(true);
  const color = new Chess(puzzle.fen).turn();
  const remaining = puzzle.solution.slice(idx);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const finish = (score: number, failed: boolean) => {
    if (reported.current) return;
    reported.current = true;
    onDone({ score, failed });
  };

  const sanOf = (f: string, uci: string) => {
    try {
      return applyUci(new Chess(f), uci).san;
    } catch {
      return uci;
    }
  };

  const onMove = (from: string, to: string, promotion?: string): boolean => {
    if (busy || status !== 'play') return false;
    let uci: string;
    try {
      uci = toUci(chess.current.fen(), from, to, promotion);
      new Chess(chess.current.fen()).move({ from, to, promotion: uci[4] });
    } catch {
      return false;
    }
    const verdict = judge(chess.current.fen(), remaining, uci);
    if (verdict === 'wrong') {
      setWrong(true);
      if (!rush) play('wrong');
      if (rush) {
        finish(0, true);
        return false;
      }
      if (lesson) setSay({ tone: 'bad', text: [`${sanOf(chess.current.fen(), uci)} is not it`, lesson.miss], retry: true });
      else void critiqueWrong(uci);
      return false; // piece snaps back; the player can try again
    }
    applyUci(chess.current, uci);
    setFen(chess.current.fen());
    setLastUci(uci);
    setHint(null);
    setHintStage(0);
    if (verdict === 'solved') {
      setStatus('solved');
      setIdx(puzzle.solution.length);
      const score = wrong ? 0 : hintStage > 0 ? 0.5 : 1;
      if (!rush && score > 0) {
        useCelebrate.getState().burst(lesson ? 'stars' : 'confetti');
        play('solved');
      }
      if (!rush)
        setSay({
          tone: 'good',
          text: ['Solved! 🎉', lesson ? lesson.why : (coach.whyBest({ fen: puzzle.fen, bestLine: lineOf(puzzle.solution) }) as string).replace(/^Best is /, 'The key move was ')],
        });
      finish(score, false);
      return true;
    }
    // correct, but the puzzle goes on: the opponent answers
    setBusy(true);
    if (!rush) setSay({ tone: 'good', text: [lesson?.notes?.[idx] ? `Correct! ${lesson.notes[idx]}` : 'Correct! Keep going…'] });
    const reply = puzzle.solution[idx + 1];
    window.setTimeout(() => {
      if (!alive.current) return;
      applyUci(chess.current, reply);
      setFen(chess.current.fen());
      setLastUci(reply);
      setIdx(idx + 2);
      setBusy(false);
    }, rush ? 200 : OPP_DELAY);
    return true;
  };

  async function critiqueWrong(uci: string) {
    const f = chess.current.fen();
    setSay({ tone: 'warn', text: ['Not that one…'] });
    let afterLine = lineOf([]);
    try {
      const after = new Chess(f);
      applyUci(after, uci);
      if (!after.isGameOver()) afterLine = (await getEngine().analyse(after.fen(), { depth: 10 }))[0];
    } catch {
      /* engine busy or cancelled: critique without it */
    }
    if (!alive.current) return;
    const text = await coach.critique({ fenBefore: f, moveUci: uci, bestLine: lineOf(remaining), afterLine, verdict: 'mistake' });
    setSay({ tone: 'bad', text: [`${sanOf(f, uci)} is not the puzzle move`, text], retry: true });
  }

  const showHint = () => {
    const h = hint ?? coach.hint(fen, lineOf(remaining));
    setHint(h as HintSteps);
    const next = Math.min(hintStage + 1, 3);
    setHintStage(next);
    const hs = h as HintSteps;
    setSay({ tone: 'info', mood: 'thinking', text: [`Hint ${next}/3`, next === 1 ? hs.idea : next === 2 ? hs.target : hs.move] });
  };

  const showWhy = () => {
    if (lesson) {
      const n = lesson.notes;
      const text = status === 'play' && n ? [n[idx - 1] ? `Their last move: ${n[idx - 1]}` : '', n[idx] ? `Your move: ${n[idx]}` : lesson.why].filter(Boolean) : [lesson.why];
      setSay({ tone: 'info', mood: 'thinking', text });
      return;
    }
    const solved = status === 'solved';
    const text = coach.whyBest({ fen: solved ? puzzle.fen : fen, bestLine: lineOf(solved ? puzzle.solution : remaining) });
    setSay({ tone: 'info', mood: 'thinking', text: [text as string] });
  };

  const showSolution = () => {
    setWrong(true);
    setStatus('shown');
    const f = chess.current.fen();
    const mv = remaining[0];
    setHint({ idea: '', target: '', move: '', from: mv.slice(0, 2), to: mv.slice(2, 4) });
    setHintStage(3);
    setSay({ tone: 'info', text: [`The solution starts with ${sanOf(f, mv)}`, lesson ? lesson.why : (coach.whyBest({ fen: f, bestLine: lineOf(remaining) }) as string)] });
    finish(0, true);
  };

  const highlights: Record<string, string> = {};
  const arrows: { from: string; to: string }[] = [];
  if (lastUci) {
    highlights[lastUci.slice(0, 2)] = 'rgba(255,255,0,0.25)';
    highlights[lastUci.slice(2, 4)] = 'rgba(255,255,0,0.35)';
  }
  if (hint && hintStage >= 2) highlights[hint.to] = 'rgba(255,170,0,0.55)';
  if (hint && hintStage >= 3) arrows.push({ from: hint.from, to: hint.to });

  const done = status !== 'play';
  return (
    <div className="puzzle">
      {!rush && (
        <div className="puzzle-top">
          <b>{color === 'w' ? 'White' : 'Black'} to move</b>
          <span className="muted">{done && !lesson ? `Rating ${puzzle.rating} · ${puzzle.themes.slice(0, 3).map(themeLabel).join(', ')}` : ''}</span>
        </div>
      )}
      <Board fen={fen} orientation={color === 'w' ? 'white' : 'black'} onMove={onMove} disabled={busy || done} highlights={highlights} arrows={arrows} />
      {!rush && say && (
        <CoachBubble tone={say.tone} mood={say.mood}>
          {say.text.map((t, i) => (i === 0 && say.text.length > 1 ? <b key={i} className="bt">{t}</b> : <p key={i}>{t}</p>))}
          {say.retry && !done && (
            <div className="row">
              <button className="mini" onClick={() => setSay(null)}>Try again</button>
            </div>
          )}
        </CoachBubble>
      )}
      {!rush && !say && !done && (
        <CoachBubble>{lesson ? lesson.prompt : `Find the best move for ${color === 'w' ? 'White' : 'Black'}. Checks, captures, threats!`}</CoachBubble>
      )}
      {!rush && (
        <div className="actions">
          <button onClick={showHint} disabled={done || busy}>💡 Hint{hintStage ? ` ${hintStage}/3` : ''}</button>
          <button onClick={showWhy} disabled={busy}>❓ Why?</button>
          {!done && <button onClick={showSolution} disabled={busy}>👁 Solution</button>}
          {done && onNext && <button className="primary" onClick={onNext}>{nextLabel}</button>}
        </div>
      )}
    </div>
  );
}
