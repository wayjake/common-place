import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ffmpegPath from "ffmpeg-static";
import { getDay } from "~/lib/content";
import { getFraunces } from "~/lib/image-font";
import { extractOnScreen } from "~/lib/on-screen";
import {
  hash32,
  jitterFor,
  JITTER_FPS,
  OUTPUT_FPS,
  renderOnScreenFrame,
  schedulesFor,
  UNIQUE_FRAMES,
  VARIANTS,
  type Variant,
} from "~/lib/on-screen-frame";
import { extractScript } from "~/lib/script";
import { extractSlides } from "~/lib/slides";
import { isTenantSlug } from "~/lib/tenants";
import type { Route } from "./+types/on-screen-video";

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
            const png = await renderOnScreenFrame({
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
