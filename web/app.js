// The screens and what the keys do on each of them.
import { Game } from "./game.js";
import { addScore, qualifies } from "./scores.js";

export const MENU = ["Start", "High Scores", "Options", "Exit"];
export const OPTIONS = [
  { key: "music", label: "Music" },
  { key: "volume", label: "Music volume", max: 10 },
  { key: "effects", label: "Sound effects" },
  { key: "startLevel", label: "Starting level", max: 9 },
];

const THEMES = { playing: "game", paused: "game", gameover: null, exited: null };

export class App {
  constructor({ audio, scores = [], saveScores, exit }) {
    Object.assign(this, { audio, scores, saveScores, exit });
    this.options = { music: true, volume: 6, effects: true, startLevel: 0 };
    this.saveFailed = false;
    this.game = null;
    this.menuIndex = 0;
    this.audio.applyOptions(this.options);
    this.go("menu");
  }

  go(screen) {
    this.screen = screen;
    const theme = screen in THEMES ? THEMES[screen] : "menu";
    this.audio.setMusic(theme, screen === "paused");
  }

  update(ms) {
    if (this.screen !== "playing") return;
    this.game.update(ms);
    this.checkGameOver();
  }

  /**
   * `key` is a KeyboardEvent key, with letters upper-cased. Returns true if
   * the key means something on this screen.
   */
  keyDown(key, repeat = false) {
    return this[`${this.screen}Key`]?.(key, repeat) ?? false;
  }

  keyUp(key) {
    if (!this.game) return;
    if (key === "ArrowLeft") this.game.releaseSideways(-1);
    if (key === "ArrowRight") this.game.releaseSideways(1);
    if (key === "ArrowDown" && this.game.softDrop) this.game.setSoftDrop(false);
  }

  /** Called when the window loses focus and we can't see keys being released. */
  releaseAll() {
    this.game?.releaseAll();
  }

  // --- Menu ---

  menuKey(key, repeat) {
    const moved = step(key, this.menuIndex, MENU.length);
    if (moved !== null) {
      this.menuIndex = moved;
      return true;
    }
    if (key !== "Enter") return false;
    if (!repeat) this.choose(MENU[this.menuIndex]);
    return true;
  }

  choose(item) {
    if (item === "Start") {
      this.game = new Game({ startLevel: this.options.startLevel, onEvent: (name) => this.audio.effect(name) });
      this.go("playing");
    } else if (item === "High Scores") {
      this.newEntry = null;
      this.go("scores");
    } else if (item === "Options") {
      this.optionIndex = 0;
      this.go("options");
    } else {
      this.go("exited");
      this.exit();
    }
  }

  // --- Options ---

  optionsKey(key, repeat) {
    const moved = step(key, this.optionIndex, OPTIONS.length);
    if (moved !== null) {
      this.optionIndex = moved;
      return true;
    }
    if (key === "Escape") {
      this.go("menu");
      return true;
    }
    const { key: name, max } = OPTIONS[this.optionIndex];
    const dir = { ArrowLeft: -1, ArrowRight: 1 }[key] ?? 0;
    if (max !== undefined) {
      if (!dir) return false;
      this.options[name] = Math.min(max, Math.max(0, this.options[name] + dir));
    } else {
      if (!dir && key !== "Enter") return false;
      if (!repeat) this.options[name] = !this.options[name];
    }
    this.audio.applyOptions(this.options);
    return true;
  }

  // --- Playing ---

  playingKey(key, repeat) {
    const { game } = this;
    const actions = {
      ArrowLeft: () => game.pressSideways(-1),
      ArrowRight: () => game.pressSideways(1),
      ArrowDown: () => game.setSoftDrop(true),
      ArrowUp: () => game.rotate(1),
      X: () => game.rotate(1),
      Z: () => game.rotate(-1),
      " ": () => game.hardDrop(),
      P: () => this.pause(),
      Escape: () => this.pause(),
    };
    if (!actions[key]) return false;
    // The game does its own key repeat.
    if (!repeat) actions[key]();
    this.checkGameOver();
    return true;
  }

  pause() {
    this.game.releaseAll();
    this.go("paused");
  }

  pausedKey(key, repeat) {
    if (repeat) return false;
    if (key === "P" || key === "Escape") this.go("playing");
    else if (key === "Q") this.go("menu");
    else return false;
    return true;
  }

  // --- Game over and high scores ---

  checkGameOver() {
    if (this.screen !== "playing" || !this.game.over) return;
    this.initials = "";
    this.enteringInitials = qualifies(this.scores, this.game.score);
    this.go("gameover");
  }

  gameoverKey(key, repeat) {
    if (repeat) return false;
    if (!this.enteringInitials) {
      if (key !== "Enter" && key !== "Escape") return false;
      this.go("menu");
      return true;
    }
    if (/^[A-Z]$/.test(key)) this.initials = (this.initials + key).slice(0, 3);
    else if (key === "Backspace") this.initials = this.initials.slice(0, -1);
    else if (key === "Enter") this.confirmInitials();
    else return false;
    return true;
  }

  async confirmInitials() {
    if (this.initials.length < 3) return;
    const { score, level } = this.game;
    this.newEntry = { initials: this.initials, score, level };
    this.scores = addScore(this.scores, this.newEntry);
    this.go("scores");
    this.saveFailed = !(await this.saveScores(this.scores));
  }

  scoresKey(key, repeat) {
    if (key !== "Enter" && key !== "Escape") return false;
    if (!repeat) this.go("menu");
    return true;
  }
}

/** The list position after an Up or Down key, wrapping round; null for any other key. */
function step(key, index, length) {
  const dir = { ArrowUp: -1, ArrowDown: 1 }[key];
  return dir ? (index + dir + length) % length : null;
}
