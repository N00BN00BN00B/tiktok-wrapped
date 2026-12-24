// The stories. Each one sets the shape and colours of the field behind it and builds its own scene.
import { S, V, START, $, n, sum, h, icon, calm, tip, hover, cover, art, artCanvas, TINT, wide, thin, maps, MON, WD, date, parse, dayOf, wday, short, long, clock, hm, hours, gameHours, swipesTo, feedKm, thumbKm, ranked, gameName, MAXG, dev, opensADay, WEEKS, toast } from "./core.js";
import { mount, wash, thermal } from "./field.js";
import * as Player from "./player.js";
import { show, title, LISTS, all, worst } from "./pages.js";

const root = $("#stories"), field = mount($("#field"), maps());
if (!field) document.body.classList.add("flat");
const mark = (cls = "") => h("span", { class: "mark " + cls, "aria-label": `${S.year} Scrolled` }, h("b", {}, S.year), h("i", {}, "SCROLLED"));
const big = (t, cls = "") => h("p", { class: "big " + cls }, t), sub = (...t) => h("p", { class: "sub" }, ...t);
const pill = (t, on, cls = "") => h("button", { class: "pill " + cls, onclick: on }, t);
let alive = 0; // goes up whenever the story changes, so old animations stop
const run = (ms, f, done) => { const me = alive; if (calm) { f(1); return done?.(); } const t0 = performance.now(), go = t => { if (me !== alive) return; const x = Math.min(1, (t - t0) / ms); f(x); x < 1 ? requestAnimationFrame(go) : done?.(); }; f(0); requestAnimationFrame(go); };
const out = x => 1 - (1 - x) ** 4, wait = (ms, f) => { const me = alive; setTimeout(() => me === alive && f(), calm ? 0 : ms); };
const count = (el, to, ms, f = x => n(Math.round(x))) => run(ms, x => { el.textContent = f(to * out(x)); });
const metres = m => m >= 1000 ? `${n(m / 1000, 1)} km` : `${n(m)} m`;

/* ---------- stories ---------- */
const PARTS = [["Morning", "5 to noon", 5, 12, "apricot"], ["Afternoon", "Noon to 5", 12, 17, "salmon"], ["Evening", "5 to 10", 17, 22, "lilac"], ["Night", "10 to 5", 22, 29, "ice"]].map(([name, when, a, b, c]) => ({ name, when, a, b, c, secs: sum(Array.from({ length: b - a }, (_, k) => S.hourSecs[(a + k) % 24])) }));
S.chats.forEach((c, i) => { c.i = i; });
const people = S.chats.map((c, i) => ({ ...c, i, v: c.vidsOut + c.vidsIn })).filter(c => c.v).sort((a, b) => b.v - a.v);
const streak = { n: 0, at: 0 }; S.daily.videos.reduce((k, v, i) => { k = v ? k + 1 : 0; if (k > streak.n) { streak.n = k; streak.at = i - k + 1; } return k; }, 0);
const most = [["liked", "videos liked", "Likes", "heart"], ["reposted", "reposts", "Reposts", "repost"], ["sent", "videos sent to people", "Sends", "send"]].map(([k, what, tab, ic]) => { const d = {}; for (const t of S.marks[k]) d[Math.floor(t / 86400)] = (d[Math.floor(t / 86400)] || 0) + 1; const [day, c] = Object.entries(d).sort((a, b) => b[1] - a[1])[0] || [0, 0]; return { what, tab, icon: ic, d: +day, n: c }; }).filter(m => m.n > 4);
const sentAll = sum(S.chats.map(c => c.sent)), sentVids = sum(S.chats.map(c => c.vidsOut));
// Each type has a bar to clear. How far you clear it is the score, and the highest score is your type.
const TYPES = (() => {
  const T = Math.max(1, sum(S.hourSecs)), hrs = (a, b) => sum(Array.from({ length: b - a }, (_, k) => S.hourSecs[(a + k) % 24])) / T, late = hrs(22, 29), early = hrs(5, 9), noon = hrs(12, 14), wk = S.weekHour.map(sum), off = (wk[5] + wk[6]) / T, fast = S.gone3 / S.swipes, sit = S.secs / S.sittings / 60, sent = S.shares / Math.max(1, S.shareViews), liked = S.likes / Math.max(1, S.likeViews), pc = x => `${n(x * 100)}%`;
  return [["Night owl", late / .29, `${pc(late)} of your scrolling is after 10 at night.`, `${pc(late)} after 22:00`], ["Early bird", early / .167, `${pc(early)} of your scrolling is done before 9 in the morning.`, `${pc(early)} before 9:00`], ["Lunch breaker", noon / .125, `${pc(noon)} of your scrolling fits between noon and 2.`, `${pc(noon)} at lunch`], ["Weekender", off / .286, `${pc(off)} of your scrolling is on a Saturday or Sunday.`, `${pc(off)} on weekends`],
    ["Speed skipper", fast / .4, `${pc(fast)} of your videos are gone in 3 seconds.`, `${pc(fast)} gone in 3 s`], ["Binge watcher", sit / 20, `You stay for ${n(sit)} minutes every time you sit down.`, `${n(sit)} min a sitting`], ["Sender", sent / .02, `You send someone 1 in every ${n(1 / Math.max(sent, 1e-6))} videos you watch.`, `1 in ${n(1 / Math.max(sent, 1e-6))} sent`], ["Liker", liked / .05, `You like 1 in every ${n(1 / Math.max(liked, 1e-6))} videos you watch.`, `1 in ${n(1 / Math.max(liked, 1e-6))} liked`]].filter(t => t[1] > .05).map(([name, score, why, fact]) => ({ name, score, why, fact })).sort((a, b) => b.score - a.score);
})();
// Names stay out of the page until they're tapped, so a screenshot or a recording is safe to post.
const hidden = (c, cls, extra, ask = "Tap to see who") => { const name = h("b", { class: cls }), el = h("button", { class: "who", onclick: () => set(!on) }, h("img", { src: art("who" + c.i), alt: "" }), name, extra ? h("small", {}, extra) : null); let on; const set = v => { on = v; name.textContent = v ? "@" + c.who : ask; el.setAttribute("aria-pressed", v); }; set(false); return { el, hide: () => set(false) }; };
const best = S.best, START_AGAIN = !!document.querySelector("script[src='start.js']");

const ALL = [
  { id: "hello", name: "Start", look: { shape: 5, pal: "iris", hole: 0 }, tint: "lilac", build: el => {
    el.append(mark("huge"), h("p", { class: "sub plate" }, `${n(S.views)} videos made this thumbprint. ${WEEKS < 16 ? "" : "Each ridge is a week."}`), pill("Let's go", () => { if (!Player.state().playing) Player.toggle(); step(1); }, "white"));
  } },

  { id: "minutes", name: "Minutes", look: { shape: 2, pal: "coral", hole: .55 }, tint: "salmon", sheet: "days", build: el => {
    const b = big("", "xl"); el.append(sub("You spent"), b, h("p", { class: "mid" }, "minutes on TikTok"), sub(`That's ${n(hours / 24, 1)} days without sleeping. The average person does about 1\u00a0h\u00a037\u00a0min a day. You did ${hm(S.secs / S.span).replaceAll(" ", "\u00a0")}.`));
    return { enter: () => count(b, S.secs / 60, 2200) };
  } },

  { id: "map", name: "Your year from above", look: { shape: 6, pal: "iris", hole: 0, val: 0 }, tint: "apricot", sheet: "every", build: el => {
    const box = h("div", { class: "plotbox" }), t = h("div", { class: "hours" }, [5, 9, 13, 17, 21, 1, 5].map(x => h("span", {}, clock(x * 3600)))), m = h("div", { class: "months" }); let last = -9;
    for (let i = 0; i < S.span; i++) if ((date(i).getUTCDate() === 1 || !i) && i - last > 12) { m.append(h("span", { style: `top:${i / S.span * 100}%` }, MON[date(i).getUTCMonth()])); last = i; }
    const cross = h("i", { class: "cross" }), at = e => { const r = box.getBoundingClientRect(), y = Math.floor((e.clientY - r.top) / r.height * S.span), mins = (e.clientX - r.left) / r.width * 1440 + 300, d = Math.min(S.span - 1, Math.max(0, y)); return [d, Math.min(S.span - 1, d + (mins >= 1440 ? 1 : 0)), mins % 1440 * 60]; };
    box.append(t, m, cross); box.addEventListener("pointermove", e => { const [row, d, s] = at(e); cross.style.top = `${row / S.span * 100}%`; cross.style.opacity = 1; tip(e, `${WD[wday(d)]} ${long(date(d))}, ${clock(s)}\n${n(S.daily.videos[d])} videos that day`); }); box.addEventListener("pointerleave", () => { cross.style.opacity = 0; tip(); }); box.addEventListener("click", e => Player.play(at(e)[1], all));
    el.append(h("div", { class: "cap" }, h("p", { class: "head" }, "Your year from above"), sub("Every row is a day and the peaks are where you watched the most. The dark coast on the right is you asleep.")), box);
    return { enter: () => run(2600, x => { if (field) field.val = out(x); }), tick: () => { if (field) { const r = box.getBoundingClientRect(); field.box = [r.left, r.top, r.width, r.height]; } } };
  } },

  { id: "rhythm", name: "Daily rhythm", look: { shape: 1, pal: "night", hole: .8 }, tint: "lilac", sheet: "when", build: el => {
    const tot = sum(PARTS.map(p => p.secs)), top = Math.max(...PARTS.map(p => p.secs)), wrap = h("div", { class: "tickets" }, PARTS.map((p, i) => {
      const c = h("canvas", { width: 360, height: 60 }), g = c.getContext("2d"), N = 120, b = new Array(N).fill(0); for (const v of V) { const x = (v % 86400 / 3600 + (v % 86400 < 18000 ? 24 : 0) - p.a) / (p.b - p.a); if (x >= 0 && x < 1) b[Math.floor(x * N)]++; } const m = Math.max(1, ...b); b.forEach((x, k) => g.fillRect(k * 3, 0, Math.max(.5, 2.8 * (x / m) ** 1.3), 60));
      return h("button", { class: "ticket", style: `--t:${TINT[p.c]};--r:${[-3, 2.200, 1.600, -2.400][i]}deg`, "aria-label": `${p.name}, ${n(p.secs / tot * 100)}%, ${n(p.secs / 3600)} hours` }, h("span", { class: "a" }, h("b", {}, p.name), h("small", {}, p.when), c), h("span", { class: "z" }, h("b", {}, `${n(p.secs / tot * 100)}%`), h("small", {}, `${n(p.secs / 3600)} hours`)), p.secs === top ? h("em", {}, "Busiest") : null); }));
    wrap.addEventListener("click", e => { const t = e.target.closest(".ticket"); if (t) { const on = t.classList.contains("up"); wrap.querySelectorAll(".up").forEach(x => x.classList.remove("up")); t.classList.toggle("up", !on); } });
    el.append(h("p", { class: "head" }, "Your daily rhythm"), sub(`First video around ${S.firstVideo}, last around ${S.lastVideo}. The barcodes are your real videos.`), wrap);
  } },

  { id: "streak", name: "Longest streak", need: streak.n > 2, look: { shape: 2, pal: "iris", hole: .6 }, tint: "apricot", sheet: "days", build: el => {
    const b = big("", "xl"), off = wday(0), cells = S.daily.videos.map((v, i) => h("i", { class: v ? "" : "miss", style: i ? null : `grid-row:${off + 1}` })), cal = h("div", { class: "cal", "aria-hidden": "true", style: `--w:${Math.ceil((S.span + off) / 7)}` }, cells), last = streak.at + streak.n - 1;
    el.append(sub("Your longest streak"), b, h("p", { class: "mid" }, "days in a row on TikTok"), cal, sub(`${long(date(streak.at))} to ${long(date(last))}${last === S.span - 1 ? ", and still going when you downloaded your data" : ""}. ${S.missing.length ? `You took ${n(S.missing.length)} ${S.missing.length === 1 ? "day" : "days"} off in ${n(S.span)}.` : "You didn't miss a single day."}`));
    return { enter: () => { cells.forEach(c => c.classList.remove("on")); let k = 0; run(2400, x => { const v = Math.round(streak.n * out(x)); b.textContent = n(v); while (k < v) cells[streak.at + k++].classList.add("on"); }); } };
  } },

  { id: "top-days", name: "Top days", look: { shape: 1, pal: "coral", hole: 1 }, tint: "lime", sheet: "days", build: el => {
    const top = ranked.slice(0, 5), rows = top.map((d, i) => h("button", { class: "rank", "data-d": d, onclick: () => Player.play(d, top), "aria-label": `Play ${long(date(d))}` }, h("span", {}, i + 1), h("b", {}, long(date(d)), h("small", {}, `${n(S.daily.videos[d])} videos, ${hm(S.daily.secs[d])}`)), h("i", { class: "eq" }, h("u"), h("u"), h("u"))));
    el.append(h("p", { class: "head" }, "Your top days"), sub("Every day is a song and every video is a note. Tap to change tracks."), h("div", { class: "ranks" }, rows));
    return { sync: () => { const s = Player.state(); rows.forEach(r => r.classList.toggle("on", +r.dataset.d === s.day)); } };
  } },

  { id: "dive", name: "The dive", look: { shape: 4, pal: "night", hole: .5 }, tint: "ice", sheet: "deep", build: el => {
    const marks = [["the Statue of Liberty", 93], ["the Eiffel Tower", 330], ["the Burj Khalifa", 828], ["the Titanic", 3800], ["Everest, upside down", 8849], ["the bottom of the Mariana Trench", 10935]].map(([t, m]) => [t, m, swipesTo.findIndex(x => x * S.screenCm / 100 >= m)]);
    const b = big("", "xl"), l = h("p", { class: "mid pass" }), foot = h("p", { class: "sub late" }, `That's ${n(S.swipes)} swipes. Your thumb itself moved about ${n(thumbKm, 1)} km.`), end = feedKm * 1000; let k = 0;
    el.append(sub("If all that feed went straight down, you'd be at"), b, l, foot);
    return { enter: () => { let was = -1; foot.classList.remove("on"); run(9000, x => { const m = end * (x * x * (3 - 2 * x)); b.textContent = metres(m); k = Math.sin(Math.PI * x); const i = marks.findLastIndex(q => m >= q[1]); if (i !== was) { was = i; l.textContent = i < 0 ? "" : `past ${marks[i][0]} on ${long(date(marks[i][2]))}`; l.classList.remove("in"); void l.offsetWidth; l.classList.add("in"); } }, () => foot.classList.add("on")); }, tick: dt => { if (field) field.off += dt * (.12 + 1.5 * k); } };
  } },

  { id: "skipped", name: "Skipped", look: { shape: 7, pal: "iris", hole: 0, val: 0 }, tint: "apricot", sheet: "skips", build: el => {
    const p = S.gone3 / S.swipes, b = big(""); el.classList.add("ring"); el.append(h("div", { class: "core" }, b, h("p", { class: "sub" }, "gone in 3 seconds")), h("p", { class: "sub below" }, `Half of all your videos got ${S.medianSecs} seconds or less.${S.sprint.n > 4 ? ` On ${long(parse(S.sprint.at))} you skipped ${S.sprint.n} in a row.` : ""}`));
    return { enter: () => run(2200, x => { const v = p * out(x); b.textContent = `${n(v * 100)}%`; if (field) field.val = v; }) };
  } },

  { id: "most", name: "Most in one day", need: most.length, look: { shape: 1, pal: "acid", hole: .9 }, tint: "salmon", sheet: "days", build: el => {
    const b = big("", "xl"), label = h("p", { class: "mid" }), when = h("button", { class: "link" }), air = h("div", { class: "air", "aria-hidden": "true" }); let r = most[0];
    const pick = m => {
      r = m; tabs.forEach((t, i) => t.setAttribute("aria-pressed", most[i] === m)); label.textContent = `${m.what} in one day`; when.textContent = `That was ${long(date(m.d))}. Play that day.`; count(b, m.n, 1500);
      // one icon each, spread evenly around the text instead of over it
      const W = innerWidth, H = innerHeight, k = Math.min(m.n, 220), spots = []; for (let i = 1; spots.length < k && i < 4000; i++) { const x = i * .754877666 % 1, y = i * .569840291 % 1, dx = (x - .5) * W / Math.min(W * .5, 430), dy = (y - .5) * H / Math.min(H * .32, 270); if (dx * dx + dy * dy > 1) spots.push([x, y]); }
      const size = Math.max(15, Math.min(54, Math.sqrt(W * H / k) * .3)); air.replaceChildren(...spots.map(([x, y], i) => { const e = icon(m.icon); e.style.cssText = `left:${x * 100}%;top:${y * 100}%;width:${size * (.7 + i * .618 % 1 * .6)}px;animation-delay:${i / k * 1300}ms;--r:${i * 47 % 50 - 25}deg`; return e; }));
    };
    const tabs = most.map(m => h("button", { class: "chip", onclick: () => pick(m) }, m.tab)); when.addEventListener("click", () => Player.play(r.d, all));
    el.append(air, sub("Your record"), b, label, when, tabs.length > 1 ? h("div", { class: "chips" }, tabs) : ""); return { enter: () => pick(most[0]) };
  } },

  { id: "people", name: "Your top people", need: people.length, look: { shape: 0, pal: "night", hole: 1 }, tint: "lilac", sheet: "friends", build: el => {
    const top = people.slice(0, 5), K = top.length - 1, intro = [`You swapped TikToks with ${people.length} ${K ? "people" : "person"}`, K ? `Your top ${K + 1} are sealed inside. Tap to open.` : "They're sealed inside. Tap to open."], line = h("p", { class: "head" }, intro[0]), hint = h("p", { class: "sub" }, intro[1]), stage = h("div", { class: "stage" });
    const foil = wash(420, 560, "coral", 5.2), fc = foil.getContext("2d"); fc.globalAlpha = .74; const sheen = fc.createLinearGradient(0, 0, 420, 560); ["#f6d8ff", "#d8fbff", "#fffbe0", "#e3d9ff", "#d0fff0", "#ffe0ee"].forEach((c, i) => sheen.addColorStop(i / 5, c)); fc.fillStyle = sheen; fc.fillRect(0, 0, 420, 560);
    let pack, cards, at; const url = foil.toDataURL("image/jpeg", .9);
    const flip = c => c.classList.toggle("flip");
    const deal = () => { cards.forEach((c, i) => { const o = i - at; c.style.setProperty("--o", o); c.classList.toggle("gone", o < 0); c.inert = o !== 0; }); const i = K - at; line.textContent = i ? `Number ${i + 1}` : "Your number 1"; hint.textContent = at < K ? "Tap to flip. Swipe or press the arrow for the next one." : "Tap to flip."; nextCard.hidden = at >= K; };
    const nextCard = h("button", { class: "dot side", "aria-label": "Next card", onclick: () => { if (at < K) { at++; deal(); } } }, icon("next"));
    const make = (c, rank) => { const b = h("button", { class: "card", style: `--t:${Object.values(TINT)[rank]}`, "aria-label": `Number ${rank + 1}, ${c.who}` }, h("span", { class: "face" }, h("span", { class: "tab" }, mark("side")), h("img", { src: art("who" + c.i), alt: "" }), h("b", { style: `--c:${c.who.length + 1}` }, "@" + c.who), h("span", { class: "nums" }, h("span", {}, h("small", {}, "You sent"), n(c.vidsOut)), h("span", {}, h("small", {}, "They sent"), n(c.vidsIn)))), h("span", { class: "face rear" }, h("b", {}, `${n(c.sent + c.got)} messages`), h("small", {}, c.vidsOut > c.vidsIn ? `For every TikTok they send, you send ${n(c.vidsOut / Math.max(1, c.vidsIn), 1)}.` : c.vidsOut < c.vidsIn ? "They send you more than you send them." : "You send each other exactly the same."))); let x0 = 0, moved = false; b.addEventListener("pointerdown", e => { x0 = e.clientX; moved = false; }); b.addEventListener("pointerup", e => { if (Math.abs(e.clientX - x0) > 40) { moved = true; nextCard.click(); } }); b.addEventListener("click", () => { if (!moved) flip(b); }); return b; };
    const reset = () => { at = 0; nextCard.hidden = true; [line.textContent, hint.textContent] = intro; cards = top.map(make).reverse(); pack = h("button", { class: "pack", "aria-label": "Open the pack", style: `--foil:url(${url})`, onclick: () => { if (pack.classList.contains("torn")) return; pack.classList.add("torn"); stage.classList.add("open"); setTimeout(() => { pack.remove(); deal(); cards[0].focus({ preventScroll: true }); }, calm ? 0 : 1100); } }, h("span", { class: "strip" }), h("span", { class: "sack" }, h("b", {}, "Your", h("br"), `Top ${K + 1}`, h("br"), K ? "People" : "Person"), mark("side"), h("small", {}, "Trading card pack"))); cards.forEach((c, i) => { c.style.setProperty("--o", i); c.inert = true; }); stage.classList.remove("open"); stage.replaceChildren(...cards, pack, nextCard); };
    reset(); el.append(line, hint, stage); return { enter: reset };
  } },

  { id: "person", name: "Your person", need: S.chats[0]?.sent + S.chats[0]?.got > 20, look: { shape: 3, pal: "coral", hole: .5 }, tint: "salmon", sheet: "friends", build: el => {
    const c = S.chats[0], b = big("", "xl"), who = hidden(c, "mid"), each = c.sent > c.got ? `You sent ${n(c.sent)} of them, they sent ${n(c.got)}.` : `They sent ${n(c.got)} of them, you sent ${n(c.sent)}.`;
    el.append(h("p", { class: "head" }, "Your person"), who.el, b, h("p", { class: "mid" }, "messages back and forth"), sub(`You talked on ${n(c.days)} different ${c.days === 1 ? "day" : "days"}. ${each}${c.peak > 9 ? ` The most in one day was ${n(c.peak)}, on ${long(parse(c.peakAt))}.` : ""}`));
    return { enter: () => { who.hide(); count(b, c.sent + c.got, 1900); } };
  } },

  { id: "squad", name: "Your squad", need: S.chats.length > 2, look: { shape: 0, pal: "acid", hole: 1 }, tint: "lime", sheet: "friends", build: el => {
    const top = S.chats.slice(0, 3), m = top[0].sent + top[0].got, all = top.map((c, i) => { const w = hidden(c, "", `${n(c.sent + c.got)} messages`, "Tap to see"); w.el.style.cssText = `--s:${(.62 + .38 * Math.sqrt((c.sent + c.got) / m)).toFixed(2)};--d:${i * -1.7}s`; return w; });
    el.append(h("div", { class: "cap" }, h("p", { class: "head" }, "Your squad"), sub("The three people you talk to the most. Tap one to see who it is.")), h("div", { class: "squad" }, all.map(w => w.el))); return { enter: () => all.forEach(w => w.hide()) };
  } },

  { id: "messages", name: "Messages sent", need: sentAll > 20, look: { shape: 7, pal: "night", hole: .9, val: .5 }, tint: "ice", sheet: "friends", build: el => {
    const b = big("", "xl"), k = Math.round(sentVids / sentAll * 100), dots = Array.from({ length: 100 }, (_, i) => h("i", { class: i < k ? "v" : "" }));
    el.append(sub("You sent"), b, h("p", { class: "mid" }, "messages"), h("div", { class: "bubbles", "aria-hidden": "true" }, dots), sub(sentVids ? `${k > 50 ? "More than half were" : `${k}% were`} just a TikTok. The coloured ones are the ${n(sentVids)} videos, the rest is the ${n(sentAll - sentVids)} times you said something.` : "Not one of them was a TikTok link."));
    return { enter: () => { dots.forEach(d => d.classList.remove("on")); count(b, sentAll, 1900); run(1900, x => { for (let i = 0; i < x * 100; i++) dots[i].classList.add("on"); }); } };
  } },

  { id: "emoji", name: "Your emoji", need: S.emoji?.[0]?.[1] > 2, look: { shape: 5, pal: "coral", hole: .8 }, tint: "apricot", sheet: "friends", build: el => {
    const [[top, k], ...rest] = S.emoji, cube = h("div", { class: "cube" }, [0, 1, 2, 3, 4, 5].map(i => { const f = h("span", {}, top), c = wash(260, 260, ["acid", "coral", "iris", "night"][i % 4], i * 1.3 + 1); f.prepend(c); return f; })), box = h("div", { class: "cubebox", role: "img", "aria-label": `A cube with ${top} on every side` }, cube); let a = .5, v = .7, x0 = null;
    box.addEventListener("pointerdown", e => { x0 = e.clientX; box.setPointerCapture(e.pointerId); }); box.addEventListener("pointermove", e => { if (x0 == null) return; const d = (e.clientX - x0) / 110; a += d; v = d * 40; x0 = e.clientX; }); for (const t of ["pointerup", "pointercancel"]) box.addEventListener(t, () => { x0 = null; });
    const turn = () => { cube.style.transform = `rotateX(${(-20 + 9 * Math.sin(a * .7)).toFixed(2)}deg) rotateY(${(a * 57.3).toFixed(2)}deg)`; }; turn();
    const b = h("p", { class: "mid" }); el.append(h("p", { class: "head" }, "Your signature emoji"), box, b, rest.length ? h("div", { class: "faces" }, rest.slice(0, 4).map(([e, q]) => h("span", {}, h("i", {}, e), n(q)))) : "", sub("Counted from your messages and comments."));
    return { enter: () => count(b, k, 1600, x => `You used it ${n(Math.round(x))} times`), tick: dt => { if (x0 != null || calm) return turn(); v += (.7 - v) * Math.min(1, dt * 1.6); a += v * dt; turn(); } };
  } },

  { id: "comment", name: "Best comment", need: best, look: { shape: 8, pal: "acid", hole: 0 }, tint: "lime", sheet: "comments", build: el => {
    const words = best.text.split(/(\s+)/).map(w => /^[^a-z]*[A-Z]{3,}[^a-z]*$/.test(w) ? h("b", {}, w) : w), z = Math.min(1, Math.sqrt(22 / best.text.length), 11 / Math.max(...best.text.split(/\s+/).map(w => w.length)));
    el.append(sub(S.comments.length > 1 ? `Out of ${n(S.comments.length)} comments, this one wins` : "The one comment you left"), h("p", { class: "big quote", style: `--z:${z.toFixed(2)}` }, words), sub(`You posted it at ${best.at.slice(11, 16)} on ${long(parse(best.at))}. You watched ${n(S.daily.videos[dayOf(best.at)])} TikToks that day.`));
  } },

  { id: "quiz", name: "Scratch quiz", look: { shape: 0, pal: "coral", hole: .95 }, tint: "salmon", sheet: "phone", build: el => {
    const [w1, w2] = S.topWords, wk = S.weekHour.map(sum), up = w => w[0].toUpperCase() + w.slice(1);
    const Q = [
      [S.opens ? "How many times a day did you open TikTok?" : "How many times a day did you sit down to scroll?", n(opensADay), `Once every ${n(960 / opensADay)} minutes you were awake.`],
      w1?.[1] > 2 && [`Which word is in ${n(w1[1])} of your searches?`, up(w1[0]), w2 ? `${up(w2[0])} was in ${n(w2[1])}.` : "Nothing else came close."],
      ["How many videos did you get through in your fastest minute?", n(S.minute.n), `At ${S.minute.at.slice(11, 16)} on ${long(parse(S.minute.at))}.`],
      ["Which day of the week do you scroll the most?", WD[wk.indexOf(Math.max(...wk))], `${WD[wk.indexOf(Math.min(...wk))]} is your lightest.`],
    ].filter(Boolean).slice(0, 3);
    const panel = ([q, a, more], i) => {
      const c = h("canvas", { width: 520, height: 200, "aria-hidden": "true" }), g = c.getContext("2d"), box = h("div", { class: "foil" }, h("b", { style: a.length > 8 ? `font-size:${Math.round(230 / a.length)}px` : "" }, a), h("small", {}, more), c), btn = h("button", { class: "link", onclick: () => done() }, "Reveal"); let on = false, last, moves = 0;
      const paint = () => { g.globalCompositeOperation = "source-over"; g.drawImage(wash(520, 200, ["coral", "acid", "iris"][i], i + 2), 0, 0); g.fillStyle = "rgba(205,205,212,.68)"; g.fillRect(0, 0, 520, 200); g.fillStyle = "#171717"; g.font = wide(30); g.textAlign = "center"; g.fillText("Scratch here", 260, 111); c.style.opacity = 1; c.style.pointerEvents = ""; btn.hidden = false; moves = 0; box.classList.remove("won"); };
      const done = () => { c.style.opacity = 0; c.style.pointerEvents = "none"; btn.hidden = true; box.classList.add("won"); };
      const at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 520, (e.clientY - r.top) / r.height * 200]; };
      const rub = e => { const p = at(e); g.globalCompositeOperation = "destination-out"; g.lineWidth = 58; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(...(last || p)); g.lineTo(...p); g.stroke(); last = p; if (++moves % 8 === 0) { const d = g.getImageData(0, 0, 520, 200).data; let k = 0; for (let j = 3; j < d.length; j += 160) k += d[j] < 80; if (k / (d.length / 160) > .5) done(); } };
      c.addEventListener("pointerdown", e => { on = true; last = null; c.setPointerCapture(e.pointerId); rub(e); }); c.addEventListener("pointermove", e => on && rub(e)); c.addEventListener("pointerup", () => { on = false; }); c.addEventListener("pointercancel", () => { on = false; });
      return [paint, h("div", { class: "ask" }, h("p", {}, q), box, btn)]; };
    const ps = Q.map(panel); el.append(h("p", { class: "head" }, "Do you know yourself?"), h("div", { class: "asks" }, ps.map(p => p[1]))); return { enter: () => ps.forEach(p => p[0]()) };
  } },

  { id: "late", name: "Past midnight", look: { shape: 3, pal: "night", hole: 0 }, tint: "ice", sheet: "when", build: el => {
    const b = big("", "xl"); el.append(b, h("p", { class: "mid" }, S.lateNights === 1 ? "night of scrolling past midnight" : "nights of scrolling past midnight"), sub(`Your longest sitting started at ${S.longest.at.slice(11, 16)} on ${long(parse(S.longest.at))} and ended at ${S.longest.end.slice(11, 16)}. You watched ${n(S.longest.videos)} videos without stopping for 5 minutes.`));
    return { enter: () => count(b, S.lateNights, 1600) };
  } },

  { id: "repeat", name: "On repeat", need: S.replays[0]?.n > 2, look: { shape: 2, pal: "acid", hole: .35 }, tint: "lime", sheet: "repeat", build: el => {
    const r = S.replays[0], b = big("", "xl"); el.append(sub("You watched one video"), b, h("p", { class: "mid" }, "times"), sub(`You came back to it on ${r.days} different ${r.days === 1 ? "day" : "days"}. The export only keeps the link.`), h("a", { class: "pill ghost", href: `https://www.tiktok.com/@/video/${r.id}`, target: "_blank", rel: "noreferrer noopener" }, "See what it was"));
    return { enter: () => count(b, r.n, 1600) };
  } },

  { id: "type", name: "Your TikTok type", need: S.views > 500 && S.span > 13, look: { shape: 8, pal: "iris", hole: .5 }, tint: "lilac", sheet: "method", build: el => {
    const t = TYPES[0], next = TYPES.slice(1, 4), m = t.score, row = q => h("div", {}, h("b", {}, q.name), h("span", {}, h("i", { style: `width:${Math.max(4, q.score / m * 100)}%` })), h("small", {}, q.fact));
    el.append(sub("Your TikTok type is"), h("p", { class: "big" }, t.name), h("p", { class: "mid" }, t.why), h("div", { class: "mix" }, [t, ...next].map(row)));
  } },

  { id: "games", name: "Games you never made", need: dev, look: { shape: 1, pal: "iris", hole: 1 }, tint: "apricot", sheet: "games", build: el => {
    const line = h("p", { class: "head" }), name = h("p", { class: "mid" }), spin = h("div", { class: "spin", role: "img", "aria-label": "Covers of the games you could have made" }), out = h("b", {}); let a = 0, v = .22, items = [], drag = null, was = -1;
    const range = h("input", { type: "range", min: 8, max: 120, step: 2, value: gameHours, "aria-label": "Hours per game", oninput: () => fill() });
    const fill = () => { const x = +range.value, k = Math.floor(hours / x); line.textContent = k ? `You could have made ${n(k)} ${k === 1 ? "game" : "games"} instead` : "Not enough for even one game"; out.textContent = `${x} hours each`; range.style.setProperty("--v", (x - 8) / 112 * 100 + "%"); items = Array.from({ length: Math.min(k, 40) }, (_, i) => items[i] || h("img", { src: art("game" + i), alt: "", draggable: "false" })); spin.replaceChildren(...items); was = -1; };
    const place = () => { const N = items.length, w = spin.clientWidth, s = Math.min(230, w * .4, spin.clientHeight * .92); let front = 0, bz = -9; items.forEach((e, i) => { const t = a - (i / N) * 2 * Math.PI, z = Math.cos(t), x = Math.sin(t) * (w / 2 - s * .32); if (z > bz) { bz = z; front = i; } const k = .34 + .66 * ((z + 1) / 2) ** 1.6; e.style.cssText = `width:${s}px;transform:translate(-50%,-50%) translate(${x}px,${-z * 26 + 12}px) scale(${k});z-index:${Math.round(z * 9999) + 9999};opacity:${.25 + .75 * ((z + 1) / 2)}`; }); if (front !== was) { was = front; name.textContent = N ? gameName(front) : ""; } };
    spin.addEventListener("pointerdown", e => { drag = e.clientX; spin.setPointerCapture(e.pointerId); }); spin.addEventListener("pointermove", e => { if (drag != null) { const d = (e.clientX - drag) / spin.clientWidth * 3; a += d; v = d * 30; drag = e.clientX; } }); for (const k of ["pointerup", "pointercancel"]) spin.addEventListener(k, () => { drag = null; });
    fill(); el.append(line, sub(`You spent ${n(hours)} hours. Say a small game takes ${gameHours}.`), spin, name, h("label", { class: "slide" }, "Hours per game", range, out));
    return { tick: dt => { if (drag == null) { v += ((calm ? 0 : .22) - v) * Math.min(1, dt * 2); a += v * dt; } place(); } };
  } },

  { id: "card", name: "Your card", look: { shape: 0, pal: "coral", hole: .3 }, tint: "salmon", build: el => {
    let c; const slot = h("div", { class: "share" }); el.append(slot, h("div", { class: "two" }, pill("Save this card", () => c.toBlob(b => { const u = URL.createObjectURL(b); h("a", { href: u, download: `${S.year}-scrolled.png` }).click(); setTimeout(() => URL.revokeObjectURL(u), 1000); toast("Saved to your downloads."); }), "white"), pill("Watch again", () => go("hello"), "ghost")));
    return { enter: () => { if (!c) { c = shareCard(); c.setAttribute("role", "img"); c.setAttribute("aria-label", `${n(S.secs / 60)} minutes, ${n(S.swipes)} swipes`); slot.append(c); } } };
  } },

  { id: "more", name: "Everything else", look: { shape: 1, pal: "acid", hole: 1 }, tint: "lilac", build: el => {
    el.classList.add("long"); el.append(h("p", { class: "head" }, "Everything else"), sub("Every number, and every row in your export."), h("div", { class: "hub" }, LISTS.map(l => h("a", { href: "#more/" + l.key }, cover(l.key), h("b", {}, l.name)))), START_AGAIN && h("p", { class: "sub again" }, h("a", { href: "?new" }, "Use a different file"), h("a", { href: "?roblox" }, dev ? "I don't make Roblox games" : "I make Roblox games")));
  } },
];

const STORIES = ALL.filter(s => !("need" in s) || s.need);

const topMonths = Object.entries(S.months).filter(m => m[1].videos).sort((a, b) => b[1].videos - a[1].videos).map(([m]) => new Date(m + "-15T12:00:00Z").toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" }));
const shareCard = () => {
  const W = 1080, H = 1920, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"); g.drawImage(wash(540, 960, "iris", 2.4), 0, 0, W, H);
  g.fillStyle = "#171717"; g.beginPath(); g.roundRect(70, 70, W - 140, H - 140, 56); g.fill(); g.save(); g.clip(); g.drawImage(artCanvas("days", 900), 90, 120, 900, 900); g.restore();
  const t = (s, x, y, f, col, al = "left") => { g.font = f; g.fillStyle = col; g.textAlign = al; g.fillText(s, x, y); }, tint = TINT.apricot, small = "600 34px system-ui";
  g.save(); g.translate(130, 1120); g.transform(1, 0, -.2, 1, 0, 0); t(S.year, 0, 0, thin(118), tint); const w = g.measureText(S.year).width; t("SCROLLED", w + 4, 0, "500 ultra-condensed 118px system-ui", tint); g.restore();
  t("Minutes", 130, 1230, small, "#b9b9b9"); t(n(S.secs / 60), 126, 1310, wide(74), "#fff"); t("Swipes", 600, 1230, small, "#b9b9b9"); t(n(S.swipes), 596, 1310, wide(62), "#fff");
  t("Top days", 130, 1400, small, "#b9b9b9"); ranked.slice(0, 5).forEach((d, i) => t(`${i + 1}  ${long(date(d))}`, 130, 1460 + i * 56, "700 42px system-ui", "#fff")); t(dev ? "Games not made" : "Top months", 600, 1400, small, "#b9b9b9"); (dev ? Array.from({ length: 5 }, (_, i) => gameName(i)) : topMonths.slice(0, 5).map((m, i) => `${i + 1}  ${m}`)).forEach((x, i) => { let z = 42; do g.font = `700 ${z}px system-ui`; while (g.measureText(x).width > 360 && z--); t(x, 600, 1460 + i * 56, `700 ${z}px system-ui`, "#fff"); });
  t(`Thumb travelled ${n(thumbKm, 1)} km`, 130, 1790, "700 42px system-ui", tint); return c;
};

/* ---------- moving between them ---------- */
let cur = -1, sheet = null, lock = 0;
const made = STORIES.map(() => null), paint = s => { document.documentElement.style.setProperty("--tint", TINT[s.tint]); Player.tint(TINT[s.tint]); };
const mountStory = i => made[i] ??= (() => { const s = STORIES[i], el = h("section", { class: "story", id: "s-" + s.id, "aria-label": s.name }), api = s.build(el) || {}; [...el.children].forEach((c, k) => c.style.setProperty("--i", k)); root.append(el); return { el, ...api }; })();
const go = id => { location.hash = id; }, step = d => { const i = Math.max(0, Math.min(STORIES.length - 1, cur + d)); if (i !== cur) go(STORIES[i].id); };
const goto = i => {
  const old = made[cur], dir = i > cur ? 1 : -1; alive++; tip(); const s = STORIES[i], m = mountStory(i); if (old) { old.el.classList.remove("on"); old.el.style.setProperty("--d", dir); old.el.inert = true; }
  cur = i; m.el.style.setProperty("--d", dir); m.el.inert = false; void m.el.offsetWidth; m.el.classList.add("on"); m.el.scrollTop = 0; field?.go(s.look); paint(s); m.enter?.(); m.sync?.();
  $("#back").classList.toggle("off", !i); $("#next").classList.toggle("off", i === STORIES.length - 1); $("#open").hidden = !s.sheet; $("#line i").style.width = i / (STORIES.length - 1) * 100 + "%"; $("#top").classList.toggle("first", !i); $("#foot").classList.toggle("first", !i);
};
let last; const openSheet = async key => {
  if (sheet === key) return; sheet = key; const box = $("#sheet"), s = $("#sheet canvas").getContext("2d"), k = LISTS.findIndex(l => l.key === key); last ??= document.activeElement; s.drawImage(wash(500, 75, ["iris", "coral", "acid", "night"][k % 4], k + 1.3, { hole: .9 }), 0, 0, 1000, 150);
  $("#sheet-title").textContent = title(key); $("#shade").hidden = box.hidden = false; root.inert = $("#foot").inert = true; $("#player").hidden = true; void box.offsetWidth; box.classList.add("on"); document.body.classList.add("sheeted"); await show(key); $("#sheet .body").focus({ preventScroll: true });
};
const closeSheet = () => { if (!sheet) return; sheet = null; const box = $("#sheet"); box.classList.remove("on"); document.body.classList.remove("sheeted"); root.inert = $("#foot").inert = false; tip(); setTimeout(() => { if (!sheet) $("#shade").hidden = box.hidden = true; }, calm ? 0 : 380); last?.focus?.({ preventScroll: true }); last = null; };
const route = () => { const [id, key] = location.hash.slice(1).split("/"), i = Math.max(0, STORIES.findIndex(s => s.id === id)); if (i !== cur) goto(i); if (LISTS.some(l => l.key === key)) openSheet(key); else closeSheet(); document.title = i ? `${sheet ? title(sheet) : STORIES[i].name} - ${S.year} Scrolled` : `${S.year} Scrolled`; };
addEventListener("hashchange", route);

$("#back").append(icon("up")); $("#next").append(icon("down")); $("#menu").append(icon("grid")); $("#sheet .grab").append(icon("down")); $("#open").textContent = "See the data";
$("#back").onclick = () => step(-1); $("#next").onclick = () => step(1); $("#menu").onclick = () => go("more"); $("#open").onclick = () => go(`${STORIES[cur].id}/${STORIES[cur].sheet}`);
const shut = () => go(STORIES[cur].id); $("#sheet .grab").onclick = shut; $("#shade").onclick = shut; $("#mute").onclick = () => Player.toggle();
$("#song").onclick = () => { const p = $("#player"); p.hidden = !p.hidden; $("#song").setAttribute("aria-expanded", !p.hidden); Player.repaint(); };
document.addEventListener("pointerdown", e => { if (!e.target.closest("#player, #song")) { $("#player").hidden = true; $("#song").setAttribute("aria-expanded", false); } });
const long2 = () => made[cur].el.classList.contains("long") ? made[cur].el : null, free = d => { const e = long2(); return !e || (d > 0 ? e.scrollTop + e.clientHeight >= e.scrollHeight - 2 : e.scrollTop <= 0); };
addEventListener("wheel", e => { if (sheet || e.target.closest("#player") || Math.abs(e.deltaY) < 12) return; const t = performance.now(); if (t - lock < 900) { if (Math.abs(e.deltaY) > 4) lock = Math.max(lock, t - 700); return; } if (!free(e.deltaY)) return; lock = t; step(Math.sign(e.deltaY)); }, { passive: true });
let ty = null, tx; addEventListener("touchstart", e => { ty = sheet || e.target.closest("#player, .foil, .spin, input") ? null : e.touches[0].clientY; tx = e.touches[0].clientX; }, { passive: true });
addEventListener("touchend", e => { if (ty == null) return; const d = ty - e.changedTouches[0].clientY; if (Math.abs(d) > 60 && Math.abs(d) > 1.4 * Math.abs(tx - e.changedTouches[0].clientX) && free(d)) step(Math.sign(d)); ty = null; }, { passive: true });
addEventListener("keydown", e => {
  if (e.key === "Escape") { if (!$("#player").hidden) $("#player").hidden = true; else if (sheet) shut(); return; } if (sheet || /INPUT|SELECT/.test(e.target.tagName) || e.target.closest("#player")) return;
  if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === "ArrowRight") { e.preventDefault(); const nx = $(".story.on .side"); if (e.key === "ArrowRight" && nx && !nx.hidden) nx.click(); else step(1); } else if (e.key === "ArrowUp" || e.key === "PageUp" || e.key === "ArrowLeft") { e.preventDefault(); step(-1); } else if (e.code === "Space" && !/BUTTON|A/.test(e.target.tagName)) { e.preventDefault(); Player.toggle(); }
});

Player.mount(); Player.onChange(() => {
  const { day, playing } = Player.state(); if (day < 0) return; $("#song").replaceChildren(h("i", { class: "eq" }, h("u"), h("u"), h("u")), h("b", {}, long(date(day))), h("span", {}, `${n(S.daily.videos[day])} videos`)); $("#mute").replaceChildren(icon(playing ? "sound" : "mute")); $("#mute").setAttribute("aria-label", playing ? "Pause the music" : "Play the music"); made[cur]?.sync?.();
});
Player.load(worst); route();

let was = performance.now(), clockT = 20, soft = 0;
const frame = t => { const dt = Math.min(.1, (t - was) / 1000); was = t; const [b, e] = Player.pulse(); soft += (e - soft) * Math.min(1, dt * 18); if (!calm) clockT += dt * (1 + soft * 1.6); made[cur]?.tick?.(dt); document.documentElement.style.setProperty("--beat", calm ? 0 : b.toFixed(3)); if (!document.hidden) field?.draw(clockT, calm ? 0 : b, calm ? 0 : soft, calm); requestAnimationFrame(frame); };
requestAnimationFrame(frame);
