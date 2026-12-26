import type {
  AnchorSide,
  ArchitectureEdge as EdgeData,
  ArchitectureTheme,
  NodeLayout,
} from "../../lib/architecture/types";

type Point = { x: number; y: number };
type Props = {
  edge: EdgeData;
  layout: Record<string, NodeLayout>;
  theme: ArchitectureTheme;
  markerId: string;
  highlighted?: boolean;
};

function anchor(box: NodeLayout, side: AnchorSide): Point {
  if (side === "left") return { x: box.x, y: box.y + box.height / 2 };
  if (side === "top") return { x: box.x + box.width / 2, y: box.y };
  if (side === "bottom") return { x: box.x + box.width / 2, y: box.y + box.height };
  return { x: box.x + box.width, y: box.y + box.height / 2 };
}

function offset(point: Point, side: AnchorSide, distance: number) {
  const x = side === "left" ? -1 : side === "right" ? 1 : 0;
  const y = side === "top" ? -1 : side === "bottom" ? 1 : 0;
  return { x: point.x + x * distance, y: point.y + y * distance };
}

const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

// A manually routed edge keeps its caption on the longest unobstructed segment.
function route(edge: EdgeData, from: NodeLayout, to: NodeLayout) {
  const fromSide = edge.fromSide || "right";
  const toSide = edge.toSide || "left";
  const start = anchor(from, fromSide);
  const end = anchor(to, toSide);
  if (edge.path?.length) {
    const points = [start, ...edge.path, end];
    let longest = 0;
    let label = midpoint(start, end);
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (distance > longest) {
        label = midpoint(a, b);
        longest = distance;
      }
    }
    return { path: "M" + points.map((p) => [p.x, p.y].join(",")).join(" L"), label };
  }

  const distance = (side: AnchorSide) =>
    Math.max(14, 0.47 * Math.abs(side === "left" || side === "right" ? end.x - start.x : end.y - start.y));
  const c1 = offset(start, fromSide, distance(fromSide));
  const c2 = offset(end, toSide, distance(toSide));
  const path = `M ${start.x} ${start.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${end.x} ${end.y}`;
  // Cubic Bézier point at t = 0.5, including mixed horizontal / vertical ports.
  return {
    path,
    label: {
      x: (start.x + 3 * c1.x + 3 * c2.x + end.x) / 8,
      y: (start.y + 3 * c1.y + 3 * c2.y + end.y) / 8,
    },
  };
}

export default function ArchitectureEdge({ edge, layout, theme, markerId, highlighted }: Props) {
  const from = layout[edge.from],
    to = layout[edge.to];
  if (!from || !to) return null;
  const { path, label } = route(edge, from, to);
  const style = { ...theme.edge?.data, ...theme.edge?.[edge.kind || "data"], ...edge.visual };
  const stroke = highlighted ? theme.node?.default?.selectedStroke : style.stroke;
  return (
    <g className="architecture-edge" data-kind={edge.kind || "data"}>
      <path
        d={path}
        fill="none"
        stroke={stroke || "#8797b1"}
        strokeWidth={(style.width ?? 2) + (highlighted ? 0.8 : 0)}
        strokeDasharray={style.dashArray}
        opacity={style.opacity}
        strokeLinecap="round"
        strokeLinejoin="round"
        markerEnd={`url(#${markerId})`}
      />
      {edge.label && (
        <text
          x={label.x}
          y={label.y - 7}
          fill={highlighted ? stroke : "#55667e"}
          fontSize={12}
          fontWeight={550}
          textAnchor="middle"
          paintOrder="stroke"
          stroke="#fff"
          strokeWidth={5}
          strokeLinejoin="round"
        >
          {edge.label}
        </text>
      )}
    </g>
  );
}
