import { Geist, Geist_Mono, Jura, EB_Garamond } from 'next/font/google';
import './globals.css';
import { Analytics } from '@vercel/analytics/react';
import BalloonsOverlay from '@/components/shared/BalloonsOverlay';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { DottedSurface } from '@/components/ui/dotted-surface';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });
const jura = Jura({ variable: '--font-jura', subsets: ['latin'], weight: ['300', '400', '700'] });
const ebGaramond = EB_Garamond({
  variable: '--font-eb-garamond',
  subsets: ['latin'],
  style: ['italic', 'normal'],
  weight: ['400', '500', '600', '700', '800'],
});

export const metadata: any = {
  metadataBase: new URL('https://sreecharandesu.in'),
  title: 'sreecharan desu',
  description:
    "sreecharan desu — full-stack engineer specializing in backend systems - the logic behind apps, API design - making systems talk to each other, and scalable architectures - building things that don't break under pressure. Final year undergraduate.",
  keywords: [
    'sreecharan desu',
    'full-stack engineer',
    'backend engineer',
    'systems architecture',
    'distributed systems',
    'final year ug',
    'developer portfolio',
  ],
  icons: { icon: '/favicon.ico' },
  openGraph: {
    title: 'sreecharan desu',
    description:
      "sreecharan desu — full-stack engineer specializing in backend systems - the logic behind apps, API design - making systems talk to each other, and scalable architectures - building things that don't break under pressure. Final year undergraduate.",
    url: 'https://sreecharandesu.in/',
    siteName: 'sreecharan desu',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'sreecharan desu — full-stack engineer',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'sreecharan desu',
    description:
      "sreecharan desu — full-stack engineer specializing in backend systems - the logic behind apps, API design - making systems talk to each other, and scalable architectures - building things that don't break under pressure. Final year undergraduate.",
    images: ['/og-image.png'],
  },
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=EB+Garamond:wght@400;500;600&family=Inter:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
        <link rel="shortcut icon" href="/favicon.ico" />
        <meta name="theme-color" content="#000000" />
        <meta
          name="google-site-verification"
          content="koNSYWvj-OocClKflR2QfftPUCohXsaExIJ9ZVH0KBQ"
        />
        <link rel="preload" as="image" href="/og-image.png" />

        {/* open graph */}
        {/* open graph and twitter metadata are handled automatically by Next.js Metadata API and opengraph-image.tsx */}

        {/* structured data for rich results */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'WebSite',
                  '@id': 'https://sreecharandesu.in/#website',
                  url: 'https://sreecharandesu.in',
                  name: 'sreecharan desu',
                  description:
                    "sreecharan desu — full-stack engineer specializing in backend systems - the logic behind apps, API design - making systems talk to each other, and scalable architectures - building things that don't break under pressure.",
                  publisher: {
                    '@id': 'https://sreecharandesu.in/#person',
                  },
                },
                {
                  '@type': 'Person',
                  '@id': 'https://sreecharandesu.in/#person',
                  name: 'sreecharan desu',
                  url: 'https://sreecharandesu.in',
                  image: 'https://sreecharandesu.in/og-image.png',
                  sameAs: [
                    'https://github.com/sreecharan-desu',
                    'https://linkedin.com/in/sreecharan-desu',
                    'https://x.com/sreecharandesu',
                    'https://www.youtube.com/@mrsreecharan',
                    'https://orcid.org/0009-0005-7526-0557',
                  ],
                  jobTitle: 'full-stack engineer',
                  worksFor: {
                    '@type': 'CollegeOrUniversity',
                    name: 'iiit andhra pradesh',
                  },
                  description:
                    "sreecharan desu — full-stack engineer specializing in backend systems - the logic behind apps, API design - making systems talk to each other, and scalable architectures - building things that don't break under pressure. Final year undergraduate.",
                  knowsAbout: [
                    'backend systems',
                    'distributed architectures',
                    'api design',
                    'system architecture',
                    'scalable infrastructure',
                    'performance optimization',
                  ],
                },
                {
                  '@type': 'ItemList',
                  name: 'sections',
                  itemListElement: [
                    {
                      '@type': 'SiteNavigationElement',
                      position: 1,
                      name: 'about',
                      url: 'https://sreecharandesu.in/#about',
                    },
                    {
                      '@type': 'SiteNavigationElement',
                      position: 2,
                      name: 'projects',
                      url: 'https://sreecharandesu.in/#projects',
                    },
                    {
                      '@type': 'SiteNavigationElement',
                      position: 3,
                      name: 'experience',
                      url: 'https://sreecharandesu.in/#experience',
                    },
                    {
                      '@type': 'SiteNavigationElement',
                      position: 4,
                      name: 'blogs',
                      url: 'https://sreecharandesu.in/blogs',
                    },
                    {
                      '@type': 'SiteNavigationElement',
                      position: 5,
                      name: 'resume',
                      url: 'https://sreecharandesu.in/resume',
                    },
                  ],
                },
              ],
            }),
          }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${jura.variable} ${ebGaramond.variable} antialiased bg-zinc-950 text-zinc-50 selection:bg-zinc-800 selection:text-white`}
      >
        <ThemeProvider attribute="class" forcedTheme="dark" disableTransitionOnChange>
          <BalloonsOverlay />
          <DottedSurface layoutView={process.env.VIEW} />
          <main className="relative z-10">{children}</main>
          {/* <DockNavbar view={process.env.VIEW} /> */}
          <Analytics />
        </ThemeProvider>
      </body>
    </html>
  );
}
