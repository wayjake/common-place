import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ffmpegPath from "ffmpeg-static";
import { getDay } from "~/lib/content";
import { getFraunces } from "~/lib/image-font";
import { extractOnScreen } from "~/lib/on-screen";
import {
  DURATION_SECONDS,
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
import type { Route } from "./+types/on-screen-composite";

// ╭─ composite route ─────────────────────────────────────────────────────╮
// │ POST a short video clip, get it back with the on-screen text overlaid │
// │ on top. The text is piped in as RGBA PNG frames; ffmpeg crops the     │
// │ upload to the variant aspect, optionally darkens it, then composites. │
// ╰───────────────────────────────────────────────────────────────────────╯

const MAX_UPLOAD_BYTES = 120 * 1024 * 1024; // 120 MB — a ~7s reel shouldn't ever get near this

// 0..1 brightness reduction — ffmpeg's eq=brightness accepts roughly [-1, 1].
// Capping well below 1 keeps darks from crushing to solid black.
const MAX_BRIGHTNESS_DROP = 0.45;

export async function action({ params, request }: Route.ActionArgs) {
  const tenant = params.tenant ?? "";
  const slug = params.slug ?? "";
  if (!isTenantSlug(tenant)) throw new Response("Not found", { status: 404 });
  const day = getDay(tenant, slug);
  if (!day) throw new Response("Not found", { status: 404 });

  const a = extractScript(day.body);
  const b = extractSlides(a.body);
  const c = extractOnScreen(b.body);
  if (!c.onScreen) throw new Response("No on-screen text", { status: 404 });

  const form = await request.formData();
  const file = form.get("video");
  if (!(file instanceof File)) {
    throw new Response("Missing video upload", { status: 400 });
  }
  if (file.size === 0) {
    throw new Response("Empty upload", { status: 400 });
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Response("Upload too large", { status: 413 });
  }

  const rawSize = String(form.get("size") ?? "");
  const variant: Variant = rawSize === "square" ? "square" : "story";
  const { width, height } = VARIANTS[variant];

  const rawDarken = Number(form.get("darken") ?? 0);
  const darkenPct = Number.isFinite(rawDarken)
    ? Math.max(0, Math.min(60, rawDarken))
    : 0;
  const brightnessDrop = (darkenPct / 60) * MAX_BRIGHTNESS_DROP;

  if (!ffmpegPath) {
    throw new Response("ffmpeg binary not available", { status: 500 });
  }
  const ffmpegBin: string = ffmpegPath;

  const fonts = await getFraunces();
  const words = c.onScreen.split(/\s+/).filter(Boolean);
  const seed = hash32(`${tenant}:${slug}:${variant}:composite`);
  const schedules = schedulesFor(words.length, seed);

  const dir = await mkdtemp(join(tmpdir(), "onscreen-composite-"));
  const inPath = join(dir, "in.bin");
  const outPath = join(dir, "out.mp4");

  try {
    // Buffer the upload to disk — streaming as a second ffmpeg stdin would
    // conflict with our frame pipe on stdin, and ffmpeg is happiest with
    // seekable inputs anyway.
    const arrayBuf = await file.arrayBuffer();
    await writeFile(inPath, new Uint8Array(arrayBuf));

    const filterParts = [
      `[0:v]scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},setsar=1`,
    ];
    if (brightnessDrop > 0) {
      filterParts[0] += `,eq=brightness=-${brightnessDrop.toFixed(3)}`;
    }
    filterParts[0] += "[bg]";
    filterParts.push(`[1:v]fps=${OUTPUT_FPS},format=rgba[fg]`);
    filterParts.push(`[bg][fg]overlay=format=auto:shortest=1[out]`);
    const filterComplex = filterParts.join(";");

    await new Promise<void>((resolve, reject) => {
      const child = spawn(ffmpegBin, [
        "-y",
        // base: the uploaded clip (seekable file)
        "-i",
        inPath,
        // overlay: text frames piped in at JITTER_FPS
        "-framerate",
        String(JITTER_FPS),
        "-f",
        "image2pipe",
        "-i",
        "pipe:0",
        "-filter_complex",
        filterComplex,
        "-map",
        "[out]",
        // pull audio from the user's video if it has any (optional)
        "-map",
        "0:a?",
        "-t",
        String(DURATION_SECONDS),
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-preset",
        "medium",
        "-crf",
        "20",
        "-c:a",
        "aac",
        "-b:a",
        "128k",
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
              backgroundColor: "transparent",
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
        "Content-Disposition": `attachment; filename="${slug}-7-second-post-${variant}-composite.mp4"`,
        "Cache-Control": "no-store",
      },
    });
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}
