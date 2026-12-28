import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { CookieBar } from "@/components/cookie-bar";
import { JsonLd } from "@/components/json-ld";
import { THEME_SCRIPT } from "@/lib/theme";
import { site } from "@/lib/site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const title = "EigenH AI — The Healthcare AI Agent Operating System";
const description =
  "AI agents that answer patient calls around the clock, schedule into your practice-management system, and hand the complex cases to your team.";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: title,
    template: "%s | EigenH AI",
  },
  description,
  applicationName: site.name,
  authors: [{ name: site.legalName, url: site.url }],
  creator: site.legalName,
  publisher: site.legalName,
  category: "healthcare",
  keywords: [
    "EigenH AI",
    "healthcare AI agent",
    "dental AI front desk",
    "AI appointment scheduling",
    "HIPAA",
    "NexHealth",
    "patient call answering",
    "dental practice management",
  ],
  alternates: {
    canonical: "/",
    types: {
      "application/rss+xml": "/blog/feed.xml",
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: site.url,
    siteName: site.name,
    title,
    description,
  },
  twitter: {
    card: "summary_large_image",
    site: "@EigenH_AI",
    creator: "@EigenH_AI",
    title,
    description,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/apple-icon", type: "image/png", sizes: "180x180" }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} min-h-full bg-background text-foreground antialiased`}
      >
        <JsonLd />
        <Header />
        <main id="main-content" className="pt-16">
          {children}
        </main>
        <Footer />
        <CookieBar />
      </body>
    </html>
  );
}
