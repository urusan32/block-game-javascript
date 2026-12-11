# Block Game

A falling-block puzzle game with its own chiptune music, written in JavaScript and
played in Firefox. The full rules are in [design.txt](design.txt).

## Installing

There is nothing to build. The game was made on Linux Mint 22 (Cinnamon), which
normally comes with everything needed to play. To make sure, and to add what the
tests need, run:

    sudo apt install firefox cjs gir1.2-soup-3.0 python3-behave

| Package           | Needed for                                              |
|-------------------|---------------------------------------------------------|
| `firefox`         | playing and testing                                     |
| `cjs`             | the launcher (a JavaScript runtime, part of Cinnamon)   |
| `gir1.2-soup-3.0` | the launcher (lets `cjs` act as a local web server)     |
| `python3-behave`  | testing only                                            |

Other systems haven't been tried. In particular, the snap version of Firefox that
comes with Ubuntu may not be able to use the temporary profile the game gives it.

## Playing

From this folder:

    ./block-game

The game opens in a Firefox window of its own, separate from your normal Firefox. To
stop, choose Exit from the menu, close the window, or press Ctrl+C in the terminal.

| Key              | In play                  |
|------------------|--------------------------|
| Left / Right     | move                     |
| Down             | soft drop (hold)         |
| Space            | hard drop                |
| X or Up          | rotate clockwise         |
| Z                | rotate counter-clockwise |
| Esc or P         | pause / resume           |
| Q (while paused) | quit to the menu         |

In menus, use Up / Down to choose, Enter to select and Esc to go back. In Options,
Left / Right change a setting.

Your high scores are kept in `scores.txt`, next to `block-game`. Delete that file to
start the list again.

### If something goes wrong

- **The window doesn't open:** run `./block-game --no-browser` and open the address it
  prints in any Firefox window. Leave the terminal open while you play.
- **No sound:** check Music and Sound effects in Options. If you opened the address
  yourself, press a key first, as Firefox blocks sound until then.

## Testing

From this folder:

    behave

This plays through every scenario in `features/` in a hidden Firefox window, and takes
about 10 seconds. It doesn't touch your `scores.txt`. To run just one file:

    behave features/scoring.feature

## What's where

- `block-game` - the launcher: serves the game, saves scores, opens Firefox
- `web/` - the game itself
  - `game.js` - rules of play
  - `app.js` - screens and keys
  - `view.js`, `style.css`, `index.html` - drawing
  - `audio.js` - music and sound effects
  - `scores.js` - high score list
  - `main.js` - starts it all and keeps time
- `features/` - the tests
