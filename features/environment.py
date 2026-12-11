"""Each scenario runs a copy of the game in a temporary folder, so your own
scores.txt is never touched, in one headless Firefox shared by the whole run."""
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from firefox import Firefox  # noqa: E402

ROOT = Path(__file__).parent.parent
KEYS = {
    "Left": "", "Up": "", "Right": "", "Down": "", "Space": " ",
    "Enter": "", "Esc": "", "Backspace": "",
}
GAME = "const { app, audio, effects, draw, advance } = window.blockGame; const game = app.game;"


class Player:
    """Plays the game: real key presses in, what the page shows out.

    The page is opened in test mode, where game time only moves in `wait`.
    """

    def __init__(self, firefox):
        self.firefox = firefox
        self.folder = Path(tempfile.mkdtemp(prefix="block-game-test-"))
        shutil.copy(ROOT / "block-game", self.folder)
        shutil.copytree(ROOT / "web", self.folder / "web")
        self.scores_file = self.folder / "scores.txt"
        self.process = None

    def start(self):
        self.process = subprocess.Popen([str(self.folder / "block-game"), "--no-browser"],
                                        stdout=subprocess.PIPE, text=True)
        url = self.process.stdout.readline().split()[-1]
        self.firefox.open(url + "?test")
        self.eventually(lambda: self.firefox.run("return !!window.blockGame"))

    def press(self, *keys):
        for key in keys:
            self.firefox.key(KEYS.get(key, key.lower()), "keyDown", "keyUp")

    def hold(self, key):
        self.firefox.key(KEYS[key], "keyDown")

    def release(self, key):
        self.firefox.key(KEYS[key], "keyUp")

    def run(self, script, *args):
        return self.firefox.run(GAME + script, *args)

    def wait(self, ms):
        self.run("advance(arguments[0])", ms)

    def shown(self, selector):
        return self.firefox.run("return document.querySelector(arguments[0])?.innerText ?? ''", selector).strip()

    @staticmethod
    def eventually(check):
        deadline = time.monotonic() + 5
        while not (result := check()):
            assert time.monotonic() < deadline, "timed out"
            time.sleep(0.02)
        return result

    def close(self):
        self.firefox.release_keys()
        self.firefox.open("about:blank")
        if self.process:
            self.process.terminate()
            self.process.wait()
            self.process.stdout.close()
        shutil.rmtree(self.folder)


def before_all(context):
    context.firefox = Firefox()


def after_all(context):
    if hasattr(context, "firefox"):
        context.firefox.close()


def before_scenario(context, scenario):
    context.player = Player(context.firefox)


def after_scenario(context, scenario):
    context.player.close()
