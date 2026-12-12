import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Software Development Services in Karachi, Pakistan",
  description:
    "Custom software engineering, web and mobile apps, ERP and CRM systems, MVP product development, cloud and DevOps, and ongoing support from CodvianTech in Karachi, Pakistan.",
  alternates: { canonical: "/services" },
  openGraph: {
    title: "Software Development Services — CodvianTech",
    description: "Custom software, web and mobile apps, ERP/CRM, cloud and DevOps for businesses in Pakistan and worldwide.",
    url: "/services",
    images: ["/opengraph-image"],
  },
};

export default function ServicesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
