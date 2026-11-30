import type { NextConfig } from "next";

// Static export so the site can run on GitHub Pages. Auth and data go straight from the browser to Supabase (RLS protects the data).
const nextConfig: NextConfig = {
  output: "export",
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
  trailingSlash: true,
  transpilePackages: ["@trainbord/tokens", "@trainbord/core"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
