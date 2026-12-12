/**
 * Browser-side analytics helper. Sends events to /api/track (stored in `analytics_events`,
 * shown in the admin Traffic page). Safe to call anywhere on the client; it never throws.
 */

type TrackEvent = "pageview" | "click" | "form_submit";

const SESSION_KEY = "cvt_session";
const ATTRIBUTION_KEY = "cvt_attribution";

function randomId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID().replace(/-/g, "");
  return Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
}

/** Session id + landing attribution (referrer and UTM), kept for the whole tab session. */
function sessionInfo(): { session: string; attribution: Record<string, string> } {
  try {
    let session = sessionStorage.getItem(SESSION_KEY);
    let attribution = JSON.parse(sessionStorage.getItem(ATTRIBUTION_KEY) || "null");
    if (!session || !attribution) {
      session = randomId();
      const params = new URLSearchParams(window.location.search);
      const referrer = document.referrer && new URL(document.referrer).host !== window.location.host ? document.referrer : "";
      attribution = {
        referrer,
        utm_source: params.get("utm_source") || "",
        utm_medium: params.get("utm_medium") || "",
        utm_campaign: params.get("utm_campaign") || "",
      };
      sessionStorage.setItem(SESSION_KEY, session);
      sessionStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(attribution));
    }
    return { session, attribution };
  } catch {
    return { session: "", attribution: {} };
  }
}

function trackingDisabled(): boolean {
  return (
    typeof window === "undefined" ||
    navigator.doNotTrack === "1" ||
    window.location.pathname.startsWith("/admin")
  );
}

export function track(event: TrackEvent, target?: string): void {
  try {
    if (trackingDisabled()) return;
    const { session, attribution } = sessionInfo();
    const body = JSON.stringify({ event, target, path: window.location.pathname, session, ...attribution });

    if (navigator.sendBeacon && navigator.sendBeacon("/api/track", body)) return;
    fetch("/api/track", { method: "POST", body, keepalive: true }).catch(() => {});
  } catch {
    // analytics must never break the page
  }
}

/** Work out a click label from the clicked element, or null if it is not worth tracking. */
export function clickTarget(element: Element): string | null {
  const tagged = element.closest<HTMLElement>("[data-track]");
  if (tagged?.dataset.track) return tagged.dataset.track;

  const link = element.closest<HTMLAnchorElement>("a[href]");
  if (!link) return null;
  const href = link.getAttribute("href") || "";

  if (href.startsWith("tel:")) return "phone";
  if (href.startsWith("mailto:")) return "email";
  if (/wa\.me|whatsapp/i.test(href)) return "whatsapp";

  try {
    const url = new URL(link.href);
    if (url.host !== window.location.host) return `outbound:${url.hostname.replace(/^www\./, "")}`.slice(0, 64);
    if (url.pathname === "/contact") return "cta_contact";
  } catch {
    return null;
  }
  return null;
}
