import { type RouteConfig, index, route, layout } from "@react-router/dev/routes";

export default [
  index("routes/tenants.tsx"),
  layout("routes/shell.tsx", [
    route(":tenant", "routes/home.tsx"),
    route(":tenant/graph", "routes/graph.tsx"),
    route(":tenant/week/:slug", "routes/week.tsx"),
    route(":tenant/day/:slug", "routes/day.tsx"),
  ]),
  route(":tenant/day/:slug/on-screen.png", "routes/on-screen-image.tsx"),
  route(":tenant/day/:slug/on-screen.mp4", "routes/on-screen-video.tsx"),
] satisfies RouteConfig;
