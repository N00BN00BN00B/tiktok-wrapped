#!/usr/bin/env python3
"""Your TikTok year, on your own computer.

    python3 wrapped.py                 opens the site, drop your export on it
    python3 wrapped.py my_export.zip   uses that file
    python3 wrapped.py --demo          made-up data, to have a look first
"""
import argparse
import functools
import http.server
import json
import shutil
import sys
import tempfile
import threading
import traceback
import webbrowser
from datetime import datetime
from pathlib import Path
from urllib.parse import unquote

if sys.version_info < (3, 9):
    sys.exit("This needs Python 3.9 or newer: https://www.python.org/downloads/")

import build
import demo
import games

HERE = Path(__file__).resolve().parent
SITE, DATA = HERE / "site", HERE / "site" / "data"
ROBLOX = DATA / "roblox.json"   # the answer to "do you make Roblox games?", goes when the data does

MAX_UPLOAD = 1_000_000_000
busy = threading.Lock()
made = threading.Event()   # set once this run has built something


def exports():
    """TikTok exports next to this file or in Downloads, newest first. Safari unzips them, so look in folders too."""
    looks = ("TikTok_Data*.zip", "user_data*.json", "TikTok_Data*/user_data*.json")
    found = {f for d in (HERE, Path.home() / "Downloads") if d.is_dir() for p in looks for f in d.glob(p) if f.is_file()}
    return sorted(found, key=lambda f: f.stat().st_mtime, reverse=True)[:3]


def label(f):
    return f.parent.name if f.parent.name.startswith("TikTok_Data") else f.name


def make(path, tz=None, say=lambda step, **facts: None):
    """Builds the site's data in a temporary folder and swaps it in once it all worked."""
    with tempfile.TemporaryDirectory() as d:
        out = Path(d) / "data"
        if path is None:
            path = demo.write(Path(d) / "user_data_tiktok.json", tz)
        summary = build.build(path, out, tz, say)
        if DATA.exists():
            shutil.rmtree(DATA)
        shutil.move(str(out), str(DATA))
        made.set()
    return summary


def answer(dev, offline=False):
    """Saves whether they make Roblox games. Icons are only fetched for people who do."""
    shutil.rmtree(DATA / "games", ignore_errors=True)
    got = games.fetch(DATA) if dev and not offline else 0
    ROBLOX.write_text(json.dumps({"dev": dev, "icons": got}))
    return got


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128
    daemon_threads = True

    def handle_error(self, request, client_address):
        if not isinstance(sys.exc_info()[1], ConnectionError):   # a reloaded tab hangs up mid file, that's fine
            super().handle_error(request, client_address)


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml"}

    def __init__(self, *args, tz=None, offline=False, **kw):
        self.tz, self.offline = tz, offline
        super().__init__(*args, **kw)

    def local(self):
        # your messages are in here, so only answer to this computer's own name
        return self.headers.get("Host", "").rsplit(":", 1)[0] in ("localhost", "127.0.0.1")

    def send_head(self):
        if not self.local():
            return self.send_error(403)
        return super().send_head()

    def do_GET(self):
        if self.path != "/state" or not self.local():
            return super().do_GET()
        files = [{"name": label(f), "size": f.stat().st_size, "day": datetime.fromtimestamp(f.stat().st_mtime).strftime("%Y-%m-%d")} for f in exports()]
        self.reply({"ready": made.is_set(), "last": (DATA / "stats.json").exists(), "asked": ROBLOX.exists(), "found": files})

    def reply(self, facts):
        body = json.dumps(facts).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        """/load takes a dropped file, /use one we found, /demo makes data up. They answer with one line of JSON per check.
        /roblox takes yes or no and answers with how many game icons it got."""
        # another website open in the same browser must not be able to call this
        if not self.local() or self.headers.get("Origin") != f"http://{self.headers['Host']}":
            return self.send_error(403)
        try:
            size = int(self.headers.get("Content-Length", ""))
        except ValueError:
            return self.send_error(411)
        if self.path not in ("/load", "/use", "/demo", "/roblox"):
            return self.send_error(404)
        if not 0 <= size <= (MAX_UPLOAD if self.path == "/load" else 4096):
            return self.send_error(413)
        if self.path == "/roblox":
            dev = self.rfile.read(size) == b"yes"
            if not (DATA / "stats.json").exists():
                return self.send_error(409)
            with busy:
                return self.reply({"n": answer(dev, self.offline)})
        with tempfile.TemporaryDirectory() as d:
            path = None
            if self.path == "/load":
                path = Path(d) / (Path(unquote(self.headers.get("X-Name", ""))).name[-80:].replace("\0", "") or "file")
                with path.open("wb") as f:
                    while size > 0 and (part := self.rfile.read(min(size, 1 << 20))):
                        f.write(part)
                        size -= len(part)
            elif self.path == "/use":
                name = self.rfile.read(size).decode("utf-8", "replace")
                path = next((f for f in exports() if label(f) == name), None)
                if not path:
                    return self.send_error(404)
            self.send_response(200)
            self.send_header("Content-Type", "application/x-ndjson")
            self.end_headers()

            def say(step, **facts):
                self.wfile.write(json.dumps({"step": step, **facts}).encode() + b"\n")

            if not busy.acquire(blocking=False):
                return say("error", kind="busy", text="It's already reading a file. Give it a few seconds.")
            try:
                print(make(path, self.tz, say), flush=True)
                say("done")
            except build.BadExport as e:
                say("error", kind=e.kind, text=str(e))
            except (BrokenPipeError, ConnectionError):
                pass
            except Exception as e:
                traceback.print_exc()
                say("error", kind="odd", text=f"Something in that file broke the reader ({type(e).__name__}).\nThe details are in the terminal window.")
            finally:
                busy.release()

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, *args):
        pass


def serve(port, show, tz, offline):
    for p in range(port, port + 20):
        try:
            server = Server(("127.0.0.1", p), functools.partial(Handler, directory=str(SITE), tz=tz, offline=offline))
            break
        except OSError:
            continue
    else:
        sys.exit(f"Ports {port} to {port + 19} are all busy. Try --port 9000")
    url = f"http://localhost:{p}"
    print(f"\n  {url}\n\nLeave this window open. Ctrl+C stops it.", flush=True)
    if show:
        threading.Timer(.5, webbrowser.open, [url]).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("export", nargs="?", help="the zip from TikTok, or the .json inside it")
    ap.add_argument("--demo", action="store_true", help="use made-up data")
    ap.add_argument("--tz", help="time zone, like Europe/Paris (default: this computer's)")
    ap.add_argument("--port", type=int, default=8794)
    ap.add_argument("--offline", action="store_true", help="don't fetch Roblox game icons")
    ap.add_argument("--no-open", action="store_true", help="don't open the browser")
    a = ap.parse_args()
    tz = None
    if a.tz:
        import zoneinfo
        try:
            tz = zoneinfo.ZoneInfo(a.tz)
        except Exception:
            sys.exit(f"Unknown time zone: {a.tz}")
    if a.export or a.demo:   # otherwise the start screen in the browser asks for the file
        path = Path(a.export).expanduser() if a.export else None
        if path and not path.is_file():
            sys.exit(f"Can't find {path}")
        print(f"Reading {path}" if path else "Making up a year of scrolling...", flush=True)
        try:
            print(make(path, tz))
        except build.BadExport as e:
            sys.exit(str(e))
    serve(a.port, not a.no_open, tz, a.offline)


if __name__ == "__main__":
    main()
