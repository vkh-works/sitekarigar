import { spawn } from "node:child_process";
import { listClients } from "./validate.mjs";

const slug = process.argv[2] || process.env.CLIENT;
if (!slug) {
  console.error("Usage: npm run preview -- <client-slug>");
  console.error(`Clients: ${listClients().join(", ") || "(none)"}`);
  process.exit(1);
}

await new Promise((resolve, reject) => {
  const child = spawn("npx", ["astro", "build", "--outDir", "dist"], {
    stdio: "inherit",
    env: { ...process.env, CLIENT: slug },
  });
  child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error("build failed"))));
});

const preview = spawn("npx", ["astro", "preview", "--host", "0.0.0.0"], {
  stdio: "inherit",
  env: { ...process.env, CLIENT: slug },
});
preview.on("exit", (code) => process.exit(code ?? 0));
