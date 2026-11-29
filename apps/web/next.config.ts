import type { NextConfig } from "next";
const config: NextConfig = {
  transpilePackages: [
    "@quilla/domain",
    "@quilla/database",
    "@quilla/auth",
    "@quilla/application",
    "@quilla/ui",
  ],
  serverExternalPackages: ["better-auth"],
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
};
export default config;
