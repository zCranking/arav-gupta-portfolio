import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // Dev only: lets the dev server hand its scripts to this machine's network
  // address too (opening http://<ip>:3000, e.g. from a phone). Without it the
  // page loads as bare HTML: no toggle, no motion. Add the new IP if it changes.
  allowedDevOrigins: ["172.20.10.14"],
  turbopack: {
    root: path.join(__dirname),
  },
};

export default nextConfig;
