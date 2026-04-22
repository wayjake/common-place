export function extractSlides(body: string): {
  body: string;
  slides: string[] | null;
} {
  const lines = body.split("\n");
  let start = -1;
  let end = lines.length;

  for (let i = 0; i < lines.length; i++) {
    if (start === -1) {
      if (/^##\s+Slides\s*$/.test(lines[i])) start = i;
    } else if (/^##\s/.test(lines[i])) {
      end = i;
      break;
    }
  }

  if (start === -1) return { body, slides: null };

  const slideLines = lines.slice(start + 1, end);
  const slides = parseSlides(slideLines);
  const newBody = [...lines.slice(0, start), ...lines.slice(end)]
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return { body: newBody, slides: slides.length > 0 ? slides : null };
}

function parseSlides(lines: string[]): string[] {
  const slides: string[] = [];
  let current: string[] = [];

  const push = () => {
    if (current.length) {
      slides.push(current.join(" ").replace(/\s+/g, " ").trim());
    }
    current = [];
  };

  for (const line of lines) {
    const starter = line.match(/^\d+\.\s+(.*)$/);
    if (starter) {
      push();
      current = [starter[1]];
    } else if (line.trim()) {
      current.push(line.trim());
    }
  }
  push();

  return slides;
}
