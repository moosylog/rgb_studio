import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";

const ALLOWED_EXTENSIONS = new Set([
  ".html",
  ".js",
  ".css",
  ".json",
  ".gif",
  ".png",
  ".jpg",
  ".jpeg",
  ".svg",
  ".ico",
  ".webp",
  ".txt",
  ".md",
]);

app.disable("x-powered-by");

// Restrict static serving to frontend assets (prevent serving server/config files)
app.use((req, res, next) => {
  if (req.path === "/") return next();
  const base = path.basename(req.path);
  const ext = path.extname(req.path).toLowerCase();
  if (
    base === "server.js" ||
    base === "package.json" ||
    base === "package-lock.json" ||
    base === "metadata.json" ||
    (ext && !ALLOWED_EXTENSIONS.has(ext))
  ) {
    return res.status(404).end();
  }
  return next();
});

app.use(
  express.static(__dirname, {
    dotfiles: "ignore",
    index: "index.html",
    etag: false,
    maxAge: 0,
    setHeaders: (res, filePath) => {
      const ext = path.extname(filePath).toLowerCase();
      if (ext === ".html") {
        res.setHeader("Cache-Control", "no-store, must-revalidate");
      } else if (ext === ".js" || ext === ".css") {
        res.setHeader("Cache-Control", "no-cache, must-revalidate");
      }
    },
  })
);

app.use((req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return res.status(405).end();
  }
  if (path.extname(req.path)) {
    return res.status(404).end();
  }
  return res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, HOST, () => {
  console.log(`RGB Lighting Studio running at http://${HOST}:${PORT}`);
});
