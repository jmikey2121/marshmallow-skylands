import type { NextConfig } from "next";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || "";

const nextConfig: NextConfig = {
  turbopack: {
    // This project lives inside a parent folder that has its own lockfile.
    // Pin Turbopack's root so Next doesn't infer the wrong workspace root.
    root: __dirname,
  },
  output: "standalone",
  ...(basePath ? { basePath } : {}),
};

export default nextConfig;
