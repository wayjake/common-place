export type ScriptBeat = {
  name: string;
  range: string;
  shot?: string;
  onScreen?: string;
  spoken?: string;
  notes?: string;
};

export function extractScript(body: string): {
  body: string;
  script: ScriptBeat[] | null;
} {
  const lines = body.split("\n");
  let start = -1;
  let end = lines.length;

  for (let i = 0; i < lines.length; i++) {
    if (start === -1) {
      if (/^##\s+Script\s*$/.test(lines[i])) start = i;
    } else if (/^##\s/.test(lines[i])) {
      end = i;
      break;
    }
  }

  if (start === -1) return { body, script: null };

  const scriptText = lines.slice(start + 1, end).join("\n");
  const script = parseScript(scriptText);
  const newBody = [...lines.slice(0, start), ...lines.slice(end)]
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return { body: newBody, script: script.length > 0 ? script : null };
}

function parseScript(text: string): ScriptBeat[] {
  return text
    .split(/\n(?=###\s)/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map(parseBeat)
    .filter((b): b is ScriptBeat => b !== null);
}

function parseBeat(block: string): ScriptBeat | null {
  const lines = block.split("\n");
  const heading = lines[0];
  if (!heading.startsWith("### ")) return null;

  const headingText = heading.replace(/^###\s+/, "").trim();
  const sep = headingText.match(/^(.+?)\s*[—–-]\s*(.+)$/);
  const name = (sep ? sep[1] : headingText).trim();
  const range = (sep ? sep[2] : "").trim();

  const fields: Record<string, string> = {};
  let currentKey: string | null = null;
  let buffer: string[] = [];
  const flush = () => {
    if (currentKey && buffer.length) {
      fields[currentKey] = buffer.join(" ").trim();
    }
    buffer = [];
  };

  for (const line of lines.slice(1)) {
    const kv = line.match(/^\*\*([A-Za-z-]+)\*\*:\s*(.*)$/);
    if (kv) {
      flush();
      currentKey = kv[1].toLowerCase();
      const initial = kv[2].trim();
      if (initial) buffer.push(initial);
    } else if (line.trim() === "") {
      flush();
      currentKey = null;
    } else if (currentKey) {
      buffer.push(line.trim());
    }
  }
  flush();

  return {
    name,
    range,
    shot: fields["shot"],
    onScreen: fields["on-screen"],
    spoken: fields["spoken"],
    notes: fields["notes"],
  };
}

export function scriptRuntimeSeconds(beats: ScriptBeat[]): number | null {
  for (let i = beats.length - 1; i >= 0; i--) {
    const range = beats[i].range;
    if (!range) continue;
    const parts = range.split(/\s*[-–—]\s*/);
    const end = parts[parts.length - 1];
    const m = end.match(/^(\d+):(\d{1,2})$/);
    if (m) return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
  }
  return null;
}

export function formatSeconds(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return m > 0 ? `${m}m ${sec}s` : `${sec}s`;
}
