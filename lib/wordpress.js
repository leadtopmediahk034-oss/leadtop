const WORDPRESS_URL = (process.env.WORDPRESS_URL || "https://cms.leadtopmedia.com").replace(/\/+$/, "");
const API_BASE = `${WORDPRESS_URL}/wp-json/wp/v2`;
const CACHE_SECONDS = 300;
const FETCH_TIMEOUT_MS = 8000;
const MAX_SITEMAP_PAGES = 50;

const ALLOWED_TAGS = new Set([
  "p", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "blockquote",
  "strong", "b", "em", "i", "a", "img", "figure", "figcaption", "pre", "code",
  "br", "hr", "table", "thead", "tbody", "tr", "th", "td", "div", "span",
]);
const VOID_TAGS = new Set(["br", "hr", "img"]);
const ENTITY_MAP = {
  amp: "&", apos: "'", gt: ">", lt: "<", nbsp: " ", quot: '"',
  hellip: "…", mdash: "—", ndash: "–", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“",
};

function decodeEntities(value = "") {
  return String(value || "").replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (entity, code) => {
    if (code[0] === "#") {
      const numeric = code[1]?.toLowerCase() === "x" ? Number.parseInt(code.slice(2), 16) : Number.parseInt(code.slice(1), 10);
      return Number.isFinite(numeric)
        && numeric >= 0
        && numeric <= 0x10ffff
        && !(numeric >= 0xd800 && numeric <= 0xdfff)
        ? String.fromCodePoint(numeric)
        : entity;
    }
    return ENTITY_MAP[code.toLowerCase()] ?? entity;
  });
}

function textOnly(value = "") {
  return decodeEntities(String(value || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim());
}

function decodeSlug(value = "") {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function escapeAttribute(value) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function safeUrl(value, allowMail = false) {
  const trimmed = decodeEntities(value).trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  if (allowMail && trimmed.startsWith("#")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:" || (allowMail && parsed.protocol === "mailto:")) return parsed.toString();
  } catch {
    return "";
  }
  return "";
}

function sanitizedAttributes(tag, token) {
  const allowed = tag === "a"
    ? new Set(["href", "title"])
    : tag === "img"
      ? new Set(["src", "alt", "title", "width", "height"])
      : tag === "td" || tag === "th"
        ? new Set(["colspan", "rowspan"])
        : new Set();
  const attributes = [];
  const attributePattern = /\s([a-zA-Z_:][\w:.-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

  for (const match of token.matchAll(attributePattern)) {
    const name = match[1].toLowerCase();
    if (!allowed.has(name)) continue;
    let value = match[2] ?? match[3] ?? match[4] ?? "";

    if (name === "href" || name === "src") {
      value = safeUrl(value, name === "href");
      if (!value) continue;
    }
    if ((name === "width" || name === "height" || name === "colspan" || name === "rowspan") && !/^\d{1,4}$/.test(value)) continue;
    attributes.push(`${name}="${escapeAttribute(value)}"`);
  }

  if (tag === "a") attributes.push('rel="noopener noreferrer"');
  if (tag === "img") attributes.push('loading="lazy"');
  return attributes.length ? ` ${attributes.join(" ")}` : "";
}

export function sanitizeWordPressHtml(value = "") {
  const clean = String(value || "")
    .replace(/<!--([\s\S]*?)-->/g, "")
    .replace(/<(script|style|iframe|object|embed|form|svg|math)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<(script|style|iframe|object|embed|form|input|button|textarea|select|link|meta|base|svg|math)\b[^>]*\/?>/gi, "");
  const tagPattern = /<\/?([a-zA-Z][\w:-]*)(?:\s[^<>]*?)?\/?>/g;
  let output = "";
  let cursor = 0;

  for (const match of clean.matchAll(tagPattern)) {
    output += clean.slice(cursor, match.index).replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const tag = match[1].toLowerCase();
    if (ALLOWED_TAGS.has(tag)) {
      const closing = /^<\s*\//.test(match[0]);
      output += closing && !VOID_TAGS.has(tag) ? `</${tag}>` : closing ? "" : `<${tag}${sanitizedAttributes(tag, match[0])}>`;
    }
    cursor = match.index + match[0].length;
  }

  return output + clean.slice(cursor).replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function prepareWordPressContent(value = "") {
  const headings = [];
  const occurrences = new Map();
  const sanitized = sanitizeWordPressHtml(value);
  const html = sanitized.replace(/<(h[23])>([\s\S]*?)<\/\1>/gi, (match, tag, inner) => {
    const text = textOnly(inner);
    if (!text) return match;

    const base = text
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[^\p{Letter}\p{Number}]+/gu, "-")
      .replace(/^-+|-+$/g, "") || `section-${headings.length + 1}`;
    const count = (occurrences.get(base) || 0) + 1;
    occurrences.set(base, count);
    const id = count === 1 ? base : `${base}-${count}`;

    headings.push({ id, text, level: Number(tag.slice(1)) });
    return `<${tag.toLowerCase()} id="${escapeAttribute(id)}">${inner}</${tag.toLowerCase()}>`;
  });

  return { html, headings };
}

function normalizePost(post, includeContent = false) {
  const media = post._embedded?.["wp:featuredmedia"]?.[0];
  const categories = post._embedded?.["wp:term"]?.flat()?.filter((term) => term.taxonomy === "category") || [];
  const author = post._embedded?.author?.[0];

  const preparedContent = includeContent ? prepareWordPressContent(post.content?.rendered) : { html: "", headings: [] };

  return {
    id: post.id,
    slug: post.slug,
    link: post.link,
    date: post.date,
    date_gmt: post.date_gmt || "",
    modified: post.modified,
    title: textOnly(post.title?.rendered),
    excerpt: textOnly(post.excerpt?.rendered),
    content: preparedContent.html,
    headings: preparedContent.headings,
    author: author?.name || "Leadtop",
    categories: categories.map(({ id, name, slug }) => ({ id, name: decodeEntities(name), slug: decodeSlug(slug) })),
    featuredImage: safeUrl(media?.source_url || "", false),
    featuredImageAlt: media?.alt_text || textOnly(post.title?.rendered),
  };
}

async function wordpressFetch(path, tags = ["wordpress-posts"]) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { Accept: "application/json" },
    next: { revalidate: CACHE_SECONDS, tags },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`WordPress API returned ${response.status}`);
  return response;
}

export async function getPosts({ page = 1, perPage = 9, categoryId, search = "" } = {}) {
  try {
    const query = new URLSearchParams({
      _embed: "1",
      page: String(Math.max(1, page)),
      per_page: String(perPage),
      order: "desc",
      orderby: "date",
      status: "publish",
    });
    if (categoryId) query.set("categories", String(categoryId));
    if (search.trim()) query.set("search", search.trim().slice(0, 100));
    const response = await wordpressFetch(`/posts?${query}`);
    const posts = await response.json();
    return {
      posts: posts.map((post) => normalizePost(post)),
      total: Number(response.headers.get("x-wp-total") || posts.length),
      totalPages: Number(response.headers.get("x-wp-totalpages") || 1),
      error: false,
    };
  } catch (error) {
    console.error(`Leadtop blog: ${error instanceof Error ? error.message : "posts request failed"}.`);
    return { posts: [], total: 0, totalPages: 0, error: true };
  }
}

export async function getCategories() {
  try {
    const query = new URLSearchParams({
      _fields: "id,name,slug,count",
      hide_empty: "false",
      order: "desc",
      orderby: "count",
      per_page: "100",
    });
    const response = await wordpressFetch(`/categories?${query}`, ["wordpress-posts", "wordpress-categories"]);
    const categories = await response.json();
    return categories.map(({ id, name, slug, count }) => ({ id, name: decodeEntities(name), slug: decodeSlug(slug), count }));
  } catch (error) {
    console.error(`Leadtop blog: ${error instanceof Error ? error.message : "categories request failed"}.`);
    return [];
  }
}

export async function getPostBySlug(slug) {
  try {
    const query = new URLSearchParams({ _embed: "1", slug, status: "publish" });
    const response = await wordpressFetch(`/posts?${query}`, ["wordpress-posts", `wordpress-post-${slug}`]);
    const posts = await response.json();
    if (!Array.isArray(posts)) {
      throw new Error("WordPress API returned unexpected payload");
    }
    return posts[0] ? normalizePost(posts[0], true) : null;
  } catch (error) {
    console.error(`Leadtop blog: ${error instanceof Error ? error.message : "post request failed"}.`);
    throw error;
  }
}

export async function getNextPost(post) {
  try {
    const baseQuery = {
      _embed: "1",
      exclude: String(post.id),
      per_page: "1",
      order: "desc",
      orderby: "date",
      status: "publish",
    };
    const before = post.date_gmt ? `${post.date_gmt.replace(/Z$/, "")}Z` : post.date;
    const olderQuery = new URLSearchParams(before ? { ...baseQuery, before } : baseQuery);
    let response = await wordpressFetch(`/posts?${olderQuery}`, ["wordpress-posts"]);
    let posts = await response.json();

    if (!posts.length) {
      const fallbackQuery = new URLSearchParams(baseQuery);
      response = await wordpressFetch(`/posts?${fallbackQuery}`, ["wordpress-posts"]);
      posts = await response.json();
    }

    return posts[0] ? normalizePost(posts[0]) : null;
  } catch (error) {
    console.error(`Leadtop blog: ${error instanceof Error ? error.message : "next post request failed"}.`);
    return null;
  }
}

export async function getPostsForSitemap() {
  const posts = [];
  try {
    const firstResponse = await wordpressFetch("/posts?per_page=100&page=1&status=publish&_fields=slug,modified");
    const firstPage = await firstResponse.json();
    if (Array.isArray(firstPage)) posts.push(...firstPage);

    const parsedTotalPages = Number(firstResponse.headers.get("x-wp-totalpages") || 1);
    const totalPages = Math.min(
      Number.isFinite(parsedTotalPages) && parsedTotalPages > 0 ? parsedTotalPages : 1,
      MAX_SITEMAP_PAGES,
    );

    for (let page = 2; page <= totalPages; page += 1) {
      const response = await wordpressFetch(`/posts?per_page=100&page=${page}&status=publish&_fields=slug,modified`);
      const pagePosts = await response.json();
      if (Array.isArray(pagePosts)) posts.push(...pagePosts);
    }

    return posts;
  } catch (error) {
    console.error(`Leadtop blog: ${error instanceof Error ? error.message : "sitemap posts request failed"}.`);
    return posts;
  }
}
