// The high score list and its text format: one "INITIALS SCORE LEVEL" per line.

export const MAX_SCORES = 10;

// The sort is stable, so on a tie the older entry stays ahead.
const top = (list) => list.sort((a, b) => b.score - a.score).slice(0, MAX_SCORES);

export function parseScores(text) {
  const entries = [];
  for (const line of text.split("\n")) {
    const match = /^([A-Z]{3})\s+(\d{1,15})\s+(\d{1,5})$/.exec(line.trim());
    if (match) entries.push({ initials: match[1], score: Number(match[2]), level: Number(match[3]) });
  }
  return top(entries);
}

export const formatScores = (list) => list.map((e) => `${e.initials} ${e.score} ${e.level}\n`).join("");

export const qualifies = (list, score) => list.length < MAX_SCORES || score > list.at(-1).score;

export const addScore = (list, entry) => top([...list, entry]);
