# 图谱开发指南

## 入口与依赖方向

1. 在 `src/lib/catalog.ts` 登记条目。全局唯一的 slug 用于收藏、关系与路由。kind 取 models、modules 或 operators，决定所属层级。name、description、keywords 构成搜索文本，source 指向示例所依据的源码或文档。metrics 写与示例对应的参数。
2. `src/app/[kind]/[slug]/page.tsx` 在构建时为目录中的每一项生成静态页面。布局、导航、收藏、官方参考和关联条目由公共模板负责。不要在目录中导入模型图或实验组件，以免首页下载全部内容。
3. `scripts/previews.tsx` 在开发和构建前输出每个条目的 SVG 缩略图。可添加专用示意图，没有专用图时使用通用特征图。不要提交生成目录。
4. 应用内导航用 Next Link 和站内路径。直接引用 public 资源时使用 `src/lib/site.ts` 中的 basePath。不要在组件中写死仓库名或服务器域名。

## 新增模块

最小示例放在 `src/lib/architecture/modules/`。这里展示一个单视图的 Softmax 示例，节点跳转到已有算子。

```ts
import { createModuleGraph } from "./createModuleGraph";

export const example = createModuleGraph({
  id: "example", name: "分类概率", family: "Classification",
  description: "将四个类别分数转为概率。", defaultSelection: "prob",
  canvas: { width: 570, height: 150 },
  layout: { scores: [24, 29], prob: [326, 29] },
  nodes: [
    { id: "scores", kind: "input", title: "Logits", summary: "分类分数。",
      outputs: [{ name: "scores", shape: ["B", 4] }], details: ["B 是批大小。"] },
    { id: "prob", kind: "operator", title: "Softmax", summary: "沿类别维归一化。",
      inputs: [{ name: "scores", shape: ["B", 4] }],
      outputs: [{ name: "p", shape: ["B", 4] }], details: ["每行概率和为 1。"],
      explore: "softmax" },
  ],
  edges: [{ id: "normalize", from: "scores", to: "prob" }],
});
```

在 `src/lib/architecture/registry.ts` 的 graphs 以目录 slug 为键注册。单视图函数自动生成两个相同的 view，不显示训练切换。节点默认大小 220×92。explore 是下一层的目录 slug，页面据此自动生成关联条目和反向入口。需要预设时加 preset，如 sppf 或 pointwise。

## 新增整网

在 `src/lib/architecture/models/` 实现 ArchitectureGraph 并注册。可参考 detr.ts。结构定义见 `src/lib/architecture/types.ts`。

- nodes 中 alias 写节点的中文名称或别名，purpose 用一句话讲清用途，summary 解释运算。标题、别名、副标题等由 src/lib/nodeIndex.ts 自动索引，用于搜索与定位。另需记录 id、kind、section、details、输入输出张量和参数。sourceUrl 尽量精确到实现或配置行。确定模型变体和输入尺寸后再写形状。
- edges 默认从右侧连到左侧。可设置 fromSide / toSide 选择端口，用 path 数组提供折点避让。layout 与节点语义分离，允许不同视图的互斥节点复用位置。
- views 分别列出推理和训练的 nodeIds、edgeIds 和画布尺寸。showModeSwitch 控制切换。训练专属节点设为 training。推理视图内不能出现这些节点。
- 全站默认主题在 theme.ts。用 graph.theme 或 node.visual 覆盖，不在共用渲染组件中判断网络名。
- 交互由 `src/components/architecture/` 和 `public/shared/architecture-viewport.js` 负责。链接可带 `?mode=training&node=criterion`。共享视口在切换时必须销毁监听器并断开观察器。

### YOLO 兼容层

`public/yolo11-arch/versions.js` 保存版本数据和独立的 resolveLayers 计算。app.js 把已缩放的数据交给 YoloViewer，models/yolo.ts 生成阶段总览。逐层展开继续使用原有的结构图与 YAML 解释器，支持 `?version=v26&scale=x&view=layers&node=9`。通过 mount 和 unmount 管理路由切换生命周期。增加新版本时检查阶段边界和所有规模。

## 新增算子

将纯计算写在 `src/lib/operators/`，用 node:test 编写边界和已知结果测试。交互组件放入 `src/components/operators/`，在动态路由的 labs 中注册。滑动窗口类实验可复用 WindowLab。注明示例矩阵、步长、填充和简化条件。展示溢出、并列最大值等情形时保持与公式一致。

## 提交检查

运行 `npm run check` 和 `npm run build`。自动检查覆盖脚本语法、类型、节点和边引用、布局越界与重叠、训练隔离、条目链接、YOLO 配置以及数值计算。手动检查桌面和手机宽度下的浏览、缩放、抽屉、返回和直接打开链接。子路径部署时，可运行 `NEXT_PUBLIC_BASE_PATH=/neural-atlas npm run build` 并将 out 映射到同名子路径。
