import "./globals.css";
import InquiryAttribution from "../components/InquiryAttribution";
import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  SITE_URL,
  getOrganizationSchema,
  getWebsiteSchema,
  serializeJsonLd,
} from "../lib/site";

const assetStyles = {
  "--asset-hero": 'url("/helios/assets/hero.png")',
  "--asset-traffic": 'url("/helios/assets/traffic.png")',
  "--asset-revenue": 'url("/helios/assets/revenue.png")',
  "--asset-diagnosis": 'url("/helios/assets/diagnosis.png")',
};

const defaultTitle = `独立站增长运营伙伴 | ${SITE_NAME}`;
const defaultDescription =
  "Leadtop 通过 Polaris（B2B 外贸独立站询盘增长系统）与 Helios（B2C/DTC 独立站增长引擎）两套增长系统，协同独立站建设、付费媒体投放、SEO / GEO、CRO 转化优化与数据追踪，帮助 B2B 企业获得高质量海外询盘，帮助 B2C/DTC 品牌实现可盈利收入增长。";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  verification: {
    google: "-k4hvPiX4jJsS29k3daakqwgPneaiKfVDaBr0RDNrlw",
  },
  title: {
    default: defaultTitle,
    template: `%s | ${SITE_NAME}`,
  },
  description: defaultDescription,
  openGraph: {
    title: defaultTitle,
    description: defaultDescription,
    type: "website",
    url: "/",
    siteName: SITE_NAME,
    locale: "zh_CN",
    images: [{ url: DEFAULT_OG_IMAGE, alt: defaultTitle }],
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
    images: [DEFAULT_OG_IMAGE],
  },
};

export default function RootLayout({ children }) {
  const organizationSchema = getOrganizationSchema();
  const websiteSchema = getWebsiteSchema();

  return (
    <html lang="zh-CN">
      <body style={assetStyles}>
        <InquiryAttribution />
        {children}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(organizationSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(websiteSchema) }}
        />
      </body>
    </html>
  );
}
