import type { Metadata } from "next";
import Script from "next/script";
import "@fontsource-variable/space-grotesk";
import "./globals.css";
import ModelNav from "../components/ModelNav";
import { basePath } from "../lib/site";

export const metadata: Metadata = {
  title: { default: "Neural Atlas · 神经网络图谱", template: "%s · Neural Atlas" },
  description: "探索神经网络架构，从 YOLO、DETR、DEIMv2 的完整数据流，到模块内部结构和基础算子的逐步计算。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <ModelNav />
        {children}
        <Script src={`${basePath}/shared/architecture-viewport.js?v=1.1.0`} strategy="beforeInteractive" />
      </body>
    </html>
  );
}
