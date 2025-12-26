import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    // This project lives inside a parent folder that has its own lockfile.
    // Pin Turbopack's root so Next doesn't infer the wrong workspace root.
    root: __dirname,
  },
};

export default nextConfig;
