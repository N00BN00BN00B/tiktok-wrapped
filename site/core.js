import { thermal, wash } from "./field.js";
const get = (f, as) => fetch("data/" + f).then(r => { if (!r.ok) throw new Error(f); return r[as](); });
export const [S, V, SEC, IDS, INDEX] = await Promise.all([
  get("stats.json", "json"), get("plot.bin", "arrayBuffer").then(b => new Uint32Array(b)), get("secs.bin", "arrayBuffer").then(b => new Uint16Array(b)),
  get("ids.bin", "arrayBuffer").then(b => new BigUint64Array(b)), get("archive.json", "json"),
]);

export const $ = (s, el = document) => el.querySelector(s);
export const n = (x, d = 0) => x.toLocaleString("en", { maximumFractionDigits: d, minimumFractionDigits: d });
export const sum = a => a.reduce((x, y) => x + y, 0);
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const DAY = 864e5, D0 = Date.parse(S.from + "T00:00:00Z");
export const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const WD = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const date = i => new Date(D0 + i * DAY);
export const parse = s => new Date(s.slice(0, 10) + "T00:00:00Z");
export const dayOf = s => Math.round((parse(s) - D0) / DAY);
export const wday = i => (date(i).getUTCDay() + 6) % 7;
export const short = d => `${d.getUTCDate()} ${MON[d.getUTCMonth()]}`;
export const long = d => `${d.getUTCDate()} ${LONG[d.getUTCMonth()]}`;
const two = x => String(Math.floor(x)).padStart(2, "0");
export const clock = s => `${two(s / 3600 % 24)}:${two(s % 3600 / 60)}`;
export const hm = s => { const m = Math.round(s / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
export const len = s => `${s >= 3600 ? Math.floor(s / 3600) + ":" + two(s % 3600 / 60) : Math.floor(s / 60)}:${two(s % 60)}`;

export const h = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (k === "class") e.className = v; else if (k === "style") e.style.cssText = v; else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...kids.flat(Infinity).filter(x => x != null && x !== false));
  return e;
};
export const svg = (parent, tag, attrs, text) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; parent.append(e); return e; };
const PATHS = {
  play: "M7 4.200v15.600a1 1 0 0 0 1.500.860l13-7.800a1 1 0 0 0 0-1.720l-13-7.800A1 1 0 0 0 7 4.200z", pause: "M6 4h4.500v16H6zM13.500 4H18v16h-4.500z",
  next: "M5 4.500v15l11-7.500zM17 4.500h2.500v15H17z", prev: "M19 4.500v15L8 12zM4.500 4.500H7v15H4.500z",
  shuffle: "M16 4l5 4-5 4V9.200h-2.200L6.500 18H3v-2.300h2.400L12.700 6.900H16zM3 6.900h3.500l2.300 2.800-1.500 1.800-1.900-2.300H3zM16 12.500l5 4-5 4v-2.900h-3.400l-2.200-2.700 1.500-1.800 1.800 2.200H16z",
  sound: "M3 9v6h4l5 4.500v-15L7 9zM15 8.200a5 5 0 0 1 0 7.600M17.500 5.500a8.500 8.500 0 0 1 0 13", mute: "M3 9v6h4l5 4.500v-15L7 9zM16 9l5 6M21 9l-5 6",
  close: "M5 5l14 14M19 5 5 19", up: "M5 15.500 12 8.500l7 7", down: "M5 8.500l7 7 7-7", grid: "M4 4h6.500v6.500H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM13.500 13.500H20V20h-6.500z", home: "M12 3 3 10.500V21h6v-6h6v6h6V10.500z", lib: "M4 3h2.500v18H4zM9 3h2.500v18H9zM14 4l2.400-.7 5 17-2.400.7z", list: "M4 5h16v3H4zM4 10.500h16v3H4zM4 16h16v3H4z",
};
export const icon = k => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); svg(s, "path", { d: PATHS[k], ...(/sound|mute|close|up|down/.test(k) ? { stroke: "currentColor", "stroke-width": 1.8, "stroke-linecap": "round", ...(/close|up|down/.test(k) ? { fill: "none" } : { "fill-rule": "evenodd", "fill-opacity": 0 }) } : {}) }); return s; };
export const fit = c => { const r = c.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2); c.width = Math.max(1, Math.round(r.width * k)); c.height = Math.max(1, Math.round(r.height * k)); const g = c.getContext("2d"); g.setTransform(k, 0, 0, k, 0, 0); return [g, r.width, r.height]; };

const tipEl = $("#tip");
export const tip = (e, text) => {
  if (!text) { tipEl.style.opacity = 0; return; }
  tipEl.textContent = text; tipEl.style.opacity = 1;
  const r = tipEl.getBoundingClientRect(), x = Math.min(e.clientX + 16, innerWidth - r.width - 8), y = e.clientY + 18 + r.height > innerHeight ? e.clientY - r.height - 12 : e.clientY + 18;
  tipEl.style.transform = `translate(${Math.max(8, x)}px, ${y}px)`;
};
export const hover = (el, text) => { el.addEventListener("pointermove", e => tip(e, text)); el.addEventListener("pointerleave", () => tip()); return el; };
let tt; export const toast = t => { const e = $("#toast"); e.textContent = t; e.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => e.classList.remove("on"), 3200); };

/* ---------- derived ---------- */
export const hours = S.secs / 3600, gameHours = 16, swipesTo = [];
S.daily.swipes.reduce((a, x) => (swipesTo.push(a + x), a + x), 0);
export const feedKm = S.swipes * S.screenCm / 1e5, thumbKm = S.swipes * S.thumbCm / 1e5;
export const START = new Uint32Array(S.span + 1).fill(V.length);
for (let i = V.length - 1; i >= 0; i--) START[Math.floor(V[i] / 86400)] = i;
for (let i = S.span - 1; i >= 0; i--) if (!S.daily.videos[i]) START[i] = START[i + 1];
export const perDay = {};
for (const k in S.marks) { perDay[k] = new Array(S.span).fill(0); for (const t of S.marks[k]) { const d = Math.floor(t / 86400); if (d >= 0 && d < S.span) perDay[k][d]++; } }
export const ranked = S.daily.videos.map((v, i) => i).filter(i => S.daily.videos[i]).sort((a, b) => S.daily.videos[b] - S.daily.videos[a]);
const drawn = ["Sleep per Night", "Grass per Touch", "Thumb Evolution", "Attention Span", "Speed Laundry Escape", "Unread DM per Day", "Fridge Check Tower", "Snooze per Alarm", "Couch Evolution", "Battery Escape", "Matcha per Step", "Tab per Click", "Homework Escape", "Shower Thought", "Kebab per Punch", "Blink per Hour", "Neck Pain Tower", "Deadline Escape", "Bucket Hat Evolve", "Water per Sip", "Pigeon per Step", "Traffic Escape", "Wi-Fi Bar Tower", "Sock per Wash", "Rain Escape", "Mum Call per Week", "Gym Day Evolution", "Bus Stop Escape", "Tea per Break", "Bug per Fix", "Inbox Escape", "Photo per Lunch", "Seagull Evolution", "Queue Escape", "Crumb per Bite", "Yawn per Meeting", "Lamp Evolution", "Chair Spin Tower", "Moth Escape", "Excuse per Task", "Spoon Evolution", "Receipt per Shop", "Echo per Shout", "Parking Escape", "Toast per Slice", "Cloud Evolution", "Elbow per Door", "Ladder Escape", "Puddle per Jump", "Screen Time Escape"];

// real Roblox games if wrapped.py could fetch some, made-up ones if not
const real = await get("games.json", "json").catch(() => []);
export const gameName = i => real.length ? real[i % real.length] : `+1 ${drawn[i % drawn.length]}`, MAXG = 60;
// app launches if TikTok logged them, sittings if not
export const opensADay = S.opens ? S.opens / S.openDays : S.sittings / S.activeDays;

/* ---------- cover art: drawn in white, then given the same glow as the background ---------- */
export const P = { coral: "#fb8f86", blue: "#86b8f5", sky: "#a9ecf5", orange: "#ffc763", lime: "#c8ee63", pink: "#a39cff", yellow: "#ffc763", mint: "#22d45e", red: "#fb6a60" };
export const TINT = { lilac: "#a9a2ff", lime: "#c8ee63", salmon: "#ff978d", ice: "#a9ecf5", apricot: "#ffc763" };
const PALS = ["iris", "coral", "acid", "night"];
export const wide = (z, w = 900) => `${w} ultra-expanded ${z}px system-ui, "Arial Black", sans-serif`, thin = z => `800 condensed ${z}px "Helvetica Neue", "Arial Narrow", sans-serif`;

// weeks as ridges, time of day as angle
const Q = 96, OFF = wday(0); export const WEEKS = Math.floor((S.span - 1 + OFF) / 7) + 1;
const bins = Array.from({ length: WEEKS }, () => new Float32Array(Q));
for (const v of V) bins[Math.floor((Math.floor(v / 86400) + OFF) / 7)][Math.floor(v % 86400 / 900)]++;
const blurred = bins.map(b => b.map((_, k) => (b[(k + Q - 1) % Q] + 2 * b[k] + b[(k + 1) % Q]) / 4));
// a short export has few weeks, so repeat them until there is a whole thumb
const again = WEEKS < 16 ? Math.ceil(28 / WEEKS) : 1, soft = blurred.flatMap(b => Array(again).fill(b)), W = soft.length;
export const print = (g, cx, cy, R, N = 300, fat = 1) => {
  const step = R * .955 / W, pt = (r, a) => { const u = r / R, w = 1 + .026 * Math.sin(2 * a + 3.4 * u) + .02 * Math.sin(3 * a - 4 * u + 1); return [cx + Math.sin(a) * r * w * .79, cy - Math.cos(a) * r * w * 1.04]; };
  const at = (row, x) => { const i = Math.floor(x) % Q, f = x - Math.floor(x); return row[i] * (1 - f) + row[(i + 1) % Q] * f; }, th = v => step * Math.min(.46, .05 + .055 * Math.sqrt(v)) * fat;
  for (let i = 0; i < W; i++) { const r = R * (.045 + .955 * (i + .5) / W); for (let k = 0; k < N; k++) { const v0 = at(soft[i], k / N * Q), v1 = at(soft[i], (k + 1) / N * Q); if (v0 < .4 && v1 < .4) continue; const a0 = k / N * 2 * Math.PI, a1 = (k + 1.2) / N * 2 * Math.PI; g.beginPath(); g.moveTo(...pt(r - th(v0), a0)); g.lineTo(...pt(r + th(v0), a0)); g.lineTo(...pt(r + th(v1), a1)); g.lineTo(...pt(r - th(v1), a1)); g.fill(); } }
};
// textures for the background: the whole year as a landscape, and the weeks for the thumbprint
export const maps = () => {
  const H = S.span, a = new Float32Array(Q * H); for (const v of V) { const t = v - 18000, d = Math.floor(t / 86400); if (d >= 0) a[d * Q + Math.floor((t - d * 86400) / 900)]++; }
  const blur = (src, sx, sy) => { const out = new Float32Array(src.length), ker = s => { const r = Math.ceil(s * 2.5); return Array.from({ length: 2 * r + 1 }, (_, i) => [i - r, Math.exp(-((i - r) ** 2) / (2 * s * s))]); }, run = (s, f) => { const k = ker(s), z = sum(k.map(x => x[1])); return (x, y) => sum(k.map(([o, w]) => w * f(x, y, o))) / z; };
    const t = new Float32Array(src.length), fx = run(sx, (x, y, o) => src[y * Q + (x + o + Q) % Q]), fy = run(sy, (x, y, o) => t[Math.min(H - 1, Math.max(0, y + o)) * Q + x]); for (let y = 0; y < H; y++) for (let x = 0; x < Q; x++) t[y * Q + x] = fx(x, y); for (let y = 0; y < H; y++) for (let x = 0; x < Q; x++) out[y * Q + x] = fy(x, y); return out; };
  const b = blur(a, 1.5, 1.7), top = [...b].sort((x, y) => y - x)[Math.floor(b.length * .012)] || 1, days = Uint8Array.from(b, v => Math.min(255, (v / top) ** .62 * 255));
  const RW = Math.max(32, W + 1), weeks = new Uint8Array(98 * RW), wt = Math.max(...soft.map(r => Math.max(...r))) * .7; for (let y = 0; y < RW; y++) for (let x = 0; x < 98; x++) weeks[y * 98 + x] = Math.min(255, soft[Math.min(W - 1, y)][(x + Q - 1) % Q] / wt * 255);
  return { days, rows: H, weeks };
};

const burst = (g, s, i) => { const N = 72, b = new Array(N).fill(0); for (let k = START[i]; k < START[i + 1]; k++) b[Math.floor(V[k] % 86400 / 86400 * N)]++; const m = Math.max(1, ...b); g.lineWidth = s * .018; g.lineCap = "round"; b.forEach((x, k) => { if (!x) return; const a = (k + .5) / N * 2 * Math.PI, r0 = s * .2, r1 = s * (.21 + .28 * Math.sqrt(x / m)); g.beginPath(); g.moveTo(s / 2 + Math.sin(a) * r0, s / 2 - Math.cos(a) * r0); g.lineTo(s / 2 + Math.sin(a) * r1, s / 2 - Math.cos(a) * r1); g.stroke(); }); };
const glyph = (t, z, f = thin) => (g, s) => { g.font = f(s * z); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, s / 2, s * .54); };
const ring = (g, x, y, r, w) => { g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };
const ART = {
  days: ["iris", (g, s) => print(g, s / 2, s / 2, s * .46, 300, .62), { blur: .0035, gain: 1.05 }],
  every: ["night", (g, s) => { for (let k = 0; k < V.length; k += 2) { const v = V[k] - 18000, d = Math.floor(v / 86400); g.fillRect((v / 86400 - d) * s, (d + 1) / (S.span + 1) * s, 1.6, 1.4); } }, { blur: .012, gain: 1.6 }],
  when: ["iris", (g, s) => { const m = Math.max(...S.hourSecs); S.hourSecs.forEach((x, k) => g.fillRect(s * (.08 + k * .035), s * (.88 - x / m * .72), s * .026, s * x / m * .72)); }, { blur: .014 }],
  deep: ["coral", (g, s) => { g.lineWidth = s * .09; g.lineJoin = "round"; g.beginPath(); swipesTo.forEach((x, i) => g.lineTo(i / Math.max(1, S.span - 1) * s, s * .08 + x / S.swipes * s * .84)); g.stroke(); }, { blur: .035, gain: 1.5 }],
  skips: ["acid", (g, s) => { for (let k = 0; k < 3; k++) { const x = s * (.14 + k * .24), r = s * .2; g.globalAlpha = 1 - k * .22; g.beginPath(); g.moveTo(x, s / 2 - r); g.lineTo(x + r * 1.2, s / 2); g.lineTo(x, s / 2 + r); g.fill(); } g.globalAlpha = 1; }, { blur: .025 }],
  games: ["coral", glyph("+1", .72), { blur: .022 }],
  comments: ["acid", (g, s) => { g.beginPath(); g.roundRect(s * .14, s * .18, s * .72, s * .48, s * .12); g.moveTo(s * .3, s * .6); g.lineTo(s * .3, s * .86); g.lineTo(s * .56, s * .62); g.fill(); g.fillStyle = "#000"; for (const x of [.32, .5, .68]) { g.beginPath(); g.arc(s * x, s * .42, s * .045, 0, 7); g.fill(); } }, { blur: .018 }],
  friends: ["night", (g, s) => { g.globalAlpha = .62; for (const x of [.36, .64]) { g.beginPath(); g.arc(s * x, s / 2, s * .25, 0, 7); g.fill(); } g.globalAlpha = 1; }, { blur: .03 }],
  searches: ["iris", (g, s) => { ring(g, s * .43, s * .43, s * .22, s * .1); g.lineCap = "round"; g.beginPath(); g.moveTo(s * .61, s * .61); g.lineTo(s * .8, s * .8); g.stroke(); }, { blur: .025 }],
  repeat: ["acid", (g, s) => { for (let k = 0; k < 5; k++) ring(g, s / 2, s / 2, s * (.06 + k * .09), s * .042); }, { blur: .016 }],
  phone: ["coral", (g, s) => { g.lineWidth = s * .06; g.beginPath(); g.roundRect(s * .3, s * .13, s * .4, s * .74, s * .08); g.stroke(); glyph(n(opensADay), .28)(g, s); }, { blur: .016 }],
  data: ["night", (g, s) => { for (let r = 0; r < 7; r++) for (const [x, w] of [[.1, .16], [.32, .2 + (r * 37 % 11) / 40], [.76, .1 + (r * 53 % 7) / 60]]) g.fillRect(s * x, s * (.13 + r * .112), s * w, s * .05); }, { blur: .014 }],
  method: ["iris", glyph("?", .74), { blur: .024 }],
};
const cache = {};
export const artCanvas = (key, s = 320) => cache[key + s] ??= (() => {
  if (/^day\d/.test(key)) { const i = +key.slice(3), c = thermal(s, s, PALS[i % 4], (g, s) => burst(g, s, i), { blur: .012, gain: 1.7 }), g = c.getContext("2d"); g.fillStyle = "#fff"; g.font = thin(s * .2); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(date(i).getUTCDate(), s / 2, s * .515); return c; }
  if (/^game\d/.test(key)) { const i = +key.slice(4), c = wash(s, s, PALS[i * 3 % 4], i * 1.7 + 1, { hole: .7 }), g = c.getContext("2d"), f = g.createLinearGradient(0, s * .3, 0, s); f.addColorStop(0, "rgba(23,23,23,0)"); f.addColorStop(.62, "rgba(23,23,23,.92)"); g.fillStyle = f; g.fillRect(0, 0, s, s); g.fillStyle = "#fff"; let z = s * .2; const w = gameName(i).slice(3).split(" "), l = w.length > 2 ? [w.slice(0, -1).join(" "), w.at(-1)] : w; g.font = thin(z); while (Math.max(...l.map(x => g.measureText(x).width)) > s * .86) g.font = thin(--z); l.forEach((x, k) => g.fillText(x, s * .07, s * .92 - (l.length - 1 - k) * z * .95)); g.font = thin(s * .34); g.fillText("+1", s * .06, s * .36); return c; }
  if (/^who\d/.test(key)) { const c = S.chats[+key.slice(3)], m = Math.max(...S.chats.flatMap(x => [x.vidsOut, x.vidsIn])), r = x => .13 + .25 * Math.sqrt(x / m); return thermal(s, s, PALS[+key.slice(3) % 4], (g, s) => { g.globalAlpha = .7; g.beginPath(); g.arc(s * .36, s * .42, s * r(c.vidsOut), 0, 7); g.fill(); g.beginPath(); g.arc(s * .66, s * .62, s * r(c.vidsIn), 0, 7); g.fill(); g.globalAlpha = .4; for (let k = 1; k < 5; k++) ring(g, s * .36, s * .42, s * (r(c.vidsOut) + k * .1), s * .03); }, { blur: .035, gain: 1.35 }); }
  const [pal, draw, o] = ART[key]; return thermal(s, s, pal, draw, o);
})();
const urls = {}; export const art = key => urls[key] ??= real.length && /^game\d/.test(key) ? `data/games/${key.slice(4) % real.length}.webp` : artCanvas(key).toDataURL("image/jpeg", .9);
export const cover = (key, alt = "") => h("img", { src: art(key), alt, class: "cover", draggable: "false" });
