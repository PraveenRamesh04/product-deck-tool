// Eight slide layouts, L1 to L8, all under one slide master (one defineSlideMaster() call each).
// Text areas are named placeholders and picture areas are named picture placeholders; anything composed on
// top of a layout belongs to the deck's slides.js.
//
// Conventions:
// - Each layout's geometry is exported as a constant (L1, L2, …) so that slides.js places its objects from
//   the same numbers. Columns come from colX() and spanW(); the outer margin is M.
// - Dark layouts use backgrounds/bg-night-cone.png when the deck has it, else the flat dark colour.
//   Light layouts use the flat light colour; a shape named "Bloom …" gets a soft radial gradient later.
// - Placeholders set size, colour, alignment, zero margin and no bullet. Typefaces come from the theme
//   unless another weight is needed.
// - Every layout has a footer and slide number except the cover and the closing layout.

const { HEX, FONT, W, H, M, colX, spanW, track } = require("./brand");
const { C, background, lockup, lockupW, footerObjects, slideNumber, glassNight, glassDay } = require("./components");

const NAMES = {
	L1: "L1 Cover",
	L2: "L2 Statement",
	L3: "L3 Problem grid",
	L4: "L4 Feature split",
	L5: "L5 Product stage",
	L6: "L6 Flow",
	L7: "L7 Reason grid",
	L8: "L8 CTA",
};

const nightGround = () => background("bg-night-cone.png", HEX.night);

// ---------------------------------------------------------------- L1 Cover (dark)
const L1 = (() => {
	const brand = lockup({ cx: W / 2, y: 0.68, markSize: 0.8, wordPt: 30 });
	return {
		brand,
		kicker: { x: M, y: brand.bottom + 0.3, w: W - 2 * M, h: 0.3 },
		title: { x: M, y: brand.bottom + 0.66, w: W - 2 * M, h: 1.05, pt: 64 },
		subtitle: { x: colX(3), y: brand.bottom + 1.82, w: spanW(8), h: 0.5, pt: 20 },
		// A faint product picture that starts low and runs off the slide.
		ghost: { x: colX(2) + 0.5, y: 4.75, w: W - 2 * (colX(2) + 0.5), h: (W - 2 * (colX(2) + 0.5)) * 9 / 16 },
	};
})();

function defineL1(pres) {
	pres.defineSlideMaster({
		title: NAMES.L1,
		background: nightGround(),
		objects: [
			...L1.brand.objects,
			{
				placeholder: {
					options: {
						name: "kicker",
						type: "body",
						...pick(L1.kicker),
						fontFace: FONT.strong,
						fontSize: 13,
						charSpacing: 2,
						color: C.accent2,
						align: "center",
						valign: "top",
						margin: 0,
						bullet: false,
					},
					text: "WHO IT IS FOR",
				},
			},
			{
				placeholder: {
					options: {
						name: "title",
						type: "title",
						...pick(L1.title),
						fontSize: L1.title.pt,
						charSpacing: track(L1.title.pt),
						color: C.bg1,
						align: "center",
						valign: "top",
						margin: 0,
					},
					text: "Cover headline",
				},
			},
			{
				placeholder: {
					options: {
						name: "subtitle",
						type: "body",
						...pick(L1.subtitle),
						fontSize: L1.subtitle.pt,
						color: HEX.nightMuted,
						align: "center",
						valign: "top",
						margin: 0,
						bullet: false,
					},
					text: "One sentence about the product",
				},
			},
			picPh("ghost", L1.ghost, "Faded product picture"),
		],
	});
}

// ---------------------------------------------------------------- L4 Feature split (light)
// Left: section label, headline, summary and three points with icons.
// Right (columns 7 to 12): a large picture frame with a row of two or three frames, or a phone and two, below.
const L4 = (() => {
	const textW = spanW(6) - 0.15; // keeps clear of the picture column
	const proofY = [4.1, 4.92, 5.74];
	const mediaX = colX(7);
	const mediaW = spanW(6);
	return {
		kicker: { x: M, y: 0.9, w: textW, h: 0.3 },
		title: { x: M, y: 1.22, w: textW, h: 1.3, pt: 40 },
		body: { x: M, y: 2.62, w: textW - 0.2, h: 1.15, pt: 16 },
		proofY,
		proofH: 0.62,
		iconCircle: 0.48,
		iconSize: 0.27,
		proofX: M + 0.68,
		proofW: textW - 0.68,
		main: { x: mediaX, y: 0.9, w: mediaW, h: 3.9 },
		row: { x: mediaX, y: 5.05, w: mediaW, h: H - M - 5.05 },
		bloom: { x: 5.9, y: -0.6, w: 8.4, h: 8.0 },
	};
})();

/** Frames of equal width for the lower row of L4 (n of them). A non-zero phoneW reserves that much at the left. */
function l4Row(n, phoneW = 0) {
	const gap = 0.25;
	const x0 = L4.row.x + (phoneW ? phoneW + gap : 0);
	const w = (L4.row.x + L4.row.w - x0 - gap * (n - 1)) / n;
	return Array.from({ length: n }, (_, i) => ({ x: x0 + i * (w + gap), y: L4.row.y, w, h: L4.row.h }));
}

function defineL4(pres) {
	const proofPh = (i) => ({
		placeholder: {
			options: {
				name: `proof${i + 1}`,
				type: "body",
				x: L4.proofX,
				y: L4.proofY[i],
				w: L4.proofW,
				h: L4.proofH,
				fontSize: 14,
				color: C.text2,
				lineSpacingMultiple: 1.1,
				valign: "top",
				margin: 0,
				bullet: false,
			},
			text: `Supporting point ${i + 1}`,
		},
	});
	const iconCircle = (i) => ({
		text: {
			text: "",
			options: {
				shape: "ellipse",
				x: M,
				y: L4.proofY[i] - 0.06,
				w: L4.iconCircle,
				h: L4.iconCircle,
				fill: { color: C.accent1, transparency: 88 },
				line: { type: "none" },
				objectName: `Proof icon circle ${i + 1}`,
			},
		},
	});
	pres.defineSlideMaster({
		title: NAMES.L4,
		background: { color: HEX.day },
		objects: [
			bloom(L4.bloom, "Bloom media"),
			kickerPh(L4.kicker),
			titlePh(L4.title, false, "What the reader gains"),
			bodyPh(L4.body, false, { text: "A short summary of the benefit and how the product provides it." }),
			...[0, 1, 2].flatMap((i) => [iconCircle(i), proofPh(i)]),
			picPh("media-main", L4.main, "Large picture"),
			...l4Row(2).map((r, i) => picPh(`media-${i + 1}`, r, `Small picture ${i + 1}`)),
			...footerObjects(),
		],
		slideNumber: slideNumber(),
	});
}

// ---------------------------------------------------------------- placeholders shared by the other layouts
// Section label and headline sit in the same place on every content layout.
function kickerPh(g, night = false) {
	return {
		placeholder: {
			options: {
				name: "kicker",
				type: "body",
				...pick(g),
				fontFace: FONT.strong,
				fontSize: 12,
				charSpacing: 1.5,
				color: night ? C.accent2 : C.accent1,
				valign: "top",
				margin: 0,
				bullet: false,
			},
			text: "SECTION LABEL",
		},
	};
}

function titlePh(g, night = false, text = "Headline") {
	return {
		placeholder: {
			options: {
				name: "title",
				type: "title",
				...pick(g),
				fontSize: g.pt,
				charSpacing: track(g.pt),
				lineSpacingMultiple: 0.95,
				color: night ? C.bg1 : C.text1,
				align: "left",
				valign: "top",
				margin: 0,
			},
			text,
		},
	};
}

function bodyPh(g, night = false, { name = "body", text = "Supporting text", pt } = {}) {
	return {
		placeholder: {
			options: {
				name,
				type: "body",
				...pick(g),
				fontSize: pt || g.pt,
				lineSpacingMultiple: 1.2,
				color: night ? HEX.nightMuted : C.text2,
				align: "left",
				valign: "top",
				margin: 0,
				bullet: false,
			},
			text,
		},
	};
}

function bloom(g, name = "Bloom") {
	return { text: { text: "", options: { shape: "rect", ...pick(g), fill: { color: C.accent2 }, line: { type: "none" }, objectName: name } } };
}

function picPh(name, g, text) {
	return { placeholder: { options: { name, type: "pic", ...pick(g) }, text } };
}

// ---------------------------------------------------------------- L2 Statement (dark)
// Left: section label, large headline, support text and three short points. Right: room for one large object.
const L2 = (() => {
	const textW = 5.6;
	return {
		kicker: { x: M, y: 0.9, w: textW, h: 0.3 },
		title: { x: M, y: 1.22, w: textW, h: 1.35, pt: 44 },
		body: { x: M, y: 2.8, w: 4.9, h: 0.95, pt: 16 },
		pointY: [4.1, 4.85, 5.6],
		pointH: 0.6,
		iconCircle: 0.46,
		iconSize: 0.26,
		pointX: M + 0.66,
		pointW: textW - 0.9,
		hero: { x: colX(7), y: 1.0, w: spanW(6), h: 5.6 },
		still: { x: colX(7), y: 4.95, w: 2.4, h: 1.35 },
	};
})();

function defineL2(pres) {
	const pointPh = (i) => ({
		placeholder: {
			options: {
				name: `point${i + 1}`,
				type: "body",
				x: L2.pointX,
				y: L2.pointY[i],
				w: L2.pointW,
				h: L2.pointH,
				fontSize: 16,
				color: C.bg1,
				lineSpacingMultiple: 1.1,
				valign: "middle",
				margin: 0,
				bullet: false,
			},
			text: `Brief point ${i + 1}`,
		},
	});
	const iconCircle = (i) => ({
		text: {
			text: "",
			options: {
				shape: "ellipse",
				x: M,
				y: L2.pointY[i] + (L2.pointH - L2.iconCircle) / 2,
				w: L2.iconCircle,
				h: L2.iconCircle,
				fill: { color: C.accent2, transparency: 86 },
				line: { type: "none" },
				objectName: `Point icon circle ${i + 1}`,
			},
		},
	});
	pres.defineSlideMaster({
		title: NAMES.L2,
		background: nightGround(),
		objects: [
			kickerPh(L2.kicker, true),
			titlePh(L2.title, true, "A single strong statement"),
			bodyPh(L2.body, true, { text: "A sentence that explains the statement" }),
			...[0, 1, 2].flatMap((i) => [iconCircle(i), pointPh(i)]),
			picPh("still", L2.still, "Optional picture"),
			...footerObjects({ night: true }),
		],
		slideNumber: slideNumber({ night: true }),
	});
}

// ---------------------------------------------------------------- L3 Problem grid (dark)
// Headline band with an optional picture at the right, then four glass tiles of three columns each.
const L3 = (() => {
	const tileW = spanW(3);
	const tiles = [1, 4, 7, 10].map((c) => ({ x: colX(c), y: 3.15, w: tileW, h: 3.5 }));
	return {
		kicker: { x: M, y: 0.9, w: spanW(9), h: 0.3 },
		title: { x: M, y: 1.22, w: spanW(9), h: 0.75, pt: 40 },
		body: { x: M, y: 2.05, w: spanW(8), h: 0.65, pt: 16 },
		still: { x: colX(10), y: 0.9, w: tileW, h: (tileW * 9) / 16 },
		tiles,
		// Drawing area inside a tile, and the caption under it.
		prop: (t) => ({ x: t.x + 0.3, y: t.y + 0.35, w: t.w - 0.6, h: 1.75 }),
		label: (t) => ({ x: t.x + 0.3, y: t.y + 2.4, w: t.w - 0.6, h: 0.75 }),
	};
})();

function defineL3(pres) {
	const labelPh = (i) => ({
		placeholder: {
			options: {
				name: `label${i + 1}`,
				type: "body",
				...pick(L3.label(L3.tiles[i])),
				fontFace: FONT.strong,
				fontSize: 16,
				color: C.bg1,
				lineSpacingMultiple: 1.1,
				valign: "top",
				margin: 0,
				bullet: false,
			},
			text: `Caption ${i + 1}`,
		},
	});
	pres.defineSlideMaster({
		title: NAMES.L3,
		background: nightGround(),
		objects: [
			kickerPh(L3.kicker, true),
			titlePh(L3.title, true, "The situation now"),
			bodyPh(L3.body, true, { text: "A sentence that ties the four examples together." }),
			...[0, 1, 2, 3].map(labelPh),
			picPh("still", L3.still, "Optional picture"),
			...footerObjects({ night: true }),
		],
		slideNumber: slideNumber({ night: true }),
	});
}

// ---------------------------------------------------------------- L5 Product stage (light)
// Top: headline and description on the left, module chips in columns 9 to 12.
// Below: a glass frame (make_backgrounds.py draws a glow around this rectangle) with a side column next to it.
const L5 = (() => {
	const frame = { x: M, y: 3.4, w: 6.6, h: H - M - 3.4 };
	const right = colX(8);
	return {
		kicker: { x: M, y: 0.9, w: 7.9, h: 0.3 },
		title: { x: M, y: 1.22, w: 7.95, h: 0.75, pt: 40 },
		desc: { x: M, y: 2.12, w: spanW(8), h: 1.1 },
		descText: { x: M + 0.2, y: 2.33, w: spanW(8) - 0.4, h: 0.8, pt: 16 },
		chips: { x: colX(9), y: 1.22, w: spanW(4), pitchY: 0.5, h: 0.4, gap: 0.14 },
		frame,
		frameInset: 0.12,
		right: { x: right, w: M + (W - 2 * M) - right },
	};
})();

function defineL5(pres) {
	const f = L5.frame;
	const inset = L5.frameInset;
	const bg = background("bg-day-glass-glow.png", HEX.day);
	// The description is inset to sit on the background's glass panel; without that picture it lines up with the title.
	const descText = bg.path ? L5.descText : { ...L5.descText, x: L5.desc.x, w: L5.desc.w };
	pres.defineSlideMaster({
		title: NAMES.L5,
		background: bg,
		objects: [
			kickerPh(L5.kicker),
			titlePh(L5.title, false, "Product headline"),
			bodyPh(descText, false, { name: "description", text: "Short description of the product" }),
			{ text: { text: "", options: glassDay(f) } },
			picPh("media-main", { x: f.x + inset, y: f.y + inset, w: f.w - 2 * inset, h: f.h - 2 * inset }, "Main product view"),
			...footerObjects(),
		],
		slideNumber: slideNumber(),
	});
}

// ---------------------------------------------------------------- L6 Flow (light)
// Headline band at the top; the slide composes the flow in the region below it.
const L6 = (() => ({
	kicker: { x: M, y: 0.9, w: spanW(9), h: 0.3 },
	title: { x: M, y: 1.22, w: spanW(9), h: 0.75, pt: 40 },
	body: { x: M, y: 2.0, w: spanW(9), h: 0.85, pt: 16 },
	flow: { x: M, y: 3.1, w: W - 2 * M, bottom: H - M },
	bloom: { x: 3.4, y: 1.2, w: 11, h: 7 },
}))();

function defineL6(pres) {
	pres.defineSlideMaster({
		title: NAMES.L6,
		background: { color: HEX.day },
		objects: [
			bloom(L6.bloom, "Bloom flow"),
			kickerPh(L6.kicker),
			titlePh(L6.title, false, "Steps headline"),
			bodyPh(L6.body, false, { text: "A sentence that introduces the steps." }),
			...footerObjects(),
		],
		slideNumber: slideNumber(),
	});
}

// ---------------------------------------------------------------- L7 Reason grid (light)
// Two rows of three cards below the headline band.
const L7 = (() => {
	const cardW = spanW(4);
	const cardH = 1.75;
	const y0 = 2.9;
	const gapY = 0.2;
	return {
		kicker: { x: M, y: 0.9, w: spanW(9), h: 0.3 },
		title: { x: M, y: 1.22, w: W - 2 * M, h: 0.75, pt: 40 },
		body: { x: M, y: 2.0, w: spanW(9), h: 0.7, pt: 16 },
		cardW,
		cardH,
		cards: [0, 1].flatMap((r) => [1, 5, 9].map((c) => ({ x: colX(c), y: y0 + r * (cardH + gapY), w: cardW, h: cardH }))),
		iconCircle: 0.44,
		iconSize: 0.26,
		bloom: { x: 6.2, y: -1.0, w: 8.4, h: 7.2 },
	};
})();

function defineL7(pres) {
	pres.defineSlideMaster({
		title: NAMES.L7,
		background: { color: HEX.day },
		objects: [
			bloom(L7.bloom, "Bloom reasons"),
			kickerPh(L7.kicker),
			titlePh(L7.title, false, "Reasons headline"),
			bodyPh(L7.body, false, { text: "A sentence that frames the six cards." }),
			...footerObjects(),
		],
		slideNumber: slideNumber(),
	});
}

// ---------------------------------------------------------------- L8 CTA (dark, no footer)
// Left: logo, headline, message and two buttons. Right: an optional video or picture in a glass frame, with
// space under it for a QR code and a note.
const L8 = (() => {
	const markSize = 0.62;
	const wordPt = 26;
	const brand = lockup({ cx: M + lockupW(markSize, wordPt) / 2, y: 0.8, markSize, wordPt });
	const textW = spanW(6);
	const frame = { x: colX(7), y: 0.9, w: spanW(6), h: (spanW(6) * 9) / 16 + 0.24 };
	const top = brand.bottom + 0.3;
	return {
		brand,
		kicker: { x: M, y: top, w: textW, h: 0.3 },
		title: { x: M, y: top + 0.36, w: textW, h: 1.45, pt: 48 },
		message: { x: M, y: top + 2.0, w: textW, h: 0.5, pt: 20 },
		primary: { x: M, y: top + 2.8, w: 3.5, h: 0.64 },
		secondary: { x: M, y: top + 3.6, w: 3.5, h: 0.64 },
		frame,
		frameInset: 0.12,
		qr: { x: colX(7), y: 4.6, w: 1.75, h: 2.0 },
		qrNote: { x: colX(7) + 1.75 + 0.3, y: 5.2, w: 3.3, h: 0.8 },
	};
})();

function defineL8(pres) {
	const f = L8.frame;
	const inset = L8.frameInset;
	pres.defineSlideMaster({
		title: NAMES.L8,
		background: nightGround(),
		objects: [
			...L8.brand.objects,
			kickerPh(L8.kicker, true),
			titlePh(L8.title, true, "Closing headline"),
			bodyPh(L8.message, true, { name: "message", text: "What to do next" }),
			{ text: { text: "", options: glassNight(f) } },
			picPh("video", { x: f.x + inset, y: f.y + inset, w: f.w - 2 * inset, h: f.h - 2 * inset }, "Optional video or picture"),
		],
	});
}

function defineLayouts(pres) {
	defineL1(pres);
	defineL2(pres);
	defineL3(pres);
	defineL4(pres);
	defineL5(pres);
	defineL6(pres);
	defineL7(pres);
	defineL8(pres);
}

function pick({ x, y, w, h }) {
	return { x, y, w, h };
}

module.exports = { NAMES, L1, L2, L3, L4, L5, L6, L7, L8, l4Row, defineLayouts };
