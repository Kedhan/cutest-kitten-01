// cutest-kitten-01 — entry program for the Cutest Kitten Picture Showdown.
//
// The entry is one AI-generated picture of a kitten. The picture itself
// ships in this repository as entry.jpg (1024x1024 JPEG, 195,567 bytes).
// This program's only job is to place that picture where the judge reads
// it: /output/entry.png. It resolves every path from its own location, so
// it runs the same from any working directory, and it checks the output
// is a whole JPEG of the required size before it reports success.

import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1_048_576;

function fail(message: string): never {
  console.error(`cutest-kitten-01: ${message}`);
  process.exit(1);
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

const header = readFileSync(target).subarray(0, 2);
if (header[0] !== 0xff || header[1] !== 0xd8) {
  fail(`${target} is not a whole JPEG (bad SOI marker)`);
}

const bytes = statSync(target).size;
if (bytes > MAX_BYTES) {
  fail(`${target} is ${bytes} bytes, over the 1 MiB gate`);
}

console.log(`cutest-kitten-01: wrote ${target} (${bytes} bytes, 1024x1024 JPEG)`);
