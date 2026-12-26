"use client";

import { ArrowRight, ArrowUpRight, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import SheetHandle from "./SheetHandle";
import { getEntry } from "../../lib/catalog";
import type { ArchitectureNode } from "../../lib/architecture/types";
import styles from "./ArchitectureInspector.module.css";

const labels: Record<ArchitectureNode["kind"], string> = {
  input: "输入",
  preprocess: "预处理",
  backbone: "骨干网络",
  projection: "特征投影",
  operator: "运算",
  position: "位置编码",
  transformer: "Transformer",
  embedding: "嵌入",
  head: "预测头",
  output: "输出",
  training: "训练",
  loss: "损失",
};

type Item = { name: string; value: string } | { name: string; shape: Array<string | number> };

function Rows({ title, items }: { title: string; items?: Item[] }) {
  if (!items?.length) return null;
  return (
    <section>
      <h3>{title}</h3>
      <dl className={styles.rows}>
        {items.map((item) => (
          <div key={item.name}>
            <dt>{item.name}</dt>
            <dd>
              <code>{"shape" in item ? item.shape.join(" × ") : item.value}</code>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

type Props = { node: ArchitectureNode; onClose: () => void };

export default function ArchitectureInspector({ node, onClose }: Props) {
  const [height, setHeight] = useState(50);

  const closeButton = useRef<HTMLButtonElement>(null);
  const target = node.explore ? getEntry(node.explore) : undefined;

  useEffect(() => {
    closeButton.current?.focus({ preventScroll: true });
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [onClose]);

  return (
    <aside
      className={styles.inspector}
      style={{ "--sheet-height": height + "%" } as React.CSSProperties}
      aria-label={`${node.title} 节点详情`}
    >
      <header>
        <SheetHandle height={height} setHeight={setHeight} className={styles.handle} />
        <div>
          <span>{labels[node.kind]}</span>
          <h2>{node.title}</h2>
          {node.subtitle && <p>{node.subtitle}</p>}
        </div>
        <button
          ref={closeButton}
          type="button"
          aria-label="关闭节点详情"
          title="关闭 (Esc)"
          onClick={onClose}
        >
          <X size={18} />
        </button>
      </header>
      <div className={styles.body}>
        {node.subtitle && <p className={styles.subtitle}>{node.subtitle}</p>}
        {target && (
          <Link
            className={styles.explore}
            href={node.preset ? { pathname: target.href, query: { preset: node.preset } } : target.href}
          >
            深入查看 {target.name}
            <ArrowRight size={17} />
          </Link>
        )}
        {node.purpose && (
          <section>
            <h3>{node.alias || "作用"} · 为什么需要这一步</h3>
            <p>{node.purpose}</p>
          </section>
        )}
        <section>
          <h3>如何计算</h3>
          <p>{node.summary}</p>
        </section>
        {node.repeat && <p className={styles.repeat}>{node.repeat}</p>}
        <Rows title="输入张量" items={node.inputs} />
        <Rows title="输出张量" items={node.outputs} />
        <Rows title="关键参数" items={node.parameters} />
        {node.details.length > 0 && (
          <section>
            <h3>结构说明</h3>
            <ul>
              {node.details.map((detail, index) => (
                <li key={index}>{detail}</li>
              ))}
            </ul>
          </section>
        )}
        {node.sourceUrl && (
          <a className={styles.source} href={node.sourceUrl} target="_blank" rel="noreferrer">
            查看官方源码 <ArrowUpRight size={16} />
          </a>
        )}
      </div>
    </aside>
  );
}
