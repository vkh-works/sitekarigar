import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import fs from "node:fs";
import { prepare } from "./scripts/prepare.mjs";

const client = process.env.CLIENT;
if (!client) {
  throw new Error("Set CLIENT to a folder in clients/. Example: npm run dev -- ivory-courtyard");
}

await prepare(client);
const site = JSON.parse(fs.readFileSync(new URL("./src/generated/site.json", import.meta.url), "utf8"));

const indexable = site.indexable !== false && !site.pitch;

export default defineConfig({
  site: site.url,
  integrations: indexable
    ? [
        sitemap({
          filter: (page) => !page.includes("robots.txt"),
        }),
      ]
    : [],
  build: { format: "directory" },
  compressHTML: true,
});
