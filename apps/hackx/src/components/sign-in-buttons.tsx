import { signInWithGitHub, signInWithGoogle } from "@/lib/auth-actions";
import { GitHubMark } from "@/components/github-mark";
import { GoogleMark } from "@/components/google-mark";

const accent =
  "inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-full bg-accent px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-accent-hover";
const ghost =
  "inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-full px-4 text-sm font-medium text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.22)] transition-colors duration-150 hover:bg-primary/[0.04]";
const adminPrimary =
  "inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-full bg-primary px-5 text-sm font-medium text-background transition-colors duration-150 hover:opacity-90";
const quiet =
  "inline-flex h-9 items-center gap-2 rounded-full px-3 text-sm font-medium text-primary transition-colors duration-150 hover:bg-primary/[0.04]";
const menuItem =
  "inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg text-sm font-medium text-primary hover:bg-primary/[0.04]";

export function SignInButtons({
  redirectTo,
  variant = "accent",
}: {
  redirectTo: string;
  variant?: "accent" | "admin" | "header" | "menu";
}) {
  if (variant === "header") {
    return (
      <div className="flex items-center gap-0.5">
        <ProviderForm redirectTo={redirectTo} provider="google" className={quiet} markClass="size-4 opacity-80">
          Google
        </ProviderForm>
        <ProviderForm redirectTo={redirectTo} provider="github" className={quiet} markClass="size-4 opacity-80">
          GitHub
        </ProviderForm>
      </div>
    );
  }

  if (variant === "menu") {
    return (
      <div className="space-y-0.5 border-t border-primary/[0.06] p-2">
        <ProviderForm redirectTo={redirectTo} provider="google" className={menuItem} markClass="size-4 opacity-80">
          Google
        </ProviderForm>
        <ProviderForm redirectTo={redirectTo} provider="github" className={menuItem} markClass="size-4 opacity-80">
          GitHub
        </ProviderForm>
      </div>
    );
  }

  const googleClass = variant === "admin" ? adminPrimary : accent;
  const githubClass = ghost;

  return (
    <div className="flex flex-col gap-2">
      <ProviderForm
        redirectTo={redirectTo}
        provider="google"
        className={googleClass}
        markClass={variant === "admin" ? "size-4" : "size-4 text-white"}
      >
        Sign in with Google
      </ProviderForm>
      <ProviderForm redirectTo={redirectTo} provider="github" className={githubClass} markClass="size-4">
        Sign in with GitHub
      </ProviderForm>
    </div>
  );
}

function ProviderForm({
  redirectTo,
  provider,
  className,
  markClass,
  children,
}: {
  redirectTo: string;
  provider: "google" | "github";
  className: string;
  markClass: string;
  children: string;
}) {
  const action = provider === "google" ? signInWithGoogle : signInWithGitHub;
  return (
    <form action={action}>
      <input type="hidden" name="redirectTo" value={redirectTo} />
      <button type="submit" className={className}>
        {provider === "google" ? <GoogleMark className={markClass} /> : <GitHubMark className={markClass} />}
        {children}
      </button>
    </form>
  );
}
