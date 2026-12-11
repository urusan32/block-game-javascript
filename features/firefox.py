"""Drives headless Firefox over Marionette, its built-in remote control, so the
tests need neither Selenium nor geckodriver."""
import json
import shutil
import socket
import subprocess
import tempfile
import time
from pathlib import Path


class Firefox:
    def __init__(self):
        self.profile = Path(tempfile.mkdtemp(prefix="block-game-test-"))
        (self.profile / "user.js").write_text(
            'user_pref("marionette.port", 0);\n'
            'user_pref("media.autoplay.default", 0);\n'
            'user_pref("browser.shell.checkDefaultBrowser", false);\n'
            'user_pref("datareporting.policy.dataSubmissionEnabled", false);\n')
        self.process = subprocess.Popen(
            ["firefox", "--headless", "--no-remote", "--marionette", "--profile", str(self.profile),
             "--width", "760", "--height", "820", "about:blank"],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        self.socket = None
        try:
            self.socket = socket.create_connection(("127.0.0.1", self._port()), timeout=30)
            self.stream = self.socket.makefile("rb")
            self._receive()  # greeting
            self.last_id = 0
            self.command("WebDriver:NewSession")
        except BaseException:
            self.close()
            raise

    def _port(self):
        port_file = self.profile / "MarionetteActivePort"
        deadline = time.monotonic() + 30
        while time.monotonic() < deadline:
            if port_file.exists() and (text := port_file.read_text().strip()):
                return int(text)
            if self.process.poll() is not None:
                break
            time.sleep(0.05)
        raise RuntimeError("Firefox did not start")

    def _receive(self):
        length = b""
        while (char := self.stream.read(1)) != b":":
            if not char:
                raise RuntimeError("Firefox closed the connection")
            length += char
        return json.loads(self.stream.read(int(length)))

    def command(self, name, **params):
        self.last_id += 1
        data = json.dumps([0, self.last_id, name, params]).encode()
        self.socket.sendall(b"%d:%s" % (len(data), data))
        _, _, error, result = self._receive()
        if error:
            raise RuntimeError(f"{name}: {error['message']}")
        return result

    def open(self, url):
        self.command("WebDriver:Navigate", url=url)

    def run(self, script, *args):
        return self.command("WebDriver:ExecuteScript", script=script, args=list(args), sandbox=None)["value"]

    def key(self, value, *kinds):
        """Send real key events; kinds are "keyDown" and/or "keyUp"."""
        actions = [{"type": kind, "value": value} for kind in kinds]
        self.command("WebDriver:PerformActions", actions=[{"type": "key", "id": "keyboard", "actions": actions}])

    def release_keys(self):
        self.command("WebDriver:ReleaseActions")

    def close(self):
        if self.socket:
            self.socket.close()
        self.process.terminate()
        self.process.wait()
        shutil.rmtree(self.profile, ignore_errors=True)
