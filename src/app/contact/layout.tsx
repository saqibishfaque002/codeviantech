import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact Us — Software House in Karachi",
  description:
    "Talk to CodvianTech in Karachi, Pakistan about custom software, web, mobile, POS, ERP or cloud projects. Call, WhatsApp or email us — we reply within one business day.",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "Contact CodvianTech — Software Development in Karachi",
    description: "Request a free consultation for your software, ERP, POS, web or mobile app project.",
    url: "/contact",
    images: ["/opengraph-image"],
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
