import { CoachBubble } from '../components/CoachBubble';

export function Soon({ title, phase, text }: { title: string; phase: number; text: string }) {
  return (
    <div className="pad">
      <h1>{title}</h1>
      <CoachBubble>{text}</CoachBubble>
      <p className="muted">Coming in phase {phase}. For now, try <b>Play</b>: the coach explains your moves.</p>
    </div>
  );
}
