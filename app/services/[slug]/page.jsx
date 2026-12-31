import { notFound } from "next/navigation";

import ServiceDetailPage from "../../../components/ServiceDetailPage";
import { getServicePage, serviceSlugs } from "../../../components/servicePageData";
import {
  buildPageMetadata,
  getBreadcrumbSchema,
  getServiceSchema,
  serializeJsonLd,
} from "../../../lib/site";

export function generateStaticParams() {
  return serviceSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const service = getServicePage(slug);

  if (!service) return {};

  return buildPageMetadata({
    title: service.navLabel,
    description: service.metaDescription,
    path: `/services/${slug}`,
    ogImage: service.image,
    ogAlt: service.navLabel,
  });
}

export default async function ServiceRoute({ params }) {
  const { slug } = await params;
  const service = getServicePage(slug);

  if (!service) notFound();

  const servicePath = `/services/${slug}`;
  const serviceSchema = getServiceSchema({
    name: service.navLabel,
    description: service.metaDescription,
    path: servicePath,
    serviceType: service.navLabel,
  });
  const breadcrumbSchema = getBreadcrumbSchema([
    ["首页", "/"],
    [service.navLabel, servicePath],
  ]);

  return (
    <>
      <ServiceDetailPage service={service} />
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
