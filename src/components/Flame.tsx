/** Original streak flame: three layered flames that flicker (CSS .flame). */
export function Flame({ size = 64 }: { size?: number }) {
  return (
    <svg className="flame" width={size} height={size * 1.2} viewBox="0 0 60 72" aria-hidden>
      <path className="f1" d="M30 3C33 17 52 26 52 46C52 60 42 69 30 69C18 69 8 60 8 46C8 36 14 30 18 24C19 31 22 34 25 34C23 22 24 12 30 3Z" fill="var(--flame-1)" />
      <path className="f2" d="M30 22C32 31 43 36 43 49C43 60 37 66 30 66C23 66 17 60 17 49C17 43 21 40 23 36C25 40 27 41 28 41C27 34 27 28 30 22Z" fill="var(--flame-2)" />
      <path className="f3" d="M30 40C31 46 36 48 36 55C36 61 33 64 30 64C27 64 24 61 24 55C24 51 27 49 28 46C29 47 29 47 30 47C29 44 29 42 30 40Z" fill="var(--flame-3)" />
    </svg>
  );
}
