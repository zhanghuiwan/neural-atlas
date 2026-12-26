"use client";

import { Bookmark, Check, Link2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useBookmarks } from "./useBookmarks";

export default function EntryActions({ slug }: { slug: string }) {
  const { saved, toggle, temporary } = useBookmarks();
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const active = saved.has(slug);
  async function copy() {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("请手动复制链接", location.href);
    }
  }
  return (
    <>
      <button onClick={copy} title="复制当前链接" aria-label={copied ? "已复制" : "复制当前链接"}>
        {copied ? <Check size={17} /> : <Link2 size={17} />}
        <span aria-live="polite">{copied ? "已复制" : "复制链接"}</span>
      </button>
      <button
        type="button"
        aria-label={active ? "取消收藏" : "收藏"}
        aria-pressed={active}
        onClick={() => toggle(slug)}
      >
        <Bookmark size={16} fill={active ? "currentColor" : "none"} />
        <span>{active ? (temporary ? "临时收藏" : "已收藏") : "收藏"}</span>
      </button>
    </>
  );
}
