
import { getStore } from "@netlify/blobs";
import { createHmac, timingSafeEqual } from "node:crypto";

export const store = getStore({
  name: "enzet-store-data",
  region: "ap-southeast-1"
});

const COOKIE_NAME = "enzet_admin";
const SESSION_SECONDS = 60 * 60 * 12;

function sessionSecret() {
  return process.env.ENZET_ADMIN_PASSWORD || "";
}

function signature(expiry) {
  return createHmac("sha256", sessionSecret())
    .update(String(expiry))
    .digest("hex");
}

export function validAdminSession(request) {
  if (!sessionSecret()) return false;

  const cookie = request.headers.get("cookie") || "";
  const entry = cookie.split(";")
    .map(x => x.trim())
    .find(x => x.startsWith(`${COOKIE_NAME}=`));

  if (!entry) return false;

  const token = decodeURIComponent(
    entry.slice(COOKIE_NAME.length + 1)
  );

  const [expiry, supplied] = token.split(".");

  if (
    !expiry ||
    !supplied ||
    !/^\d+$/.test(expiry) ||
    Number(expiry) < Math.floor(Date.now() / 1000)
  ) return false;

  const a = Buffer.from(supplied);
  const b = Buffer.from(signature(expiry));

  return a.length === b.length && timingSafeEqual(a, b);
}

export function createSessionCookie() {
  const expiry = Math.floor(Date.now() / 1000) + SESSION_SECONDS;

  return `${COOKIE_NAME}=${encodeURIComponent(
    `${expiry}.${signature(expiry)}`
  )}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_SECONDS}`;
}

export function clearSessionCookie() {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers
    }
  });
}

export async function readCatalog() {
  return await store.get("catalog", {
    type: "json",
    consistency: "strong"
  }) || { products: [] };
}

export async function writeCatalog(catalog) {
  await store.set("catalog", JSON.stringify(catalog), {
    metadata: {
      updatedAt: new Date().toISOString()
    }
  });
}
