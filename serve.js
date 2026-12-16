#!/usr/bin/env node
/* Tiny zero-dependency static server for local preview. Usage: node scripts/serve.js [port] */
const http = require("http");
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const port = parseInt(process.argv[2] || process.env.PORT, 10) || 8080;
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json",
  ".svg": "image/svg+xml", ".xml": "application/xml", ".txt": "text/plain" };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  const file = path.normalize(path.join(root, p));
  if (!file.startsWith(root + path.sep)) { res.writeHead(403); return res.end("Forbidden"); }
  fs.readFile(file, (err, buf) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
      return fs.createReadStream(path.join(root, "404.html")).pipe(res);
    }
    res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" });
    res.end(buf);
  });
});
if (require.main === module) server.listen(port, () => console.log("Serving on http://localhost:" + port));
module.exports = server;
