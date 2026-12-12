// Server-only: imported by src/app/api/track/route.ts.
import { createHash } from "crypto";

/** Server-side helpers for /api/track. Nothing here stores or returns a raw IP. */

const BOT_RE =
  /bot|crawl|spider|slurp|headless|preview|lighthouse|pingdom|uptime|monitor|curl|wget|python|axios|node-fetch|go-http|java\/|httpclient|scrapy|facebookexternalhit|embedly/i;

export function isBot(ua: string): boolean {
  return !ua || BOT_RE.test(ua);
}

export function parseDevice(ua: string): "desktop" | "mobile" | "tablet" {
  if (/ipad|tablet|kindle|silk|android(?!.*mobile)/i.test(ua)) return "tablet";
  if (/mobi|iphone|ipod|android/i.test(ua)) return "mobile";
  return "desktop";
}

export function parseBrowser(ua: string): string {
  if (/edg\//i.test(ua)) return "Edge";
  if (/opr\/|opera/i.test(ua)) return "Opera";
  if (/samsungbrowser/i.test(ua)) return "Samsung Internet";
  if (/firefox|fxios/i.test(ua)) return "Firefox";
  if (/chrome|crios|chromium/i.test(ua)) return "Chrome";
  if (/safari/i.test(ua)) return "Safari";
  return "Other";
}

const AI_HOSTS = /(^|\.)(chatgpt\.com|openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com|you\.com|phind\.com)$/i;
const SEARCH_HOSTS = /(^|\.)(google\.[a-z.]+|bing\.com|yahoo\.com|duckduckgo\.com|yandex\.[a-z.]+|baidu\.com|ecosia\.org|brave\.com)$/i;
const SOCIAL_HOSTS =
  /(^|\.)(facebook\.com|fb\.com|instagram\.com|linkedin\.com|lnkd\.in|t\.co|twitter\.com|x\.com|youtube\.com|tiktok\.com|pinterest\.com|reddit\.com|whatsapp\.com|wa\.me)$/i;

/** Classify where a visit came from: campaign | paid | ai | search | social | referral | direct. */
export function classifySource(referrerHost: string | null, utmSource: string | null, utmMedium: string | null): string {
  if (utmMedium && /cpc|ppc|paid|ads?/i.test(utmMedium)) return "paid";
  if (utmSource) return "campaign";
  if (!referrerHost) return "direct";
  if (AI_HOSTS.test(referrerHost)) return "ai";
  if (SEARCH_HOSTS.test(referrerHost)) return "search";
  if (SOCIAL_HOSTS.test(referrerHost)) return "social";
  return "referral";
}

/** Anonymous visitor id: sha256(salt + UTC day + ip + ua), 32 hex chars. Changes daily, never reversible to an IP. */
export function visitorHash(ip: string, ua: string): string {
  const salt = process.env.ANALYTICS_SALT || "codviantech-analytics";
  const day = new Date().toISOString().slice(0, 10);
  return createHash("sha256").update(`${salt}|${day}|${ip}|${ua}`).digest("hex").slice(0, 32);
}

/** Trim a value to a string of at most `max` chars, or null when empty/not a string. */
export function clean(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().slice(0, max);
  return trimmed === "" ? null : trimmed;
}

/** Hostname of a URL (lower-case, without "www."), or null. */
export function hostOf(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "").slice(0, 120) || null;
  } catch {
    return null;
  }
}
