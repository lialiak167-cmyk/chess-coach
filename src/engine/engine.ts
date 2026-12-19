// Stockfish (WASM, single thread) wrapper. All scores are from WHITE's point of view, in centipawns.
// Mate scores are mapped to +/-MATE_CP so they compare with normal evals.
export const MATE_CP = 10000;

export interface Line {
  cp: number; // white POV
  mate: number | null; // white POV: +n = white mates in n, -n = black mates in n
  depth: number;
  pv: string[]; // UCI moves
}
export interface SearchOpts {
  depth?: number;
  movetime?: number;
  multipv?: number;
  skill?: number; // 0..20
}

type Job = { fen: string; opts: SearchOpts; resolve: (l: Line[]) => void; reject: (e: unknown) => void };

export class Engine {
  private worker: Worker;
  private queue: Job[] = [];
  private busy = false;
  private ready: Promise<void>;
  private listeners = new Set<(line: string) => void>();

  constructor() {
    const base = import.meta.env.BASE_URL;
    this.worker = new Worker(`${base}engine/stockfish-19-lite-single.js`);
    this.worker.onmessage = (e) => {
      const line = typeof e.data === 'string' ? e.data : String(e.data);
      this.listeners.forEach((l) => l(line));
    };
    this.ready = new Promise((resolve) => {
      const on = (l: string) => {
        if (l === 'readyok') {
          this.listeners.delete(on);
          resolve();
        }
      };
      this.listeners.add(on);
      this.send('uci');
      this.send('isready');
    });
  }

  private send(cmd: string) {
    this.worker.postMessage(cmd);
  }

  analyse(fen: string, opts: SearchOpts = {}): Promise<Line[]> {
    return new Promise((resolve, reject) => {
      this.queue.push({ fen, opts, resolve, reject });
      void this.pump();
    });
  }

  /** Drop queued (not running) jobs, e.g. when the user takes a move back. */
  clearQueue() {
    this.queue.forEach((j) => j.reject('cancelled'));
    this.queue = [];
  }

  private async pump() {
    if (this.busy) return;
    const job = this.queue.shift();
    if (!job) return;
    this.busy = true;
    try {
      await this.ready;
      job.resolve(await this.run(job));
    } catch (e) {
      job.reject(e);
    } finally {
      this.busy = false;
      void this.pump();
    }
  }

  private run({ fen, opts }: Job): Promise<Line[]> {
    const turn = fen.split(' ')[1] === 'b' ? -1 : 1;
    const multipv = opts.multipv ?? 1;
    const lines = new Map<number, Line>();
    return new Promise((resolve) => {
      const on = (l: string) => {
        if (l.startsWith('info') && l.includes(' pv ')) {
          const m = (re: RegExp) => l.match(re);
          const idx = Number(m(/multipv (\d+)/)?.[1] ?? 1);
          const depth = Number(m(/depth (\d+)/)?.[1] ?? 0);
          const mate = m(/score mate (-?\d+)/);
          const cp = m(/score cp (-?\d+)/);
          const pv = l.split(' pv ')[1].trim().split(' ');
          let score = 0;
          let mateW: number | null = null;
          if (mate) {
            mateW = Number(mate[1]) * turn;
            score = (mateW > 0 ? 1 : -1) * (MATE_CP - Math.abs(mateW));
          } else if (cp) score = Number(cp[1]) * turn;
          lines.set(idx, { cp: score, mate: mateW, depth, pv });
        } else if (l.startsWith('bestmove')) {
          this.listeners.delete(on);
          const out = [...lines.entries()].sort((a, b) => a[0] - b[0]).map((x) => x[1]);
          if (!out.length) {
            // no legal moves (mate/stalemate)
            const mated = fen.includes(' w ') ? -MATE_CP : MATE_CP;
            out.push({ cp: l.includes('(none)') ? mated : 0, mate: null, depth: 0, pv: [] });
          }
          resolve(out);
        }
      };
      this.listeners.add(on);
      this.send(`setoption name Skill Level value ${opts.skill ?? 20}`);
      this.send(`setoption name MultiPV value ${multipv}`);
      this.send(`position fen ${fen}`);
      if (opts.movetime) this.send(`go movetime ${opts.movetime}`);
      else this.send(`go depth ${opts.depth ?? 12}`);
    });
  }
}

let shared: Engine | null = null;
export function getEngine() {
  return (shared ??= new Engine());
}
