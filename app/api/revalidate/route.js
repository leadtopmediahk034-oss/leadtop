import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };
const SLUG_PATTERN = /^(?:[a-z0-9]|%[0-9a-f]{2})(?:[a-z0-9-]|%[0-9a-f]{2}){0,299}$/i;

function secureEqual(received, expected) {
  const left = createHash("sha256").update(String(received || "")).digest();
  const right = createHash("sha256").update(String(expected || "")).digest();
  return timingSafeEqual(left, right);
}

export async function POST(request) {
  const secret = process.env.WORDPRESS_REVALIDATE_SECRET;
  if (!secret) {
    return NextResponse.json(
      { success: false, message: "刷新服务尚未配置。" },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }

  const authorization = request.headers.get("authorization") || "";
  const received = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!secureEqual(received, secret)) {
    return NextResponse.json(
      { success: false, message: "无权执行刷新。" },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const rawBody = await request.json().catch(() => ({}));
  const body = rawBody && typeof rawBody === "object" ? rawBody : {};
  const slug = typeof body.slug === "string" && SLUG_PATTERN.test(body.slug) ? body.slug : "";

  revalidateTag("wordpress-posts", "max");
  revalidatePath("/blog");
  revalidatePath("/sitemap.xml");
  if (slug) {
    revalidateTag(`wordpress-post-${slug}`, "max");
    revalidatePath(`/blog/${slug}`);
  }

  return NextResponse.json(
    { success: true, revalidated: true, slug: slug || null, timestamp: new Date().toISOString() },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}
