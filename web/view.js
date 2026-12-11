// Draws the app: menus as HTML, the play area and next piece on canvases.
import { MENU, OPTIONS } from "./app.js";
import { COLS, ROWS, cellsOf, startPiece } from "./game.js";
import { MAX_SCORES } from "./scores.js";

const CELL = 30;
const COLORS = {
  I: "#ff6f91", O: "#6fd6a0", T: "#ffc857", S: "#6aa5ff", Z: "#b98af0", J: "#efe6d2", L: "#ef5f43",
};
const LETTERS = {
  B: ["##.", "#.#", "##.", "#.#", "##."],
  L: ["#..", "#..", "#..", "#..", "###"],
  O: ["###", "#.#", "#.#", "#.#", "###"],
  C: ["###", "#..", "#..", "#..", "###"],
  K: ["#.#", "#.#", "##.", "#.#", "#.#"],
  G: ["####", "#...", "#.##", "#..#", "####"],
  A: ["###", "#.#", "###", "#.#", "#.#"],
  M: ["#...#", "##.##", "#.#.#", "#...#", "#...#"],
  E: ["###", "#..", "##.", "#..", "###"],
};

const $ = (id) => document.getElementById(id);

export class View {
  constructor() {
    this.shown = {};
    this.board = $("board").getContext("2d");
    this.next = $("next").getContext("2d");
    this.board.canvas.width = COLS * CELL;
    this.board.canvas.height = ROWS * CELL;
    this.next.canvas.width = 4 * CELL;
    this.next.canvas.height = 2 * CELL;
    drawTitle($("title").getContext("2d"));
  }

  draw(app) {
    const inGame = ["playing", "paused", "gameover"].includes(app.screen);
    document.body.dataset.screen = app.screen;
    $("title").hidden = inGame;
    $("game").hidden = !inGame;
    this.html("panel", inGame ? "" : panel(app));
    this.html("overlay", inGame ? overlay(app) : "");
    if (!inGame) return;
    const { game } = app;
    this.html("score", String(game.score));
    this.html("level", String(game.level));
    this.html("lines", String(game.lines));
    this.drawBoard(game, app.screen === "paused");
    this.drawNext(game.next);
  }

  /** Set an element's contents, touching the page only when they change. */
  html(id, html) {
    if (this.shown[id] === html) return;
    this.shown[id] = html;
    $(id).innerHTML = html;
  }

  drawBoard(game, hidden) {
    const ctx = this.board;
    ctx.fillStyle = "#17121f";
    ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);
    if (hidden) return;
    ctx.fillStyle = "#211a2c";
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
    game.board.forEach((row, y) => row.forEach((shape, x) => shape && drawBlock(ctx, shape, x, y)));
    if (game.piece) for (const [x, y] of cellsOf(game.piece)) drawBlock(ctx, game.piece.shape, x, y);
  }

  drawNext(shape) {
    const ctx = this.next;
    ctx.clearRect(0, 0, 4 * CELL, 2 * CELL);
    const cells = cellsOf(startPiece(shape));
    const span = (i) => {
      const values = cells.map((c) => c[i]);
      return [Math.min(...values), Math.max(...values) - Math.min(...values) + 1];
    };
    const [left, width] = span(0);
    const [top, height] = span(1);
    for (const [x, y] of cells) drawBlock(ctx, shape, x - left + (4 - width) / 2, y - top + (2 - height) / 2);
  }
}

function drawBlock(ctx, shape, x, y, size = CELL) {
  const edge = size / 10;
  const [px, py] = [x * size, y * size];
  ctx.fillStyle = COLORS[shape];
  ctx.fillRect(px + 1, py + 1, size - 2, size - 2);
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.fillRect(px + 1, py + 1, size - 2, edge);
  ctx.fillRect(px + 1, py + 1, edge, size - 2);
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.fillRect(px + 1, py + size - 1 - edge, size - 2, edge);
  ctx.fillRect(px + size - 1 - edge, py + 1, edge, size - 2);
}

function drawTitle(ctx) {
  const size = 14;
  const rows = ["BLOCK", "GAME"];
  const widthOf = (word) => [...word].reduce((w, c) => w + LETTERS[c][0].length + 1, -1);
  const width = Math.max(...rows.map(widthOf));
  ctx.canvas.width = width * size;
  ctx.canvas.height = 11 * size;
  const shapes = Object.keys(COLORS);
  let color = 0;
  rows.forEach((word, r) => {
    let left = (width - widthOf(word)) / 2;
    for (const c of word) {
      const shape = shapes[color++ % shapes.length];
      LETTERS[c].forEach((line, y) =>
        [...line].forEach((dot, x) => dot === "#" && drawBlock(ctx, shape, left + x, r * 6 + y, size)));
      left += LETTERS[c][0].length + 1;
    }
  });
}

const item = (chosen, content) => `<li class="${chosen ? "chosen" : ""}">${content}</li>`;
const hint = (text) => `<p class="hint">${text}</p>`;

function panel(app) {
  switch (app.screen) {
    case "menu":
      return `<ul class="menu">${MENU.map((name, i) => item(i === app.menuIndex, name)).join("")}</ul>`
        + hint("↑ ↓ choose &nbsp; Enter select");
    case "options":
      return `<h1>Options</h1><ul class="options">${OPTIONS.map(({ key, label }, i) => {
        const value = app.options[key];
        const text = typeof value === "boolean" ? (value ? "On" : "Off") : value;
        return item(i === app.optionIndex, `<span>${label}</span> <b>◂ ${text} ▸</b>`);
      }).join("")}</ul>` + hint("↑ ↓ choose &nbsp; ← → change &nbsp; Esc back");
    case "scores":
      return `<h1>High Scores</h1>${scoreTable(app)}`
        + (app.saveFailed ? `<p class="warning">The scores could not be saved to scores.txt.</p>` : "")
        + hint("Enter or Esc for the menu");
    default:
      return `<p>Thanks for playing!</p>`;
  }
}

function scoreTable({ scores, newEntry }) {
  const rows = Array.from({ length: MAX_SCORES }, (_, i) => {
    const e = scores[i];
    const cells = e ? [e.initials, e.score, e.level] : ["---", "-", "-"];
    return `<tr class="${e && e === newEntry ? "new" : ""}">${[i + 1, ...cells].map((c) => `<td>${c}</td>`).join("")}</tr>`;
  });
  return `<table><thead><tr><th></th><th>Name</th><th>Score</th><th>Level</th></tr></thead>`
    + `<tbody>${rows.join("")}</tbody></table>`;
}

function overlay(app) {
  if (app.screen === "paused") return `<div><h1>Paused</h1>${hint("Esc or P resume<br>Q quit to menu")}</div>`;
  if (app.screen !== "gameover") return "";
  const entry = app.enteringInitials
    ? `<p>New high score! Your initials:</p><p class="initials">${app.initials.padEnd(3, "_")}</p>`
      + hint("A-Z type &nbsp; Enter confirm")
    : hint("Enter or Esc for the menu");
  return `<div><h1>Game Over</h1><p>Final score <b>${app.game.score}</b></p>${entry}</div>`;
}
