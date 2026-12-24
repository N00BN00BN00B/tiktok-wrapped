import { S, V, INDEX, $, n, sum, h, svg, icon, fit, tip, hover, toast, cover, P, MON, LONG, WD, date, parse, dayOf, wday, short, long, clock, hm, len, hours, gameHours, gameName, MAXG, dev, opensADay, swipesTo, feedKm, thumbKm, START, perDay } from "./core.js";
import * as Player from "./player.js";

// The receipts: every stat in full, shown in the sheet that slides up over a story.
export const main = $("#sheet .body"), all = S.daily.videos.map((_, i) => i), worst = dayOf(S.worst.date);
const p = (...t) => h("p", {}, ...t), link = (t, u) => h("a", { href: u, target: "_blank", rel: "noreferrer noopener" }, t);


/* ---------- playlists ---------- */
const ALL = [
  { key: "days", name: "Day by day" },
  { key: "every", name: "Every video" },
  { key: "when", name: "When you scroll" },
  { key: "deep", name: "How deep you went" },
  { key: "skips", name: "Skipped" },
  { key: "games", name: "Games you never made", need: dev },
  { key: "hours", name: "With the same hours", need: !dev },
  { key: "comments", name: "Your comments", need: S.comments.length },
  { key: "friends", name: "Friends", need: S.chats.some(c => c.vidsOut + c.vidsIn) },
  { key: "searches", name: "Searches", need: S.searches },
  { key: "repeat", name: "On repeat", need: S.replays[0]?.n > 2 },
  { key: "phone", name: "You and the app" },
  { key: "data", name: "All the data" },
  { key: "method", name: "How it was counted" },
];
export const LISTS = ALL.filter(l => !("need" in l) || l.need);
const head = (key, desc, { play } = {}) => [desc && h("p", { class: "lede" }, desc), play && h("div", { class: "act" }, bigPlay(play), h("span", {}, play.label))];
const bigPlay = ({ day = worst, list = all }) => { const b = h("button", { class: "big", onclick: () => { if (from === list || Player.state().playing) Player.toggle(); else { from = list; Player.state().day === day ? Player.seek(0) || Player.toggle() : Player.play(day, list); } } }, icon("play")); const f = () => { const s = Player.state(), on = s.playing; b.replaceChildren(icon(on ? "pause" : "play")); b.setAttribute("aria-label", on ? "Pause" : "Play"); }; f(); watch(f); return b; };
let watchers = []; const watch = f => watchers.push(f); Player.onChange(() => watchers.forEach(f => f()));
let redraw = []; const chart = (cls, draw) => { const c = h("div", { class: "chart " + cls }); redraw.push(() => { c.replaceChildren(); draw(c); }); return c; };

const trades = () => h("div", { class: "trades" }, [[8, "full nights of sleep"], [39, "working weeks"], [7.5, "flights from London to New York"], [32, "runs through a long story game"], [2, "films"]].map(([x, t]) => h("div", {}, h("b", {}, n(Math.floor(hours / x))), t)));

const track = (i, k, list) => {
  const c = h("canvas", { width: 360, height: 56, class: "sky", "aria-hidden": "true" }), g = c.getContext("2d"); g.fillStyle = "#b3b3b3"; g.globalAlpha = .75;
  for (let j = START[i]; j < START[i + 1]; j++) g.fillRect(V[j] % 86400 / 86400 * 360, 6, 1.2, 44);
  const v = S.daily.videos[i], d = date(i);
  const row = h("button", { class: "track" + (v ? "" : " quiet"), "data-day": i, onclick: () => Player.play(i, list), "aria-label": `Play ${long(d)}, ${n(v)} videos` }, h("span", { class: "no" }, h("i", {}, k + 1), icon("play")), h("span", { class: "nm" }, h("b", {}, i === worst ? `${long(d)}, your biggest day` : long(d)), h("small", {}, WD[wday(i)])), c, h("span", { class: "vd" }, v ? n(v) : "none"), h("span", { class: "ln" }, v ? len(S.daily.secs[i]) : "0:00"));
  return row;
};
const mark = () => { const d = Player.state().day; main.querySelectorAll("[data-day]").forEach(r => r.classList.toggle("on", +r.dataset.day === d)); };
const listHead = () => h("div", { class: "track th", "aria-hidden": "true" }, h("span", { class: "no" }, "#"), h("span", {}, "Day"), h("span", { class: "sky" }, "Midnight to midnight"), h("span", { class: "vd" }, "Videos"), h("span", { class: "ln" }, "Time"));
const bars = (rows, max, label, unit = "") => h("div", { class: "bars" }, rows.map(([t, x, hot]) => h("div", { class: hot ? "hot" : "" }, h("span", {}, t), h("i", { style: `width:calc((100% - ${label + 80}px) * ${x / max})` }), h("b", {}, n(x) + unit))));

/* ---------- pages ---------- */
const mix = (hex, f) => { const c = [1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16)), b = [42, 42, 42]; return `rgb(${c.map((x, k) => Math.round(b[k] + (x - b[k]) * f)).join()})`; };
export const PAGES = {
  days() {
    const body = h("div", { class: "tracks" }), months = Object.keys(S.months); let m = "", by = "date";
    const go = () => { let list = all.filter(i => !m || date(i).toISOString().startsWith(m)); if (by === "videos") list.sort((a, b) => S.daily.videos[b] - S.daily.videos[a]); if (by === "time") list.sort((a, b) => S.daily.secs[b] - S.daily.secs[a]); if (by === "new") list.reverse(); body.replaceChildren(listHead(), ...list.map((i, k) => track(i, k, list))); mark(); };
    const chips = h("div", { class: "chips" }, [["", "All"], ...months.map(x => [x, LONG[+x.slice(5) - 1]])].map(([k, t]) => h("button", { class: "chip", "aria-pressed": String(k === m), onclick: e => { m = k; [...chips.children].forEach(b => b.setAttribute("aria-pressed", b === e.currentTarget)); go(); } }, t)));
    const pick = h("select", { "aria-label": "Sort", onchange: e => { by = e.target.value; go(); } }, [["date", "Oldest first"], ["new", "Newest first"], ["videos", "Most videos"], ["time", "Longest"]].map(([v, t]) => h("option", { value: v }, t)));
    go();
    return [...head("days", `Every day of TikTok from ${long(parse(S.from))} to ${long(parse(S.to))}. Each one is a song: every video is a note, quick skips tick and long watches ring out.`, { meta: `${S.activeDays} songs, ${n(hours)} hours`, play: { day: 0, label: "Play the whole year in order" } }), h("div", { class: "filter" }, chips, pick), body];
  },

  every() {
    const names = { liked: "Liked", sent: "Shared", reposted: "Reposted", searched: "Searched" }; let pick = "liked", paint;
    const c = h("canvas", { class: "plot", role: "img", "aria-label": "Every video as a dot, by day and time of day" });
    const chips = h("div", { class: "chips" }, Object.keys(names).map(k => h("button", { class: "chip", "aria-pressed": String(k === pick), onclick: e => { pick = k; [...chips.children].forEach(b => b.setAttribute("aria-pressed", b === e.currentTarget)); paint(); } }, `${names[k]} (${n(S.marks[k].length)})`)));
    let g, w, H, X0, ph, cache; const T = 34, rows = S.span + 1, place = v => { const s = v - 18000, d = Math.floor(s / 86400); return [d + 1, (s - d * 86400) / 86400]; };
    paint = () => {
      const small = main.clientWidth < 700; X0 = small ? 34 : 52; ph = small ? 3.4 : 4.4; c.style.height = T + rows * ph + 10 + "px"; [g, w, H] = fit(c); const pw = w - X0;
      g.font = "600 13px system-ui"; g.textBaseline = "middle"; g.textAlign = "center"; g.fillStyle = "#b3b3b3";
      for (let k = 0; k <= 24; k += small ? 6 : 3) { const x = X0 + k / 24 * pw; g.globalAlpha = 1; g.fillText(clock((k + 5) * 3600), Math.max(X0 + 18, Math.min(w - 20, x)), 12); g.globalAlpha = .14; g.fillRect(x, T - 8, 1, H); }
      g.globalAlpha = 1; g.textAlign = "left"; for (let i = 0; i < S.span; i++) if (date(i).getUTCDate() === 1 || !i) g.fillText(MON[date(i).getUTCMonth()], 0, T + (i + 1.5) * ph);
      g.fillStyle = "#8f86ff"; g.globalAlpha = .55; for (const v of V) { const [r, x] = place(v); g.fillRect(X0 + x * pw, T + r * ph + .4, 1.2, ph - .8); }
      g.globalAlpha = 1; g.fillStyle = P.yellow; for (const v of S.marks[pick]) { const [r, x] = place(v); g.fillRect(X0 + x * pw - .6, T + r * ph - .4, 2.6, ph + .8); }
      cache = g.getImageData(0, 0, c.width, c.height);
    };
    const where = e => { const b = c.getBoundingClientRect(), r = Math.floor((e.clientY - b.top - T) / ph), f = (e.clientX - b.left - X0) / (w - X0), mins = f * 1440 + 300, d = r - 1 + (mins >= 1440 ? 1 : 0); return r < 0 || r >= rows || f < 0 || d < 0 || d >= S.span ? null : [r, d, mins % 1440 * 60]; };
    c.addEventListener("pointermove", e => { const x = where(e); g.putImageData(cache, 0, 0); if (!x) return tip(); g.strokeStyle = "#fff"; g.lineWidth = 1; g.strokeRect(X0, T + x[0] * ph - 1, w - X0 - 1, ph + 2); tip(e, `${WD[wday(x[1])]} ${short(date(x[1]))}, ${clock(x[2])}\n${n(S.daily.videos[x[1]])} videos that day`); });
    c.addEventListener("pointerleave", () => { g.putImageData(cache, 0, 0); tip(); });
    c.addEventListener("click", e => { const x = where(e); if (x) Player.play(x[1], all); });
    redraw.push(paint);
    return [...head("every", "One row per day, from 5 in the morning to 5 the next morning. The empty band on the right is sleep. Click a row to play that day.", {}), h("div", { class: "pad" }, chips, c)];
  },

  when() {
    const win = S.hourSecs.map((_, k) => sum([0, 1, 2].map(j => S.hourSecs[(k + j) % 24]))), h0 = win.indexOf(Math.max(...win)), am = win[h0] / sum(S.hourSecs), wk = S.weekHour.map(sum), hi = wk.indexOf(Math.max(...wk)), lo = wk.indexOf(Math.min(...wk)), G = S.longest;
    const mx = Object.entries(S.months).map(([k, v]) => [LONG[+k.slice(5) - 1], v.secs / v.days / 60]);
    return [...head("when", `${n(am * 100)}% of your watching happens between ${clock(h0 * 3600)} and ${clock((h0 + 3) % 24 * 3600)}. Your first video is usually at ${S.firstVideo} and your last at ${S.lastVideo}.`, { meta: `${hm(S.secs / S.activeDays)} a day` }),
      h("div", { class: "pad" }, h("h2", {}, "Your week"),
        chart("wide", box => { const top = Math.max(...S.weekHour.flat()), s = svg(box, "svg", { viewBox: "0 0 1120 262", role: "img", "aria-label": "Time watched by weekday and hour" }); for (let k = 0; k < 24; k += 3) svg(s, "text", { x: 112 + k * 42, y: 14 }, clock(k * 3600)); S.weekHour.forEach((r, d) => { svg(s, "text", { x: 0, y: 47 + d * 33 }, WD[d]); r.forEach((x, k) => hover(svg(s, "rect", { x: 112 + k * 42, y: 26 + d * 33, width: 40, height: 31, rx: 4, fill: mix(P.orange, Math.sqrt(x / top)) }), `${WD[d]}, ${clock(k * 3600)} to ${clock((k + 1) * 3600)}\n${n(x / 3600, 1)} hours in total`)); }); }),
        h("div", { class: "cols" }, h("div", {}, h("h2", {}, "Habits"), p(`${WD[hi]} is your heaviest day and ${WD[lo]} your lightest. You scrolled past midnight on ${S.lateNights} ${S.lateNights === 1 ? "date" : "dates"}.`), p(`Your longest sitting was ${hm(G.secs)} on the night of ${long(parse(G.at))}. You got through ${n(G.videos)} videos between ${G.at.slice(11, 16)} and ${G.end.slice(11, 16)}.`), p(`The average TikTok user does about 1 h 37 min a day. You did ${hm(S.secs / S.span)}. ${!S.missing.length ? "You didn't skip a single day." : S.missing.length === 1 ? `The only day you skipped was ${long(parse(S.missing[0]))}.` : `You skipped ${S.missing.length} days completely.`}`)), h("div", {}, h("h2", {}, "Minutes a day, by month"), bars(mx.map(([m, x]) => [m, Math.round(x), x === Math.max(...mx.map(y => y[1]))]), Math.max(...mx.map(y => y[1])), 100))),
        h("h2", {}, "Calendar"), p("Brighter means more videos. Click a day to play it."),
        chart("wide", box => { const off = wday(0), s = svg(box, "svg", { viewBox: "0 0 1136 276", role: "group", "aria-label": "Videos per day" }), top = S.worst.videos; let m0 = -1; ["Mon", "", "Wed", "", "Fri", "", "Sun"].forEach((t, d) => svg(s, "text", { x: 0, y: 50 + d * 34 }, t));
          for (const i of all) { const col = Math.floor((i + off) / 7), m = date(i).getUTCMonth(); if (m !== m0) { if (date(i).getUTCDate() < 8) svg(s, "text", { x: 48 + (col + (wday(i) ? 1 : 0)) * 34, y: 14 }, MON[m]); m0 = m; } const v = S.daily.videos[i], r = svg(s, "rect", { x: 48 + col * 34, y: 29 + wday(i) * 34, width: 30, height: 30, rx: 4, fill: v ? mix(P.orange, Math.sqrt(v / top)) : "#1c1c1c", stroke: v ? "none" : "#7c7c7c", tabindex: 0, role: "button", "aria-label": `Play ${long(date(i))}, ${v} videos`, "data-day": i }); hover(r, `${WD[wday(i)]} ${short(date(i))}\n${n(v)} videos, ${hm(S.daily.secs[i])}`); r.addEventListener("click", () => Player.play(i, all)); r.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); Player.play(i, all); } }); } mark(); }))];
  },

  deep() {
    const marks = [["Eiffel Tower", 330], ["Burj Khalifa", 828], ["The Titanic", 3800], ["Everest, upside down", 8849], ["Bottom of the Mariana Trench", 10935]].filter(([, m]) => feedKm * 1000 >= m);
    return [...head("deep", `Your thumb moved about ${n(thumbKm, 1)} km and pulled ${n(feedKm, 1)} km of video past your face. Stack it downwards and this is where it goes.`, {}),
      h("div", { class: "pad" }, chart("", box => {
        const w = box.clientWidth, small = w < 640, H = small ? 600 : 760, max = feedKm * 1020, X = i => i / Math.max(1, S.span - 1) * (w - 4), Y = m => 26 + m / max * (H - 40), e = S.span - 1;
        const s = svg(box, "svg", { viewBox: `0 0 ${w} ${H}`, role: "img", "aria-label": "Total distance over time for the feed and the thumb, drawn downwards" }); let m0 = -1; for (const i of all) { const m = date(i).getUTCMonth(); if (m !== m0 && date(i).getUTCDate() < 8) { svg(s, "text", { x: X(i), y: 14 }, MON[m]); m0 = m; } }
        const line = cm => swipesTo.map((x, i) => `${X(i).toFixed(1)},${Y(x * cm / 100).toFixed(1)}`).join(" ");
        svg(s, "polygon", { points: `0,26 ${line(S.screenCm)} ${X(e)},26`, fill: "#3a2f8f" }); svg(s, "polyline", { points: line(S.thumbCm), fill: "none", stroke: "#fff", "stroke-width": 3.5, "stroke-linejoin": "round" });
        svg(s, "text", { x: X(e) - 14, y: Y(thumbKm * 1000) + 36, "text-anchor": "end", class: "l" }, `Thumb ${n(thumbKm, 1)} km`); svg(s, "text", { x: X(e) - 64, y: Y(feedKm * 1000), "text-anchor": "end", class: "l" }, `Feed ${n(feedKm, 1)} km`);
        for (const [name, m] of marks) { const i = swipesTo.findIndex(x => x * S.screenCm / 100 >= m), y = Y(m), x = X(i), inside = x < (small ? 210 : 300); svg(s, "line", { x1: 0, x2: x, y1: y, y2: y, stroke: "#b3b3b3", "stroke-width": 1.2, "stroke-dasharray": "2 5" }); svg(s, "circle", { cx: x, cy: y, r: 6, fill: P.yellow, stroke: "#1c1c1c", "stroke-width": 2 }); const t = svg(s, "text", { x: inside ? x + 16 : 0, y: inside ? y + 5 : y + 20, class: "w" }, small ? `${name.replace(", upside down", "").replace("Bottom of the ", "")}: ${short(date(i))}` : `${name}, ${n(m)} m: ${short(date(i))}`); if (inside) t.style.cssText = "stroke:#3a2f8f;stroke-width:6px;paint-order:stroke"; }
        const v = svg(s, "line", { y1: 26, y2: H - 14, stroke: P.yellow, "stroke-width": 2, visibility: "hidden" });
        s.addEventListener("pointermove", ev => { const r = s.getBoundingClientRect(), i = Math.max(0, Math.min(e, Math.round((ev.clientX - r.left) / r.width * e))); v.setAttribute("x1", X(i)); v.setAttribute("x2", X(i)); v.setAttribute("visibility", "visible"); tip(ev, `${long(date(i))}\nFeed ${n(swipesTo[i] * S.screenCm / 1e5, 2)} km\nThumb ${n(swipesTo[i] * S.thumbCm / 1e5, 2)} km`); }); s.addEventListener("pointerleave", () => { v.setAttribute("visibility", "hidden"); tip(); });
      }), p("Based on 6 cm of thumb per swipe and a 14.1 cm tall screen, which is a 6.1 inch phone."))];
  },

  skips() {
    return [...head("skips", `${n(S.gone3 / S.swipes * 100)}% of videos got 3 seconds or less from you.`, {}),
      h("div", { class: "pad cols" }, h("div", {}, h("h2", {}, "How long you gave them"), bars(S.dwell.map((x, i) => [x.label, x.n, i < 2]), Math.max(...S.dwell.map(x => x.n)), 90)),
        h("div", {}, h("h2", {}, "You're hard to please"), p(`Half of everything lasted ${S.medianSecs} seconds or less.`), S.finished > 0 && p(`TikTok says you watched ${n(S.finished)} videos to the end, counted since you joined. In a study of 347 TikTok users, most finished 30 to 50%.`), p(`Your fastest minute had ${S.minute.n} videos in it, on ${long(parse(S.minute.at))} at ${S.minute.at.slice(11, 16)}. Your busiest hour had ${S.hourRecord.n}.`), S.sprint.n > 4 && p(`On ${long(parse(S.sprint.at))} you skipped ${S.sprint.n} in a row without giving any of them more than 3 seconds.`), h("h2", {}, "What you kept"), p(`Out of every 1,000 videos you liked ${n(S.likes / Math.max(1, S.likeViews) * 1000)}, shared ${n(S.shares / Math.max(1, S.shareViews) * 1000)}, reposted ${n(S.reposts / S.views * 1000)} and saved ${n(S.favs / S.views * 1000)}.`)))];
  },

  hours() {
    return [...head("hours", `You spent ${n(hours)} hours on TikTok. This is what else fits in that.`, {}), h("div", { class: "pad" }, trades())];
  },

  games() {
    const grid = h("div", { class: "cards wrap" }), title = h("span", {}), out = h("b", {});
    const range = h("input", { type: "range", min: 8, max: 120, step: 2, value: gameHours, "aria-label": "Hours per game", oninput: () => go() });
    const go = () => { const x = +range.value, k = Math.floor(hours / x); out.textContent = `${x} hours each`; range.style.setProperty("--v", (x - 8) / 112 * 100 + "%"); title.textContent = `You could have made ${n(k)} ${k === 1 ? "game" : "games"}`; const show = Math.min(k, MAXG); while (grid.children.length > show) grid.lastChild.remove(); for (let i = grid.children.length; i < show; i++) grid.append(h("div", { class: "card flat" }, h("span", { class: "pic" }, cover("game" + i, gameName(i))))); };
    go();
    return [...head("games", `You spent ${n(hours)} hours on TikTok. This is what that buys if a small game takes ${gameHours}.`, {}),
      h("div", { class: "pad" }, h("h2", {}, title), h("label", { class: "slide" }, "Hours per game", range, out), grid,
        h("h2", {}, "Or, with the same hours"), trades())];
  },

  comments() {
    const lines = [...S.comments].reverse().map(c => { let t = c.text || "Sent a sticker or photo"; if (t.length > 300) { const k = t.toLowerCase().split(/side (?:of )?tiktok/).length - 1; t = `${(t.match(/^(.{20,70}?TikTok)/i) || [t.slice(0, 60)])[0]} (x${k})`; } const i = dayOf(c.at); return h("button", { onclick: () => Player.play(i, all), class: !c.text ? "stk" : S.best && c.at === S.best.at ? "star" : "" }, t, h("small", {}, `${long(parse(c.at))}, ${c.at.slice(11, 16)}. ${n(S.daily.videos[i])} videos that day.`)); });
    return [h("div", { class: "lyrics" }, h("p", { class: "lede" }, `${S.comments.length > 1 ? `All ${n(S.comments.length)} of them, newest last.` : "Just the one."} Click a line to play that day.`), lines)];
  },

  friends() {
    const top = S.chats.filter(c => c.vidsOut + c.vidsIn).sort((a, b) => b.vidsOut + b.vidsIn - a.vidsOut - a.vidsIn), m = Math.max(...top.flatMap(c => [c.vidsOut, c.vidsIn])), cols = [[P.red, P.orange], [P.blue, P.sky], [P.mint, P.lime], [P.pink, P.coral], [P.yellow, P.orange], [P.sky, P.pink]];
    return [...head("friends", `You sent ${n(sum(top.map(c => c.vidsOut)))} TikToks in messages and got ${n(sum(top.map(c => c.vidsIn)))} back.`, { meta: `${n(sum(S.chats.map(c => c.sent + c.got)))} messages in ${S.chats.length} chats` }),
      h("div", { class: "pad" }, h("h2", {}, "Your blends"), h("div", { class: "cards wrap blends" }, top.slice(0, 6).map((c, i) => { const pic = h("span", { class: "pic" }), s = svg(pic, "svg", { viewBox: "0 0 200 200" }), r = x => 26 + 44 * Math.sqrt(x / m); svg(s, "rect", { width: 200, height: 200, fill: "#2a2a2a" }); svg(s, "circle", { cx: 74, cy: 100, r: r(c.vidsOut), fill: cols[i][0] }); svg(s, "circle", { cx: 126, cy: 100, r: r(c.vidsIn), fill: cols[i][1], style: "mix-blend-mode:screen" }); return h("div", { class: "card flat" }, pic, h("b", {}, "@" + c.who), h("small", {}, `You sent ${n(c.vidsOut)}, they sent ${n(c.vidsIn)}`)); })),
        h("h2", {}, "Everyone"), h("div", { class: "duo" }, h("div", { class: "hd" }, h("span", {}, "You sent"), h("b", {}), h("span", {}, "They sent")), top.map(c => h("div", {}, h("span", {}, c.vidsOut ? h("i", { style: `width:calc((100% - 46px) * ${c.vidsOut / m})` }) : null, n(c.vidsOut)), h("b", {}, "@" + c.who), h("span", {}, c.vidsIn ? h("i", { style: `width:calc((100% - 46px) * ${c.vidsIn / m})` }) : null, n(c.vidsIn))))),
        S.shareCopy > 0 && p(`You also copied ${n(S.shareCopy)} ${S.shareCopy === 1 ? "link" : "links"} to paste somewhere else.`))];
  },

  async searches() {
    const rows = await table("searches"), on = {}; for (const r of rows) on[r[1].trim().toLowerCase()] ??= r[0];
    // odd little phrases make better tiles than single words, spread over the whole time
    const pool = Object.keys(on).filter(t => t.length < 46 && t.split(/\s+/).length > 1 && dayOf(on[t]) >= 0 && dayOf(on[t]) < S.span).sort((a, b) => b.split(/\s+/).length - a.split(/\s+/).length).slice(0, 72), q = pool.filter((_, i) => i % Math.ceil(pool.length / 24) === 0);
    const tiles = h("div", { class: "tiles blurred" }), peek = h("button", { class: "pill white", onclick: () => { peek.textContent = tiles.classList.toggle("blurred") ? "Show them" : "Hide them"; } }, "Show them");
    const col = ["#3a2f7d", "#5f3432", "#2c4d5a", "#46561f", "#5a4720", "#27423a"];
    tiles.append(...q.map((t, k) => { const i = dayOf(on[t]); return h("button", { style: `background:${col[k % 6]}`, onclick: () => tiles.classList.contains("blurred") ? peek.click() : Player.play(i, all) }, h("b", {}, t), h("small", {}, long(date(i))), cover("day" + i)); }));
    const top = S.topWords.filter(w => w[1] > 2);
    return [...head("searches", `You typed ${n(S.uniqueSearches)} different things.${top.length ? ` Your most used ${top.length > 1 ? "words were" : "word was"} ${top.map(([w, k]) => `${w} (${n(k)})`).join(", ")}.` : ""}`, {}),
      h("div", { class: "pad" }, q.length > 0 && [h("h2", {}, "Some of what you typed"), h("p", {}, peek), tiles], h("a", { class: "pill dark", href: "#more/data" }, "Go to all the tables"))];
  },

  repeat() {
    return [...head("repeat", `One video pulled you back ${S.replays[0].n} times over ${S.replays[0].days} days. The export only has links, so open one to see what it was.`, {}),
      h("div", { class: "tracks" }, h("div", { class: "track th rp" }, h("span", { class: "no" }, "#"), h("span", {}, "Video"), h("span", {}, ""), h("span", { class: "vd" }, "Days"), h("span", { class: "ln" }, "Plays")), S.replays.map((r, i) => h("a", { class: "track rp", href: `https://www.tiktok.com/@/video/${r.id}`, target: "_blank", rel: "noreferrer noopener" }, h("span", { class: "no" }, h("i", {}, i + 1), icon("play")), h("span", { class: "nm" }, h("b", {}, `Video ending ${r.id.slice(-5)}`), h("small", {}, "Opens on TikTok")), h("span", { class: "rb" }, h("i", { style: `width:${r.n / S.replays[0].n * 100}%` })), h("span", { class: "vd" }, r.days), h("span", { class: "ln" }, r.n))))];
  },

  phone() {
    const net = S.network, tot = sum(Object.values(net)), some = (k, one, many) => `${n(k)} ${k === 1 ? one : many}`, wifi = net["Wi-Fi"] || 0;
    return [...head("phone", S.opens ? `${n(S.opens)} launches in ${S.openDays} days. While you're awake, that's one every ${n(960 / opensADay)} minutes.` : `You sat down to scroll ${n(S.sittings)} times, about ${n(opensADay)} a day.`, {}),
      h("div", { class: "pad cols" }, h("div", {}, h("h2", {}, "Your side"), tot > 0 && p(`${n(wifi / tot * 100)}% of logins were on Wi-Fi, from ${some(S.ips, "IP address", "IP addresses")}. TikTok saw ${some(S.phones, "phone", "phones")}, ${some(S.systems, "system version", "system versions")} and ${some(S.appVersions, "version", "versions")} of its own app.`), p(`You posted ${some(S.posts, "video", "videos")}, looked at ${some(S.shop, "thing", "things")} in the shop and ordered ${S.orders || "none"}.`), p(`You tapped ${some(S.ads, "ad", "ads")} and dropped into ${some(S.live, "live stream", "live streams")}. You follow ${some(S.following, "account", "accounts")} and ${n(S.followers)} follow you.`), S.limit && p(`Your daily screen time limit is ${S.limit === "Off" ? "switched off" : "on"}.`)),
        S.brands.length > 0 && h("div", {}, h("h2", {}, "Who told TikTok about you"), p("Other companies report what you do in their apps and sites."), bars(S.brands.map(([b, k], i) => [b, k, !i]), S.brands[0][1], 150)))];
  },

  data() {
    const SIZE = 100, body = h("tbody"), hd = h("thead"), count = h("span", { "aria-live": "polite" }), at = h("span"), box = h("div", { class: "table" }, h("table", {}, hd, body)); let tab, rows = [], pg = 0, wait;
    const q = h("input", { type: "search", placeholder: "Filter this table", "aria-label": "Filter this table", oninput: () => { clearTimeout(wait); wait = setTimeout(filter, 150); } }), un = h("input", { type: "checkbox", onchange: () => render() });
    const prev = h("button", { class: "pill dark", onclick: () => { pg--; render(); } }, "Newer"), next = h("button", { class: "pill dark", onclick: () => { pg++; render(); } }, "Older");
    const render = () => { body.replaceChildren(...rows.slice(pg * SIZE, pg * SIZE + SIZE).map(r => h("tr", {}, r.map((x, i) => { const priv = tab.private.includes(i); return h("td", { class: priv && !un.checked ? "hide" : "" }, /^https:\/\//.test(x) && !priv ? link(x.replace(/^https:\/\/(www\.)?/, "").slice(0, 80), x) : x || (i ? "" : "no date")); })))); const k = Math.max(1, Math.ceil(rows.length / SIZE)); count.textContent = `${n(rows.length)} rows`; at.textContent = `Page ${n(pg + 1)} of ${n(k)}`; prev.disabled = !pg; next.disabled = pg >= k - 1; box.scrollTop = 0; };
    const filter = async () => { const t = tab, a = await table(t.key); if (t !== tab) return; const s = q.value.trim().toLowerCase(); rows = s ? a.filter(r => r.some(x => String(x).toLowerCase().includes(s))) : a; pg = 0; hd.replaceChildren(h("tr", {}, t.cols.map(c => h("th", {}, c)))); render(); };
    const chips = h("div", { class: "chips" }, INDEX.map(t => h("button", { class: "chip", "data-k": t.key, onclick: () => open(t) }, `${t.name} (${n(t.n)})`)));
    const open = t => { if (tab) q.value = ""; tab = t; [...chips.children].forEach(b => b.setAttribute("aria-pressed", b.dataset.k === t.key)); count.textContent = "Loading"; return filter(); };
    open(INDEX.find(t => t.key === "watched") || INDEX[0]);
    return [...head("data", "Every row in your export. Messages, searches, IP addresses and your details stay blurred until you ask.", {}), h("div", { class: "pad" }, chips, h("div", { class: "tools" }, q, h("label", {}, un, " Show private columns"), count), box, h("div", { class: "pager" }, prev, at, next))];
  },

  method() {
    return [...head("method", "Where every number comes from.", {}), h("div", { class: "pad prose" },
      p(`Hours come from the gap between one video and the next. Five quiet minutes ends a sitting, and time between leaving and reopening the app isn't counted. A cutoff of 2 or 10 minutes gives ${n(S.secsLow / 3600)} or ${n(S.secsHigh / 3600)} hours, so ${n(hours)} is a good estimate, not a stopwatch.`),
      p(`The file lists ${n(S.rawRows)} watch records. TikTok often writes the same video twice in a row, so those were merged into ${n(S.views)}. A swipe is one video changing to another inside a sitting, which gives ${n(S.swipes)}. ${n(S.sameSecond)} of those landed in the same second as the one before.`),
      p("The 6 cm per swipe is from ", link("WhistleOut's thumb test", "https://www.whistleout.com/CellPhones/Guides/signs-you-scroll-too-much"), ". It's one person's thumb and there's no lab study behind it, so your real distance could be different."),
      p("The 30 to 50% finish rate is from ", link("a TU Delft study", "https://pure.tudelft.nl/ws/portalfiles/portal/209246642/3613904.3642433.pdf"), ". The 1 h 37 min daily average is from ", link("Exploding Topics", "https://explodingtopics.com/blog/time-spent-on-tiktok"), "."),
      p(dev && `The ${gameHours} hours per game is a guess to start from. Move the slider to whatever yours take. `, `The stories cover up to the last 365 days, and the tables cover the whole file.`),
      S.chats.length > 0 && p("Messages and emoji are counted from your private chats, plus your comments for the emoji. Skin tones count as the same one. Group chats are left out of the message count, and these cover the whole file, not just the last year."),
      p("Your streak is the most days in a row with at least one video. If the file is missing days, the real one could be longer."),
      p("Your type is the one you clear by the most. Each has a bar: 29% of your time after 22:00 for Night owl, 17% from 5:00 to 9:00 for Early bird, 12.5% from noon to 14:00 for Lunch breaker, 29% on weekends for Weekender, 40% of videos gone in 3 seconds for Speed skipper, 20 minutes a sitting for Binge watcher, 1 in 50 videos sent for Sender and 1 in 20 liked for Liker. Night owl, Early bird and Weekender are what you'd get by scrolling evenly all day and all week. The rest were picked by hand, so it's for fun."),
      (S.likesFrom || S.sharesFrom) && p([S.likesFrom && `Likes go back to ${long(parse(S.likesFrom))} in the file.`, S.sharesFrom && `Shares go back to ${long(parse(S.sharesFrom))}.`].filter(Boolean).join(" ")),
      p("In the songs, one video is one sixteenth note. Its length sets the pitch: under a second is a high tick, over 20 seconds is a long chord. The bass and drums are added."),
      p("Times are in your computer's time zone unless you picked another. This runs on your own computer and nothing is uploaded."))];
  },
};
const store = {}, table = k => store[k] ??= fetch(`data/archive/${k}.json`).then(r => r.json());


let turn = 0; const L = Object.fromEntries(LISTS.map(x => [x.key, x]));
export const show = async key => { const me = ++turn; watchers = []; redraw = []; const kids = await PAGES[key](); if (me !== turn) return; main.replaceChildren(...kids.flat().filter(Boolean)); main.scrollTop = 0; redraw.forEach(f => f()); mark(); };
export const title = key => L[key].name;
Player.onChange(mark); let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => redraw.forEach(f => f()), 120); });
