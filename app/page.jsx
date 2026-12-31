import LeadtopHomepage from "../components/LeadtopHomepage";
import { buildPageMetadata, serializeJsonLd } from "../lib/site";

export const metadata = buildPageMetadata({
  title: "独立站增长运营伙伴 | Leadtop 数字营销",
  description:
    "Leadtop 通过 Polaris 与 Helios 两套增长系统，帮助 B2B 企业获得高质量海外询盘，帮助 B2C/DTC 品牌实现可盈利收入增长。",
  path: "/",
  absoluteTitle: true,
});

const homepageFaqs = [
  [
    "为什么 B2B 与 DTC 需要两套不同的增长系统？",
    "B2B 关注匹配的销售线索与长决策周期信任，DTC 关注获客成本、转化、客单价、复购和利润质量，因此由 Polaris 与 Helios 分别承接。",
  ],
  [
    "Google Ads、SEO / GEO 和网站改版应该从哪一项开始？",
    "实施顺序取决于现有基础与验证目标。Leadtop 会先判断主要约束，再确定渠道、页面与内容的先后顺序。",
  ],
  [
    "Leadtop 如何判断项目是否真正取得进展？",
    "Polaris 关注询盘质量、MQL、CPL、页面 CVR、Pipeline 与自然流量；Helios 关注 MER、CAC、CVR、AOV、LTV 与复购。",
  ],
  [
    "项目是否需要一次启用所有服务？",
    "不需要。Leadtop 会先识别当前最影响结果的约束，再按优先级配置渠道、页面、内容、CRO 与数据能力，分阶段验证后再决定是否扩大投入。",
  ],
  [
    "增长诊断会提供哪些内容？",
    "我们会从流量、页面、信任、内容和数据五个维度识别主要约束、建议优先验证的环节，并判断适配的增长系统。",
  ],
  [
    "案例中的 ROI、GMV 和销量数据应该如何理解？",
    "这些数据来自既有项目 PPT 的阶段复盘，反映特定项目在特定周期内的结果。不同项目的基础、预算、产品和市场条件不同，因此历史数据不代表所有项目表现，也不构成结果承诺。",
  ],
];

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: homepageFaqs.map(([question, answer]) => ({
    "@type": "Question",
    name: question,
    acceptedAnswer: {
      "@type": "Answer",
      text: answer,
    },
  })),
};

export default function HomePage() {
  return (
    <>
      <LeadtopHomepage />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqSchema) }}
      />
    </>
  );
}
