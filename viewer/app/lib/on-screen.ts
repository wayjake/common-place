export function extractOnScreen(body: string): {
  body: string;
  onScreen: string | null;
} {
  const lines = body.split("\n");
  let start = -1;
  let end = lines.length;

  for (let i = 0; i < lines.length; i++) {
    if (start === -1) {
      if (/^##\s+On-screen text\s*$/.test(lines[i])) start = i;
    } else if (/^##\s/.test(lines[i])) {
      end = i;
      break;
    }
  }

  if (start === -1) return { body, onScreen: null };

  const text = lines.slice(start + 1, end).join("\n").trim();
  const newBody = [...lines.slice(0, start), ...lines.slice(end)]
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return { body: newBody, onScreen: text.length > 0 ? text : null };
}
