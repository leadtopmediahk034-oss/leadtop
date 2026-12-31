import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 5;
const MAX_BODY_BYTES = 32 * 1024;
const MAX_RATE_LIMIT_ENTRIES = 500;
const rateLimitStore = new Map();

const FIELD_LIMITS = {
  name: 250,
  phone: 250,
  wechat: 250,
  email: 254,
  company: 250,
  contact: 250,
  website: 2048,
  product: 250,
  business_type: 250,
  problem: 5000,
  needs: 5000,
  form_type: 250,
  source_page: 250,
  landing_url: 2048,
  referrer: 2048,
  utm_source: 250,
  utm_medium: 250,
  utm_campaign: 250,
  utm_term: 250,
  utm_content: 250,
};

function json(message, status, extra = {}) {
  return NextResponse.json(
    { success: status < 400, message, ...extra },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function isAllowedOrigin(request) {
  const secFetchSite = request.headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (secFetchSite === "cross-site") return false;

  const originHeader = request.headers.get("origin")?.trim();
  if (!originHeader) return true;

  let parsedOrigin;
  try {
    parsedOrigin = new URL(originHeader);
  } catch {
    return false;
  }

  const normalizedOrigin = parsedOrigin.origin.toLowerCase();
  const allowed = new Set([
    "https://www.leadtopmedia.com",
    "https://leadtopmedia.com",
  ]);

  if (process.env.NEXT_PUBLIC_SITE_URL) {
    try {
      allowed.add(new URL(process.env.NEXT_PUBLIC_SITE_URL).origin.toLowerCase());
    } catch {
      // Ignore malformed NEXT_PUBLIC_SITE_URL.
    }
  }

  const host = (request.headers.get("x-forwarded-host") || request.headers.get("host") || "")
    .split(",")[0]
    .trim()
    .toLowerCase();
  if (host) {
    allowed.add(`https://${host}`);
    if (process.env.NODE_ENV !== "production") {
      allowed.add(`http://${host}`);
    }
  }

  if (allowed.has(normalizedOrigin)) return true;

  if (
    process.env.NODE_ENV !== "production"
    && parsedOrigin.protocol === "http:"
    && (parsedOrigin.hostname === "localhost" || parsedOrigin.hostname === "127.0.0.1")
  ) {
    return true;
  }

  return false;
}

function clientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded;
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || null;
}

function isRateLimited(ip) {
  if (ip === null) return false;

  const now = Date.now();
  const recent = (rateLimitStore.get(ip) || []).filter((timestamp) => now - timestamp < WINDOW_MS);
  recent.push(now);
  rateLimitStore.delete(ip);
  rateLimitStore.set(ip, recent);

  if (rateLimitStore.size > MAX_RATE_LIMIT_ENTRIES) {
    for (const [key, timestamps] of rateLimitStore) {
      if (!timestamps.some((timestamp) => now - timestamp < WINDOW_MS)) {
        rateLimitStore.delete(key);
      }
    }
    while (rateLimitStore.size > MAX_RATE_LIMIT_ENTRIES) {
      const oldestKey = rateLimitStore.keys().next().value;
      if (oldestKey === undefined) break;
      rateLimitStore.delete(oldestKey);
    }
  }

  return recent.length > MAX_REQUESTS;
}

function normalizePayload(input) {
  const payload = {};

  for (const [field, maxLength] of Object.entries(FIELD_LIMITS)) {
    const value = input[field];
    if (typeof value === "string" && value.trim()) payload[field] = value.trim().slice(0, maxLength);
  }

  if (!payload.business_type && typeof input.businessType === "string") {
    payload.business_type = input.businessType.trim().slice(0, FIELD_LIMITS.business_type);
  }
  if (!payload.website && typeof input.site === "string") {
    payload.website = input.site.trim().slice(0, FIELD_LIMITS.website);
  }

  return payload;
}

function validHttpUrl(value) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isValidWordPressUrl(value) {
  if (!value) return false;
  try {
    const url = new URL(value);
    if (url.protocol === "https:") return true;
    if (
      process.env.NODE_ENV !== "production"
      && url.protocol === "http:"
      && (url.hostname === "localhost" || url.hostname === "127.0.0.1")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function POST(request) {
  if (!isAllowedOrigin(request)) return json("禁止跨站提交。", 403);

  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return json("不支持的请求格式。", 415);
  }

  const headerLen = Number(request.headers.get("content-length"));
  if (Number.isFinite(headerLen) && headerLen > MAX_BODY_BYTES) {
    return json("提交内容过长。", 413);
  }

  let rawBody;
  try {
    rawBody = await request.text();
  } catch {
    return json("提交格式无效。", 400);
  }
  if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
    return json("提交内容过长。", 413);
  }

  let input;
  try {
    input = JSON.parse(rawBody);
  } catch {
    return json("提交格式无效。", 400);
  }

  if (!input || typeof input !== "object" || Array.isArray(input)) return json("提交格式无效。", 400);
  if (typeof input.website_confirm === "string" && input.website_confirm.trim()) {
    return json("提交成功，我们会尽快与您联系。", 200);
  }

  const ip = clientIp(request);
  if (isRateLimited(ip)) return json("提交过于频繁，请稍后再试。", 429);

  const consent = input.consent === true || input.consent === "true" || input.consent === "on";
  if (!consent) {
    return json("请先阅读并同意《隐私政策》。", 400);
  }

  const payload = normalizePayload(input);
  payload.consent = true;

  if (!payload.name || (!payload.contact && !payload.phone && !payload.email)) {
    return json("请填写姓名和至少一种联系方式。", 400);
  }
  if (payload.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
    return json("请填写有效的邮箱地址。", 400);
  }
  for (const field of ["website", "landing_url", "referrer"]) {
    if (!validHttpUrl(payload[field])) return json("请填写有效的网址。", 400);
  }

  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (turnstileSecret) {
    const token = typeof input.cf_turnstile_response === "string" ? input.cf_turnstile_response.trim() : "";
    if (!token) {
      return json("请完成人机验证后再提交。", 400);
    }
    try {
      const verifyBody = new URLSearchParams({
        secret: turnstileSecret,
        response: token,
      });
      if (ip) verifyBody.set("remoteip", ip);
      const verifyResponse = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: verifyBody.toString(),
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      });
      const verifyResult = await verifyResponse.json().catch(() => ({}));
      if (!verifyResponse.ok || verifyResult.success !== true) {
        return json("人机验证未通过，请刷新后重试。", 403);
      }
    } catch (error) {
      console.error(`Leadtop inquiries: turnstile check failed (${error instanceof Error ? error.name : "error"}).`);
      return json("人机验证失败，请稍后重试。", 403);
    }
  }

  const wordpressUrl = process.env.WORDPRESS_URL?.replace(/\/+$/, "");
  const apiUser = process.env.WP_API_USER;
  const appPassword = process.env.WP_APP_PASSWORD;
  if (!wordpressUrl || !apiUser || !appPassword || !isValidWordPressUrl(wordpressUrl)) {
    console.error("Leadtop inquiries: missing or invalid WordPress server environment variables.");
    return json("询盘服务尚未配置完成，请稍后重试。", 503);
  }

  try {
    const upstream = await fetch(`${wordpressUrl}/wp-json/leadtop/v1/inquiries`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${apiUser}:${appPassword}`).toString("base64")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    const result = await upstream.json().catch(() => ({}));

    if (!upstream.ok) {
      const wpCode = typeof result?.code === "string"
        ? result.code.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64)
        : "unknown";
      console.error(`Leadtop inquiries: WordPress returned ${upstream.status} (${wpCode}).`);
      if (upstream.status >= 400 && upstream.status < 500) {
        return json("提交信息格式有误，请检查邮箱、网址及必填项后重试。", 400);
      }
      return json("提交暂时失败，请稍后重试或直接联系我们。", 502);
    }

    return json(result.message || "提交成功，我们会尽快与您联系。", 201, {
      inquiry_id: result.inquiry_id,
      submitted_at: result.submitted_at,
    });
  } catch (error) {
    console.error(`Leadtop inquiries: ${error instanceof Error ? error.name : "upstream request failed"}.`);
    return json("提交暂时失败，请稍后重试或直接联系我们。", 502);
  }
}
