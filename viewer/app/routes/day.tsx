import { writeFile } from "node:fs/promises";
import { useEffect, useMemo, useState } from "react";
import { data, Link, Outlet, useFetcher } from "react-router";
import { EditableTextarea } from "~/components/editable";
import { Markdown } from "~/components/markdown";
import { OnScreenView } from "~/components/on-screen-view";
import { PageHeader } from "~/components/page-header";
import { SaveBar } from "~/components/save-bar";
import { ScriptView } from "~/components/script-view";
import { SlidesView } from "~/components/slides-view";
import { getDay, listDays, stripFirstHeading } from "~/lib/content";
import {
  parseDay,
  removeSection,
  replaceSection,
  serializeDayFile,
} from "~/lib/day-file";
import { getGraphForContent } from "~/lib/graph";
import { dayFilePath } from "~/lib/paths.server";
import {
  onScreenToMarkdown,
  scriptToMarkdown,
  slidesToMarkdown,
} from "~/lib/serialize";
import type { ScriptBeat } from "~/lib/script";
import { getSuggestionsForDay } from "~/lib/suggestions";
import { getTenant } from "~/lib/tenants";
import type { Route } from "./+types/day";

export function meta({ data }: Route.MetaArgs) {
  if (!data) return [];
  return [{ title: `${data.meta.title} — ${data.tenant.name}` }];
}

export async function loader({ params }: Route.LoaderArgs) {
  const tenant = getTenant(params.tenant ?? "");
  if (!tenant) throw data("Tenant not found", { status: 404 });
  const day = getDay(tenant.slug, params.slug);
  if (!day) throw data("Day not found", { status: 404 });
  const all = listDays(tenant.slug);
  const i = all.findIndex((d) => d.slug === params.slug);
  return {
    tenant,
    // 🧬 rawBody is the full file. the client parses/serializes locally so the
    // edit layer has one source of truth to write back.
    rawBody: day.body,
    meta: day.meta,
    prev: i > 0 ? all[i - 1] : null,
    next: i >= 0 && i < all.length - 1 ? all[i + 1] : null,
    suggestions: getSuggestionsForDay(tenant.slug, params.slug),
    graph: getGraphForContent(tenant.slug, params.slug),
  };
}

// 📝 action: accept the whole file and drop it on disk. Vite's glob import
// notices the change, invalidates the module, and revalidation replays the
// loader with the fresh string. no restart, no rebuild.
export async function action({ params, request }: Route.ActionArgs) {
  const tenant = getTenant(params.tenant ?? "");
  if (!tenant) throw data("Tenant not found", { status: 404 });
  const form = await request.formData();
  const content = form.get("content");
  if (typeof content !== "string") {
    throw data("Missing content", { status: 400 });
  }
  await writeFile(dayFilePath(tenant.slug, params.slug ?? ""), content, "utf8");
  return { ok: true, savedAt: Date.now() };
}

export default function Day({ loaderData }: Route.ComponentProps) {
  const { tenant, rawBody, meta, prev, next, graph } = loaderData;
  const fetcher = useFetcher<typeof action>();

  // 🪞 draft = local mirror of the file on disk. parseDay() derives the three
  // structured facets on every render; because rawBody is the only state, any
  // edit (structured or prose) routes through a single setDraft.
  const [draft, setDraft] = useState(rawBody);
  useEffect(() => {
    // 🌀 after save → revalidation, loader hands back the fresh file; sync
    // the draft so SaveBar goes quiet.
    setDraft(rawBody);
  }, [rawBody]);

  const parsed = useMemo(() => parseDay(draft), [draft]);
  const dirty = draft !== rawBody;

  const updateScript = (beats: ScriptBeat[]) => {
    setDraft((d) =>
      beats.length === 0
        ? removeSection(d, "Script")
        : replaceSection(d, "Script", scriptToMarkdown(beats)),
    );
  };
  const updateSlides = (slides: string[]) => {
    setDraft((d) =>
      slides.length === 0
        ? removeSection(d, "Slides")
        : replaceSection(d, "Slides", slidesToMarkdown(slides)),
    );
  };
  const updateOnScreen = (text: string) => {
    setDraft((d) =>
      !text.trim()
        ? removeSection(d, "On-screen text")
        : replaceSection(d, "On-screen text", onScreenToMarkdown(text)),
    );
  };
  const updateBody = (nextBody: string) => {
    // 🧩 the user just rewrote the prose-only view. rebuild rawBody by
    // re-injecting whatever structured sections currently exist — order is
    // not preserved exactly, but the sections themselves survive intact.
    setDraft(() => {
      let out = nextBody;
      if (parsed.script && parsed.script.length > 0) {
        out = replaceSection(out, "Script", scriptToMarkdown(parsed.script));
      }
      if (parsed.slides && parsed.slides.length > 0) {
        out = replaceSection(out, "Slides", slidesToMarkdown(parsed.slides));
      }
      if (parsed.onScreen) {
        out = replaceSection(
          out,
          "On-screen text",
          onScreenToMarkdown(parsed.onScreen),
        );
      }
      return out;
    });
  };

  const save = () => {
    const serialized = serializeDayFile({
      rawBody: draft,
      script: parsed.script,
      slides: parsed.slides,
      onScreen: parsed.onScreen,
    });
    fetcher.submit(
      { content: serialized },
      { method: "post", encType: "application/x-www-form-urlencoded" },
    );
  };
  const revert = () => setDraft(rawBody);

  const hasError = fetcher.state === "idle" && fetcher.data === undefined
    ? false
    : fetcher.data
    ? !fetcher.data.ok
    : false;

  return (
    <>
      <PageHeader
        tenant={tenant}
        title={meta.title}
        themes={graph.themes}
        references={graph.references}
      />
      {parsed.onScreen && (
        <OnScreenView
          text={parsed.onScreen}
          exportTo={`/${tenant.slug}/day/${meta.slug}/export`}
          onChange={updateOnScreen}
        />
      )}
      {parsed.slides && (
        <SlidesView slides={parsed.slides} onChange={updateSlides} />
      )}
      {parsed.script && (
        <ScriptView beats={parsed.script} onChange={updateScript} />
      )}
      {/* 📓 prose view: double-click anywhere in the article to swap the
          rendered markdown for a raw textarea. on blur/⌘↩ we rebuild. */}
      <EditableTextarea
        value={parsed.bodyForMarkdown}
        onChange={updateBody}
        displayClassName="block"
        editorClassName="font-mono text-xs leading-relaxed whitespace-pre-wrap"
        minRows={16}
      >
        <Markdown>{stripFirstHeading(parsed.bodyForMarkdown)}</Markdown>
      </EditableTextarea>
      <nav className="mt-16 pt-8 border-t border-gray-200 dark:border-gray-800 flex justify-between text-sm">
        {prev ? (
          <Link
            to={`/${tenant.slug}/day/${prev.slug}`}
            className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-50"
          >
            ← Day {prev.number}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link
            to={`/${tenant.slug}/day/${next.slug}`}
            className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-50"
          >
            Day {next.number} →
          </Link>
        ) : (
          <span />
        )}
      </nav>
      {/* 🚪 when /export is active, this fills with the download modal.
          otherwise it's a no-op — day stays mounted either way. */}
      <Outlet />
      {(dirty || hasError) && (
        <SaveBar
          onSave={save}
          onRevert={revert}
          state={fetcher.state}
          hasError={hasError}
        />
      )}
    </>
  );
}
