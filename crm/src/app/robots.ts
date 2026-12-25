import type { MetadataRoute } from "next";

import { APP_CONFIG } from "@/config/app-config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/contato/"] },
    sitemap: new URL("/sitemap.xml", APP_CONFIG.url).href,
  };
}
