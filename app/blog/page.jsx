import Link from "next/link";

import { SiteFooter, SiteHeader } from "../../components/SiteChrome";
import { buildPageMetadata } from "../../lib/site";
import { getCategories, getPosts } from "../../lib/wordpress";
import BlogFeatured from "./BlogFeatured";
import styles from "./Blog.module.css";

export const revalidate = 300;

export const metadata = buildPageMetadata({
  title: "新闻资讯与增长洞察",
  description: "关注 Leadtop 最新动态，获取独立站、Google Ads、SEO/GEO、内容、转化与海外增长洞察。",
  path: "/blog",
});

function formatDate(value) {
  return new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value));
}

function blogUrl({ page = 1, category = "", search = "", anchor = "" } = {}) {
  const query = new URLSearchParams();
  if (category) query.set("category", category);
  if (search) query.set("search", search);
  if (page > 1) query.set("page", String(page));
  const suffix = query.toString();
  const hash = anchor ? `#${anchor}` : "";
  return suffix ? `/blog?${suffix}${hash}` : `/blog${hash}`;
}

export default async function BlogPage({ searchParams }) {
  const query = await searchParams;
  const page = Math.max(1, Number.parseInt(query?.page || "1", 10) || 1);
  const categorySlug = typeof query?.category === "string" ? query.category : "";
  const search = typeof query?.search === "string" ? query.search.trim().slice(0, 100) : "";
  const allCategories = (await getCategories()).filter((category) => category.slug !== "uncategorized");
  const activeCategory = allCategories.find((category) => category.slug === categorySlug);
  const baseCategories = allCategories.slice(0, 4);
  const categories = activeCategory && !baseCategories.some((category) => category.id === activeCategory.id)
    ? [...baseCategories, activeCategory]
    : baseCategories;
  const { posts, totalPages, error } = await getPosts({ page, categoryId: activeCategory?.id, search });
  const showFeatured = page === 1 && !search;
  const featuredSource = showFeatured && categorySlug
    ? (await getPosts({ page: 1, perPage: 3 })).posts
    : posts;
  const featuredPosts = showFeatured
    ? featuredSource.slice(0, 3).map((post) => ({ ...post, dateLabel: formatDate(post.date) }))
    : [];
  const hasQuery = Boolean(categorySlug || search || page > 1);

  return (
    <>
      <a className="skip-link" href="#main-content">跳至主要内容</a>
      <SiteHeader />
      <main id="main-content" className={styles.page}>
        <section className={styles.hero} aria-labelledby="blog-title">
          <span className={styles.heroEyebrow}>LEADTOP EDITORIAL · 增长研究与动态</span>
          <h1 id="blog-title">Latest Insights</h1>
          <span className={styles.heroChinese}>新闻资讯</span>
          <p>关注出海行业前沿动态，获取可落地的增长洞察</p>
          <BlogFeatured posts={featuredPosts} />
        </section>

        <section className={styles.feed} aria-labelledby="latest-insights" id="news-list">
          <h2 className={styles.srOnly} id="latest-insights">新闻列表</h2>
          <div className={styles.tools}>
            <nav className={styles.categories} aria-label="新闻分类">
              <Link aria-current={!categorySlug ? "page" : undefined} className={!categorySlug ? styles.categoryActive : ""} href={blogUrl({ search, anchor: "news-list" })}>全部</Link>
              {categories.map((category) => (
                <Link
                  aria-current={category.slug === categorySlug ? "page" : undefined}
                  className={category.slug === categorySlug ? styles.categoryActive : ""}
                  href={blogUrl({ category: category.slug, search, anchor: "news-list" })}
                  key={category.id}
                >
                  {category.name}
                </Link>
              ))}
            </nav>
            <form action="/blog" className={styles.search} method="get" role="search">
              {categorySlug && <input name="category" type="hidden" value={categorySlug} />}
              <span aria-hidden="true" className={styles.searchIcon} />
              <input aria-label="搜索新闻" defaultValue={search} name="search" placeholder="搜索文章、关键词或话题…" type="search" />
              <button type="submit">搜索</button>
            </form>
          </div>

          {posts.length > 0 ? (
            <div className={styles.grid}>
              {posts.map((post) => (
                <Link className={styles.card} href={`/blog/${post.slug}`} key={post.id}>
                  <div className={styles.image}>
                    {post.featuredImage
                      ? <img alt={post.featuredImageAlt} src={post.featuredImage} />
                      : <span className={styles.placeholder}>L</span>}
                  </div>
                  <div className={styles.cardBody}>
                    <div className={styles.meta}><span>{post.categories[0]?.name || "新闻资讯"}</span><time dateTime={post.date}>{formatDate(post.date)}</time></div>
                    <h2>{post.title}</h2>
                    <span className={styles.readMore}>阅读文章</span>
                  </div>
                </Link>
              ))}
            </div>
          ) : error ? (
            <div className={styles.empty}>
              <span className={styles.emptyEyebrow}>CONTENT STATUS</span>
              <strong>新闻内容暂时无法加载</strong>
              <p>内容服务当前正在维护或连接超时，请稍后刷新重试，或直接联系我们获取相关资料。</p>
              <div className={styles.emptyActions}>
                <Link className={styles.emptyPrimary} href="/contactus">联系我们获取最新洞察 →</Link>
                <Link className={styles.emptySecondary} href="/cases">查看客户案例</Link>
              </div>
            </div>
          ) : (
            <div className={styles.empty}>
              <span className={styles.emptyEyebrow}>CONTENT STATUS</span>
              <strong>{hasQuery ? "没有找到匹配的新闻" : "第一篇增长洞察即将发布"}</strong>
              <p>{hasQuery ? "请调整分类、页码或搜索关键词后再试。" : "在 WordPress 后台发布文章后，这里会自动同步显示。"}</p>
              <div className={styles.emptyActions}>
                {hasQuery
                  ? <Link className={styles.emptyPrimary} href="/blog">查看全部新闻</Link>
                  : <Link className={styles.emptyPrimary} href="/contactus">联系我们获取最新洞察 →</Link>}
                <Link className={styles.emptySecondary} href="/cases">查看客户案例</Link>
              </div>
            </div>
          )}

          {totalPages > 1 && (
            <nav className={styles.pagination} aria-label="博客分页">
              {page > 1 && <Link className={styles.pageDirection} href={blogUrl({ page: page - 1, category: categorySlug, search })}>← Prev</Link>}
              {Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => number === page
                ? <span aria-current="page" key={number}>{number}</span>
                : <Link href={blogUrl({ page: number, category: categorySlug, search })} key={number}>{number}</Link>)}
              {page < totalPages && <Link className={styles.pageDirection} href={blogUrl({ page: page + 1, category: categorySlug, search })}>Next →</Link>}
            </nav>
          )}
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
