
import { getStore } from "@netlify/blobs";
import { createHmac, timingSafeEqual } from "node:crypto";

const store = getStore({
  name: "enzet-store-data",
  region: "ap-southeast-1"
});

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...headers
    }
  });
}

function sessionToken() {
  const password = process.env.ENZET_ADMIN_PASSWORD || "";
  return createHmac("sha256", password)
    .update("enzet-admin-session")
    .digest("hex");
}

export function createSessionCookie() {
  return `enzet_admin=${sessionToken()}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=604800`;
}

export function clearSessionCookie() {
  return "enzet_admin=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0";
}

export function validAdminSession(request) {
  const password = process.env.ENZET_ADMIN_PASSWORD;
  if (!password) return false;

  const cookie = request.headers.get("cookie") || "";
  const match = cookie.match(/(?:^|;\s*)enzet_admin=([a-f0-9]+)/);
  if (!match) return false;

  const expected = Buffer.from(sessionToken());
  const received = Buffer.from(match[1]);

  return received.length === expected.length &&
    timingSafeEqual(received, expected);
}

export function requireAdmin(request) {
  if (!validAdminSession(request)) {
    return json({ error: "Akses admin ditolak. Silakan login." }, 401);
  }
  return null;
}

export async function readCatalog() {
  return await store.get("catalog", { type: "json" }) || {
    products: []
  };
}

export async function writeCatalog(catalog) {
  await store.setJSON("catalog", catalog);
}
