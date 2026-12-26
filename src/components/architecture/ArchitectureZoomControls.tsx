"use client";

import { ChevronDown, Minus, Plus, Scan } from "lucide-react";
import styles from "./ArchitectureCanvas.module.css";

type Props = { controller: ArchitectureViewportController | null; zoom: number };
const presets = [0.6, 0.8, 1, 1.2, 1.6, 2];

export default function ArchitectureZoomControls({ controller, zoom }: Props) {
  return (
    <div className={styles.zoom} role="group" aria-label="缩放画布">
      <button
        type="button"
        aria-label="缩小"
        disabled={!controller || zoom <= 0.01}
        onClick={() => controller?.zoomTo(zoom - 0.12)}
      >
        <Minus size={17} />
      </button>
      <label className={styles.select}>
        {Math.round(zoom * 100)}% <ChevronDown size={13} />
        <select
          aria-label="缩放比例"
          disabled={!controller}
          value=""
          onChange={(event) => controller?.zoomTo(Number(event.target.value))}
        >
          <option value="" disabled>
            {Math.round(zoom * 100)}%
          </option>
          {presets.map((value) => (
            <option key={value} value={value}>
              {Math.round(value * 100)}%
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        aria-label="放大"
        disabled={!controller || zoom >= 2.2}
        onClick={() => controller?.zoomTo(zoom + 0.12)}
      >
        <Plus size={17} />
      </button>
      <button type="button" aria-label="适屏" title="适屏 (F)" onClick={() => controller?.fit()}>
        <Scan size={16} />
        <span>适屏</span>
      </button>
    </div>
  );
}
