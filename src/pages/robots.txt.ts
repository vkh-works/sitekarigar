import type { APIRoute } from "astro";
import { getSite } from "../lib/client";

export const GET: APIRoute = () => {
  const site = getSite();
  const origin = site.url.replace(/\/$/, "");
  const body =
    site.pitch || site.indexable === false
      ? "User-agent: *\nDisallow: /\n"
      : `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap-index.xml\n`;
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
