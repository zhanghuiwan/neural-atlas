"use client";

import { useCallback, useEffect, useState } from "react";
import SheetHandle from "../architecture/SheetHandle";
import Script from "next/script";
import { ArrowLeftRight, BookOpen, RotateCcw } from "lucide-react";
import { basePath } from "../../lib/site";
import ArchitectureCanvas from "../architecture/ArchitectureCanvas";
import { createYoloGraph, type YoloSnapshot } from "../../lib/architecture/models/yolo";
import type { ArchitectureGraph } from "../../lib/architecture/types";
import "./diagram.css";
import "./viewer.css";

export default function YoloViewer({ links }: { links: Record<string, string> }) {
  const [sheet, setSheet] = useState(50);
  const [versionsReady, setVersionsReady] = useState(false);
  const [failed, setFailed] = useState(false);

  const [graph, setGraph] = useState<ArchitectureGraph>();
  const [detailed, setDetailed] = useState(false);
  const mount = useCallback(() => {
    if (!window.ArchitectureViewport) return;
    window.YoloArchitectureApp?.mount((snapshot: YoloSnapshot, layers: boolean) => {
      setDetailed(layers);
      setGraph(layers ? undefined : createYoloGraph(snapshot));
    });
  }, []);

  useEffect(() => {
    if (window.ArchitectureViewport) mount();
    window.addEventListener("architecture-viewport-ready", mount);
    return () => {
      window.removeEventListener("architecture-viewport-ready", mount);
      window.YoloArchitectureApp?.unmount();
    };
  }, [mount]);

  return (
    <div
      className="yolo"
      data-layers={detailed}
      data-links={JSON.stringify(
        Object.fromEntries(Object.entries(links).map(([layer, href]) => [layer, basePath + href])),
      )}
    >
      {failed && (
        <p role="alert">
          未能加载 YOLO 图谱。<button onClick={() => location.reload()}>重新加载</button>
        </p>
      )}
      <div className="control-cluster">
        <div className="yolo-modes" role="group" aria-label="图谱层级">
          <button data-view="overview" aria-pressed={!detailed}>
            结构总览
          </button>
          <button data-view="layers" aria-pressed={detailed}>
            逐层展开
          </button>
        </div>
        <div
          className="language-switch"
          id="languageSwitch"
          aria-label="选择界面语言"
          data-i18n-aria="language.switchLabel"
        />
        <div
          className="version-switch"
          id="versionSwitch"
          aria-label="选择 YOLO 版本"
          data-i18n-aria="shell.versionSwitchAria"
        />
        <div
          className="model-switch"
          id="modelSwitch"
          aria-label="选择模型规模"
          data-i18n-aria="shell.modelSwitchAria"
        />
        <div className="yolo-actions">
          <button id="compareTrigger" className="reference-trigger" type="button">
            <ArrowLeftRight size={15} /> <span data-i18n="compare.button">版本对比</span>
          </button>
          <button id="referenceTrigger" className="reference-trigger" type="button">
            <BookOpen size={15} /> <span data-i18n="reference.button">知识库</span>
          </button>
        </div>
      </div>
      {graph && <ArchitectureCanvas key={graph.name} graph={graph} />}
      {!graph && !detailed && !failed && (
        <div className="loading-graph" role="status">
          正在加载网络结构…
        </div>
      )}

      <section className="workspace" hidden={!detailed}>
        <div className="diagram-panel">
          <div className="diagram-toolbar">
            <select id="layerSelect" aria-label="查看节点详情" />
            <div className="legend" aria-label="图例" data-i18n-aria="shell.legendAria">
              <span>
                <i className="legend-dot backbone" />
                <span data-i18n="legend.backbone">Backbone</span>
              </span>
              <span>
                <i className="legend-dot neck" />
                <span data-i18n="legend.neck">Neck / PAN-FPN</span>
              </span>
              <span>
                <i className="legend-dot detect" />
                <span data-i18n="legend.detect">Detect</span>
              </span>
              <span>
                <i className="legend-dot inner" />
                <span data-i18n="legend.detail">详情面板</span>
              </span>
              <span>
                <i className="legend-line" />
                <span data-i18n="legend.skip">跨层拼接</span>
              </span>
              <span>
                <i className="legend-stack" aria-hidden="true" />
                <span data-i18n="legend.repeat">×N 模块重复堆叠</span>
              </span>
            </div>
            <div className="toolbar-actions">
              <div className="zoom-tools" aria-label="缩放画布" data-i18n-aria="zoom.toolsAria">
                <button className="icon-button" id="zoomOut" type="button" aria-label="缩小">
                  −
                </button>
                <input
                  id="zoomRange"
                  type="range"
                  min="1"
                  max="220"
                  defaultValue={45}
                  aria-label="缩放比例"
                />
                <button className="icon-button" id="zoomIn" type="button" aria-label="放大">
                  +
                </button>
                <div className="zoom-presets" id="zoomPresets">
                  <button className="preset-button" type="button" data-zoom="0.6">
                    60%
                  </button>
                  <button className="preset-button" type="button" data-zoom="1">
                    100%
                  </button>
                  <button className="preset-button" type="button" data-zoom="1.6">
                    160%
                  </button>
                  <button className="preset-button" id="zoomFit" type="button">
                    适屏
                  </button>
                </div>
                <button className="icon-button" id="zoomReset" type="button" aria-label="恢复初始视图">
                  <RotateCcw size={15} />
                </button>
              </div>
              <span className="zoom-readout" id="zoomReadout">
                45%
              </span>
            </div>
          </div>
          <div className="diagram-scroll" id="diagramScroll" tabIndex={0}>
            <svg id="diagram" role="group" aria-labelledby="diagramTitle diagramDesc" />
          </div>
        </div>

        <aside
          className="detail-panel"
          style={{ "--layer-height": sheet + "dvh" } as React.CSSProperties}
          aria-live="polite"
          aria-hidden="true"
          inert={true}
        >
          <div className="detail-head">
            <SheetHandle height={sheet} setHeight={setSheet} fixed className="layer-handle" />
            <div className="detail-title-area">
              <p className="panel-kicker" id="detailSection" data-i18n="detail.kicker">
                模块详情
              </p>
              <h2 id="detailTitle" tabIndex={-1} data-i18n="detail.emptyTitle">
                点击图中的模块
              </h2>
            </div>
            <button className="detail-close" type="button" aria-label="关闭">
              ×
            </button>
          </div>
          <div id="detailBody" className="detail-body" />
        </aside>
      </section>

      <div
        id="referenceModal"
        className="reference-modal"
        aria-hidden="true"
        inert={true}
        role="dialog"
        aria-labelledby="referenceTitle"
      >
        <div className="reference-modal-card">
          <div className="reference-modal-head">
            <div>
              <h2 id="referenceTitle" data-i18n="reference.title">
                知识库 · YAML 计算方式与术语
              </h2>
              <p data-i18n="reference.description">通用公式、缩放规则表、参数词汇表与 Shape 约定。</p>
            </div>
            <button className="reference-close" type="button" aria-label="关闭">
              ×
            </button>
          </div>
          <div id="referenceBody" className="reference-body" />
        </div>
      </div>

      <div
        id="compareModal"
        className="reference-modal"
        aria-hidden="true"
        inert={true}
        role="dialog"
        aria-labelledby="compareTitle"
        aria-describedby="compareSelection compareScope"
      >
        <div className="reference-modal-card">
          <div className="reference-modal-head">
            <div>
              <h2 id="compareTitle" data-i18n="compare.title">
                版本对比
              </h2>
              <p className="compare-context">
                <span id="compareSelection" />
                <strong id="compareScope" data-i18n="compare.description" />
              </p>
            </div>
            <button
              className="reference-close"
              type="button"
              aria-label="关闭"
              data-i18n-aria="compare.closeAria"
            >
              ×
            </button>
          </div>
          <div id="compareBody" className="reference-body" />
        </div>
      </div>

      <Script
        id="yolo-versions"
        src={basePath + "/yolo11-arch/versions.js?v=1.1.0"}
        onReady={() => setVersionsReady(true)}
        onError={() => setFailed(true)}
      />
      {versionsReady && (
        <Script
          id="yolo-app"
          src={basePath + "/yolo11-arch/app.js?v=1.1.0-2"}
          onReady={mount}
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}
