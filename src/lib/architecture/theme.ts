import type { ArchitectureNodeVisual, ArchitectureTheme } from "./types";

const color = (fill: string, stroke: string, accent: string): ArchitectureNodeVisual => ({
  fill,
  stroke,
  accent,
});

const neutral = color("#ffffff", "#c4cedf", "#627086");
const features = color("#eaf1ff", "#94b2fa", "#3464cd");
const projection = color("#e4f8f5", "#76c9bb", "#087b70");
const position = color("#f5eeff", "#bd9aef", "#784bb5");
const transformer = color("#eeedff", "#a69eee", "#5546c3");
const head = color("#fff4dd", "#ecc379", "#9b6100");
const training = color("#ffeded", "#ec9ca6", "#b13446");

export const DEFAULT_ARCHITECTURE_THEME: ArchitectureTheme = {
  canvas: { background: "transparent", border: "#e1e6ef" },
  node: {
    default: {
      ...neutral,
      selectedStroke: "#315efb",
      textColor: "#161b26",
      mutedTextColor: "#4c5b72",
      radius: 10,
      showOutput: true,
    },
    kinds: {
      input: neutral,
      preprocess: neutral,
      operator: neutral,
      backbone: features,
      projection,
      position,
      embedding: position,
      transformer,
      head,
      output: projection,
      training,
      loss: training,
    },
  },
  edge: {
    data: { stroke: "#8797b1", width: 2 },
    position: { stroke: "#9875d1", width: 2, dashArray: "6 4" },
    training: { stroke: "#cb677b", width: 2, dashArray: "6 4" },
    auxiliary: { stroke: "#37a299", width: 2, dashArray: "3 4" },
  },
};
