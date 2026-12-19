// Learn path content. No imports on purpose: scripts/verify-lessons.mjs loads this file directly with Node.
// Rules for authors: FENs are the position the player faces; `line` is UCI, player move first, then opponent reply, then player...
// (odd length). Any checkmating move is also accepted when it is the last move of the line.

export interface InfoStep {
  kind: 'info';
  title: string;
  text: string[];
  fen?: string; // show a board
  squares?: string[]; // squares to highlight
  arrows?: [string, string][];
  rule?: string; // "thinking rule" callout
}
export interface MoveStep {
  kind: 'move';
  fen: string;
  prompt: string;
  line: string[];
  why: string; // shown by "Why?" and after solving
  miss: string; // shown when a different move is tried
}
export type Step = InfoStep | MoveStep;
export interface Unit {
  id: string;
  title: string;
  icon: string;
  blurb: string;
  steps: Step[];
}

const NOT_THE_ONE = ' (If you found another good move, great, but this lesson wants a specific idea. Try again!)';

export const UNITS: Unit[] = [
  {
    id: 'values',
    title: 'Piece values & trades',
    icon: '⚖',
    blurb: 'What each piece is worth.',
    steps: [
      {
        kind: 'info',
        title: 'Every piece has a price',
        text: [
          'Pawn = 1 point. Knight = 3. Bishop = 3. Rook = 5. Queen = 9. The king cannot be traded: losing him loses the game.',
          'Winning material means taking more points than you give up.',
        ],
        fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        rule: 'Before you capture, ask: what do I win, and what can I lose?',
      },
      {
        kind: 'move',
        fen: '4k3/pp3ppp/2p5/3q4/8/2N5/PP3PPP/R3K3 w - - 0 1',
        prompt: 'A knight (3) can take a queen (9). Even if a pawn takes back, is it worth it?',
        line: ['c3d5'],
        why: 'Nxd5 wins the queen (9 points). The pawn takes your knight back (3 points), but you are 6 points up.',
        miss: 'Look for the biggest enemy piece you can capture.' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: '4k2r/8/8/2b5/8/8/2R5/4K3 w - - 0 1',
        prompt: 'Free material! Which capture wins a whole piece?',
        line: ['c2c5'],
        why: 'The bishop on c5 had no defender, so Rxc5 wins it for nothing. Always ask: is it defended?',
        miss: 'One black piece is attacked by your rook and nobody protects it.' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: '4k3/8/8/3q4/4P3/8/8/R3K3 w - - 0 1',
        prompt: 'Small pieces can attack big ones. What does your pawn attack?',
        line: ['e4d5'],
        why: 'A pawn (1) captures a queen (9). Pawns are the cheapest attackers, so big pieces must keep away from them.',
        miss: 'Your pawn on e4 captures diagonally.' + NOT_THE_ONE,
      },
      {
        kind: 'info',
        title: 'Trading tips',
        text: [
          'An even trade (3 for 3, 5 for 5) is fine. Trade when you are ahead in points: fewer pieces make it easier to win.',
          'Avoid trades when you are behind, and never swap a big piece for a smaller one by accident (rook for a bishop is -2).',
        ],
      },
    ],
  },
  {
    id: 'cct',
    title: 'Checks, Captures, Threats',
    icon: '👁',
    blurb: 'The routine before every move.',
    steps: [
      {
        kind: 'info',
        title: 'Your 3-step routine',
        text: [
          'Before EVERY move, look at: 1) Checks, 2) Captures, 3) Threats. First for you, then for your opponent.',
          'Checks force a reply. Captures win material. Threats (like attacking a piece) create problems for the other side.',
        ],
        rule: 'Before every move: Checks, Captures, Threats.',
      },
      {
        kind: 'move',
        fen: '3qk3/ppp5/8/8/8/8/PPP5/3RK3 w - - 0 1',
        prompt: 'Look at your checks and captures. One of them wins a lot.',
        line: ['d1d8'],
        why: 'Rxd8+ is a check AND a capture. The king must take back, but you gave a rook (5) for a queen (9).',
        miss: 'Your rook is on the d-file. What is at the other end?' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: 'r3k3/8/8/8/8/8/8/4K2Q w - - 0 1',
        prompt: 'Is there a capture that is also a check?',
        line: ['h1a8'],
        why: 'Qxa8+ takes an undefended rook with check, so Black has no time to fight back.',
        miss: 'Look along the long diagonal from your queen.' + NOT_THE_ONE,
      },
      {
        kind: 'info',
        title: 'Now look at THEIR threats',
        text: [
          'After your own CCT, ask: what does my opponent threaten? A piece that attacks yours, a possible check, a fork?',
          'If one of your pieces is attacked, you can: move it, defend it, block the attack, counter-attack, or retreat.',
        ],
        rule: 'If a piece is attacked, consider: move, defend, block, counter-attack, or retreat.',
      },
    ],
  },
  {
    id: 'hanging',
    title: 'Hanging pieces',
    icon: '🎣',
    blurb: 'Spot free pieces, protect yours.',
    steps: [
      {
        kind: 'info',
        title: 'What is a hanging piece?',
        text: [
          'A piece is "hanging" when it is attacked and nobody protects it. Taking it is free.',
          'Every move ask two questions: what of THEIRS is hanging? What of MINE is hanging?',
        ],
        rule: 'Count attackers and defenders before you capture.',
      },
      {
        kind: 'move',
        fen: '4k3/8/8/3b4/8/8/3R4/4K3 w - - 0 1',
        prompt: 'Black left a piece hanging. Take it!',
        line: ['d2d5'],
        why: 'The bishop on d5 is attacked by your rook and defended by nobody.',
        miss: 'Which black piece has no protector?' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: '4k3/8/4p3/1n1b4/8/8/1R1R4/4K3 w - - 0 1',
        prompt: 'Two black pieces are attacked. Only one is free. Which one?',
        line: ['b2b5'],
        why: 'The bishop on d5 is guarded by the e6 pawn (Rxd5 exd5 would lose your rook for a bishop). The knight on b5 has no guard, so Rxb5 wins it.',
        miss: 'Check who protects each piece before you capture.' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: '4k3/8/8/8/3p4/2B5/8/4K3 w - - 0 1',
        prompt: 'Your bishop is attacked by a pawn! Save it, and win something if you can.',
        line: ['c3d4'],
        why: 'Bxd4 moves the attacked bishop AND wins the pawn. Whenever your piece is attacked, see if you can capture the attacker.',
        miss: 'Can the bishop capture the thing that attacks it?' + NOT_THE_ONE,
      },
    ],
  },
  {
    id: 'mates',
    title: 'Basic checkmates',
    icon: '♚',
    blurb: 'Back rank, queen and rooks.',
    steps: [
      {
        kind: 'info',
        title: 'Checkmate = the end',
        text: [
          'Checkmate means the king is attacked and cannot escape: no move, no block, no capture. The game is won.',
          'Learn three patterns now: back-rank mate, queen + king, and the two-rook "ladder".',
        ],
        rule: 'Look for checks first. A check that leaves no escape square is mate.',
      },
      {
        kind: 'move',
        fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1',
        prompt: 'Back-rank mate: the black king is boxed in by his own pawns. Mate in 1!',
        line: ['a1a8'],
        why: 'Ra8# checks along the back rank. The king cannot step forward because his own pawns are in the way.',
        miss: 'Put the rook on the back rank with check.' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: '7k/8/5K2/8/8/8/8/6Q1 w - - 0 1',
        prompt: 'Queen + king mate. Your king helps! Mate in 1.',
        line: ['g1g7'],
        why: 'Qg7# is protected by your king, so Black cannot take it, and the queen covers every escape square.',
        miss: 'Put the queen next to the king, on a square your own king protects.' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: '6k1/1R6/8/8/8/8/R7/4K3 w - - 0 1',
        prompt: 'The rook ladder: one rook already cuts off the 7th rank. Finish it!',
        line: ['a2a8'],
        why: 'Two rooks take turns checking on the next rank, pushing the king to the edge ("climbing a ladder"). Ra8# is mate because the other rook guards the 7th rank.',
        miss: 'The king is on the 8th rank. Check him from the side.' + NOT_THE_ONE,
      },
    ],
  },
  {
    id: 'forks',
    title: 'Forks',
    icon: '🍴',
    blurb: 'Attack two things at once.',
    steps: [
      {
        kind: 'info',
        title: 'The fork',
        text: [
          'A fork is one piece attacking two (or more) enemy pieces at once. The opponent can only save one!',
          'Knights are the best forkers: they jump, so nothing blocks them. Here Nd6+ attacks the king AND the rook.',
        ],
        fen: '4k3/1r6/8/4P3/2N5/8/8/4K3 w - - 0 1',
        squares: ['d6'],
        arrows: [['c4', 'd6'], ['d6', 'e8'], ['d6', 'b7']],
        rule: 'Whenever a knight can reach a square attacking two pieces, check for a fork.',
      },
      {
        kind: 'move',
        fen: '4k3/1r6/8/4P3/2N5/8/8/4K3 w - - 0 1',
        prompt: 'Fork the king and the rook with your knight.',
        line: ['c4d6', 'e8f8', 'd6b7'],
        why: 'Nd6+ checks the king and attacks the rook on b7. The king must move, then Nxb7 wins the rook. (The e5 pawn protects the knight.)',
        miss: 'Find a square where the knight attacks both the king and the rook.' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: '4k3/8/8/3n1r2/8/8/4P3/R3K3 w - - 0 1',
        prompt: 'Pawns can fork too! Which pawn move attacks two pieces?',
        line: ['e2e4'],
        why: 'The pawn on e4 attacks both d5 and f5. Black can save only one, and you win a piece.',
        miss: 'Push the pawn so it attacks both black pieces diagonally.' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: 'r5k1/8/8/8/8/8/8/3QK3 w - - 0 1',
        prompt: 'Queens fork on diagonals too. Find the check that also attacks the rook.',
        line: ['d1d5', 'g8h7', 'd5a8'],
        why: 'Qd5+ attacks the king (g8) and the rook (a8) along two diagonals. After the king moves, Qxa8 wins the rook.',
        miss: 'Look for a queen move with check that also eyes the a8 rook.' + NOT_THE_ONE,
      },
    ],
  },
  {
    id: 'pins',
    title: 'Pins',
    icon: '📌',
    blurb: 'Freeze a piece in place.',
    steps: [
      {
        kind: 'info',
        title: 'The pin',
        text: [
          'A pinned piece cannot (or should not) move because something more valuable stands behind it.',
          'If the piece behind is the king, the pin is absolute: moving the pinned piece is illegal. Here the bishop on e7 is stuck.',
          'Attack a pinned piece with something cheap and you win it.',
        ],
        fen: '4k3/4b3/3P4/8/8/8/8/4RK2 w - - 0 1',
        squares: ['e7'],
        arrows: [['e1', 'e8']],
        rule: 'Pieces on the same line as the enemy king may be pinned. Look for pins before you look for threats.',
      },
      {
        kind: 'move',
        fen: '4k3/4b3/3P4/8/8/8/8/4RK2 w - - 0 1',
        prompt: 'The bishop is pinned to the king by your rook. Win it for free!',
        line: ['e1e7'],
        why: 'The pinned bishop cannot run away. Rxe7+ takes it, and the king cannot retake because your pawn on d6 protects the rook.',
        miss: 'Take the pinned piece with a piece that is protected.' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: '3qk3/pppp1ppp/5n2/6B1/4P3/8/PPPP1PPP/3QK3 w - - 0 1',
        prompt: 'The knight on f6 is pinned to the queen. Attack it with a pawn.',
        line: ['e4e5'],
        why: 'If the knight moves, Bxd8 wins the queen. And e5 attacks the knight, so Black loses a piece either way.',
        miss: 'A pawn attacks diagonally. Which pawn push attacks f6?' + NOT_THE_ONE,
      },
    ],
  },
  {
    id: 'skewers',
    title: 'Skewers',
    icon: '🍢',
    blurb: 'Pins in reverse.',
    steps: [
      {
        kind: 'info',
        title: 'The skewer',
        text: [
          'A skewer is a pin in reverse: you attack the BIG piece first. It must move, and then you take the piece behind it.',
          'Only rooks, bishops and queens (the long-range pieces) can skewer. Here Ra8+ attacks the king, with the queen behind.',
        ],
        fen: '3k2q1/8/8/8/8/8/8/R3K3 w - - 0 1',
        squares: ['a8'],
        arrows: [['a1', 'a8'], ['a8', 'd8'], ['d8', 'g8']],
        rule: 'Look for two enemy pieces on the same line, the more valuable one in front.',
      },
      {
        kind: 'move',
        fen: '3k2q1/8/8/8/8/8/8/R3K3 w - - 0 1',
        prompt: 'Skewer the king and the queen with your rook.',
        line: ['a1a8', 'd8c7', 'a8g8'],
        why: 'Ra8+ forces the king to move, and then the rook takes the queen that was hiding behind him.',
        miss: 'Check the king along the back rank so the queen is behind him.' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: '7r/6k1/8/8/8/8/8/2B1K3 w - - 0 1',
        prompt: 'A bishop skewer: check the king so that the rook behind him is lost.',
        line: ['c1b2', 'g7f7', 'b2h8'],
        why: 'Bb2+ checks the king on the long diagonal, with the rook on h8 behind it. After the king moves, Bxh8.',
        miss: 'Which bishop move gives check along the long diagonal?' + NOT_THE_ONE,
      },
    ],
  },
  {
    id: 'discovered',
    title: 'Discovered attacks',
    icon: '💥',
    blurb: 'Move one piece, unleash another.',
    steps: [
      {
        kind: 'info',
        title: 'Discovered attack',
        text: [
          'When one of your pieces stands in front of another, moving it "discovers" the one behind.',
          'The best discovered attack comes with a check: the opponent must answer the check, and the piece that moved can do whatever it likes, like capturing a queen.',
        ],
        fen: '4k3/1q6/8/8/4B3/8/8/4RK2 w - - 0 1',
        squares: ['e4'],
        arrows: [['e4', 'b7'], ['e1', 'e8']],
        rule: 'Line up a rook or bishop behind another piece, then move the front piece with a threat.',
      },
      {
        kind: 'move',
        fen: '4k3/1q6/8/8/4B3/8/8/4RK2 w - - 0 1',
        prompt: 'Move the bishop so that it takes something AND uncovers a check.',
        line: ['e4b7'],
        why: 'Bxb7+ captures the queen, and moving the bishop opens the e-file: the rook now checks the king. Black has no time to retake.',
        miss: 'The bishop attacks a big black piece. Capture it!' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: '4k3/8/3q4/8/4N3/8/8/4RK2 w - - 0 1',
        prompt: 'The same trick with a knight. Where should it capture?',
        line: ['e4d6'],
        why: 'Nxd6+ takes the queen and uncovers the rook check on the e-file. A discovered check wins a queen for a knight.',
        miss: 'The knight can capture the queen. Does that uncover a check?' + NOT_THE_ONE,
      },
    ],
  },
];
