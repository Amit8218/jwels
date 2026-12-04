import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp, startServer } from "./server/index.js";

export { createApp, startServer };

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  startServer();
}
