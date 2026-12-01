// Build an editable .pptx from a deck folder.
//
//   node tools/build_deck.js [deck-folder]        (default: sample/ in the repo root)
//
// The deck folder holds theme.json, slides.js and optionally assets/ and backgrounds/. The result is written
// to <deck folder>/out/. slides.js is run as code, so only build decks you trust.
//
// pptxgenjs writes the file. A second pass then adds what it has no option for: theme colours and fonts,
// unbulleted body placeholders, gradients on shapes named "Bloom …", "Surface …" or "Gradient …", an SVG
// for every "Icon …" picture, rounded and shadowed "Media …" frames, and videos that autoplay and loop.

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const pptxgen = require("pptxgenjs");
const JSZip = require(require.resolve("jszip", { paths: [require.resolve("pptxgenjs")] }));
const brand = require("./deck/brand");

const { THEME, SCHEME, HEX, loadDeck, resolveInside } = brand;

const escapeXml = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

async function main() {
	const deck = loadDeck(process.argv[2] ?? path.join(__dirname, "..", "sample"));
	// Required only now, because these modules read the theme as they load.
	const components = require("./deck/components");
	const layouts = require("./deck/layouts");
	const props = require("./deck/props");
	const buildSlides = require(resolveInside(deck.dir, "slides.js", "slides.js"));

	const pres = new pptxgen();
	pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in
	pres.title = deck.title;
	pres.subject = deck.subject;
	pres.author = deck.author;
	pres.company = escapeXml(deck.author); // pptxgenjs inserts this one as it is
	pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };

	// pptxgenjs labels placeholders "Text 1" and the like. Pass each one's own name through as its object name,
	// which makes PowerPoint's list of objects readable.
	const define = pres.defineSlideMaster.bind(pres);
	pres.defineSlideMaster = (props) =>
		define({
			...props,
			objects: (props.objects || []).map((o) =>
				o.placeholder ? { placeholder: { ...o.placeholder, options: { objectName: o.placeholder.options.name, ...o.placeholder.options } } } : o,
			),
		});
	layouts.defineLayouts(pres);
	await buildSlides(pres, { ...brand, ...components, ...layouts, props });

	fs.mkdirSync(deck.outDir, { recursive: true });
	const out = path.join(deck.outDir, deck.output);
	await pres.writeFile({ fileName: out });
	await postProcess(out, components);
	console.log(path.relative(process.cwd(), out));
}

// ---------------------------------------------------------------- post-process

const SVG_EXT = "{96DAC541-7B7A-43D3-8B79-37D633B846F1}";
const SVG_NS = "http://schemas.microsoft.com/office/drawing/2016/SVG/main";
const IMAGE_REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/image";

function themeXml(xml) {
	const name = escapeXml(THEME.name);
	const clr = (tag, hex) => `<a:${tag}><a:srgbClr val="${hex}"/></a:${tag}>`;
	const scheme = `<a:clrScheme name="${name}">` + SCHEME.map((k) => clr(k, THEME.colors[k])).join("") + "</a:clrScheme>";
	const fonts =
		`<a:fontScheme name="${name}">` +
		`<a:majorFont><a:latin typeface="${THEME.headFontFace}"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont>` +
		`<a:minorFont><a:latin typeface="${THEME.bodyFontFace}"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont>` +
		"</a:fontScheme>";
	// Replacement functions, so that "$" in a product name stays literal.
	return xml
		.replace(/<a:theme ([^>]*?)name="[^"]*"/, (m, attrs) => `<a:theme ${attrs}name="${name}"`)
		.replace(/<a:clrScheme[\s\S]*?<\/a:clrScheme>/, () => scheme)
		.replace(/<a:fontScheme[\s\S]*?<\/a:fontScheme>/, () => fonts);
}

// The default master bullets body text; no layout here wants that.
function masterXml(xml) {
	return xml.replace(
		/(<p:bodyStyle>\s*<a:lvl1pPr) marL="342900" indent="-342900"([^>]*>)([\s\S]*?)<a:buFont[^>]*\/><a:buChar char="•"\/>/,
		'$1 marL="0" indent="0"$2$3<a:buNone/>',
	);
}

// Gradient fills, chosen by the first word of a shape's name.
function gradientFills() {
	const stop = (pos, colour, alpha) =>
		`<a:gs pos="${pos}"><a:schemeClr val="${colour}">${alpha === undefined ? "" : `<a:alpha val="${alpha}"/>`}</a:schemeClr></a:gs>`;
	return {
		// Soft accent glow that fades out. It reaches zero at 68%, because a circular path only gets to
		// 100% in the corners; this way the shape's edges never show.
		Bloom:
			'<a:gradFill rotWithShape="1"><a:gsLst>' +
			stop(0, "accent2", 18000) +
			stop(34000, "accent2", 9000) +
			stop(68000, "accent2", 0) +
			stop(100000, "accent2", 0) +
			'</a:gsLst><a:path path="circle"><a:fillToRect l="50000" t="50000" r="50000" b="50000"/></a:path></a:gradFill>',
		// Raised objects on the dark ground, shaded from top to bottom.
		Surface:
			'<a:gradFill rotWithShape="1"><a:gsLst>' +
			`<a:gs pos="0"><a:srgbClr val="${HEX.surface}"/></a:gs>` +
			`<a:gs pos="100000"><a:srgbClr val="${HEX.surfaceDeep}"/></a:gs>` +
			'</a:gsLst><a:lin ang="5400000" scaled="0"/></a:gradFill>',
		// Brand gradient across the three dark-ground accents, left to right.
		Gradient:
			'<a:gradFill rotWithShape="1"><a:gsLst>' +
			stop(0, "accent2") +
			stop(50000, "accent3") +
			stop(100000, "accent4") +
			'</a:gsLst><a:lin ang="0" scaled="0"/></a:gradFill>',
	};
}

function gradients(xml) {
	const fills = gradientFills();
	return xml.replace(/<p:sp>[\s\S]*?<\/p:sp>/g, (sp) => {
		const name = (sp.match(/<p:cNvPr [^>]*name="([^"]*)"/) || [])[1] || "";
		const kind = Object.keys(fills).find((k) => name.startsWith(k + " "));
		if (!kind) return sp;
		return sp.replace(/(<p:spPr>[\s\S]*?)<a:solidFill>[\s\S]*?<\/a:solidFill>/, `$1${fills[kind]}`);
	});
}

// Round the corners of "Media …" pictures and videos (see media() in components.js) to match the slots they
// replace, and give them a shadow.
const EMU = 914400;
function mediaFrames(xml, { RADIUS, PHONE_SCREEN_RADIUS }) {
	return xml.replace(/<p:pic>[\s\S]*?<\/p:pic>/g, (pic) => {
		const m = pic.match(/<p:cNvPr [^>]*name="Media( thumb| ghost| phone)? /);
		if (!m || m[1] === " ghost") return pic;
		const kind = m[1];
		const [, cx, cy] = pic.match(/<a:ext cx="(\d+)" cy="(\d+)"\/>/);
		const radius = (kind === " thumb" ? 0.08 : kind === " phone" ? PHONE_SCREEN_RADIUS : RADIUS) * EMU;
		const adj = Math.round((radius / Math.min(+cx, +cy)) * 100000);
		const shadow =
			'<a:effectLst><a:outerShdw blurRad="381000" dist="152400" dir="5400000" algn="t" rotWithShape="0">' +
			`<a:srgbClr val="${HEX.night}"><a:alpha val="18000"/></a:srgbClr></a:outerShdw></a:effectLst>`;
		const effects = kind === " phone" ? "" : shadow; // a phone screen relies on the body's shadow
		return pic.replace(/<a:prstGeom prst="rect"><a:avLst\/><\/a:prstGeom>/, `<a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val ${adj}"/></a:avLst></a:prstGeom>${effects}`);
	});
}

// An MP4 states its length in the "mvhd" box; newer boxes (version 1) widen the time fields to 64 bits.
function mp4DurationMs(buf) {
	const i = buf.indexOf("mvhd");
	if (i < 0) throw new Error("MP4 file has no mvhd box");
	const v1 = buf[i + 4] === 1;
	const scale = buf.readUInt32BE(i + (v1 ? 24 : 16));
	const dur = v1 ? Number(buf.readBigUInt64BE(i + 28)) : buf.readUInt32BE(i + 20);
	return Math.round((dur / scale) * 1000);
}

// pptxgenjs writes no timing, which leaves videos click-to-play. Add the tree PowerPoint uses for
// "Start: Automatically" with "Loop until Stopped".
async function videoTiming(zip, partPath, xml) {
	if (xml.includes("<p:timing")) return xml;
	const relsPath = partPath.replace(/([^/]+)$/, "_rels/$1.rels");
	const rels = await zip.file(relsPath).async("string");
	const videos = [];
	for (const [pic] of xml.matchAll(/<p:pic>[\s\S]*?<\/p:pic>/g)) {
		const link = pic.match(/<a:videoFile r:link="([^"]+)"/);
		if (!link) continue;
		const spid = pic.match(/<p:cNvPr id="(\d+)"/)[1];
		const target = rels.match(new RegExp(`Id="${link[1]}"[^>]*Target="\\.\\./media/([^"]+)"`))[1];
		videos.push({ spid, ms: mp4DurationMs(await zip.file(`ppt/media/${target}`).async("nodebuffer")) });
	}
	if (!videos.length) return xml;
	let id = 4;
	const plays = videos
		.map(
			({ spid, ms }, n) =>
				`<p:par><p:cTn id="${++id}" presetID="1" presetClass="mediacall" presetSubtype="0" fill="hold" nodeType="${n ? "withEffect" : "afterEffect"}">` +
				'<p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>' +
				`<p:cmd type="call" cmd="playFrom(0.0)"><p:cBhvr><p:cTn id="${++id}" dur="${ms}" fill="hold"/><p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl></p:cBhvr></p:cmd>` +
				"</p:childTnLst></p:cTn></p:par>",
		)
		.join("");
	const nodes = videos
		.map(
			({ spid }) =>
				`<p:video><p:cMediaNode vol="80000"><p:cTn id="${++id}" repeatCount="indefinite" fill="hold" display="0">` +
				'<p:stCondLst><p:cond delay="indefinite"/></p:stCondLst>' +
				'<p:endCondLst><p:cond evt="onStopAudio" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:endCondLst>' +
				`</p:cTn><p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl></p:cMediaNode></p:video>`,
		)
		.join("");
	const timing =
		'<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>' +
		'<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>' +
		'<p:par><p:cTn id="3" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst>' +
		`<p:par><p:cTn id="4" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>${plays}</p:childTnLst></p:cTn></p:par>` +
		"</p:childTnLst></p:cTn></p:par>" +
		"</p:childTnLst></p:cTn>" +
		'<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>' +
		'<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>' +
		`${nodes}</p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>`;
	// The schema is strict about position: timing follows clrMapOvr and any transition.
	return xml.replace(/<\/p:clrMapOvr>(<p:transition\b[^>]*\/>|<p:transition\b[\s\S]*?<\/p:transition>)?/, (m) => m + timing);
}

// Icon pictures carry their symbol and colour in the object name. Link a matching SVG to each, keeping the
// PNG for viewers that can't draw SVG.
async function icons(zip, partPath, xml, svgParts, iconSvg) {
	const relsPath = partPath.replace(/([^/]+)$/, "_rels/$1.rels");
	let rels = await zip.file(relsPath).async("string");
	let nextId = Math.max(0, ...[...rels.matchAll(/Id="rId(\d+)"/g)].map((m) => +m[1])) + 1;
	xml = xml.replace(/<p:pic>[\s\S]*?<\/p:pic>/g, (pic) => {
		const m = pic.match(/<p:cNvPr [^>]*name="Icon ([a-z0-9_]+) ([0-9A-F]{6})"/);
		if (!m || pic.includes(SVG_EXT)) return pic;
		const [, name, hex] = m;
		const media = `icon-${name}-${hex}.svg`;
		svgParts.set(`ppt/media/${media}`, iconSvg(name, hex));
		const rId = `rId${nextId++}`;
		rels = rels.replace("</Relationships>", `<Relationship Id="${rId}" Type="${IMAGE_REL}" Target="../media/${media}"/></Relationships>`);
		const ext = `<a:extLst><a:ext uri="${SVG_EXT}"><asvg:svgBlip xmlns:asvg="${SVG_NS}" r:embed="${rId}"/></a:ext></a:extLst>`;
		return pic
			.replace(/<a:blip (r:embed="[^"]+")\s*\/>/, `<a:blip $1>${ext}</a:blip>`)
			.replace(/<a:blip (r:embed="[^"]+")>([\s\S]*?)<\/a:blip>/, (blip, attr, inner) => (inner.includes(SVG_EXT) ? blip : `<a:blip ${attr}>${inner}${ext}</a:blip>`));
	});
	zip.file(relsPath, rels);
	return xml;
}

// Layout backgrounds and logos are stored once per layout; keep a single copy of identical files.
async function dedupeMedia(zip) {
	const keep = new Map(); // hash -> media file name
	const replace = new Map(); // duplicate name -> kept name
	const media = Object.keys(zip.files).filter((n) => /^ppt\/media\/[^/]+$/.test(n)).sort();
	for (const name of media) {
		const hash = crypto.createHash("sha1").update(await zip.file(name).async("nodebuffer")).digest("hex");
		const base = name.slice("ppt/media/".length);
		if (keep.has(hash)) replace.set(base, keep.get(hash));
		else keep.set(hash, base);
	}
	if (!replace.size) return;
	for (const name of Object.keys(zip.files).filter((n) => n.endsWith(".rels"))) {
		let rels = await zip.file(name).async("string");
		const before = rels;
		rels = rels.replace(/Target="\.\.\/media\/([^"]+)"/g, (m, base) => (replace.has(base) ? `Target="../media/${replace.get(base)}"` : m));
		if (rels !== before) zip.file(name, rels);
	}
	for (const base of replace.keys()) zip.remove(`ppt/media/${base}`);
}

// Every slide gets a copy of all its layout's placeholders. Picture placeholders that the slide covers with
// "Media …" pictures stay empty, and PowerPoint would show their prompt text over them while editing.
// Remove placeholders without text from slides; the layouts still offer them.
function dropEmptyPlaceholders(xml) {
	return xml.replace(/<p:sp>[\s\S]*?<\/p:sp>/g, (sp) => {
		if (!/<p:ph[\s>\/]/.test(sp)) return sp;
		const text = [...sp.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]).join("").trim();
		return text || /<a:fld /.test(sp) ? sp : "";
	});
}

async function postProcess(file, components) {
	const zip = await JSZip.loadAsync(fs.readFileSync(file));
	const svgParts = new Map();
	for (const name of Object.keys(zip.files)) {
		if (/^ppt\/theme\/theme\d+\.xml$/.test(name)) {
			zip.file(name, themeXml(await zip.file(name).async("string")));
		} else if (name === "ppt/slideMasters/slideMaster1.xml") {
			zip.file(name, masterXml(await zip.file(name).async("string")));
		} else if (/^ppt\/(slides\/slide|slideLayouts\/slideLayout)\d+\.xml$/.test(name)) {
			let xml = mediaFrames(gradients(await zip.file(name).async("string")), components);
			xml = await icons(zip, name, xml, svgParts, components.iconSvg);
			if (name.startsWith("ppt/slides/")) xml = await videoTiming(zip, name, dropEmptyPlaceholders(xml));
			zip.file(name, xml);
		}
	}
	for (const [part, svg] of svgParts) zip.file(part, svg);
	await dedupeMedia(zip);
	if (svgParts.size) {
		const ct = "[Content_Types].xml";
		let types = await zip.file(ct).async("string");
		if (!types.includes('Extension="svg"')) {
			types = types.replace("<Default ", '<Default Extension="svg" ContentType="image/svg+xml"/><Default ');
			zip.file(ct, types);
		}
	}
	fs.writeFileSync(file, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
