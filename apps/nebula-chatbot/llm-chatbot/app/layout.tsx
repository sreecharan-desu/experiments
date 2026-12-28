import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { SiteDock } from "./components/SiteDock";

export const metadata: Metadata = {
  title: "nebula — local llm api",
  description:
    "Chat, code, and web search on small models over Oracle Cloud — with an OpenAI-compatible API.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>
          {children}
          <SiteDock />
        </Providers>
      </body>
    </html>
  );
}
