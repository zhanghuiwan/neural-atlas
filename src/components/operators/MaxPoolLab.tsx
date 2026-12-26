import WindowLab from "./WindowLab";

const input = [
  [2, 6, 1, 2, 7],
  [4, 1, 0, 4, 2],
  [3, 0, 3, 2, 1],
  [0, 5, 1, 5, 2],
  [8, 1, 4, 3, 9],
];

const presets = [
  { name: "2×2", size: 2, stride: 2, padding: 0 },
  { name: "3×3", size: 3, stride: 1, padding: 1 },
  { id: "sppf", name: "5×5 · SPPF", size: 5, stride: 1, padding: 2 },
];

export default function MaxPoolLab() {
  return <WindowLab input={input} presets={presets} />;
}
