export type Locale = "zh" | "en";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://stxcli.com";

export const PROMO_VIDEO_BASE_URL =
  process.env.NEXT_PUBLIC_PROMO_VIDEO_BASE_URL || "";

const STX_INSTALL_URL =
  "https://github.com/LeonYoah/stx/releases/latest/download/install-online.sh";
const CN_MIRROR_PREFIX = "https://v4.gh-proxy.org/";

/**
 * Returns the online install command; prefixes China GitHub mirror for zh and uses direct GitHub for en.
 */
export function getInstallCommand(locale: Locale): string {
  const url =
    locale === "zh" ? `${CN_MIRROR_PREFIX}${STX_INSTALL_URL}` : STX_INSTALL_URL;
  return `curl -fsSL ${url} | sudo bash`;
}

export function getInstallShortCommand(locale: Locale): string {
  return locale === "zh"
    ? "curl -fsSL v4.gh-proxy.org/... | sudo bash"
    : "curl -fsSL github.com/LeonYoah/stx/... | sudo bash";
}

export function isEnPath(pathname: string): boolean {
  return pathname === "/en" || pathname.startsWith("/en/");
}

export function getLocaleFromPath(pathname: string): Locale {
  return isEnPath(pathname) ? "en" : "zh";
}

export function docsPrefix(locale: Locale): string {
  return locale === "en" ? "/en/docs" : "/docs";
}

export function homeHref(locale: Locale): string {
  return locale === "en" ? "/en" : "/";
}

export function docHref(locale: Locale, slug: string): string {
  const clean = slug.replace(/^\/+|\/+$/g, "");
  if (!clean || clean === "index") return docsPrefix(locale);
  return `${docsPrefix(locale)}/${clean}`;
}

export function switchLocalePath(pathname: string, target: Locale): string {
  const normalized = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
  if (normalized === "/_not-found" || normalized === "/404") {
    return target === "en" ? "/en" : "/";
  }
  const currentlyEn = isEnPath(normalized);
  if (target === "en") {
    if (currentlyEn) return normalized;
    return normalized === "/" ? "/en" : `/en${normalized}`;
  }
  if (!currentlyEn) return normalized;
  const stripped = normalized.replace(/^\/en(?=\/|$)/, "");
  return stripped || "/";
}
