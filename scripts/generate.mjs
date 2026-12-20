// node scripts/generate.mjs : fetch stats, draw the cards, refresh README.md
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fetchStats } from "./fetch-stats.mjs";
import { loadFonts } from "./fonts.mjs";
import * as cards from "./cards.mjs";

const root = new URL("../", import.meta.url);
const START = "<!-- wrapped:start -->", END = "<!-- wrapped:end -->";
const escAttr = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

const cfg = JSON.parse(await readFile(new URL("config.json", root), "utf8"));
const [stats, fonts] = await Promise.all([fetchStats(cfg), loadFonts()]);

await mkdir(new URL("cards/", root), { recursive: true });
const images = [];
for (const name of ["hero", "stats", "rhythm", "year", "outro"]) {
  const { svg, alt } = cards[name](stats, cfg, fonts);
  await writeFile(new URL(`cards/${name}.svg`, root), svg);
  // The hash changes with the card, so browsers never show a stale copy.
  const version = createHash("sha256").update(svg).digest("hex").slice(0, 8);
  images.push(`<img src="./cards/${name}.svg?v=${version}" width="${cfg.width ?? "100%"}" alt="${escAttr(alt)}">`);
}

const links = Object.entries(cfg.links).map(([name, url]) => `<a href="${escAttr(url)}">${name}</a>`).join(" · ");
if (links) images.splice(1, 0, `<p>${links}</p>`);
const block = `${START}\n<div align="center">\n${images.join("\n")}\n</div>\n${END}`;

// Only the part between the markers is replaced, so you can write around it.
const readme = new URL("README.md", root);
const old = await readFile(readme, "utf8").catch(() => "");
const a = old.indexOf(START), b = old.indexOf(END);
await writeFile(readme, a >= 0 && b > a ? old.slice(0, a) + block + old.slice(b + END.length) : `${block}\n${old && `\n${old}`}`);

const { days, hours, ...summary } = stats;
console.log(summary);
