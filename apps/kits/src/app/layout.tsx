import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { auth } from "@/auth";
import { RouteChrome } from "@/components/layout/route-chrome";
import { Providers } from "@/components/providers";
import { SITE_NAME, SITE_URL, SITE_TAGLINE, CREATOR_NAME, TWITTER_HANDLE } from "@/lib/constants";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${SITE_NAME} — Digital products by ${CREATOR_NAME}`,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_TAGLINE,
  metadataBase: new URL(SITE_URL),
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/apple-icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
  },
  openGraph: {
    title: `${SITE_NAME} — Digital products by ${CREATOR_NAME}`,
    description: SITE_TAGLINE,
    url: SITE_URL,
    siteName: SITE_NAME,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    site: `@${TWITTER_HANDLE}`,
    creator: `@${TWITTER_HANDLE}`,
    title: `${SITE_NAME} — Digital products by ${CREATOR_NAME}`,
    description: SITE_TAGLINE,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();

  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full`}>
      <body
        className="min-h-full flex flex-col antialiased"
        style={{ fontFamily: "var(--font-geist-sans)" }}
      >
        <Providers session={session}>
          <RouteChrome>{children}</RouteChrome>
        </Providers>
        <Analytics />
      </body>
    </html>
  );
}
