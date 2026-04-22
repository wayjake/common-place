import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// 🗺️ the viewer imports content via Vite globs, which only give us *relative*
// module paths. for write-back we need an absolute filesystem path. we anchor
// on the location of *this* source file (app/lib/) and walk up to the repo
// root, where `content/` lives as a sibling to `viewer/`.
const HERE = dirname(fileURLToPath(import.meta.url));
const CONTENT_DIR = resolve(HERE, "../../../content");

export function dayFilePath(tenant: string, slug: string): string {
  return resolve(CONTENT_DIR, tenant, "days", `${slug}.md`);
}
