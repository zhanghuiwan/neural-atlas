import { createModuleGraph } from "../modules/createModuleGraph";
import type { ArchitectureNode, TensorShape } from "../types";

type Layer = {
  id: number;
  section: string;
  module: string;
  stage: string;
  note: string;
  channels: number;
  outSize: number;
  repeats: number;
  from: number | number[];
};
export type YoloSnapshot = {
  name: string;
  yamlUrl: string;
  nc: number;
  regMax: number;
  end2end: boolean;
  layers: Layer[];
};

type Stage = Omit<ArchitectureNode, "section">;

// The resolved YAML is the only source of scale-dependent values. Boundaries
// follow the two upsampling layers and the three inputs of the Detect layer.
export function createYoloGraph({ name, yamlUrl, layers, nc, regMax, end2end }: YoloSnapshot) {
  const [up4, up3] = layers.filter((layer) => layer.module === "Upsample");
  const head = layers[layers.length - 1];
  if (!Array.isArray(head.from) || head.from.length !== 3 || !up4 || !up3)
    throw new Error(`Unsupported feature pyramid: ${name}`);
  const [small, medium, large] = head.from;
  const tensor = (id: number) => {
    if (id < 0) return { name: "RGB", shape: ["B", 3, 640, 640] };
    const { channels, outSize } = layers[id];
    return { name: `Layer ${id}`, shape: ["B", channels, outSize, outSize] as TensorShape };
  };

  const explanations: Record<string, [string, string]> = {
    stem: ["初始卷积", "先识别颜色、边缘等局部线索，缩小图像以降低后续计算量。"],
    p3: ["浅层骨干", "细密的网格可以保留容易在缩小过程中丢失的小物体。"],
    p4: ["中层骨干", "把局部纹理组合成更完整的物体部件，兼顾细节和上下文。"],
    p5: ["深层骨干", "让每个位置综合更大范围的内容，帮助分辨物体的整体形状。"],
    sppf: ["空间金字塔池化", "让同一位置同时参考近处和远处的线索，提高对不同大小物体的识别能力。"],
    fpn4: ["特征金字塔", "把深层提取的物体信息送回更细的网格，改善定位。"],
    fpn3: ["特征金字塔", "把物体类别线索与精细轮廓结合起来，帮助发现小目标。"],
    pan4: ["路径聚合", "把精细的边缘信息传给中等大小的检测网格。"],
    pan5: ["路径聚合", "让最粗的网格也能利用前面提取的位置细节。"],
  };
  function stage(
    id: string,
    title: string,
    start: number,
    end: number,
    summary: string,
    explore?: string,
  ): Stage {
    const group = layers.slice(start, end + 1);
    const inputIds = new Set<number>();
    for (const layer of group) {
      for (const from of [layer.from].flat()) {
        const source = from === -1 ? layer.id - 1 : from;
        if (source < start) inputIds.add(source);
      }
    }
    const op = (l: Layer) => l.module + (l.repeats > 1 ? ` ×${l.repeats}` : "");
    return {
      id,
      title,
      alias: explanations[id][0],
      purpose: explanations[id][1],
      summary,
      explore,
      kind: start < 10 ? "backbone" : "projection",
      subtitle: group.map(op).join(" → "),
      inputs: [...inputIds].map(tensor),
      outputs: [tensor(end)],
      parameters: [
        { name: "配置", value: name },
        { name: "输出步长", value: layers[end].stage },
      ],
      details: group.map((layer) => `Layer ${layer.id} · ${op(layer)} · ${layer.note}`),
      sourceUrl: yamlUrl,
    };
  }

  function detect(scale: number, source: number): Stage {
    const { outSize } = layers[source];
    return {
      id: "detect" + scale,
      title: `Detect · P${scale}`,
      subtitle: `Box ${4 * regMax} + Class ${nc}`,
      kind: "head",
      alias: "检测头",
      purpose: "把网格中的特征变成可用的检测结果，回答物体在哪里、可能属于哪一类。",
      inputs: [tensor(source)],
      outputs: [{ name: "解码前，框与类别合计", shape: ["B", nc + 4 * regMax, outSize, outSize] }],
      summary: `在 ${outSize} × ${outSize} 个位置预测边框和类别。这里展示解码前的输出通道。`,
      parameters: [
        { name: "reg_max", value: String(regMax) },
        { name: "类别", value: String(nc) },
      ],
      details: [
        `Layer ${head.id} 的三条尺度路径分别使用各自的特征图。P3 分辨率最高，P5 的感受野更大。`,
        regMax === 1 ? "每个位置直接回归四个距离。" : `每个方向预测 ${regMax} 个离散分数，解码时求分布期望。`,
        end2end
          ? "训练使用一对多和一对一分支，推理使用一对一分支，无需 NMS。"
          : "框解码和置信度筛选后，进行非极大值抑制（NMS）。",
      ],
      sourceUrl: yamlUrl,
    };
  }

  const down = { fromSide: "bottom", toSide: "top" } as const;
  const left = { fromSide: "left", toSide: "right" } as const;
  const skip = { ...down, kind: "auxiliary" } as const;
  return createModuleGraph({
    id: "yolo",
    name,
    label: "结构总览",
    family: "YOLO",
    description: `${name} 特征金字塔与多尺度检测`,
    defaultSelection: "stem",
    canvas: { width: 1350, height: 490 },
    nodes: [
      stage(
        "stem",
        "Stem · P1 / P2",
        0,
        2,
        "输入图像经过两次步长为 2 的卷积，空间尺寸缩小到原来的四分之一。",
        "conv2d",
      ),
      stage("p3", "Backbone · P3", 3, 4, "保留高分辨率的空间细节，并分出一条路径送到特征金字塔。"),
      stage("p4", "Backbone · P4", 5, 6, "步长为 16 的中层特征同时送入下一阶段和自顶向下的融合路径。"),
      stage("p5", "Backbone · P5", 7, 8, "步长为 32 的高层特征进入空间金字塔池化。"),
      stage(
        "sppf",
        "SPPF · P5",
        9,
        up4.id - 1,
        "连续池化并拼接不同感受野的特征。深入链接以 YOLO11n 展示 SPPF 内部，具体配置以下方层列表为准。",
        "sppf",
      ),
      stage("fpn4", "FPN · P4", up4.id, up3.id - 1, "上采样 P5，与骨干的 P4 拼接并融合。"),
      stage("fpn3", "FPN · P3", up3.id, small, "融合浅层细节和深层语义，生成最高分辨率的检测特征。"),
      stage("pan4", "PAN · P4", small + 1, medium, "下采样 P3，拼接自顶向下路径的 P4 特征。"),
      stage("pan5", "PAN · P5", medium + 1, large, "下采样 P4，融合进入特征金字塔之前的 P5 信息。"),
      detect(3, small),
      detect(4, medium),
      detect(5, large),
    ],
    layout: {
      stem: [25, 24],
      p3: [295, 24],
      p4: [565, 24],
      p5: [835, 24],
      sppf: [1105, 24],
      detect3: [25, 196],
      fpn3: [295, 196],
      fpn4: [565, 196],
      detect4: [25, 368],
      pan4: [295, 368],
      pan5: [835, 368],
      detect5: [1105, 368],
    },
    edges: [
      { id: "b1", from: "stem", to: "p3" },
      { id: "b2", from: "p3", to: "p4" },
      { id: "b3", from: "p4", to: "p5" },
      { id: "b4", from: "p5", to: "sppf" },
      { id: "f4", from: "sppf", to: "fpn4", fromSide: "bottom", toSide: "right", label: "上采样 ×2" },
      { id: "f3", from: "fpn4", to: "fpn3", ...left },
      { id: "s3", from: "p3", to: "fpn3", ...skip },
      { id: "s4", from: "p4", to: "fpn4", ...skip },
      { id: "a4", from: "fpn3", to: "pan4", ...down },
      { id: "s4b", from: "fpn4", to: "pan4", ...skip },
      { id: "a5", from: "pan4", to: "pan5", label: "步长 2" },
      {
        id: "s5",
        from: "sppf",
        to: "pan5",
        ...skip,
        path: [
          { x: 1215, y: 320 },
          { x: 945, y: 320 },
        ],
      },
      { id: "d3", from: "fpn3", to: "detect3", ...left },
      { id: "d4", from: "pan4", to: "detect4", ...left },
      { id: "d5", from: "pan5", to: "detect5" },
    ],
  });
}
