// Social headers in the site's "Ink and Highlighter" style.
// Usage: node headers.mjs <project root> <out dir>
import { createRequire } from "node:module";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const [root, out] = process.argv.slice(2);
const req = createRequire(path.join(root, "package.json"));
const satMod = await import(req.resolve("satori")); const satori = typeof satMod.default === "function" ? satMod.default : satMod.default.default;
const { Resvg } = req("@resvg/resvg-js");
const siMod = await import(req.resolve("simple-icons")); const si = siMod.siReact ? siMod : siMod.default;

const font = (f) => readFile(req.resolve(`@fontsource/${f}`));
const fonts = [
  { name: "Bricolage", data: await font("bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff"), weight: 800 },
  { name: "Bricolage", data: await font("bricolage-grotesque/files/bricolage-grotesque-latin-700-normal.woff"), weight: 700 },
  { name: "Bricolage", data: await font("bricolage-grotesque/files/bricolage-grotesque-latin-500-normal.woff"), weight: 500 },
  { name: "Caveat", data: await font("caveat/files/caveat-latin-600-normal.woff"), weight: 600 },
];

// Mirrors src/styles/tokens.css.
const THEMES = {
  light: {
    bg: "#ff9fd0", ink: "#17182c", copy: "#17182c", onHl: "#17182c",
    lemon: "#fff07a", mint: "#b6eabf", sky: "#a6d6f6", peach: "#ffcf9f", lilac: "#cdbdf8", pink: "#ff9fd0",
    die: "#ffffff", face: "#fffdf8", lift: "rgba(23,24,44,0.22)", edge: "rgba(23,24,44,0.14)", hlFrom: 52, hlTo: 92,
  },
  dark: {
    bg: "#36172e", ink: "#f58fc4", copy: "#fbe3ef", onHl: "#17182c",
    lemon: "#f3e166", mint: "#9fdcab", sky: "#8ec7ec", peach: "#f2bf8c", lilac: "#b9a7f0", pink: "#f58fc4",
    die: "#d3d1e2", face: "#e6e2d9", lift: "rgba(0,0,0,0.45)", edge: "rgba(0,0,0,0.3)", hlFrom: 6, hlTo: 96,
  },
};

const h = (type, style, ...children) => ({
  type,
  props: { style: { display: "flex", ...style }, children: children.flat().filter((c) => c !== null && c !== false) },
});
const img = (src, w, ht, style = {}) => ({ type: "img", props: { src, width: w, height: ht, style } });
const svgUri = (s) => `data:image/svg+xml;base64,${Buffer.from(s).toString("base64")}`;

// ---- stickers ----
const at = (x, y, rot, child) => h("div", { position: "absolute", left: x, top: y, transform: `rotate(${rot}deg)` }, child);
const rest = (t, k) => `0 ${1 * k}px 0 ${t.edge}, 0 ${3 * k}px ${5 * k}px ${t.lift}`;





// An 88×31 web button, circa 2004: grey bevel, chunky type.
const webButton = (t, k) =>
  h("div", {
    flexDirection: "column", background: "linear-gradient(#f4f4f4, #c9c9c9)", borderRadius: 3 * k, padding: `${5 * k}px ${10 * k}px ${6 * k}px`,
    border: `${4 * k}px solid ${t.die}`,
    boxShadow: `inset ${k}px ${k}px 0 #fff, inset -${k}px -${k}px 0 #7a7a7a, ${rest(t, k)}`, fontFamily: "Bricolage",
  },
  h("div", { fontSize: 10 * k, fontWeight: 500, color: "#111" }, "Best viewed with"),
  h("div", { fontSize: 15 * k, fontWeight: 800, color: "#a50e13", letterSpacing: -0.2 * k }, "Flash Player 8"));

const icons = { react: [si.siReact, "#20232a"], typescript: [si.siTypescript, null], };
const dieCut = (t, name, size) => {
  const [icon, backing] = icons[name];
  const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-5 -5 34 34" width="${size}" height="${size}">
    <defs><filter id="d" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="0" dy="0.35" stdDeviation="0.05" flood-color="#17182c" flood-opacity="0.18"/>
      <feDropShadow dx="0" dy="0.8" stdDeviation="0.7" flood-color="${t === THEMES.dark ? "#000" : "#17182c"}" flood-opacity="${t === THEMES.dark ? 0.45 : 0.22}"/>
    </filter></defs>
    <g stroke-linejoin="round" stroke-linecap="round">
      <path d="${icon.path}" fill="${t.die}" stroke="${t.die}" stroke-width="5" filter="url(#d)"/>
      ${backing ? `<path d="${icon.path}" fill="none" stroke="${backing}" stroke-width="2.6"/>` : ""}
      <path d="${icon.path}" fill="#${icon.hex}"/>
    </g></svg>`;
  return img(svgUri(s), size, size);
};


// ---- copy ----
const hl = (t, colour, text, radius = "0.2em 0.5em 0.3em 0.6em") =>
  h("span", {
    whiteSpace: "pre", color: t.onHl, padding: "0 0.12em", margin: "0 -0.1em",
    backgroundImage: `linear-gradient(transparent ${t.hlFrom}%, ${t[colour]} ${t.hlFrom}%, ${t[colour]} ${t.hlTo}%, transparent ${t.hlTo}%)`,
    borderRadius: radius,
  }, text);
const plain = (text) => h("span", { whiteSpace: "pre" }, text);

const copy = (t, { left, top, title, body, lineGap }) =>
  h("div", { position: "absolute", left, top, flexDirection: "column", fontFamily: "Bricolage" },
    h("div", { fontSize: title, fontWeight: 800, letterSpacing: -title * 0.045, lineHeight: 0.86, color: t.ink }, "Hi, I'm Matt."),
    h("div", { flexDirection: "column", marginTop: title * 0.3, fontSize: body, fontWeight: 500, color: t.copy, lineHeight: lineGap },
      h("div", {}, plain("A "), hl(t, "lemon", "front end developer"), plain(" in the UK. I write about")),
      h("div", {}, hl(t, "mint", "CSS, JavaScript and the web"), plain(", among other things."))));

const url = (t, { right, bottom, size }) =>
  h("div", { position: "absolute", right, bottom, fontFamily: "Caveat", fontWeight: 600, fontSize: size, color: t.ink, transform: "rotate(-3deg)" }, "mattcrouch.net");

// ---- layouts ----
// Avatars cover the bottom left on every site; on LinkedIn the photo is big, so
// the copy starts a quarter of the way in.
const FORMATS = {
  wide: { w: 1500, h: 500 }, // Bluesky (3000×1000) and Mastodon (1500×500)
  linkedin: { w: 1584, h: 396 },
};

// The intro with two die-cut logos.
const intro = (t, f) =>
  f === "wide"
    ? [copy(t, { left: 96, top: 76, title: 128, body: 30, lineGap: 1.35 }),
       at(1130, 70, 6, dieCut(t, "react", 190)),
       at(1260, 225, -6, dieCut(t, "typescript", 130)),
       at(985, 250, 4, webButton(t, 1.6)),
       url(t, { right: 70, bottom: 26, size: 44 })]
    : [copy(t, { left: 400, top: 62, title: 112, body: 27, lineGap: 1.35 }),
       at(1240, 40, 6, dieCut(t, "react", 160)),
       at(1390, 165, -6, dieCut(t, "typescript", 110)),
       at(1100, 212, 4, webButton(t, 1.4)),
       url(t, { right: 60, bottom: 18, size: 40 })];

// One big highlighted line and nothing else.
const big = (text, sizes) => (t, f) => {
  const size = sizes[f];
  const box = f === "wide" ? { left: 0, width: 1500, paddingBottom: 70 } : { left: 360, width: 1224, paddingBottom: 20 };
  return [h("div", { position: "absolute", top: 0, bottom: 0, ...box, alignItems: "center", justifyContent: "center" },
    h("div", { fontFamily: "Bricolage", fontSize: size, fontWeight: 800, letterSpacing: -size * 0.045, lineHeight: 1, color: t.ink },
      hl(t, "lemon", text, "0.05em 0.12em 0.07em 0.14em")))];
};

const DESIGNS = {
  intro,
  name: big("Matt Crouch", { wide: 170, linkedin: 138 }),
  site: big("mattcrouch.net", { wide: 150, linkedin: 122 }),
};

const jobs = [
  ["bluesky", "wide", 3000],
  ["mastodon", "wide", 1500],
  ["linkedin", "linkedin", 1584 * 2],
];
await mkdir(out, { recursive: true });
for (const [design, layout] of Object.entries(DESIGNS)) {
  for (const [name, f, outW] of jobs) {
    for (const [theme, t] of Object.entries(THEMES)) {
      const { w, h: ht } = FORMATS[f];
      const tree = h("div", { width: w, height: ht, background: t.bg, position: "relative" }, layout(t, f));
      const svg = await satori(tree, { width: w, height: ht, fonts });
      const png = new Resvg(svg, { fitTo: { mode: "width", value: outW } }).render().asPng();
      const file = path.join(out, `${design}-${name}-${theme}.png`);
      await writeFile(file, png);
      console.log(file);
    }
  }
}
