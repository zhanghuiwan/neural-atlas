import {
  ARCHITECTURE_NODE_SIZE,
  type ArchitectureGraph,
  type ArchitectureNode,
  type ArchitectureView,
} from "../types";

// A module with a single forward path needs no duplicate lists for the two view slots.
type ModuleDefinition = Pick<
  ArchitectureGraph,
  "id" | "name" | "family" | "description" | "edges" | "theme"
> & {
  label?: string;
  nodes: Omit<ArchitectureNode, "section">[];
  layout: Record<string, [x: number, y: number]>;
  canvas: ArchitectureView["canvas"];
  defaultSelection: string;
};

export function createModuleGraph({
  nodes,
  layout,
  canvas,
  defaultSelection,
  label = "模块结构",
  ...graph
}: ModuleDefinition): ArchitectureGraph {
  const view: ArchitectureView = {
    label,
    description: graph.description,
    nodeIds: nodes.map((node) => node.id),
    edgeIds: graph.edges.map((edge) => edge.id),
    canvas,
  };
  return {
    ...graph,
    nodes: nodes.map((node) => ({ ...node, section: "forward" })),
    layout: Object.fromEntries(
      Object.entries(layout).map(([id, [x, y]]) => [id, { x, y, ...ARCHITECTURE_NODE_SIZE }]),
    ),
    defaultSelection: { inference: defaultSelection, training: defaultSelection },
    showModeSwitch: false,
    views: { inference: view, training: view },
  };
}
