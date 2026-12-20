// Fastest CSV Dedupe Sprint in Node — make.fun bounty
// u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96 (program/v1).
//
// Contract (official brief): read a CSV file from /input/<id>.in and write
// the deduplicated CSV to /output/<id>.out. The header (first line) is
// printed once, unchanged. Exact duplicate data rows are removed, keeping
// the first occurrence in original order; rows are compared as whole lines
// (no CSV parsing). A single trailing empty line is ignored. Every output
// line ends with a newline.
//
// Modes: if the input directory exists, every *.in file in it is processed
// to the output directory; otherwise the program reads stdin and writes
// stdout. Optional argv overrides: [inputDir] [outputDir] (used by tests).
//
// Implementation notes: work is done on raw bytes (latin1 keys for the
// seen-set are a byte-for-byte bijection), so arbitrary file bytes survive
// unchanged and line content — including any \r of CRLF files — is compared
// and emitted exactly as read.

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LF = 0x0a;
const NL = Buffer.from("\n");

// Deduplicate one whole input buffer; returns the output buffer.
function processBuffer(buf) {
  // Split into lines as zero-copy views (without the \n terminators). A
  // final segment after the last \n counts as a line only when non-empty
  // position remains, so a file ending in \n has no phantom last line.
  const lines = [];
  let start = 0;
  for (let i = 0; i < buf.length; i++) {
    if (buf[i] === LF) {
      lines.push(buf.subarray(start, i));
      start = i + 1;
    }
  }
  if (start < buf.length) lines.push(buf.subarray(start));

  // Ignore a single trailing empty line.
  if (lines.length && lines[lines.length - 1].length === 0) lines.pop();
  if (!lines.length) return Buffer.alloc(0);

  // Header first, unchanged; then each data row the first time it appears.
  const parts = [lines[0], NL];
  const seen = new Set();
  for (let i = 1; i < lines.length; i++) {
    const key = lines[i].toString("latin1");
    if (seen.has(key)) continue;
    seen.add(key);
    parts.push(lines[i], NL);
  }
  return Buffer.concat(parts);
}

const inDir = process.argv[2] ?? "/input";
const outDir = process.argv[3] ?? "/output";

if (existsSync(inDir)) {
  mkdirSync(outDir, { recursive: true });
  for (const name of readdirSync(inDir)) {
    if (!name.endsWith(".in")) continue;
    const data = readFileSync(join(inDir, name));
    writeFileSync(join(outDir, name.slice(0, -3) + ".out"), processBuffer(data));
  }
} else {
  process.stdout.write(processBuffer(readFileSync(0)));
}
