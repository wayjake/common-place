import { Resvg } from "@resvg/resvg-js";
import satori from "satori";

// ╭─ on-screen frame renderer ─────────────────────────────────────────────╮
// │ Shared by the PNG, MP4 (solid-bg), and MP4-composite (transparent-bg)  │
// │ routes. The text is split into words so each can be jittered.          │
// ╰────────────────────────────────────────────────────────────────────────╯

export type Variant = "square" | "story";

export const VARIANTS: Record<Variant, { width: number; height: number }> = {
  square: { width: 1080, height: 1080 },
  story: { width: 1080, height: 1920 },
};

export const DURATION_SECONDS = 7;
export const JITTER_FPS = 12;
export const OUTPUT_FPS = 30;
export const UNIQUE_FRAMES = DURATION_SECONDS * JITTER_FPS;
const JITTER_TRANSLATE_PX = 3;
const JITTER_ROTATE_DEG = 1.2;

const DEFAULT_BG = "#0e2458";
// A soft drop shadow so the text reads on *anything* — our navy bg, a user
// upload, a chaotic reel. Without this the white serif disappears on light
// backgrounds and looks flat on dark ones.
const DEFAULT_TEXT_SHADOW = "0 2px 10px rgba(0,0,0,0.55)";

// deterministic jitter — same seed, same frame, same output. Keeps server
// renders reproducible and lets preview + download line up visually.
export function mulberry32(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash32(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export type Jitter = { dx: number; dy: number; r: number };
export const STILL: Jitter = { dx: 0, dy: 0, r: 0 };

export type WordSchedule = { period: number; moveFrames: number; phase: number };

// each word gets its own rhythm — hold, twitch, hold, twitch — so the
// motion feels written by hand rather than swept through a timeline.
export function schedulesFor(count: number, seed: number): WordSchedule[] {
  const out: WordSchedule[] = [];
  for (let i = 0; i < count; i++) {
    const rng = mulberry32(seed ^ hash32(`sched${i}`));
    const period = Math.round(15 + rng() * 15);
    const moveFrames = Math.max(2, Math.round(period * (0.3 + rng() * 0.4)));
    const phase = Math.floor(rng() * period);
    out.push({ period, moveFrames, phase });
  }
  return out;
}

export function jitterFor(
  count: number,
  seed: number,
  frame: number,
  schedules: WordSchedule[],
): Jitter[] {
  const out: Jitter[] = [];
  for (let i = 0; i < count; i++) {
    const s = schedules[i];
    const t = (frame + s.phase) % s.period;
    if (t >= s.moveFrames) {
      out.push(STILL);
      continue;
    }
    const rng = mulberry32(seed ^ hash32(`w${i}f${frame}`));
    out.push({
      dx: (rng() * 2 - 1) * JITTER_TRANSLATE_PX,
      dy: (rng() * 2 - 1) * JITTER_TRANSLATE_PX,
      r: (rng() * 2 - 1) * JITTER_ROTATE_DEG,
    });
  }
  return out;
}

export function stillJitters(count: number): Jitter[] {
  return Array.from({ length: count }, () => STILL);
}

export async function renderOnScreenFrame({
  words,
  jitters,
  width,
  height,
  fonts,
  backgroundColor = DEFAULT_BG,
  textShadow = DEFAULT_TEXT_SHADOW,
  showTimestamp = true,
}: {
  words: string[];
  jitters: Jitter[];
  width: number;
  height: number;
  fonts: { regular: Buffer; bold: Buffer };
  backgroundColor?: string;
  textShadow?: string;
  showTimestamp?: boolean;
}): Promise<Uint8Array> {
  const svg = await satori(
    <div
      style={{
        width,
        height,
        backgroundColor,
        display: "flex",
        position: "relative",
        fontFamily: "Fraunces",
      }}
    >
      {showTimestamp && (
        <div
          style={{
            position: "absolute",
            top: 36,
            right: 56,
            display: "flex",
            color: "rgba(239, 237, 231, 0.6)",
            fontSize: 22,
            fontWeight: 400,
            letterSpacing: 2,
            textTransform: "uppercase",
            textShadow,
          }}
        >
          7s
        </div>
      )}
      <div
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 96,
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "center",
            rowGap: 18,
            columnGap: 22,
            color: "#efede7",
            fontSize: 68,
            fontWeight: 700,
            lineHeight: 1.25,
            textShadow,
          }}
        >
          {words.map((word, i) => {
            const j = jitters[i] ?? STILL;
            return (
              <div
                key={i}
                style={{
                  display: "flex",
                  transform: `translate(${j.dx.toFixed(2)}px, ${j.dy.toFixed(2)}px) rotate(${j.r.toFixed(2)}deg)`,
                }}
              >
                {word}
              </div>
            );
          })}
        </div>
      </div>
    </div>,
    {
      width,
      height,
      fonts: [
        {
          name: "Fraunces",
          data: fonts.regular,
          weight: 400,
          style: "normal",
        },
        { name: "Fraunces", data: fonts.bold, weight: 700, style: "normal" },
      ],
    },
  );

  // 🖼️ background lives on the root div (satori bakes it into the SVG).
  // When bg is "transparent" we get an RGBA PNG, ready for compositing
  // onto an uploaded video.
  return new Resvg(svg, { fitTo: { mode: "width", value: width } })
    .render()
    .asPng();
}
