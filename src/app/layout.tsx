import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter, JetBrains_Mono, Reenie_Beanie } from "next/font/google";
import { site, about } from "@/data/site";
import "./globals.css";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
  axes: ["opsz"],
  display: "swap",
});
const body = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });
const hand = Reenie_Beanie({ subsets: ["latin"], weight: "400", variable: "--font-hand", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: site.seo.title,
  description: site.seo.description,
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  keywords: [
    "Rishab Lakhotra", "AI Engineer", "Machine Learning Engineer", "LLM", "Generative AI",
    "Agentic AI", "RAG", "Forward Deployed Engineer", "Computer Vision", "YOLOv8", "Los Angeles",
  ],
  alternates: { canonical: "/" },
  robots: { index: true, follow: true, "max-image-preview": "large" } as Metadata["robots"],
  openGraph: {
    type: "profile",
    url: "/",
    siteName: site.name,
    title: site.seo.ogTitle,
    description: site.seo.ogDescription,
    locale: "en_US",
    firstName: "Rishab",
    lastName: "Lakhotra",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Rishab Lakhotra, AI / ML Engineer, with an exploded laptop" }],
  },
  twitter: { card: "summary_large_image", title: site.seo.ogTitle, description: site.seo.ogDescription, images: ["/og.png"] },
  icons: { apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": `${site.url}/#website`, url: site.url, name: site.name, inLanguage: "en" },
    {
      "@type": "Person",
      "@id": `${site.url}/#person`,
      name: site.name,
      url: site.url,
      jobTitle: site.role,
      email: `mailto:${site.email}`,
      address: { "@type": "PostalAddress", addressLocality: "Los Angeles", addressRegion: "CA", addressCountry: "US" },
      alumniOf: about.education.map((e) => ({ "@type": "CollegeOrUniversity", name: e.school })),
      knowsAbout: ["Large Language Models", "Agentic AI", "Retrieval-Augmented Generation", "LLM evaluation", "Computer Vision", "Machine Learning"],
      sameAs: Object.values(site.links).filter((u) => !u.includes("TODO")),
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable} ${hand.variable}`}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        {children}
      </body>
    </html>
  );
}
