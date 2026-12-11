from behave import given, step, then, when

ROWS, COLS = 20, 10


def check(actual, expected):
    assert actual == expected, f"expected {expected!r}, got {actual!r}"


def ensure_started(context):
    if context.player.process is None:
        context.player.start()


# --- Setting up ---

@given("the game has been opened")
def _(context):
    ensure_started(context)


@given("a new game")
def _(context):
    ensure_started(context)
    context.player.press("Enter")
    check(context.player.run("return app.screen"), "playing")


@given("a new game at level {level:d}")
def _(context, level):
    ensure_started(context)
    context.player.run("app.options.startLevel = arguments[0]", level)
    context.player.press("Enter")


@given("the pieces are {shapes}")
def _(context, shapes):
    """The first becomes the falling piece; the rest follow it."""
    context.player.run("""
        const shapes = arguments[0];
        game.queue = [...shapes, ...game.queue];
        game.spawn();
        draw();""", shapes.split())


@given("the stack is")
def _(context):
    """Rows are aligned with the floor."""
    rows = context.text.split()
    context.player.run("""
        const rows = arguments[0];
        rows.forEach((row, i) => [...row].forEach((c, x) => {
            game.board[20 - rows.length + i][x] = c === "." ? null : "O";
        }));
        draw();""", rows)


@given("column {x:d} is filled up to row {top:d}")
def _(context, x, top):
    context.player.run("for (let y = arguments[1]; y < 20; y++) game.board[y][arguments[0]] = 'O'; draw()", x, top)


@given("{lines:d} lines have been cleared")
def _(context, lines):
    context.player.run("game.lines = arguments[0]; draw()", lines)


@given("the score is {score:d}")
def _(context, score):
    context.player.run("game.score = arguments[0]; draw()", score)


@given("scores.txt contains")
def _(context):
    context.player.scores_file.write_text(context.text + "\n")


@given("there is no scores.txt")
def _(context):
    assert not context.player.scores_file.exists()


# --- Doing things ---

@step("I press {keys}")
def _(context, keys):
    """"Left, Left" presses several; "Left x3" repeats."""
    for part in keys.split(", "):
        key, _, count = part.partition(" x")
        context.player.press(*[key] * int(count or 1))


@step("I hold {key}")
def _(context, key):
    context.player.hold(key)


@when("I let go of {key}")
def _(context, key):
    context.player.release(key)


@step("{ms:d} ms pass")
def _(context, ms):
    context.player.wait(ms)


@step("the stack reaches the top")
def _(context):
    """Fill everything but the outer columns, then lock a piece in the last one."""
    context.player.run("""
        game.board.forEach((row) => row.forEach((_, x) => { row[x] = x > 0 && x < 9 ? "O" : null; }));
        for (let y = 4; y < 20; y++) game.board[y][9] = "O";
        game.piece = { shape: "I", box: ["..#.", "..#.", "..#.", "..#."], x: 7, y: 0 };
        game.tick();
        advance(0);""")


@when("I deal {count:d} pieces")
def _(context, count):
    context.dealt = context.player.run("""
        return Array.from({ length: arguments[0] }, () => {
            game.board.forEach((row) => row.fill(null));
            const { shape } = game.piece;
            game.spawn();
            return shape;
        });""", count)


# --- Checking ---

@then("the falling piece is at")
def _(context):
    """The cells as column,row, counted from 0 at the top left."""
    cells = context.player.run("""
        const { box, x, y } = game.piece;
        return box.flatMap((row, dy) => [...row].flatMap((c, dx) => c === "#" ? [`${x + dx},${y + dy}`] : []));""")
    check(sorted(cells), sorted(context.text.split()))


@then("the falling piece is {shape}")
def _(context, shape):
    check(context.player.run("return game.piece.shape"), shape)


@then("the next piece shown is {shape}")
def _(context, shape):
    check(context.player.run("return game.next"), shape)


@then("the bottom of the play area is")
def _(context):
    rows = context.text.split()
    board = context.player.run("return game.board.map(row => row.map(c => c ? 'x' : '.').join(''))")
    check(board[ROWS - len(rows):], rows)


@then("the play area is empty apart from the falling piece")
def _(context):
    check(context.player.run("return game.board.map(row => row.join('')).join('')"), "")
    check(context.player.run("return [game.board.length, game.board[0].length]"), [ROWS, COLS])


@then("every {size:d} pieces dealt contain each shape once")
def _(context, size):
    for i in range(0, len(context.dealt), size):
        check("".join(sorted(context.dealt[i:i + size])), "IJLOSTZ")


@then("the {name} shown is {value:d}")
def _(context, name, value):
    check(context.player.shown(f"#{name}"), str(value))


@then("I am on the {screen} screen")
def _(context, screen):
    check(context.player.firefox.run("return document.body.dataset.screen"), screen.replace(" ", ""))


@then("the choices are {items}")
def _(context, items):
    check(context.player.shown("#panel ul").split("\n"), items.split(", "))


@then('I see "{text}"')
def _(context, text):
    visible = " ".join(context.player.shown("body").split()).lower()
    assert text.lower() in visible, f"{text!r} is not in {visible!r}"


@then("the play area is hidden")
def _(context):
    check(play_area_colours(context), 1)


@then("the play area can be seen")
def _(context):
    assert play_area_colours(context) > 1


def play_area_colours(context):
    return context.player.run("""
        const { width, height } = document.querySelector("#board");
        const data = document.querySelector("#board").getContext("2d").getImageData(0, 0, width, height).data;
        return new Set(new Uint32Array(data.buffer)).size;""")


@then("the {name} option is {value}")
def _(context, name, value):
    lines = [" ".join(line.split()) for line in
             context.player.run("return [...document.querySelectorAll('#panel li')].map(li => li.textContent)")]
    assert f"{name} ◂ {value} ▸" in lines, lines


@then("the high scores are")
def _(context):
    rows = context.player.run("""
        return [...document.querySelectorAll("tbody tr")]
            .map(tr => [...tr.cells].slice(1).map(td => td.textContent).join(" "))
            .filter(row => !row.startsWith("---"));""")
    check(rows, [line.strip() for line in context.text.splitlines()])


@then("there are no high scores")
def _(context):
    check(context.player.run("return document.querySelectorAll('tbody tr').length"), 10)
    check(context.player.run("return app.scores.length"), 0)


@then('"{row}" is highlighted')
def _(context, row):
    check(context.player.run("return [...document.querySelectorAll('tr.new')].map(tr => "
                             "[...tr.cells].slice(1).map(td => td.textContent).join(' '))"), [row])


@then("scores.txt becomes")
def _(context):
    file = context.player.scores_file
    context.player.eventually(lambda: file.exists() and file.read_text() == context.text + "\n")


@then("the {theme} music is playing")
def _(context, theme):
    check(context.player.run("return [audio.theme, audio.paused]"), [theme, False])


@then("the music is paused")
def _(context):
    check(context.player.run("return audio.paused"), True)


@then("no music is playing")
def _(context):
    check(context.player.run("return audio.theme"), None)


@then("the music loudness is {percent:d}%")
def _(context, percent):
    check(round(context.player.run("return audio.musicGain.gain.value") * 100), percent)


@then("the sounds played are {names}")
def _(context, names):
    check(context.player.run("return effects"), names.split(", "))


@then("the game shuts down")
def _(context):
    context.player.process.wait(timeout=5)
