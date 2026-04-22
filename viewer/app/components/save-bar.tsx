// 💾 the save bar only comes out to play when the draft diverges from disk.
// it floats at the bottom of the viewport, holds two buttons (save + revert),
// and whispers its status while the action round-trips.
export function SaveBar({
  onSave,
  onRevert,
  state,
  hasError,
}: {
  onSave: () => void;
  onRevert: () => void;
  state: "idle" | "submitting" | "loading";
  hasError: boolean;
}) {
  const busy = state !== "idle";
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 rounded-full border border-ink/15 dark:border-gray-700 bg-cream-warm dark:bg-gray-900 px-4 py-2 shadow-lg"
    >
      <span className="text-xs uppercase tracking-wider text-ink/60 dark:text-gray-400">
        {hasError
          ? "save failed — retry"
          : state === "submitting"
          ? "saving…"
          : state === "loading"
          ? "reloading…"
          : "unsaved changes"}
      </span>
      <button
        type="button"
        onClick={onRevert}
        disabled={busy}
        className="text-xs uppercase tracking-wider text-ink/60 dark:text-gray-400 hover:text-ink dark:hover:text-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        revert
      </button>
      <button
        type="button"
        onClick={onSave}
        disabled={busy}
        className="rounded-full bg-ink dark:bg-gray-100 text-cream dark:text-ink px-3 py-1 text-xs uppercase tracking-wider hover:bg-accent dark:hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {state === "submitting" ? "…" : "save"}
      </button>
    </div>
  );
}
