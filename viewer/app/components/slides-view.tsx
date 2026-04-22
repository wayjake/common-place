import { EditableTextarea } from "./editable";

// 🎴 a deck of cards. in read-only mode it's just a typographic grid. when
// onChange lands, each slide gains a hover-reveal "×" and we grow an "add
// slide" affordance at the bottom — every mutation rebuilds the whole array
// and bubbles up so the day route's raw-body serializer stays authoritative.
export function SlidesView({
  slides,
  onChange,
}: {
  slides: string[];
  onChange?: (next: string[]) => void;
}) {
  if (slides.length === 0 && !onChange) return null;

  const updateSlide = (i: number, next: string) => {
    if (!onChange) return;
    const copy = [...slides];
    copy[i] = next;
    onChange(copy);
  };
  const removeSlide = (i: number) => {
    if (!onChange) return;
    onChange(slides.filter((_, idx) => idx !== i));
  };
  const addSlide = () => {
    if (!onChange) return;
    onChange([...slides, "new slide"]);
  };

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
            className="group relative aspect-square rounded-xl border border-ink/10 dark:border-gray-800 bg-cream-warm dark:bg-gray-900/60 p-6 sm:p-7 flex items-center justify-center text-center shadow-sm"
          >
            <span className="absolute top-3 left-3 text-[10px] font-mono uppercase tracking-wider text-ink/40 dark:text-gray-500">
              {i + 1} / {slides.length}
            </span>
            {onChange && (
              <button
                type="button"
                onClick={() => removeSlide(i)}
                aria-label={`Remove slide ${i + 1}`}
                className="absolute top-2 right-2 w-6 h-6 rounded-full bg-ink/10 dark:bg-gray-800 text-ink/60 dark:text-gray-400 opacity-0 group-hover:opacity-100 hover:bg-ink/20 dark:hover:bg-gray-700 transition-opacity text-sm leading-none"
              >
                ×
              </button>
            )}
            {onChange ? (
              <EditableTextarea
                value={slide}
                onChange={(next) => updateSlide(i, next)}
                displayClassName="font-serif text-base sm:text-lg text-ink dark:text-gray-100 leading-snug w-full"
                editorClassName="font-serif text-base sm:text-lg text-ink dark:text-gray-100 leading-snug text-center"
                minRows={3}
              >
                <p className="font-serif text-base sm:text-lg text-ink dark:text-gray-100 leading-snug">
                  {slide}
                </p>
              </EditableTextarea>
            ) : (
              <p className="font-serif text-base sm:text-lg text-ink dark:text-gray-100 leading-snug">
                {slide}
              </p>
            )}
          </li>
        ))}
        {onChange && (
          <li>
            <button
              type="button"
              onClick={addSlide}
              className="w-full aspect-square rounded-xl border-2 border-dashed border-ink/15 dark:border-gray-700 text-ink/50 dark:text-gray-500 hover:border-ink/40 dark:hover:border-gray-500 hover:text-ink/80 dark:hover:text-gray-300 text-sm uppercase tracking-wider transition-colors"
            >
              + add slide
            </button>
          </li>
        )}
      </ol>
    </section>
  );
}
