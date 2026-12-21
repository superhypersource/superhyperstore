import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "avatars.githubusercontent.com", port: "", pathname: "/**" },
      { protocol: "https", hostname: "raw.githubusercontent.com", port: "", pathname: "/**" },
      { protocol: "https", hostname: "codeberg.org", port: "", pathname: "/**" },
      { protocol: "https", hostname: "gitea.com", port: "", pathname: "/**" },
    ],
  },
};

export default nextConfig;
