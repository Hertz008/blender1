import { writeFileSync } from "node:fs";
import path from "node:path";

const indexPath = path.resolve(
  path.dirname(new URL(import.meta.url).pathname),
  "..",
  "api-zod",
  "src",
  "index.ts",
);

writeFileSync(indexPath, `export * from "./generated/api";\n`);
console.log("[fix-zod-index] simplified", indexPath);
