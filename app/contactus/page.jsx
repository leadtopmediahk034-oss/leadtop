import { ContactPage } from "../../components/CompanyPages";
import {
  SITE_URL,
  buildPageMetadata,
  getBreadcrumbSchema,
  serializeJsonLd,
  toAbsoluteUrl,
} from "../../lib/site";

const pageDescription =
  "联系 Leadtop 数字营销团队，咨询 B2B/DTC 独立站建设、广告投放、SEO / GEO、内容创意、社交媒体运营与全链路增长诊断服务。";

export const metadata = buildPageMetadata({
  title: "联系我们",
  description: pageDescription,
  path: "/contactus",
  ogImage: "/helios/assets/diagnosis.png",
  ogAlt: "联系 Leadtop 增长顾问",
});

export default function ContactUsRoute() {
  const contactPageSchema = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    name: "联系 Leadtop 数字营销",
    description: pageDescription,
    url: toAbsoluteUrl("/contactus"),
    mainEntity: {
      "@type": "Organization",
      name: "Leadtop",
      alternateName: "宁波领拓营销策划有限公司",
      url: SITE_URL,
      email: "service@leadtopmedia.com",
      telephone: "+86-15058898105",
      address: {
        "@type": "PostalAddress",
        streetAddress: "宁波中心 A 座",
        addressLocality: "宁波市",
        addressRegion: "浙江省",
        addressCountry: "CN",
      },
    },
  };
  const breadcrumbSchema = getBreadcrumbSchema([
    ["首页", "/"],
    ["联系我们", "/contactus"],
  ]);

  return (
    <>
      <ContactPage />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(contactPageSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema) }}
      />
    </>
  );
}
