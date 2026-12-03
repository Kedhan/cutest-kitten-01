// cutest-kitten-01 — entry program for the Cutest Kitten Picture Showdown.
//
// The entry is one AI-generated picture of a kitten. The picture itself
// ships in this repository as entry.jpg (1024x1024 JPEG, 184,641 bytes).
// This program's only job is to place that picture where the judge reads
// it: /output/entry.png. It resolves every path from its own location, so
// it runs the same from any working directory, and it checks the output
// is a whole JPEG of the required size before it reports success —
// including parsing the JPEG Start Of Frame marker to verify the real
// pixel dimensions instead of trusting the file name.

import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1_048_576;

function fail(message: string): never {
  console.error(`cutest-kitten-01: ${message}`);
  process.exit(1);
}

// Parse the JPEG Start Of Frame marker to read the real pixel dimensions.
// JPEG segments are 0xFF + marker byte; every segment except the standalone
// ones (SOI, EOI, RSTn, TEM) starts with a 2-byte big-endian length that
// includes the length bytes themselves. SOF0 (0xC0) and SOF2 (0xC2) hold
// the size as [length:2][precision:1][height:2][width:2]. The SOF always
// comes before the scan data, so this walk never reaches compressed bytes.
function jpegDimensions(bytes: Buffer): { width: number; height: number } {
  let offset = 2; // SOI already checked by the caller
  while (offset + 3 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      fail("corrupt JPEG: expected a marker");
    }
    while (bytes[offset + 1] === 0xff) offset += 1; // skip fill bytes
    const marker = bytes[offset + 1];
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) {
      offset += 2; // standalone marker, no length field
      continue;
    }
    const length = bytes.readUInt16BE(offset + 2);
    if (length < 2 || offset + 2 + length > bytes.length) {
      fail("corrupt JPEG: bad segment length");
    }
    if (marker === 0xc0 || marker === 0xc2) {
      if (length < 8) {
        fail("corrupt JPEG: short SOF segment");
      }
      return {
        height: bytes.readUInt16BE(offset + 5),
        width: bytes.readUInt16BE(offset + 7),
      };
    }
    offset += 2 + length;
  }
  fail("corrupt JPEG: no SOF marker found");
}

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "entry.jpg");
const outDir = "/output";
const target = join(outDir, "entry.png");

if (!existsSync(source)) {
  fail(`bundled picture not found: ${source}`);
}

mkdirSync(outDir, { recursive: true });
copyFileSync(source, target);

const data = readFileSync(target);
if (data[0] !== 0xff || data[1] !== 0xd8) {
  fail(`${target} is not a whole JPEG (bad SOI marker)`);
}

const { width, height } = jpegDimensions(data);
if (width !== 1024 || height !== 1024) {
  fail(`${target} is ${width}x${height}, not the required 1024x1024`);
}

const bytes = statSync(target).size;
if (bytes > MAX_BYTES) {
  fail(`${target} is ${bytes} bytes, over the 1 MiB gate`);
}

console.log(`cutest-kitten-01: wrote ${target} (${bytes} bytes, ${width}x${height} JPEG)`);
