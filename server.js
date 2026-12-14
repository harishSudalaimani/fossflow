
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
  "build"
);

const INDEX = path.join(DIST, "index.html");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".webp": "image/webp",
  ".webmanifest": "application/manifest+json"
};

console.log("Starting FossFLOW server...");
console.log("Build directory:", DIST);
console.log("Index exists:", fs.existsSync(INDEX));

if (!fs.existsSync(INDEX)) {
  console.error("ERROR: FossFLOW index.html not found!");

  if (fs.existsSync(DIST)) {
    console.error("Directory contents:", fs.readdirSync(DIST));
  } else {
    console.error("Build directory does not exist.");
  }

  process.exit(1);
}

const server = http.createServer((req, res) => {
  let pathname;

  try {
    pathname = decodeURIComponent(
      new URL(req.url, "http://localhost").pathname
    );
  } catch {
    res.writeHead(400);
    return res.end("Bad request");
  }

  const requested = path.resolve(DIST, "." + pathname);

  // Prevent directory traversal
  if (
    requested !== DIST &&
    !requested.startsWith(DIST + path.sep)
  ) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  let file = requested;

  if (
    !fs.existsSync(file) ||
    !fs.statSync(file).isFile()
  ) {
    // SPA fallback
    if (path.extname(pathname)) {
      res.writeHead(404);
      return res.end("File not found");
    }

    file = INDEX;
  }

  fs.readFile(file, (error, content) => {
    if (error) {
      console.error("File error:", error.message);
      res.writeHead(500);
      return res.end("Internal server error");
    }

    res.writeHead(200, {
      "Content-Type":
        MIME[path.extname(file).toLowerCase()] ||
        "application/octet-stream",
      "Cache-Control": "no-cache"
    });

    res.end(content);
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`FossFLOW running on port ${PORT}`);
});
