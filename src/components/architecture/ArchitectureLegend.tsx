import { Layers } from "lucide-react";
import type { ArchitectureNode, ArchitectureTheme } from "../../lib/architecture/types";
import styles from "./ArchitectureCanvas.module.css";

const groups = [
  [["input", "operator", "preprocess"], "输入 / 运算"],
  [["backbone"], "骨干网络"],
  [["projection", "output"], "投影 / 输出"],
  [["position", "embedding"], "位置 / 查询"],
  [["transformer"], "Transformer"],
  [["head"], "预测头"],
  [["training", "loss"], "训练 / 损失"],
] as const;

export default function ArchitectureLegend({
  theme,
  nodes,
}: {
  theme: ArchitectureTheme;
  nodes: ArchitectureNode[];
}) {
  return (
    <div className={styles.legend} aria-label="节点图例">
      {nodes.some((node) => node.explore) && (
        <span>
          <Layers size={15} color="#315efb" />
          可深入查看
        </span>
      )}
      {groups.map(([kinds, label]) => {
        const kind = kinds.find((k) => nodes.some((node) => node.kind === k));
        if (!kind) return null;
        const color = theme.node?.kinds?.[kind];
        return (
          <span key={kind}>
            <i style={{ background: color?.fill, borderColor: color?.stroke }} />
            {label}
          </span>
        );
      })}
    </div>
  );
}
