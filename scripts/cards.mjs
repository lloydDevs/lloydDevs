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
const label = (x, y, str, fill = C.ink, extra = "") => text("m", x, y, 19, fill, str.toUpperCase(), `letter-spacing="1.5" ${extra}`);
const note = (x, y, str, fill = C.ink, extra = "") => text("m", x, y, 16, fill, str.toUpperCase(), `letter-spacing="1" ${extra}`);
const tile = (x, y, w, h, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="28" fill="${fill}"/>`;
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

function card(height, title, fonts, body, margin = 24) {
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
  const owner = `${cfg.name}’s`;
  const alt = `${owner} ${s.year} GitHub Wrapped. ${tagline}`;
  return { alt, svg: card(540, alt, fonts, [
    progress(1),
    label(24, 92, `GitHub Wrapped · @${cfg.login}`, C.lime),
    `<circle cx="845" cy="188" r="148" fill="${C.lime}"/>`,
    `<rect x="-72" y="-78" width="144" height="156" rx="24" fill="${C.blue}" transform="translate(738 350) rotate(-9)"/>`,
    quarter(802, 312, 198, C.pink),
    sparkle(926, 318, 40, C.white),
    text("d", 20, 208, fit(owner, 124, 620), C.white, owner),
    text("d", 20, 322, 124, C.lime, s.year),
    text("d", 20, 436, 124, C.white, "Wrapped"),
    text("t", 24, 502, 28, C.white, tagline),
  ].join("\n")) };
}

export function stats(s, cfg, fonts) {
  const best = maxIndex(s.months), day = maxIndex(s.weekdays), top = s.languages[0];
  const cw = 572, gap = 14, colW = (cw - gap * 11) / 12;
  const langColours = [C.lime, C.pink, C.lavender, C.orange, C.track];
  const alt = `${num(s.total)} contributions in ${s.year}. Longest streak ${plural(s.longestStreak, "day")}. Best month ${MONTHS[best]}, best weekday ${WEEKDAYS[day]}. Top language ${top.name}.`;

  let x = 0;
  const segGap = 3, usable = W - segGap * (s.languages.length - 1);
  const bar = s.languages.map((l, i) => {
    const w = l.share * usable, r = `<rect x="${x.toFixed(1)}" y="826" width="${w.toFixed(1)}" height="38" fill="${langColours[i]}"/>`;
    x += w + segGap;
    return r;
  }).join("");
  const legend = s.languages.map((l, i) => {
    const lx = i * 200;
    return `<circle cx="${lx + 10}" cy="899" r="8" fill="${langColours[i]}"/>` +
      text("t", lx + 28, 906, 21, C.white, l.name) +
      note(lx + 28, 932, `${(l.share * 100).toFixed(0)}%`, C.dim);
  }).join("");

  return { alt, svg: card(956, alt, fonts, [
    progress(2),
    tile(0, 50, 636, 366, C.lime),
    label(32, 98, "Contributions"),
    text("d", 26, 226, 148, C.ink, num(s.total)),
    columns(s.months, { x: 32, base: 366, width: cw, height: 108, gap, peak: best }),
    ...MONTHS.map((m, i) => note(32 + i * (colW + gap) + colW / 2, 394, m[0], C.ink, `text-anchor="middle"`)),

    tile(656, 50, 344, 366, C.pink),
    label(688, 98, "Longest streak"),
    text("d", 682, 236, 148, C.ink, s.longestStreak),
    text("t", 688, 292, 32, C.ink, s.longestStreak === 1 ? "day in a row" : "days in a row"),
    note(688, 384, `Current streak: ${plural(s.currentStreak, "day")}`),

    tile(0, 436, 320, 290, C.lavender),
    label(32, 484, "Best month"),
    text("d", 28, 636, MONTHS[best].length > 5 ? fit(MONTHS[best].slice(0, 3), 100, 256) : 100, C.ink, MONTHS[best].length > 5 ? MONTHS[best].slice(0, 3) : MONTHS[best]),
    note(32, 694, plural(s.months[best], "contribution")),

    tile(340, 436, 320, 290, C.orange),
    label(372, 484, "Best day"),
    text("d", 368, 636, 100, C.ink, WEEKDAYS[day].slice(0, 3)),
    note(372, 694, `${num(s.weekdays[day])} on ${WEEKDAYS[day]}s`),

    tile(680, 436, 320, 290, C.blue),
    label(712, 484, "Stars", C.white),
    sparkle(942, 492, 32, C.lime),
    text("d", 708, 636, 100, C.white, num(s.stars)),
    note(712, 694, `Across ${s.publicRepos} public repos`, C.white),

    label(0, 800, "Top languages", C.white),
    text("d", W, 802, 46, C.white, top.name, `text-anchor="end"`),
    `<clipPath id="pill"><rect y="826" width="${W}" height="38" rx="19"/></clipPath><g clip-path="url(#pill)">${bar}</g>`,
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
  const gap = 6, cw = 572, colW = (cw - gap * 23) / 24;
  const alt = `Peak coding hour ${hourLabel(peak)}. ${p.name.join(" ")}: ${pct}% of contributions from ${p.when}.`;
  return { alt, svg: card(446, alt, fonts, [
    progress(3),
    tile(0, 50, 636, 366, C.lavender),
    label(32, 98, "Peak hour"),
    text("d", 26, 214, 124, C.ink, hourLabel(peak)),
    columns(s.hours, { x: 32, base: 366, width: cw, height: 112, gap, peak }),
    ...[0, 6, 12, 18].map((h) => note(32 + h * (colW + gap), 394, hourLabel(h))),
    tile(656, 50, 344, 366, C.orange),
    label(688, 98, "Coder type"),
    text("d", 684, 226, 64, C.ink, p.name[0]),
    text("d", 684, 290, 64, C.ink, p.name[1]),
    note(688, 360, `${pct}% of my work lands`),
    note(688, 384, p.when),
  ].join("\n")) };
}

export function year(s, cfg, fonts) {
  const first = Date.UTC(s.year, 0, 1), offset = new Date(first).getUTCDay();
  const count = (Date.UTC(s.year + 1, 0, 1) - first) / 86_400_000;
  const weeks = Math.ceil((offset + count) / 7), pitch = (W + 4) / weeks, size = pitch - 4, top = 152;
  const levels = [0.3, 0.5, 0.75, 1], sorted = Object.values(s.days).sort((a, b) => a - b);
  const cuts = [0.25, 0.5, 0.75].map((q) => sorted[Math.floor(q * (sorted.length - 1))]);
  const cells = [], monthLabels = [];
  for (let i = 0; i < count; i++) {
    const date = new Date(first + i * 86_400_000).toISOString().slice(0, 10), n = s.days[date] ?? 0;
    const x = Math.floor((offset + i) / 7) * pitch, y = top + ((offset + i) % 7) * pitch;
    if (date.endsWith("-01")) monthLabels.push(note(x.toFixed(1), top - 14, MONTHS[Number(date.slice(5, 7)) - 1].slice(0, 3), C.dim));
    const fill = date > s.today ? `fill="none" stroke="${C.empty}" stroke-width="1.5"`
      : n ? `fill="${C.lime}" fill-opacity="${levels[cuts.filter((c) => n > c).length]}"` : `fill="${C.empty}"`;
    cells.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${size.toFixed(1)}" height="${size.toFixed(1)}" rx="4" ${fill}/>`);
  }
  const alt = `${plural(s.activeDays, "active day")} in ${s.year}. Busiest day ${shortDate(s.busiest.date)} with ${plural(s.busiest.count, "contribution")}.`;
  const y = top + 7 * pitch + 20;
  return { alt, svg: card(Math.ceil(y + 194), alt, fonts, [
    progress(4),
    label(0, 82, `Every day of ${s.year}`, C.white),
    ...monthLabels, ...cells,
    tile(0, y, 490, 164, C.pink),
    label(32, y + 46, "Active days"),
    text("d", 28, y + 126, 84, C.ink, s.activeDays),
    tile(510, y, 490, 164, C.lime),
    label(542, y + 46, "Busiest day"),
    text("d", 538, y + 126, 84, C.ink, shortDate(s.busiest.date)),
    note(968, y + 45, plural(s.busiest.count, "contribution"), C.ink, `text-anchor="end"`),
  ].join("\n")) };
}

export function outro(s, cfg, fonts) {
  const alt = `That’s a wrap: ${plural(s.commits, "commit")}, ${plural(s.prs, "pull request")}, ${plural(s.reposTouched, "repo")} in ${s.year}.`;
  const figures = [[s.commits, "Commits", C.lime], [s.prs, "Pull requests", C.pink], [s.reposTouched, "Repos worked on", C.lavender]];
  return { alt, svg: card(476, alt, fonts, [
    progress(5),
    quarter(802, 50, 198, C.orange),
    `<circle cx="772" cy="176" r="86" fill="${C.lavender}"/>`,
    sparkle(806, 92, 36, C.white),
    text("d", 20, 160, 112, C.white, "That’s"),
    text("d", 20, 264, 112, C.lime, "a wrap."),
    ...figures.map(([n, name, colour], i) => text("d", 20 + i * 330, 390, 84, colour, num(n)) + note(24 + i * 330, 430, name, C.white)),
  ].join("\n")) };
}
