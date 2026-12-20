// README images cannot load web fonts, so each SVG carries its own small subset.
// Both families are under the SIL Open Font License, which allows embedding.
const CHARS = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join("") + "·’";
const FACES = [
  ["Wrapped Display", 800, "Bricolage+Grotesque:opsz,wght@96,800"],
  ["Wrapped Text", 600, "Bricolage+Grotesque:opsz,wght@24,600"],
  ["Wrapped Mono", 600, "JetBrains+Mono:wght@600"],
];
// A current browser UA makes Google Fonts answer with WOFF2.
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

async function get(url) {
  const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`Google Fonts returned ${res.status}`);
  return res;
}

export async function loadFonts() {
  const faces = await Promise.all(FACES.map(async ([name, weight, query]) => {
    const css = await (await get(`https://fonts.googleapis.com/css2?family=${query}&text=${encodeURIComponent(CHARS)}`)).text();
    const url = css.match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\) format\('woff2'\)/)?.[1];
    if (!url) throw new Error(`No WOFF2 found for ${name}`);
    const data = Buffer.from(await (await get(url)).arrayBuffer()).toString("base64");
    return `@font-face{font-family:"${name}";font-weight:${weight};src:url(data:font/woff2;base64,${data}) format("woff2")}`;
  }));
  return faces.join("\n");
}
