// Serves dist/ the way GitHub Pages does: /dorver/ prefix, addresses without .html, 404.html for the rest.
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2" };
const port = Number(process.env.PORT ?? 5188);
const isFile = (path) => existsSync(path) && statSync(path).isFile();

createServer((request, response) => {
  const { pathname } = new URL(request.url, "http://pages");
  const path = pathname.startsWith("/dorver/") ? join("dist", normalize(decodeURIComponent(pathname.slice(7)))) : "";
  const found = path && [path, `${path}.html`, join(path, "index.html")].find(isFile);
  const file = found || "dist/404.html";
  response.writeHead(found ? 200 : 404, { "content-type": types[extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
}).listen(port, "127.0.0.1", () => console.log(`http://127.0.0.1:${port}/dorver/`));
