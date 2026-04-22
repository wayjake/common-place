import { extractOnScreen } from "./on-screen";
import { extractScript, type ScriptBeat } from "./script";
import { extractSlides } from "./slides";
import {
  onScreenToMarkdown,
  scriptToMarkdown,
  slidesToMarkdown,
} from "./serialize";

// 🧬 a day file is one string of markdown on disk, but we want to edit it in
// three dialects: structured beats, structured slides, a 7-second on-screen
// snippet, and the rest of the prose. parseDay() breaks it apart; to write it
// back, we call replaceSection() on the *original raw body* — that way the
// preamble, the first-heading title, and the order of non-structured sections
// are all preserved. the rawBody is the single source of truth.

export type ParsedDay = {
  bodyForMarkdown: string;
  script: ScriptBeat[] | null;
  slides: string[] | null;
  onScreen: string | null;
};

export function parseDay(rawBody: string): ParsedDay {
  const afterScript = extractScript(rawBody);
  const afterSlides = extractSlides(afterScript.body);
  const afterOnScreen = extractOnScreen(afterSlides.body);
  return {
    bodyForMarkdown: afterOnScreen.body,
    script: afterScript.script,
    slides: afterSlides.slides,
    onScreen: afterOnScreen.onScreen,
  };
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findSection(
  rawBody: string,
  heading: string,
): { start: number; end: number } | null {
  const lines = rawBody.split("\n");
  const pattern = new RegExp(`^##\\s+${escapeRegex(heading)}\\s*$`);
  let start = -1;
  let end = lines.length;
  for (let i = 0; i < lines.length; i++) {
    if (start === -1) {
      if (pattern.test(lines[i])) start = i;
    } else if (/^##\s/.test(lines[i])) {
      end = i;
      break;
    }
  }
  if (start === -1) return null;
  return { start, end };
}

// replace the body of `## heading` with `newContent`. heading stays put.
// if the section doesn't exist, we append one at the end.
export function replaceSection(
  rawBody: string,
  heading: string,
  newContent: string,
): string {
  const lines = rawBody.split("\n");
  const found = findSection(rawBody, heading);

  if (!found) {
    return `${rawBody.trimEnd()}\n\n## ${heading}\n\n${newContent}\n`;
  }

  const before = lines.slice(0, found.start + 1);
  const after = lines.slice(found.end);
  const middle = ["", newContent, ""];
  return [...before, ...middle, ...after]
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");
}

// remove `## heading` and everything under it, up to the next `## …`.
export function removeSection(rawBody: string, heading: string): string {
  const lines = rawBody.split("\n");
  const found = findSection(rawBody, heading);
  if (!found) return rawBody;
  const before = lines.slice(0, found.start);
  const after = lines.slice(found.end);
  return [...before, ...after].join("\n").replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
}

// 💾 reassemble. we start from the raw body (which holds preamble, title,
// caption, any free-form sections) and splice the structured sections back in.
// if a structured piece is null, the section gets removed — the user blanked it.
export function serializeDayFile(draft: {
  rawBody: string;
  script: ScriptBeat[] | null;
  slides: string[] | null;
  onScreen: string | null;
}): string {
  let out = draft.rawBody;

  out = draft.script && draft.script.length > 0
    ? replaceSection(out, "Script", scriptToMarkdown(draft.script))
    : removeSection(out, "Script");

  out = draft.slides && draft.slides.length > 0
    ? replaceSection(out, "Slides", slidesToMarkdown(draft.slides))
    : removeSection(out, "Slides");

  out = draft.onScreen
    ? replaceSection(out, "On-screen text", onScreenToMarkdown(draft.onScreen))
    : removeSection(out, "On-screen text");

  return out.trimEnd() + "\n";
}
