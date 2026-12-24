"""Makes up a TikTok export with nobody's real data in it. Same seed, same year, every time."""
import json
import random
from datetime import datetime, timedelta, timezone

ME = "demo.you"
FRIENDS = [("demo.mochi", .9, 1.0), ("demo.pixel", .8, .45), ("demo.noodle", .5, .7), ("demo.biscuit", .3, .5), ("demo.waffle", .3, .15), ("demo.pickle", .1, .2), ("demo.toast", .06, .02)]
SEARCHES = """how to fold a fitted sheet|ramen recipe easy|spicy ramen recipe|best ramen near me|ramen egg timing|midnight ramen|cat falls off sofa
capybara in a bath|capybara eating melon|capybara sound|tiny house tour|why do cats stare at walls|how to whistle loudly|frog wearing a hat
is cereal a soup|penguin slips on ice|learn guitar in ten days|how long do snails sleep|world record domino run|sourdough starter died
satisfying carpet cleaning|how to parallel park|dog barks in time to music|moving to the moon|ramen in a coffee machine|paper plane that never lands
duck crossing the road|what is inside a golf ball|glass blowing fail|can fish hear me""".replace("\n", "|").split("|")
COMMENTS = ["this is the BEST thing I have seen all week", "why am I crying at a dishwasher", "part 2 please", "my cat does this too", "I have been here for 3 hours",
            "ok but who taught the duck", "saving this and never opening it again", "the frog knows", "I was supposed to be asleep", "WAIT go back", "sending this to everyone I know"]
LINES = ["haha", "look at this", "this is so us", "no way", "I'm crying", "watch until the end", "why is this you", "ok goodnight"]
FACES = ["\U0001F62D", "\U0001F602", "\U0001F480", "\U0001F440", "\u2764\uFE0F", "\U0001F525"]
APPS = [("Demo Music", 60), ("Demo Pizza", 22), ("Demo Shoes", 14), ("Demo Games", 9), ("Demo Travel", 4), ("Demo Bank", 2)]


def write(path, tz=None):
    r = random.Random(7)
    utc = lambda t: (t.replace(tzinfo=tz) if tz else t).astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    vid = lambda: r.randrange(7_400_000_000_000_000_000, 7_600_000_000_000_000_000)
    link = lambda i: f"https://www.tiktokv.com/share/video/{i}/"
    day0, span = datetime(2026, 5, 11), 224
    watched, logins, opens, likes, saves, shares, reposts, searches = ([] for _ in range(8))
    favourites = [vid() for _ in range(12)]
    # (hour, spread, chance, minutes)
    slots = [(8, .5, .85, 14), (10.5, .8, .4, 9), (13, .6, .7, 13), (16.5, .9, .6, 12), (19, .9, .65, 17), (22.3, .8, .9, 32)]
    for d in range(span):
        day, weekend = day0 + timedelta(d), (day0 + timedelta(d)).weekday() > 4
        if d == 97:
            continue  # the one day off
        mood = r.uniform(.45, 1.35) * (1.35 if weekend else 1) * (1.5 if 60 < d < 100 else 1) * (1.8 if d in (41, 166) else 1)
        free = day
        opens += [day + timedelta(hours=r.uniform(8, 23)) for _ in range(r.randrange(14, 32))]  # quick looks
        for h, spread, chance, mins in slots:
            if r.random() > chance * (1.1 if weekend else 1):
                continue
            t = max(free, day + timedelta(hours=r.gauss(h + (1.2 if weekend else 0), spread)))
            end = t + timedelta(minutes=mins * mood * r.uniform(.5, 1.7) + (150 if d == 166 and h > 22 else 0))
            opens.append(t)
            logins.append(t)
            patience = r.uniform(1.5, 2.3)
            while t < end:
                i = r.choice(favourites) if r.random() < .004 else vid()
                watched.append((t, i))
                x = r.random()
                if x < .035:
                    likes.append((t, i))
                elif x < .055:
                    shares.append((t, i))
                elif x < .063:
                    reposts.append((t, i))
                elif x < .068:
                    saves.append((t, i))
                elif x < .076:
                    searches.append((t, r.choice(SEARCHES)))
                t += timedelta(seconds=max(1, min(280, r.lognormvariate(patience, 1.15))))
            free = t + timedelta(minutes=8)
    chats, chat = {}, random.Random(8)
    for who, out, back in FRIENDS:
        msgs = []
        for t, i in shares:
            for name, chance in ((ME, out * .5), (who, back * .45)):
                if r.random() < chance:
                    msgs.append({"Date": utc(t), "From": name, "Content": link(i) if r.random() < .8 else r.choice(["haha", "look at this", "us", "no way"])})
        for _ in range(int(320 * (out + back))):
            t = day0 + timedelta(days=chat.randrange(span), hours=chat.gauss(19, 3))
            msgs.append({"Date": utc(t), "From": chat.choice([ME, who]), "Content": chat.choice(LINES) + " " + "".join(chat.choices(FACES, (9, 4, 3, 2, 2, 1))) * chat.randrange(3)})
        chats[f"Chat History with {who}:"] = sorted(msgs, key=lambda m: m["Date"], reverse=True)
    off = [(t, "835599320", "LaunchAPP") for t in opens] + [(r.choice(opens), app, "LaunchAPP") for app, n in APPS for _ in range(n)]
    rows = lambda a, k="Date", l="Link": [{k: utc(t), l: link(i)} for t, i in reversed(a)]
    data = {
        "Profile And Settings": {
            "Profile Info": {"ProfileMap": {"userName": ME, "displayName": "Demo", "emailAddress": "demo@example.com", "bioDescription": "None of this is real"}},
            "Settings": {"SettingsMap": {"App Language": "en", "ScreenTime": [{"DailyScreenTimeToggleStatus": "Off"}]}},
            "Following": {"Following": [{"Date": utc(day0 + timedelta(k)), "UserName": f"demo.account{k}"} for k in range(64)]},
            "Follower": {"FansList": [{"Date": utc(day0 + timedelta(k * 9)), "UserName": f"demo.fan{k}"} for k in range(18)]},
        },
        "Your Activity": {
            "Watch History": {"VideoList": rows(watched)},
            "Login History": {"LoginHistoryList": [{"Date": utc(t), "IP": f"192.0.2.{r.randrange(1, 60)}", "DeviceModel": "Demo Phone", "DeviceSystem": f"DemoOS {1 + k * 4 // len(logins)}", "NetworkType": r.choice(["Wi-Fi"] * 3 + ["5G"])} for k, t in enumerate(logins)]},
            "Searches": {"SearchList": [{"Date": utc(t), "SearchTerm": s} for t, s in searches]},
            "Share History": {"ShareHistoryList": [{"Date": utc(t), "SharedContent": "video", "Link": link(i), "Method": r.choice(["chat_head", "chat_head", "copy"])} for t, i in shares]},
            "Reposts": {"RepostList": rows(reposts)},
            "Activity Summary": {"ActivitySummaryMap": {"videosWatchedToTheEndSinceAccountRegistration": len(watched) // 4}},
            "Off TikTok Activity": {"OffTikTokActivityDataList": [{"TimeStamp": utc(t), "Source": s, "Event": e} for t, s, e in off]},
            "Status": {"Status List": [{"Resolution": "1179*2556", "App Version": f"{40 + k}.0.0"} for k in range(9)]},
        },
        "Likes and Favorites": {"Like List": {"ItemFavoriteList": rows(likes, "date", "link")}, "Favorite Videos": {"FavoriteVideoList": rows(saves)}},
        "Comment": {"Comments": {"CommentsList": [{"date": utc(t), "comment": c, "originalPostUrl": link(i)} for c, (t, i) in zip(COMMENTS, sorted(r.sample(watched, len(COMMENTS)), reverse=True))]}},
        "Direct Message": {"Direct Messages": {"ChatHistory": chats}},
    }
    path.write_text(json.dumps(data), encoding="utf-8")
    return path
