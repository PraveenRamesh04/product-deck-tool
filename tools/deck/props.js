// Everyday objects drawn with native shapes, used to illustrate a problem: a ruled notebook page, message
// bubbles, a mail list, a street map, a spreadsheet and a month calendar. All words and numbers are passed in
// by the deck's slides.js.
//
// They are drawn for the dark ground: raised surfaces in a tint of the dark colour (a shape named
// "Surface …" gets a gradient in the post-process), light ink, accent rules, and the warning colour only
// on the item that needs attention.

const { HEX, FONT, measure, mix } = require("./brand");
const { C, shadowNight, icon } = require("./components");

const SURFACE = HEX.surface;
const RAISED = HEX.surfaceRaised;
const INK = HEX.day;
const SOFT = HEX.nightMuted;
const DIM = HEX.nightDim;
const GRID = mix(SURFACE, INK, 0.1); // table borders
const FLAG = mix(SURFACE, HEX.danger, 0.45); // fill of the highlighted table cell

const rim = () => ({ color: C.accent2, width: 0.75, transparency: 60 });

/** Raised page or window with an accent rim and shadow. */
const page = (slide, { x, y, w, h, radius = 0.08, name }) =>
	slide.addShape("roundRect", { x, y, w, h, rectRadius: radius, fill: { color: SURFACE }, line: rim(), shadow: shadowNight(), objectName: `Surface ${name}` });

const bar = (slide, { x, y, w, h = 0.05, color = INK, transparency = 0, name = "Prop line" }) =>
	slide.addShape("roundRect", { x, y, w, h, rectRadius: h / 2, fill: { color, transparency }, line: { type: "none" }, objectName: name });

const rule = (slide, { x, y, w, color, pt = 0.75, transparency = 0, name = "Prop rule", dash }) =>
	slide.addShape("line", { x, y, w, h: 0, line: { color, width: pt, transparency, ...(dash ? { dashType: dash } : {}) }, objectName: name });

const label = (slide, text, o) =>
	slide.addText(text, { fontFace: FONT.body, fontSize: 11, color: SOFT, valign: "middle", margin: 0, isTextBox: true, ...o });

// ---------------------------------------------------------------- ruled notebook page
/** rows: [{ value, length, struck }]. `length` is the width in inches of the bar standing for handwriting. */
function register(slide, { x, y, w, h }, { heading, rows }) {
	page(slide, { x, y, w, h, radius: 0.06, name: "notebook page" });
	const step = 0.22;
	const first = y + 0.42;
	const n = Math.floor((y + h - 0.1 - first) / step) + 1;
	for (let i = 0; i < n; i++) rule(slide, { x: x + 0.08, y: first + i * step, w: w - 0.16, color: C.accent2, transparency: 80 });
	slide.addShape("line", { x: x + 0.4, y: y + 0.08, w: 0, h: h - 0.16, line: { color: C.danger, width: 1, transparency: 35 }, objectName: "Prop margin line" });
	label(slide, heading, { x: x + 0.52, y: first - 0.3, w: 1.2, h: 0.24, fontFace: FONT.strong, fontSize: 10, charSpacing: 1, color: DIM, objectName: "Prop page heading" });
	rows.slice(0, n - 1).forEach((row, i) => {
		const ry = first + (i + 1) * step - step / 2;
		bar(slide, { x: x + 0.52, y: ry - 0.022, w: row.length, h: 0.045, transparency: 45 });
		label(slide, row.value, { x: x + w - 0.62, y: ry - 0.1, w: 0.5, h: 0.2, fontSize: 10, color: INK, align: "right", transparency: 15, objectName: "Prop page value" });
		if (row.struck) rule(slide, { x: x + w - 0.6, y: ry, w: 0.5, color: INK, pt: 1.25, name: "Prop struck value" });
	});
}

// ---------------------------------------------------------------- message bubbles
function ticks(slide, { x, y }) {
	for (const dx of [0, 0.06])
		slide.addShape("custGeom", {
			x: x + dx,
			y,
			w: 0.1,
			h: 0.08,
			fill: { type: "none" },
			line: { color: C.accent2, width: 1.25 },
			points: [{ x: 0, y: 0.04, moveTo: true }, { x: 0.035, y: 0.08 }, { x: 0.1, y: 0 }],
			objectName: "Prop read tick",
		});
}

/** bubbles: up to three of { text, time, mine }. Own messages sit on the right and carry read ticks. */
function chat(slide, { x, y, w, h }, { bubbles }) {
	const bubbleH = 0.52;
	const gap = (h - 3 * bubbleH) / 2;
	bubbles.forEach((b, i) => {
		const bw = Math.min(w, measure(b.text, FONT.body, 12) + 0.34);
		const bx = b.mine ? x + w - bw : x;
		const by = y + i * (bubbleH + gap);
		slide.addShape("roundRect", {
			x: bx,
			y: by,
			w: bw,
			h: bubbleH,
			rectRadius: 0.14,
			fill: b.mine ? { color: C.accent2, transparency: 76 } : { color: RAISED },
			line: rim(),
			shadow: shadowNight(),
			objectName: `Prop chat bubble ${i + 1}`,
		});
		label(slide, b.text, { x: bx + 0.14, y: by + 0.06, w: bw - 0.2, h: 0.24, fontSize: 12, color: INK, objectName: `Prop chat text ${i + 1}` });
		const timeR = bx + bw - (b.mine ? 0.32 : 0.14);
		label(slide, b.time, { x: timeR - 0.45, y: by + 0.3, w: 0.45, h: 0.16, fontSize: 9, color: DIM, align: "right", objectName: "Prop chat time" });
		if (b.mine) ticks(slide, { x: bx + bw - 0.27, y: by + 0.345 });
	});
}

// ---------------------------------------------------------------- mail list
/** The first subject is shown as unread; every other row gets a paperclip. */
async function mail(slide, { x, y, w, h }, { heading, subjects }) {
	page(slide, { x, y, w, h, name: "mail window" });
	label(slide, heading, { x: x + 0.15, y: y + 0.07, w: w - 0.3, h: 0.28, fontFace: FONT.strong, fontSize: 12, color: INK });
	const avatars = [C.accent2, C.accent3, C.accent4, C.positive];
	const rowH = 0.32;
	const top = y + 0.42;
	const rows = Math.min(subjects.length, Math.floor((y + h - 0.06 - top) / rowH));
	for (let i = 0; i < rows; i++) {
		const ry = top + i * rowH;
		rule(slide, { x: x + 0.1, y: ry, w: w - 0.2, color: INK, transparency: 90, name: "Prop mail divider" });
		if (i === 0) slide.addShape("ellipse", { x: x + 0.1, y: ry + rowH / 2 - 0.03, w: 0.06, h: 0.06, fill: { color: C.accent2 }, line: { type: "none" }, objectName: "Prop unread dot" });
		slide.addShape("ellipse", { x: x + 0.22, y: ry + 0.06, w: 0.2, h: 0.2, fill: { color: avatars[i % avatars.length], transparency: 40 }, line: { type: "none" }, objectName: "Prop avatar" });
		label(slide, subjects[i], { x: x + 0.52, y: ry + 0.02, w: w - 0.9, h: rowH - 0.04, fontFace: i === 0 ? FONT.strong : FONT.body, fontSize: 10.5, color: i === 0 ? INK : SOFT, objectName: "Prop mail subject" });
		if (i % 2 === 0) await icon(slide, { name: "attach_file", hex: SOFT, x: x + w - 0.34, y: ry + 0.06, size: 0.19, alt: "Paperclip" });
	}
}

// ---------------------------------------------------------------- street map with pins
function pin(slide, { cx, tipY, s, color }) {
	const cy = tipY - 0.707 * s;
	slide.addShape("teardrop", { x: cx - s / 2, y: cy - s / 2, w: s, h: s, rotate: 135, fill: { color }, line: { type: "none" }, shadow: shadowNight(), objectName: "Prop map pin" });
	const d = s * 0.38;
	slide.addShape("ellipse", { x: cx - d / 2, y: cy - d / 2, w: d, h: d, fill: { color: C.text1 }, line: { type: "none" }, objectName: "Prop map pin dot" });
}

function map(slide, { x, y, w, h }) {
	page(slide, { x, y, w, h, name: "map" });
	const road = (x1, y1, x2, y2, pt) =>
		slide.addShape("line", {
			x: Math.min(x1, x2),
			y: Math.min(y1, y2),
			w: Math.abs(x2 - x1),
			h: Math.abs(y2 - y1),
			flipV: (x2 - x1) * (y2 - y1) < 0,
			line: { color: INK, width: pt, transparency: 88 },
			objectName: "Prop road",
		});
	road(x + 0.06, y + 0.55, x + w - 0.06, y + 0.55, 6);
	road(x + 0.85, y + 0.06, x + 0.85, y + h - 0.06, 6);
	road(x + 0.06, y + h - 0.35, x + w - 0.06, y + 0.25, 4);
	road(x + w - 0.6, y + 0.06, x + w - 0.6, y + h - 0.06, 4);
	const pins = [
		{ cx: x + 0.85, tipY: y + 0.95, s: 0.34, color: C.accent2 },
		{ cx: x + w - 0.6, tipY: y + 0.75, s: 0.34, color: C.accent3 },
		{ cx: x + 1.5, tipY: y + h - 0.28, s: 0.34, color: C.accent4 },
	];
	const route = { color: C.accent2, width: 1.25, dashType: "dash", transparency: 45 };
	slide.addShape("line", { x: pins[0].cx, y: pins[1].tipY, w: pins[1].cx - pins[0].cx, h: pins[0].tipY - pins[1].tipY, flipV: true, line: { ...route }, objectName: "Prop route" });
	slide.addShape("line", { x: pins[0].cx, y: pins[0].tipY, w: pins[2].cx - pins[0].cx, h: pins[2].tipY - pins[0].tipY, line: { ...route }, objectName: "Prop route" });
	for (const p of pins) pin(slide, p);
}

// ---------------------------------------------------------------- spreadsheet
/**
 * Spreadsheet window: a filename tab, the sheet body and two older copies peeking out behind it.
 * `rows` counts the data rows. Returns the geometry needed for the tab text and for what overlaps the sheet.
 */
function spreadsheet(slide, { x, y, tabW, colW, rows }) {
	const rowH = 0.33;
	const w = colW.reduce((a, b) => a + b, 0);
	const tabH = 0.58;
	const sheetY = y + tabH;
	const h = rowH * (2 + rows); // column letters and heading row come first
	// Further back is darker.
	[
		{ d: 0.28, c: mix(HEX.night, SURFACE, 0.35) },
		{ d: 0.14, c: mix(HEX.night, SURFACE, 0.65) },
	].forEach(({ d, c }) =>
		slide.addShape("roundRect", { x: x + d, y: sheetY + d, w, h, rectRadius: 0.05, fill: { color: c }, line: rim(), shadow: shadowNight(), objectName: "Prop older sheet copy" }),
	);
	slide.addShape("roundRect", { x, y: sheetY, w, h, rectRadius: 0.05, fill: { color: SURFACE }, line: rim(), shadow: shadowNight(), objectName: "Prop sheet body" });
	slide.addShape("round2SameRect", { x, y, w: tabW, h: tabH + 0.02, rectRadius: 0.12, fill: { color: RAISED }, line: rim(), shadow: shadowNight(), objectName: "Prop sheet tab" });
	return { sheetY, rowH, w, h, tabH, ink: INK, iconHex: HEX.accentNight };
}

/**
 * The cells. colW[0] is the row-number column; `headings` and each of `rows` have one entry per other column.
 * `flag` ({ row, col }, both 0-based over the data) fills and outlines the cell that needs attention.
 * A value of "—" is dimmed.
 */
function sheetTable(slide, { x, sheetY, rowH, colW, headings, rows: dataRows, flag }) {
	const b = (pt = 0.75, color = GRID) => ({ type: "solid", pt, color });
	const cell = (text, o = {}) => ({
		text,
		options: { fontFace: FONT.body, fontSize: 12, color: INK, valign: "middle", align: "left", margin: [0, 0.08, 0, 0.08], border: [b(), b(), b(), b()], fill: { color: SURFACE }, ...o },
	});
	const head = (text) => cell(text, { fill: { color: RAISED }, color: DIM, align: "center", fontFace: FONT.label, margin: [0, 0.02, 0, 0.02] });
	const frozen = [b(), b(), b(1.75, mix(SURFACE, INK, 0.35)), b()];
	const letters = headings.map((_, i) => String.fromCharCode(65 + i));
	const rows = [["", ...letters].map(head)];
	rows.push([
		cell("1", { fill: { color: RAISED }, color: DIM, align: "center", fontFace: FONT.label, border: frozen }),
		...headings.map((t) => cell(t, { fontFace: FONT.strong, fill: { color: mix(SURFACE, INK, 0.05) }, border: frozen })),
	]);
	dataRows.forEach((r, i) => {
		rows.push([
			cell(String(i + 2), { fill: { color: RAISED }, color: DIM, align: "center", fontFace: FONT.label }),
			...r.map((t, j) => (flag && i === flag.row && j === flag.col ? cell(t, { fill: { color: FLAG }, fontFace: FONT.strong, align: "center" }) : cell(t, { color: t === "—" ? DIM : INK }))),
		]);
	});
	slide.addTable(rows, { x, y: sheetY, w: colW.reduce((a, c) => a + c, 0), colW, rowH, objectName: "Prop spreadsheet" });
	if (!flag) return;
	const col = flag.col + 1;
	const cx = x + colW.slice(0, col).reduce((a, c) => a + c, 0);
	slide.addShape("rect", { x: cx, y: sheetY + rowH * (flag.row + 2), w: colW[col], h: rowH, fill: { type: "none" }, line: { color: INK, width: 1.75 }, objectName: "Prop selected cell" });
}

// ---------------------------------------------------------------- month calendar
/**
 * One month, weeks running left to right. `startColumn` (0 to 6) is where day 1 falls, `weekdays` the seven
 * column letters and `markedDay` the day ringed in the warning colour; later days are dimmed.
 */
function calendar(slide, { x, y, w }, { month, weekdays, startColumn, days, markedDay }) {
	const cols = 7;
	const weeks = Math.ceil((startColumn + days) / cols);
	const pad = 0.14;
	const cw = (w - 2 * pad) / cols;
	const rh = 0.3;
	const stripH = 0.46;
	const tableY = y + stripH + 0.1;
	const h = stripH + 0.1 + rh * (weeks + 1) + 0.14;
	page(slide, { x, y, w, h, radius: 0.1, name: "calendar page" });
	slide.addShape("round2SameRect", { x, y, w, h: stripH, rectRadius: 0.1, fill: { color: RAISED }, line: { type: "none" }, objectName: "Prop calendar header" });
	slide.addText(month, { x: x + pad, y, w: w - 2 * pad, h: stripH, fontFace: FONT.strong, fontSize: 12, charSpacing: 1.5, color: INK, valign: "middle", margin: 0, isTextBox: true, objectName: "Prop calendar month" });
	[0.3, 0.7].forEach((f) => slide.addShape("ellipse", { x: x + w * f - 0.05, y: y - 0.05, w: 0.1, h: 0.1, fill: { color: SURFACE }, line: { color: C.accent2, width: 1, transparency: 30 }, objectName: "Prop calendar ring" }));

	const cell = (text, o = {}) => ({ text, options: { fontFace: FONT.label, fontSize: 12, color: INK, align: "center", valign: "middle", margin: 0, ...o } });
	const rows = [weekdays.map((d) => cell(d, { color: DIM, fontFace: FONT.strong }))];
	for (let r = 0; r < weeks; r++) {
		rows.push(
			Array.from({ length: cols }, (_, c) => {
				const d = r * cols + c - startColumn + 1;
				if (d < 1 || d > days) return cell("");
				return cell(String(d), d === markedDay ? { fontFace: FONT.strong } : d > markedDay ? { color: DIM } : {});
			}),
		);
	}
	// Drawn before the table, so that the date prints over its ring.
	const index = startColumn + markedDay - 1;
	const d = 0.34;
	const rx = x + pad + ((index % cols) + 0.5) * cw - d / 2;
	const ry = tableY + (Math.floor(index / cols) + 1.5) * rh - d / 2;
	slide.addShape("ellipse", { x: rx, y: ry, w: d, h: d, fill: { color: C.danger, transparency: 55 }, line: { color: C.danger, width: 2 }, objectName: "Prop calendar marked day" });
	slide.addTable(rows, { x: x + pad, y: tableY, w: cw * cols, colW: Array(cols).fill(cw), rowH: rh, objectName: "Prop calendar days" });
	return { h };
}

module.exports = { register, chat, mail, map, spreadsheet, sheetTable, calendar };
