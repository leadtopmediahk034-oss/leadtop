import { serviceSlugs } from "../components/servicePageData";
import { SITE_URL } from "../lib/site";
import { getPostsForSitemap } from "../lib/wordpress";

export const revalidate = 300;

const STATIC_LAST_MODIFIED = new Date("2026-12-30T00:00:00Z");

export default async function sitemap() {
  const staticRoutes = [
    { path: "", changeFrequency: "weekly", priority: 1 },
    { path: "/polaris", changeFrequency: "monthly", priority: 0.9 },
    { path: "/helios", changeFrequency: "monthly", priority: 0.9 },
    { path: "/cases", changeFrequency: "monthly", priority: 0.8 },
    { path: "/blog", changeFrequency: "daily", priority: 0.8 },
    { path: "/aboutus", changeFrequency: "monthly", priority: 0.7 },
    { path: "/contactus", changeFrequency: "monthly", priority: 0.8 },
    { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
    { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
  ];
  const posts = await getPostsForSitemap();

  return [
    ...staticRoutes.map(({ path, changeFrequency, priority }) => ({
      url: `${SITE_URL}${path}`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency,
      priority,
    })),
    ...serviceSlugs.map((slug) => ({
      url: `${SITE_URL}/services/${slug}`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.7,
    })),
    ...posts.map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified: post.modified ? new Date(post.modified) : STATIC_LAST_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.7,
    })),
  ];
}
