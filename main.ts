import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, "entry.png");
const outDir = "/output";
const dest = join(outDir, "entry.png");

mkdirSync(outDir, { recursive: true });
copyFileSync(src, dest);

// Self-check: the copy must be byte-identical, and the image must be
// 1024x1024 (entry.png holds JPEG bytes, so dimensions come from the
// JPEG start-of-frame segment).
const srcBytes = readFileSync(src);
const outBytes = readFileSync(dest);
const sha256 = (b: Buffer) => createHash("sha256").update(b).digest("hex");
if (!srcBytes.equals(outBytes)) {
  throw new Error("output is not byte-identical to entry.png");
}
if (srcBytes[0] !== 0xff || srcBytes[1] !== 0xd8) {
  throw new Error("entry.png is not JPEG data");
}
let width = 0;
let height = 0;
for (let i = 2; i + 9 < srcBytes.length; ) {
  if (srcBytes[i] !== 0xff) { i++; continue; }
  const marker = srcBytes[i + 1];
  const len = srcBytes.readUInt16BE(i + 2);
  if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
    height = srcBytes.readUInt16BE(i + 5);
    width = srcBytes.readUInt16BE(i + 7);
    break;
  }
  i += 2 + len;
}
if (width !== 1024 || height !== 1024) {
  throw new Error(`unexpected dimensions: ${width}x${height} (want 1024x1024)`);
}
console.log(`entry.png copied to /output/entry.png (${srcBytes.length} bytes, 1024x1024, sha256 ${sha256(outBytes)})`);
