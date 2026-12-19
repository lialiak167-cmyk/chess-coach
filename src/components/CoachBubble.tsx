import type { ReactNode } from 'react';
import { Coach, type Mood } from './Coach';

export { Coach, type Mood };
type Tone = 'info' | 'good' | 'warn' | 'bad';

/** Default expression for a message tone; pass `mood` to override (e.g. thinking for Hint / Why?). */
const MOOD_OF: Record<Tone, Mood> = { info: 'happy', good: 'happy', warn: 'thinking', bad: 'surprised' };

export function CoachBubble({ children, tone = 'info', mood }: { children: ReactNode; tone?: Tone; mood?: Mood }) {
  return (
    <div className="coach-row">
      <Coach mood={mood ?? MOOD_OF[tone]} />
      <div className={`bubble ${tone}`}>{children}</div>
    </div>
  );
}
