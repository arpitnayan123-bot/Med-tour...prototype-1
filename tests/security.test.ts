import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import {
  hashPassword,
  verifyPassword,
  signSession,
  verifySessionCookie,
  safeEqual,
  sameOrigin,
  clientIp,
  sha256Hex,
  newToken,
  newId,
  securityConstants,
} from "../lib/security.ts";

process.env.SESSION_SECRET = "unit-test-secret-that-is-long-enough-0001";

function req(headers: Record<string, string>) {
  return new Request("http://localhost:3000/api/example", { method: "POST", headers });
}

test("password hashes are salted, scrypt-derived and verify only the right password", () => {
  const a = hashPassword("Correct-Horse#2026");
  const b = hashPassword("Correct-Horse#2026");
  assert.match(a, /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
  assert.notEqual(a, b, "per-user salt makes identical passwords hash differently");
  assert.equal(verifyPassword("Correct-Horse#2026", a), true);
  assert.equal(verifyPassword("Correct-Horse#2026", b), true);
  assert.equal(verifyPassword("wrong-password", a), false);
  assert.equal(verifyPassword("Correct-Horse#2026", "not-a-hash"), false);
  assert.equal(verifyPassword("Correct-Horse#2026", "scrypt$$"), false);
  assert.equal(verifyPassword("Correct-Horse#2026", "bcrypt$aa$bb"), false);
});

test("session cookies round-trip and reject tampering, wrong keys and expiry", () => {
  const exp = Date.now() + 60_000;
  const cookie = signSession("ses_abc", "usr_ops", exp);
  const parsed = verifySessionCookie(cookie);
  assert.deepEqual(parsed, { sid: "ses_abc", uid: "usr_ops", exp });

  // Tampered payload or signature is refused.
  const [payload, sig] = cookie.split(".");
  const flipped = (s: string) => (s[0] === "A" ? "B" : "A") + s.slice(1);
  assert.equal(verifySessionCookie(`${flipped(payload!)}.${sig}`), null);
  assert.equal(verifySessionCookie(`${payload}.${flipped(sig!)}`), null);
  assert.equal(verifySessionCookie(`${payload}.`), null);
  assert.equal(verifySessionCookie("garbage"), null);
  assert.equal(verifySessionCookie(undefined), null);

  // Expired sessions are refused even with a valid signature.
  const old = signSession("ses_old", "usr_ops", Date.now() - 1);
  assert.equal(verifySessionCookie(old), null);

  // Non-numeric expiry is refused.
  const badPayload = Buffer.from(JSON.stringify({ sid: "s", uid: "u", exp: "soon" })).toString("base64url");
  const badSig = createHmac("sha256", process.env.SESSION_SECRET!).update(badPayload).digest("base64url");
  assert.equal(verifySessionCookie(`${badPayload}.${badSig}`), null);
});

test("safeEqual compares in constant time and treats different lengths as unequal", () => {
  assert.equal(safeEqual("abc123", "abc123"), true);
  assert.equal(safeEqual("abc123", "abc124"), false);
  assert.equal(safeEqual("abc", "abcd"), false);
  assert.equal(safeEqual("", ""), true);
  assert.equal(safeEqual("x", ""), false);
});

test("sameOrigin enforces origin, Sec-Fetch-Site and referer rules", () => {
  // Matching Origin wins, even when referer is absent.
  assert.equal(sameOrigin(req({ host: "localhost:3000", origin: "http://localhost:3000" })), true);
  // Different host/scheme/port or malformed origin is refused.
  assert.equal(sameOrigin(req({ host: "localhost:3000", origin: "https://evil.example" })), false);
  assert.equal(sameOrigin(req({ host: "localhost:3000", origin: "http://localhost:3001" })), false);
  assert.equal(sameOrigin(req({ host: "localhost:3000", origin: "not a url" })), false);

  // Sec-Fetch-Site without Origin: same-origin and user-initiated ("none") pass; same-site/cross-site fail.
  assert.equal(sameOrigin(req({ host: "localhost:3000", "sec-fetch-site": "same-origin" })), true);
  assert.equal(sameOrigin(req({ host: "localhost:3000", "sec-fetch-site": "none" })), true);
  assert.equal(sameOrigin(req({ host: "localhost:3000", "sec-fetch-site": "same-site" })), false);
  assert.equal(sameOrigin(req({ host: "localhost:3000", "sec-fetch-site": "cross-site" })), false);

  // Referer fallback: same host passes, another host or malformed referer fails.
  assert.equal(sameOrigin(req({ host: "localhost:3000", referer: "http://localhost:3000/book" })), true);
  assert.equal(sameOrigin(req({ host: "localhost:3000", referer: "http://evil.example/book" })), false);
  assert.equal(sameOrigin(req({ host: "localhost:3000", referer: "::bad::" })), false);

  // Non-browser clients that send none of the headers are allowed (protected by JSON + auth + tokens).
  assert.equal(sameOrigin(req({ host: "localhost:3000" })), true);
});

test("clientIp reads the first forwarded hop, then x-real-ip, then loopback", () => {
  assert.equal(clientIp(req({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" })), "203.0.113.9");
  assert.equal(clientIp(req({ "x-real-ip": "198.51.100.7" })), "198.51.100.7");
  assert.equal(clientIp(req({})), "127.0.0.1");
});

test("token and id generators have the expected entropy and formats", () => {
  assert.match(newToken(24), /^[0-9a-f]{48}$/);
  assert.notEqual(newToken(), newToken());
  assert.match(newId("case_"), /^case_[0-9a-f]{24}$/);
  assert.match(sha256Hex("nexura"), /^[0-9a-f]{64}$/);
  assert.equal(securityConstants.SESSION_COOKIE, "nexura_session");
  assert.equal(securityConstants.SESSION_TTL_MS, 12 * 60 * 60 * 1000);
});
