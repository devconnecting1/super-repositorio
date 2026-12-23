import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  transpilePackages: ["@blocos/blocks-ui"],
};

export default nextConfig;
