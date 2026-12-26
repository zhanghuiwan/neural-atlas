import { createModuleGraph } from "./createModuleGraph";

const source = "https://github.com/ultralytics/ultralytics/blob/v8.3.0/ultralytics";
const sourceUrl = `${source}/nn/modules/block.py#L169-L188`;
const feature = (name: string, channels = 128) => ({ name, shape: ["B", channels, 20, 20] });
const branches = ["Y₀", "Y₁", "Y₂", "Y₃"].map((name) => feature(name));

export const SPPF_GRAPH = createModuleGraph({
  id: "sppf",
  name: "SPPF",
  family: "YOLO11n",
  description: "以 YOLO11n 的 640 × 640 输入为例，观察三次串联池化怎样在同一张特征图上汇集四种尺度的信息。",
  defaultSelection: "concat",
  nodes: [
    {
      id: "input",
      alias: "输入特征",
      purpose: "在较小的特征图上汇集周边信息，比直接处理原始大图更省计算。",
      title: "P5 特征图",
      subtitle: "YOLO11n · stride 32",
      kind: "input",
      summary: "在 Ultralytics v8.3.0 的 YOLO11n 中，第 8 层 C3k2 的输出进入第 9 层 SPPF。",
      outputs: [feature("X", 256)],
      parameters: [
        { name: "图像尺寸", value: "640 × 640" },
        { name: "宽度系数", value: "0.25" },
      ],
      details: [
        "B 表示批大小。主干已完成 5 次步长为 2 的下采样，此处的高和宽都是 640 ÷ 32 = 20。",
        "n 版将配置中的 1024 个通道缩放为 256。切换到其他规模时，通道数会随配置改变。",
      ],
      sourceUrl: `${source}/cfg/models/11/yolo11.yaml#L5-L27`,
    },
    {
      id: "cv1",
      alias: "降维卷积",
      purpose: "先减少通道数，降低后续三次池化和拼接的开销。",
      title: "1×1 卷积降维",
      subtitle: "cv1 · 256 → 128",
      kind: "projection",
      summary: "先把通道数减半。得到的 Y₀ 一路送去池化，另一路保留给最后的拼接。",
      inputs: [feature("X", 256)],
      outputs: [branches[0]],
      parameters: [
        { name: "卷积核", value: "1 × 1" },
        { name: "步长", value: "1" },
      ],
      details: [
        "每个位置的 256 个数经过同一组权重映射到 128 维，空间位置保持不变。",
        "此版本的 Conv 依次进行无偏置卷积、批归一化与 SiLU 激活。",
      ],
      sourceUrl: `${source}/nn/modules/conv.py#L36-L49`,
      explore: "conv2d",
      preset: "pointwise",
    },
    ...[5, 9, 13].map((span, i) => ({
      id: `pool${i + 1}`,
      alias: "最大池化",
      purpose: "每多做一次池化，就能在不缩小特征图的前提下看到更大范围的强响应。",
      title: `MaxPool 0${i + 1}`,
      subtitle: `等效窗口 ${span} × ${span}`,
      kind: "operator" as const,
      summary: `对 ${branches[i].name} 的每个通道做 5×5 最大池化。这一步在 Y₀ 上等效于覆盖 ${span}×${span} 的区域。`,
      inputs: [branches[i]],
      outputs: [branches[i + 1]],
      parameters: [
        { name: "池化核", value: "5 × 5" },
        { name: "步长", value: "1" },
        { name: "填充", value: "2" },
      ],
      details: [
        "窗口每次移动一个位置。两边各填充两格，输出仍有 20 × 20 个位置。",
        `每次串联让等效窗口的边长增加 4。第 ${i + 1} 次为 1 + ${i + 1} × 4 = ${span}。`,
        i < 2
          ? "本次结果既送往下一次池化，也单独送往拼接层。"
          : "第三次池化提供最宽的上下文。边缘位置只取有效区域内的最大值。",
      ],
      sourceUrl,
      explore: "maxpool",
      preset: "sppf",
    })),
    {
      id: "concat",
      alias: "特征拼接",
      purpose: "保留四种观察范围，让下一步自行组合局部细节和周边信息。",
      title: "通道拼接",
      subtitle: "Concat · 4 × 128",
      kind: "operator",
      summary: "把未池化的 Y₀ 和三次池化的结果按通道顺序拼在一起。",
      inputs: branches,
      outputs: [feature("Concat", 512)],
      parameters: [{ name: "拼接维度", value: "dim = 1" }],
      details: [
        "同一空间位置现在可以同时看到原位置及周围 5×5、9×9、13×13 区域的响应。",
        "四路各占 128 个通道，合计 512 个通道。拼接保留每一路的数值，后续卷积再学习如何组合它们。",
      ],
      sourceUrl,
    },
    {
      id: "cv2",
      alias: "融合卷积",
      purpose: "将不同范围的线索混合起来，控制输出通道数。",
      title: "1×1 卷积融合",
      subtitle: "cv2 · 512 → 256",
      kind: "output",
      summary: "用第二个 1×1 卷积混合四路信息，恢复到 256 个通道，再交给 C2PSA。",
      inputs: [feature("Concat", 512)],
      outputs: [feature("SPPF", 256)],
      parameters: [
        { name: "卷积核", value: "1 × 1" },
        { name: "步长", value: "1" },
      ],
      details: [
        "每个输出通道都能从四种尺度选取信息。卷积后接批归一化与 SiLU。",
        "YOLO11n 的这层没有额外的残差相加，cv2 直接给出模块输出。",
      ],
      sourceUrl,
      explore: "conv2d",
      preset: "pointwise",
    },
  ],
  edges: [
    { id: "input-cv1", from: "input", to: "cv1", fromSide: "top", path: [{ x: 138, y: 70 }] },
    { id: "cv1-p1", from: "cv1", to: "pool1", fromSide: "bottom", toSide: "top" },
    { id: "p1-p2", from: "pool1", to: "pool2", fromSide: "bottom", toSide: "top" },
    { id: "p2-p3", from: "pool2", to: "pool3", fromSide: "bottom", toSide: "top" },
    { id: "y0", from: "cv1", to: "concat", toSide: "top", label: "Y₀", path: [{ x: 774, y: 70 }] },
    { id: "y1", from: "pool1", to: "concat", label: "Y₁" },
    { id: "y2", from: "pool2", to: "concat", label: "Y₂" },
    { id: "y3", from: "pool3", to: "concat", toSide: "bottom", label: "Y₃", path: [{ x: 774, y: 490 }] },
    { id: "concat-cv2", from: "concat", to: "cv2" },
  ],
  layout: {
    input: [28, 234],
    cv1: [304, 24],
    pool1: [304, 164],
    pool2: [304, 304],
    pool3: [304, 444],
    concat: [664, 234],
    cv2: [952, 234],
  },
  canvas: { width: 1200, height: 560 },
});
