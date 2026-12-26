import WindowLab from "./WindowLab";

const input = [
  [1, 2, 0, 0, 1],
  [2, 3, 1, 0, 0],
  [1, 2, 3, 1, 0],
  [0, 1, 2, 3, 1],
  [0, 0, 1, 2, 2],
];

const presets = [
  {
    name: "3×3 竖直边缘",
    kernel: [
      [1, 0, -1],
      [1, 0, -1],
      [1, 0, -1],
    ],
  },
  {
    name: "3×3 水平边缘",
    kernel: [
      [1, 1, 1],
      [0, 0, 0],
      [-1, -1, -1],
    ],
  },
  { id: "pointwise", name: "1×1 逐点缩放", kernel: [[2]] },
];

export default function ConvLab() {
  return <WindowLab input={input} presets={presets} />;
}
