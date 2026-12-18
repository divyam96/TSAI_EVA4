import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@queinb/contracts", "@queinb/ui-tokens"],
};

export default nextConfig;
