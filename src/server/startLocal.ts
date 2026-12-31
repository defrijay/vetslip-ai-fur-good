/**
 * Local VetSlip API + static preview runner (Node 22 native TS execution).
 */

import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { createVetSlipServer } from "./httpServer.ts";

const port = Number.parseInt(process.env.PORT ?? "8787", 10);
const dbPath = process.env.VETSLIP_DB ?? resolve(process.cwd(), "data/dev_vetslip.db");

if (dbPath !== ":memory:") {
  mkdirSync(dirname(dbPath), { recursive: true });
}

const handle = await createVetSlipServer({
  dbPath,
  port,
  seedOnStart: true,
  serveDist: true,
});

console.log(`VetSlip local server listening on ${handle.url} (db=${dbPath})`);

for (const sig of ["SIGINT", "SIGTERM"] as const) {
  process.on(sig, async () => {
    await handle.close();
    process.exit(0);
  });
}
