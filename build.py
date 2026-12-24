"""Turns a TikTok data export into the files the site reads. Run wrapped.py, not this."""
import bisect
import collections as C
import json
import re
import shutil
import statistics as st
import struct
import zipfile
from datetime import datetime, timedelta, timezone
from pathlib import Path

TIKTOK_APP_ID = "835599320"  # App Store id TikTok logs its own launches under
SESSION_GAP = 300            # 5 quiet minutes ends a sitting
LEAVE_GRACE = 15             # seconds credited when the app was left mid video
THUMB_CM = 6.0               # thumb travel per swipe, from WhistleOut's test
SCREEN_CM = 14.1             # height of a 6.1 inch phone screen, one swipe = one screen
MAX_JSON = 2_000_000_000
YEAR = 365                   # stories cover the last 365 days, tables cover everything
LINKED = re.compile(r"^https?://\S*tiktok\S*/video/", re.I)
PICTO = "[\U0001F300-\U0001FAFF\u2600-\u27BF\u2B50\u2B55\u2B1B\u2B1C\u231A\u231B\u23E9-\u23FA\u203C\u2049]"
TONE = "[\uFE0F\U0001F3FB-\U0001F3FF]"
EMOJI = re.compile(f"[\U0001F1E6-\U0001F1FF]{{2}}|{PICTO}{TONE}*(?:\u200D{PICTO}{TONE}*)*")
STOP = set("about after also and are because been best but can come does doing dont explained find for from full get good guide "
           "have help here how into just know like look looking make makes making more most much need not only over people really "
           "should some song songs than that the their them then there these they thing things this those tiktok trend tutorial "
           "using very video videos want what when where which while will with would you your".split())


class BadExport(Exception):
    """Something about the file we can explain to the person who ran this."""

    def __init__(self, text, kind="other"):
        super().__init__(text)
        self.kind = kind   # the start screen picks its headline from this


def load(path):
    path = Path(path)
    try:
        if zipfile.is_zipfile(path):
            with zipfile.ZipFile(path) as z:
                names = [i for i in z.infolist() if i.filename.lower().endswith(".json")]
                if not names and any(i.filename.lower().endswith(".txt") for i in z.infolist()):
                    raise BadExport("That's the TXT version, and only the JSON one can be read.\nAsk TikTok for your data again and pick JSON as the file format.", "txt")
                if not names:
                    raise BadExport("There's no TikTok data in that zip.")
                biggest = max(names, key=lambda i: i.file_size)
                if biggest.file_size > MAX_JSON:
                    raise BadExport("The file inside that zip is far bigger than a TikTok export gets.")
                data = json.loads(z.read(biggest))
        else:
            data = json.loads(path.read_text(encoding="utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError, zipfile.BadZipFile, RecursionError):
        raise BadExport(f"{path.name} isn't a TikTok JSON export.") from None
    if not isinstance(data, dict):
        raise BadExport(f"{path.name} isn't a TikTok JSON export.")
    return data


class Export:
    """TikTok moves sections around between versions, so look things up by name, wherever they are."""

    def __init__(self, data):
        self.data, self.used = data, set()

    def _walk(self, node):
        if isinstance(node, dict):
            yield node
            for v in node.values():
                yield from self._walk(v)

    def find(self, *paths):
        for path in paths:
            for node in self._walk(self.data):
                for name in path:
                    node = next((v for k, v in node.items() if k.lower() == name.lower()), None) if isinstance(node, dict) else None
                if node:
                    self.used.add(id(node))
                    return node
        return None

    def rows(self, *paths):
        x = self.find(*paths)
        return [r for r in x if isinstance(r, dict)] if isinstance(x, list) else []

    def rest(self, node=None, path=()):
        """Every list nothing else asked for."""
        node = self.data if node is None else node
        if isinstance(node, dict):
            for k, v in node.items():
                yield from self.rest(v, path + (k,)) if v else ()
        elif isinstance(node, list) and id(node) not in self.used and any(isinstance(r, dict) for r in node):
            yield path, [r for r in node if isinstance(r, dict)]


def get(row, *names):
    for name in names:
        for key in (name, name.lower()):
            if row.get(key) not in (None, "", "N/A"):
                return str(row[key]).strip()
    return ""


def ts(s):
    """Export times are UTC. 1969 is TikTok's way of saying it lost the date."""
    try:
        t = datetime.strptime(str(s)[:19], "%Y-%m-%d %H:%M:%S").replace(tzinfo=timezone.utc)
    except ValueError:
        return None
    return int(t.timestamp()) if t.year > 2000 else None


def vid(link):
    m = re.search(r"/(\d{10,19})", link or "")
    return m.group(1) if m else "0"


def emojis(text):
    """Every emoji in a message. Skin tones count as the same one."""
    for e in EMOJI.findall(text):
        e = re.sub(TONE, "", e)
        if e:
            yield e if ord(e[0]) > 0xFFFF else e + "\uFE0F"   # without it the old ones come out black and white


def flat(o, p=""):
    if isinstance(o, dict):
        for k, v in o.items():
            yield from flat(v, f"{p} / {k}" if p else k)
    elif isinstance(o, list):
        for v in o or [""]:
            yield from flat(v, p)
    else:
        yield [p, "empty" if o in (None, "") else str(o)]


def pick_comment(comments):
    """The comment that gets a whole screen: short, and the shoutier the better."""
    def score(c):
        words = c["text"].split()
        return sum(w.isupper() and len(w) > 2 for w in words) * 3 + c["text"].count("!") + min(len(words), 7) / 2
    ok = [c for c in comments if 6 <= len(c["text"]) <= 64 and "http" not in c["text"] and not c["text"].startswith("@")]
    return max(ok, key=score) if ok else None


def build(path, out, tz=None, say=lambda step, **facts: None):
    x = Export(load(path))
    loc = lambda t: datetime.fromtimestamp(t, tz)
    iso = lambda t: loc(t).strftime("%Y-%m-%d %H:%M:%S") if t else ""
    when = lambda r, *names: ts(get(r, *(names or ("Date",))))

    # ---------- watch history -> one entry per video change ----------
    raw = x.rows(("Watch History", "VideoList"), ("Video Browsing History", "VideoList"))
    seen = sorted({(when(v), vid(get(v, "Link"))) for v in raw if when(v)})
    if not raw and not x.find(("Profile And Settings",), ("Profile",), ("Your Activity",), ("Activity",)):
        raise BadExport("That's a JSON file, but it isn't from TikTok.")
    say("json")
    if len(seen) < 50:
        raise BadExport("There's hardly any watch history in that file, so there's nothing to show.\nWhen you ask TikTok for your data, choose all data.", "empty")
    cutoff = loc(seen[-1][0]).date() - timedelta(YEAR - 1)
    second = C.defaultdict(list)
    for t, i in seen:
        if loc(t).date() >= cutoff:
            second[t].append(i)
    views, prev = [], None
    for t in sorted(second):
        ids = second[t]
        if prev in ids:
            ids = [prev] + [i for i in ids if i != prev]
        for i in ids:
            # the log often writes the same video twice in a row, start and end
            if views and views[-1][1] == i and t - views[-1][2] <= SESSION_GAP:
                views[-1][2] = t
            else:
                views.append([t, i, t])
            prev = i
    T = [v[0] for v in views]
    say("videos", n=len(views), first=loc(T[0]).strftime("%Y-%m-%d"), last=loc(T[-1]).strftime("%Y-%m-%d"))

    logins = [(when(r), r) for r in x.rows(("Login History", "LoginHistoryList"))]
    off = x.rows(("Off TikTok Activity", "OffTikTokActivityDataList"))
    launches = sorted({when(r, "TimeStamp") for r in off if get(r, "Source") == TIKTOK_APP_ID and get(r, "Event") == "LaunchAPP"} - {None})
    opens = sorted(set(launches) | {t for t, _ in logins if t})

    def credit(limit):
        """Seconds spent on each video. Time between leaving and reopening the app is not counted."""
        secs, breaks = [], []
        for a, b in zip(T, T[1:]):
            g = b - a
            if g > limit:
                secs.append(None)
                breaks.append(True)
                continue
            i, j = bisect.bisect_right(opens, a + 1), bisect.bisect_left(opens, b)
            if g > 20 and i < j:
                g = min(opens[i] - a, LEAVE_GRACE) + (b - opens[j - 1])
            secs.append(g)
            breaks.append(False)
        secs.append(None)
        breaks.append(True)
        known = [s for s in secs if s is not None]
        typical = st.mean(known) if known else 0
        return [typical if s is None else s for s in secs], breaks

    secs, breaks = credit(SESSION_GAP)
    low, high = sum(credit(120)[0]), sum(credit(600)[0])
    swipes = breaks.count(False)
    if not swipes:
        raise BadExport("That watch history has no two videos close together, so there's nothing to time.")

    day0, dayN = loc(T[0]).date(), loc(T[-1]).date()
    span = (dayN - day0).days + 1
    days = [day0 + timedelta(i) for i in range(span)]
    dv, ds, dsw, hour_s = [0] * span, [0.0] * span, [0] * span, [0.0] * 24
    wh = [[0.0] * 24 for _ in range(7)]
    plot = bytearray()
    for k, v in enumerate(views):
        l = loc(v[0])
        n = (l.date() - day0).days
        dv[n] += 1
        ds[n] += secs[k]
        dsw[n] += not breaks[k]
        hour_s[l.hour] += secs[k]
        wh[l.weekday()][l.hour] += secs[k]
        plot += struct.pack("<I", n * 86400 + l.hour * 3600 + l.minute * 60 + l.second)

    # ---------- sittings and habits ----------
    sit, start = [], 0
    for k, b in enumerate(breaks):
        if b:
            sit.append((sum(secs[start:k + 1]), T[start], T[k], k - start + 1))
            start = k + 1
    longest = max(sit)
    first, last = {}, {}
    for v in views:
        l = loc(v[0]) - timedelta(hours=5)  # a night out until 3 belongs to the day before
        first.setdefault(l.date(), l.hour * 60 + l.minute)
        last[l.date()] = l.hour * 60 + l.minute
    clock = lambda m: f"{int((m // 60 + 5) % 24):02d}:{int(m % 60):02d}"

    def busiest(window):
        best, j = (0, 0), 0
        for i in range(len(T)):
            while T[i] - T[j] >= window:
                j += 1
            best = max(best, (i - j + 1, T[j]))
        return {"n": best[0], "at": iso(best[1])}

    # ---------- attention ----------
    inside = [s for s, b in zip(secs, breaks) if not b]
    dwell, lo = [], -1
    for edge, name in [(1, "1s or less"), (3, "2-3s"), (5, "4-5s"), (10, "6-10s"), (20, "11-20s"), (30, "21-30s"), (60, "31-60s"), (300, "1-5 min")]:
        dwell.append({"label": name, "n": sum(lo < s <= edge for s in inside)})
        lo = edge
    sprint, cur = (0, T[0]), (0, T[0])
    for k, (s, b) in enumerate(zip(secs, breaks)):
        cur = (cur[0] + 1, cur[1] if cur[0] else T[k]) if not b and s <= 3 else (0, T[k])
        sprint = max(sprint, cur, key=lambda c: c[0])
    count, came = C.Counter(v[1] for v in views if v[1] != "0"), C.defaultdict(set)
    for v in views:
        came[v[1]].add(loc(v[0]).date())

    # ---------- the other lists ----------
    dates = lambda rows: sorted(t for t in map(when, rows) if t)
    like_rows, fav_rows = x.rows(("Like List", "ItemFavoriteList")), x.rows(("Favorite Videos", "FavoriteVideoList"))
    repost_rows, share_rows = x.rows(("Reposts", "RepostList")), x.rows(("Share History", "ShareHistoryList"))
    likes, favs, reposts, shares = map(dates, (like_rows, fav_rows, repost_rows, share_rows))
    in_view = lambda ts_: sum(T[0] <= t <= T[-1] for t in ts_)
    searches = [(when(r), get(r, "SearchTerm")) for r in x.rows(("Searches", "SearchList"), ("Search History", "SearchList"))]
    words = C.Counter(w for _, s in searches for w in set(re.findall(r"[^\W\d_]{4,}", s.lower())) - STOP)
    comments = [{"at": iso(when(r)), "text": get(r, "Comment"), "url": get(r, "originalPostUrl", "Url")}
                for r in x.rows(("Comments", "CommentsList"))]
    comments = [c for c in comments if c["at"]]
    totals = x.find(("Activity Summary", "ActivitySummaryMap")) or {}
    profile = x.find(("Profile Info", "ProfileMap"), ("Profile Information", "ProfileMap")) or {}
    me = get(profile, "userName")

    chats, talk = [], []
    history = x.find(("Direct Messages", "ChatHistory"), ("Chat History", "ChatHistory")) or {}
    for k, msgs in history.items():
        who = k.replace("Chat History with ", "").rstrip(":")
        if not isinstance(msgs, list) or not msgs:
            continue
        x.used.add(id(msgs))
        mine = [m for m in msgs if get(m, "From") == me]
        out_n = sum(bool(LINKED.match(get(m, "Content"))) for m in mine)
        all_n = sum(bool(LINKED.match(get(m, "Content"))) for m in msgs)
        per = C.Counter(loc(t).date() for t in map(when, msgs) if t)
        chats.append({"who": who, "sent": len(mine), "got": len(msgs) - len(mine), "vidsOut": out_n, "vidsIn": all_n - out_n,
                      "days": len(per), "peak": max(per.values(), default=0), "peakAt": max(per, key=per.get).isoformat() if per else ""})
        talk += [(when(m), who, get(m, "From"), get(m, "Content")) for m in msgs]
    chats.sort(key=lambda c: -(c["sent"] + c["got"]))
    for name, msgs in (x.find(("Group Chat", "GroupChat")) or {}).items():
        if isinstance(msgs, list):
            x.used.add(id(msgs))
            talk += [(when(m), "Group chat", get(m, "From"), get(m, "Content")) for m in msgs if isinstance(m, dict)]

    faces = C.Counter(e for _, _, who, text in talk if who == me for e in emojis(text))
    faces.update(e for c in comments for e in emojis(c["text"]))

    months = C.OrderedDict()
    for n, d in enumerate(days):
        m = months.setdefault(d.strftime("%Y-%m"), {"videos": 0, "secs": 0, "days": 0})
        m["videos"] += dv[n]
        m["secs"] += round(ds[n])
        m["days"] += 1

    following, followers = x.rows(("Following", "Following")), x.rows(("Follower", "FansList"))
    live = x.find(("Watch Live History", "WatchLiveMap")) or {}
    ads, shop = x.rows(("Ads Visit History", "AdsVisitHistoryList")), x.rows(("Product Browsing History", "ProductBrowsingHistories"))
    orders = x.find(("Order History", "OrderHistories")) or []
    x.used.discard(id(orders))  # counted here, but the rows still get their own table
    status = x.rows(("Status", "Status List"))
    settings = x.find(("Settings", "SettingsMap")) or {}
    screen = (settings.get("ScreenTime") or [{}])[0] if isinstance(settings.get("ScreenTime"), list) else {}
    brands = C.Counter(s for s in (get(r, "Source") for r in off) if s and not s.isdigit() and not s.lower().startswith("tiktok"))
    net = C.Counter(get(r, "NetworkType").upper().replace("WI-FI", "Wi-Fi") or "unknown" for _, r in logins)
    worst = max(range(span), key=lambda n: dv[n])
    rel = lambda t: (loc(t).date() - day0).days * 86400 + loc(t).hour * 3600 + loc(t).minute * 60 + loc(t).second
    marks = lambda ts_: sorted(rel(t) for t in ts_ if t and T[0] <= t <= T[-1])

    stats = {
        "year": dayN.year, "from": day0.isoformat(), "to": dayN.isoformat(), "span": span, "activeDays": sum(map(bool, dv)),
        "missing": [days[i].isoformat() for i, n in enumerate(dv) if not n],
        "rawRows": len(raw), "views": len(views), "swipes": swipes, "sameSecond": sum(a == b for a, b in zip(T, T[1:])),
        "secs": round(sum(secs)), "secsLow": round(low), "secsHigh": round(high),
        "sittings": len(sit), "longest": {"secs": round(longest[0]), "at": iso(longest[1]), "end": iso(longest[2]), "videos": longest[3]},
        "thumbCm": THUMB_CM, "screenCm": SCREEN_CM,
        "daily": {"videos": dv, "secs": [round(s) for s in ds], "swipes": dsw}, "months": months,
        "hourSecs": [round(s) for s in hour_s], "weekHour": [[round(s) for s in r] for r in wh],
        "worst": {"date": days[worst].isoformat(), "videos": dv[worst], "secs": round(ds[worst])},
        "firstVideo": clock(st.median(first.values())), "lastVideo": clock(st.median(last.values())),
        "lateNights": len({loc(t).date() for t in T if loc(t).hour < 5}),
        "minute": busiest(60), "hourRecord": busiest(3600),
        "dwell": dwell, "medianSecs": round(st.median(inside)), "gone3": sum(s <= 3 for s in inside),
        "sprint": {"n": sprint[0], "at": iso(sprint[1])}, "finished": totals.get("videosWatchedToTheEndSinceAccountRegistration") or 0,
        "replays": [{"id": i, "n": n, "days": len(came[i])} for i, n in count.most_common(10)],
        "likesFrom": iso(likes[0])[:10] if likes else "", "sharesFrom": iso(shares[0])[:10] if shares else "",
        "likes": in_view(likes), "likeViews": len(T) - bisect.bisect_left(T, likes[0]) if likes else 0,
        "favs": in_view(favs), "reposts": in_view(reposts), "shares": in_view(shares),
        "shareViews": len(T) - bisect.bisect_left(T, shares[0]) if shares else 0,
        "shareCopy": sum(get(r, "Method") == "copy" for r in share_rows),
        "searches": len(searches), "uniqueSearches": len({s.lower() for _, s in searches}), "topWords": words.most_common(3),
        "comments": comments, "best": pick_comment([c for c in comments if day0.isoformat() <= c["at"][:10] <= dayN.isoformat()]), "chats": chats,
        "emoji": faces.most_common(12), "emojiAll": sum(faces.values()),
        "opens": len(launches), "openDays": (loc(launches[-1]).date() - loc(launches[0]).date()).days + 1 if launches else 1,
        "network": net, "ips": len({get(r, "IP") for _, r in logins}), "phones": len({get(r, "DeviceModel") for _, r in logins}),
        "systems": len({get(r, "DeviceSystem") for _, r in logins}), "appVersions": len({get(r, "App Version") for r in status} - {""}),
        "following": len(following), "followers": len(followers), "live": len(live), "ads": len(ads), "shop": len(shop), "orders": len(orders),
        "posts": len(x.rows(("Posts", "VideoList"), ("Videos", "VideoList"))), "brands": brands.most_common(14),
        "limit": get(screen, "DailyScreenTimeToggleStatus"),
        "marks": {"liked": marks(likes), "sent": marks(shares), "reposted": marks(reposts), "searched": marks(t for t, _ in searches)},
    }

    # ---------- archive: every row, one file per table ----------
    if out.exists():
        shutil.rmtree(out)
    archive = out / "archive"
    archive.mkdir(parents=True)
    dump = lambda f, o: f.write_text(json.dumps(o, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    index = []

    def table(key, name, cols, rows, private=(), newest=True):
        rows = sorted(rows, key=lambda r: r[0], reverse=True) if newest else list(rows)
        if rows:
            dump(archive / f"{key}.json", rows)
            index.append({"key": key, "name": name, "cols": cols, "n": len(rows), "private": list(private)})

    def simple(key, name, rows, *cols, **kw):
        """cols are (heading, field) pairs after the date."""
        table(key, name, ["When"] + [c for c, _ in cols], [[iso(when(r))] + [get(r, f) for _, f in cols] for r in rows], **kw)

    simple("watched", "Watched", raw, ("Video", "Link"))
    table("searches", "Searches", ["When", "Search"], [[iso(t), s] for t, s in searches], [1])
    table("messages", "Messages", ["When", "Chat", "From", "Message"], [[iso(t), a, b, c] for t, a, b, c in talk], [3])
    simple("likes", "Likes", like_rows, ("Video", "Link"))
    simple("saved", "Saved", fav_rows, ("Video", "Link"))
    simple("shares", "Shares", share_rows, ("What", "SharedContent"), ("How", "Method"), ("Link", "Link"))
    simple("reposts", "Reposts", repost_rows, ("Video", "Link"))
    table("comments", "Comments", ["When", "Comment", "On"], [[c["at"], c["text"] or "(sticker or photo)", c["url"]] for c in comments])
    simple("following", "Following", following, ("Account", "UserName"))
    simple("followers", "Followers", followers, ("Account", "UserName"))
    simple("viewers", "Profile views", x.rows(("ProfileViews", "ProfileViewList")), ("Account", "Username"))
    simple("sessions", "Logins", [r for _, r in logins], ("Phone", "DeviceModel"), ("System", "DeviceSystem"), ("Network", "NetworkType"), ("IP address", "IP"), private=[4])
    table("opens", "App opens and outside data", ["When", "Source", "Event"],
          [[iso(when(r, "TimeStamp")), "TikTok app" if get(r, "Source") == TIKTOK_APP_ID else get(r, "Source"), get(r, "Event")] for r in off])
    table("live", "Live streams", ["When", "Stream"], [[iso(when(v, "WatchTime")), k] for k, v in live.items() if isinstance(v, dict)])
    table("ads", "Ads tapped", ["When", "Ad", "Link"], [[iso(when(r, "CreateTime")), get(r, "AdTitle"), get(r, "AdLink")] for r in ads])
    table("shop", "Shop", ["When", "Shop", "Product"], [[iso(when(r, "browsing_date")), get(r, "shop_name"), get(r, "product_name")] for r in shop])
    table("ai", "Tako AI chat", ["When", "Chat"], [[iso(when(m)), " ".join(v for _, v in flat(m.get("Content")))]
          for c in x.rows(("Tako Chat History", "TakoChatHistoryList")) for m in c.get("Messages") or [] if isinstance(m, dict)], [1])
    if status:
        cols = list(status[0])
        table("devices", "Device records", cols, [[str(r.get(c) or "") for c in cols] for r in status], range(len(cols)), newest=False)
    table("profile", "Profile and settings", ["Field", "Value"], flat({"Profile": profile, "Autofill": x.find(("Autofill",)), "Settings": settings, "Totals": totals}), [1], newest=False)
    # anything else with rows in it, all blurred since we don't know what it is
    for k, (path_, rows) in enumerate(x.rest()):
        if any(p in ("Profile Info", "Settings", "Off TikTok Activity", "Go Live Settings") for p in path_) or "Watch Live History" in path_:
            continue
        cols = list(dict.fromkeys(c for r in rows for c in r))
        name = path_[-2] if len(path_) > 1 else path_[-1]
        table(f"extra{k}", name, cols, [[" ".join(v for _, v in flat(r.get(c))) for c in cols] for r in rows], range(len(cols)), newest=False)

    dump(out / "archive.json", index)
    dump(out / "stats.json", stats)
    # one entry per video, same order in all three
    (out / "plot.bin").write_bytes(plot)
    (out / "secs.bin").write_bytes(struct.pack(f"<{len(secs)}H", *(min(65535, round(s)) for s in secs)))
    (out / "ids.bin").write_bytes(struct.pack(f"<{len(views)}Q", *(int(v[1]) for v in views)))
    return f"{len(views):,} videos, {swipes:,} swipes, {sum(secs) / 3600:.0f} hours, {len(index)} tables"
