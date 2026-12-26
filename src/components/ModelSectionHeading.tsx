import styles from "./Entry.module.css";

export default function ModelSectionHeading({ title }: { title: string }) {
  return <h2 className={styles.sectionHeading}>{title}</h2>;
}
