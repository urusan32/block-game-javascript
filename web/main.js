import { App } from "./app.js";
import { Audio } from "./audio.js";
import { formatScores, parseScores } from "./scores.js";
import { View } from "./view.js";

const MAX_FRAME_MS = 250; // after a stall, e.g. a hidden tab, don't play out the lost time

async function loadScores() {
  try {
    const response = await fetch("/scores");
    return response.ok ? parseScores(await response.text()) : [];
  } catch {
    return [];
  }
}

async function saveScores(scores) {
  try {
    return (await fetch("/scores", { method: "PUT", body: formatScores(scores) })).ok;
  } catch {
    return false;
  }
}

function exit() {
  fetch("/exit", { method: "PUT" }).catch(() => {});
}

const audio = new Audio();
const app = new App({ audio, scores: await loadScores(), saveScores, exit });
const view = new View();

const normalKey = (event) => (event.key.length === 1 ? event.key.toUpperCase() : event.key);

addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.altKey || event.metaKey) return;
  audio.wake();
  if (app.keyDown(normalKey(event), event.repeat)) event.preventDefault();
  view.draw(app);
});
addEventListener("keyup", (event) => app.keyUp(normalKey(event)));
addEventListener("blur", () => app.releaseAll());

if (new URLSearchParams(location.search).has("test")) {
  // The feature tests move the clock themselves; see features/environment.py.
  const effects = [];
  const playEffect = audio.effect.bind(audio);
  audio.effect = (name) => (effects.push(name), playEffect(name));
  window.blockGame = {
    app,
    audio,
    effects,
    draw: () => view.draw(app),
    advance: (ms) => (app.update(ms), view.draw(app)),
  };
  view.draw(app);
} else {
  let last = performance.now();
  const frame = (now) => {
    app.update(Math.min(Math.max(now - last, 0), MAX_FRAME_MS));
    last = now;
    view.draw(app);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
