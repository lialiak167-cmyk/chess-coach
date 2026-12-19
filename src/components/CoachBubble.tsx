import type { ReactNode } from 'react';

export function Coach({ size = 44 }: { size?: number }) {
  // Original character: "Professor Hoot", a little owl.
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <path d="M12 54V26C12 14 21 6 32 6s20 8 20 20v28z" fill="#8a6a3c" />
      <path d="M12 18l8 6M52 18l-8 6" stroke="#5e4524" strokeWidth="5" strokeLinecap="round" />
      <circle cx="23" cy="28" r="9" fill="#fff" /><circle cx="41" cy="28" r="9" fill="#fff" />
      <circle cx="24" cy="29" r="4" fill="#262421" /><circle cx="40" cy="29" r="4" fill="#262421" />
      <path d="M28 36h8l-4 7z" fill="#f2a900" />
      <path d="M22 46q10 6 20 0" stroke="#c9a875" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function CoachBubble({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'good' | 'warn' | 'bad' }) {
  return (
    <div className="coach-row">
      <Coach />
      <div className={`bubble ${tone}`}>{children}</div>
    </div>
  );
}
