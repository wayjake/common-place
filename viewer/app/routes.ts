import { type RouteConfig, index, route, layout } from "@react-router/dev/routes";

export default [
  index("routes/tenants.tsx"),
  layout("routes/shell.tsx", [
    route(":tenant", "routes/home.tsx"),
    route(":tenant/graph", "routes/graph.tsx"),
    route(":tenant/week/:slug", "routes/week.tsx"),
    route(":tenant/day/:slug", "routes/day.tsx"),
  ]),
] satisfies RouteConfig;
