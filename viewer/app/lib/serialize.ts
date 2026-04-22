import type { ScriptBeat } from "./script";

// 🧵 serializers — the quiet inverse of the extractors in ./script, ./slides,
// ./on-screen. The goal is round-trippable markdown: parse(serialize(x)) === x
// for any reasonable x. We keep formatting opinionated but minimal — the
// on-disk shape should still read like something a human would write.

export function scriptToMarkdown(beats: ScriptBeat[]): string {
  return beats.map(beatToMarkdown).join("\n\n");
}

function beatToMarkdown(beat: ScriptBeat): string {
  const heading = beat.range
    ? `### ${beat.name} — ${beat.range}`
    : `### ${beat.name}`;
  const lines = [heading, ""];
  if (beat.shot) lines.push(`**Shot**: ${beat.shot}`);
  if (beat.onScreen) lines.push(`**On-screen**: ${beat.onScreen}`);
  if (beat.spoken) lines.push(`**Spoken**: ${beat.spoken}`);
  if (beat.notes) lines.push(`**Notes**: ${beat.notes}`);
  return lines.join("\n").trimEnd();
}

export function slidesToMarkdown(slides: string[]): string {
  return slides.map((slide, i) => `${i + 1}. ${slide}`).join("\n");
}

export function onScreenToMarkdown(text: string): string {
  return text.trim();
}
