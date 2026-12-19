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

const BASE: Unit[] = [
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
          'If one of your pieces is attacked, you can: capture the attacker, move it away, defend it, block the attack, or counter-attack.',
        ],
        rule: 'If a piece is attacked, consider: capture, move away, defend, block, counter-attack.',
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
        fen: '4k3/1r6/8/4P3/2N2P2/8/8/4K3 w - - 0 1',
        squares: ['d6'],
        arrows: [['c4', 'd6'], ['d6', 'e8'], ['d6', 'b7']],
        rule: 'Whenever a knight can reach a square attacking two pieces, check for a fork.',
      },
      {
        kind: 'move',
        fen: '4k3/1r6/8/4P3/2N2P2/8/8/4K3 w - - 0 1',
        prompt: 'Fork the king and the rook with your knight.',
        line: ['c4d6', 'e8f8', 'd6b7'],
        why: 'Nd6+ checks the king and attacks the rook on b7. The king must move, then Nxb7 wins the rook. (The e5 pawn protects the knight.)',
        miss: 'Find a square where the knight attacks both the king and the rook.' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: '4k3/6pp/8/3n1r2/8/8/4PPPP/R5K1 w - - 0 1',
        prompt: 'Pawns can fork too! Which pawn move attacks two pieces?',
        line: ['e2e4'],
        why: 'The pawn on e4 attacks both d5 and f5, and neither black piece attacks e4. Black can save only one, so you win a piece for a pawn. (Check first that the pawn is not pinned: with your king on e1, ...Re5 would pin it!)',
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
        fen: '7r/8/8/4k3/8/8/8/2B1K3 w - - 0 1',
        prompt: 'A bishop skewer: check the king so that the rook behind him is lost.',
        line: ['c1b2', 'e5e6', 'b2h8'],
        why: 'Bb2+ checks the king on the long diagonal, with the rook on h8 behind it. The king must step off the diagonal, then Bxh8 wins the whole rook. (A skewer only wins the piece behind for free if the king cannot take back, so check that it is far away.)',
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
        why: 'Nxd6+ takes the queen and uncovers the rook check on the e-file. It is even a double check (knight and rook), so the king must move and your knight escapes next move: the queen is won for free.',
        miss: 'The knight can capture the queen. Does that uncover a check?' + NOT_THE_ONE,
      },
    ],
  },

  // ---- Added in phase 4 ----
  {
    id: 'opening',
    title: 'Opening principles',
    icon: '🚀',
    blurb: 'Center, develop, castle.',
    steps: [
      {
        kind: 'info',
        title: 'Three golden rules',
        text: [
          '1) Fight for the center (the squares e4, d4, e5, d5) with pawns. 2) Develop your knights and bishops to active squares. 3) Castle early so your king is safe and your rook joins the game.',
          'Do not move the same piece twice, do not bring the queen out early, and do not grab pawns while your pieces are still asleep.',
        ],
        fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        squares: ['d4', 'e4', 'd5', 'e5'],
        rule: 'Control the center, develop your pieces, castle early.',
      },
      {
        kind: 'move',
        fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        prompt: 'Start the game: take space in the center with a pawn that also opens a diagonal for your bishop.',
        line: ['e2e4'],
        why: '1.e4 grabs the center and opens lines for the queen and the f1 bishop.',
        miss: 'Push a central pawn two squares.' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
        prompt: 'Develop a knight toward the center. Bonus: attack a pawn while you do it.',
        line: ['g1f3'],
        why: 'Nf3 develops a piece, eyes the center and attacks the e5 pawn. Knights belong on the third rank early, not on the edge.',
        miss: 'Which knight move attacks e5?' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3',
        prompt: 'You are Black. Develop your bishop to an active diagonal where it eyes the f2 pawn.',
        line: ['f8c5'],
        why: 'Bc5 develops with a threat-in-waiting against f2 and prepares castling. Active bishops beat passive pawn moves.',
        miss: 'Your f8 bishop wants the diagonal that points at White\'s king side.' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: 'r1bqk2r/ppppbppp/2n2n2/4p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 2 5',
        prompt: 'Your king-side knight and bishop are out, and nothing stands between your king and the h1 rook. What is the next principle?',
        line: ['e1g1'],
        why: 'Castling kingside puts the king behind a wall of pawns and brings the rook toward the center. Do it before the middlegame fight starts.',
        miss: 'Tuck the king away. Move the king two squares toward the rook.' + NOT_THE_ONE,
      },
      {
        kind: 'info',
        title: 'Common opening mistakes',
        text: [
          'Early queen raids (like 2.Qh5) lose time: the opponent develops with tempo by attacking the queen.',
          'Moving a knight to the edge, making many pawn moves, or leaving the king in the center are the other big time-wasters. Count your developed pieces: you want more than your opponent.',
        ],
        rule: 'Every move in the opening should develop a piece, fight for the center, or prepare castling.',
      },
    ],
  },
  {
    id: 'remove-defender',
    title: 'Removing the defender',
    icon: '🗡',
    blurb: 'Take the guard, win the guarded.',
    steps: [
      {
        kind: 'info',
        title: 'Kill the guard',
        text: [
          'Sometimes a piece is protected, so you cannot take it. But you can capture (or chase away) the piece that protects it. Then the target is hanging.',
          'Here the bishop on d5 is guarded only by the knight on f6. Bxf6 removes the guard: if gxf6, then Rxd5 wins the bishop.',
        ],
        fen: '6k1/5ppp/5n2/3b2B1/8/8/5PPP/3R2K1 w - - 0 1',
        squares: ['f6', 'd5'],
        arrows: [['g5', 'f6'], ['d1', 'd5']],
        rule: 'If a piece is protected, ask: can I remove its defender?',
      },
      {
        kind: 'move',
        fen: '6k1/5ppp/5n2/3b2B1/8/8/5PPP/3R2K1 w - - 0 1',
        prompt: 'Your rook attacks the bishop on d5, but the knight protects it. Remove the defender!',
        line: ['g5f6', 'g7f6', 'd1d5'],
        why: 'Bxf6 takes the only guard of d5. After gxf6 the bishop is hanging, and Rxd5 wins it. You gave a bishop (3) for a knight (3) and won a bishop (3).',
        miss: 'Which of your pieces can capture the knight that protects d5?' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: '3r2k1/5ppp/8/8/3B2b1/5N2/5PPP/6K1 b - - 0 1',
        prompt: 'Your rook attacks the bishop on d4, but the knight on f3 protects it. Remove the defender (you are Black)!',
        line: ['g4f3', 'g2f3', 'd8d4'],
        why: 'Bxf3 takes the knight that guarded d4. After gxf3 the white bishop has no protection, and Rxd4 wins it.',
        miss: 'Your bishop on g4 attacks the defender of d4.' + NOT_THE_ONE,
      },
      {
        kind: 'info',
        title: 'Checklist',
        text: [
          'Whenever you see a protected enemy piece, look at its protectors. Can you capture one of them? Attack it with something cheaper? Chase it away with a check?',
          'This is also how many mating attacks work: remove the piece that guards the king.',
        ],
        rule: 'Count defenders. If you can win the only one, the target falls.',
      },
    ],
  },
  {
    id: 'retreat',
    title: 'Retreat & defend',
    icon: '🛡',
    blurb: 'When your piece is attacked.',
    steps: [
      {
        kind: 'info',
        title: 'My piece is attacked: five answers',
        text: [
          'When something of yours is attacked, you have five options: 1) capture the attacker, 2) move it away (retreat), 3) defend it, 4) block the attack, 5) counter-attack something bigger.',
          'Do not just run away automatically: first check whether you can capture the attacker or defend it with a useful developing move.',
        ],
        rule: 'If a piece is attacked, consider: capture, move away, defend, block, counter-attack.',
      },
      {
        kind: 'move',
        fen: 'r1bqkbnr/2pp1ppp/p1n5/1p2p3/B3P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 5',
        prompt: 'Your bishop on a4 is attacked by the b5 pawn. Where is the best retreat? (Do not give it away.)',
        line: ['a4b3'],
        why: 'Bb3 keeps the bishop on a nice diagonal aimed at f7. Bxb5 axb5 would lose a bishop for a pawn.',
        miss: 'The bishop keeps its diagonal toward f7 if it goes to the b3 square.' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: 'rnbqkb1r/ppp2ppp/3p1n2/4N3/4P3/8/PPPP1PPP/RNBQKB1R w KQkq - 0 4',
        prompt: 'A pawn attacks your knight on e5. Retreat to the square the knight came from.',
        line: ['e5f3'],
        why: 'Nf3 is safe and keeps an eye on the center. Black will usually win back the e4 pawn with ...Nxe4: that is normal in this opening (the Petroff), and material is equal again. Moving the knight to f7 or g4 would just lose it.',
        miss: 'Go back where you came from, to a square that is safe.' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2',
        prompt: 'You are Black. Your e5 pawn is attacked. Defend it with a move that also develops a piece.',
        line: ['b8c6'],
        why: 'Nc6 defends e5 AND develops a knight toward the center. Best of both worlds: a defence that also improves your position.',
        miss: 'Which knight move protects e5?' + NOT_THE_ONE,
      },
      {
        kind: 'info',
        title: 'Block and counter-attack',
        text: [
          'Blocking works against attacks by bishops, rooks and queens: put a (cheaper) piece in between. Counter-attacking works when your threat is bigger than theirs, for example attacking their queen or giving check.',
          'Always check what the opponent\'s last move attacks before you plan your own attack.',
        ],
      },
    ],
  },
  {
    id: 'weak-f7',
    title: 'Weak f7 / f2',
    icon: '🎯',
    blurb: 'The softest spot at the start.',
    steps: [
      {
        kind: 'info',
        title: 'Why f7 and f2?',
        text: [
          'At the start, f7 (for Black) and f2 (for White) are protected ONLY by the king. A bishop on c4 plus a queen or knight can hit f7 twice.',
          'Beginners often forget about it. Attack it when you can, and protect it when it is attacked.',
        ],
        fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3',
        squares: ['f7'],
        arrows: [['c4', 'f7']],
        rule: 'Count the attackers and defenders of f7 and f2 early in the game.',
      },
      {
        kind: 'move',
        fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
        prompt: 'Black forgot about f7. Your queen and bishop both attack it. Finish it!',
        line: ['h5f7'],
        why: 'Qxf7# is checkmate: the bishop on c4 protects the queen, and the king has no escape square. This is "Scholar\'s mate".',
        miss: 'Take the pawn on f7 with the queen.' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: 'rnb1k1nr/pppp1ppp/8/2b1p3/P3P2q/2N5/1PPP1PPP/R1BQKBNR b KQkq - 0 4',
        prompt: 'White ignored f2. You are Black and your queen and bishop both attack it. Mate!',
        line: ['h4f2'],
        why: 'Qxf2# is mate: the bishop on c5 protects the queen, so the king cannot take it and has no other square.',
        miss: 'The f2 pawn is attacked twice. Take it with the queen.' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 5 4',
        prompt: 'Now defend! White\'s knight and bishop both aim at f7. How do you hit back?',
        line: ['d7d5'],
        why: 'd5! opens the diagonal for your queen/bishop and hits the white bishop. If exd5 Na5 chases the bishop, and f7 stays safe. Fighting in the center is the best defence.',
        miss: 'Counter-attack in the center with a pawn.' + NOT_THE_ONE,
      },
      {
        kind: 'info',
        title: 'Remember',
        text: [
          'For Black: do not leave f7 attacked twice. For White: keep an eye on f2 as well, especially when your queen leaves the first rank.',
          'Developing your kingside and castling usually fixes the problem.',
        ],
      },
    ],
  },
  {
    id: 'endgames',
    title: 'Basic endgames',
    icon: '🏁',
    blurb: 'King activity, opposition, passed pawns.',
    steps: [
      {
        kind: 'info',
        title: 'The king becomes a fighter',
        text: [
          'With few pieces left there is no danger of mate, so bring your king to the center. An active king is worth about a minor piece in the endgame.',
          'Also remember: a PASSED pawn (no enemy pawn can stop it) wants to run to the end, and the king should escort it.',
        ],
        fen: '8/5pk1/6p1/8/8/6P1/5PK1/8 w - - 0 1',
        rule: 'In the endgame, activate your king and make a passed pawn.',
      },
      {
        kind: 'info',
        title: 'Opposition',
        text: [
          'Kings face each other with ONE square between them. Whoever has to move must step aside, and the other king walks forward. Having the opposition is the key to king + pawn endgames.',
          'Never place your king next to the enemy king: that is illegal, so the kings always keep a square apart.',
        ],
        fen: '4k3/8/4K3/8/8/8/8/8 w - - 0 1',
        squares: ['e7'],
        arrows: [['e6', 'e8']],
        rule: 'Kings face each other with one square between: the side to move gives way.',
      },
      {
        kind: 'move',
        fen: '4k3/8/8/4K3/4P3/8/8/8 w - - 0 1',
        prompt: 'King + pawn vs king. Your king belongs IN FRONT of the pawn. Step straight up so the kings face each other (the opposition).',
        line: ['e5e6'],
        why: 'Ke6 puts your king in front of the pawn on the 6th rank and takes the opposition: Black must step aside, your king goes to d7 or f7, and the pawn walks to e8. Careful: stalemate tricks exist, so do not rush the pawn.',
        miss: 'Walk the king straight up the board, one square in front of the enemy king\'s face.' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: '8/4k3/P7/8/8/8/8/4K3 w - - 0 1',
        prompt: 'A passed pawn far from the enemy king. How do you use it?',
        line: ['a6a7'],
        why: 'The black king is too far from a8. a7 and then a8=Q cannot be stopped. A passed pawn far away from the enemy king is a huge asset.',
        miss: 'The pawn is faster than the black king. Push it.' + NOT_THE_ONE,
      },
      {
        kind: 'info',
        title: 'Rooks and pawns',
        text: [
          'Rooks belong BEHIND passed pawns (yours or theirs), because from there they support the pawn all the way up the board.',
          'Basic rule for all endgames: when you are ahead, trade pieces, not pawns. When you are behind, avoid trades and look for stalemate or perpetual check tricks.',
        ],
        rule: 'Put your rook behind the passed pawn.',
      },
    ],
  },
  {
    id: 'traps',
    title: 'Common traps',
    icon: '🪤',
    blurb: 'Legal, Elephant, Scotch, Fried Liver.',
    steps: [
      {
        kind: 'info',
        title: 'Why learn traps?',
        text: [
          'A trap is a natural-looking move that loses to a hidden tactic. If you know the trap, you win quickly when your opponent falls for it, and you avoid it yourself.',
          'Five classics follow: Legal\'s mate, the Elephant trap, the Scholar\'s mate defence, the Scotch Gambit trap and the Fried Liver idea.',
        ],
        rule: 'If the opponent offers a free queen or piece, ask WHY before you take it.',
      },
      {
        kind: 'move',
        fen: 'rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5',
        prompt: 'Legal\'s mate! Black\'s bishop pins your knight, but you can sacrifice your queen. Find the key move.',
        line: ['f3e5', 'g4d1', 'c4f7', 'e8e7', 'c3d5'],
        why: 'Nxe5! If Bxd1, then Bxf7+ Ke7 Nd5# is a checkmate by three minor pieces. Black grabbed the queen but lost the king.',
        miss: 'Your f3 knight is pinned but it can capture a central pawn.' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: 'r1bqkb1r/pppn1ppp/5n2/3N2B1/3P4/8/PP2PPPP/R2QKBNR b KQkq - 0 6',
        prompt: 'The Elephant trap. White just took a pawn with Nxd5?? Punish it with the right capture (you are Black).',
        line: ['f6d5', 'g5d8', 'f8b4', 'd1d2', 'b4d2', 'e1d2', 'e8d8'],
        why: 'Nxd5! The f6 knight only LOOKED pinned. If Bxd8, then Bb4+ is check: White must block with Qd2, and after Bxd2+ Kxd2 Kxd8 Black is a whole piece up.',
        miss: 'Recapture the knight with your own knight. If White grabs your queen, a bishop check wins it back.' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3',
        prompt: 'Scholar\'s mate is coming (Qxf7#). You are Black. Defend AND hit the queen!',
        line: ['g7g6'],
        why: 'g6 attacks the queen and blocks the h5-f7 diagonal. After Qf3 Nf6 you are fine and developing. Do not play ...Nf6 at once: Qxf7 is mate!',
        miss: 'Which pawn move kicks the queen away from f7?' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: 'r1bqk2r/pppp1ppp/2n2n2/2b3N1/2BpP3/8/PPP2PPP/RNBQK2R w KQkq - 2 6',
        prompt: 'Scotch Gambit trap: Black\'s 5...Nf6?? ignores f7. Punish it!',
        line: ['g5f7', 'd8e7', 'f7h8'],
        why: 'Nxf7 forks the queen and the rook on h8. The knight wins the exchange and more. Remember: after 5.Ng5 Black must play ...Nh6.',
        miss: 'Your g5 knight attacks f7 together with the bishop.' + NOT_THE_ONE,
      },
      {
        kind: 'move',
        fen: 'r1bqkb1r/ppp2ppp/2n5/3np1N1/2B5/8/PPPP1PPP/RNBQK2R w KQkq - 0 6',
        prompt: 'Fried Liver idea: the Black knight took on d5. Sacrifice your knight on f7 to drag the king into the open!',
        line: ['g5f7', 'e8f7', 'd1f3', 'f7e6', 'b1c3'],
        why: 'Nxf7! Kxf7 Qf3+ and the king is forced into the open on e6, where White keeps attacking with Nc3. Beginners (and many experts) crack under the pressure.',
        miss: 'Sacrifice the knight where the bishop already aims.' + NOT_THE_ONE,
      },
      {
        kind: 'info',
        title: 'Defend yourself',
        text: [
          'Every trap here starts with a natural-looking move. Slow down: before each move check the opponent\'s checks, captures and threats.',
          'If something seems too good to be true, spend ten extra seconds looking for the trick.',
        ],
        rule: 'If it looks free, ask why it is free.',
      },
    ],
  },
];

const ORDER = ['values', 'cct', 'hanging', 'mates', 'opening', 'forks', 'pins', 'skewers', 'discovered', 'remove-defender', 'retreat', 'weak-f7', 'endgames', 'traps'];
export const UNITS: Unit[] = ORDER.map((id) => BASE.find((u) => u.id === id)!);
