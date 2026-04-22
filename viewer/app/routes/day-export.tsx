import { useEffect, useId, useMemo, useRef, useState } from "react";
import { data, Link, useNavigate } from "react-router";
import { getDay } from "~/lib/content";
import { extractOnScreen } from "~/lib/on-screen";
import { extractScript } from "~/lib/script";
import { extractSlides } from "~/lib/slides";
import { getTenant } from "~/lib/tenants";
import type { Route } from "./+types/day-export";

// ╭─ export overlay ──────────────────────────────────────────────────────╮
// │ A route, not a floating component. The URL is the source of truth,   │
// │ the backdrop preserves context, and Escape / click-outside closes     │
// │ back to the day page (parent stays mounted — free back-nav, no reload)│
// ╰───────────────────────────────────────────────────────────────────────╯

type Variant = "square" | "story";
type BgSource = "solid" | "upload";

export function meta({ data }: Route.MetaArgs) {
  if (!data) return [];
  return [{ title: `Video export · ${data.day.title} — ${data.tenant.name}` }];
}

export async function loader({ params }: Route.LoaderArgs) {
  const tenant = getTenant(params.tenant ?? "");
  if (!tenant) throw data("Tenant not found", { status: 404 });
  const day = getDay(tenant.slug, params.slug);
  if (!day) throw data("Day not found", { status: 404 });

  const a = extractScript(day.body);
  const b = extractSlides(a.body);
  const c = extractOnScreen(b.body);
  if (!c.onScreen) throw data("No on-screen text for this day", { status: 404 });

  return {
    tenant,
    day: { slug: day.meta.slug, title: day.meta.title, number: day.meta.number },
    onScreen: c.onScreen,
  };
}

export default function DayExport({ loaderData }: Route.ComponentProps) {
  const { tenant, day, onScreen } = loaderData;
  const closeTo = `/${tenant.slug}/day/${day.slug}`;
  const navigate = useNavigate();

  const [variant, setVariant] = useState<Variant>("story");
  const [bgSource, setBgSource] = useState<BgSource>("solid");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadUrl, setUploadUrl] = useState<string | null>(null);
  const [darken, setDarken] = useState(20); // 0..60 %
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const uploadInputId = useId();

  // 🔑 escape closes the overlay — expected affordance for anything modal-ish
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") navigate(closeTo, { replace: true });
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate, closeTo]);

  // preview the uploaded clip via an object URL — revoked on swap/unmount
  useEffect(() => {
    if (!uploadFile) {
      setUploadUrl(null);
      return;
    }
    const url = URL.createObjectURL(uploadFile);
    setUploadUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [uploadFile]);

  // If the user picks "Upload video" but hasn't chosen a file yet, downloading
  // the solid-bg version would be confusing. Gate the button on a real source.
  const canDownload = bgSource === "solid" || uploadFile !== null;

  const words = useMemo(() => onScreen.split(/\s+/).filter(Boolean), [onScreen]);

  async function downloadVideo() {
    if (!canDownload || working) return;
    setError(null);
    setWorking(true);
    try {
      let res: Response;
      let suffix = "";
      if (bgSource === "upload" && uploadFile) {
        const fd = new FormData();
        fd.append("video", uploadFile);
        fd.append("size", variant);
        fd.append("darken", String(darken));
        res = await fetch(
          `/${tenant.slug}/day/${day.slug}/on-screen-composite.mp4`,
          { method: "POST", body: fd },
        );
        suffix = "-composite";
      } else {
        res = await fetch(
          `/${tenant.slug}/day/${day.slug}/on-screen.mp4?size=${variant}`,
        );
      }
      if (!res.ok) throw new Error(`download failed (${res.status})`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${day.slug}-7-second-post-${variant}${suffix}.mp4`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setWorking(false);
    }
  }

  async function downloadImage() {
    if (working) return;
    setError(null);
    setWorking(true);
    try {
      const res = await fetch(
        `/${tenant.slug}/day/${day.slug}/on-screen.png?size=${variant}`,
      );
      if (!res.ok) throw new Error(`download failed (${res.status})`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${day.slug}-7-second-post-${variant}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setWorking(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-title"
    >
      {/* 🌫️ backdrop — click to close, blurred so the day fades but isn't gone */}
      <Link
        to={closeTo}
        replace
        aria-label="Close export"
        className="absolute inset-0 bg-ink/60 dark:bg-black/70 backdrop-blur-sm"
      />
      <div className="relative w-full max-w-5xl rounded-2xl border border-ink/10 dark:border-gray-800 bg-cream dark:bg-gray-950 shadow-2xl overflow-hidden my-4">
        <header className="flex items-center justify-between gap-4 px-6 py-4 border-b border-ink/10 dark:border-gray-800">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs uppercase tracking-wider text-ink/60 dark:text-gray-400 min-w-0"
          >
            <Link
              to={`/${tenant.slug}`}
              className="hover:text-ink dark:hover:text-gray-100 no-underline truncate"
            >
              {tenant.name}
            </Link>
            <span aria-hidden className="text-ink/30 dark:text-gray-600">
              /
            </span>
            <Link
              to={closeTo}
              replace
              className="hover:text-ink dark:hover:text-gray-100 no-underline truncate"
            >
              Day {day.number}
            </Link>
            <span aria-hidden className="text-ink/30 dark:text-gray-600">
              /
            </span>
            <span
              id="export-title"
              className="text-ink dark:text-gray-100 truncate"
            >
              Video export
            </span>
          </nav>
          <Link
            to={closeTo}
            replace
            aria-label="Close"
            className="shrink-0 -mr-2 text-ink/50 dark:text-gray-500 hover:text-ink dark:hover:text-gray-100 no-underline text-xl leading-none p-2"
          >
            ×
          </Link>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px]">
          <div className="p-6 lg:p-8 flex items-center justify-center bg-ink/[0.04] dark:bg-black/40 min-h-[360px]">
            <Preview
              words={words}
              variant={variant}
              bgSource={bgSource}
              videoUrl={uploadUrl}
              darken={darken}
            />
          </div>

          <div className="p-6 lg:p-8 border-t lg:border-t-0 lg:border-l border-ink/10 dark:border-gray-800 flex flex-col gap-6">
            <ControlGroup label="Format">
              <Segmented
                value={variant}
                onChange={setVariant}
                options={[
                  { value: "story", label: "Story · 9:16" },
                  { value: "square", label: "Square · 1:1" },
                ]}
              />
            </ControlGroup>

            <ControlGroup label="Background">
              <Segmented
                value={bgSource}
                onChange={setBgSource}
                options={[
                  { value: "solid", label: "Solid navy" },
                  { value: "upload", label: "Upload video" },
                ]}
              />
              {bgSource === "upload" && (
                <div className="mt-3">
                  <label
                    htmlFor={uploadInputId}
                    className="block cursor-pointer rounded-md border border-dashed border-ink/25 dark:border-gray-700 px-3 py-4 text-center text-xs text-ink/70 dark:text-gray-400 hover:border-ink/50 dark:hover:border-gray-500 hover:bg-cream-warm dark:hover:bg-gray-900 transition-colors"
                  >
                    {uploadFile ? (
                      <>
                        <span className="block text-ink dark:text-gray-100 truncate">
                          {uploadFile.name}
                        </span>
                        <span className="block text-[10px] uppercase tracking-wider text-ink/40 dark:text-gray-500 mt-1">
                          click to replace · first 7s are used
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="block">Choose a clip</span>
                        <span className="block text-[10px] uppercase tracking-wider text-ink/40 dark:text-gray-500 mt-1">
                          mp4 / mov · first 7s are used
                        </span>
                      </>
                    )}
                  </label>
                  <input
                    id={uploadInputId}
                    type="file"
                    accept="video/*"
                    className="sr-only"
                    onChange={(e) =>
                      setUploadFile(e.currentTarget.files?.[0] ?? null)
                    }
                  />
                </div>
              )}
            </ControlGroup>

            <ControlGroup
              label={
                <span className="flex items-baseline justify-between gap-2 w-full">
                  <span>Darken</span>
                  <span className="font-mono text-[10px] text-ink/40 dark:text-gray-500">
                    {darken}%
                  </span>
                </span>
              }
            >
              <input
                type="range"
                min={0}
                max={60}
                step={1}
                value={darken}
                onChange={(e) => setDarken(Number(e.currentTarget.value))}
                disabled={bgSource === "solid"}
                className="w-full accent-accent disabled:opacity-40"
                aria-label="Darken overlay"
              />
              <p className="mt-1 text-[10px] uppercase tracking-wider text-ink/40 dark:text-gray-500">
                {bgSource === "solid"
                  ? "only applies when compositing onto an upload"
                  : "nudges the base clip down so the text pops"}
              </p>
            </ControlGroup>

            <div className="mt-auto pt-2 flex flex-col gap-2">
              <button
                type="button"
                onClick={downloadVideo}
                disabled={!canDownload || working}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-ink text-cream dark:bg-cream dark:text-ink px-4 py-2.5 text-sm font-medium hover:bg-ink-soft dark:hover:bg-cream-warm disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                {working ? (
                  <>
                    <Spinner /> Rendering…
                  </>
                ) : bgSource === "upload" ? (
                  <>↓ Download composite video</>
                ) : (
                  <>↓ Download video</>
                )}
              </button>
              <button
                type="button"
                onClick={downloadImage}
                disabled={working}
                className="inline-flex items-center justify-center gap-2 rounded-md border border-ink/15 dark:border-gray-700 px-4 py-2 text-xs uppercase tracking-wider text-ink/80 dark:text-gray-200 hover:bg-cream-warm dark:hover:bg-gray-900 disabled:opacity-40 transition-colors"
              >
                ↓ Still image ({variant})
              </button>
              {error && (
                <p className="text-xs text-accent mt-1" role="alert">
                  {error}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ╭─ preview ─────────────────────────────────────────────────────────────╮
// │ Mirrors the server-side render: navy (or uploaded) bg, optional dark  │
// │ curtain, words on top with soft shadow. A subtle CSS jitter nods at   │
// │ the motion in the MP4 without trying to match it frame-for-frame.     │
// ╰───────────────────────────────────────────────────────────────────────╯
function Preview({
  words,
  variant,
  bgSource,
  videoUrl,
  darken,
}: {
  words: string[];
  variant: Variant;
  bgSource: BgSource;
  videoUrl: string | null;
  darken: number;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  // Swapping the <source> doesn't force a reload on its own; nudge it.
  useEffect(() => {
    if (videoRef.current && videoUrl) videoRef.current.load();
  }, [videoUrl]);

  const aspect = variant === "story" ? "9 / 16" : "1 / 1";
  const darkOpacity =
    bgSource === "upload" && videoUrl ? Math.min(0.6, darken / 100) : 0;

  return (
    <div
      className="relative w-full max-w-sm rounded-2xl overflow-hidden shadow-xl bg-ink"
      style={{ aspectRatio: aspect }}
    >
      {bgSource === "upload" && videoUrl ? (
        <video
          ref={videoRef}
          src={videoUrl}
          className="absolute inset-0 w-full h-full object-cover"
          autoPlay
          muted
          loop
          playsInline
        />
      ) : null}
      {darkOpacity > 0 && (
        <div
          aria-hidden
          className="absolute inset-0 bg-black pointer-events-none"
          style={{ opacity: darkOpacity }}
        />
      )}
      <span
        className="absolute top-3 right-4 text-[10px] font-mono uppercase tracking-wider text-cream/60 z-10"
        style={{ textShadow: "0 1px 4px rgba(0,0,0,0.5)" }}
      >
        7s
      </span>
      <div className="absolute inset-0 flex items-center justify-center p-8 sm:p-10 z-10">
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-center">
          {words.map((word, i) => (
            <span
              key={i}
              className="font-serif font-bold text-cream text-2xl sm:text-3xl leading-tight inline-block"
              style={{
                textShadow: "0 2px 10px rgba(0,0,0,0.65)",
                animation: `onscreen-jitter ${2 + (i % 5) * 0.35}s ease-in-out ${(i % 7) * 0.18}s infinite`,
              }}
            >
              {word}
            </span>
          ))}
        </div>
      </div>
      {/* scoped keyframes — matches the spirit of the server jitter: small,
          slow, irregular, never sweeping */}
      <style>{`
        @keyframes onscreen-jitter {
          0%, 100% { transform: translate(0, 0) rotate(0); }
          22% { transform: translate(1px, -1px) rotate(-0.4deg); }
          44% { transform: translate(-1.2px, 1px) rotate(0.5deg); }
          66% { transform: translate(0.6px, -1.6px) rotate(-0.2deg); }
          82% { transform: translate(-0.4px, 0.8px) rotate(0.3deg); }
        }
      `}</style>
    </div>
  );
}

function ControlGroup({
  label,
  children,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-ink/50 dark:text-gray-400 mb-2">
        {label}
      </div>
      {children}
    </div>
  );
}

function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div className="inline-flex w-full rounded-md border border-ink/15 dark:border-gray-700 overflow-hidden text-xs">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          aria-pressed={value === opt.value}
          onClick={() => onChange(opt.value)}
          className={
            "flex-1 px-3 py-1.5 transition-colors " +
            (value === opt.value
              ? "bg-ink text-cream dark:bg-cream dark:text-ink"
              : "text-ink/70 dark:text-gray-300 hover:bg-cream-warm dark:hover:bg-gray-900")
          }
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function Spinner() {
  return (
    <span
      role="status"
      aria-label="loading"
      className="inline-block w-3.5 h-3.5 border-[1.5px] border-current border-t-transparent rounded-full animate-spin"
    />
  );
}
