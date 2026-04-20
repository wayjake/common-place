import { useState } from "react";
import { useMatches } from "react-router";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Suggestion } from "~/lib/suggestions";

type DayLoaderData = { suggestions?: Suggestion[] };

export function SuggestionsRail() {
  const matches = useMatches();
  const dayMatch = matches.find((m) => m.id === "routes/day");
  const suggestions =
    (dayMatch?.data as DayLoaderData | undefined)?.suggestions ?? [];

  const [showRejected, setShowRejected] = useState(false);

  if (!dayMatch || suggestions.length === 0) return null;

  const open = suggestions.filter((s) => s.status === "open");
  const applied = suggestions.filter((s) => s.status === "applied");
  const rejected = suggestions.filter((s) => s.status === "rejected");

  return (
    <aside className="hidden lg:block lg:w-96 xl:w-[28rem] shrink-0 border-l border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/50">
      <div className="sticky top-0 max-h-screen overflow-y-auto p-6">
        <div className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-4">
          Suggestions
        </div>

        {open.length === 0 && (
          <div className="text-sm text-gray-500 dark:text-gray-400">
            Nothing open.
          </div>
        )}

        <div className="space-y-4">
          {open.map((s) => (
            <SuggestionCard key={s.id} suggestion={s} />
          ))}
        </div>

        {applied.length > 0 && (
          <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-800">
            <div className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3">
              Applied
            </div>
            <ul className="space-y-2">
              {applied.map((s) => (
                <li
                  key={s.id}
                  className="flex items-start gap-2 text-sm text-gray-500 dark:text-gray-400"
                >
                  <span aria-hidden className="mt-0.5">
                    ✓
                  </span>
                  <span>{s.title}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {rejected.length > 0 && (
          <div className="mt-8">
            <button
              type="button"
              onClick={() => setShowRejected((v) => !v)}
              className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
            >
              {showRejected ? "Hide" : "Show"} dismissed ({rejected.length})
            </button>
            {showRejected && (
              <ul className="mt-3 space-y-2 opacity-60">
                {rejected.map((s) => (
                  <li
                    key={s.id}
                    className="text-sm text-gray-500 dark:text-gray-400 line-through"
                  >
                    {s.title}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}

function SuggestionCard({ suggestion }: { suggestion: Suggestion }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 p-4">
      {suggestion.target.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {suggestion.target.map((t) => (
            <a
              key={t}
              href={`#${t}`}
              className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
            >
              {t.replace(/-/g, " ")}
            </a>
          ))}
        </div>
      )}
      <div className="font-medium text-sm text-gray-900 dark:text-gray-50 mb-1">
        {suggestion.title}
      </div>
      {suggestion.summary && (
        <div className="text-sm text-gray-600 dark:text-gray-400">
          {suggestion.summary}
        </div>
      )}
      {expanded && suggestion.body && (
        <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-800 prose prose-sm dark:prose-invert max-w-none prose-headings:font-semibold prose-headings:text-sm prose-p:text-sm">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {suggestion.body}
          </ReactMarkdown>
        </div>
      )}
      {suggestion.body && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-3 text-xs text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
        >
          {expanded ? "Collapse" : "Read more"}
        </button>
      )}
    </div>
  );
}
