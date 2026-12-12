"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { clickTarget, track } from "@/lib/track";

let lastPageview = { path: "", at: 0 };

/**
 * Records a pageview on every route change and a click for phone / email / WhatsApp /
 * contact-CTA / outbound links and any element with a `data-track="label"` attribute.
 * Mounted once in the root layout; renders nothing.
 */
export default function AnalyticsTracker() {
  const pathname = usePathname();

  useEffect(() => {
    // Guard against the double effect run in React dev mode.
    const now = Date.now();
    if (lastPageview.path === pathname && now - lastPageview.at < 1000) return;
    lastPageview = { path: pathname, at: now };
    track("pageview");
  }, [pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!(e.target instanceof Element)) return;
      const target = clickTarget(e.target);
      if (target) track("click", target);
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return null;
}
