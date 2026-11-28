import { getStore } from "@netlify/blobs";
import { json, requireAdmin } from "../lib/shared.mjs";

export default async (req) => {
  const store = getStore("enzet-products");

  if (req.method === "GET") {
    const products = await store.get("products", { type: "json" }) || [];
    return json({ products });
  }

  if (req.method === "POST") {
    const auth = requireAdmin(req);
    if (auth) return auth;

    const body = await req.json();
    await store.setJSON("products", body.products || []);
    return json({ success: true });
  }

  return json({ error: "Method not allowed" }, { status: 405 });
};
