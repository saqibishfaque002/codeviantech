import { NextRequest } from "next/server";
import { getDbPool } from "@/lib/db";
import { classifySource, clean, hostOf, isBot, parseBrowser, parseDevice, visitorHash } from "@/lib/analytics";

export const runtime = "nodejs";

const EVENTS = new Set(["pageview", "click", "form_submit"]);
const TARGET_RE = /^[a-z0-9_.:-]{1,64}$/i;
const SESSION_RE = /^[a-f0-9]{32}$/;
const MAX_BODY = 2048;

// Best-effort, per-instance limit (serverless instances do not share memory).
// The real protection is a Cloudflare rate-limit rule on /api/track.
const RATE_LIMIT = 60; // events per visitor per minute
const hits = new Map<string, { count: number; reset: number }>();

function rateLimited(key: string): boolean {
  const now = Date.now();
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  }
  const entry = hits.get(key);
  if (!entry || entry.reset < now) {
    hits.set(key, { count: 1, reset: now + 60_000 });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT;
}

function requestHost(req: NextRequest): string {
  return (req.headers.get("x-forwarded-host") || req.headers.get("host") || "").toLowerCase();
}

/** Only accept beacons sent from our own pages. */
function sameOrigin(req: NextRequest): boolean {
  const host = requestHost(req);
  const source = req.headers.get("origin") || req.headers.get("referer");
  if (!host || !source) return false;
  try {
    return new URL(source).host.toLowerCase() === host;
  } catch {
    return false;
  }
}

function clientIp(req: NextRequest): string {
  return (
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

function country(req: NextRequest): string | null {
  const code = (req.headers.get("cf-ipcountry") || req.headers.get("x-vercel-ip-country") || "").toUpperCase();
  return /^[A-Z]{2}$/.test(code) && code !== "XX" && code !== "T1" ? code : null;
}

const noContent = () => new Response(null, { status: 204 });

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return new Response(null, { status: 403 });

  const raw = await req.text();
  if (raw.length > MAX_BODY) return new Response(null, { status: 413 });

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!body || typeof body !== "object") return new Response(null, { status: 400 });

  const event = clean(body.event, 16);
  const rawPath = clean(body.path, 1000);
  if (!event || !EVENTS.has(event) || !rawPath || !rawPath.startsWith("/")) {
    return new Response(null, { status: 400 });
  }

  const path = rawPath.split(/[?#]/)[0].slice(0, 255) || "/";
  if (path.startsWith("/admin") || path.startsWith("/api")) return noContent();

  const target = clean(body.target, 64);
  if (event === "click" && (!target || !TARGET_RE.test(target))) return new Response(null, { status: 400 });
  if (target && !TARGET_RE.test(target)) return new Response(null, { status: 400 });

  const ua = req.headers.get("user-agent") || "";
  if (isBot(ua)) return noContent();

  const visitorId = visitorHash(clientIp(req), ua);
  if (rateLimited(visitorId)) return new Response(null, { status: 429 });

  const session = clean(body.session, 32);
  const ownHost = hostOf(`https://${requestHost(req)}`);
  let referrerHost = hostOf(clean(body.referrer, 500));
  if (referrerHost && referrerHost === ownHost) referrerHost = null;
  const utmSource = clean(body.utm_source, 64);
  const utmMedium = clean(body.utm_medium, 64);
  const utmCampaign = clean(body.utm_campaign, 64);

  try {
    await getDbPool().execute(
      `INSERT INTO analytics_events
        (event, visitor_id, session_id, path, target, referrer_host, source,
         utm_source, utm_medium, utm_campaign, country, device, browser, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())`,
      [
        event,
        visitorId,
        session && SESSION_RE.test(session) ? session : null,
        path,
        target,
        referrerHost,
        classifySource(referrerHost, utmSource, utmMedium),
        utmSource,
        utmMedium,
        utmCampaign,
        country(req),
        parseDevice(ua),
        parseBrowser(ua),
      ]
    );
  } catch (err) {
    // Analytics must never break the site: log and carry on.
    console.error("[api/track] insert failed:", err);
  }

  return noContent();
}
