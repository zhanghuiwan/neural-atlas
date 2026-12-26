import Link from "next/link";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { kinds, type Entry } from "../lib/catalog";
import ModelMetricStrip from "./ModelMetricStrip";
import EntryActions from "./catalog/EntryActions";
import styles from "./Entry.module.css";

export default function ModelPageHeader({ entry }: { entry: Entry }) {
  return (
    <header className={styles.heading}>
      <nav aria-label="当前位置">
        <Link href="/">图谱库</Link>
        <ChevronRight size={14} />
        <Link href={`/?kind=${entry.kind}`}>{kinds[entry.kind]}</Link>
        <ChevronRight size={14} />
        <span aria-current="page">{entry.name}</span>
      </nav>
      <div className={styles.title}>
        <h1>{entry.name}</h1>
        <div className={styles.actions}>
          <a href={entry.source} target="_blank" rel="noreferrer">
            官方参考 <ArrowUpRight size={15} />
          </a>
          <EntryActions slug={entry.slug} />
        </div>
      </div>
      <ModelMetricStrip items={entry.metrics} />
    </header>
  );
}
