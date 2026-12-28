import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SITE } from "@/lib/site";
import { SiteChrome } from "@/components/site-chrome";
import { JsonLd } from "@/components/json-ld";
import { HashRedirect } from "@/components/hash-redirect";
import { SessionKickBanner } from "@/components/session-kick-banner";
import { ThemeProvider } from "@/components/theme-provider";
import { organizationJsonLd, pageMetadata, SEO, websiteJsonLd } from "@/lib/seo";
import { themeBootstrapScript } from "@/lib/theme-script";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark light",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  ...pageMetadata({
    title: SEO.title,
    description: SEO.description,
    path: "/",
  }),
  title: {
    default: SEO.title,
    template: `%s · ${SITE.name}`,
  },
  applicationName: SITE.name,
  authors: [{ name: SITE.name, url: SITE.url }],
  creator: SITE.name,
  publisher: SITE.name,
  category: "education",
  keywords: [
    "dsa course",
    "web development course",
    "ai ml course",
    "first principles programming",
    "hackx",
    "hackx.wtf",
  ],
  formatDetection: { email: false, telephone: false, address: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrapScript }} />
      </head>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <ThemeProvider>
          <HashRedirect />
          <Suspense fallback={null}>
            <SessionKickBanner />
          </Suspense>
          <JsonLd data={organizationJsonLd()} />
          <JsonLd data={websiteJsonLd()} />
          <Suspense
            fallback={
              <div className="flex min-h-full flex-1 flex-col">
                <div className="h-14 sm:h-16" />
                <main className="flex-1">{children}</main>
              </div>
            }
          >
            <SiteChrome>{children}</SiteChrome>
          </Suspense>
        </ThemeProvider>
      </body>
    </html>
  );
}
