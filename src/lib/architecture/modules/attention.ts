import { createModuleGraph } from "./createModuleGraph";

const detr = "https://github.com/facebookresearch/detr/blob/main/models/transformer.py#L127-L162";
const torch = "https://github.com/pytorch/pytorch/blob/v2.8.0/torch/nn/functional.py";
const projections = `${torch}#L6298-L6379`;
const attention = `${torch}#L6409-L6460`;
const sequence = (name: string) => ({ name, shape: ["B", "S", 256] });
const heads = (name: string) => ({ name, shape: ["B", 8, "S", 32] });
const scores = (name: string) => ({ name, shape: ["B", 8, "S", "S"] });
const mask = { name: "填充掩码", shape: ["B", "S"] };

export const ATTENTION_GRAPH = createModuleGraph({
  id: "attention",
  name: "Multi-Head Attention",
  family: "DETR",
  description:
    "在 DETR 编码器中，8 个头分别计算图像位置之间的相关性，按权重汇聚特征，再将结果投影回 256 维。",
  defaultSelection: "softmax",
  nodes: [
    {
      id: "input",
      title: "自注意力输入",
      subtitle: "图像特征与位置",
      kind: "input",
      summary: "编码器提供图像特征 X、位置编码 P 和填充掩码。查询、键和值都来自同一组图像位置。",
      outputs: [sequence("X"), sequence("P"), mask],
      parameters: [
        { name: "模型维度", value: "256" },
        { name: "头数", value: "8" },
      ],
      details: [
        "B 是批大小，S 是特征图展平后的位置数。图中将批次放在最前面，原始 DETR 向 PyTorch 传入的特征次序为 S × B × 256。",
        "X + P 用于生成查询和键，X 单独用于生成值。掩码会在分数归一化前生效。",
      ],
      sourceUrl: detr,
    },
    {
      id: "qk",
      title: "Q、K 投影",
      subtitle: "查询与键 · 8 头",
      kind: "projection",
      summary: "把带位置信息的特征分别映射成查询 Q 和键 K，再把每个向量拆成 8 个头。",
      inputs: [sequence("X + P")],
      outputs: [heads("Q"), heads("K")],
      parameters: [{ name: "每头维度", value: "256 ÷ 8 = 32" }],
      details: [
        "Q 和 K 接收相同的输入，但有各自的权重与偏置。一个位置的查询会与所有位置的键做比较。",
        "每一头独立计算相关性。本图将批次维和头数分开，底层实现也可合并为 B × 8 个矩阵。",
      ],
      sourceUrl: projections,
    },
    {
      id: "scores",
      title: "缩放点积",
      subtitle: "QKᵀ / √32 + M",
      kind: "operator",
      summary: "逐头计算查询和键的点积，用每头维度的平方根进行缩放，再屏蔽填充位置。",
      inputs: [heads("Q"), heads("K"), mask],
      outputs: [scores("分数 Z")],
      parameters: [{ name: "缩放系数", value: "1 / √32" }],
      details: [
        "每一行对应一个查询，每一列对应一个键。单个头得到一张 S × S 的分数表。",
        "缩放让点积的量级更稳定，降低 Softmax 过度集中的风险。",
        "将填充掩码展开成可广播的 M。有效列加 0，填充列加负无穷。",
      ],
      sourceUrl: attention,
    },
    {
      id: "softmax",
      title: "Softmax",
      subtitle: "按行归一化",
      kind: "operator",
      summary: "固定一个查询，把它对各个键的分数转成非负权重。每一行的权重和为 1。",
      inputs: [scores("分数 Z")],
      outputs: [scores("权重 A")],
      parameters: [{ name: "归一化轴", value: "dim = −1" }],
      details: [
        "对行内分数取指数，除以这行所有指数之和。被屏蔽的键权重为 0。",
        "例如，三个键的分数为 0、ln 2、−∞ 时，权重分别是 1/3、2/3、0。",
        "每个头独立归一化。进入算子实验，可以调节单行分数来观察权重变化。",
      ],
      sourceUrl: attention,
      explore: "softmax",
    },
    {
      id: "value",
      title: "V 投影",
      subtitle: "值 · 8 头",
      kind: "projection",
      summary: "单独对图像特征 X 做线性投影。每个头为每个位置生成一个 32 维的值向量。",
      inputs: [sequence("X")],
      outputs: [heads("V")],
      details: [
        "位置编码 P 参与匹配，本层生成 V 时只输入 X。",
        "V 按与 K 一致的位置顺序排列，分数表的第 j 列决定第 j 个值向量的贡献。",
      ],
      sourceUrl: projections,
    },
    {
      id: "aggregate",
      title: "加权求和",
      subtitle: "每头计算 AV",
      kind: "transformer",
      summary: "每个查询按自己的权重行，把所有位置的值向量加权相加。",
      inputs: [scores("权重 A"), heads("V")],
      outputs: [heads("各头结果")],
      parameters: [{ name: "权重 Dropout", value: "训练 0.1 / 推理 0" }],
      details: [
        "推理时每个头执行 (S × S) 乘 (S × 32)，每个查询得到一个 32 维结果。",
        "训练时先对 A 应用 Dropout 再乘 V。丢弃并缩放后的单行权重和可能偏离 1。",
      ],
      sourceUrl: attention,
    },
    {
      id: "concat",
      title: "多头拼接",
      subtitle: "8 × 32 → 256",
      kind: "operator",
      summary: "将同一位置的 8 个结果沿通道维首尾拼接，恢复为 256 维向量。",
      inputs: [heads("各头结果")],
      outputs: [sequence("拼接特征")],
      details: [
        "先将逻辑维度排列为 B × S × 8 × 32，再把最后两维合并。",
        "每个头的 32 个通道都保留下来，接下来的线性层会混合它们。",
      ],
      sourceUrl: attention,
    },
    {
      id: "output",
      title: "输出投影",
      subtitle: "Linear · 256 → 256",
      kind: "output",
      summary: "通过一个线性层组合各个头的结果，输出与原特征 X 形状一致的序列。",
      inputs: [sequence("拼接特征")],
      outputs: [sequence("注意力输出 O")],
      details: [
        "每个位置使用相同的输出投影权重和偏置。结果保留 S 个位置，每个位置有 256 个通道。",
        "回到编码器层后，这个输出经残差连接与 X 相加，随后进行层归一化。",
      ],
      sourceUrl: attention,
    },
  ],
  edges: [
    { id: "qk-input", from: "input", to: "qk", label: "X + P" },
    { id: "similarity", from: "qk", to: "scores", label: "Q, K" },
    {
      id: "mask",
      from: "input",
      to: "scores",
      kind: "position",
      label: "填充掩码",
      fromSide: "top",
      toSide: "top",
      path: [
        { x: 150, y: 44 },
        { x: 750, y: 44 },
      ],
    },
    { id: "normalize", from: "scores", to: "softmax", label: "Z" },
    { id: "v-input", from: "input", to: "value", fromSide: "bottom", toSide: "top", label: "X" },
    { id: "values", from: "value", to: "aggregate", label: "V" },
    {
      id: "weights",
      from: "softmax",
      to: "aggregate",
      label: "权重 A",
      fromSide: "bottom",
      toSide: "top",
      path: [
        { x: 1050, y: 274 },
        { x: 450, y: 274 },
      ],
    },
    { id: "join", from: "aggregate", to: "concat" },
    { id: "project", from: "concat", to: "output" },
  ],
  layout: {
    input: [40, 116],
    qk: [340, 116],
    scores: [640, 116],
    softmax: [940, 116],
    value: [40, 340],
    aggregate: [340, 340],
    concat: [640, 340],
    output: [940, 340],
  },
  canvas: { width: 1200, height: 480 },
});
