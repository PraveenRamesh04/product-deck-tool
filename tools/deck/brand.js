// Theme loading, grid and text measuring for the deck engine.
// Everything product-specific comes from <deck folder>/theme.json. Call loadDeck() before requiring
// components.js, layouts.js or props.js: they read the theme when they load.
// Geometry: on the 13.333 in wide canvas, 1 px of a 1920 px wide design = 1/144 in = 0.5 pt.

const fs = require("fs");
const path = require("path");
const metrics = require("../font_metrics.json");

// Faces the layouts are set in. Their advance widths are in font_metrics.json.
const FONT = {
	display: "Instrument Sans Medium",
	body: "Inter",
	label: "Inter Medium",
	strong: "Inter SemiBold",
	wordmark: "Josefin Sans SemiBold",
};

// Theme colour slots, in the order PowerPoint lists them.
// dk1/lt1: dark and light grounds. dk2: muted ink. lt2: panel tint. accent1: accent on light.
// accent2 to accent4: accent on dark, also the three gradient stops. accent5: positive. accent6: warning.
const SCHEME = ["dk1", "lt1", "dk2", "lt2", "accent1", "accent2", "accent3", "accent4", "accent5", "accent6", "hlink", "folHlink"];

// Filled by loadDeck().
const DECK = {};
const THEME = { name: "", headFontFace: FONT.display, bodyFontFace: FONT.body, colors: {} };
const HEX = {}; // hex copies and tints, for options that don't take scheme colours
const ROLE = {}; // role name -> hex

/** Blend from hex colour a towards hex colour b by the fraction t. */
function mix(a, b, t) {
	const channel = (hex, i) => parseInt(hex.slice(i, i + 2), 16);
	return [0, 2, 4]
		.map((i) => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t).toString(16).padStart(2, "0"))
		.join("")
		.toUpperCase();
}

const isBelow = (base, target) => {
	const rel = path.relative(base, target);
	return rel !== "" && rel !== ".." && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel);
};

/** Absolute path of `file` inside `root`. Throws if it points anywhere else, directly or through a link. */
function resolveInside(root, file, what) {
	const full = path.resolve(root, file);
	const escapes = !isBelow(root, full) || (fs.existsSync(full) && !isBelow(fs.realpathSync(root), fs.realpathSync(full)));
	if (escapes) throw new Error(`${what} must be inside the deck folder: ${file}`);
	return full;
}

function text(value, key) {
	if (typeof value !== "string" || !value.trim()) throw new Error(`theme.json: "${key}" must be a non-empty string`);
	return value;
}

function colour(value, key) {
	const m = typeof value === "string" && value.match(/^#?([0-9a-fA-F]{6})$/);
	if (!m) throw new Error(`theme.json: "${key}" must be a six-digit hex colour`);
	return m[1].toUpperCase();
}

/** Read and check <dir>/theme.json, then fill DECK, THEME, HEX and ROLE. Returns DECK. */
function loadDeck(dir) {
	const root = path.resolve(dir);
	if (!fs.existsSync(path.join(root, "theme.json"))) throw new Error(`No theme.json in deck folder ${root}`);
	const raw = JSON.parse(fs.readFileSync(resolveInside(root, "theme.json", "theme.json"), "utf8"));

	const productName = text(raw.productName, "productName");
	const output = text(raw.output, "output");
	if (/[/\\]/.test(output) || !output.endsWith(".pptx")) throw new Error('theme.json: "output" must be a plain file name ending in .pptx');

	let logo = null;
	if (raw.logo) {
		const file = resolveInside(root, text(raw.logo, "logo"), "theme.json logo");
		if (fs.existsSync(file)) logo = file;
		else console.warn(`Logo ${raw.logo} not found; drawing the plain mark instead.`);
	}

	for (const key of SCHEME) THEME.colors[key] = colour(raw.palette?.[key], `palette.${key}`);
	THEME.name = productName;

	const c = THEME.colors;
	Object.assign(HEX, {
		night: c.dk1,
		day: c.lt1,
		muted: c.dk2,
		panel: c.lt2,
		accentDay: c.accent1,
		accentNight: c.accent2,
		danger: c.accent6,
		surface: mix(c.dk1, c.lt1, 0.08), // raised objects on the dark ground
		surfaceDeep: mix(c.dk1, c.lt1, 0.03),
		surfaceRaised: mix(c.dk1, c.lt1, 0.14), // header rows and tabs
		nightMuted: mix(c.lt1, c.dk1, 0.25), // secondary text on dark
		nightDim: mix(c.lt1, c.dk1, 0.4),
		dayDim: mix(c.dk2, c.lt1, 0.2),
	});

	for (const name of Object.keys(ROLE)) delete ROLE[name];
	for (const [name, hex] of Object.entries(raw.roles ?? {})) ROLE[name] = colour(hex, `roles.${name}`);

	Object.assign(DECK, {
		dir: root,
		outDir: path.join(root, "out"),
		productName,
		wordmark: text(raw.wordmark, "wordmark"),
		logo,
		title: text(raw.title ?? productName, "title"),
		subject: text(raw.subject ?? productName, "subject"),
		author: text(raw.author ?? productName, "author"),
		output,
		urls: { ...raw.urls },
	});
	return DECK;
}

// Canvas and 12-column grid: 0.833 in margins, 0.25 in gutters.
const W = 13.333;
const H = 7.5;
const M = 0.833;
const GUTTER = 0.25;
const COL = (W - 2 * M - 11 * GUTTER) / 12;
const colX = (n) => M + (n - 1) * (COL + GUTTER); // x of column n, counting from 1
const spanW = (n) => n * COL + (n - 1) * GUTTER; // width of n columns
const PX = W / 1920; // one design px in inches

// Headline tracking: -3% of the size, in pt.
const track = (pt) => -0.03 * pt;

// How wide a string is on one line, in inches, using font_metrics.json.
function measure(str, font, pt, charSpacingPt = 0) {
	const table = metrics[font] ?? metrics[`${font} Regular`]; // a bare family name means its Regular face
	if (!table) throw new Error(`font_metrics.json has no widths for "${font}"; add them with tools/font_metrics.py`);
	let em = 0;
	for (const ch of str) em += table[ch] ?? table["n"];
	return (em * pt + charSpacingPt * str.length) / 72;
}

module.exports = { DECK, THEME, SCHEME, HEX, ROLE, FONT, W, H, M, GUTTER, COL, colX, spanW, PX, track, measure, mix, resolveInside, loadDeck };
