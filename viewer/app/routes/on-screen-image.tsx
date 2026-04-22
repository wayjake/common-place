import { getDay } from "~/lib/content";
import { getFraunces } from "~/lib/image-font";
import { extractOnScreen } from "~/lib/on-screen";
import {
  renderOnScreenFrame,
  stillJitters,
  VARIANTS,
  type Variant,
} from "~/lib/on-screen-frame";
import { extractScript } from "~/lib/script";
import { extractSlides } from "~/lib/slides";
import { isTenantSlug } from "~/lib/tenants";
import type { Route } from "./+types/on-screen-image";

export async function loader({ params, request }: Route.LoaderArgs) {
  const tenant = params.tenant ?? "";
  const slug = params.slug ?? "";
  if (!isTenantSlug(tenant)) throw new Response("Not found", { status: 404 });
  const day = getDay(tenant, slug);
  if (!day) throw new Response("Not found", { status: 404 });

  const a = extractScript(day.body);
  const b = extractSlides(a.body);
  const c = extractOnScreen(b.body);
  if (!c.onScreen) throw new Response("No on-screen text", { status: 404 });

  const url = new URL(request.url);
  const rawSize = url.searchParams.get("size");
  const variant: Variant = rawSize === "story" ? "story" : "square";
  const { width, height } = VARIANTS[variant];

  const fonts = await getFraunces();
  const words = c.onScreen.split(/\s+/).filter(Boolean);

  const png = await renderOnScreenFrame({
    words,
    jitters: stillJitters(words.length),
    width,
    height,
    fonts,
  });

  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `attachment; filename="${slug}-7-second-post-${variant}.png"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
