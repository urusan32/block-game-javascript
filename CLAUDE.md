# Block Game

An original falling-block puzzle game, in JavaScript, played in Firefox.
`design.txt` is the spec. When a game rule changes, update `design.txt` and the
feature files along with the code. `README.md` is for people: how to install, run and test.

## Working with the user

- Don't install packages. Tell the user what to run (e.g. `sudo apt install ...`).
- Tests are high-level Gherkin scenarios. Add or change scenarios for any rule change.
- Commit only when asked.
- Keep it original: no "Tetris" name and no recognizable existing music or artwork.

## Commands

- `./block-game` - play. Opens a window on the user's desktop; set `MOZ_HEADLESS=1` to avoid that.
- `./block-game --no-browser` - only serve, and print the address
- `behave` - all tests, about 10 seconds. `behave features/audio.feature` runs one file.

## Environment

- There is no Node, npm, geckodriver or Selenium on this machine, so there is no
  JS test runner or linter. Firefox, `cjs` and `behave` are what we have.
- `block-game` is JavaScript for `cjs` (GNOME-style `imports.gi`, not Node or ES
  modules). `web/` is browser ES modules.

## Code map

- `block-game` - launcher: serves `web/`, `GET`/`PUT /scores`, `PUT /exit`, opens Firefox.
  It only serves top-level `web/` files with lower-case names ending in .html, .css or
  .js; widen the regex and `TYPES` in `handle` to add other kinds.
- `web/game.js` - rules of play. No DOM, keyboard or sound; reports through `onEvent`.
- `web/app.js` - screens, and what each key does: key `K` on screen `foo` goes to `fooKey`.
- `web/view.js` - draws everything from the app's state. `web/audio.js` - music and effects.
- `web/scores.js` - the high score list and its text format.
- `web/main.js` - wires it together; real-time loop, or test mode with `?test`.

## Tests

- `features/firefox.py` drives headless Firefox by speaking Marionette over a socket.
- `features/environment.py` runs each scenario on a temporary copy of the game, so the
  user's `scores.txt` is never touched. Keep it that way.
- In test mode (`?test`) the frame loop is off and time only moves by
  `blockGame.advance(ms)` (the "N ms pass" step). Keys are real key events.
  So the tests don't cover the frame loop or the launcher opening Firefox: after
  changing those, run the real thing.
- Steps reach into `app` and `game` fields (`game.board`, `game.queue`, `game.piece`,
  `audio.theme`...). Renaming one means updating `features/steps/steps.py`.
- After a visual change, look at it: Marionette's `WebDriver:TakeScreenshot` works headless.

## Gotchas

- An I piece's box starts one row above the board (`top: -1`). That is what makes the
  "must fall one row before it can stand upright" rule work.
- Changing soft drop or level changes `game.interval` mid-wait. `setSoftDrop` caps the
  time already waited, or one press would cause a burst of ticks.
- `PUT` is deliberate in the launcher: other web sites can't send it without a CORS
  preflight, which we refuse. Don't change it to `POST`, or drop the `Host` check.
