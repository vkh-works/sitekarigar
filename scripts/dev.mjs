import { spawn } from "node:child_process";
import { listClients } from "./validate.mjs";

const slug = process.argv[2] || process.env.CLIENT;
if (!slug) {
  console.error("Usage: npm run dev -- <client-slug>");
  console.error(`Clients: ${listClients().join(", ") || "(none)"}`);
  process.exit(1);
}

const child = spawn("npx", ["astro", "dev", "--host", "0.0.0.0"], {
  stdio: "inherit",
  env: { ...process.env, CLIENT: slug },
});
child.on("exit", (code) => process.exit(code ?? 0));
