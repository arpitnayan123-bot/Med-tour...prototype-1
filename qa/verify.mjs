/**
 * One-command API verification harness.
 *
 * Starts an isolated production server on port 3100 against a throwaway SQLite file,
 * runs the full API contract suite against it, then tears everything down. It never
 * touches data/nexura.db and needs no separately running server.
 *
 *   npm run verify            # typecheck + unit tests + build + isolated API contract
 *   npm run verify:api        # isolated API contract only (uses the existing build)
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.NEXURA_VERIFY_PORT || 3100);
const BASE = `http://127.0.0.1:${PORT}`;
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "nexura-verify-"));
const dbPath = path.join(tmpDir, "nexura.db");

const nextBin = path.join(ROOT, "node_modules", "next", "dist", "bin", "next");
if (!fs.existsSync(nextBin)) {
  console.error("next binary not found — run `npm install` first");
  process.exit(1);
}

let server;
let serverLog = "";

function stopServer() {
  if (server && server.exitCode === null) {
    server.kill("SIGTERM");
    setTimeout(() => {
      if (server.exitCode === null) server.kill("SIGKILL");
    }, 3000).unref();
  }
}

function cleanup() {
  stopServer();
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch {
    /* best effort */
  }
}

async function waitForHealth(timeoutMs = 45_000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (server.exitCode !== null) throw new Error(`server exited early (${server.exitCode})\n${serverLog}`);
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`server did not become healthy within ${timeoutMs}ms\n${serverLog}`);
}

function run(cmd, args, env) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { cwd: ROOT, env: { ...process.env, ...env }, stdio: "inherit" });
    child.on("exit", (code, signal) => resolve(code ?? (signal ? 1 : 0)));
  });
}

process.on("SIGINT", () => {
  cleanup();
  process.exit(130);
});
process.on("SIGTERM", () => {
  cleanup();
  process.exit(143);
});

try {
  // The isolated production-mode server gets its own throwaway signing secret and
  // demo mode explicitly enabled so the seeded demo accounts are valid for the contract tests.
  server = spawn(process.execPath, [nextBin, "start", "-p", String(PORT), "-H", "127.0.0.1"], {
    cwd: ROOT,
    env: {
      ...process.env,
      NEXURA_DB_PATH: dbPath,
      NODE_ENV: "production",
      NEXURA_DEMO_MODE: "true",
      SESSION_SECRET: process.env.NEXURA_VERIFY_SESSION_SECRET || randomBytes(32).toString("hex"),
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  server.stdout.on("data", (d) => (serverLog += d.toString()));
  server.stderr.on("data", (d) => (serverLog += d.toString()));

  await waitForHealth();
  console.log(`\n▶ isolated server ready on ${BASE} (temp DB: ${dbPath})\n`);

  const code = await run(process.execPath, [path.join(ROOT, "qa", "api.test.mjs")], { NEXURA_BASE: BASE });
  cleanup();
  process.exit(code);
} catch (err) {
  console.error(`\n✖ verify harness failed: ${err instanceof Error ? err.message : String(err)}`);
  cleanup();
  process.exit(1);
}
