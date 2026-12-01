// Building blocks shared by layouts and slides: asset slots, chips, icons, the phone body, the logo and footer.
// Fills use theme (scheme) colours wherever the option allows it, so recolouring the theme recolours the deck.

const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const { DECK, HEX, ROLE, FONT, M, PX, measure, resolveInside } = require("./brand");

// Scheme colour names in the form pptxgenjs expects.
const C = {
	text1: "tx1", // dark
	text2: "tx2", // muted
	bg1: "bg1", // light
	bg2: "bg2", // panel
	accent1: "accent1", // accent on light
	accent2: "accent2", // accent on dark
	accent3: "accent3",
	accent4: "accent4",
	positive: "accent5",
	danger: "accent6",
};

const RADIUS = 20 * PX; // corner of a media frame

/** Slide background: <deck>/backgrounds/<name> when it exists, else a flat colour. */
function background(name, fallbackHex) {
	const file = resolveInside(DECK.dir, path.join("backgrounds", name), "Background");
	return fs.existsSync(file) ? { path: file } : { color: fallbackHex };
}

// Return new objects each time, because pptxgenjs changes the options it is given.
const shadowDay = () => ({ type: "outer", color: HEX.night, opacity: 0.18, blur: 30, offset: 12, angle: 90 });
const shadowNight = () => ({ type: "outer", color: "000000", opacity: 0.45, blur: 40, offset: 15, angle: 90 });

/**
 * Stand-in for a missing asset: a dashed box carrying the slot ID, hard to overlook in a finished deck.
 * media() draws the real file in the same place once it exists.
 */
function slot(slide, { id, kind, what = "", x, y, w, h, night = false, valign = "middle", radius = RADIUS }) {
	slide.addText(
		[
			{
				text: id,
				options: { fontFace: FONT.strong, fontSize: 18, color: night ? C.accent2 : C.accent1, breakLine: true },
			},
			{
				text: what,
				options: { fontFace: FONT.body, fontSize: 12, color: night ? HEX.nightMuted : C.text2, breakLine: true },
			},
			{
				text: kind.toUpperCase(),
				options: { fontFace: FONT.strong, fontSize: 10, charSpacing: 1, color: night ? HEX.nightDim : HEX.dayDim },
			},
		],
		{
			shape: "roundRect",
			rectRadius: radius,
			x,
			y,
			w,
			h,
			fill: night ? { color: C.bg1, transparency: 94 } : { color: C.bg2 },
			line: { color: night ? C.accent2 : C.accent1, width: 1.25, dashType: "dash" },
			align: "center",
			valign,
			margin: w < 2 ? 6 : 14,
			lineSpacingMultiple: 1.1,
			objectName: `Slot ${id}`,
		},
	);
}

/**
 * Phone body with a screen inside. The bezel is wide enough to hide the screen's square corners inside the
 * body's curve (inset of at least R(1 - 1/sqrt 2)) in viewers that ignore the picture's rounded shape.
 */
const PHONE_BEZEL = 22;
const PHONE_RADIUS = 64;
const PHONE_SCREEN_RADIUS = (PHONE_RADIUS - PHONE_BEZEL) * PX; // same centre as the body's curve
function phone(slide, { x, y, w, h, slot: s }) {
	const bezel = PHONE_BEZEL * PX;
	slide.addShape("roundRect", {
		x,
		y,
		w,
		h,
		rectRadius: PHONE_RADIUS * PX,
		fill: { color: C.text1 },
		line: { color: C.text1, width: 0 },
		shadow: shadowDay(),
		objectName: "Phone frame",
	});
	media(slide, {
		...s,
		x: x + bezel,
		y: y + bezel,
		w: w - 2 * bezel,
		h: h - 2 * bezel,
		night: true,
		phone: true,
		radius: PHONE_SCREEN_RADIUS,
	});
}

// Material Symbols (outlined, weight 400). Each is placed as a PNG, and the build's post-process adds the
// coloured SVG beside it so that PowerPoint shows a sharp, recolourable icon.
const ICON_DIR = path.join(__dirname, "..", "node_modules", "@material-symbols", "svg-400", "outlined");
const iconCache = new Map();

function iconSvg(name, hex) {
	const file = path.join(ICON_DIR, `${name}.svg`);
	if (!/^[a-z0-9_]+$/.test(name) || !fs.existsSync(file)) throw new Error(`No Material Symbol is called "${name}"`);
	return fs.readFileSync(file, "utf8").replace("<svg ", `<svg fill="#${hex}" `);
}

async function iconPng(name, hex) {
	const key = `${name}:${hex}`;
	if (!iconCache.has(key)) {
		const png = await sharp(Buffer.from(iconSvg(name, hex)), { density: 600 }).resize(256, 256).png().toBuffer();
		iconCache.set(key, "image/png;base64," + png.toString("base64"));
	}
	return iconCache.get(key);
}

async function icon(slide, { name, hex, x, y, size, alt }) {
	slide.addImage({ data: await iconPng(name, hex), x, y, w: size, h: size, altText: alt || name, objectName: `Icon ${name} ${hex}` });
}

/** Dashed, muted pill for a price tier or an unfilled [TOKEN]. Returns its width. */
function planChip(slide, { text, x, y, night = false }) {
	const h = 0.3;
	const w = measure(text, FONT.strong, 12) + 0.26;
	const ink = night ? HEX.nightMuted : C.text2;
	slide.addText(text, {
		shape: "roundRect",
		rectRadius: h / 2,
		x,
		y,
		w,
		h,
		fill: { type: "none" },
		line: { color: ink, width: 0.75, dashType: "dash" },
		fontFace: FONT.strong,
		fontSize: 12,
		color: ink,
		align: "center",
		valign: "middle",
		margin: 0,
		objectName: `Plan chip ${text}`,
	});
	return w;
}

/** Width of roleChip() for the same role and size. */
const roleChipW = (role, size = 12) => 0.14 + 0.09 + 0.08 + measure(role, FONT.strong, size) + 0.16;

/** Role pill: a pale tint of the role's colour, a dot and the name. Roles come from theme.json. Returns its width. */
function roleChip(slide, { role, x, y, size = 12 }) {
	const hex = ROLE[role];
	if (!hex) throw new Error(`Role "${role}" is not listed under "roles" in theme.json`);
	const h = size / 72 + 0.16;
	const dot = 0.09;
	const padL = 0.14;
	const gap = 0.08;
	const textW = measure(role, FONT.strong, size);
	const w = roleChipW(role, size);
	slide.addShape("roundRect", { x, y, w, h, rectRadius: h / 2, fill: { color: hex, transparency: 88 }, line: { type: "none" }, objectName: `Role chip ${role}` });
	slide.addShape("ellipse", { x: x + padL, y: y + (h - dot) / 2, w: dot, h: dot, fill: { color: hex }, line: { type: "none" }, objectName: `Role dot ${role}` });
	slide.addText(role, {
		x: x + padL + dot + gap,
		y,
		w: textW + 0.1,
		h,
		fontFace: FONT.strong,
		fontSize: size,
		color: hex,
		valign: "middle",
		margin: 0,
		isTextBox: true,
		objectName: `Role label ${role}`,
	});
	return w;
}

/** The logo as layout objects: the theme's picture (square), or a plain two-shape mark when there is none. */
function markObjects({ x, y, size }) {
	if (DECK.logo) return [{ image: { x, y, w: size, h: size, path: DECK.logo, altText: `${DECK.productName} logo` } }];
	const shape = (kind, inset, color, objectName, extra = {}) => ({
		text: {
			text: "",
			options: { shape: kind, x: x + inset, y: y + inset, w: size - 2 * inset, h: size - 2 * inset, fill: { color }, line: { type: "none" }, objectName, ...extra },
		},
	});
	return [shape("roundRect", 0, C.accent3, "Logo mark", { rectRadius: size * 0.28 }), shape("ellipse", size * 0.3, C.bg1, "Logo mark centre")];
}

/** Width of the centred lockup (the wider of mark and wordmark). */
const lockupW = (markSize, wordPt) => Math.max(markSize, measure(DECK.wordmark, FONT.wordmark, wordPt));

/** Logo above wordmark, both centred on cx. Gives back the layout objects and the y where they end. */
function lockup({ cx, y, markSize, wordPt, gap = 0.1, color = C.bg1 }) {
	const wordW = measure(DECK.wordmark, FONT.wordmark, wordPt) + 0.2;
	const wordH = (wordPt / 72) * 1.25;
	const wordY = y + markSize + gap;
	return {
		bottom: wordY + wordH,
		objects: [
			...markObjects({ x: cx - markSize / 2, y, size: markSize }),
			{
				text: {
					text: DECK.wordmark,
					options: { x: cx - wordW / 2, y: wordY, w: wordW, h: wordH, fontFace: FONT.wordmark, fontSize: wordPt, color, align: "center", valign: "middle", margin: 0, objectName: "Wordmark" },
				},
			},
		],
	};
}

/** Layout footer: small mark and wordmark at the bottom left (the slide number is the layout's slideNumber). */
function footerObjects({ night = false } = {}) {
	const y = 6.98;
	return [
		...markObjects({ x: M, y: y + 0.015, size: 0.22 }),
		{
			text: {
				text: DECK.wordmark,
				options: {
					x: M + 0.28,
					y,
					w: Math.max(1.2, measure(DECK.wordmark, FONT.wordmark, 13) + 0.2),
					h: 0.25,
					fontFace: FONT.wordmark,
					fontSize: 13,
					color: night ? C.bg1 : C.text1,
					valign: "middle",
					margin: 0,
					objectName: "Footer wordmark",
				},
			},
		},
	];
}

const slideNumber = ({ night = false } = {}) => ({
	x: 11.9,
	y: 6.98,
	w: 0.6,
	h: 0.25,
	fontFace: FONT.label,
	fontSize: 11,
	color: night ? HEX.nightMuted : C.text2,
	align: "right",
	valign: "middle",
	margin: 0,
});

// ---------------------------------------------------------------- glass panels, assets, module chips, QR

/** Glass panel on the dark ground: faint light fill, accent rim, deep shadow. */
const glassNight = ({ x, y, w, h, name = "Glass panel", radius = RADIUS }) => ({
	shape: "roundRect",
	rectRadius: radius,
	x,
	y,
	w,
	h,
	fill: { color: C.bg1, transparency: 94 },
	line: { color: C.accent2, width: 0.75, transparency: 60 },
	shadow: shadowNight(),
	objectName: name,
});

/** Frosted frame on the light ground. */
const glassDay = ({ x, y, w, h, name = "Glass frame", radius = RADIUS }) => ({
	shape: "roundRect",
	rectRadius: radius,
	x,
	y,
	w,
	h,
	fill: { color: "FFFFFF", transparency: 55 },
	line: { color: C.accent2, width: 1, transparency: 25 },
	shadow: shadowDay(),
	objectName: name,
});

/** Add a dark glass panel to a slide. */
function glass(slide, opts) {
	slide.addShape(opts.shape || "roundRect", glassNight(opts));
}

// Assets live in <deck>/assets/: `<ID>-<name>.png` (picture, or a video's poster), `<ID>-<name>.mp4`
// and `<ID>-<name>.thumb.png` (small version).
function slotFiles(id) {
	if (!/^[A-Za-z0-9_]+$/.test(id)) throw new Error(`Slot ID may only use letters, digits and "_": ${id}`);
	const dir = path.join(DECK.dir, "assets");
	const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.startsWith(`${id}-`)).sort() : [];
	const pick = (re) => {
		const f = files.find((n) => re.test(n));
		return f && resolveInside(DECK.dir, path.join("assets", f), `Slot ${id}`);
	};
	return { video: pick(/\.mp4$/), still: pick(/^[^.]+\.png$/), thumb: pick(/\.thumb\.png$/) };
}

/** A path named in slides.js, checked against the deck folder. Undefined while the file is missing. */
function namedFile(id, file) {
	const full = resolveInside(DECK.dir, file, `Slot ${id}`);
	return fs.existsSync(full) ? full : undefined;
}

/**
 * Place the slot's asset at the given position and size, or the dashed slot while there is no file.
 * `file` (picture) and `video` (mp4) name files relative to the deck folder instead of the assets/ naming.
 * The object name starts with "Media" and tells the post-process how to frame it: rounded with a shadow by
 * default; tighter corners for "thumb"; screen-shaped and unshadowed for "phone"; left plain for "ghost".
 */
function media(slide, { id, kind, what, file, video, x, y, w, h, night = false, thumb = false, ghost = false, phone = false, valign, radius }) {
	const f = slotFiles(id);
	if (file) f.still = f.thumb = namedFile(id, file);
	if (video) f.video = namedFile(id, video);
	if (thumb && !f.thumb) return thumbSlot(slide, { id, kind, x, y, w, h, night });
	if (!thumb && !f.still) return slot(slide, { id, kind, what, x, y, w, h, night, valign, ...(radius ? { radius } : {}) });
	const objectName = `Media${thumb ? " thumb" : ghost ? " ghost" : phone ? " phone" : ""} ${id}`;
	if (f.video && !thumb) {
		const cover = "data:image/png;base64," + fs.readFileSync(f.still).toString("base64");
		slide.addMedia({ type: "video", path: f.video, cover, x, y, w, h, objectName });
	} else {
		slide.addImage({ path: thumb ? f.thumb : f.still, x, y, w, h, objectName, altText: what || kind, ...(ghost ? { transparency: 80 } : {}) });
	}
}

/** A compact placeholder, used where there is no room for a description. */
function thumbSlot(slide, { id, kind, x, y, w, h, night = false }) {
	slide.addText(
		[
			{ text: id, options: { fontFace: FONT.strong, fontSize: 14, color: night ? C.accent2 : C.accent1, breakLine: true } },
			{ text: kind.toUpperCase(), options: { fontFace: FONT.strong, fontSize: 9, charSpacing: 1, color: night ? HEX.nightDim : HEX.dayDim } },
		],
		{
			shape: "roundRect",
			rectRadius: 0.08,
			x,
			y,
			w,
			h,
			fill: night ? { color: C.bg1, transparency: 94 } : { color: C.bg2 },
			line: { color: night ? C.accent2 : C.accent1, width: 1, dashType: "dash" },
			align: "center",
			valign: "middle",
			margin: 0,
			objectName: `Slot ${id}`,
		},
	);
}

/** One item in a list of product areas: icon plus name on a quiet rounded background. */
async function moduleChip(slide, { text, iconName, x, y, w, h = 0.4 }) {
	slide.addShape("roundRect", {
		x,
		y,
		w,
		h,
		rectRadius: h / 2,
		fill: { color: C.bg2 },
		line: { color: C.text2, width: 0.5, transparency: 75 },
		objectName: `Module chip ${text}`,
	});
	const iconSize = 0.22;
	await icon(slide, { name: iconName, hex: HEX.accentDay, x: x + 0.14, y: y + (h - iconSize) / 2, size: iconSize, alt: text });
	slide.addText(text, {
		x: x + 0.14 + iconSize + 0.08,
		y,
		w: w - (0.14 + iconSize + 0.08) - 0.1,
		h,
		fontFace: FONT.label,
		fontSize: 14,
		color: C.text1,
		valign: "middle",
		margin: 0,
		isTextBox: true,
		objectName: `Module label ${text}`,
	});
}

/** QR code for a URL (dark on light), made at build time, as pptxgenjs image data. */
async function qrData(url) {
	const QRCode = require("qrcode");
	const uri = await QRCode.toDataURL(url, { errorCorrectionLevel: "M", margin: 1, width: 720, color: { dark: "#" + HEX.night, light: "#" + HEX.day } });
	return uri.replace(/^data:/, "");
}

module.exports = {
	C,
	RADIUS,
	PHONE_BEZEL,
	PHONE_SCREEN_RADIUS,
	background,
	shadowDay,
	shadowNight,
	slot,
	phone,
	icon,
	iconSvg,
	planChip,
	roleChip,
	roleChipW,
	markObjects,
	lockup,
	lockupW,
	footerObjects,
	slideNumber,
	glassNight,
	glassDay,
	glass,
	thumbSlot,
	media,
	moduleChip,
	qrData,
};
