/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  trailingSlash: false,
  images: {
    unoptimized: true,
  },
  env: {
    NEXT_PUBLIC_SITE_URL: (process.env.SITE_URL || "https://stxcli.com").replace(/\/+$/, ""),
    NEXT_PUBLIC_PROMO_VIDEO_BASE_URL: (process.env.PROMO_VIDEO_BASE_URL || "").replace(/\/+$/, ""),
  },
};

export default nextConfig;
