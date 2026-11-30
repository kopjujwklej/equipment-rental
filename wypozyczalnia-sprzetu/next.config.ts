import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // better-sqlite3 to natywny moduł Node.js – nie może być bundlowany, ładujemy go z node_modules.
  serverExternalPackages: ["better-sqlite3"],
};

export default nextConfig;
