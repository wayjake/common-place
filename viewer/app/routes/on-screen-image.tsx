import { Resvg } from "@resvg/resvg-js";
import satori from "satori";
import { getDay } from "~/lib/content";
import { getFraunces } from "~/lib/image-font";
import { extractOnScreen } from "~/lib/on-screen";
import { extractScript } from "~/lib/script";
import { extractSlides } from "~/lib/slides";
import { isTenantSlug } from "~/lib/tenants";
import type { Route } from "./+types/on-screen-image";

type Variant = "square" | "story";

const VARIANTS: Record<Variant, { width: number; height: number }> = {
  square: { width: 1080, height: 1080 },
  story: { width: 1080, height: 1920 },
};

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

  const svg = await satori(
    <div
      style={{
        width,
        height,
        backgroundColor: "#0e2458",
        display: "flex",
        position: "relative",
        fontFamily: "Fraunces",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 36,
          right: 56,
          display: "flex",
          color: "rgba(239, 237, 231, 0.4)",
          fontSize: 22,
          fontWeight: 400,
          letterSpacing: 2,
          textTransform: "uppercase",
        }}
      >
        7s
      </div>
      <div
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 96,
        }}
      >
        <div
          style={{
            color: "#efede7",
            fontSize: 68,
            fontWeight: 700,
            lineHeight: 1.25,
            textAlign: "center",
          }}
        >
          {c.onScreen}
        </div>
      </div>
    </div>,
    {
      width,
      height,
      fonts: [
        {
          name: "Fraunces",
          data: fonts.regular,
          weight: 400,
          style: "normal",
        },
        { name: "Fraunces", data: fonts.bold, weight: 700, style: "normal" },
      ],
    },
  );

  const png = new Resvg(svg, { fitTo: { mode: "width", value: width } })
    .render()
    .asPng();

  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `attachment; filename="${slug}-7-second-post-${variant}.png"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
