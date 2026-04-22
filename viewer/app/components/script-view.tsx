import { EditableText, EditableTextarea } from "./editable";
import {
  formatSeconds,
  scriptRuntimeSeconds,
  type ScriptBeat,
} from "~/lib/script";

// 🎬 a reel's script is a list of beats, each with a small sub-schema of
// optional fields (shot, on-screen, spoken, notes). read-only mode hides
// empty slots for a clean reading view. when onChange is present, we expose
// every slot so a double-click can grow any one of them into content.
export function ScriptView({
  beats,
  onChange,
}: {
  beats: ScriptBeat[];
  onChange?: (next: ScriptBeat[]) => void;
}) {
  if (beats.length === 0 && !onChange) return null;
  const editable = Boolean(onChange);
  const runtime = scriptRuntimeSeconds(beats);

  const updateBeat = (i: number, patch: Partial<ScriptBeat>) => {
    if (!onChange) return;
    const merged: ScriptBeat = { ...beats[i], ...patch };
    // 🧹 strip empty optional fields so the serializer doesn't emit
    // orphaned "**Shot**: " lines with nothing after the colon.
    const clean: ScriptBeat = {
      name: merged.name,
      range: merged.range,
      shot: merged.shot || undefined,
      onScreen: merged.onScreen || undefined,
      spoken: merged.spoken || undefined,
      notes: merged.notes || undefined,
    };
    const copy = [...beats];
    copy[i] = clean;
    onChange(copy);
  };
  const removeBeat = (i: number) => {
    if (!onChange) return;
    onChange(beats.filter((_, idx) => idx !== i));
  };
  const addBeat = () => {
    if (!onChange) return;
    onChange([
      ...beats,
      { name: "New beat", range: "", spoken: "", shot: undefined, onScreen: undefined, notes: undefined },
    ]);
  };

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
            className="group relative rounded-lg border border-ink/10 dark:border-gray-800 bg-cream-warm/40 dark:bg-gray-900/40 p-5"
          >
            {editable && (
              <button
                type="button"
                onClick={() => removeBeat(i)}
                aria-label={`Remove beat ${i + 1}`}
                className="absolute top-2 right-2 w-6 h-6 rounded-full bg-ink/10 dark:bg-gray-800 text-ink/60 dark:text-gray-400 opacity-0 group-hover:opacity-100 hover:bg-ink/20 dark:hover:bg-gray-700 transition-opacity text-sm leading-none z-10"
              >
                ×
              </button>
            )}
            <div className="flex items-baseline justify-between mb-3 gap-4">
              <h3 className="font-serif text-lg text-ink dark:text-gray-50">
                {editable ? (
                  <EditableText
                    value={beat.name}
                    onChange={(next) => updateBeat(i, { name: next })}
                  />
                ) : (
                  beat.name
                )}
              </h3>
              {(beat.range || editable) && (
                <span className="text-xs font-mono text-ink/50 dark:text-gray-400 shrink-0">
                  {editable ? (
                    <EditableText
                      value={beat.range}
                      onChange={(next) => updateBeat(i, { range: next })}
                      placeholder="0:00-0:00"
                    >
                      {beat.range || (
                        <span className="italic text-ink/30 dark:text-gray-600">
                          add range
                        </span>
                      )}
                    </EditableText>
                  ) : (
                    beat.range
                  )}
                </span>
              )}
            </div>
            <div className="space-y-3 text-sm">
              <BeatField
                label="Shot"
                value={beat.shot}
                editable={editable}
                onChange={(next) => updateBeat(i, { shot: next })}
              />
              <BeatField
                label="On-screen"
                value={beat.onScreen}
                editable={editable}
                onChange={(next) => updateBeat(i, { onScreen: next })}
                variant="on-screen"
              />
              <BeatField
                label="Spoken"
                value={beat.spoken}
                editable={editable}
                onChange={(next) => updateBeat(i, { spoken: next })}
                variant="spoken"
              />
              <BeatField
                label="Notes"
                value={beat.notes}
                editable={editable}
                onChange={(next) => updateBeat(i, { notes: next })}
                variant="muted"
              />
            </div>
          </li>
        ))}
        {editable && (
          <li>
            <button
              type="button"
              onClick={addBeat}
              className="w-full rounded-lg border-2 border-dashed border-ink/15 dark:border-gray-700 text-ink/50 dark:text-gray-500 hover:border-ink/40 dark:hover:border-gray-500 hover:text-ink/80 dark:hover:text-gray-300 text-sm uppercase tracking-wider py-4 transition-colors"
            >
              + add beat
            </button>
          </li>
        )}
      </ol>
    </section>
  );
}

// 🪟 one slot in a beat. read-only skips empty slots entirely; editable keeps
// them visible with a ghost "+ label" affordance so the user knows a double
// click will grow them into real content.
function BeatField({
  label,
  value,
  editable,
  onChange,
  variant,
}: {
  label: string;
  value: string | undefined;
  editable: boolean;
  onChange: (next: string) => void;
  variant?: "on-screen" | "spoken" | "muted";
}) {
  if (!value && !editable) return null;

  const displayed = value ? <FieldBody label={label} value={value} variant={variant} /> : (
    <div className="text-[10px] uppercase tracking-wider text-ink/30 dark:text-gray-600 italic">
      + {label.toLowerCase()}
    </div>
  );

  if (!editable) return displayed;

  return (
    <EditableTextarea
      value={value ?? ""}
      onChange={onChange}
      placeholder={label}
      minRows={2}
    >
      {displayed}
    </EditableTextarea>
  );
}

function FieldBody({
  label,
  value,
  variant,
}: {
  label: string;
  value: string;
  variant?: "on-screen" | "spoken" | "muted";
}) {
  if (variant === "on-screen") {
    return (
      <div className="rounded bg-ink/5 dark:bg-gray-800/60 px-3 py-2">
        <div className="text-[10px] uppercase tracking-wider text-ink/50 dark:text-gray-400 mb-1">
          {label}
        </div>
        <div className="text-ink dark:text-gray-100">{value}</div>
      </div>
    );
  }
  if (variant === "spoken") {
    return (
      <div>
        <div className="text-[10px] uppercase tracking-wider text-ink/50 dark:text-gray-400 mb-1">
          {label}
        </div>
        <blockquote className="border-l-2 border-accent/60 dark:border-gray-600 pl-3 text-ink dark:text-gray-200 italic leading-relaxed">
          {value}
        </blockquote>
      </div>
    );
  }
  const muted = variant === "muted";
  return (
    <div className={muted ? "text-ink/60 dark:text-gray-400" : ""}>
      <span className="text-[10px] uppercase tracking-wider text-ink/50 dark:text-gray-400 mr-2">
        {label}
      </span>
      <span className={muted ? "" : "text-ink/80 dark:text-gray-300"}>
        {value}
      </span>
    </div>
  );
}
