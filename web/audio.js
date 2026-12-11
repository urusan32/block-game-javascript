// Original chiptune music and sound effects, synthesized with Web Audio.

// Melodies are "note:length" in eighth notes, eight to a bar; R is a rest.
// Roots are one chord root per half bar; bass and arpeggio are built on them.
const THEMES = {
  menu: {
    bpm: 98,
    melody: `F4:2 A4:2 C5:3 A4:1  G4:2 Bb4:2 D5:4      C5:3 A4:1 G4:2 E4:2  F4:6 R:2
             D4:2 F4:2 A4:3 F4:1  Bb4:2 A4:2 G4:4      E4:2 G4:2 C5:2 Bb4:2 A4:3 G4:1 F4:4`,
    roots: "F F Bb Bb C C F F Dm Dm Bb Gm C C F F",
  },
  game: {
    bpm: 140,
    melody: `D4:2 F4:1 A4:2 G4:1 F4:1 G4:1       A4:3 C5:1 B4:2 G4:2
             F4:2 A4:1 D5:2 C5:1 A4:1 C5:1       B4:3 G4:1 A4:4
             D5:1 D5:1 R:1 C5:1 A4:2 F4:2        G4:1 G4:1 R:1 B4:1 D5:2 B4:2
             C5:1 A4:1 F4:1 A4:1 G4:1 E4:1 C4:1 E4:1   D4:3 E4:1 D4:2 R:2
             A4:2 D5:1 E5:2 D5:1 C5:1 A4:1       B4:2 D5:2 G4:4
             A4:1 C5:1 F5:2 E5:1 C5:1 A4:2       G4:1 E4:1 G4:1 C5:1 B4:2 A4:2
             D4:1 F4:1 A4:1 D5:1 C5:2 A4:2       B4:1 G4:1 D4:1 G4:1 B4:2 D5:2
             C5:2 G4:1 A4:1 E4:2 F4:1 G4:1       D4:6 R:2`,
    roots: `Dm Dm G G Dm Dm G Am Dm Dm G G F C Dm Dm
            Dm Dm G G F F C Am Dm Dm G G C Am Dm Dm`,
  },
};

// Effects are [wave, volume, [frequency, seconds]...] played one after another.
const EFFECTS = {
  move: ["square", 0.05, [220, 0.03]],
  rotate: ["square", 0.06, [330, 0.03], [440, 0.03]],
  lock: ["triangle", 0.3, [130, 0.05], [82, 0.07]],
  clear: ["square", 0.1, [523, 0.06], [659, 0.06], [784, 0.12]],
  clear4: ["square", 0.12, [523, 0.07], [698, 0.07], [880, 0.07], [1047, 0.07], [880, 0.07], [1397, 0.25]],
  levelup: ["triangle", 0.35, [440, 0.08], [554, 0.08], [659, 0.08], [880, 0.2]],
  gameover: ["square", 0.1, [392, 0.18], [349, 0.18], [311, 0.18], [233, 0.5]],
};
const LEVELUP_DELAY = 0.35; // after the line-clear sound that comes with it

const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

function frequency(note) {
  const [, letter, flat, octave] = /^([A-G])(b?)(\d)$/.exec(note);
  const midi = 12 * (Number(octave) + 1) + SEMITONES[letter] - (flat ? 1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
}

function compile({ bpm, melody, roots }) {
  const eighth = 30 / bpm;
  const notes = [];
  const add = (at, length, freq, wave, volume) =>
    notes.push({ at: at * eighth, length: length * eighth * 0.9, freq, wave, volume });

  let at = 0;
  for (const token of melody.trim().split(/\s+/)) {
    const [note, length] = token.split(":");
    if (note !== "R") add(at, Number(length), frequency(note), "square", 0.1);
    at += Number(length);
  }
  roots.trim().split(/\s+/).forEach((chord, i) => {
    const minor = chord.endsWith("m");
    const bass = frequency(chord.replace("m", "") + "2");
    const tones = [0, minor ? 3 : 4, 7, 12].map((s) => 4 * bass * 2 ** (s / 12));
    for (let n = 0; n < 4; n++) {
      add(i * 4 + n, 1, n % 2 ? bass * 2 : bass, "triangle", 0.3);
      add(i * 4 + n, 0.5, tones[n], "square", 0.025);
    }
  });
  notes.sort((a, b) => a.at - b.at);
  return { notes, length: at * eighth };
}

const SCORES = Object.fromEntries(Object.entries(THEMES).map(([name, theme]) => [name, compile(theme)]));
const LOOKAHEAD = 0.15;

export class Audio {
  constructor() {
    this.theme = null;
    this.paused = false;
    this.options = { music: true, volume: 6, effects: true };
    try {
      this.ctx = new AudioContext();
      this.musicGain = this.ctx.createGain();
      this.musicGain.connect(this.ctx.destination);
      setInterval(() => this.schedule(), 25);
    } catch (e) {
      console.warn("No sound available:", e);
    }
  }

  /** Browsers may hold audio back until the player does something. */
  wake() {
    if (this.ctx?.state === "suspended") this.ctx.resume();
  }

  applyOptions(options) {
    this.options = { ...options };
    if (this.ctx) this.musicGain.gain.value = options.music ? options.volume / 10 : 0;
  }

  setMusic(theme, paused = false) {
    const changed = theme !== this.theme;
    if (!changed && paused === this.paused) return;
    this.theme = theme;
    this.paused = paused;
    if (!this.ctx) return;
    this.bus?.disconnect(); // silences notes already scheduled
    this.bus = this.ctx.createGain();
    this.bus.connect(this.musicGain);
    if (changed) this.position = 0;
    // Carry on from the next unplayed note.
    this.origin = this.ctx.currentTime + 0.05 - (this.position ? SCORES[theme].notes[this.position].at : 0);
  }

  schedule() {
    if (!this.theme || this.paused) return;
    const { notes, length } = SCORES[this.theme];
    const now = this.ctx.currentTime;
    for (;;) {
      const note = notes[this.position];
      const when = this.origin + note.at;
      if (when > now + LOOKAHEAD) return;
      // Anything well overdue (a throttled background tab) is skipped.
      if (when > now - 0.05) this.tone(note.wave, note.freq, when, note.length, note.volume, this.bus);
      if (++this.position === notes.length) {
        this.position = 0;
        this.origin += length;
      }
    }
  }

  effect(name) {
    if (!this.ctx || !this.options.effects) return;
    const [wave, volume, ...steps] = EFFECTS[name];
    let at = this.ctx.currentTime + (name === "levelup" ? LEVELUP_DELAY : 0);
    for (const [freq, seconds] of steps) {
      this.tone(wave, freq, at, seconds, volume, this.ctx.destination);
      at += seconds;
    }
  }

  tone(wave, freq, at, seconds, volume, output) {
    const start = Math.max(at, this.ctx.currentTime);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.setValueAtTime(volume, start + seconds * 0.6);
    gain.gain.linearRampToValueAtTime(0, start + seconds);
    osc.connect(gain).connect(output);
    osc.start(start);
    osc.stop(start + seconds);
  }
}
