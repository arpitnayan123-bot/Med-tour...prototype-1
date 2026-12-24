/**
 * Read-only reverse proxy used for public previews / tunnels.
 *
 * Allows only GET, HEAD, OPTIONS and the stateless POST /api/quote (price calculator),
 * strips cookies so no staff/patient session can be used, and forwards the real visitor
 * IP (Cloudflare's cf-connecting-ip) so upstream rate limits stay per-visitor.
 *
 *   node qa/readonly-proxy.mjs             # listens on 127.0.0.1:3101 -> :3000
 */
import http from "node:http";

const UPSTREAM_HOST = process.env.NEXURA_PROXY_UPSTREAM_HOST || "127.0.0.1";
const UPSTREAM_PORT = Number(process.env.NEXURA_PROXY_UPSTREAM_PORT || 3000);
const PORT = Number(process.env.NEXURA_PROXY_PORT || 3101);
const ALLOWED_POST = new Set(["/api/quote"]);

function json(res, status, body) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-robots-tag": "noindex, nofollow",
  });
  res.end(JSON.stringify(body));
}

const server = http.createServer((req, res) => {
  const rawUrl = req.url || "/";
  let pathname;
  try {
    pathname = new URL(rawUrl, "http://localhost").pathname;
  } catch {
    return json(res, 400, { ok: false, error: { code: "bad_request", message: "Bad request" } });
  }
  const method = (req.method || "GET").toUpperCase();
  const isRead = method === "GET" || method === "HEAD" || method === "OPTIONS";
  const isQuote = method === "POST" && ALLOWED_POST.has(pathname);
  if (!isRead && !isQuote) {
    return json(res, 403, {
      ok: false,
      error: { code: "read_only", message: "This is a read-only preview — changes are disabled." },
    });
  }

  // Never pass viewer cookies upstream: the public preview is anonymous read-only.
  const headers = {};
  for (const [k, v] of Object.entries(req.headers)) {
    if (v === undefined) continue;
    const key = k.toLowerCase();
    if (["cookie", "host", "x-forwarded-host", "x-forwarded-proto", "x-forwarded-for", "x-real-ip", "cf-connecting-ip"].includes(key)) continue;
    headers[key] = v;
  }
  headers.host = `${UPSTREAM_HOST}:${UPSTREAM_PORT}`;
  const cfIp = req.headers["cf-connecting-ip"];
  headers["x-forwarded-for"] = typeof cfIp === "string" && cfIp ? cfIp : "127.0.0.1";

  const proxyReq = http.request(
    { host: UPSTREAM_HOST, port: UPSTREAM_PORT, method, path: rawUrl, headers },
    (up) => {
      const outHeaders = { ...up.headers };
      delete outHeaders["set-cookie"];
      outHeaders["x-robots-tag"] = "noindex, nofollow";
      res.writeHead(up.statusCode || 502, outHeaders);
      up.pipe(res);
    },
  );
  proxyReq.on("error", () => {
    if (!res.headersSent) json(res, 502, { ok: false, error: { code: "bad_gateway", message: "Preview upstream unavailable" } });
    else res.end();
  });
  req.pipe(proxyReq);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`[readonly-proxy] http://127.0.0.1:${PORT} -> http://${UPSTREAM_HOST}:${UPSTREAM_PORT} (read-only, POST /api/quote allowed)`);
});
