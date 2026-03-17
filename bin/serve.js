#!/usr/bin/env node

import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST = join(__dirname, "..", "dist");

const args = process.argv.slice(2);
function getArg(name) {
  const idx = args.indexOf(`--${name}`);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : undefined;
}

const port = parseInt(getArg("port") || "5175", 10);
const cortexUrl = getArg("cortex-url") || process.env.CORTEX_API_URL || "";
const cortexToken = getArg("cortex-token") || process.env.CORTEX_API_TOKEN || "";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

if (!existsSync(join(DIST, "index.html"))) {
  console.error("Error: dist/ not found. Run `npm run build` first.");
  process.exit(1);
}

let indexHtml = readFileSync(join(DIST, "index.html"), "utf-8");

if (cortexUrl || cortexToken) {
  const config = {};
  if (cortexUrl) config.url = cortexUrl;
  if (cortexToken) config.token = cortexToken;
  const script = `<script>window.__CORTEX_CONFIG__=${JSON.stringify(config)}</script>`;
  indexHtml = indexHtml.replace("</head>", `${script}\n</head>`);
}

const server = createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  let filePath = join(DIST, url.pathname);

  if (!filePath.startsWith(DIST)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  if (existsSync(filePath) && statSync(filePath).isFile()) {
    const ext = extname(filePath);
    res.writeHead(200, {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Cache-Control": ext === ".html" ? "no-cache" : "public, max-age=31536000, immutable",
    });
    res.end(readFileSync(filePath));
    return;
  }

  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" });
  res.end(indexHtml);
});

server.listen(port, "0.0.0.0", () => {
  console.log(`\n  Dashboard-v2 → http://localhost:${port}`);
  if (cortexUrl) console.log(`  Cortex       → ${cortexUrl}`);
  console.log("");
});

process.on("SIGINT", () => { server.close(); process.exit(0); });
