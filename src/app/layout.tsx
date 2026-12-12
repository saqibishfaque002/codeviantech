import type { Metadata } from "next";
import { DM_Sans, Manrope } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import { ToastProvider } from "@/context/ToastContext";
import { SettingsProvider } from "@/context/SettingsContext";
import { getSiteSettings, getPublishedServices, getPublishedSolutions } from "@/lib/settings";
import { SITE_URL, SITE_DESCRIPTION, realProfileLinks } from "@/lib/site";

// Enforce 100% dynamic rendering with zero stale caching
export const dynamic = "force-dynamic";
export const revalidate = 0;

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  weight: ["400", "500", "600", "700"],
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  weight: ["400", "500", "600", "700", "800"],
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const companyName = settings.company_name || "CodvianTech";
  const ogTitle = `${companyName} — Software Development Company in Karachi, Pakistan`;

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: `${companyName} | Software Development Company in Karachi, Pakistan`,
      template: `%s | ${companyName}`,
    },
    description: SITE_DESCRIPTION,
    applicationName: companyName,
    keywords: [
      "CodvianTech",
      "Codvian Tech",
      "software house in Karachi",
      "software development company in Karachi",
      "custom software development Pakistan",
      "web development company Karachi",
      "mobile app development Karachi",
      "ERP software Pakistan",
      "POS software Pakistan",
      "school management software Pakistan",
      "clinic management software",
      "cloud and DevOps services",
    ],
    authors: [{ name: `${companyName} Engineering Team`, url: SITE_URL }],
    creator: companyName,
    publisher: companyName,
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      locale: "en_US",
      url: "/",
      siteName: companyName,
      title: ogTitle,
      description: SITE_DESCRIPTION,
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: SITE_DESCRIPTION,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
    },
    category: "technology",
    icons: {
      icon: [
        { url: "/assets/brand/favicon.ico" },
        { url: "/assets/brand/favicon-16x16.png", sizes: "16x16", type: "image/png" },
        { url: "/assets/brand/favicon-32x32.png", sizes: "32x32", type: "image/png" },
        { url: "/assets/brand/favicon-48x48.png", sizes: "48x48", type: "image/png" },
      ],
      apple: [{ url: "/assets/brand/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
      other: [{ rel: "apple-touch-icon-precomposed", url: "/assets/brand/apple-touch-icon-precomposed.png" }],
    },
    manifest: "/assets/brand/site.webmanifest",
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, services, solutions] = await Promise.all([
    getSiteSettings(),
    getPublishedServices(),
    getPublishedSolutions(),
  ]);
  const companyName = settings.company_name || "CodvianTech";
  const orgId = `${SITE_URL}/#organization`;
  const offers = [...services, ...solutions].map((item) => ({
    "@type": "Offer",
    itemOffered: {
      "@type": "Service",
      name: item.title,
      description: item.summary,
      provider: { "@id": orgId },
      areaServed: ["PK", "Worldwide"],
    },
  }));

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Organization", "ProfessionalService"],
        "@id": orgId,
        name: companyName,
        alternateName: ["Codvian Tech", "Codvian Technologies"],
        url: SITE_URL,
        logo: `${SITE_URL}/assets/brand/logo-primary.png`,
        image: `${SITE_URL}/opengraph-image`,
        description: SITE_DESCRIPTION,
        slogan: settings.site_tagline,
        email: settings.contact_email,
        telephone: settings.contact_phone,
        address: {
          "@type": "PostalAddress",
          addressLocality: "Karachi",
          addressRegion: "Sindh",
          addressCountry: "PK",
        },
        areaServed: [
          { "@type": "City", name: "Karachi" },
          { "@type": "Country", name: "Pakistan" },
          { "@type": "Place", name: "Worldwide" },
        ],
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "sales",
          email: settings.contact_email,
          telephone: settings.contact_phone,
          url: `${SITE_URL}/contact`,
          areaServed: ["PK", "Worldwide"],
          availableLanguage: ["English", "Urdu"],
        },
        knowsAbout: [
          "Custom software development",
          "Web application development",
          "Mobile app development",
          "ERP and CRM systems",
          "Point of sale software",
          "School management software",
          "Cloud infrastructure and DevOps",
        ],
        ...(offers.length > 0 && {
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: `${companyName} Services`,
            itemListElement: offers,
          },
        }),
        sameAs: realProfileLinks([settings.social_github, settings.social_linkedin, settings.social_twitter]),
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: companyName,
        description: SITE_DESCRIPTION,
        publisher: { "@id": orgId },
        inLanguage: "en",
      },
    ],
  };

  return (
    <html lang="en" className={`dark ${dmSans.variable} ${manrope.variable}`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
        />
        <link rel="icon" href="/assets/brand/favicon.ico" sizes="any" />
        <link rel="icon" type="image/png" sizes="16x16" href="/assets/brand/favicon-16x16.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/assets/brand/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="48x48" href="/assets/brand/favicon-48x48.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="/assets/brand/apple-touch-icon.png" />
        <link rel="apple-touch-icon-precomposed" sizes="180x180" href="/assets/brand/apple-touch-icon-precomposed.png" />
        <link rel="manifest" href="/assets/brand/site.webmanifest" />
        <meta name="theme-color" content="#090D16" />
        <meta name="msapplication-TileColor" content="#090D16" />
        <style dangerouslySetInnerHTML={{ __html: `
          nextjs-portal,
          [data-nextjs-dev-tools-button],
          [data-nextjs-dev-tools-trigger],
          [data-next-badge],
          div[data-nextjs-dev-tools],
          div[data-nextjs-router-panel],
          button[data-nextjs-dev-tools-button] {
            display: none !important;
            visibility: hidden !important;
            opacity: 0 !important;
            pointer-events: none !important;
          }
        `}} />
      </head>
      <body className="bg-brand-bg text-brand-text min-h-screen flex flex-col font-sans antialiased selection:bg-brand-blue/30 selection:text-white relative">
        <div className="fixed inset-0 bg-grid-pattern bg-dot-fade pointer-events-none z-0 opacity-40" />
        <SettingsProvider settings={settings}>
          <ToastProvider>
            <Navbar settings={settings} />
            <main className="flex-1 relative z-10">{children}</main>
            <Footer settings={settings} />
            <AnalyticsTracker />
          </ToastProvider>
        </SettingsProvider>
      </body>
    </html>
  );
}
