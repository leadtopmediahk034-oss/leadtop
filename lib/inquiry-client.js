const ATTRIBUTION_KEY = "leadtop_inquiry_attribution_v1";
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];
const SUBMIT_TIMEOUT_MS = 15000;

function readStoredAttribution() {
  try {
    return JSON.parse(window.sessionStorage.getItem(ATTRIBUTION_KEY) || "null");
  } catch {
    return null;
  }
}

export function captureInquiryAttribution() {
  if (typeof window === "undefined") return {};

  const url = new URL(window.location.href);
  const currentUtms = {};
  const cleanParams = new URLSearchParams();
  let hasCurrentUtm = false;

  UTM_KEYS.forEach((key) => {
    const value = url.searchParams.get(key) || "";
    currentUtms[key] = value;
    if (value) {
      hasCurrentUtm = true;
      cleanParams.set(key, value);
    }
  });

  const stored = readStoredAttribution();
  if (stored?.landing_url && !hasCurrentUtm) return stored;

  const cleanQuery = cleanParams.toString();
  const attribution = {
    landing_url: cleanQuery ? `${url.origin}${url.pathname}?${cleanQuery}` : `${url.origin}${url.pathname}`,
    referrer: document.referrer || stored?.referrer || "",
    ...currentUtms,
  };

  try {
    window.sessionStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(attribution));
  } catch {
    // Privacy modes can block session storage; submission still uses current-page data.
  }

  return attribution;
}

export function getInquiryAttribution() {
  if (typeof window === "undefined") return {};

  const stored = captureInquiryAttribution();
  return {
    ...stored,
    source_page: `${window.location.pathname}${window.location.search}`,
  };
}

export async function submitInquiry(form, formType) {
  const formData = new FormData(form);
  const payload = Object.fromEntries(
    Array.from(formData.entries(), ([key, value]) => [key, typeof value === "string" ? value.trim() : value]),
  );
  const consentValue = formData.get("consent");
  payload.consent = consentValue === "true" || consentValue === "on";

  let response;
  try {
    response = await fetch("/api/inquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...payload,
        ...getInquiryAttribution(),
        form_type: formType,
      }),
      signal: AbortSignal.timeout(SUBMIT_TIMEOUT_MS),
    });
  } catch (error) {
    if (error && (error.name === "TimeoutError" || error.name === "AbortError")) {
      throw new Error("提交超时，请检查网络后重试或直接联系我们。");
    }
    throw error;
  }

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.message || "提交暂时失败，请稍后重试或直接联系我们。");
  }

  return result;
}
