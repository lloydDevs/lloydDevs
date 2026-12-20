// Draws the five Wrapped slides as standalone SVGs.
const W = 1000;
const C = {
  bg: "#0d1117", ink: "#0d0d0d", white: "#ffffff", dim: "#8b949e", track: "#484f58", empty: "#1c232c",
  lime: "#d4f53c", pink: "#ff6eb4", lavender: "#c9b8ff", orange: "#ff6a1f", blue: "#1a0dff",
};
const SLIDES = 5;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const num = (n) => n.toLocaleString("en-US");
const plural = (n, word) => `${num(n)} ${word}${n === 1 ? "" : "s"}`;
const maxIndex = (a) => a.indexOf(Math.max(...a));
const hourLabel = (h) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
const shortDate = (d) => `${MONTHS[Number(d.slice(5, 7)) - 1].slice(0, 3)} ${Number(d.slice(8))}`;

// Type: "d" is the heavy display face, "t" the lighter text cut, "m" the mono labels.
const text = (cls, x, y, size, fill, str, extra = "") =>
  `<text class="${cls}" x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${esc(str)}</text>`;
const label = (x, y, str, fill = C.ink, extra = "") => text("m", x, y, 17, fill, str.toUpperCase(), `letter-spacing="1.2" ${extra}`);
const note = (x, y, str, fill = C.ink, extra = "") => text("m", x, y, 14.5, fill, str.toUpperCase(), `letter-spacing=".6" ${extra}`);
const tile = (x, y, w, h, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="${fill}"/>`;
const sparkle = (x, y, r, fill) =>
  `<path transform="translate(${x} ${y}) scale(${r})" fill="${fill}" d="M0-1C.1-.28.28-.1 1 0 .28.1.1.28 0 1-.1.28-.28.1-1 0-.28-.1-.1-.28 0-1Z"/>`;
const quarter = (x, y, r, fill) =>
  `<path fill="${fill}" d="M${x} ${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}V${y + r - 28}a28 28 0 0 1-28 28Z"/>`;
// Keeps long words inside a tile. 0.56em is a safe average width for the display face.
const fit = (str, size, width) => Math.min(size, Math.floor(width / (String(str).length * 0.56)));

function progress(step) {
  const gap = 10, w = (W - gap * (SLIDES - 1)) / SLIDES;
  return Array.from({ length: SLIDES }, (_, i) =>
    `<rect x="${i * (w + gap)}" y="14" width="${w}" height="5" rx="2.5" fill="${i < step ? C.white : C.track}"/>`).join("");
}

// Columns with rounded tops. Zero gets no column; the peak is solid, the rest are tinted.
function columns(values, { x, base, width, height, gap, peak }) {
  const w = (width - gap * (values.length - 1)) / values.length, max = Math.max(...values);
  return values.map((v, i) => {
    if (!v) return "";
    const h = Math.max(4, (v / max) * height), r = Math.min(6, h / 2), left = x + i * (w + gap);
    return `<path fill="${C.ink}" fill-opacity="${i === peak ? 1 : 0.3}" d="M${left.toFixed(1)} ${base}v${(-h + r).toFixed(1)}q0-${r} ${r}-${r}h${(w - 2 * r).toFixed(1)}q${r} 0 ${r} ${r}v${(h - r).toFixed(1)}Z"/>`;
  }).join("");
}

function card(height, title, fonts, body, margin = 8) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-margin} 0 ${W + margin * 2} ${height}" width="${W + margin * 2}" height="${height}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>${fonts}
.d{font-family:"Wrapped Display",system-ui,sans-serif;font-weight:800;letter-spacing:-.015em}
.t{font-family:"Wrapped Text",system-ui,sans-serif;font-weight:600;letter-spacing:-.01em}
.m{font-family:"Wrapped Mono",ui-monospace,monospace;font-weight:600}</style>
<rect x="${-margin}" width="${W + margin * 2}" height="${height}" rx="12" fill="${C.bg}"/>
${body}
</svg>
`;
}

export function hero(s, cfg, fonts) {
  const tagline = cfg.tagline === "auto"
    ? `Building with ${s.languages.filter((l) => l.name !== "Other").slice(0, 3).map((l) => l.name).join(", ").replace(/, ([^,]*)$/, " and $1")}.`
    : cfg.tagline;
  const owner = `${cfg.name}’s`, size = fit(`${owner} ${s.year}`, 112, 640);
  const alt = `${owner} ${s.year} GitHub Wrapped. ${tagline}`;
  return { alt, svg: card(322, alt, fonts, [
    progress(1),
    label(12, 66, `GitHub Wrapped · @${cfg.login}`, C.lime),
    `<circle cx="846" cy="142" r="100" fill="${C.lime}"/>`,
    `<rect x="-50" y="-54" width="100" height="108" rx="17" fill="${C.blue}" transform="translate(772 238) rotate(-9)"/>`,
    quarter(850, 162, 150, C.pink),
    sparkle(926, 176, 28, C.white),
    `<text class="d" x="8" y="162" font-size="${size}" fill="${C.white}">${esc(owner)} <tspan fill="${C.lime}">${s.year}</tspan></text>`,
    text("d", 8, 258, 112, C.white, "Wrapped"),
    text("t", 12, 304, 25, C.white, tagline),
  ].join("\n")) };
}

export function stats(s, cfg, fonts) {
  const best = maxIndex(s.months), day = maxIndex(s.weekdays), top = s.languages[0];
  const gap = 10, cw = 444, colW = (cw - gap * 11) / 12;
  const langColours = [C.lime, C.pink, C.lavender, C.orange, C.track];
  const alt = `${num(s.total)} contributions in ${s.year}. Longest streak ${plural(s.longestStreak, "day")}. Best month ${MONTHS[best]}, best weekday ${WEEKDAYS[day]}. Top language ${top.name}.`;

  // Four small tiles in a 2 by 2 block beside the contributions tile.
  const small = (col, row, fill, ink, name, value, detail, unit = "") => {
    const x = 508 + col * 254, y = 36 + row * 152;
    return tile(x, y, 238, 136, fill) + label(x + 20, y + 32, name, ink) +
      `<text class="d" x="${x + 18}" y="${y + 89}" font-size="58" fill="${ink}">${esc(value)}${unit && `<tspan class="t" font-size="24" dx="8">${unit}</tspan>`}</text>` +
      note(x + 20, y + 117, detail, ink);
  };

  let x = 0;
  const segGap = 3, usable = W - segGap * (s.languages.length - 1);
  const bar = s.languages.map((l, i) => {
    const w = l.share * usable, r = `<rect x="${x.toFixed(1)}" y="386" width="${w.toFixed(1)}" height="26" fill="${langColours[i]}"/>`;
    x += w + segGap;
    return r;
  }).join("");
  const legend = s.languages.map((l, i) => {
    const lx = i * 200;
    return `<circle cx="${lx + 8}" cy="437" r="6.5" fill="${langColours[i]}"/>` +
      `<text class="t" x="${lx + 24}" y="443" font-size="19" fill="${C.white}">${esc(l.name)}<tspan class="m" font-size="14.5" fill="${C.dim}" dx="9">${(l.share * 100).toFixed(0)}%</tspan></text>`;
  }).join("");

  return { alt, svg: card(464, alt, fonts, [
    progress(2),
    tile(0, 36, 492, 288, C.lime),
    label(24, 70, "Contributions"),
    text("d", 18, 170, 122, C.ink, num(s.total)),
    columns(s.months, { x: 24, base: 284, width: cw, height: 88, gap, peak: best }),
    ...MONTHS.map((m, i) => note(24 + i * (colW + gap) + colW / 2, 306, m[0], C.ink, `text-anchor="middle"`)),
    small(0, 0, C.pink, C.ink, "Longest streak", num(s.longestStreak), `Current: ${plural(s.currentStreak, "day")}`, s.longestStreak === 1 ? "day" : "days"),
    small(1, 0, C.lavender, C.ink, "Best month", MONTHS[best].slice(0, 3), plural(s.months[best], "contribution")),
    small(0, 1, C.orange, C.ink, "Best day", WEEKDAYS[day].slice(0, 3), `${num(s.weekdays[day])} on ${WEEKDAYS[day]}s`),
    small(1, 1, C.blue, C.white, "Stars", num(s.stars), `Across ${plural(s.ownRepos, "repo")}`),
    sparkle(968, 222, 18, C.lime),
    label(0, 368, "Top languages", C.white),
    text("d", W, 371, 34, C.white, top.name, `text-anchor="end"`),
    `<clipPath id="pill"><rect y="386" width="${W}" height="26" rx="13"/></clipPath><g clip-path="url(#pill)">${bar}</g>`,
    legend,
  ].join("\n")) };
}

const PERSONAS = [
  { name: ["Early", "bird"], from: 5, to: 11, when: "5 AM to noon" },
  { name: ["Afternoon", "ace"], from: 12, to: 16, when: "noon to 5 PM" },
  { name: ["Evening", "coder"], from: 17, to: 20, when: "5 PM to 9 PM" },
  { name: ["Night", "owl"], from: 21, to: 4, when: "9 PM to 5 AM" },
];

export function persona(s) {
  const inRange = (h, p) => (p.from <= p.to ? h >= p.from && h <= p.to : h >= p.from || h <= p.to);
  return PERSONAS
    .map((p) => ({ ...p, share: s.hours.reduce((n, v, h) => n + (inRange(h, p) ? v : 0), 0) / s.total }))
    .sort((a, b) => b.share - a.share)[0];
}

export function rhythm(s, cfg, fonts) {
  const peak = maxIndex(s.hours), p = persona(s), pct = Math.round(p.share * 100);
  const gap = 5, cw = 396, left = 282, colW = (cw - gap * 23) / 24;
  const alt = `Peak coding hour ${hourLabel(peak)}. ${p.name.join(" ")}: ${pct}% of contributions from ${p.when}.`;
  return { alt, svg: card(226, alt, fonts, [
    progress(3),
    tile(0, 36, 702, 176, C.lavender),
    label(24, 70, "Peak hour"),
    text("d", 19, 182, 92, C.ink, hourLabel(peak)),
    columns(s.hours, { x: left, base: 172, width: cw, height: 110, gap, peak }),
    ...[0, 6, 12, 18].map((h) => note(left + h * (colW + gap), 194, hourLabel(h))),
    tile(718, 36, 282, 176, C.orange),
    label(740, 70, "Coder type"),
    text("d", 737, 116, 46, C.ink, p.name[0]),
    text("d", 737, 157, 46, C.ink, p.name[1]),
    note(740, 192, `${pct}%, ${p.when}`),
  ].join("\n")) };
}

export function year(s, cfg, fonts) {
  const first = Date.UTC(s.year, 0, 1), offset = new Date(first).getUTCDay();
  const count = (Date.UTC(s.year + 1, 0, 1) - first) / 86_400_000;
  const weeks = Math.ceil((offset + count) / 7), pitch = (W + 4) / weeks, size = pitch - 4, top = 92;
  const levels = [0.3, 0.5, 0.75, 1], sorted = Object.values(s.days).sort((a, b) => a - b);
  const cuts = [0.25, 0.5, 0.75].map((q) => sorted[Math.floor(q * (sorted.length - 1))]);
  const cells = [], monthLabels = [];
  for (let i = 0; i < count; i++) {
    const date = new Date(first + i * 86_400_000).toISOString().slice(0, 10), n = s.days[date] ?? 0;
    const x = Math.floor((offset + i) / 7) * pitch, y = top + ((offset + i) % 7) * pitch;
    if (date.endsWith("-01")) monthLabels.push(note(x.toFixed(1), top - 10, MONTHS[Number(date.slice(5, 7)) - 1].slice(0, 3), C.dim));
    const fill = date > s.today ? `fill="none" stroke="${C.empty}" stroke-width="1.5"`
      : n ? `fill="${C.lime}" fill-opacity="${levels[cuts.filter((c) => n > c).length]}"` : `fill="${C.empty}"`;
    cells.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${size.toFixed(1)}" height="${size.toFixed(1)}" rx="4" ${fill}/>`);
  }
  const alt = `${plural(s.activeDays, "active day")} in ${s.year}. Busiest day ${shortDate(s.busiest.date)} with ${plural(s.busiest.count, "contribution")}.`;
  const y = top + 7 * pitch + 12;
  return { alt, svg: card(Math.ceil(y + 98), alt, fonts, [
    progress(4),
    label(0, 54, `Every day of ${s.year}`, C.white),
    ...monthLabels, ...cells,
    tile(0, y, 492, 84, C.pink),
    label(24, y + 38, "Active days"),
    note(24, y + 61, `In ${s.year}`),
    text("d", 468, y + 62, 58, C.ink, s.activeDays, `text-anchor="end"`),
    tile(508, y, 492, 84, C.lime),
    label(532, y + 38, "Busiest day"),
    note(532, y + 61, plural(s.busiest.count, "contribution")),
    text("d", 976, y + 62, 58, C.ink, shortDate(s.busiest.date), `text-anchor="end"`),
  ].join("\n")) };
}

export function outro(s, cfg, fonts) {
  const alt = `That’s a wrap: ${plural(s.commits, "commit")}, ${plural(s.prs, "pull request")}, ${plural(s.reposTouched, "repo")} in ${s.year}.`;
  const figures = [[s.commits, "Commits", C.lime], [s.prs, "Pull requests", C.pink], [s.reposTouched, "Repos worked on", C.lavender]];
  return { alt, svg: card(226, alt, fonts, [
    progress(5),
    quarter(850, 62, 150, C.orange),
    `<circle cx="826" cy="146" r="66" fill="${C.lavender}"/>`,
    sparkle(856, 82, 26, C.white),
    `<text class="d" x="8" y="104" font-size="78" fill="${C.white}">That’s <tspan fill="${C.lime}">a wrap.</tspan></text>`,
    ...figures.map(([n, name, colour], i) => text("d", 9 + i * 240, 182, 60, colour, num(n)) + note(12 + i * 240, 209, name, C.white)),
  ].join("\n")) };
}
