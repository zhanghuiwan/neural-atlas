"use client";

import {
  ArrowRight,
  Bookmark,
  Box,
  Boxes,
  CircleDot,
  LayoutGrid,
  List,
  Search,
  SearchX,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { catalog, kinds, matches, matchingNodes, type NodeHit, type Kind } from "../../lib/catalog";
import { basePath } from "../../lib/site";
import { useBookmarks } from "./useBookmarks";
import styles from "../../app/home.module.css";

const icons = { models: Boxes, modules: Box, operators: CircleDot };
const filters = { all: "全部", ...kinds };
type Filter = keyof typeof filters;

export default function Catalog({
  savedOnly = false,
  index,
}: {
  savedOnly?: boolean;
  index: Record<string, NodeHit[]>;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [list, setList] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const { saved, toggle, temporary } = useBookmarks();

  useEffect(() => {
    const restore = () => {
      const params = new URLSearchParams(location.search);
      const kind = params.get("kind");
      setFilter(kind && Object.hasOwn(kinds, kind) ? (kind as Kind) : "all");
      setQuery(params.get("q") ?? "");
      setList(params.get("view") === "list");
    };
    const focus = (event: KeyboardEvent) => {
      if (
        event.key !== "/" ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        document.querySelector("dialog[open]") ||
        document.activeElement === input.current
      )
        return;
      event.preventDefault();
      input.current?.focus();
    };
    restore();
    window.addEventListener("popstate", restore);
    window.addEventListener("keydown", focus);
    return () => {
      window.removeEventListener("popstate", restore);
      window.removeEventListener("keydown", focus);
    };
  }, []);

  function update(kind: Filter, q: string, rows: boolean) {
    setFilter(kind);
    setQuery(q);
    setList(rows);
    const url = new URL(location.href);
    for (const [key, value] of Object.entries({
      kind: kind === "all" ? "" : kind,
      q,
      view: rows ? "list" : "",
    })) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    window.history.replaceState(null, "", url);
  }
  const entries = savedOnly ? catalog.filter((item) => saved.has(item.slug)) : catalog;
  const hits = Object.fromEntries(
    entries.map((entry) => [entry.slug, matchingNodes(entry, index[entry.slug], query)]),
  );
  const results = entries.filter((entry) => matches(entry, query) || hits[entry.slug].length);
  const visible = results.filter((item) => filter === "all" || item.kind === filter);
  const noSaves = !entries.length && savedOnly;

  return (
    <main className={styles.main}>
      <div className={styles.hero}>
        <img src={basePath + "/manifold.webp"} alt="" fetchPriority="high" />
        <div>
          <h1>{savedOnly ? "我的收藏" : "神经网络图谱"}</h1>
          <p>
            {savedOnly
              ? "在这台设备上收藏的网络、模块与算子。"
              : "从完整网络到单个算子，逐层探索神经网络的工作原理。"}
          </p>
        </div>
      </div>
      <div className={styles.toolbar}>
        <div className={styles.filters} role="group" aria-label="按层级筛选">
          {(Object.keys(filters) as Filter[]).map((id) => (
            <button
              type="button"
              key={id}
              aria-pressed={filter === id}
              onClick={() => update(id, query, list)}
            >
              {filters[id]}
              <span>{id === "all" ? results.length : results.filter((item) => item.kind === id).length}</span>
            </button>
          ))}
        </div>
        <div className={styles.tools}>
          <div className={styles.search}>
            <Search size={18} />
            <input
              ref={input}
              type="text"
              aria-label="搜索图谱"
              placeholder="搜索图谱或节点…"
              value={query}
              onChange={(event) => update(filter, event.target.value, list)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  update(filter, "", list);
                  input.current?.blur();
                }
              }}
            />
            {query ? (
              <button
                aria-label="清空搜索"
                onClick={() => {
                  update(filter, "", list);
                  input.current?.focus();
                }}
              >
                <X size={16} />
              </button>
            ) : (
              <kbd>/</kbd>
            )}
          </div>
          <div className={styles.switch} role="group" aria-label="视图">
            <button
              aria-label="网格视图"
              title="网格视图"
              aria-pressed={!list}
              onClick={() => update(filter, query, false)}
            >
              <LayoutGrid size={18} />
            </button>
            <button
              aria-label="列表视图"
              title="列表视图"
              aria-pressed={list}
              onClick={() => update(filter, query, true)}
            >
              <List size={19} />
            </button>
          </div>
        </div>
      </div>
      {temporary && <p role="status">浏览器存储不可用，收藏仅在本次浏览期间有效。</p>}
      <section aria-label="图谱条目" className={list ? styles.list : styles.grid}>
        {visible.map((entry) => {
          const Icon = icons[entry.kind];
          const active = saved.has(entry.slug);
          const found = hits[entry.slug];
          return (
            <article
              className={styles.card}
              key={entry.slug}
              style={{ "--tint": entry.color } as CSSProperties}
            >
              <Link href={entry.href} prefetch={false}>
                <div className={styles.preview}>
                  <img alt="" src={`${basePath}/diagrams/${entry.slug}.svg`} />
                </div>
                <div className={styles.body}>
                  <span className={styles.badge}>
                    <Icon size={14} />
                    {kinds[entry.kind]}
                  </span>
                  <h2>
                    {entry.name}
                    <ArrowRight size={19} />
                  </h2>
                  <p>{entry.description}</p>
                </div>
              </Link>
              {found.length > 0 && (
                <div className={styles.hits}>
                  <strong>匹配节点 · {found.length}</strong>
                  {found.slice(0, 3).map((hit) => (
                    <Hit key={hit.href} hit={hit} />
                  ))}
                  {found.length > 3 && (
                    <details key={query}>
                      <summary>其他 {found.length - 3} 个节点</summary>
                      {found.slice(3).map((hit) => (
                        <Hit key={hit.href} hit={hit} />
                      ))}
                    </details>
                  )}
                </div>
              )}
              <button
                className={styles.save}
                type="button"
                aria-label={`${active ? "取消收藏" : "收藏"} ${entry.name}`}
                title={active ? "取消收藏" : "添加收藏"}
                aria-pressed={active}
                onClick={() => toggle(entry.slug)}
              >
                <Bookmark size={18} fill={active ? "currentColor" : "none"} />
              </button>
            </article>
          );
        })}
      </section>
      {!visible.length && (
        <div role="status" className={styles.empty}>
          {noSaves ? <Bookmark /> : <SearchX />}
          <h2>{noSaves ? "还没有收藏" : "没有匹配的图谱"}</h2>
          {noSaves ? (
            <Link href="/">浏览图谱库</Link>
          ) : (
            <button onClick={() => update("all", "", list)}>清除筛选与搜索</button>
          )}
        </div>
      )}
    </main>
  );
}

function Hit({ hit }: { hit: NodeHit }) {
  return (
    <Link href={hit.href} prefetch={false}>
      <span>
        {hit.title}
        {hit.alias && <small> · {hit.alias}</small>}
        {hit.training && <small> · 训练</small>}
      </span>
      <ArrowRight size={15} />
    </Link>
  );
}
