import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Resvg } from "@resvg/resvg-js";
import ffmpegPath from "ffmpeg-static";
import satori from "satori";
import { getDay } from "~/lib/content";
import { getFraunces } from "~/lib/image-font";
import { extractOnScreen } from "~/lib/on-screen";
import { extractScript } from "~/lib/script";
import { extractSlides } from "~/lib/slides";
import { isTenantSlug } from "~/lib/tenants";
import type { Route } from "./+types/on-screen-video";

type Variant = "square" | "story";

const VARIANTS: Record<Variant, { width: number; height: number }> = {
  square: { width: 1080, height: 1080 },
  story: { width: 1080, height: 1920 },
};

const DURATION_SECONDS = 7;
const JITTER_FPS = 12;
const OUTPUT_FPS = 30;
const UNIQUE_FRAMES = DURATION_SECONDS * JITTER_FPS;
const JITTER_TRANSLATE_PX = 3;
const JITTER_ROTATE_DEG = 1.2;

function mulberry32(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash32(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

type Jitter = { dx: number; dy: number; r: number };
const STILL: Jitter = { dx: 0, dy: 0, r: 0 };

type WordSchedule = { period: number; moveFrames: number; phase: number };

function schedulesFor(count: number, seed: number): WordSchedule[] {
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

function jitterFor(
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

async function renderFramePng({
  words,
  jitters,
  width,
  height,
  fonts,
}: {
  words: string[];
  jitters: Jitter[];
  width: number;
  height: number;
  fonts: { regular: Buffer; bold: Buffer };
}): Promise<Uint8Array> {
  const svg = await satori(
    <div
      style={{
        width,
        height,
        backgroundColor: "#0e2458",
        display: "flex",
        position: "relative",
        fontFamily: "Fraunces",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 36,
          right: 56,
          display: "flex",
          color: "rgba(239, 237, 231, 0.4)",
          fontSize: 22,
          fontWeight: 400,
          letterSpacing: 2,
          textTransform: "uppercase",
        }}
      >
        7s
      </div>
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
          }}
        >
          {words.map((word, i) => {
            const j = jitters[i];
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

  return new Resvg(svg, { fitTo: { mode: "width", value: width } })
    .render()
    .asPng();
}

export async function loader({ params, request }: Route.LoaderArgs) {
  const tenant = params.tenant ?? "";
  const slug = params.slug ?? "";
  if (!isTenantSlug(tenant)) throw new Response("Not found", { status: 404 });
  const day = getDay(tenant, slug);
  if (!day) throw new Response("Not found", { status: 404 });

  const a = extractScript(day.body);
  const b = extractSlides(a.body);
  const c = extractOnScreen(b.body);
  if (!c.onScreen) throw new Response("No on-screen text", { status: 404 });

  const url = new URL(request.url);
  const rawSize = url.searchParams.get("size");
  const variant: Variant = rawSize === "square" ? "square" : "story";
  const { width, height } = VARIANTS[variant];

  if (!ffmpegPath) {
    throw new Response("ffmpeg binary not available", { status: 500 });
  }
  const ffmpegBin: string = ffmpegPath;

  const fonts = await getFraunces();
  const words = c.onScreen.split(/\s+/).filter(Boolean);
  const seed = hash32(`${tenant}:${slug}:${variant}`);
  const schedules = schedulesFor(words.length, seed);

  const dir = await mkdtemp(join(tmpdir(), "onscreen-video-"));
  const outPath = join(dir, "out.mp4");

  try {
    await new Promise<void>((resolve, reject) => {
      const child = spawn(ffmpegBin, [
        "-y",
        "-framerate",
        String(JITTER_FPS),
        "-f",
        "image2pipe",
        "-i",
        "pipe:0",
        "-vf",
        `fps=${OUTPUT_FPS}`,
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-preset",
        "medium",
        "-crf",
        "20",
        "-movflags",
        "+faststart",
        outPath,
      ]);
      child.stdout.resume();
      child.stderr.resume();

      let feedOk = false;
      child.on("error", reject);
      child.on("close", (code) => {
        if (code === 0 && feedOk) resolve();
        else reject(new Error(`ffmpeg exited with code ${code}`));
      });

      (async () => {
        try {
          for (let i = 0; i < UNIQUE_FRAMES; i++) {
            const jitters = jitterFor(words.length, seed, i, schedules);
            const png = await renderFramePng({
              words,
              jitters,
              width,
              height,
              fonts,
            });
            if (!child.stdin.write(png)) {
              await new Promise<void>((r) =>
                child.stdin.once("drain", () => r()),
              );
            }
          }
          feedOk = true;
          child.stdin.end();
        } catch (err) {
          child.stdin.destroy(err as Error);
          reject(err);
        }
      })();
    });

    const mp4 = await readFile(outPath);
    return new Response(new Uint8Array(mp4), {
      headers: {
        "Content-Type": "video/mp4",
        "Content-Disposition": `attachment; filename="${slug}-7-second-post-${variant}.mp4"`,
        "Cache-Control": "public, max-age=3600",
      },
    });
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}
