// The rules of play: board, pieces, gravity, scoring. Knows nothing about the
// screen, the keyboard or sound; it reports what happened through onEvent.

export const COLS = 10;
export const ROWS = 20;

// Each shape is drawn in a square box, which is what turns when it rotates.
// `top` is the board row of the box's first row at the start.
export const SHAPES = {
  I: { top: -1, box: ["....", "####", "....", "...."] },
  O: { top: 0, box: ["##", "##"] },
  T: { top: 0, box: [".#.", "###", "..."] },
  S: { top: 0, box: [".##", "##.", "..."] },
  Z: { top: 0, box: ["##.", ".##", "..."] },
  J: { top: 0, box: ["#..", "###", "..."] },
  L: { top: 0, box: ["..#", "###", "..."] },
};

const KICKS = [0, -1, 1, -2, 2];
const SPAWN_OFFSETS = Array.from({ length: 2 * COLS + 1 }, (_, i) => (i % 2 ? -1 : 1) * Math.ceil(i / 2));
const LINE_POINTS = [0, 100, 300, 500, 800];
const SPEEDS = [800, 720, 630, 550, 470, 380, 300, 220, 130, 100, 80, 80, 80, 70, 70, 70];
const FASTEST = 50;
const SOFT_DROP_MS = 50;
const REPEAT_DELAY_MS = 170;
const REPEAT_MS = 50;

export const gravityMs = (level) => SPEEDS[level] ?? FASTEST;

const turnBox = (box, dir) => {
  const n = box.length;
  return box.map((_, y) =>
    Array.from({ length: n }, (_, x) => (dir > 0 ? box[n - 1 - x][y] : box[x][n - 1 - y])).join(""));
};

/** Board cells [x, y] covered by a piece. */
export const cellsOf = ({ box, x, y }) =>
  box.flatMap((row, dy) => [...row].flatMap((c, dx) => (c === "#" ? [[x + dx, y + dy]] : [])));

export const startPiece = (shape) => {
  const { box, top } = SHAPES[shape];
  return { shape, box, x: shape === "O" ? 4 : 3, y: top };
};

export class Game {
  constructor({ startLevel = 0, random = Math.random, onEvent = () => {} } = {}) {
    this.startLevel = startLevel;
    this.random = random;
    this.onEvent = onEvent;
    this.board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    this.score = 0;
    this.lines = 0;
    this.over = false;
    this.queue = [];
    this.held = []; // sideways directions held down, most recent last
    this.repeatIn = 0;
    this.softDrop = false;
    this.spawn();
  }

  get level() {
    return this.startLevel + Math.floor(this.lines / 10);
  }

  get next() {
    return this.queue[0];
  }

  get interval() {
    const normal = gravityMs(this.level);
    return this.softDrop ? Math.min(SOFT_DROP_MS, normal) : normal;
  }

  // --- Player actions ---

  pressSideways(dir) {
    this.held = [...this.held.filter((d) => d !== dir), dir];
    this.repeatIn = REPEAT_DELAY_MS;
    this.slide(dir);
  }

  releaseSideways(dir) {
    if (this.held.at(-1) === dir) this.repeatIn = REPEAT_DELAY_MS;
    this.held = this.held.filter((d) => d !== dir);
  }

  setSoftDrop(on) {
    this.softDrop = on;
    // Waiting time already built up must not turn into a burst of fast ticks.
    this.sinceTick = Math.min(this.sinceTick, this.interval);
  }

  releaseAll() {
    this.held = [];
    this.setSoftDrop(false);
  }

  slide(dir) {
    if (!this.tryPlace({ ...this.piece, x: this.piece.x + dir })) return;
    this.onEvent("move");
  }

  rotate(dir) {
    const box = turnBox(this.piece.box, dir);
    if (KICKS.some((dx) => this.tryPlace({ ...this.piece, box, x: this.piece.x + dx }))) this.onEvent("rotate");
  }

  hardDrop() {
    while (this.stepDown()) this.score += 2;
    this.lock();
  }

  // --- Time ---

  /** Let `ms` pass, running key repeats and gravity ticks in the order they fall due. */
  update(ms) {
    while (!this.over) {
      const dir = this.held.at(-1);
      const toRepeat = dir ? this.repeatIn : Infinity;
      const toTick = this.interval - this.sinceTick;
      const step = Math.min(ms, toRepeat, toTick);
      ms -= step;
      this.sinceTick += step;
      this.repeatIn -= step;
      // A slide due at the same moment as a tick goes first, in the player's favour.
      if (dir && this.repeatIn <= 0) {
        this.repeatIn = REPEAT_MS;
        this.slide(dir);
      } else if (this.sinceTick >= this.interval) {
        this.tick();
      } else {
        return;
      }
    }
  }

  tick() {
    this.sinceTick = 0;
    if (!this.stepDown()) this.lock();
    else if (this.softDrop) this.score += 1;
  }

  // --- Board ---

  fits(piece) {
    return cellsOf(piece).every(([x, y]) => x >= 0 && x < COLS && y >= 0 && y < ROWS && !this.board[y][x]);
  }

  tryPlace(piece) {
    if (!this.fits(piece)) return false;
    this.piece = piece;
    return true;
  }

  stepDown() {
    return this.tryPlace({ ...this.piece, y: this.piece.y + 1 });
  }

  lock() {
    for (const [x, y] of cellsOf(this.piece)) this.board[y][x] = this.piece.shape;
    this.onEvent("lock");
    this.clearLines();
    this.spawn();
  }

  clearLines() {
    const kept = this.board.filter((row) => row.includes(null));
    const cleared = ROWS - kept.length;
    if (!cleared) return;
    const oldLevel = this.level;
    this.score += LINE_POINTS[cleared] * (oldLevel + 1);
    this.lines += cleared;
    this.board = [...Array.from({ length: cleared }, () => Array(COLS).fill(null)), ...kept];
    this.onEvent(cleared === 4 ? "clear4" : "clear");
    if (this.level > oldLevel) this.onEvent("levelup");
  }

  spawn() {
    this.sinceTick = 0;
    const piece = startPiece(this.takeNext());
    if (SPAWN_OFFSETS.some((dx) => this.tryPlace({ ...piece, x: piece.x + dx }))) return;
    this.piece = null;
    this.over = true;
    this.onEvent("gameover");
  }

  takeNext() {
    // Keep at least one piece behind the one taken, for the next-piece view.
    while (this.queue.length < 2) this.queue.push(...this.newBag());
    return this.queue.shift();
  }

  newBag() {
    const bag = Object.keys(SHAPES);
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    return bag;
  }
}
