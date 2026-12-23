import type { NextConfig } from "next";

const ASSET_CACHE = "public, max-age=604800, stale-while-revalidate=2592000";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:folder(tomi|monsters|scenery|park|sounds)/:file+",
        headers: [{ key: "Cache-Control", value: ASSET_CACHE }],
      },
    ];
  },
};

export default nextConfig;
