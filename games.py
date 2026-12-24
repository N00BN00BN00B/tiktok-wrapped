"""Random Roblox games and their icons, for the "Games you never made" story.

Asks Roblox's public charts for a list of games. Nothing about you is sent.
"""
import json
import random
import re
import shutil
import unicodedata
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit

CHARTS = "https://apis.roblox.com/explore-api/v1/get-sorts?sessionId=1&device=computer&country=all"
ICONS = "https://thumbnails.roblox.com/v1/games/icons?size=256x256&format=Webp&isCircular=false&universeIds="


def get(url, limit=8_000_000):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=8) as r:
        return r.read(limit)


def tidy(name):
    """'[UPD 2] Berry Avenue 🏠 RP' becomes 'Berry Avenue RP'"""
    s = re.sub(r"\[[^\]]*\]|\([^)]*\)|【[^】]*】", " ", name)
    s = "".join(c for c in s if unicodedata.category(c)[0] in "LNPZ" or c in "+&")
    s = re.sub(r"\s+", " ", s).strip(" -|:!.,")
    return s if 2 <= len(s) <= 32 else ""


def fetch(out, count=60):
    """Saves icons and games.json into `out`. Returns how many it got."""
    out = Path(out)
    try:
        found = {}
        for sort in json.loads(get(CHARTS)).get("sorts", []):
            for g in sort.get("games") or []:
                name = tidy(str(g.get("name", "")))
                if name and g.get("contentMaturity") in ("minimal", "mild"):
                    found[int(g["universeId"])] = name
        pick = random.sample(sorted(found), min(count, len(found)))
        urls = {}
        for i in range(0, len(pick), 50):
            for x in json.loads(get(ICONS + ",".join(map(str, pick[i:i + 50]))))["data"]:
                u = urlsplit(x.get("imageUrl") or "")
                if x.get("state") == "Completed" and u.scheme == "https" and (u.hostname or "").endswith(".rbxcdn.com"):
                    urls[x["targetId"]] = x["imageUrl"]

        def icon(i):
            try:
                b = get(urls[i], 400_000)
                return (found[i], b) if b[:4] == b"RIFF" and b[8:12] == b"WEBP" else None
            except (OSError, KeyError):
                return None

        with ThreadPoolExecutor(8) as pool:
            got = [x for x in pool.map(icon, pick) if x]
        if len(got) < 12:
            return 0
        shutil.rmtree(out / "games", ignore_errors=True)
        (out / "games").mkdir(parents=True)
        for i, (_, b) in enumerate(got):
            (out / "games" / f"{i}.webp").write_bytes(b)
        (out / "games.json").write_text(json.dumps([n for n, _ in got]), encoding="utf-8")
        return len(got)
    except (OSError, ValueError, KeyError, TypeError):
        return 0   # no internet: the site draws its own covers
