import {
  formatSeconds,
  scriptRuntimeSeconds,
  type ScriptBeat,
} from "~/lib/script";

export function ScriptView({ beats }: { beats: ScriptBeat[] }) {
  if (beats.length === 0) return null;
  const runtime = scriptRuntimeSeconds(beats);

  return (
    <section className="mb-12">
      <header className="flex items-baseline justify-between mb-4">
        <h2 className="text-xs uppercase tracking-wider text-ink/50 dark:text-gray-400">
          Script
        </h2>
        {runtime !== null && (
          <span className="text-xs font-mono text-ink/50 dark:text-gray-400">
            runtime ~{formatSeconds(runtime)}
          </span>
        )}
      </header>
      <ol className="space-y-4">
        {beats.map((beat, i) => (
          <li
            key={i}
            className="rounded-lg border border-ink/10 dark:border-gray-800 bg-cream-warm/40 dark:bg-gray-900/40 p-5"
          >
            <div className="flex items-baseline justify-between mb-3 gap-4">
              <h3 className="font-serif text-lg text-ink dark:text-gray-50">
                {beat.name}
              </h3>
              {beat.range && (
                <span className="text-xs font-mono text-ink/50 dark:text-gray-400 shrink-0">
                  {beat.range}
                </span>
              )}
            </div>
            <div className="space-y-3 text-sm">
              {beat.shot && <Field label="Shot" value={beat.shot} />}
              {beat.onScreen && (
                <div className="rounded bg-ink/5 dark:bg-gray-800/60 px-3 py-2">
                  <div className="text-[10px] uppercase tracking-wider text-ink/50 dark:text-gray-400 mb-1">
                    On-screen
                  </div>
                  <div className="text-ink dark:text-gray-100">
                    {beat.onScreen}
                  </div>
                </div>
              )}
              {beat.spoken && (
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-ink/50 dark:text-gray-400 mb-1">
                    Spoken
                  </div>
                  <blockquote className="border-l-2 border-accent/60 dark:border-gray-600 pl-3 text-ink dark:text-gray-200 italic leading-relaxed">
                    {beat.spoken}
                  </blockquote>
                </div>
              )}
              {beat.notes && <Field label="Notes" value={beat.notes} muted />}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Field({
  label,
  value,
  muted,
}: {
  label: string;
  value: string;
  muted?: boolean;
}) {
  return (
    <div className={muted ? "text-ink/60 dark:text-gray-400" : ""}>
      <span className="text-[10px] uppercase tracking-wider text-ink/50 dark:text-gray-400 mr-2">
        {label}
      </span>
      <span
        className={muted ? "" : "text-ink/80 dark:text-gray-300"}
      >
        {value}
      </span>
    </div>
  );
}
