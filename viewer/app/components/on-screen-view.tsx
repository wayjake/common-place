import { Link } from "react-router";
import { EditableTextarea } from "./editable";

// The preview card is a calm cousin of the actual download — static words,
// same navy canvas, same drop shadow. The *real* fireworks (jittered words,
// upload compositing) live behind the export button.
//
// ✏️ when onChange is passed, the card becomes editable: double-click the
// words to swap in a textarea. single source of truth still lives upstream
// — we just bubble the new string up and let the day route reassemble.
export function OnScreenView({
  text,
  exportTo,
  onChange,
}: {
  text: string;
  exportTo: string;
  onChange?: (next: string) => void;
}) {
  if (!text) return null;
  return (
    <section className="mb-12">
      <header className="flex items-baseline justify-between gap-3 flex-wrap mb-4">
        <h2 className="text-xs uppercase tracking-wider text-ink/50 dark:text-gray-400">
          On-screen text
        </h2>
        <Link
          to={exportTo}
          className="inline-flex items-center gap-1.5 rounded-md border border-ink/15 dark:border-gray-700 px-3 py-1.5 text-xs uppercase tracking-wider text-ink/80 dark:text-gray-200 hover:bg-cream-warm dark:hover:bg-gray-800 hover:border-ink/30 dark:hover:border-gray-600 no-underline transition-colors"
        >
          <span aria-hidden>↓</span>
          <span>Video download</span>
        </Link>
      </header>
      <div className="relative aspect-[4/5] max-w-sm mx-auto rounded-2xl bg-ink dark:bg-ink p-8 sm:p-10 flex items-center justify-center text-center shadow-lg overflow-hidden">
        <span
          className="absolute top-3 right-4 text-[10px] font-mono uppercase tracking-wider text-cream/60"
          style={{ textShadow: "0 1px 4px rgba(0,0,0,0.5)" }}
        >
          7s
        </span>
        {onChange ? (
          <EditableTextarea
            value={text}
            onChange={onChange}
            displayClassName="font-serif text-xl sm:text-2xl text-cream leading-snug"
            editorClassName="font-serif text-xl sm:text-2xl text-cream leading-snug bg-ink/80 border-cream/30 text-center"
            minRows={3}
          >
            <p
              className="font-serif text-xl sm:text-2xl text-cream leading-snug"
              style={{ textShadow: "0 2px 10px rgba(0,0,0,0.55)" }}
            >
              {text}
            </p>
          </EditableTextarea>
        ) : (
          <p
            className="font-serif text-xl sm:text-2xl text-cream leading-snug"
            style={{ textShadow: "0 2px 10px rgba(0,0,0,0.55)" }}
          >
            {text}
          </p>
        )}
      </div>
    </section>
  );
}
