import HeliosExperience from "../../components/HeliosExperience";
import {
  buildPageMetadata,
  getBreadcrumbSchema,
  getServiceSchema,
  serializeJsonLd,
} from "../../lib/site";

const pageDescription =
  "Helios Growth Engine 围绕流量、转化、留存和数据四大核心能力，帮助 B2C/DTC 品牌实现 GMV 与 ROI 的持续规模化增长和品牌资产沉淀。";

export const metadata = buildPageMetadata({
  title: "B2C/DTC 独立站代运营方案 · Helios 增长引擎",
  description: pageDescription,
  path: "/helios",
  ogImage: "/helios/assets/hero.png",
  ogAlt: "Helios Growth Engine B2C/DTC 独立站增长引擎",
});

export default function HeliosPage() {
  const serviceSchema = getServiceSchema({
    name: "Helios Growth Engine（B2C/DTC 独立站增长引擎）",
    description: pageDescription,
    path: "/helios",
    serviceType: "B2C/DTC 独立站全链路增长与代运营",
    audienceType: "B2C 与 DTC 出海消费品牌",
  });
  const breadcrumbSchema = getBreadcrumbSchema([
    ["首页", "/"],
    ["Helios DTC 增长引擎", "/helios"],
  ]);

  return (
    <>
      <HeliosExperience />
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
