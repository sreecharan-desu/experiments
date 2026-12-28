import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import LayoutContent from "@/components/LayoutContent";
import { BoardThemeProvider } from "@/lib/boardTheme";
import { Toaster } from "@/components/ui/Toaster";

const demoFont = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-demo",
  preload: true,
});

const SITE_URL = "https://www.vinirjichess.org";
const SITE_TITLE = "Vinirji Chess";
const SITE_TAGLINE = "Chess for students and coaches.";
const SITE_DESCRIPTION =
  "Play the computer, sit a tactic, keep a rating. Chess for class, teams, and homework at Vinirji Chess.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_TITLE} • ${SITE_TAGLINE.replace(/\.$/, "")}`,
    template: "%s • Vinirji Chess",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_TITLE,
  authors: [{ name: "Vinirji Chess", url: SITE_URL }],
  creator: "Vinirji Chess",
  publisher: "Vinirji Chess",
  keywords: [
    "chess",
    "Vinirji Chess",
    "puzzles",
    "students",
    "coaches",
    "online chess",
  ],
  category: "education",
  manifest: "/manifest.webmanifest",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "/",
    siteName: SITE_TITLE,
    title: `${SITE_TITLE} — ${SITE_TAGLINE.replace(/\.$/, "")}`,
    description: SITE_DESCRIPTION,
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "vinirjichess" }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_TITLE} — ${SITE_TAGLINE.replace(/\.$/, "")}`,
    description: SITE_DESCRIPTION,
    images: ["/opengraph-image"],
  },
  appleWebApp: {
    capable: true,
    title: SITE_TITLE,
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/logo.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/logo.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#1d4ed8",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={demoFont.variable}>
      <body className="bg-canvas text-ink antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-pill focus:border focus:border-ink/20 focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-medium"
        >
          Skip to content
        </a>
        <BoardThemeProvider>
          <AuthProvider>
            <LayoutContent>{children}</LayoutContent>
          </AuthProvider>
          <Toaster />
        </BoardThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
