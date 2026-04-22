import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

let cached: Promise<{ regular: Buffer; bold: Buffer }> | null = null;

async function load(file: string): Promise<Buffer> {
  const path = require.resolve(`@fontsource/fraunces/files/${file}`);
  return readFile(path);
}

export function getFraunces() {
  if (!cached) {
    cached = Promise.all([
      load("fraunces-latin-400-normal.woff"),
      load("fraunces-latin-700-normal.woff"),
    ]).then(([regular, bold]) => ({ regular, bold }));
  }
  return cached;
}
