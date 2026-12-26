"use client";

import { ChevronDown, ListTree, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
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

// Keep query handling inside a small boundary so static pages still render their diagram.
function QuerySelection({ restore }: { restore: (mode: string | null, node: string) => void }) {
  const params = useSearchParams();
  const mode = params.get("mode");
  const node = params.get("node") || "";
  useEffect(() => restore(mode, node), [mode, node, restore]);
  return null;
}

export default function ArchitectureCanvas({ graph }: { graph: ArchitectureGraph }) {
  const [mode, setMode] = useState<Mode>("inference");
  const [selected, setSelected] = useState("");
  const [hovered, setHovered] = useState("");
  const [details, setDetails] = useState(false);
  const [fitted, setFitted] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [controller, setController] = useState<ArchitectureViewportController | null>(null);
  const trigger = useRef<SVGGElement | HTMLSelectElement | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const view = graph.views[mode];
  const theme = graph.theme || DEFAULT_ARCHITECTURE_THEME;
  const nodes = graph.nodes.filter((node) => view.nodeIds.includes(node.id));
  const edges = graph.edges.filter((edge) => view.edgeIds.includes(edge.id));
  const active = nodes.find((node) => node.id === selected);
  const highlighted = active?.id || hovered;
  const connected = new Set<string>();
  for (const edge of edges) {
    if (edge.from === highlighted) connected.add(edge.to);
    if (edge.to === highlighted) connected.add(edge.from);
  }
  const markerId = `arrow-${graph.id.replace(/[^a-zA-Z0-9_-]/g, "-")}`;

  const restore = useCallback(
    (requestedMode: string | null, requestedNode: string) => {
      const next = graph.showModeSwitch && requestedMode === "training" ? "training" : "inference";
      const node = graph.views[next].nodeIds.includes(requestedNode) ? requestedNode : "";
      setMode(next);
      setSelected(node);
      setDetails(!!node);
      setHovered("");
    },
    [graph],
  );

  const update = useCallback((mode: Mode, node = "") => {
    setMode(mode);
    setSelected(node);
    setDetails(!!node);
    setHovered("");
    const url = new URL(window.location.href);
    if (mode === "training") url.searchParams.set("mode", mode);
    else url.searchParams.delete("mode");
    if (node) url.searchParams.set("node", node);
    else url.searchParams.delete("node");
    window.history.replaceState(null, "", url);
  }, []);

  const close = useCallback(() => {
    setDetails(false);
    trigger.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!active || !details || !controller || !stage.current) return;
    controller.focusBox(graph.layout[active.id]);
    stage.current.scrollIntoView({ block: "nearest" });
  }, [active, details, graph, controller]);

  function read() {
    const node = active ?? nodes[0];
    if (node) controller?.focusBox(graph.layout[node.id]);
  }

  function open(id: string, element: SVGGElement | HTMLSelectElement) {
    if (id === selected && details) read();
    trigger.current = element;
    update(mode, id);
  }

  return (
    <section className={styles.panel} style={{ borderColor: theme.canvas?.border }}>
      <Suspense fallback={null}>
        <QuerySelection restore={restore} />
      </Suspense>
      <div className={styles.toolbar}>
        {graph.showModeSwitch && (
          <div className={styles.mode} role="group" aria-label="架构视图">
            {(["inference", "training"] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={mode === value}
                onClick={() => value !== mode && update(value)}
              >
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
            value={details ? selected : ""}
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
        {active && (
          <button
            type="button"
            className={styles.clear}
            aria-label="取消选中"
            title="取消选中"
            onClick={() => update(mode)}
          >
            <X size={16} />
            <span>取消选中</span>
          </button>
        )}
        <span className={styles.hint}>拖动画布平移，滚轮缩放，点击节点查看详情</span>
        <div className={styles.scale} role="group" aria-label="画布视图">
          <button type="button" aria-pressed={fitted} onClick={() => controller?.fit()}>
            全图
          </button>
          <button type="button" aria-pressed={!fitted} onClick={read}>
            阅读
          </button>
        </div>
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
          onFitChange={setFitted}
          onCanvasClick={() => {
            if (details) close();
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
                expanded={details && active?.id === node.id}
                connected={connected.has(node.id)}
                onSelect={open}
                onHover={setHovered}
                shouldIgnoreClick={() => !!controller?.consumeClickSuppression()}
              />
            ))}
          </g>
        </ArchitectureViewport>
        {active && details && <ArchitectureInspector key={active.id} node={active} onClose={close} />}
      </div>
      <ArchitectureLegend theme={theme} nodes={nodes} />
    </section>
  );
}
