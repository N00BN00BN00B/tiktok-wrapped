<p align="center">
  <img src="docs/hero.webp" alt="A zip file is dropped into a glowing thumbprint, the site checks it, and the stories start: 20,040 minutes, a map of the year, games never made and a dive past the Burj Khalifa" width="900">
</p>

<h1 align="center">TikTok Wrapped</h1>

<p align="center">
  Drop in your TikTok data and get a full-screen Wrapped.<br>
  It runs on your own computer and your data never leaves it.
</p>

<p align="center">
  <a href="#setup">Setup</a> &nbsp;·&nbsp;
  <a href="#stories">What's in it</a> &nbsp;·&nbsp;
  <a href="#privacy">Privacy</a> &nbsp;·&nbsp;
  <a href="#help">Help</a>
</p>

<br>

<h3 id="setup" align="center"><img src="docs/h-setup.webp" alt="Setup" width="900"></h3>

**1. Ask TikTok for your data**

<p align="center">
  <img src="docs/setup.webp" alt="In TikTok: open Settings and privacy, tap Account, tap Download your data, pick JSON, select all, request data" width="900">
</p>

Pick **JSON**, not TXT. The zip can take a few days, and TikTok only keeps it for about 4 days once it's ready.

**2. Start the site**

You need [Python 3.9 or newer](https://www.python.org/downloads/). There's nothing else to install.

```bash
git clone https://github.com/N00BN00BN00B/tiktok-wrapped.git
cd tiktok-wrapped
python3 wrapped.py
```

On Windows, type `py` instead of `python3`. You can also double-click `start.command` on a Mac or `start.bat` on Windows.

**3. Drop your zip on it**

It checks that the file is the right one, tells you what's wrong if it isn't, then plays your year. If the zip is already in your Downloads, it finds it for you.

No zip yet? Press **Try it with made-up data** to see the whole thing.

<br>

<h3 id="stories" align="center"><img src="docs/h-stories.webp" alt="What's in it" width="900"></h3>

<table>
  <tr>
    <td width="50%"><img src="docs/games.webp" alt="A spinning carousel of Roblox game icons"><br><b>Games you never made</b><br>What you could have built with the same hours, shown with random Roblox games.</td>
    <td width="50%"><img src="docs/people.webp" alt="A foil pack tears open and a card flips"><br><b>Your top people</b><br>Tear open a card pack to see who you swap TikToks with.</td>
  </tr>
  <tr>
    <td><img src="docs/dive.webp" alt="A counter falling past landmarks"><br><b>The dive</b><br>How deep you'd be if your whole feed went straight down.</td>
    <td><img src="docs/rhythm.webp" alt="Four ticket stubs with barcodes"><br><b>Daily rhythm</b><br>Four ticket stubs. The barcodes are your real videos.</td>
  </tr>
  <tr>
    <td><img src="docs/quiz.webp" alt="A scratch card being scratched off"><br><b>Scratch quiz</b><br>Three questions about you that you'll probably get wrong.</td>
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

<br>

<h3 id="privacy" align="center"><img src="docs/h-privacy.webp" alt="Privacy" width="900"></h3>

Your export has your messages, searches and IP addresses in it, so:

- The site only answers to your own computer, at `localhost`. Other websites can't read it or send it anything.
- The one thing it downloads is 60 random Roblox game icons. Nothing about you is sent, and `--offline` turns it off.
- Links to TikTok only open if you click them.
- Private columns stay blurred until you ask to see them.
- `.gitignore` keeps your export and everything made from it out of git.

To remove your data, delete the `site/data` folder and the zip.

<br>

<h3 id="help" align="center"><img src="docs/h-help.webp" alt="Help" width="900"></h3>

| It says | Do this |
| :-- | :-- |
| That's the TXT version | Ask TikTok again and pick JSON |
| There's not much in that one | Ask TikTok again and choose all data |
| That's not from TikTok | Use the zip exactly as TikTok sent it |

| Add this to the command | And it will |
| :-- | :-- |
| `path/to/file.zip` | Use that file straight away |
| `--demo` | Use made-up data |
| `--tz Europe/Paris` | Use another time zone if the times look wrong |
| `--offline` | Draw its own game covers and download nothing |
| `--port 9000` | Use another port |

TikTok changes its export now and then. This was built on one from December 2026. If yours doesn't work, open an issue with the error, but **never attach your export**.

<details>
<summary><b>How it counts</b></summary>
<br>

TikTok only logs when each video started, so time is the gap between one video and the next. A gap of over 5 minutes ends the sitting. The stories cover up to your last 365 days, and the "How it was counted" page has the rest.

</details>

<details>
<summary><b>What each file does</b></summary>
<br>

| File | What it does |
| :-- | :-- |
| `wrapped.py` | Runs the site and takes the file you drop |
| `build.py` | Reads the export and works out the numbers |
| `games.py` | Gets the random Roblox icons |
| `demo.py` | Makes up the demo data |
| `site/start.js` | The first screen |
| `site/print.js` | Its thumbprint of 70,000 points |
| `site/app.js` | The stories |
| `site/pages.js` | The detail pages and tables |
| `site/field.js` | The glowing background |
| `site/player.js` | Turns days into songs |

No frameworks, packages or build step.

</details>

<br>

<p align="center"><sub>Not made by or connected to TikTok, Spotify or Roblox. The numbers and names in the story clips are made up. Game icons belong to their creators.</sub></p>
