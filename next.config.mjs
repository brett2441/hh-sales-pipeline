import { embedBoard } from "./scripts/embed-board.mjs";

embedBoard();

/** @type {import("next").NextConfig} */
const nextConfig = {
  distDir: process.env.HH_NEXT_DIST || ".next",
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  reactStrictMode: true,
};

export default nextConfig;
