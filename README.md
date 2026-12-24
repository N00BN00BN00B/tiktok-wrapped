<p align="center">
  <img src="docs/opening.webp" alt="A zip file is dropped into a glowing thumbprint, the site checks it, asks if you make Roblox games, and the stories start: 20,040 minutes, a map of the year, games never made and a dive past the Burj Khalifa" width="900">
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

**1. Get your data from TikTok**

<p align="center">
  <img src="docs/setup.webp" alt="In TikTok: open Settings and privacy, tap Account, tap Download your data, pick JSON, select all, request data" width="900">
</p>

Pick **JSON**. TikTok takes a few days to get it ready, then you have about 4 days to download the zip.

**2. Open the site**

On a Mac, paste this into Terminal:

```bash
git clone https://github.com/N00BN00BN00B/tiktok-wrapped.git && cd tiktok-wrapped && python3 wrapped.py
```

On Windows, install [Python](https://www.python.org/downloads/), [download this project](https://github.com/N00BN00BN00B/tiktok-wrapped/archive/refs/heads/main.zip), unzip it and double-click `start.bat`.

**3. Drop your zip on the page**

It checks your file, asks if you make Roblox games, then starts. Say no and you won't see any games.

No zip yet? Press **Try it with made-up data**.

<br>

<h3 id="stories" align="center"><img src="docs/h-stories.webp" alt="What's in it" width="900"></h3>

<table>
  <tr>
    <td width="50%"><img src="docs/carousel.webp" alt="A spinning carousel of Roblox game icons"><br><b>Games you never made</b><br>How many you could have built with the same hours. Only shows if you make Roblox games.</td>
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
  <tr>
    <td><img src="docs/emoji.webp" alt="A cube with a crying emoji on every side, spinning"><br><b>Your emoji</b><br>The one you use the most, on a cube you can spin.</td>
    <td><img src="docs/person.webp" alt="A message count goes up, then a tap shows a made-up name"><br><b>Your person</b><br>Who you message the most. The name stays hidden until you tap it.</td>
  </tr>
  <tr>
    <td><img src="docs/streak.webp" alt="A calendar filling up day by day"><br><b>Longest streak</b><br>How many days in a row you were on TikTok.</td>
    <td><img src="docs/most.webp" alt="Hearts dropping in around the number 56"><br><b>Most in one day</b><br>Your record for likes, reposts and sends.</td>
  </tr>
</table>

There are up to 21 stories, including your squad, your messages and your TikTok type. A story only shows if your export has the data for it. Each one opens into its full numbers, and the last one has everything in your export.

**Every day is also a song.** Each video is one note. Press the speaker to listen.

| To do this | Press |
| :-- | :-- |
| Next or previous story | Scroll, swipe or arrow keys |
| Play or pause the music | Space |
| Close a page | Esc |

<br>

<h3 id="privacy" align="center"><img src="docs/h-privacy.webp" alt="Privacy" width="900"></h3>

**Everything stays on your device.** Your file is read on your computer, the site runs on your computer, and your data is never uploaded.

- There's no account and no tracking.
- Other devices and other websites can't open it.
- Private things stay blurred until you ask to see them.

If you say you make Roblox games, it gets some random game icons from Roblox. It sends nothing about you to do that. Say no, or add `--offline`, and it downloads nothing.

To delete your data, delete the `site/data` folder and the zip.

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
| `--offline` | Download nothing and draw the game covers itself |
| `--port 9000` | Use another port |

Something else? [Open an issue](https://github.com/N00BN00BN00B/tiktok-wrapped/issues) with the error, but **never attach your export**.

<details>
<summary><b>Examples</b></summary>
<br>

Run these in Terminal, inside the `tiktok-wrapped` folder. On Windows, type `py` instead of `python3`.

Open the upload page:

```bash
python3 wrapped.py
```

Use a file straight away:

```bash
python3 wrapped.py ~/Downloads/TikTok_Data_123.zip
```

See it with made-up data:

```bash
python3 wrapped.py --demo
```

Show the times in New York time:

```bash
python3 wrapped.py --tz America/New_York
```

Download nothing:

```bash
python3 wrapped.py --offline
```

Open it at `localhost:9000`:

```bash
python3 wrapped.py --port 9000
```

Use a few at once:

```bash
python3 wrapped.py ~/Downloads/TikTok_Data_123.zip --tz Europe/Paris --offline
```

</details>

<details>
<summary><b>How it counts</b></summary>
<br>

TikTok only logs when each video started, so time is the gap between one video and the next. A gap of over 5 minutes ends the sitting. The stories cover up to your last 365 days, and the "How it was counted" page has the rest.

This was built on an export from December 2026. TikTok changes the file now and then.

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

<p align="center"><sub>Free to use and change under the <a href="LICENSE">MIT licence</a>.<br>Not made by or connected to TikTok, Spotify or Roblox. The numbers and names in the story clips are made up. Game icons belong to their creators.</sub></p>
