# Neural Atlas · 神经网络图谱

[打开图谱库](https://zhanghuiwan.github.io/neural-atlas/) · [开发指南](docs/architecture-schema.md) · [版本记录](https://github.com/zhanghuiwan/neural-atlas/releases)

从完整网络追踪特征流，打开模块查看内部结构，再用小矩阵逐步复算基础算子。每张图都可以独立访问。浏览器在本地完成计算和收藏，无需账号、后端或模型权重。

| 层级 | 条目 |
| --- | --- |
| 完整网络 | [YOLO 系列](https://zhanghuiwan.github.io/neural-atlas/models/yolo/) · [DETR](https://zhanghuiwan.github.io/neural-atlas/models/detr/) · [DEIMv2-X](https://zhanghuiwan.github.io/neural-atlas/models/deimv2/) |
| 网络模块 | [SPPF](https://zhanghuiwan.github.io/neural-atlas/modules/sppf/) · [Transformer Encoder Layer](https://zhanghuiwan.github.io/neural-atlas/modules/encoder/) · [Multi-Head Attention](https://zhanghuiwan.github.io/neural-atlas/modules/attention/) |
| 基础算子 | [Conv2d](https://zhanghuiwan.github.io/neural-atlas/operators/conv2d/) · [MaxPool2d](https://zhanghuiwan.github.io/neural-atlas/operators/maxpool/) · [Softmax](https://zhanghuiwan.github.io/neural-atlas/operators/softmax/) |

## 怎么用

- 按 `/` 搜索图谱和节点。输入 Object Queries 或「目标查询」，点匹配节点可直达详情。点击图谱上的节点或使用「查看节点」，检查输入、输出、参数和来源。用滚轮或加减号缩放，拖动画布平移。手机可点「全图」浏览结构，点「阅读」定位，拖动详情顶部调节高度。按 Esc 收起详情，保留图中高亮，点「取消选中」清除。
- 从 [DETR 编码器](https://zhanghuiwan.github.io/neural-atlas/models/detr/?node=encoder) 进入多头自注意力，再点 Softmax。把所有分数置零，看看四项概率如何变化。
- 从 [YOLO 的 SPPF](https://zhanghuiwan.github.io/neural-atlas/models/yolo/?node=sppf) 进入池化节点。选中输出格子，查看输入窗口和最大值。需要核对层号时，切到「逐层展开」。
- 「复制链接」保留所选网络节点和视图。算子中的数字是便于复算的教学示例，不会执行整网推理。目录缩略图用来区分结构，准确的连接与维度见详情。

## 结构与依据

项目采用 Next.js 静态导出、TypeScript 与 React。统一目录生成路由和筛选项，图数据描述节点、连线与布局，渲染组件处理交互，算子实验复用独立数值函数。新增内容见[图谱开发指南](docs/architecture-schema.md)。

- YOLO 支持 v5u、v8、11、26 的 n / s / m / l / x。总览和逐层视图共用同一份尺度计算。v5 使用 [Ultralytics 的 YOLOv5u 检测头](https://docs.ultralytics.com/models/yolov5/)。[SPPF 模块](https://github.com/ultralytics/ultralytics/blob/v8.3.0/ultralytics/nn/modules/block.py#L169-L188) 以 YOLO11n 为例。
- [原始 DETR](https://github.com/facebookresearch/detr) 使用单尺度 ResNet-50、6 层编码器、6 层解码器和 100 个查询。训练匹配单独展示。
- [DEIMv2-X 配置](https://github.com/Intellindust-AI-Lab/DEIMv2/blob/main/configs/deimv2/deimv2_dinov3_x_coco.yml) 采用 640×640 示例。DINOv3 和 STA 生成 F3/F4/F5，Hybrid Encoder 输出 P3/P4/P5。训练视图加入 DN Query、Matcher 和 DEIMCriterion。

## 本地运行

建议 Node.js 22 或 24。在仓库根目录执行以下命令。

```sh
npm ci
npm run dev
```

提交前运行校验和静态构建。预览图由开发与构建脚本自动生成。静态产物在 `out/`，可用任意静态服务器托管。

```sh
npm run check
npm run build
```

推送到 main 时，GitHub Actions 先运行检查，再按当前仓库名构建并部署 GitHub Pages。其他子路径部署可设置 `NEXT_PUBLIC_BASE_PATH`。发布版本时更新 package.json 与锁文件，在 `docs/releases/vX.Y.Z.md` 写入说明，检查线上版本后再推送对应 Git 标签。

## English

Neural Atlas is an interactive atlas of neural architectures. Follow a tensor through a full model, inspect a reusable module, or step through a small numerical example. All examples run locally in the browser. The [live site](https://zhanghuiwan.github.io/neural-atlas/) is in Chinese, with an English option for the detailed YOLO viewer.
