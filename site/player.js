// Each day is a song and each video is one step in it. Quick skips tick high and short, long watches ring low.
import { S, V, SEC, IDS, START, $, h, icon, cover, clock, n, hm, WD, wday, long, date, fit, toast, calm } from "./core.js";
const STEP = 60 / 112 / 4, ROOTS = [110, 87.31, 130.81, 98], CHORDS = [[0, 3, 7, 10, 12, 15], [0, 4, 7, 11, 12, 16], [0, 4, 7, 9, 12, 16], [0, 4, 7, 9, 12, 14]];
let ctx, master, bus, noise, day = -1, pos = 0, t0 = 0, next = 0, playing = false, timer, order = S.daily.videos.map((_, i) => i), vol = .7, ui = {};
const listeners = new Set();
export const onChange = f => listeners.add(f);
const tell = () => listeners.forEach(f => f());
const size = () => START[day + 1] - START[day];
const now = () => playing ? Math.max(0, Math.min(size(), (ctx.currentTime - t0) / STEP)) : pos;
export const state = () => ({ day, playing, at: Math.min(size() - 1, Math.floor(now())) });

const setup = () => {
  if (ctx) return ctx.resume();
  ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = vol * vol;
  const squash = ctx.createDynamicsCompressor(); master.connect(squash).connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * .1, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
};
const newBus = () => {
  if (bus) { const old = bus; old.gain.setTargetAtTime(0, ctx.currentTime, .02); setTimeout(() => old.disconnect(), 200); }
  bus = ctx.createGain(); bus.connect(master);
  const echo = ctx.createDelay(1), back = ctx.createGain(); echo.delayTime.value = STEP * 3; back.gain.value = .26; bus.connect(echo); echo.connect(back); back.connect(echo); back.connect(master);
};
const tone = (t, f, dur, gain, type) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(bus); o.start(t); o.stop(t + dur + .02); };
const hit = (t, gain) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = "highpass"; f.frequency.value = 7000; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.001, t + .05); s.connect(f).connect(g).connect(bus); s.start(t); };
const kick = t => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + .11); g.gain.setValueAtTime(.55, t); g.gain.exponentialRampToValueAtTime(.001, t + .24); o.connect(g).connect(bus); o.start(t); o.stop(t + .26); };
const step = (i, t) => {
  const bar = Math.floor(i / 16) % 4, s = SEC[START[day] + i], up = k => ROOTS[bar] * 2 ** (CHORDS[bar][k % 6] / 12);
  if (i % 4 === 0) kick(t); if (i % 4 === 2) hit(t, .13);
  if (i % 8 === 0 || i % 16 === 6) tone(t, ROOTS[bar] / 2 * (i % 16 === 6 ? 1.5 : 1), .34, .3, "triangle");
  if (s <= 1) tone(t, up(i % 6) * 4, .09, .055, "triangle");
  else if (s <= 5) tone(t, up((i + s) % 6) * 4, .2, .1, "triangle");
  else if (s <= 20) tone(t, up(s % 6) * 2, .42, .15, "triangle");
  else { tone(t, up(s % 3) * 2, .95, .13, "sine"); tone(t, up((s % 3) + 2) * 2, .95, .09, "sine"); }
};
const pump = () => {
  const ahead = document.hidden ? 1.6 : .25;
  while (next < size() && t0 + next * STEP < ctx.currentTime + ahead) { const t = t0 + next * STEP; if (t >= ctx.currentTime - .02) step(next, Math.max(t, ctx.currentTime)); next++; }
  if (ctx.currentTime - t0 > size() * STEP + .4) skip(1);
};
const start = () => { setup(); newBus(); next = Math.floor(pos); t0 = ctx.currentTime + .06 - next * STEP; playing = true; clearInterval(timer); timer = setInterval(pump, 40); frame(); tell(); };
export const pause = () => { if (!playing) return; pos = now(); playing = false; clearInterval(timer); newBus(); paint(); tell(); };
export const load = (i, at = 0) => { day = i; pos = at; wave = null; draw(); };
export const play = (i, list) => {
  if (!S.daily.videos[i]) return toast(`No song for ${long(date(i))}. You didn't open a single TikTok that day.`);
  if (list) order = list; if (i === day) return toggle(); if (playing) { clearInterval(timer); playing = false; }
  load(i); start();
};
export const toggle = () => playing ? pause() : start();
export const skip = d => { const was = playing; if (d < 0 && now() > 24) return seek(0); let k = Math.max(0, order.indexOf(day)); do k = (k + d + order.length) % order.length; while (!S.daily.videos[order[k]]); clearInterval(timer); playing = false; load(order[k]); if (was) start(); else tell(); };
export const seek = x => { const was = playing; if (was) { clearInterval(timer); playing = false; } pos = Math.max(0, Math.min(size() - 1, x)); if (was) start(); else { paint(); tell(); } };
export const shuffle = () => { const list = order.filter(i => S.daily.videos[i] > 40 && i !== day), i = list[Math.floor(Math.random() * list.length)]; const was = playing; clearInterval(timer); playing = false; load(i); if (was) start(); else tell(); };
export const setVolume = v => { vol = v; if (master) master.gain.setTargetAtTime(v * v, ctx.currentTime, .02); };
export const openVideo = () => `https://www.tiktok.com/@/video/${IDS[START[day] + state().at]}`;

/* ---------- bar ---------- */
let wave;
const paint = () => {
  if (!ui.wave || day < 0) return;
  const [g, w, H] = fit(ui.wave), N = Math.max(20, Math.floor(w / 4)), c = size(), p = now() / c;
  wave = wave?.length === N ? wave : Array.from({ length: N }, (_, k) => { const a = START[day] + Math.floor(k / N * c), b = Math.max(a + 1, START[day] + Math.floor((k + 1) / N * c)); let m = 0; for (let i = a; i < b; i++) m += Math.min(60, SEC[i]); return m / (b - a); });
  const lo = Math.min(...wave), hi = Math.max(...wave);
  wave.forEach((x, k) => { const y = H * (.12 + .88 * ((x - lo) / (hi - lo || 1)) ** .8); g.fillStyle = k / N < p ? ui.tint || "#c8ee63" : "#5a5a5a"; g.beginPath(); g.roundRect(k * w / N, (H - y) / 2, w / N * .62, y, 1.5); g.fill(); });
  const i = START[day] + state().at; ui.t.textContent = clock(V[i]); ui.end.textContent = clock(V[START[day + 1] - 1]);
  ui.wave.setAttribute("aria-valuenow", Math.floor(now()) + 1); ui.wave.setAttribute("aria-valuemax", c); ui.wave.setAttribute("aria-valuetext", `Video ${n(state().at + 1)} of ${n(c)}, at ${clock(V[i])}`);
};
const frame = () => { if (!playing) return; paint(); setTimeout(() => requestAnimationFrame(frame), calm ? 400 : 40); };
const btn = (k, label, f, cls = "") => h("button", { class: "ic " + cls, "aria-label": label, onclick: f }, icon(k));
const draw = () => {
  $("#player .what").replaceChildren(cover("day" + day), h("div", {}, h("b", { class: "t" }, `${WD[wday(day)]} ${long(date(day))}`), h("span", {}, `${n(S.daily.videos[day])} videos, ${hm(S.daily.secs[day])}`)));
  paint(); tell();
};
// what the background listens to: the kick, and how long the current video was watched
export const pulse = () => { if (!playing) return [0, 0]; const t = Math.max(0, (ctx.currentTime - t0) / STEP), s = SEC[START[day] + Math.min(size() - 1, Math.floor(t))]; return [Math.exp(-3.2 * (t / 4 % 1)), Math.min(1, Math.log2(1 + s) / 6) * Math.exp(-1.5 * (t % 1))]; };
export const tint = c => { ui.tint = c; paint(); };
export const repaint = () => paint();
export const mount = () => {
  const play = btn("play", "Play", toggle, "main");
  ui = { t: h("span", { class: "time" }), end: h("span", { class: "time" }), wave: h("canvas", { class: "wave", role: "slider", tabindex: 0, "aria-label": "Position in the day", "aria-valuemin": 1 }) };
  const at = e => { const r = ui.wave.getBoundingClientRect(); return (e.clientX - r.left) / r.width * size(); };
  let drag = false;
  ui.wave.addEventListener("pointerdown", e => { drag = true; ui.wave.setPointerCapture(e.pointerId); seek(at(e)); });
  ui.wave.addEventListener("pointermove", e => { if (drag) seek(at(e)); }); ui.wave.addEventListener("pointerup", () => { drag = false; }); ui.wave.addEventListener("pointercancel", () => { drag = false; });
  ui.wave.addEventListener("keydown", e => { const d = { ArrowRight: 16, ArrowLeft: -16 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); seek(now() + d); } });
  let before = vol; const vb = btn("sound", "Mute", () => { const v = vol ? 0 : before || .7; if (vol) before = vol; range.value = v; setVolume(v); mark(); }), range = h("input", { type: "range", min: 0, max: 1, step: .01, value: vol, "aria-label": "Volume", oninput: e => { setVolume(+e.target.value); mark(); } });
  const mark = () => { vb.replaceChildren(icon(vol ? "sound" : "mute")); range.style.setProperty("--v", vol * 100 + "%"); }; mark();
  $("#player").replaceChildren(h("div", { class: "what" }), h("div", { class: "ctl" }, h("div", { class: "btns" }, btn("shuffle", "Random day", shuffle), btn("prev", "Previous day", () => skip(-1)), play, btn("next", "Next day", () => skip(1))), h("div", { class: "seek" }, ui.t, ui.wave, ui.end)), h("div", { class: "vol" }, vb, range));
  onChange(() => { play.replaceChildren(icon(playing ? "pause" : "play")); play.setAttribute("aria-label", playing ? "Pause" : "Play"); document.body.classList.toggle("playing", playing); });
  addEventListener("resize", paint);
};
