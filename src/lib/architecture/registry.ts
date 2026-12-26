import { catalog, type Entry } from "../catalog";
import type { ArchitectureGraph } from "./types";
import { DEIMV2_GRAPH } from "./models/deimv2";
import { DETR_GRAPH } from "./models/detr";
import { SPPF_GRAPH } from "./modules/sppf";
import { ENCODER_GRAPH } from "./modules/encoder";
import { ATTENTION_GRAPH } from "./modules/attention";

// A single source of truth for links from either a node or the related items list.
export const graphs: Record<string, ArchitectureGraph> = {
  detr: DETR_GRAPH,
  deimv2: DEIMV2_GRAPH,
  sppf: SPPF_GRAPH,
  encoder: ENCODER_GRAPH,
  attention: ATTENTION_GRAPH,
};
export const yoloTargets = { SPPF: "sppf", Conv: "conv2d" };

export function targets(slug: string): string[] {
  if (slug === "yolo") return Object.values(yoloTargets);
  const nodes = graphs[slug]?.nodes || [];
  return [...new Set(nodes.flatMap((node) => (node.explore ? [node.explore] : [])))];
}

export function relatedTo(entry: Entry) {
  const outgoing = targets(entry.slug);
  return catalog.filter((item) => outgoing.includes(item.slug) || targets(item.slug).includes(entry.slug));
}
