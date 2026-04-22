export function SlidesView({ slides }: { slides: string[] }) {
  if (slides.length === 0) return null;
  return (
    <section className="mb-12">
      <header className="flex items-baseline justify-between mb-4">
        <h2 className="text-xs uppercase tracking-wider text-ink/50 dark:text-gray-400">
          Slides
        </h2>
        <span className="text-xs font-mono text-ink/50 dark:text-gray-400">
          {slides.length} slide{slides.length === 1 ? "" : "s"}
        </span>
      </header>
      <ol className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {slides.map((slide, i) => (
          <li
            key={i}
            className="relative aspect-square rounded-xl border border-ink/10 dark:border-gray-800 bg-cream-warm dark:bg-gray-900/60 p-6 sm:p-7 flex items-center justify-center text-center shadow-sm"
          >
            <span className="absolute top-3 left-3 text-[10px] font-mono uppercase tracking-wider text-ink/40 dark:text-gray-500">
              {i + 1} / {slides.length}
            </span>
            <p className="font-serif text-base sm:text-lg text-ink dark:text-gray-100 leading-snug">
              {slide}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
