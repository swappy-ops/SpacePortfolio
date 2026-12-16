import React, { useCallback, useEffect, useRef } from "react";
import type { BoardNode } from "../data/types";
import type { Box, Layout, TreeEdge } from "./layout";

export interface View {
  x: number;
  y: number;
  k: number;
}

interface Props {
  layout: Layout;
  root: BoardNode;
  visible: Set<string>;
  focus: string;
  selected: string | null;
  lens: "all" | "explore" | "getmade";
  view: View;
  smooth: boolean;
  dimIds: Set<string>;
  crossEdges: { d: string; key: string }[];
  onNavigate: (id: string) => void;
  onActivate: (id: string) => void;
  onSelect: (id: string) => void;
  onHover: (id: string | null, sx: number, sy: number) => void;
  onViewChange: (v: View, smooth: boolean) => void;
}

/* ── helpers ──────────────────────────────────────────────────────────── */

function wrapText(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let i = 0;
  while (lines.length < maxLines && i < words.length) {
    let cur = "";
    while (i < words.length) {
      const t = cur ? `${cur} ${words[i]}` : words[i];
      if (t.length > maxChars && cur) break;
      cur = t;
      i++;
    }
    lines.push(cur);
  }
  if (i < words.length && lines.length > 0) {
    const last = lines[lines.length - 1];
    lines[lines.length - 1] = `${last.slice(0, Math.max(1, maxChars - 1)).replace(/\s+$/, "")}…`;
  }
  return lines.length ? lines : [""];
}

const laneOf = (n: BoardNode): "explore" | "getmade" | "shared" =>
  n.lens === "explore" ? "explore" : n.lens === "getmade" ? "getmade" : "shared";

const LANE_VAR: Record<string, string> = {
  explore: "var(--explore)",
  getmade: "var(--made)",
  shared: "var(--shared)",
};

function pickDirection(
  layout: Layout,
  visible: Set<string>,
  fromId: string,
  dx: number,
  dy: number,
): string | null {
  const from = layout.boxes.get(fromId);
  if (!from) return null;
  let best: { id: string; score: number } | null = null;
  for (const id of visible) {
    if (id === fromId) continue;
    const b = layout.boxes.get(id);
    if (!b) continue;
    const vx = b.x - from.x;
    const vy = b.y - from.y;
    const dot = vx * dx + vy * dy;
    if (dot <= 0) continue;
    const cross = Math.abs(vx * dy - vy * dx);
    const dist = Math.hypot(vx, vy);
    if (cross > dist * 0.9) continue;
    const score = dist + cross * 1.6;
    if (!best || score < best.score) best = { id, score };
  }
  return best?.id ?? null;
}

/* ── one box ──────────────────────────────────────────────────────────── */

interface ShapeProps {
  box: Box;
  node: BoardNode;
  focus: string;
  selected: string | null;
  dim: boolean;
  lit: string | null;
  onActivate: (id: string) => void;
  onHover: (id: string | null, sx: number, sy: number) => void;
  onMoveKey: (id: string, dx: number, dy: number) => void;
  onUpKey: (id: string) => void;
}

const BoxShape = React.memo(function BoxShape({
  box,
  node,
  focus,
  selected,
  dim,
  lit,
  onActivate,
  onHover,
  onMoveKey,
  onUpKey,
}: ShapeProps) {
  const { x, y, w, h, dir } = box;
  const lane = laneOf(node);
  const kids = node.children?.length ?? 0;

  const maxChars = Math.max(8, Math.floor((w - 18) / 8.4));
  const lines = wrapText(node.title, maxChars, node.kind === "root" ? 1 : 2);
  const lineH = node.kind === "piece" ? 16 : 18;
  const bottomLeft = [node.badge, node.date].filter(Boolean).join(" · ");
  const bottomRight = kids > 0 ? `${kids}` : "";
  const hasBottom = Boolean(bottomLeft || bottomRight);
  const blockH = lines.length * lineH + (hasBottom ? 15 : 0);
  const startY = -blockH / 2 + 14;
  const bottomMaxChars = Math.max(6, Math.floor((w - 22 - (bottomRight ? 24 : 0)) / 6.2));
  const bottomText =
    bottomLeft.length > bottomMaxChars ? `${bottomLeft.slice(0, bottomMaxChars - 1)}…` : bottomLeft;

  const classes = ["box"];
  if (node.kind === "root") classes.push("root");
  if (node.kind === "piece") classes.push("piece");
  if (node.proposed) classes.push("proposed");
  if (dim) classes.push("dim");
  if (lit) classes.push("lit", `lit-${lit}`);
  if (selected === node.id) classes.push("sel");
  if (focus === node.id) classes.push("focusnode");

  const label = [
    node.title,
    node.date ? `(${node.date})` : "",
    node.badge ? node.badge : "",
    node.peek,
    kids > 0 ? `${kids} items inside` : "",
  ]
    .filter(Boolean)
    .join(". ");

  const onKeyDown = (e: React.KeyboardEvent) => {
    const map: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    if (map[e.key]) {
      e.preventDefault();
      onMoveKey(node.id, map[e.key][0], map[e.key][1]);
      return;
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onActivate(node.id);
    } else if (e.key === "Backspace" || e.key === "Escape") {
      e.preventDefault();
      onUpKey(node.id);
    }
  };

  return (
    <g
      id={`box-${node.id}`}
      className={classes.join(" ").trim()}
      transform={`translate(${x} ${y})`}
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-current={focus === node.id ? "true" : undefined}
      onClick={() => onActivate(node.id)}
      onKeyDown={onKeyDown}
      onPointerEnter={(e) => onHover(node.id, e.clientX, e.clientY)}
      onPointerLeave={() => onHover(null, 0, 0)}
    >
      <title>{label}</title>
      <rect className="plate" x={-w / 2} y={-h / 2} width={w} height={h} rx={4} />
      <rect
        className="accent"
        x={-w / 2 + 1.5}
        y={-h / 2 + 1.5}
        width={3.5}
        height={h - 3}
        rx={1.75}
        fill={LANE_VAR[lane]}
        opacity={dim ? 0.3 : 1}
      />
      {lines.map((ln, i) => (
        <text
          key={i}
          className="t"
          x={0}
          y={startY + i * lineH}
          textAnchor="middle"
          fontSize={node.kind === "root" ? 23 : node.kind === "piece" ? 14.5 : 17}
        >
          {ln}
        </text>
      ))}
      {hasBottom && (
        <>
          {bottomText && (
            <text
              className="badge"
              x={-w / 2 + 10}
              y={startY + lines.length * lineH - 3}
              textAnchor="start"
            >
              {bottomText}
            </text>
          )}
          {bottomRight && (
            <text
              className="count"
              x={w / 2 - 10}
              y={startY + lines.length * lineH - 3}
              textAnchor="end"
            >
              {bottomRight}
            </text>
          )}
        </>
      )}
      {kids > 0 && (
        <circle
          className="knob"
          cx={dir.dx === -1 ? -w / 2 : dir.dx === 1 ? w / 2 : 0}
          cy={dir.dy === -1 ? -h / 2 : h / 2}
          r={3.4}
          opacity={0.7}
        />
      )}
    </g>
  );
});

/* ── board ────────────────────────────────────────────────────────────── */

export default function Board({
  layout,
  root,
  visible,
  focus,
  selected,
  lens,
  view,
  smooth,
  dimIds,
  crossEdges,
  onNavigate,
  onActivate,
  onSelect,
  onHover,
  onViewChange,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const panStart = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);
  const pinch = useRef<{ dist: number; cx: number; cy: number } | null>(null);
  const moved = useRef(false);
  const viewRef = useRef(view);
  viewRef.current = view;

  const clampK = (k: number) => Math.min(3, Math.max(0.14, k));

  /* pan + pinch */
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved.current = false;
    if (pointers.current.size === 1) {
      panStart.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
    } else if (pointers.current.size >= 2) {
      panStart.current = null;
      const [a, b] = [...pointers.current.values()];
      pinch.current = {
        dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        cx: (a.x + b.x) / 2,
        cy: (a.y + b.y) / 2,
      };
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;

    if (pointers.current.size >= 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const cx = (a.x + b.x) / 2;
      const cy = (a.y + b.y) / 2;
      const anchorX = pinch.current.cx - rect.left;
      const anchorY = pinch.current.cy - rect.top;
      const k = clampK(view.k * (dist / pinch.current.dist));
      const wx = (anchorX - view.x) / view.k;
      const wy = (anchorY - view.y) / view.k;
      onViewChange(
        {
          k,
          x: cx - rect.left - wx * k + (cx - pinch.current.cx),
          y: cy - rect.top - wy * k + (cy - pinch.current.cy),
        },
        false,
      );
      pinch.current = { dist, cx, cy };
      moved.current = true;
      return;
    }

    if (panStart.current) {
      const dx = e.clientX - panStart.current.x;
      const dy = e.clientY - panStart.current.y;
      if (!moved.current && Math.hypot(dx, dy) > 4) moved.current = true;
      if (moved.current) {
        onViewChange({ ...view, x: panStart.current.vx + dx, y: panStart.current.vy + dy }, false);
      }
    }
  };

  const endPointer = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (pointers.current.size === 1) {
      const only = [...pointers.current.values()][0];
      panStart.current = { x: only.x, y: only.y, vx: view.x, vy: view.y };
    } else if (pointers.current.size === 0) {
      panStart.current = null;
      const t = window.setTimeout(() => {
        moved.current = false;
        window.clearTimeout(t);
      }, 30);
    }
  };

  /* wheel zoom, anchored at cursor */
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const v = viewRef.current;
      const rect = el.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const factor = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.03 : 0.0016));
      const k = clampK(v.k * factor);
      const wx = (px - v.x) / v.k;
      const wy = (py - v.y) / v.k;
      onViewChange({ k, x: px - wx * k, y: py - wy * k }, false);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [onViewChange]);

  const edges = layout.edges;
  const nodeIndex = layout.nodeIndex;

  const edgeClass = (e: TreeEdge): string => {
    const b = nodeIndex.get(e.to);
    if (!b) return "edge";
    const cls = ["edge"];
    if (focus === e.from || focus === e.to) cls.push("on");
    if (lens !== "all") {
      const lane = laneOf(b);
      if (lane === lens || lane === "shared") cls.push(`lit-${lane}`);
      else cls.push("dim");
    }
    if (dimIds.has(e.from) || dimIds.has(e.to)) cls.push("dim");
    return cls.join(" ");
  };

  const handleActivate = useCallback(
    (id: string) => {
      if (moved.current) return;
      onActivate(id);
    },
    [onActivate],
  );

  const handleMoveKey = useCallback(
    (id: string, dx: number, dy: number) => {
      const next = pickDirection(layout, visible, id, dx, dy);
      if (!next) return;
      onSelect(next);
      document.getElementById(`box-${next}`)?.focus();
    },
    [layout, visible, onSelect],
  );

  const handleUpKey = useCallback(
    (id: string) => {
      const parent = layout.parents.get(id);
      if (!parent) return;
      onSelect(parent);
      onNavigate(parent);
      document.getElementById(`box-${parent}`)?.focus();
    },
    [layout, onSelect, onNavigate],
  );

  const onBackgroundClick = (e: React.MouseEvent) => {
    if (moved.current) return;
    const target = e.target as SVGElement;
    if (target.getAttribute?.("data-bg") === "1") onSelect("");
  };

  return (
    <svg
      ref={svgRef}
      className="board"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
      onClick={onBackgroundClick}
      aria-label={`Board: ${root.title}`}
      role="application"
    >
      <rect data-bg="1" x={-60000} y={-60000} width={120000} height={120000} fill="transparent" />
      <g
        className={`world${smooth ? " smooth" : ""}`}
        style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}
      >
        <g>
          {edges.map((e) =>
            visible.has(e.from) && visible.has(e.to) ? (
              <path key={`${e.from}>${e.to}`} className={edgeClass(e)} d={e.d} />
            ) : null,
          )}
        </g>
        <g>
          {crossEdges.map((c) => (
            <path key={c.key} className="xedge" d={c.d} />
          ))}
        </g>
        <g>
          {[...visible].map((id) => {
            const box = layout.boxes.get(id);
            const node = nodeIndex.get(id);
            if (!box || !node) return null;
            return (
              <BoxShape
                key={id}
                box={box}
                node={node}
                focus={focus}
                selected={selected}
                dim={dimIds.has(id)}
                lit={lens !== "all" && (node.lens === lens || node.lens === "shared") ? node.lens : null}
                onActivate={handleActivate}
                onHover={onHover}
                onMoveKey={handleMoveKey}
                onUpKey={handleUpKey}
              />
            );
          })}
        </g>
      </g>
    </svg>
  );
}
