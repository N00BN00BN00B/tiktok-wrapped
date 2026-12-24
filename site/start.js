// The first screen. Takes the export, shows each check as it passes, then hands over to the stories.
import { print } from "./print.js";

const root = document.querySelector("#start"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const wait = ms => new Promise(r => setTimeout(r, calm ? 0 : ms));
const day = (s, year) => new Date(s + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", ...(year && { year: "numeric" }) });
const size = b => b > 1e6 ? `${Math.round(b / 1e5) / 10} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`;
const stories = () => import("./app.js");

let fx, busy = false, found = [], last = false, asked = false, box;

// headline words come out of a blur one after the other, then the rest follows
const screen = (name, lines, ...rest) => {
  let k = 0; const words = lines.map(l => el("span", { className: "row" }, ...l.split(" ").flatMap((w, i) => { const s = el("span", { className: "w", textContent: w }); s.style.animationDelay = `${.13 * k++}s`; return i ? [" ", s] : [s]; })));
  const next = el("div", { className: "screen " + name }, el("h1", { ariaLabel: lines.join(" ") }, ...words), ...rest.filter(Boolean)); [...next.children].slice(1).forEach((c, i) => c.style.setProperty("--d", `${.13 * k + .15 + i * .14}s`));
  box?.remove(); box = next; root.append(next); return next;
};
const say = (...t) => el("p", { className: "say" }, ...t.flatMap((x, i) => i ? [el("br"), x] : [x]));
const button = (text, onclick, cls = "main") => el("button", { className: cls, textContent: text, onclick });
const pick = el("input", { type: "file", accept: ".zip,.json,.txt", hidden: true, onchange: () => { if (pick.files[0]) load(pick.files[0]); pick.value = ""; } });

const ask = () => {
  busy = false; fx?.to("print");
  const files = found.map(f => { const b = button("", () => read("use", f.name, f.name), "file"); b.append(el("b", { textContent: f.name }), el("span", { textContent: `${day(f.day)}, ${size(f.size)}` })); return b; });
  const links = el("div", { className: "links" }, ...(files.length ? [button("Choose another file", () => pick.click(), "link")] : []), ...(last ? [button("Open the last one", () => asked ? leave() : roblox(), "link")] : []), button("I don't have it yet", how, "link"), button("Try it with made-up data", () => read("demo", "", "Made-up data"), "link"));
  if (files.length) screen("begin pick", ["Is it", files.length > 1 ? "one of these?" : "this one?"], say(`${files.length > 1 ? "They were" : "It was"} in your Downloads. You can also drop one here.`), el("div", { className: "files" }, ...files), links);
  else screen("begin", ["Drop your", "TikTok data"], say("The zip TikTok sent you.", "It stays on this computer."), button("Choose the file", () => pick.click()), links);
};

const how = () => {
  fx?.to("away");
  const steps = ["Open Settings and privacy", "Tap Account, then Download your data", "Change the file format to JSON", "Tap Select all, then Request data", "Come back in a few days for the zip"];
  screen("how", ["Get it", "from TikTok"], el("img", { src: "how.webp", alt: "A phone going through these steps in TikTok", width: 360, height: 700 }), el("ol", {}, ...steps.map(t => el("li", { textContent: t }))), button("Back", ask));
};

const WHY = { txt: ["That's the", "TXT version"], empty: ["There's not much", "in that one"], busy: ["One at", "a time"], odd: ["That one", "didn't work"], other: ["That's not", "from TikTok"] };
const sorry = (kind, text) => {
  busy = false; fx?.to("print", true);
  screen("sorry", WHY[kind] ?? WHY.other, say(...text.split("\n")), button("Try another file", ask), /txt|empty/.test(kind) && el("div", { className: "links" }, button("Show me how to get it", how, "link")));
};

const read = async (path, body, name) => {
  if (busy) return; busy = true; fx?.to("ring"); fx?.progress(.06);
  const list = el("ul", { className: "checks" }); screen("check", ["Checking", "your file"], say(name), list);
  const tick = async (text, at) => { list.append(el("li", {}, text)); fx?.progress(at); await wait(620); };
  try {
    await wait(900);
    const r = await fetch(path, { method: "POST", body, headers: path === "load" ? { "X-Name": encodeURIComponent(name) } : {} });
    if (!r.ok) throw new Error(r.status);
    const from = r.body.pipeThrough(new TextDecoderStream()).getReader(); let left = "", end = null;
    for (;;) {
      const { done, value } = await from.read(); if (done) break;
      const rows = (left + value).split("\n"); left = rows.pop();
      for (const row of rows) {
        const x = JSON.parse(row);
        if (x.step === "json") await tick("It's from TikTok, and it's the JSON one", .34);
        if (x.step === "videos") await tick(`${x.n.toLocaleString("en")} videos, ${day(x.first, x.first.slice(0, 4) !== x.last.slice(0, 4))} to ${day(x.last, true)}`, .7);
        if (x.step === "error") end = () => sorry(x.kind, x.text);
        if (x.step === "done") end = roblox;
      }
    }
    if (!end) throw new Error("cut off"); await end();
  } catch { sorry("odd", "It couldn't be read.\nCheck that the terminal window is still open."); }
};

// not everyone makes games, so ask before showing any
const roblox = () => {
  busy = true; fx?.to("ring"); fx?.progress(.8);
  screen("roblox", ["Do you make", "Roblox games?"], say("If you do, you'll see how many you could have made instead."), el("div", { className: "pair" }, button("Yes", () => reply("yes")), button("No", () => reply("no"), "main dim")));
};
const reply = async yes => {
  if (yes === "yes") screen("check", ["Picking", "some games"], say("Random ones, just for their icons.")); else box.inert = true;
  try { const [r] = await Promise.all([fetch("roblox", { method: "POST", body: yes }), wait(yes === "yes" ? 1500 : 0)]); if (!r.ok) throw new Error(r.status); await finish(); }
  catch { sorry("odd", "It couldn't save that.\nCheck that the terminal window is still open."); }
};

const finish = async () => {
  fx?.progress(1); screen("ready", ["That's", "all of it"]); await wait(1300); await leave();
};

const leave = async () => {
  if (root.classList.contains("bye")) return; busy = true;
  fx?.to("big"); box.classList.add("bye"); await wait(1100);
  history.replaceState(null, "", location.pathname + "#hello");
  await stories(); root.classList.add("bye"); await wait(1000); fx?.stop(); root.remove();
};

// Safari unzips downloads by itself, so a dropped folder counts too
const inside = entry => new Promise((yes, no) => entry.createReader().readEntries(async all => {
  const files = await Promise.all(all.filter(e => e.isFile && /\.(json|txt)$/i.test(e.name)).map(e => new Promise(r => e.file(r, () => r(null)))));
  yes(files.filter(Boolean).sort((a, b) => /json$/i.test(b.name) - /json$/i.test(a.name) || b.size - a.size)[0]);
}, no));
const load = file => /\.(zip|json|txt)$/i.test(file.name) ? /\.txt$/i.test(file.name) ? sorry("txt", "Only the JSON one can be read.\nAsk TikTok for your data again and pick JSON as the file format.") : read("load", file, file.name) : sorry("other", `${file.name} isn't a zip or a JSON file.`);

const drop = () => {
  let deep = 0; const over = on => { root.classList.toggle("over", on); if (!busy) fx?.to(on ? "portal" : "print"); }, files = e => e.dataTransfer?.types.includes("Files");
  addEventListener("dragenter", e => { if (!root.isConnected || !files(e)) return; e.preventDefault(); if (!deep++ && !busy) over(true); });
  addEventListener("dragleave", e => { if (!root.isConnected || !files(e)) return; if (!--deep && !busy) over(false); });
  addEventListener("dragover", e => { if (root.isConnected && files(e)) { e.preventDefault(); e.dataTransfer.dropEffect = busy ? "none" : "copy"; } });
  addEventListener("drop", async e => {
    if (!root.isConnected || !files(e)) return; e.preventDefault(); deep = 0; root.classList.remove("over"); if (busy) return;
    const entry = e.dataTransfer.items[0]?.webkitGetAsEntry?.(), file = e.dataTransfer.files[0];
    const f = entry?.isDirectory ? await inside(entry).catch(() => null) : file; f ? load(f) : sorry("other", "There's no TikTok data in that folder.");
  });
};

const state = await fetch("state").then(r => r.ok ? r.json() : null).catch(() => null);
const open = state && (state.ready || (state.last && (location.hash.length > 1 || location.search === "?roblox"))) && location.search !== "?new";
if (!state || (open && state.asked && location.search !== "?roblox")) { root.remove(); await stories(); }
else { found = state.found; last = state.last; asked = state.asked; root.hidden = false; root.append(pick); fx = print(root.querySelector("canvas"), calm); if (!fx) root.classList.add("flat"); drop(); if (open) roblox(); else ask(); }
