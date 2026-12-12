/**
 * Canonical public URL of the website (used for SEO: canonical links, sitemap,
 * robots.txt, Open Graph and JSON-LD). The live site is served from the www host;
 * the apex domain 308-redirects to it.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.codviantech.com").replace(/\/+$/, "");

export const SITE_DESCRIPTION =
  "CodvianTech is a software development company in Karachi, Pakistan. We build custom software, web and mobile apps, ERP and CRM systems, POS software, school ERP, clinic EHR, and cloud solutions for businesses in Pakistan and worldwide.";

/** Only keep real profile links (drop bare placeholders like "https://linkedin.com"). */
export function realProfileLinks(links: (string | undefined)[]): string[] {
  return links.filter((link): link is string => {
    if (!link) return false;
    try {
      return new URL(link).pathname.replace(/\/+$/, "") !== "";
    } catch {
      return false;
    }
  });
}
