import compression from "compression";
import express from "express";
import { rateLimit } from "express-rate-limit";
import { readFile as fsReadFile } from "fs";
import morgan from "morgan";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { promisify } from "util";

const __dirname = dirname(fileURLToPath(import.meta.url));
const readFile = promisify(fsReadFile);
const fabricServer =
  process.env.FABRIC_SERVER ||
  "https://edge.deciphernow.com/services/discovery-service/1.0/";

// The meta tag is content="__FABRIC_SERVER__". Escape &, ", and < so the
// value cannot break out of the attribute. A function replacer inserts the
// text literally, so $&, $', and $$ in the value are not patterns.
function escapeFabricServer(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
}

const escapedFabricServer = escapeFabricServer(fabricServer);

const app = express();

// Trust the ingress only. express-rate-limit 8 reports an error for
// X-Forwarded-For when trust proxy is off, and with it off every client
// shares the proxy's rate-limit bucket. A hop count of 1 uses the client
// IP; `true` would let the client spoof it.
app.set("trust proxy", 1);

app.use((_req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  res.set("Referrer-Policy", "no-referrer");
  res.set("X-Frame-Options", "DENY");
  res.set("Content-Security-Policy", "frame-ancestors 'none'");
  next();
});

// Rate-limit all requests. Every route here (the static asset middleware and
// the catch-all below) touches the file system, so an unbounded request rate
// is a DoS vector — CodeQL flags the catch-all as js/missing-rate-limiting.
// The window is generous: an SPA legitimately fires many asset requests per
// page load, so this only bounds abusive clients, not normal browsing.
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 1000, // requests per window per IP
    standardHeaders: "draft-8",
    legacyHeaders: false
  })
);

// Setup Gzip compression of response bodies
// Note: This might be better done at the NGINX level
// via ngx_http_gzip_module
app.use(compression());

// Setup logger
app.use(
  morgan(
    ':remote-addr - :remote-user [:date[clf]] ":method :url HTTP/:http-version" :status :res[content-length] :response-time ms'
  )
);

// Serve static assets, and do not automatically direct to the index
app.use(express.static(resolve(__dirname, "build"), { index: false }));

// Always return the main index.html, so react-router render the route in the client
app.get("/{*path}", (_req, res) => {
  readFile(resolve(__dirname, "build", "index.html"), "utf8")
    .then((data) =>
      data.replace(/__FABRIC_SERVER__/g, () => escapedFabricServer)
    )
    .then((data) => res.send(data))
    .catch((err) => {
      console.log(err);
      if (!res.headersSent) {
        res.sendStatus(500);
      }
    });
});

export default app;
