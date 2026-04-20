import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import {
  forceCollide,
  forceLink,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
  type SimulationNodeDatum,
} from "d3-force";

export type VizNodeType = "theme" | "reference" | "day" | "week" | "readme";

export type VizNode = {
  id: string;
  label: string;
  type: VizNodeType;
  href?: string;
};

export type VizLink = {
  source: string;
  target: string;
};

type SimNode = VizNode &
  SimulationNodeDatum & { anchorX: number; anchorY: number | null };
type SimLink = { source: string | SimNode; target: string | SimNode };

const WIDTH = 1320;
const HEIGHT = 1300;
const DRAG_THRESHOLD = 4;
const TOP_MARGIN = 60;
const DAY_SPACING = 38;

const COL_X: Record<VizNodeType, number> = {
  week: 140,
  day: 460,
  readme: 460,
  reference: 850,
  theme: 1160,
};

const COLORS: Record<VizNodeType, string> = {
  theme: "#0e2458",
  reference: "#c40f65",
  day: "#8a857a",
  week: "#56b196",
  readme: "#c4782a",
};

const TYPE_LABEL: Record<VizNodeType, string> = {
  theme: "Theme",
  reference: "Reference",
  day: "Day",
  week: "Week",
  readme: "Home",
};

const WEEK_MID_DAY: Record<string, number> = {
  "week-1": 4,
  "week-2": 11,
  "week-3": 18,
  "week-4": 26,
};

function anchorsFor(node: VizNode): { ax: number; ay: number | null } {
  const ax = COL_X[node.type];
  if (node.type === "day") {
    const m = node.id.match(/day-(\d+)/);
    if (m) {
      const n = parseInt(m[1], 10);
      return { ax, ay: TOP_MARGIN + (n - 1) * DAY_SPACING };
    }
  }
  if (node.type === "week") {
    const m = node.id.match(/week-\d+/);
    const mid = m ? WEEK_MID_DAY[m[0]] : undefined;
    if (mid) return { ax, ay: TOP_MARGIN + (mid - 1) * DAY_SPACING };
  }
  if (node.type === "readme") {
    return { ax, ay: 20 };
  }
  return { ax, ay: null };
}

export function ForceGraph({
  nodes,
  links,
}: {
  nodes: VizNode[];
  links: VizLink[];
}) {
  const [focusStack, setFocusStack] = useState<string[]>([]);
  const currentFocusId = focusStack[focusStack.length - 1] ?? null;

  const nodeById = useMemo(() => {
    const m = new Map<string, VizNode>();
    for (const n of nodes) m.set(n.id, n);
    return m;
  }, [nodes]);

  const displayed = useMemo(() => {
    if (!currentFocusId) return { nodes, links };
    const keep = new Set<string>([currentFocusId]);
    for (const l of links) {
      if (l.source === currentFocusId) keep.add(l.target);
      if (l.target === currentFocusId) keep.add(l.source);
    }
    return {
      nodes: nodes.filter((n) => keep.has(n.id)),
      links: links.filter((l) => keep.has(l.source) && keep.has(l.target)),
    };
  }, [nodes, links, currentFocusId]);

  const currentNode = currentFocusId ? nodeById.get(currentFocusId) : null;

  return (
    <div className="w-full rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/30 dark:bg-gray-900/30 overflow-hidden">
      <FocusBar
        stack={focusStack}
        nodeById={nodeById}
        current={currentNode ?? null}
        onPopTo={(i) => setFocusStack(focusStack.slice(0, i))}
      />
      <GraphCanvas
        nodes={displayed.nodes}
        links={displayed.links}
        currentFocusId={currentFocusId}
        onFocus={(id) => {
          if (id === currentFocusId) return;
          setFocusStack((s) => [...s, id]);
        }}
      />
      <Legend focused={currentFocusId !== null} />
    </div>
  );
}

function FocusBar({
  stack,
  nodeById,
  current,
  onPopTo,
}: {
  stack: string[];
  nodeById: Map<string, VizNode>;
  current: VizNode | null;
  onPopTo: (index: number) => void;
}) {
  if (stack.length === 0) return null;

  return (
    <div className="flex items-center justify-between gap-4 flex-wrap px-4 py-3 border-b border-gray-200 dark:border-gray-800 text-sm">
      <nav className="flex items-center gap-1 flex-wrap text-gray-600 dark:text-gray-400">
        <button
          type="button"
          onClick={() => onPopTo(0)}
          className="hover:text-gray-900 dark:hover:text-gray-50"
        >
          All
        </button>
        {stack.map((id, i) => {
          const n = nodeById.get(id);
          const isLast = i === stack.length - 1;
          return (
            <span key={`${id}-${i}`} className="flex items-center gap-1">
              <span className="text-gray-400 dark:text-gray-600">›</span>
              {isLast ? (
                <span className="text-gray-900 dark:text-gray-50 font-medium">
                  {n?.label ?? id}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onPopTo(i + 1)}
                  className="hover:text-gray-900 dark:hover:text-gray-50"
                >
                  {n?.label ?? id}
                </button>
              )}
            </span>
          );
        })}
      </nav>
      {current && (
        <div className="flex items-center gap-3 text-xs">
          <span className="uppercase tracking-wider text-gray-500 dark:text-gray-400">
            {TYPE_LABEL[current.type]}
          </span>
          {current.href && (
            <Link
              to={current.href}
              className="text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-50 underline underline-offset-2"
            >
              Visit →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

function GraphCanvas({
  nodes,
  links,
  currentFocusId,
  onFocus,
}: {
  nodes: VizNode[];
  links: VizLink[];
  currentFocusId: string | null;
  onFocus: (id: string) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const simRef = useRef<Simulation<SimNode, undefined> | null>(null);
  const nodesRef = useRef<SimNode[]>([]);
  const dragRef = useRef<{
    id: string;
    moved: boolean;
    startX: number;
    startY: number;
  } | null>(null);
  const panRef = useRef<{
    startClientX: number;
    startClientY: number;
    startTx: number;
    startTy: number;
  } | null>(null);
  const [tick, setTick] = useState(0);
  const [hovered, setHovered] = useState<string | null>(null);
  const [view, setView] = useState({ tx: 0, ty: 0, k: 1 });
  const viewRef = useRef(view);
  viewRef.current = view;

  const adjacency = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const n of nodes) map.set(n.id, new Set());
    for (const l of links) {
      map.get(l.source)?.add(l.target);
      map.get(l.target)?.add(l.source);
    }
    return map;
  }, [nodes, links]);

  useEffect(() => {
    const simNodes: SimNode[] = nodes.map((n) => {
      const { ax, ay } = anchorsFor(n);
      return {
        ...n,
        anchorX: ax,
        anchorY: ay,
        x: ax,
        y: ay ?? HEIGHT / 2,
      };
    });
    const simLinks: SimLink[] = links.map((l) => ({ ...l }));
    nodesRef.current = simNodes;

    const sim = forceSimulation<SimNode>(simNodes)
      .force(
        "link",
        forceLink<SimNode, SimLink>(simLinks)
          .id((d) => d.id)
          .distance(80)
          .strength(0.05),
      )
      .force("x", forceX<SimNode>().x((d) => d.anchorX).strength(0.9))
      .force(
        "y",
        forceY<SimNode>()
          .y((d) => d.anchorY ?? HEIGHT / 2)
          .strength((d) => (d.anchorY == null ? 0.02 : 0.9)),
      )
      .force("collision", forceCollide<SimNode>().radius(18))
      .alphaDecay(0.03)
      .on("tick", () => setTick((t) => t + 1));

    simRef.current = sim;
    return () => {
      sim.stop();
    };
  }, [nodes, links]);

  const byId = useMemo(() => {
    const m = new Map<string, SimNode>();
    for (const n of nodesRef.current) m.set(n.id, n);
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);

  const neighbors = hovered ? adjacency.get(hovered) ?? new Set() : null;
  const isDim = (id: string) =>
    hovered !== null && hovered !== id && !neighbors?.has(id);
  const isEdgeDim = (s: string, t: string) =>
    hovered !== null && s !== hovered && t !== hovered;

  function svgUnitsPerClientPx() {
    const svg = svgRef.current;
    if (!svg) return { sx: 1, sy: 1 };
    const rect = svg.getBoundingClientRect();
    return { sx: WIDTH / rect.width, sy: HEIGHT / rect.height };
  }

  function svgPointFromEvent(e: React.PointerEvent) {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const p = pt.matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  }

  function screenToGraph(e: React.PointerEvent) {
    const svgPt = svgPointFromEvent(e);
    return {
      x: (svgPt.x - view.tx) / view.k,
      y: (svgPt.y - view.ty) / view.k,
    };
  }

  function onNodePointerDown(e: React.PointerEvent, id: string) {
    e.stopPropagation();
    const sim = simRef.current;
    const simNode = byId.get(id);
    if (!sim || !simNode) return;
    const pt = screenToGraph(e);
    simNode.fx = pt.x;
    simNode.fy = pt.y;
    dragRef.current = { id, moved: false, startX: pt.x, startY: pt.y };
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    sim.alphaTarget(0.3).restart();
  }

  function onNodePointerMove(e: React.PointerEvent, id: string) {
    if (!dragRef.current || dragRef.current.id !== id) return;
    const simNode = byId.get(id);
    if (!simNode) return;
    const pt = screenToGraph(e);
    if (!dragRef.current.moved) {
      const { startX, startY } = dragRef.current;
      if (Math.hypot(pt.x - startX, pt.y - startY) > DRAG_THRESHOLD) {
        dragRef.current.moved = true;
      }
    }
    simNode.fx = pt.x;
    simNode.fy = pt.y;
  }

  function onNodePointerUp(e: React.PointerEvent, node: VizNode) {
    if (!dragRef.current || dragRef.current.id !== node.id) return;
    const simNode = byId.get(node.id);
    const moved = dragRef.current.moved;
    if (simNode && !moved) {
      simNode.fx = null;
      simNode.fy = null;
    }
    dragRef.current = null;
    simRef.current?.alphaTarget(0);
    if (!moved) onFocus(node.id);
  }

  function onBackgroundPointerDown(e: React.PointerEvent) {
    panRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      startTx: view.tx,
      startTy: view.ty,
    };
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  }

  function onBackgroundPointerMove(e: React.PointerEvent) {
    if (!panRef.current) return;
    const { sx, sy } = svgUnitsPerClientPx();
    const dx = (e.clientX - panRef.current.startClientX) * sx;
    const dy = (e.clientY - panRef.current.startClientY) * sy;
    setView({
      tx: panRef.current.startTx + dx,
      ty: panRef.current.startTy + dy,
      k: view.k,
    });
  }

  function onBackgroundPointerUp() {
    panRef.current = null;
  }

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const handler = (e: WheelEvent) => {
      e.preventDefault();
      const rect = svg.getBoundingClientRect();
      const sx = WIDTH / rect.width;
      const sy = HEIGHT / rect.height;
      const cx = (e.clientX - rect.left) * sx;
      const cy = (e.clientY - rect.top) * sy;
      const current = viewRef.current;
      const factor = e.deltaY > 0 ? 0.9 : 1.1;
      const newK = Math.min(4, Math.max(0.3, current.k * factor));
      const actual = newK / current.k;
      setView({
        tx: cx - (cx - current.tx) * actual,
        ty: cy - (cy - current.ty) * actual,
        k: newK,
      });
    };
    svg.addEventListener("wheel", handler, { passive: false });
    return () => svg.removeEventListener("wheel", handler);
  }, []);

  function resetView() {
    setView({ tx: 0, ty: 0, k: 1 });
  }

  return (
    <div className="relative">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full touch-none select-none block"
        style={{ maxHeight: "80vh" }}
        role="img"
        aria-label="Graph visualization"
      >
        <rect
          x={0}
          y={0}
          width={WIDTH}
          height={HEIGHT}
          fill="transparent"
          onPointerDown={onBackgroundPointerDown}
          onPointerMove={onBackgroundPointerMove}
          onPointerUp={onBackgroundPointerUp}
          onPointerCancel={onBackgroundPointerUp}
          style={{ cursor: panRef.current ? "grabbing" : "grab" }}
        />
        <g
          transform={`translate(${view.tx}, ${view.ty}) scale(${view.k})`}
        >
          <g>
            {links.map((l, i) => {
              const s = byId.get(l.source);
              const t = byId.get(l.target);
              if (!s || !t || s.x == null || t.x == null) return null;
              return (
                <line
                  key={i}
                  x1={s.x}
                  y1={s.y!}
                  x2={t.x}
                  y2={t.y!}
                  stroke="currentColor"
                  strokeOpacity={isEdgeDim(l.source, l.target) ? 0.08 : 0.3}
                  strokeWidth={1.2}
                  className="text-gray-400 dark:text-gray-600"
                />
              );
            })}
          </g>
          <g>
            {nodes.map((n) => {
              const sn = byId.get(n.id);
              if (!sn || sn.x == null) return null;
              const dim = isDim(n.id);
              const isCurrent = n.id === currentFocusId;
              const r =
                n.type === "day"
                  ? 7
                  : n.type === "readme"
                    ? 9
                    : n.type === "week"
                      ? 11
                      : 12;
              return (
                <g
                  key={n.id}
                  transform={`translate(${sn.x}, ${sn.y})`}
                  opacity={dim ? 0.25 : 1}
                  onPointerDown={(e) => onNodePointerDown(e, n.id)}
                  onPointerMove={(e) => onNodePointerMove(e, n.id)}
                  onPointerUp={(e) => onNodePointerUp(e, n)}
                  onPointerCancel={(e) => onNodePointerUp(e, n)}
                  onMouseEnter={() => setHovered(n.id)}
                  onMouseLeave={() => setHovered(null)}
                  style={{ cursor: "grab" }}
                >
                  {n.type === "week" ? (
                    <rect
                      x={-r}
                      y={-r}
                      width={r * 2}
                      height={r * 2}
                      rx={3}
                      fill={COLORS[n.type]}
                      stroke={isCurrent ? "#111827" : "white"}
                      strokeWidth={isCurrent ? 3 : 2}
                      className={
                        isCurrent
                          ? "dark:stroke-gray-100"
                          : "dark:stroke-gray-950"
                      }
                    />
                  ) : (
                    <circle
                      r={isCurrent ? r + 3 : r}
                      fill={COLORS[n.type]}
                      stroke={isCurrent ? "#111827" : "white"}
                      strokeWidth={isCurrent ? 3 : 2}
                      className={
                        isCurrent
                          ? "dark:stroke-gray-100"
                          : "dark:stroke-gray-950"
                      }
                    />
                  )}
                  <text
                    x={labelOffsetX(n.type, r)}
                    y={4}
                    textAnchor={labelAnchor(n.type)}
                    fontSize={12}
                    className="fill-gray-900 dark:fill-gray-100 stroke-white dark:stroke-gray-950 select-none pointer-events-none"
                    style={{ paintOrder: "stroke", strokeWidth: 3 }}
                  >
                    {n.label}
                  </text>
                </g>
              );
            })}
          </g>
        </g>
      </svg>
      <button
        type="button"
        onClick={resetView}
        className="absolute top-2 right-2 text-xs px-2 py-1 rounded bg-white/90 dark:bg-gray-900/90 border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-900"
      >
        Reset view
      </button>
    </div>
  );
}

function labelOffsetX(type: VizNodeType, r: number): number {
  if (type === "week") return -(r + 6);
  return r + 6;
}

function labelAnchor(type: VizNodeType): "start" | "end" {
  return type === "week" ? "end" : "start";
}

function Legend({ focused }: { focused: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-4 px-4 py-3 border-t border-gray-200 dark:border-gray-800 text-xs text-gray-600 dark:text-gray-400">
      <LegendDot type="week" label="Week" />
      <LegendDot type="day" label="Day" />
      <LegendDot type="readme" label="Home" />
      <LegendDot type="reference" label="Reference" />
      <LegendDot type="theme" label="Theme" />
      <span className="ml-auto text-gray-500 dark:text-gray-500">
        {focused
          ? "Click a neighbor to step further · breadcrumbs step out"
          : "Drag background to pan · scroll to zoom · drag nodes · click to step in"}
      </span>
    </div>
  );
}

function LegendDot({ type, label }: { type: VizNodeType; label: string }) {
  const isSquare = type === "week";
  return (
    <span className="flex items-center gap-2">
      <span
        className={`inline-block ${isSquare ? "rounded-sm" : "rounded-full"}`}
        style={{ background: COLORS[type], width: 10, height: 10 }}
        aria-hidden
      />
      {label}
    </span>
  );
}
