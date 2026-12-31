import PolarisExperience from "../../components/PolarisExperience";
import {
  buildPageMetadata,
  getBreadcrumbSchema,
  getServiceSchema,
  serializeJsonLd,
} from "../../lib/site";

const pageDescription =
  "Polaris Growth System 是 Leadtop 面向 B2B 外贸企业打造的独立站海外询盘增长系统，覆盖外贸网站建设、Google Ads 代运营、谷歌 SEO/GEO 优化、Landing Page 制作、CRO 转化率优化、社媒内容与品牌信任背书，帮助企业持续获取高质量海外询盘。";

export const metadata = buildPageMetadata({
  title: "B2B 独立站获客服务方案 · Polaris 增长系统",
  description: pageDescription,
  path: "/polaris",
  ogImage: "/polaris/assets/hero-command-center.png",
  ogAlt: "Polaris Growth System B2B 外贸独立站询盘增长系统",
});

export default function PolarisPage() {
  const serviceSchema = getServiceSchema({
    name: "Polaris Growth System（B2B 外贸独立站询盘增长系统）",
    description: pageDescription,
    path: "/polaris",
    serviceType: "B2B 独立站获客与海外询盘增长",
    audienceType: "B2B 外贸企业与制造业工厂",
  });
  const breadcrumbSchema = getBreadcrumbSchema([
    ["首页", "/"],
    ["Polaris B2B 增长系统", "/polaris"],
  ]);

  return (
    <>
      <PolarisExperience />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(serviceSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema) }}
      />
    </>
  );
}
