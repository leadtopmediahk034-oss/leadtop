import { AboutPage } from "../../components/CompanyPages";
import { buildPageMetadata } from "../../lib/site";

export const metadata = buildPageMetadata({
  title: "关于领拓",
  description:
    "了解 Leadtop（宁波领拓营销策划有限公司）自 2016 年以来的发展历程、Google Ads / Criteo / Shopify Plus 官方合作伙伴资质、Polaris 与 Helios 双增长系统及企业文化。",
  path: "/aboutus",
  ogImage: "/leadtop/about/concepts/about-hero-effect.png",
  ogAlt: "Leadtop 团队与企业介绍",
});

export default function AboutUsRoute() {
  return <AboutPage />;
}
