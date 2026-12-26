"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Boxes,
  X,
  Bookmark,
  MousePointer2,
  SlidersHorizontal,
  Waypoints,
} from "lucide-react";
import Github from "@icons-pack/react-simple-icons/icons/SiGithub";
import { repository } from "../lib/site";
import styles from "./ModelNav.module.css";

const steps = [
  [
    Waypoints,
    "选择一张图谱",
    "搜索图谱或节点中英文名，例如「目标查询」或 Object Queries。点击匹配节点可直接定位。",
  ],
  [
    MousePointer2,
    "跟随数据流",
    <span key="instructions">
      <span className={styles.mouse}>拖动画布平移，滚轮缩放。点击节点查看输入、输出和参数。</span>
      <span className={styles.touch}>
        单指拖动画布，点 ＋ / − 缩放。用「查看节点」定位，点「阅读」放大选中位置。
      </span>
      点「深入查看」进入下一层。
    </span>,
  ],
  [
    SlidersHorizontal,
    "动手计算",
    "在算子页切换参数、移动窗口，检查每步的中间结果。实验使用小型示例，方便手算复核。",
  ],
  [Bookmark, "收藏与回看", "点击书签保存条目。收藏仅保存在当前浏览器中，清除网站数据后会移除。"],
] as const;

export default function ModelNav() {
  const saved = usePathname() === "/saved/";
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <header className={styles.header}>
      <div className={styles.bar}>
        <Link className={styles.brand} href="/">
          <Boxes size={34} strokeWidth={1.85} />
          Neural Atlas
        </Link>
        <nav className={styles.tabs} aria-label="主导航">
          <Link href="/" aria-current={!saved ? "page" : undefined}>
            图谱库
          </Link>
          <Link href="/saved/" aria-current={saved ? "page" : undefined}>
            我的收藏
          </Link>
        </nav>
        <div className={styles.actions}>
          <button type="button" aria-label="使用指南" onClick={() => dialog.current?.showModal()}>
            <BookOpen size={18} />
            <span>使用指南</span>
          </button>
          <a href={repository} target="_blank" rel="noreferrer" aria-label="GitHub 仓库">
            <Github size={19} aria-hidden="true" />
            <span>
              GitHub <ArrowUpRight size={15} />
            </span>
          </a>
        </div>
      </div>
      <dialog
        ref={dialog}
        className={styles.guide}
        aria-labelledby="guide-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div>
          <button type="button" aria-label="关闭指南" onClick={() => dialog.current?.close()}>
            <X size={20} />
          </button>
          <h2 id="guide-title">使用指南</h2>
          {steps.map(([Icon, title, text]) => (
            <section key={title}>
              <Icon size={20} />
              <h3>{title}</h3>
              <p>{text}</p>
            </section>
          ))}
          <Link href="/models/detr/?node=encoder" onClick={() => dialog.current?.close()}>
            从 DETR 编码器开始 <ArrowRight size={16} />
          </Link>
        </div>
      </dialog>
    </header>
  );
}
