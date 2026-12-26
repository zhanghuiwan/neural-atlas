"use client";

import { ChevronDown, ListTree } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ArchitectureGraph } from "../../lib/architecture/types";
import { DEFAULT_ARCHITECTURE_THEME } from "../../lib/architecture/theme";
import ArchitectureViewport from "./ArchitectureViewport";
import ArchitectureNodeCard from "./ArchitectureNodeCard";
import ArchitectureEdge from "./ArchitectureEdge";
import ArchitectureLegend from "./ArchitectureLegend";
import ArchitectureZoomControls from "./ArchitectureZoomControls";
import ArchitectureInspector from "./ArchitectureInspector";
import styles from "./ArchitectureCanvas.module.css";

type Mode = keyof ArchitectureGraph["views"];

export default function ArchitectureCanvas({ graph }: { graph: ArchitectureGraph }) {
  const [mode, setMode] = useState<Mode>("inference");
  const [selected, setSelected] = useState("");
  const [hovered, setHovered] = useState("");
  const [drawerLeft, setDrawerLeft] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [controller, setController] = useState<ArchitectureViewportController | null>(null);
  const trigger = useRef<SVGGElement | HTMLSelectElement | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const view = graph.views[mode];
  const theme = graph.theme || DEFAULT_ARCHITECTURE_THEME;
  const nodes = graph.nodes.filter((node) => view.nodeIds.includes(node.id));
  const edges = graph.edges.filter((edge) => view.edgeIds.includes(edge.id));
  const active = nodes.find((node) => node.id === selected);
  const highlighted = hovered || active?.id;
  const markerId = `arrow-${graph.id.replace(/[^a-zA-Z0-9_-]/g, "-")}`;

  useEffect(() => {
    function restore() {
      const params = new URLSearchParams(window.location.search);
      const next = graph.showModeSwitch && params.get("mode") === "training" ? "training" : "inference";
      const node = params.get("node") || "";
      setMode(next);
      setSelected(graph.views[next].nodeIds.includes(node) ? node : "");
      setDrawerLeft(false);
    }
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [graph]);

  const update = useCallback((mode: Mode, node = "") => {
    setMode(mode);
    setSelected(node);
    setHovered("");
    const url = new URL(window.location.href);
    if (mode === "training") url.searchParams.set("mode", mode);
    else url.searchParams.delete("mode");
    if (node) url.searchParams.set("node", node);
    else url.searchParams.delete("node");
    window.history.replaceState(null, "", url);
  }, []);

  const close = useCallback(() => {
    update(mode);
    trigger.current?.focus({ preventScroll: true });
  }, [mode, update]);

  // A direct URL or the node picker can select a card outside a zoomed viewport.
  useEffect(() => {
    const element = stage.current?.querySelector<SVGGElement>('[data-node][aria-expanded="true"]');
    if (!controller || !element || !stage.current) return;
    const bounds = stage.current.getBoundingClientRect();
    const card = element.getBoundingClientRect();
    if (
      card.left < bounds.left ||
      card.right > bounds.right ||
      card.top < bounds.top ||
      card.bottom > bounds.bottom
    ) {
      setDrawerLeft(false);
      const width = window.matchMedia("(max-width: 700px)").matches
        ? bounds.width
        : bounds.width - Math.min(442, bounds.width / 2);
      controller.panBy(
        bounds.x + (width - card.width) / 2 - card.x,
        bounds.y + (bounds.height - card.height) / 2 - card.y,
      );
    } else {
      setDrawerLeft(card.right > bounds.right - Math.min(442, bounds.width / 2));
    }
  }, [selected, controller]);

  function open(id: string, element: SVGGElement | HTMLSelectElement) {
    trigger.current = element;
    update(mode, id);
  }

  return (
    <section className={styles.panel} style={{ borderColor: theme.canvas?.border }}>
      <div className={styles.toolbar}>
        {graph.showModeSwitch && (
          <div className={styles.mode} role="group" aria-label="架构视图">
            {(["inference", "training"] as const).map((value) => (
              <button key={value} type="button" aria-pressed={mode === value} onClick={() => update(value)}>
                {graph.views[value].label}
              </button>
            ))}
          </div>
        )}
        <label className={styles.select}>
          <ListTree size={16} />
          查看节点
          <ChevronDown size={14} />
          <select
            aria-label="查看节点详情"
            value={selected}
            onChange={(event) => open(event.target.value, event.currentTarget)}
          >
            <option value="" disabled>
              选择节点
            </option>
            {nodes.map((node) => (
              <option key={node.id} value={node.id}>
                {node.title}
              </option>
            ))}
          </select>
        </label>
        <span className={styles.hint}>拖动画布平移，滚轮缩放，点击节点查看详情</span>
        <ArchitectureZoomControls controller={controller} zoom={zoom} />
      </div>
      <div className={styles.stage} ref={stage}>
        <ArchitectureViewport
          key={mode}
          width={view.canvas.width}
          height={view.canvas.height}
          label={`${graph.name} · ${view.label}`}
          onControllerReady={setController}
          onZoomChange={setZoom}
          onCanvasClick={() => {
            if (active) close();
          }}
        >
          <defs>
            <marker id={markerId} markerWidth="6" markerHeight="6" refX="5.6" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 L1.4,3 Z" fill="context-stroke" />
            </marker>
          </defs>
          <rect
            width={view.canvas.width}
            height={view.canvas.height}
            fill={theme.canvas?.background || "transparent"}
            pointerEvents="none"
          />
          <g>
            {edges.map((edge) => (
              <ArchitectureEdge
                key={edge.id}
                edge={edge}
                layout={graph.layout}
                theme={theme}
                markerId={markerId}
                highlighted={edge.from === highlighted || edge.to === highlighted}
              />
            ))}
          </g>
          <g>
            {nodes.map((node) => (
              <ArchitectureNodeCard
                key={node.id}
                node={node}
                layout={graph.layout[node.id]}
                theme={theme}
                selected={active?.id === node.id}
                onSelect={open}
                onHover={setHovered}
                shouldIgnoreClick={() => !!controller?.consumeClickSuppression()}
              />
            ))}
          </g>
        </ArchitectureViewport>
        {active && <ArchitectureInspector key={active.id} node={active} left={drawerLeft} onClose={close} />}
      </div>
      <ArchitectureLegend theme={theme} nodes={nodes} />
    </section>
  );
}
