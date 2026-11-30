import { spawn } from "node:child_process";
import { listClients } from "./validate.mjs";

function runAstro(slug, outDir) {
  return new Promise((resolve, reject) => {
    const child = spawn("npx", ["astro", "build", "--outDir", outDir], {
      stdio: "inherit",
      env: { ...process.env, CLIENT: slug },
    });
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Build failed for ${slug} (exit ${code})`));
    });
  });
}

const arg = process.argv[2];
const all = arg === "all" || arg === "--all";

if (all) {
  const slugs = listClients();
  if (!slugs.length) {
    console.error("No clients in clients/.");
    process.exit(1);
  }
  for (const slug of slugs) {
    console.log(`\nBuilding ${slug} → dist/${slug}`);
    await runAstro(slug, `dist/${slug}`);
  }
} else {
  const slug = arg || process.env.CLIENT;
  if (!slug) {
    console.error("Usage: npm run build -- <client-slug>");
    console.error("       npm run build -- all");
    console.error("       CLIENT=<client-slug> npm run build");
    console.error(`Clients: ${listClients().join(", ") || "(none)"}`);
    process.exit(1);
  }
  await runAstro(slug, "dist");
}
