import { DownloadLink } from "./download-link";

export function OnScreenView({
  text,
  imageHref,
  imageName,
  videoHref,
  videoName,
}: {
  text: string;
  imageHref: string;
  imageName: (variant: "square" | "story") => string;
  videoHref: string;
  videoName: (variant: "square" | "story") => string;
}) {
  if (!text) return null;
  const linkClass =
    "text-xs uppercase tracking-wider text-ink/50 dark:text-gray-400 hover:text-ink dark:hover:text-gray-100";
  const labelClass =
    "text-xs uppercase tracking-wider text-ink/35 dark:text-gray-500";
  return (
    <section className="mb-12">
      <header className="flex items-baseline justify-between gap-3 flex-wrap mb-4">
        <h2 className="text-xs uppercase tracking-wider text-ink/50 dark:text-gray-400">
          On-screen text
        </h2>
        <div className="flex items-baseline gap-x-3 gap-y-1 flex-wrap">
          <span className={labelClass}>Image</span>
          <DownloadLink
            href={imageHref}
            filename={imageName("square")}
            className={linkClass}
          >
            Square
          </DownloadLink>
          <DownloadLink
            href={`${imageHref}?size=story`}
            filename={imageName("story")}
            className={linkClass}
          >
            Story
          </DownloadLink>
          <span className="text-ink/25 dark:text-gray-600">·</span>
          <span className={labelClass}>Video</span>
          <DownloadLink
            href={videoHref}
            filename={videoName("story")}
            className={linkClass}
          >
            Story
          </DownloadLink>
          <DownloadLink
            href={`${videoHref}?size=square`}
            filename={videoName("square")}
            className={linkClass}
          >
            Square
          </DownloadLink>
          <span className="text-xs font-mono text-ink/50 dark:text-gray-400">
            ~7 sec
          </span>
        </div>
      </header>
      <div className="relative aspect-[4/5] max-w-sm mx-auto rounded-2xl bg-ink dark:bg-gray-100 p-8 sm:p-10 flex items-center justify-center text-center shadow-lg">
        <span className="absolute top-3 right-4 text-[10px] font-mono uppercase tracking-wider text-cream/40 dark:text-ink/40">
          7s
        </span>
        <p className="font-serif text-xl sm:text-2xl text-cream dark:text-ink leading-snug">
          {text}
        </p>
      </div>
    </section>
  );
}
