import { Fraunces, Outfit, Syne } from "next/font/google";
import type { Metadata, Viewport } from "next";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

export const metadata: Metadata = {
  title: "you're invited — sreecharan's party",
  description:
    "The door is open. The ice is melting. Come in — you're already on the list.",
  openGraph: {
    title: "you're invited — sreecharan's party",
    description: "The door is open. Come in.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#09070a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${syne.variable} ${outfit.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
