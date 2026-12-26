import { Layers } from "lucide-react";
import type { ArchitectureNode, ArchitectureTheme, NodeLayout } from "../../lib/architecture/types";
import styles from "./ArchitectureCanvas.module.css";

type Props = {
  node: ArchitectureNode;
  layout: NodeLayout;
  theme: ArchitectureTheme;
  selected: boolean;
  expanded?: boolean;
  connected?: boolean;
  onSelect: (id: string, element: SVGGElement) => void;
  onHover: (id: string) => void;
  shouldIgnoreClick: () => boolean;
};

// Only constrain lines that would run past the card, including Chinese labels.
function fit(text: string, size: number, limit: number) {
  const ems = Array.from(text).reduce(
    (width, char) =>
      width +
      (char.charCodeAt(0) > 0x2e80 ? 1 : /[iIl .,|]/.test(char) ? 0.31 : /[A-ZMW]/.test(char) ? 0.72 : 0.58),
    0,
  );
  return ems * size > limit ? limit : undefined;
}

export default function ArchitectureNodeCard({
  node,
  layout,
  theme,
  selected,
  expanded,
  connected,
  onSelect,
  onHover,
  shouldIgnoreClick,
}: Props) {
  const visual = { ...theme.node?.default, ...theme.node?.kinds?.[node.kind], ...node.visual };
  const { x, y, width, height } = layout;
  const radius =
    visual.shape === "rectangle" ? 0 : visual.shape === "pill" ? height / 2 : (visual.radius ?? 10);
  const output = node.outputs?.[0]?.shape.join(" × ");
  const stroke = selected || connected ? visual.selectedStroke : visual.stroke;
  const repeats = node.repeat?.match(/^(\d+) (identical|decoder)/i)?.[1];
  const badge = visual.badge ?? (repeats ? `×${repeats}` : "");
  const stacked = visual.variant === "stacked" || !!repeats;
  const titleWidth = width - 28 - (node.explore ? 22 : 0);
  const badgeWidth = badge ? Math.min(66, badge.length * 8 + 10) : 0;

  return (
    <g
      className={styles.node}
      data-kind={node.kind}
      data-node={node.id}
      transform={`translate(${x} ${y})`}
      role="button"
      tabIndex={0}
      onMouseEnter={() => onHover(node.id)}
      onMouseLeave={() => onHover("")}
      aria-label={`${node.title}，查看节点详情${node.explore ? "和内部结构" : ""}`}
      aria-expanded={!!expanded}
      aria-pressed={selected}
      data-connected={connected || undefined}
      onClick={(event) => {
        event.stopPropagation();
        if (!shouldIgnoreClick()) onSelect(node.id, event.currentTarget);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect(node.id, event.currentTarget);
        }
      }}
    >
      {stacked &&
        [6, 3].map((offset) => (
          <rect
            key={offset}
            x={offset}
            y={offset}
            width={width}
            height={height}
            rx={radius}
            fill={visual.fill}
            stroke={stroke}
            strokeOpacity={0.65}
          />
        ))}
      <rect
        className={styles.outline}
        width={width}
        height={height}
        rx={radius}
        fill={visual.fill}
        stroke={stroke}
        strokeWidth={selected ? 3.5 : connected ? 2 : 1.5}
        strokeDasharray={connected && !selected ? "6 3" : undefined}
      />
      <text
        x={14}
        y={25}
        fill={visual.textColor}
        fontSize={16}
        fontWeight={700}
        textLength={fit(node.title, 16, titleWidth)}
        lengthAdjust="spacingAndGlyphs"
      >
        {node.title}
      </text>
      {node.explore && <Layers x={width - 31} y={11} width={17} height={17} stroke={visual.selectedStroke} />}
      {node.subtitle && (
        <text
          x={14}
          y={height / 2 + 5}
          fill={visual.mutedTextColor}
          fontSize={13.5}
          textLength={fit(node.subtitle, 13.5, width - 28)}
          lengthAdjust="spacingAndGlyphs"
        >
          {node.subtitle}
        </text>
      )}
      {visual.showOutput !== false && output && (
        <text
          x={14}
          y={height - 13}
          fill={visual.accent}
          fontSize={13}
          fontWeight={580}
          fontFamily="ui-monospace, SFMono-Regular, Consolas, monospace"
          textLength={output.length * 8.1 > width - 28 - badgeWidth ? width - 28 - badgeWidth : undefined}
          lengthAdjust="spacingAndGlyphs"
        >
          {output}
        </text>
      )}
      {badge && (
        <text
          x={width - 14}
          y={height - 13}
          fill={visual.accent}
          fontSize={12}
          fontWeight={700}
          textAnchor="end"
          textLength={fit(badge, 12, badgeWidth)}
          lengthAdjust="spacingAndGlyphs"
        >
          {badge}
        </text>
      )}
    </g>
  );
}
