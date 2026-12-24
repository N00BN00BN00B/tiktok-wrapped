#!/usr/bin/env python3
"""Your TikTok year, on your own computer.

    python3 wrapped.py                 finds the export in your Downloads
    python3 wrapped.py my_export.zip   uses that file
    python3 wrapped.py --demo          made-up data, to have a look first
"""
import argparse
import functools
import http.server
import sys
import tempfile
import threading
import webbrowser
from pathlib import Path

if sys.version_info < (3, 9):
    sys.exit("This needs Python 3.9 or newer: https://www.python.org/downloads/")

import build
import demo

HERE = Path(__file__).resolve().parent
SITE, DATA = HERE / "site", HERE / "site" / "data"

HOW = """No TikTok export found.

  1. In TikTok, open Settings and privacy > Account > Download your data
  2. Choose all data, and JSON as the file format
  3. When it's ready, download the zip and run this again

Want to see it first?  python3 wrapped.py --demo"""


def newest_export():
    found = [f for d in (HERE, Path.home() / "Downloads") for p in ("TikTok_Data*.zip", "user_data*.json") for f in (d.glob(p) if d.is_dir() else ())]
    return max(found, key=lambda f: f.stat().st_mtime, default=None)


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128
    daemon_threads = True


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml"}

    def send_head(self):
        # your messages are in here, so only answer to this computer's own name
        if self.headers.get("Host", "").rsplit(":", 1)[0] not in ("localhost", "127.0.0.1"):
            return self.send_error(403)
        return super().send_head()

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, *args):
        pass


def serve(port, show):
    for p in range(port, port + 20):
        try:
            server = Server(("127.0.0.1", p), functools.partial(Handler, directory=str(SITE)))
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
    ap.add_argument("--no-open", action="store_true", help="don't open the browser")
    a = ap.parse_args()
    tz = None
    if a.tz:
        import zoneinfo
        try:
            tz = zoneinfo.ZoneInfo(a.tz)
        except Exception:
            sys.exit(f"Unknown time zone: {a.tz}")
    path = Path(a.export).expanduser() if a.export else None if a.demo else newest_export()
    try:
        if a.demo:
            print("Making up a year of scrolling...")
            with tempfile.TemporaryDirectory() as d:
                print(build.build(demo.write(Path(d) / "user_data_tiktok.json", tz), DATA, tz))
        elif path:
            if not path.is_file():
                sys.exit(f"Can't find {path}")
            print(f"Reading {path}")
            print(build.build(path, DATA, tz))
        elif (DATA / "stats.json").exists():
            print("No new export found, using the one from last time.")
        else:
            sys.exit(HOW)
    except build.BadExport as e:
        sys.exit(str(e))
    serve(a.port, not a.no_open)


if __name__ == "__main__":
    main()
