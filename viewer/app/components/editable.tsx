import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

// ✏️ the editable primitives. two shapes:
//   - <EditableText>      single-line. swaps to <input>.
//   - <EditableTextarea>  multi-line. swaps to <textarea>.
// both wait for a double-click to reveal their editor and then behave like a
// well-mannered form field: blur commits, Cmd/Ctrl+Enter commits, Escape bails.
// the display render is whatever children you hand in — that way the reading
// view keeps all of its carefully-tuned typography and we only trade it for
// a textarea when the user actually wants to edit.

type BaseProps = {
  value: string;
  onChange: (next: string) => void;
  children?: ReactNode; // what to show when *not* editing. falls back to {value}.
  placeholder?: string;
  displayClassName?: string;
  editorClassName?: string;
};

function useDoubleClickEditor(value: string) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  useEffect(() => {
    // 🌀 when the parent re-syncs value (e.g. after a successful save
    // revalidation), pull the draft along with it so we don't fight.
    if (!editing) setDraft(value);
  }, [value, editing]);
  return { editing, setEditing, draft, setDraft };
}

export function EditableText({
  value,
  onChange,
  children,
  placeholder,
  displayClassName,
  editorClassName,
}: BaseProps) {
  const { editing, setEditing, draft, setDraft } = useDoubleClickEditor(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  if (!editing) {
    return (
      <span
        onDoubleClick={() => setEditing(true)}
        className={`${displayClassName ?? ""} cursor-text rounded hover:bg-accent/10 dark:hover:bg-gray-800/40 transition-colors`}
        title="Double-click to edit"
      >
        {children ?? value}
      </span>
    );
  }

  const commit = () => {
    if (draft !== value) onChange(draft);
    setEditing(false);
  };
  const cancel = () => {
    setDraft(value);
    setEditing(false);
  };

  return (
    <input
      ref={inputRef}
      type="text"
      autoFocus
      value={draft}
      placeholder={placeholder}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Escape") {
          e.preventDefault();
          cancel();
        } else if (e.key === "Enter") {
          e.preventDefault();
          commit();
        }
      }}
      className={`${editorClassName ?? ""} bg-cream dark:bg-gray-950 border border-accent/40 dark:border-gray-600 rounded px-1.5 py-0.5 focus:outline-none focus:ring-2 focus:ring-accent/50 dark:focus:ring-gray-500`}
    />
  );
}

export function EditableTextarea({
  value,
  onChange,
  children,
  placeholder,
  displayClassName,
  editorClassName,
  minRows = 2,
}: BaseProps & { minRows?: number }) {
  const { editing, setEditing, draft, setDraft } = useDoubleClickEditor(value);
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!editing) return;
    const el = ref.current;
    if (!el) return;
    el.focus();
    el.select();
    autosize(el);
  }, [editing]);

  if (!editing) {
    return (
      <div
        onDoubleClick={() => setEditing(true)}
        className={`${displayClassName ?? ""} cursor-text rounded hover:bg-accent/5 dark:hover:bg-gray-800/30 transition-colors`}
        title="Double-click to edit"
      >
        {children ?? value}
      </div>
    );
  }

  const commit = () => {
    if (draft !== value) onChange(draft);
    setEditing(false);
  };
  const cancel = () => {
    setDraft(value);
    setEditing(false);
  };

  return (
    <textarea
      ref={ref}
      value={draft}
      placeholder={placeholder}
      rows={minRows}
      onChange={(e) => {
        setDraft(e.target.value);
        autosize(e.currentTarget);
      }}
      onBlur={commit}
      onKeyDown={(e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === "Escape") {
          e.preventDefault();
          cancel();
        } else if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
          e.preventDefault();
          commit();
        }
      }}
      className={`${editorClassName ?? ""} w-full bg-cream dark:bg-gray-950 border border-accent/40 dark:border-gray-600 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-accent/50 dark:focus:ring-gray-500 resize-none font-inherit`}
    />
  );
}

// 📏 grow with the content. textarea auto-height, because fixed rows feel
// cramped the moment you have more than two lines of prose.
function autosize(el: HTMLTextAreaElement) {
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight}px`;
}
