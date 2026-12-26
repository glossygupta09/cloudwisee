import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Keep server-side DB packages cleanly bundled
  serverExternalPackages: [],
  // Expose build-time git commit SHA if available from Vercel or CI
  env: {
    NEXT_PUBLIC_APP_NAME: "CloudWise",
  },
};

export default nextConfig;
