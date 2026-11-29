import http from "node:http";
import { createServer } from "vite";

// Vite serves public/ at the site root before the HTML fallback. A
// public/index.html with an empty #root and no script is what /index.html
// returns, so that URL never boots the dashboard. / still works, because
// the fallback reads the project-root index.html. Root index.html is the
// only entry; the public copy must not exist.
function get(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, (res) => {
      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () => {
        resolve({
          status: res.statusCode,
          body: Buffer.concat(chunks).toString("utf8")
        });
      });
    });
    req.on("error", reject);
  });
}

describe("app entry document", () => {
  test("serves the module entry for / and /index.html", async () => {
    const server = await createServer({
      logLevel: "silent",
      server: { host: "127.0.0.1", port: 0, strictPort: true }
    });
    await server.listen();
    try {
      const address = server.httpServer?.address();
      if (!address || typeof address === "string") {
        throw new Error("dev server did not bind a TCP port");
      }
      const base = `http://127.0.0.1:${address.port}`;
      for (const pathname of ["/", "/index.html"]) {
        const res = await get(`${base}${pathname}`);
        expect(res.status).toBe(200);
        expect(res.body).toContain('src="/src/index.tsx"');
      }
      // Favicons stay in public/ and must still be served from the root.
      const icon = await get(`${base}/favicon.ico`);
      expect(icon.status).toBe(200);
      expect(icon.body.length).toBeGreaterThan(0);
    } finally {
      await server.close();
    }
  }, 20000);
});
