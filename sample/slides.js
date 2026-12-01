// Sample deck: a made-up order and bake planning app for small neighbourhood bakeries.
// All slide copy and speaker notes are here; layouts and drawing helpers arrive from the engine as `kit`.
// Unknown facts stay as [TOKENS] in dashed chips until someone can fill them from a real source.

module.exports = async function buildSlides(pres, kit) {
	const { DECK, ROLE, HEX, FONT, C, M, W, PX, colX, spanW, track, measure, props } = kit;
	const { NAMES, L1, L2, L3, L4, L5, L6, L7, L8, l4Row } = kit;
	const { RADIUS, PHONE_BEZEL, media, phone, icon, planChip, roleChip, roleChipW, moduleChip, glass, shadowDay, shadowNight, qrData } = kit;

	const name = DECK.productName;
	const audience = "FOR NEIGHBOURHOOD BAKERIES";

	function notes(slide, message, ...more) {
		slide.addNotes([message, ...more].join("\n\n"));
	}

	/** Icon centred in one of the tinted circles. */
	const circleIcon = (slide, { iconName, hex, x, y, circle, size, alt }) =>
		icon(slide, { name: iconName, hex, x: x + (circle - size) / 2, y: y + (circle - size) / 2, size, alt });

	// ------------------------------------------------------------ S01 cover
	async function cover(slide) {
		media(slide, { id: "A01", kind: "Screenshot", what: "tomorrow's bake board, shown faintly", ...L1.ghost, night: true, ghost: true, valign: "top" });
		slide.addText(audience, { placeholder: "kicker" });
		slide.addText("Bake what was ordered.", { placeholder: "title" });
		slide.addText("Orders, batches and tomorrow's bake plan on one shared board.", { placeholder: "subtitle" });
		notes(slide, `Open with the promise: ${name} turns the day's orders into a bake plan.`, "Asset slot A01 sits faintly behind the title.");
	}

	// ------------------------------------------------------------ S02 how things are today
	async function today(slide) {
		slide.addText("AN ORDINARY WEEK", { placeholder: "kicker" });
		slide.addText("Orders turn up everywhere", { placeholder: "title" });
		slide.addText("A notebook, a phone, an inbox and the van each hold a piece of tomorrow's bake.", { placeholder: "body" });
		const tiles = [
			{
				caption: "Counter orders in a notebook",
				draw: (box) =>
					props.register(slide, box, {
						heading: "SATURDAY",
						rows: [
							{ value: "×12", length: 0.9 },
							{ value: "×6", length: 0.65, struck: true },
							{ value: "×1", length: 0.85 },
							{ value: "×20", length: 0.75 },
							{ value: "×4", length: 0.55 },
						],
					}),
			},
			{
				caption: "Late changes by message",
				draw: (box) =>
					props.chat(slide, box, {
						bubbles: [
							{ text: "Can we add 6 buns?", time: "4:12", mine: false },
							{ text: "Sure, adding them", time: "4:30", mine: true },
							{ text: "Make it 8, sorry!", time: "5:02", mine: false },
						],
					}),
			},
			{
				caption: "Café orders sent by email",
				draw: (box) => props.mail(slide, box, { heading: "Orders mailbox", subjects: ["Friday order", "Nut-free tray", "Extra loaves"] }),
			},
			{ caption: "Drop-offs kept in one head", draw: (box) => props.map(slide, box) },
		];
		for (const [i, t] of L3.tiles.entries()) {
			glass(slide, { ...t, name: `Tile ${i + 1}` });
			await tiles[i].draw(L3.prop(t));
			slide.addText(tiles[i].caption, { placeholder: `label${i + 1}` });
		}
		media(slide, { id: "A02", kind: "Photo", what: "Optional: paper order slips by the till", ...L3.still, night: true });
		notes(slide, "Walk through the four tiles from left to right. They are drawings of everyday tools, not product screens.", "Add market context only with a named source: [MARKET_DATA_SOURCE].");
	}

	// ------------------------------------------------------------ S03 the cost of it
	async function problem(slide) {
		slide.addText("FIVE IN THE MORNING", { placeholder: "kicker" });
		slide.addText("The ovens are hot.\nThe count isn't.", { placeholder: "title" });
		slide.addText("The early shift adds up slips, scrolls back through messages and guesses which list is the latest.", { placeholder: "body" });
		const points = [
			{ icon: "sms", text: "A change that came after the dough was mixed" },
			{ icon: "receipt_long", text: "A slip that never reached the list" },
			{ icon: "content_copy", text: "Two bake lists, and no one sure which counts" },
		];
		for (const [i, p] of points.entries()) {
			slide.addText(p.text, { placeholder: `point${i + 1}` });
			await circleIcon(slide, { iconName: p.icon, hex: HEX.accentNight, x: M, y: L2.pointY[i] + (L2.pointH - L2.iconCircle) / 2, circle: L2.iconCircle, size: L2.iconSize, alt: p.text });
		}
		planChip(slide, { text: "[CUSTOMER_METRIC]", x: M, y: 6.35, night: true });

		// Right-hand side: the spreadsheet with its file name, and a calendar laid over its lower corner.
		const colW = [0.4, 1.2, 0.9, 0.8, 0.8, 1.3];
		const rows = [
			["B-201", "Sat", "Rye", "12", "Ready"],
			["B-202", "Sat", "Buns", "6 / 8", "Unsure"],
			["B-203", "Sat", "Tart", "4", "Ready"],
			["B-204", "Sat", "Rolls", "—", "Missing"],
			["B-205", "Sat", "Cake", "1", "Ready"],
			["B-206", "Sat", "Seeded", "8", "Ready"],
		];
		const top = 1.2;
		const sheet = props.spreadsheet(slide, { x: L2.hero.x, y: top, tabW: 5.4, colW, rows: rows.length });
		await icon(slide, { name: "table_chart", hex: sheet.iconHex, x: L2.hero.x + 0.2, y: top + (sheet.tabH - 0.32) / 2, size: 0.32, alt: "Spreadsheet" });
		slide.addText("saturday_bake_NEW_v2.xlsx", {
			x: L2.hero.x + 0.62,
			y: top,
			w: 4.7,
			h: sheet.tabH,
			fontFace: FONT.strong,
			fontSize: 20,
			color: sheet.ink,
			valign: "middle",
			margin: 0,
			isTextBox: true,
			objectName: "Prop sheet filename",
		});
		props.sheetTable(slide, { x: L2.hero.x, sheetY: sheet.sheetY, rowH: sheet.rowH, colW, headings: ["Order", "Day", "Item", "Qty", "State"], rows, flag: { row: 1, col: 3 } });
		// Its corner snaps to the sheet's grid, which keeps the cell text around it whole.
		const calX = L2.hero.x + colW.slice(0, 4).reduce((a, b) => a + b, 0);
		props.calendar(slide, { x: calX, y: sheet.sheetY + sheet.rowH * 6, w: W - M - calX }, { month: "SEPTEMBER", weekdays: ["M", "T", "W", "T", "F", "S", "S"], startColumn: 1, days: 30, markedDay: 12 });
		media(slide, { id: "A03", kind: "Photo", what: "Optional: the bake room before opening", ...L2.still, night: true });
		notes(slide, "Stay on one morning: the cost of scattered orders is paid before the shop opens.", "[CUSTOMER_METRIC] stays until a real, sourced figure exists.", "The spreadsheet and calendar are invented examples.");
	}

	// ------------------------------------------------------------ S04 solution overview
	async function overview(slide) {
		slide.addText("THE IDEA", { placeholder: "kicker" });
		slide.addText("One list, from order to oven", { placeholder: "title" });
		slide.addText(`${name} collects each order as it comes in, groups the day into batches and gives the bake room one plan. Your till and your bookkeeping stay as they are.`, { placeholder: "body" });

		const gap = 0.45;
		const pad = 0.2;
		const outsideGap = 0.55;
		const cardW = (L6.flow.w - 3 * gap - 2 * pad - outsideGap) / 5;
		const panel = { x: M, y: L6.flow.y, w: 2 * pad + 4 * cardW + 3 * gap, h: 2.3 };
		const cardY = panel.y + 0.55;
		const cardH = 1.6;
		const xs = [0, 1, 2, 3].map((i) => M + pad + i * (cardW + gap));
		xs.push(panel.x + panel.w + outsideGap);

		// A tinted panel groups the four steps the product covers; the fifth card stays outside it.
		slide.addShape("roundRect", { ...panel, rectRadius: RADIUS, fill: { color: C.accent1, transparency: 94 }, line: { color: C.accent1, width: 1, transparency: 40 }, objectName: "Product panel" });
		const tag = `Inside ${name}`;
		slide.addText(tag, { shape: "roundRect", rectRadius: 0.15, x: xs[0], y: panel.y + 0.14, w: measure(tag, FONT.strong, 12) + 0.32, h: 0.3, fill: { color: C.accent1, transparency: 85 }, fontFace: FONT.strong, fontSize: 12, color: C.accent1, align: "center", valign: "middle", margin: 0, objectName: "Label inside" });
		slide.addText("Alongside it", { x: xs[4], y: panel.y + 0.14, w: cardW, h: 0.3, fontFace: FONT.strong, fontSize: 12, color: C.text2, valign: "middle", margin: 0, isTextBox: true, objectName: "Label alongside" });

		const steps = [
			{ text: "ORDERS COME IN", icon: "add_shopping_cart" },
			{ text: "BATCHES ADD UP", icon: "calculate" },
			{ text: "HEAD BAKER CHECKS", icon: "fact_check" },
			{ text: "BAKE PLAN GOES OUT", icon: "print" },
			{ text: "YOUR TILL AND BOOKS", icon: "point_of_sale", outside: true },
		];
		for (const [i, step] of steps.entries()) {
			const x = xs[i];
			slide.addShape("roundRect", {
				x,
				y: cardY,
				w: cardW,
				h: cardH,
				rectRadius: RADIUS,
				fill: { color: step.outside ? C.bg2 : C.bg1 },
				line: step.outside ? { color: C.text2, width: 1, dashType: "dash" } : { type: "none" },
				...(step.outside ? {} : { shadow: shadowDay() }),
				objectName: `Step card ${i + 1}`,
			});
			const circle = 0.46;
			slide.addShape("ellipse", { x: x + 0.18, y: cardY + 0.18, w: circle, h: circle, fill: { color: step.outside ? C.text2 : C.accent1, transparency: 88 }, line: { type: "none" }, objectName: `Step icon circle ${i + 1}` });
			await circleIcon(slide, { iconName: step.icon, hex: step.outside ? HEX.muted : HEX.accentDay, x: x + 0.18, y: cardY + 0.18, circle, size: 0.27, alt: step.text });
			slide.addText(step.text, { x: x + 0.18, y: cardY + 0.78, w: cardW - 0.3, h: 0.72, fontFace: FONT.strong, fontSize: 14, charSpacing: 0.5, color: C.text1, valign: "top", margin: 0, lineSpacingMultiple: 1.05, isTextBox: true, objectName: `Step text ${i + 1}` });
			if (i < steps.length - 1) {
				const mid = (x + cardW + xs[i + 1]) / 2;
				await icon(slide, { name: "arrow_forward", hex: HEX.muted, x: mid - 0.15, y: cardY + cardH / 2 - 0.15, size: 0.3, alt: "next" });
			}
		}
		// Small picture of the printed plan, under the step that produces it.
		media(slide, { id: "A04", kind: "Screenshot", what: "printed bake plan", x: xs[3], y: panel.y + panel.h + 0.15, w: cardW, h: (cardW * 9) / 16 });

		slide.addText(
			[
				{ text: "Fewer slips.", options: { color: C.text1, breakLine: true } },
				{ text: "One clear list.", options: { color: C.accent1 } },
			],
			{ x: M, y: 5.68, w: 5.2, h: 0.95, fontFace: FONT.display, fontSize: 30, charSpacing: track(30), lineSpacingMultiple: 0.95, valign: "top", margin: 0, isTextBox: true, objectName: "Tagline" },
		);
		notes(slide, `${name} covers the stretch between taking an order and baking it. The till and the books are not replaced.`, "Asset slot A04: the printed plan.");
	}

	// ------------------------------------------------------------ S05 the product
	async function product(slide) {
		slide.addText(`MEET ${name.toUpperCase()}`, { placeholder: "kicker" });
		slide.addText("One board for the whole bakery", { placeholder: "title" });
		slide.addText(`${name} is an order and bake planning app for small neighbourhood bakeries, shared by the counter, the bake room and the delivery run.`, { placeholder: "description" });

		const modules = [
			["Orders", "receipt_long"],
			["Batches", "bakery_dining"],
			["Recipes", "menu_book"],
			["Stock", "inventory"],
			["Rounds", "local_shipping"],
			["Labels", "label"],
		];
		const chipW = (L5.chips.w - L5.chips.gap) / 2;
		for (const [i, [text, iconName]] of modules.entries()) {
			await moduleChip(slide, { text, iconName, x: L5.chips.x + (i % 2) * (chipW + L5.chips.gap), y: L5.chips.y + Math.floor(i / 2) * L5.chips.pitchY, w: chipW, h: L5.chips.h });
		}

		const f = L5.frame;
		const inset = L5.frameInset;
		media(slide, { id: "A05a", kind: "Recording", what: "a slow tour of tomorrow's bake board", x: f.x + inset, y: f.y + inset, w: f.w - 2 * inset, h: f.h - 2 * inset });

		// Side column: the role chips wrapped over as many rows as needed, the board's views, then a picture.
		const side = L5.right;
		const chipH = 12 / 72 + 0.16;
		let x = side.x;
		let y = f.y;
		for (const role of Object.keys(ROLE)) {
			const w = roleChipW(role);
			if (x + w > side.x + side.w + 0.001) {
				x = side.x;
				y += chipH + 0.14;
			}
			roleChip(slide, { role, x, y });
			x += w + 0.12;
		}
		const viewsY = y + chipH + 0.28;
		slide.addText("Today · Tomorrow · This week · Repeats", { x: side.x, y: viewsY, w: side.w, h: 0.3, fontFace: FONT.strong, fontSize: 14, color: C.text1, valign: "middle", margin: 0, isTextBox: true, objectName: "Views line" });
		const pictureY = viewsY + 0.5;
		media(slide, { id: "A05b", kind: "Screenshot", what: "the same day for the counter and the bake room", x: side.x, y: pictureY, w: side.w, h: f.y + f.h - pictureY });
		notes(slide, "Introduce the board and who uses it. Each role opens the part of the day it works on.", "Asset slots: A05a (recording in the glass frame), A05b (two roles side by side).");
	}

	// ------------------------------------------------------------ S06 to S09 one capability each
	/** Builder for a feature slide: three points with icons (a point may name a plan tier) and its own pictures. */
	function capability({ kicker, title, body, points, pictures, note }) {
		return async (slide) => {
			slide.addText(kicker, { placeholder: "kicker" });
			slide.addText(title, { placeholder: "title" });
			slide.addText(body, { placeholder: "body" });
			for (const [i, p] of points.entries()) {
				// Details are kept to one line so that the three rows stay evenly spaced.
				if (measure(p.detail, FONT.body, 14) > L4.proofW - 0.1) throw new Error(`Point detail is too long for one line: "${p.detail}"`);
				slide.addText(
					[
						{ text: p.heading, options: { fontFace: FONT.strong, color: C.text1, breakLine: true } },
						{ text: p.detail, options: { color: C.text2 } },
					],
					{ placeholder: `proof${i + 1}` },
				);
				const y = L4.proofY[i];
				await circleIcon(slide, { iconName: p.icon, hex: HEX.accentDay, x: M, y: y - 0.06, circle: L4.iconCircle, size: L4.iconSize, alt: p.heading });
				if (p.plan) planChip(slide, { text: p.plan, x: L4.proofX + measure(p.heading, FONT.strong, 14) + 0.12, y: y - 0.04 });
			}
			pictures(slide);
			notes(slide, ...note);
		};
	}

	const orders = capability({
		kicker: "ORDERS",
		title: "Every order,\nin one list",
		body: "Counter, phone and café orders go into the same list, so the bake starts from a single total.",
		points: [
			{ icon: "add_shopping_cart", heading: "Quick entry at the counter", detail: "Pick the items, the day and a collection time." },
			{ icon: "event_repeat", heading: "Standing orders repeat", detail: "A weekly café order returns without retyping." },
			{ icon: "history", heading: "Changes stay visible", detail: "Each edit shows what changed, and when." },
		],
		pictures(slide) {
			// A tall phone beside the main picture, both above a row of two.
			const bezel = PHONE_BEZEL * PX;
			const phoneW = (L4.main.h - 2 * bezel) * (9 / 19.5) + 2 * bezel;
			media(slide, { id: "A06b", kind: "Screenshot", what: "the order list for one day", ...L4.main, w: L4.main.w - phoneW - 0.25 });
			phone(slide, { x: L4.main.x + L4.main.w - phoneW, y: L4.main.y, w: phoneW, h: L4.main.h, slot: { id: "A06m", kind: "Recording", what: "new order on a phone" } });
			const [a, b] = l4Row(2);
			media(slide, { id: "A06a", kind: "Recording", what: "taking an order at the counter", ...a });
			media(slide, { id: "A06c", kind: "Screenshot", what: "change history of one order", ...b });
		},
		note: ["Start where the work starts: someone asks for bread.", "Asset slots: A06b, A06m, A06a, A06c."],
	});

	const batches = capability({
		kicker: "BATCHES",
		title: "Batches that\nadd themselves up",
		body: "Orders that share a dough are grouped, and your recipes turn the count into weights.",
		points: [
			{ icon: "calculate", heading: "Totals by dough", detail: "Counts roll up into one figure for each mix." },
			{ icon: "scale", heading: "Weights from recipes", plan: "Plus", detail: "Each recipe is scaled to the day's count." },
			{ icon: "schedule", heading: "Timed for the ovens", detail: "Batches are listed by when they are due." },
		],
		pictures(slide) {
			media(slide, { id: "A07a", kind: "Recording", what: "orders grouping into batches", ...L4.main });
			const [a, b] = l4Row(2);
			media(slide, { id: "A07b", kind: "Screenshot", what: "one recipe scaled up", ...a });
			media(slide, { id: "A07c", kind: "Screenshot", what: "batches in oven order", ...b });
		},
		note: ["Show one dough from separate orders to a single weight.", "The Plus chip marks a feature of the paid plan in this sample.", "Asset slots: A07a, A07b, A07c."],
	});

	const plan = capability({
		kicker: "BAKE PLAN",
		title: "Tomorrow's plan,\nready tonight",
		body: "After the order cut-off, the head baker checks the day and sends one plan to the bake room.",
		points: [
			{ icon: "lock_clock", heading: "A cut-off you set", detail: "Later orders are flagged for a decision." },
			{ icon: "edit_note", heading: "Notes travel with orders", detail: "Allergen and finishing notes stay on the line." },
			{ icon: "print", heading: "On paper or a tablet", detail: "A large-type sheet made for the bench." },
		],
		pictures(slide) {
			media(slide, { id: "A08a", kind: "Screenshot", what: "tomorrow's bake plan", ...L4.main });
			const [a, b, c] = l4Row(3);
			media(slide, { id: "A08b", kind: "Screenshot", what: "late order flag", ...a });
			media(slide, { id: "A08c", kind: "Screenshot", what: "allergen note", ...b });
			media(slide, { id: "A08d", kind: "Photo", what: "plan on the bench", ...c });
		},
		note: ["The plan is settled the evening before, while there is still time to ask a question.", "Asset slots: A08a, A08b, A08c, A08d."],
	});

	const rounds = capability({
		kicker: "DELIVERY ROUNDS",
		title: "Crates packed\nin stop order",
		body: "Wholesale orders become a packing list and a stop list for the driver, from the same totals.",
		points: [
			{ icon: "checklist", heading: "A packing list per stop", detail: "Tick off each crate as it is filled." },
			{ icon: "route", heading: "Stops in your order", detail: "Drag them into the order you drive." },
			{ icon: "receipt", heading: "A slip for every crate", plan: "Plus", detail: "Print the delivery note that rides with it." },
		],
		pictures(slide) {
			media(slide, { id: "A09a", kind: "Screenshot", what: "the morning's stop list", ...L4.main });
			const [a, b] = l4Row(2);
			media(slide, { id: "A09b", kind: "Recording", what: "reordering two stops", ...a });
			media(slide, { id: "A09c", kind: "Screenshot", what: "printed delivery note", ...b });
		},
		note: ["Close the capability section at the shop door: the right crates, in the right order.", "Asset slots: A09a, A09b, A09c."],
	});

	// ------------------------------------------------------------ S10 one day, end to end
	async function day(slide) {
		slide.addText(`A DAY WITH ${name.toUpperCase()}`, { placeholder: "kicker" });
		slide.addText("From first order to last drop", { placeholder: "title" });
		slide.addText("The counter takes orders, the head baker checks the plan, bakers work by batch and the driver follows the stops.", { placeholder: "body" });

		// One lane per role (two rows for the counter, which has two steps). Steps move to the right over time.
		const pitch = 0.76;
		const y0 = 2.85;
		const lanes = [
			{ role: "Counter", rows: 2 },
			{ role: "Head baker", rows: 1 },
			{ role: "Baker", rows: 1 },
			{ role: "Driver", rows: 1 },
		];
		let row = 0;
		for (const lane of lanes) {
			const y = y0 + row * pitch;
			const h = lane.rows * pitch - 0.06;
			slide.addShape("roundRect", { x: M, y, w: L6.flow.w, h, rectRadius: 0.12, fill: { color: C.bg2 }, line: { type: "none" }, objectName: `Lane ${lane.role}` });
			roleChip(slide, { role: lane.role, x: M + 0.18, y: y + (h - (12 / 72 + 0.16)) / 2 });
			row += lane.rows;
		}

		const steps = [
			{ name: "Take the order", benefit: "Day, time and notes are captured once", thumb: ["A06a", "Recording"] },
			{ name: "Record a late change", benefit: "The total updates for everyone", thumb: ["A06c", "Screenshot"] },
			{ name: "Check tomorrow's plan", benefit: "Odd counts are caught the evening before", thumb: ["A08a", "Screenshot"] },
			{ name: "Bake by batch", benefit: "Each tray list matches the orders", thumb: ["A07c", "Screenshot"] },
			{ name: "Pack and deliver", benefit: "Crates follow the stops you set", thumb: ["A09a", "Screenshot"] },
		];
		const numberD = 0.26;
		const thumbW = 1.15;
		const textW = 4.25;
		const cardW = 0.1 + numberD + 0.1 + thumbW + 0.12 + textW + 0.1;
		const cardH = 0.62;
		const areaLeft = M + 1.75;
		const areaRight = M + L6.flow.w - 0.1;
		const dx = (areaRight - areaLeft - cardW) / (steps.length - 1);
		for (const [i, step] of steps.entries()) {
			const x = areaLeft + i * dx;
			const y = y0 + i * pitch + 0.04;
			slide.addShape("roundRect", { x, y, w: cardW, h: cardH, rectRadius: 0.1, fill: { color: C.bg1 }, line: { type: "none" }, shadow: shadowDay(), objectName: `Step card ${i + 1}` });
			slide.addText(String(i + 1), { shape: "ellipse", x: x + 0.1, y: y + (cardH - numberD) / 2, w: numberD, h: numberD, fill: { color: C.accent1 }, fontFace: FONT.strong, fontSize: 12, color: C.bg1, align: "center", valign: "middle", margin: 0, objectName: `Step number ${i + 1}` });
			media(slide, { id: step.thumb[0], kind: step.thumb[1], thumb: true, x: x + 0.1 + numberD + 0.1, y: y + 0.06, w: thumbW, h: cardH - 0.12 });
			slide.addText(
				[
					{ text: step.name, options: { fontFace: FONT.strong, color: C.text1, breakLine: true } },
					{ text: step.benefit, options: { color: C.text2 } },
				],
				{ x: x + 0.1 + numberD + 0.1 + thumbW + 0.12, y: y + 0.06, w: textW, h: cardH - 0.12, fontFace: FONT.body, fontSize: 14, valign: "middle", margin: 0, isTextBox: true, objectName: `Step text ${i + 1}` },
			);
		}
		notes(slide, "Tell it as one day: order, change, check, bake, deliver.", "Describe the real hand-overs of a bakery here: [WORKFLOW_DETAILS].", "The small pictures reuse slots A06a, A06c, A07c, A08a and A09a.");
	}

	// ------------------------------------------------------------ S11 reasons to choose it
	async function reasons(slide) {
		slide.addText(`WHY ${name.toUpperCase()}`, { placeholder: "kicker" });
		slide.addText("A bake plan, not another till", { placeholder: "title" });
		slide.addText("It looks after one step, between taking an order and baking it, and keeps that step simple.", { placeholder: "body" });
		planChip(slide, { text: "[COMPETITOR_INFORMATION]", x: colX(10), y: 2.05 });
		const cards = [
			{ icon: "storefront", heading: "Made for small shops", detail: "Set up around your own items and bake days." },
			{ icon: "devices", heading: "Phone, tablet or paper", detail: "Use whichever suits the counter and the bench." },
			{ icon: "point_of_sale", heading: "Your till stays put", detail: `${name} plans the bake. Payments stay where they are.` },
			{ icon: "event_repeat", heading: "Repeat orders", detail: "Regular orders come back on their own day." },
			{ icon: "label", heading: "Order labels", plan: "Plus", detail: "Collection names and allergen notes print together." },
			{ icon: "group", heading: "A view for each role", detail: "Counter, bake room and driver see their own list." },
		];
		const pad = 0.24;
		for (const [i, card] of cards.entries()) {
			const c = L7.cards[i];
			slide.addShape("roundRect", { x: c.x, y: c.y, w: c.w, h: c.h, rectRadius: RADIUS, fill: { color: C.bg1 }, line: { color: C.text2, width: 0.5, transparency: 85 }, shadow: shadowDay(), objectName: `Reason card ${i + 1}` });
			slide.addShape("ellipse", { x: c.x + pad, y: c.y + pad, w: L7.iconCircle, h: L7.iconCircle, fill: { color: C.accent1, transparency: 88 }, line: { type: "none" }, objectName: `Reason icon circle ${i + 1}` });
			await circleIcon(slide, { iconName: card.icon, hex: HEX.accentDay, x: c.x + pad, y: c.y + pad, circle: L7.iconCircle, size: L7.iconSize, alt: card.heading });
			const tx = c.x + pad + L7.iconCircle + 0.16;
			slide.addText(
				[
					{ text: card.heading, options: { fontFace: FONT.strong, fontSize: 16, color: C.text1, breakLine: true } },
					{ text: card.detail, options: { fontSize: 14, color: C.text2 } },
				],
				{ x: tx, y: c.y + pad - 0.04, w: c.x + c.w - tx - 0.14, h: c.h - 2 * pad + 0.04, fontFace: FONT.body, valign: "top", margin: 0, lineSpacingMultiple: 1.1, paraSpaceAfter: 4, isTextBox: true, objectName: `Reason text ${i + 1}` },
			);
			if (card.plan) planChip(slide, { text: card.plan, x: tx + measure(card.heading, FONT.strong, 16) + 0.12, y: c.y + pad - 0.06 });
		}
		notes(slide, "Six reasons, all about this product.", "Add a comparison only when each line has a source: [COMPETITOR_INFORMATION].");
	}

	// ------------------------------------------------------------ S12 next step
	async function nextStep(slide) {
		const host = (url) => new URL(url).host;
		slide.addText(audience, { placeholder: "kicker" });
		slide.addText("Tomorrow's bake,\nsettled tonight.", { placeholder: "title" });
		slide.addText("Try a sample week, or ask for a walkthrough.", { placeholder: "message" });

		// A shape whose name starts with "Gradient " is painted with the theme's gradient.
		slide.addText(`Visit ${host(DECK.urls.site)}`, { shape: "roundRect", rectRadius: L8.primary.h / 2, ...L8.primary, fill: { color: C.accent2 }, line: { type: "none" }, fontFace: FONT.strong, fontSize: 16, color: C.text1, align: "center", valign: "middle", margin: 0, objectName: "Gradient button primary" });
		slide.addText("Ask for a walkthrough", { shape: "roundRect", rectRadius: L8.secondary.h / 2, ...L8.secondary, fill: { type: "none" }, line: { color: C.accent2, width: 1.5 }, fontFace: FONT.strong, fontSize: 16, color: C.bg1, align: "center", valign: "middle", margin: 0, objectName: "Button secondary" });

		const f = L8.frame;
		const inset = L8.frameInset;
		media(slide, { id: "A12", kind: "Video", what: "Optional: a short clip of the morning bake", x: f.x + inset, y: f.y + inset, w: f.w - 2 * inset, h: f.h - 2 * inset, night: true });

		// The QR code sits on a light card so that its dark squares keep their contrast.
		const q = L8.qr;
		slide.addShape("roundRect", { x: q.x, y: q.y, w: q.w, h: q.h, rectRadius: RADIUS, fill: { color: C.bg1 }, line: { type: "none" }, shadow: shadowNight(), objectName: "QR card" });
		const size = q.w - 0.3;
		slide.addImage({ data: await qrData(DECK.urls.demo), x: q.x + 0.15, y: q.y + 0.15, w: size, h: size, altText: `QR code for ${DECK.urls.demo}`, objectName: "QR code" });
		slide.addText("See the demo", { x: q.x, y: q.y + 0.15 + size + 0.02, w: q.w, h: 0.3, fontFace: FONT.strong, fontSize: 14, color: C.text1, align: "center", valign: "middle", margin: 0, isTextBox: true, objectName: "QR caption" });
		slide.addText(
			[
				{ text: "Help pages:", options: { breakLine: true } },
				{ text: host(DECK.urls.docs), options: { fontFace: FONT.strong, color: C.bg1 } },
			],
			{ ...L8.qrNote, fontFace: FONT.body, fontSize: 14, color: HEX.nightMuted, valign: "middle", margin: 0, isTextBox: true, objectName: "Help line" },
		);
		planChip(slide, { text: "[CUSTOMER_TESTIMONIAL]", x: L8.qrNote.x, y: 6.2, night: true });
		notes(slide, `End with one clear choice: visit the site or ask for a walkthrough. The QR code opens ${DECK.urls.demo}.`, "[CUSTOMER_TESTIMONIAL] stays until a bakery has agreed to be quoted.", "Asset slot A12: optional clip in the glass frame.");
	}

	const slides = [
		["Introduction", NAMES.L1, cover],
		["Introduction", NAMES.L3, today],
		["Introduction", NAMES.L2, problem],
		["Solution", NAMES.L6, overview],
		["Solution", NAMES.L5, product],
		["Capabilities", NAMES.L4, orders],
		["Capabilities", NAMES.L4, batches],
		["Capabilities", NAMES.L4, plan],
		["Capabilities", NAMES.L4, rounds],
		["Why it matters", NAMES.L6, day],
		["Why it matters", NAMES.L7, reasons],
		["Next step", NAMES.L8, nextStep],
	];
	let section;
	for (const [title, layout, build] of slides) {
		// A section has to be declared before its first slide.
		if (title !== section) pres.addSection({ title: (section = title) });
		await build(pres.addSlide({ masterName: layout, sectionTitle: title }));
	}
};
