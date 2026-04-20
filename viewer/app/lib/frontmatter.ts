export type FrontmatterValue = string | string[];

export function parseFrontmatter(raw: string): {
  meta: Record<string, FrontmatterValue>;
  body: string;
} {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { meta: {}, body: raw };
  const [, block, body] = match;
  const meta: Record<string, FrontmatterValue> = {};
  for (const line of block.split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (!kv) continue;
    const [, key, rawValue] = kv;
    const value = rawValue.trim();
    const arr = value.match(/^\[(.*)\]$/);
    if (arr) {
      meta[key] = arr[1]
        .split(",")
        .map((s) => s.trim().replace(/^["']|["']$/g, ""))
        .filter(Boolean);
    } else {
      meta[key] = value.replace(/^["']|["']$/g, "");
    }
  }
  return { meta, body };
}

export function asString(v: FrontmatterValue | undefined): string {
  return typeof v === "string" ? v : "";
}

export function asArray(v: FrontmatterValue | undefined): string[] {
  if (Array.isArray(v)) return v;
  if (typeof v === "string" && v.length) return [v];
  return [];
}
