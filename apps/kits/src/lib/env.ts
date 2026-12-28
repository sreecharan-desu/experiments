/** Server-only env helpers. */

export function isDevMode(): boolean {
  // Hard safety net: the payment-bypass "dev mode" can NEVER be active in a
  // production build, even if DEV_MODE=true is set by mistake. Otherwise anyone
  // could "purchase" for free on the live site.
  if (process.env.NODE_ENV === "production") return false;
  return process.env.DEV_MODE === "true";
}

export function isProdMode(): boolean {
  return !isDevMode();
}
