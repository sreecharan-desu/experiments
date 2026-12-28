import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CatalogLink } from "@/components/ui/catalog-link";
import { LogoLink } from "@/components/ui/logo";
import { CREATOR_NAME, SITE_NAME, SITE_TAGLINE } from "@/lib/constants";
import { SHELL } from "@/lib/layout";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className={SHELL}>
        <div className="site-footer-top">
          <div className="max-w-xs">
            <LogoLink />
            <p className="mt-3 text-[13px] leading-relaxed text-muted">
              {SITE_TAGLINE}
            </p>
          </div>

          <nav className="site-footer-nav" aria-label="Footer">
            <CatalogLink variant="footer" />
            <Link href="/#faq" className="footer-link">
              FAQ
            </Link>
            <Link href="/products" className="footer-link footer-link--cta">
              Browse kits
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
            </Link>
          </nav>
        </div>

        <div className="site-footer-bottom">
          <p>
            © {new Date().getFullYear()} {SITE_NAME} ·{" "}
            <a
              href="https://sreecharandesu.in"
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-ink"
            >
              {CREATOR_NAME}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
