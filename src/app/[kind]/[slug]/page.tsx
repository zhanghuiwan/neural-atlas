import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { catalog, getEntry, kinds, type Entry } from "../../../lib/catalog";
import { graphs, relatedTo, yoloTargets } from "../../../lib/architecture/registry";
import ModelPageHeader from "../../../components/ModelPageHeader";
import ModelSectionHeading from "../../../components/ModelSectionHeading";
import ArchitectureCanvas from "../../../components/architecture/ArchitectureCanvas";
import YoloViewer from "../../../components/yolo/YoloViewer";
import ConvLab from "../../../components/operators/ConvLab";
import MaxPoolLab from "../../../components/operators/MaxPoolLab";
import SoftmaxLab from "../../../components/operators/SoftmaxLab";
import styles from "../../../components/Entry.module.css";

type Props = { params: Promise<{ kind: string; slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return catalog.map(({ kind, slug }) => ({ kind, slug }));
}
async function resolveEntry({ params }: Props) {
  const { kind, slug } = await params;
  const entry = getEntry(slug);
  if (!entry || entry.kind !== kind) notFound();
  return entry;
}
export async function generateMetadata(props: Props) {
  const entry = await resolveEntry(props);
  return { title: entry.name, description: entry.description };
}

const labs: Record<string, React.ComponentType> = {
  conv2d: ConvLab,
  maxpool: MaxPoolLab,
  softmax: SoftmaxLab,
};

function Viewer({ entry }: { entry: Entry }) {
  if (entry.slug === "yolo") {
    const links = Object.fromEntries(
      Object.entries(yoloTargets).map(([layer, slug]) => [layer, getEntry(slug)!.href]),
    );
    return <YoloViewer links={links} />;
  }
  if (entry.kind === "operators") {
    const Lab = labs[entry.slug];
    return <Lab />;
  }
  return <ArchitectureCanvas key={entry.slug} graph={graphs[entry.slug]} />;
}

export default async function EntryPage(props: Props) {
  const entry = await resolveEntry(props);
  const related = relatedTo(entry);
  return (
    <main className={entry.kind === "operators" ? styles.lab : styles.page}>
      <ModelPageHeader entry={entry} />
      <Viewer entry={entry} />
      {related.length > 0 && (
        <section className={styles.related}>
          <ModelSectionHeading title="关联图谱" />
          <div>
            {related.map((item) => (
              <Link key={item.slug} href={item.href}>
                <span>{kinds[item.kind]}</span>
                {item.name}
                <ArrowRight size={16} />
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
