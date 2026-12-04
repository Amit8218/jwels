import { createApp, startServer } from "./server/index.js";

export { createApp, startServer };

// Always boot the server when loaded as the host entry file (including LiteSpeed/lsnode wrappers)
let server = null;
try {
  server = startServer();
} catch (err) {
  console.error("[SERVER STARTUP ERROR]", err?.stack || err?.message || err);
  process.exit(1);
}

export { server };
export default server;
