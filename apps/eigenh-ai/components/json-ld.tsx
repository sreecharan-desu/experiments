import { site } from "@/lib/site";

export function JsonLd() {
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${site.url}/#organization`,
        name: site.name,
        legalName: site.legalName,
        url: site.url,
        email: site.email,
        telephone: site.phone,
        logo: `${site.url}/logo-mark.svg`,
        sameAs: site.social.map((item) => item.href),
        address: {
          "@type": "PostalAddress",
          streetAddress: "131 Continental Dr, Suite 305",
          addressLocality: "Newark",
          addressRegion: "DE",
          postalCode: "19713",
          addressCountry: "US",
        },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${site.url}/#product`,
        name: site.name,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: site.url,
        description:
          "AI agents that answer patient calls around the clock, schedule into your practice-management system, and hand the complex cases to your team.",
        provider: { "@id": `${site.url}/#organization` },
      },
      {
        "@type": "WebSite",
        "@id": `${site.url}/#website`,
        url: site.url,
        name: site.name,
        description: site.footerDek,
        publisher: { "@id": `${site.url}/#organization` },
        inLanguage: "en-US",
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }}
    />
  );
}
