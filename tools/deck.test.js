// End-to-end tests:  node --test tools/deck.test.js
// Needs `npm ci` in tools/, and python-pptx in .venv (export_deck.sh creates it) or in $DECK_PYTHON.

const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const JSZip = require(require.resolve("jszip", { paths: [require.resolve("pptxgenjs")] }));

const ROOT = path.resolve(__dirname, "..");
const SAMPLE = path.join(ROOT, "sample");
const VENV = path.join(ROOT, ".venv", "bin", "python");
const PYTHON = process.env.DECK_PYTHON || (fs.existsSync(VENV) ? VENV : "python3");

const run = (command, args) => spawnSync(command, args, { cwd: ROOT, encoding: "utf8" });
const build = (deck) => run(process.execPath, [path.join(__dirname, "build_deck.js"), deck]);
const checkCopy = (deck, terms) => run(PYTHON, [path.join(__dirname, "check_copy.py"), deck, "--terms", terms]);

/** A throwaway copy of the sample deck (without its output) next to a file that is outside it. */
function copySample(t) {
	const base = fs.mkdtempSync(path.join(os.tmpdir(), "deck-test-"));
	t.after(() => fs.rmSync(base, { recursive: true, force: true }));
	const deck = path.join(base, "deck");
	fs.cpSync(SAMPLE, deck, { recursive: true, filter: (src) => path.relative(SAMPLE, src) !== "out" });
	const outside = path.join(base, "outside.png");
	fs.writeFileSync(outside, "not part of the deck");
	return { base, deck, outside };
}

function editFile(file, from, to) {
	const before = fs.readFileSync(file, "utf8");
	assert.ok(before.includes(from), `${file} no longer contains ${from}`);
	fs.writeFileSync(file, before.replace(from, () => to));
}

function assertRejected(deck) {
	const result = build(deck);
	assert.notEqual(result.status, 0);
	assert.match(result.stderr, /must be inside the deck folder/);
}

test("the sample builds with 12 slides and passes the copy check", async (t) => {
	const { deck } = copySample(t);
	const built = build(deck);
	assert.equal(built.status, 0, built.stderr);
	const pptx = path.join(deck, "out", "loafline-deck.pptx");
	const zip = await JSZip.loadAsync(fs.readFileSync(pptx));
	assert.equal(Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).length, 12);
	const checked = checkCopy(pptx, path.join(deck, "banned_terms.txt"));
	assert.equal(checked.status, 0, checked.stdout + checked.stderr);
});

test("the copy check rejects a banned term on a slide, in notes or in a table", (t) => {
	const { base, deck } = copySample(t);
	assert.equal(build(deck).status, 0);
	const pptx = path.join(deck, "out", "loafline-deck.pptx");
	for (const [term, place] of [["ovens are hot", "S03 \\(slide\\)"], ["stay on one morning", "S03 \\(notes\\)"], ["Seeded", "S03 \\(slide\\)"]]) {
		const terms = path.join(base, "terms.txt");
		fs.writeFileSync(terms, `# comment\n${term}\n`);
		const result = checkCopy(pptx, terms);
		assert.equal(result.status, 1, result.stdout + result.stderr);
		assert.match(result.stdout, new RegExp(`${place}: ${term}`));
	}
});

test("a logo outside the deck folder is rejected", (t) => {
	const { deck, outside } = copySample(t);
	for (const logo of ["../outside.png", outside]) {
		const theme = JSON.parse(fs.readFileSync(path.join(SAMPLE, "theme.json"), "utf8"));
		fs.writeFileSync(path.join(deck, "theme.json"), JSON.stringify({ ...theme, logo }));
		assertRejected(deck);
	}
});

test("a slot file outside the deck folder is rejected", (t) => {
	const { deck } = copySample(t);
	editFile(path.join(deck, "slides.js"), 'id: "A01",', 'id: "A01", file: "../outside.png",');
	assertRejected(deck);
});

test("a link in assets/ that leaves the deck folder is rejected", (t) => {
	const { deck, outside } = copySample(t);
	fs.mkdirSync(path.join(deck, "assets"));
	fs.symlinkSync(outside, path.join(deck, "assets", "A01-board.png"));
	assertRejected(deck);
});
