import type { MetadataRoute } from "next";
import { NAV, SITE } from "@/lib/site";

const RELEASE_DATE = new Date("2026-12-31T00:00:00.000Z");

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE.demo,
      lastModified: RELEASE_DATE,
      changeFrequency: "weekly",
      priority: 1,
    },
    ...NAV.map((item) => ({
      url: `${SITE.demo}${item.href}`,
      lastModified: RELEASE_DATE,
      changeFrequency: "monthly" as const,
      priority: item.href === "/workspace" ? 0.8 : 0.7,
    })),
  ];
}
