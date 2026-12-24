import type { MetadataRoute } from "next";

// Public marketing pages are indexable; the staff console, patient portals and API are not.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/book"],
        disallow: ["/staff", "/api", "/case"],
      },
    ],
  };
}
