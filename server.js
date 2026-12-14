
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT || 3005);
const DIST = path.join(
  __dirname,
  "vendor",
  "FossFLOW",
  "packages",
  "fossflow-app",
  "dist"
);

const MIME = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json"
};

http.createServer((req, res) => {
  let pathname;

  try {
    pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  } catch {
    res.writeHead(400);
    return res.end("Bad request");
  }

  const requested = path.resolve(DIST, "." + pathname);

  if (!requested.startsWith(DIST + path.sep) && requested !== DIST) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  let file = requested;

  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    file = path.join(DIST, "index.html");
  }

  fs.readFile(file, (error, content) => {
    if (error) {
      res.writeHead(404);
      return res.end("Build file not found");
    }

    res.writeHead(200, {
      "Content-Type": MIME[path.extname(file)] || "application/octet-stream"
    });

    res.end(content);
  });
}).listen(PORT, "0.0.0.0", () => {
  console.log(`FossFLOW running on port ${PORT}`);
});
