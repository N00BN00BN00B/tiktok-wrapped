<p align="center">
  <img src="docs/hero.webp" alt="The site moving through its first stories: a thumbprint made of videos, 20,040 minutes, a map of the year, ticket stubs and a dive past the Titanic" width="900">
</p>

<h1 align="center">TikTok Wrapped</h1>

<p align="center">
  Turns your TikTok data into a full-screen Wrapped.<br>
  It runs on your own computer and nothing gets uploaded.
</p>

<p align="center">
  <a href="#setup">Setup</a> &nbsp;·&nbsp;
  <a href="#whats-in-it">What's in it</a> &nbsp;·&nbsp;
  <a href="#privacy">Privacy</a> &nbsp;·&nbsp;
  <a href="#if-something-goes-wrong">Help</a>
</p>

## Setup

You need [Python 3.9 or newer](https://www.python.org/downloads/). There's nothing else to install.

**Have a look first, with made-up data**

```bash
git clone https://github.com/N00BN00BN00B/tiktok-wrapped.git
cd tiktok-wrapped
python3 wrapped.py --demo
```

**Then use your own**

1. In TikTok, go to **Profile > Menu > Settings and privacy > Account > Download your data**.
2. Choose all data, pick **JSON** as the file format, and request it. It can take a few days.
3. Download the zip to your Downloads folder and run:

```bash
python3 wrapped.py
```

It finds the zip and opens the site in your browser. On Windows, type `py` instead of `python3`.

After that you can double-click `start.command` on a Mac or `start.bat` on Windows to open it again.

> TikTok only keeps the file for about 4 days once it's ready, so grab it when you get the notification.

## What's in it

<table>
  <tr>
    <td width="50%"><img src="docs/people.webp" alt="A foil pack tears open and a card flips"><br><b>Your top people</b><br>Tear open a card pack to see who you swap TikToks with.</td>
    <td width="50%"><img src="docs/dive.webp" alt="A counter falling past landmarks"><br><b>The dive</b><br>How deep you'd be if your whole feed went straight down.</td>
  </tr>
  <tr>
    <td><img src="docs/rhythm.webp" alt="Four ticket stubs with barcodes"><br><b>Daily rhythm</b><br>Four ticket stubs. The barcodes are your real videos.</td>
    <td><img src="docs/quiz.webp" alt="A scratch card being scratched off"><br><b>Scratch quiz</b><br>Three questions about you that you'll probably get wrong.</td>
  </tr>
  <tr>
    <td><img src="docs/games.webp" alt="A spinning carousel of game covers"><br><b>Games you never made</b><br>What you could have built with the same hours.</td>
    <td><img src="docs/skipped.webp" alt="A glowing ring filling up"><br><b>Skipped</b><br>How many videos lost you within 3 seconds.</td>
  </tr>
</table>

There are up to 14 stories, and each one opens into the full numbers behind it. The last one has every row of your export in tables you can search.

**Every day is also a song.** Each video is one note, quick skips tick and long watches ring out. Press the speaker to listen while you scroll.

| To do this | Press |
| :-- | :-- |
| Next or previous story | Scroll, swipe or arrow keys |
| Play or pause the music | Space |
| Close a page | Esc |

## Privacy

Your export has your messages, searches and IP addresses in it, so:

- The site is only served to your own computer, at `localhost`.
- It loads nothing from the internet. Links to TikTok only open if you click them.
- Private columns stay blurred until you ask to see them.
- `.gitignore` keeps your export and everything made from it out of git.

To remove your data, delete the `site/data` folder and the zip.

## If something goes wrong

| It says | Do this |
| :-- | :-- |
| No TikTok export found | Give it the file: `python3 wrapped.py path/to/file.zip` |
| That zip has no JSON in it | Ask TikTok again and pick JSON |
| There's hardly any watch history | Ask TikTok again and choose all data |
| The times look wrong | Set your time zone: `python3 wrapped.py --tz Europe/Paris` |

TikTok changes its export now and then. This was built on one from December 2026. If yours doesn't work, open an issue with the error, but **never attach your export**.

## How it counts

TikTok only logs when each video started, so time is the gap between one video and the next. A gap of over 5 minutes ends the sitting. The stories cover up to your last 365 days, and the "How it was counted" page has the rest.

<details>
<summary>What each file does</summary>

| File | What it does |
| :-- | :-- |
| `wrapped.py` | Finds your export, builds the site and opens it |
| `build.py` | Reads the export and works out the numbers |
| `demo.py` | Makes up the demo data |
| `site/app.js` | The stories |
| `site/pages.js` | The detail pages and tables |
| `site/field.js` | The glowing background (one WebGL shader) |
| `site/player.js` | Turns days into songs |

No frameworks, packages or build step.

</details>

---

<sub>Not made by or connected to TikTok or Spotify. Everything in the animations above is made-up demo data.</sub>
