export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.leadtopmedia.com").replace(/\/+$/, "");
export const SITE_NAME = "Leadtop 数字营销";
export const DEFAULT_OG_IMAGE = "/leadtop/hero/homepage-banner-independent-growth.png";
export const LOGO_IMAGE = "/leadtop/brand/leadtop-logo-horizontal.png";

export function toAbsoluteUrl(path = "/") {
  if (!path || path === "/") return `${SITE_URL}/`;
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function buildPageMetadata({
  title,
  description,
  path = "/",
  ogImage = DEFAULT_OG_IMAGE,
  ogAlt,
  type = "website",
  absoluteTitle = false,
}) {
  const imageUrl = ogImage || DEFAULT_OG_IMAGE;

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      type,
      url: path,
      siteName: SITE_NAME,
      locale: "zh_CN",
      images: [{ url: imageUrl, alt: ogAlt || title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export function getOrganizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Leadtop",
    alternateName: [SITE_NAME, "LeadtopMedia", "宁波领拓营销策划有限公司"],
    url: SITE_URL,
    logo: toAbsoluteUrl(LOGO_IMAGE),
    email: "service@leadtopmedia.com",
    telephone: "+86-15058898105",
    foundingDate: "2016",
    address: {
      "@type": "PostalAddress",
      streetAddress: "宁波中心 A 座",
      addressLocality: "宁波市",
      addressRegion: "浙江省",
      addressCountry: "CN",
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "sales",
      telephone: "+86-15058898105",
      email: "service@leadtopmedia.com",
      areaServed: ["CN", "US", "EU", "Global"],
      availableLanguage: ["zh-CN", "en"],
    },
  };
}

export function getWebsiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    alternateName: "Leadtop",
    url: SITE_URL,
    inLanguage: "zh-CN",
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/blog?search={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function getBreadcrumbSchema(items = []) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: toAbsoluteUrl(path),
    })),
  };
}

export function getServiceSchema({ name, description, path, serviceType, audienceType }) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name,
    description,
    serviceType: serviceType || name,
    url: toAbsoluteUrl(path),
    provider: {
      "@type": "Organization",
      name: "Leadtop",
      url: SITE_URL,
    },
    areaServed: ["CN", "US", "EU", "Global"],
    ...(audienceType
      ? {
          audience: {
            "@type": "Audience",
            audienceType,
          },
        }
      : {}),
  };
}

export function serializeJsonLd(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
