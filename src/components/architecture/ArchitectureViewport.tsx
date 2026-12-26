"use client";

import { useEffect, useRef } from "react";
import styles from "./ArchitectureViewport.module.css";

type Props = {
  width: number;
  height: number;
  label: string;
  onControllerReady: (controller: ArchitectureViewportController | null) => void;
  onZoomChange: (zoom: number) => void;
  onFitChange: (fitted: boolean) => void;
  onCanvasClick: () => void;
  children: React.ReactNode;
};

export default function ArchitectureViewport({
  width,
  height,
  label,
  onControllerReady,
  onZoomChange,
  onFitChange,
  onCanvasClick,
  children,
}: Props) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<SVGSVGElement>(null);
  const controllerRef = useRef<ArchitectureViewportController | null>(null);

  useEffect(() => {
    const viewport = viewportRef.current,
      canvas = canvasRef.current;
    if (!viewport || !canvas) return;
    const mount = () => {
      if (!window.ArchitectureViewport || controllerRef.current) return;
      const controller = window.ArchitectureViewport.create({
        viewport,
        canvas,
        minZoom: 0.01,
        onFitChange,
        maxZoom: 2.2,
        fitOnMount: true,
        // A drag may begin on a card; consumeClickSuppression distinguishes it from a tap.
        interactiveSelector: "[data-no-pan], button, input, a",
        getCanvasSize: () => ({ width, height }),
        getView: () => view,
        setView: (next) => {
          view = next;
        },
        onZoomChange: (next) => onZoomChange(next.zoom),
      });
      controllerRef.current = controller;
      onControllerReady(controller);
      // Phones start with the full map. Selecting a node switches to reading scale.
      if (view.zoom < 0.6 && !window.matchMedia("(max-width: 700px)").matches) {
        const zoom = 0.8;
        controller.zoomTo(zoom, true);
        controller.panBy(0, Math.max(0, (viewport.clientHeight - height * zoom) / 2));
      }
      onZoomChange(view.zoom);
    };
    let view = { zoom: 1, panX: 0, panY: 0 };
    mount();
    window.addEventListener("architecture-viewport-ready", mount);
    return () => {
      window.removeEventListener("architecture-viewport-ready", mount);
      controllerRef.current?.destroy();
      controllerRef.current = null;
      onControllerReady(null);
    };
  }, [width, height, onControllerReady, onZoomChange, onFitChange]);

  return (
    <div
      ref={viewportRef}
      className={styles.viewport}
      tabIndex={0}
      role="region"
      aria-label={label}
      onClick={() => {
        if (!controllerRef.current?.consumeClickSuppression()) onCanvasClick();
      }}
      onFocus={(event) => {
        if (event.target === event.currentTarget) return;
        const node = event.target.getBoundingClientRect(),
          bounds = event.currentTarget.getBoundingClientRect();
        if (
          node.left < bounds.left ||
          node.right > bounds.right ||
          node.top < bounds.top ||
          node.bottom > bounds.bottom
        ) {
          controllerRef.current?.panBy(
            bounds.x + (bounds.width - node.width) / 2 - node.x,
            bounds.y + (bounds.height - node.height) / 2 - node.y,
          );
        }
      }}
    >
      <svg
        ref={canvasRef}
        className={styles.canvas}
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        role="group"
        aria-label={label}
      >
        {children}
      </svg>
    </div>
  );
}
