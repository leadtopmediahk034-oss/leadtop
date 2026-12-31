import { buildPageMetadata } from "../../lib/site";

export const metadata = buildPageMetadata({
  title: "成功案例",
  description:
    "查看 Leadtop 为 B2B 工业制造企业、DTC 智能家居与户外生活方式品牌设计的历史阶段复盘个案与增长执行路径。",
  path: "/cases",
  ogImage: "/leadtop/success-stories/precision-manufacturing-v2.png",
  ogAlt: "Leadtop 成功案例阶段复盘",
});

export default function CasesLayout({ children }) {
  return children;
}
