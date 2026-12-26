// This small index is shared by navigation, search and the static route generator.
// Model graphs and lab code stay out of the catalog's client bundle.
export const kinds = { models: "完整网络", modules: "网络模块", operators: "基础算子" } as const;
export type Kind = keyof typeof kinds;
type Definition = {
  slug: string;
  kind: Kind;
  name: string;
  description: string;
  keywords: string;
  source: string;
  metrics: [string, string][];
  color: string;
};

const detr = "https://github.com/facebookresearch/detr/blob/main/models/transformer.py";
const torch = "https://docs.pytorch.org/docs/stable/generated/torch.nn.";
const definitions = [
  {
    slug: "yolo",
    kind: "models",
    name: "YOLO 系列",
    color: "#2867ed",
    description: "对比四代 YOLO 的骨干网络、特征融合与检测头。",
    keywords: "YOLOv5 YOLOv8 YOLO11 YOLO26 CNN 目标检测 单阶段 实时 SPPF C3k2 PAN FPN 卷积",
    source: "https://github.com/ultralytics/ultralytics",
    metrics: [
      ["版本", "v5u / v8 / 11 / 26"],
      ["输入", "640 × 640"],
      ["输出", "P3 / P4 / P5"],
    ],
  },
  {
    slug: "detr",
    kind: "models",
    name: "DETR",
    color: "#8050de",
    description: "追踪目标查询如何从图像特征中找到物体。",
    keywords:
      "端到端 Transformer Encoder Decoder ResNet-50 目标检测 编码器 解码器 注意力 匈牙利匹配 Hungarian",
    source: "https://github.com/facebookresearch/detr",
    metrics: [
      ["骨干", "ResNet-50"],
      ["编解码层", "6 + 6"],
      ["查询数", "100"],
    ],
  },
  {
    slug: "deimv2",
    kind: "models",
    name: "DEIMv2-X",
    color: "#009d82",
    description: "查看 DINOv3 与 STA 双分支如何融合多尺度特征。",
    keywords: "实时 目标检测 Transformer DETR Top-K Query Hybrid Encoder DINOv3 ViT-S/16+",
    source: "https://github.com/Intellindust-AI-Lab/DEIMv2/blob/main/configs/deimv2/deimv2_dinov3_x_coco.yml",
    metrics: [
      ["输入", "640 × 640"],
      ["融合特征", "F3 / F4 / F5"],
      ["查询数", "300"],
    ],
  },
  {
    slug: "sppf",
    kind: "modules",
    name: "SPPF",
    color: "#df7a18",
    description: "通过连续三次最大池化，比较不同大小的感受野。",
    keywords: "YOLO11 快速空间金字塔池化 MaxPool2d Concat Spatial Pyramid Pooling Fast",
    source: "https://github.com/ultralytics/ultralytics/blob/v8.3.0/ultralytics/nn/modules/block.py",
    metrics: [
      ["示例", "YOLO11n"],
      ["输入特征", "256 × 20 × 20"],
      ["池化核", "5 × 5"],
    ],
  },
  {
    slug: "encoder",
    kind: "modules",
    name: "Transformer Encoder Layer",
    color: "#5264e5",
    description: "拆开编码器的一层，跟随残差连接和前馈网络。",
    keywords: "DETR Transformer 编码器 自注意力 FFN LayerNorm post-norm",
    source: detr,
    metrics: [
      ["示例", "DETR"],
      ["模型维度", "256"],
      ["前馈层", "256 → 2048 → 256"],
    ],
  },
  {
    slug: "attention",
    kind: "modules",
    name: "Multi-Head Attention",
    color: "#c24a91",
    description: "从 Q、K、V 的投影到多头自注意力的加权汇总。",
    keywords: "DETR Transformer MHA 多头注意力 自注意力 Softmax 点积 缩放",
    source: detr,
    metrics: [
      ["示例", "DETR 编码器"],
      ["注意力头", "8"],
      ["每头维度", "32"],
    ],
  },
  {
    slug: "conv2d",
    kind: "operators",
    name: "Conv2d",
    color: "#0085bd",
    description: "移动卷积核，逐项查看一次卷积的乘加过程。",
    keywords: "二维卷积 滑动窗口 CNN 步长 padding stride kernel",
    source: torch + "Conv2d.html",
    metrics: [
      ["通道", "单通道"],
      ["偏置", "0"],
      ["膨胀率", "1"],
    ],
  },
  {
    slug: "maxpool",
    kind: "operators",
    name: "MaxPool2d",
    color: "#da6045",
    description: "移动池化窗口，找出每个输出值来自哪个位置。",
    keywords: "最大池化 降采样 CNN SPPF 步长 滑动窗口",
    source: torch + "MaxPool2d.html",
    metrics: [
      ["通道", "单通道"],
      ["归约方式", "最大值"],
    ],
  },
  {
    slug: "softmax",
    kind: "operators",
    name: "Softmax",
    color: "#099276",
    description: "调节分数与温度，观察概率如何集中或变得均匀。",
    keywords: "概率分布 归一化 注意力 分类 logits temperature",
    source: torch + "Softmax.html",
    metrics: [
      ["输入", "Logits"],
      ["输出", "概率分布"],
      ["概率和", "1"],
    ],
  },
] satisfies Definition[];

export const catalog = definitions.map((item) => ({ ...item, href: `/${item.kind}/${item.slug}/` }));
export type Entry = (typeof catalog)[number];
export function getEntry(slug: string) {
  return catalog.find((item) => item.slug === slug);
}

export function matches(entry: Entry, query: string) {
  const text = [entry.name, entry.slug, kinds[entry.kind], entry.description, entry.keywords]
    .join(" ")
    .toLowerCase();
  return query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((term) => text.includes(term));
}

export type NodeHit = {
  title: string;
  alias?: string;
  terms: string;
  href: string;
  training?: boolean;
};

function normalize(value: string) {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s·、_-]+/g, "");
}
export function matchingNodes(entry: Entry, nodes: NodeHit[] = [], query: string) {
  const terms = query.trim().split(/\s+/).map(normalize).filter(Boolean);
  if (!terms.length || terms.every((t) => normalize(entry.slug) === t)) return [];
  const parent = normalize(entry.name + " " + entry.slug);
  const hits = nodes.flatMap((node) => {
    const label = normalize([node.title, node.alias].join(" "));
    const searchable = label + " " + normalize(node.terms);
    const matches = (t: string) => searchable.includes(t);
    if (!terms.some(matches) || !terms.every((t) => matches(t) || parent.includes(t))) return [];
    const score = terms.every((t) => label.includes(t)) ? 0 : 1;
    return [{ node, score }];
  });
  return hits.sort((a, b) => a.score - b.score).map((hit) => hit.node);
}
