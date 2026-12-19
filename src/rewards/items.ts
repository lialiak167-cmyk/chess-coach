/** Unlockable rewards. Pure data (no imports) so it is easy to test. Unlocked by XP level. */

export interface Reward { id: string; name: string; level: number }
export type Slot = 'hat' | 'eyes' | 'neck';

/** Board colour themes. Colours live in design/tokens.css as `[data-board='<id>']`. */
export const BOARDS: Reward[] = [
  { id: 'classic', name: 'Meadow', level: 1 },
  { id: 'walnut', name: 'Walnut', level: 2 },
  { id: 'ocean', name: 'Ocean', level: 3 },
  { id: 'rose', name: 'Rose', level: 4 },
  { id: 'slate', name: 'Slate', level: 5 },
  { id: 'midnight', name: 'Midnight', level: 6 },
  { id: 'gold', name: 'Royal gold', level: 8 },
];

/** Owl outfit pieces, one choice per slot. The art is drawn in components/Coach.tsx. */
export const OUTFIT: Record<Slot, Reward[]> = {
  hat: [
    { id: 'cap', name: 'Scholar cap', level: 2 },
    { id: 'party', name: 'Party hat', level: 3 },
    { id: 'wizard', name: 'Wizard hat', level: 5 },
    { id: 'crown', name: 'Golden crown', level: 7 },
  ],
  eyes: [
    { id: 'round', name: 'Round glasses', level: 3 },
    { id: 'shades', name: 'Cool shades', level: 4 },
    { id: 'monocle', name: 'Monocle', level: 6 },
  ],
  neck: [
    { id: 'bow', name: 'Bow tie', level: 2 },
    { id: 'scarf', name: 'Red scarf', level: 5 },
  ],
};
export const SLOT_LABEL: Record<Slot, string> = { hat: 'Hat', eyes: 'Glasses', neck: 'Neckwear' };
export const SLOTS: Slot[] = ['hat', 'eyes', 'neck'];

export interface Worn { hat: string; eyes: string; neck: string }
export const NO_OUTFIT: Worn = { hat: '', eyes: '', neck: '' };

/** Everything that unlocks exactly at `level` (for the level-up screen). */
export function unlockedAt(level: number): { kind: string; name: string }[] {
  return [
    ...BOARDS.filter((b) => b.level === level).map((b) => ({ kind: 'Board', name: b.name })),
    ...SLOTS.flatMap((s) => OUTFIT[s].filter((o) => o.level === level).map((o) => ({ kind: 'Owl', name: o.name }))),
  ];
}

export const isUnlocked = (r: Reward, level: number) => r.level <= level;
export const boardOk = (id: string, level: number) => BOARDS.some((b) => b.id === id && b.level <= level);
export const outfitOk = (slot: Slot, id: string, level: number) => !id || OUTFIT[slot].some((o) => o.id === id && o.level <= level);
