import type { Metadata, Viewport } from "next";
import { Overpass, Overpass_Mono } from "next/font/google";
import localFont from "next/font/local";
import Script from "next/script";
import { education, profile, siteUrl, socials } from "@/lib/content";
import "./globals.css";

// Overpass descends from Highway Gothic, the lettering of road signs.
const overpass = Overpass({ variable: "--font-overpass", subsets: ["latin", "latin-ext"] });
const overpassMono = Overpass_Mono({ variable: "--font-overpass-mono", subsets: ["latin"] });
// Overpass Black stood up tall, the way letters are painted on tarmac. Written by scripts/bake-font.py.
const tarmac = localFont({ src: "./fonts/tarmac.woff2", variable: "--font-tarmac", weight: "900" });

const TITLE = `${profile.name}, software engineer`;
const DESCRIPTION =
  "Backend systems and applied AI. See 947 road users my own system tracked, race two payments through a toll gate, size a trade and clean up dictation, all in the page.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  metadataBase: new URL(siteUrl),
  alternates: { canonical: "/" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/",
    siteName: profile.name,
    type: "website",
    locale: "en_IN",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#131418",
};

// Structured data so search engines connect the site, GitHub and LinkedIn to one person.
const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  url: siteUrl,
  jobTitle: "Software Engineer",
  alumniOf: { "@type": "CollegeOrUniversity", name: education.school },
  sameAs: socials.map((s) => s.href),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${overpass.variable} ${overpassMono.variable} ${tarmac.variable} antialiased`}
    >
      <body>
        {children}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c") }}
        />
        <Script
          id="signal-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            // The opening light shows once per visit, at the top of the page, unless motion is reduced.
            __html: `(function(){try{if(!location.hash&&!sessionStorage.getItem("signal")&&!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.signal="on";}catch(e){}})();`,
          }}
        />
      </body>
    </html>
  );
}
