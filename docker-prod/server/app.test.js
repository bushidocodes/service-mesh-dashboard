import assert from "node:assert/strict";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

// Read when app.js loads. Set before the dynamic import below.
const fabricServer =
  "https://sds.example/search?q=\"><script>alert(1)</script>&x=$&$'$$";

// &, ", and < escaped, including the & inside $&. $', $$, and the $ of
// $& stay literal because the replacer is a function, not a pattern.
const escapedFabricServer =
  "https://sds.example/search?q=&quot;>&lt;script>alert(1)&lt;/script>&amp;x=$&amp;$'$$";

process.env.FABRIC_SERVER = fabricServer;

const serverDir = dirname(fileURLToPath(import.meta.url));
const buildDir = join(serverDir, "build");
const indexPath = join(buildDir, "index.html");

const indexHtml = `<!doctype html>
<html>
<head>
<meta property="fabricServer" content="__FABRIC_SERVER__">
</head>
<body>__FABRIC_SERVER__</body>
</html>
`;

const { default: app } = await import("./app.js");

const loggedErrors = [];
const originalConsoleError = console.error;
console.error = (...args) => {
  loggedErrors.push(
    args
      .map((arg) => (arg instanceof Error ? arg.message : String(arg)))
      .join(" ")
  );
  originalConsoleError(...args);
};

function assertSecurityHeaders(res) {
  assert.equal(res.headers.get("x-content-type-options"), "nosniff");
  assert.equal(res.headers.get("referrer-policy"), "no-referrer");
  assert.equal(res.headers.get("x-frame-options"), "DENY");
  assert.equal(
    res.headers.get("content-security-policy"),
    "frame-ancestors 'none'"
  );
}

describe("production static server", { concurrency: 1 }, () => {
  /** @type {import("node:http").Server} */
  let server;
  let base;
  /** @type {Buffer | null} */
  let previousIndex = null;
  let createdBuildDir = false;

  before(async () => {
    try {
      await mkdir(buildDir);
      createdBuildDir = true;
    } catch (err) {
      if (err.code !== "EEXIST") {
        throw err;
      }
    }

    try {
      previousIndex = await readFile(indexPath);
    } catch (err) {
      if (err.code !== "ENOENT") {
        throw err;
      }
      previousIndex = null;
    }

    await writeFile(indexPath, indexHtml);

    server = createServer(app);
    await new Promise((resolve) => {
      server.listen(0, "127.0.0.1", resolve);
    });
    const address = server.address();
    assert.ok(address && typeof address === "object");
    base = `http://127.0.0.1:${address.port}`;
  });

  after(async () => {
    console.error = originalConsoleError;
    server.closeAllConnections();
    await new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    if (previousIndex == null) {
      await rm(indexPath, { force: true });
    } else {
      await writeFile(indexPath, previousIndex);
    }
    if (createdBuildDir) {
      await rm(buildDir, { recursive: true, force: true });
    }
  });

  it("accepts X-Forwarded-For from the ingress", async () => {
    assert.equal(app.get("trust proxy"), 1);

    const res = await fetch(`${base}/`, {
      headers: { "x-forwarded-for": "203.0.113.5" }
    });
    await res.text();

    const rateLimitErrors = loggedErrors.filter((line) =>
      line.includes("ERR_ERL_")
    );
    assert.deepEqual(rateLimitErrors, []);
    assert.equal(res.status, 200);
  });

  it("escapes FABRIC_SERVER inside the page", async () => {
    const res = await fetch(`${base}/services/payments`);
    const html = await res.text();

    assert.equal(res.status, 200);
    assert.equal(
      html.includes(
        `<meta property="fabricServer" content="${escapedFabricServer}">`
      ),
      true
    );
    assert.equal(html.split(escapedFabricServer).length, 3);
    assert.equal(html.includes("__FABRIC_SERVER__"), false);
    assert.equal(html.includes("<script>"), false);
    assertSecurityHeaders(res);
  });

  it("returns 500 when index.html cannot be read", async () => {
    await rm(indexPath);
    const originalLog = console.log;
    console.log = () => {};
    try {
      const res = await fetch(`${base}/`, {
        signal: AbortSignal.timeout(1500)
      });
      const body = await res.text();

      assert.equal(res.status, 500);
      assert.equal(body.includes("ENOENT"), false);
      assert.equal(body.includes(indexPath), false);
      assertSecurityHeaders(res);
    } finally {
      console.log = originalLog;
    }
  });
});
