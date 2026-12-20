// Self-tests for the CSV Dedupe entry.
// Run: node test_csv.mjs   (exits non-zero on any failure)
//
// Coverage:
//  1. Hand-written unit cases pinning the brief's semantics: header printed
//     once unchanged, whole-line duplicate removal keeping first occurrence
//     and order, a single trailing empty line ignored, every output line
//     \n-terminated, no CSV parsing (quotes/commas are plain bytes).
//  2. An independent string-based reference cross-checked on generated
//     files (property test).
//  3. File-mode edges: empty file, header only, several .in files, CRLF.
//  4. main.ts (the grader entrypoint) matches main.mjs.
//  5. A bulk performance run (300k rows) with spot verification.

import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const MJS = join(here, "main.mjs");
const TS = join(here, "main.ts");
let failures = 0;
function check(name, cond, extra = "") {
  if (cond) console.log("ok   -", name);
  else { failures++; console.log("FAIL -", name, extra); }
}
function runPipe(entry, input) {
  return execFileSync("node", [entry], { input, encoding: "utf8" });
}
function runFiles(entry, files) {
  const root = mkdtempSync(join(tmpdir(), "csv-test-"));
  const inD = join(root, "input"), outD = join(root, "output");
  mkdirSync(inD);
  for (const [name, content] of Object.entries(files)) writeFileSync(join(inD, name), content);
  execFileSync("node", [entry, inD, outD]);
  const out = {};
  for (const name of Object.keys(files)) {
    if (name.endsWith(".in")) out[name.slice(0, -3) + ".out"] = readFileSync(join(outD, name.slice(0, -3) + ".out"), "utf8");
  }
  rmSync(root, { recursive: true, force: true });
  return out;
}

// ---- Independent reference (plain string formulation of the brief) ----
function refProcess(text) {
  if (text === "") return "";
  const lines = text.split("\n");
  if (text.endsWith("\n")) lines.pop(); // terminator artifact, not a line
  if (lines.length && lines[lines.length - 1] === "") lines.pop(); // one trailing empty line ignored
  if (!lines.length) return "";
  const seen = new Set();
  const out = [lines[0]];
  for (let i = 1; i < lines.length; i++) {
    if (seen.has(lines[i])) continue;
    seen.add(lines[i]);
    out.push(lines[i]);
  }
  return out.join("\n") + "\n";
}

// ---- 1. Unit cases ----
const units = [
  ["basic dedupe", "id,name\n1,a\n2,b\n1,a\n", "id,name\n1,a\n2,b\n"],
  ["no trailing newline in input", "id,name\n1,a\n2,b\n1,a", "id,name\n1,a\n2,b\n"],
  ["order kept, first occurrence wins", "h\nb\na\nb\na\nc\n", "h\nb\na\nc\n"],
  ["header repeated as data row is kept", "a,b\na,b\n", "a,b\na,b\n"],
  ["trailing empty line ignored", "h\nx\nx\n\n", "h\nx\n"],
  ["two trailing empties: only one ignored, other is a data row", "h\nx\n\n\n", "h\nx\n\n"],
  ["middle empty lines dedupe as rows", "h\n\n\nx\n", "h\n\nx\n"],
  ["empty input", "", ""],
  ["header only, no newline", "h", "h\n"],
  ["header only, with newline", "h\n", "h\n"],
  ["single empty line file", "\n", ""],
  ["quotes and commas are plain bytes", 'h\n"x,\ny"\n"x,\ny"\n', 'h\n"x,\ny"\n'],
  ["rows differing only by spaces are distinct", "h\na b\na  b\na b\n", "h\na b\na  b\n"],
  ["all rows identical", "h\nz\nz\nz\n", "h\nz\n"],
];
for (const [name, input, expected] of units) {
  const got = runPipe(MJS, input);
  check("unit: " + name, got === expected, `got ${JSON.stringify(got)} exp ${JSON.stringify(expected)}`);
  check("unit(ref): " + name, refProcess(input) === expected);
}

// ---- 2. Property test vs reference ----
let seed = 20261221;
function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x80000000; }
function pick(arr) { return arr[Math.floor(rnd() * arr.length)]; }
const rowPool = ["1,alice,30", "2,bob,25", "3,carol,41", "", "4,dave,19", '5,"x,y",9', "1,alice,30", "6,erin,33", "2,bob,25", "  padded  ", "7,frank,52"];
for (let trial = 0; trial < 30; trial++) {
  const rows = ["id,name,age"];
  const n = 1 + Math.floor(rnd() * 300);
  for (let i = 0; i < n; i++) rows.push(pick(rowPool));
  let text = rows.join("\n");
  if (rnd() < 0.7) text += "\n";
  if (rnd() < 0.3) text += "\n";
  if (rnd() < 0.2) text += "\n";
  const got = runFiles(MJS, { "t.in": text })["t.out"];
  if (got !== refProcess(text)) { check(`property trial ${trial}`, false, "mismatch"); break; }
  if (trial === 29) check("property test: 30 generated files match reference", true);
}

// ---- 3. File-mode edges ----
const edge = runFiles(MJS, {
  "a.in": "h1,h2\n1,2\n1,2\n3,4\n",
  "b.in": "",
  "c.in": "h\r\nx\r\nx\r\n", // CRLF preserved byte-for-byte
  "skip.txt": "h\nz\nz\n",
});
check("edge: multi-file a", edge["a.out"] === "h1,h2\n1,2\n3,4\n", JSON.stringify(edge["a.out"]));
check("edge: empty file", edge["b.out"] === "", JSON.stringify(edge["b.out"]));
check("edge: CRLF preserved", edge["c.out"] === "h\r\nx\r\n", JSON.stringify(edge["c.out"]));
check("edge: non-.in ignored", !("skip.out" in edge));

// ---- 4. main.ts matches ----
check("main.ts unit", runPipe(TS, units[0][1]) === units[0][2]);
const tsOut = runFiles(TS, { "t.in": "id,name,age\n1,alice,30\n1,alice,30\n" })["t.out"];
check("main.ts file mode", tsOut === "id,name,age\n1,alice,30\n");

// ---- 5. Performance: 300k rows, ~50% duplicates ----
const perfRows = ["id,val"];
for (let i = 0; i < 300000; i++) perfRows.push(`${i % 150000},v${i % 977}`);
const perfText = perfRows.join("\n") + "\n";
const t0 = Date.now();
const perfOut = runFiles(MJS, { "big.in": perfText })["big.out"];
const elapsed = Date.now() - t0;
check("perf output matches reference", perfOut === refProcess(perfText));
console.log(`perf: 300k rows (${(perfText.length / 1048576).toFixed(1)} MiB) processed in ${elapsed} ms including node startup`);

console.log(failures === 0 ? "\nALL TESTS PASSED" : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
