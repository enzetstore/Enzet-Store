import { getStore } from "@netlify/blobs";
import { json, requireAdmin } from "../lib/shared.mjs";

export default async (req) => {
  const store = getStore("enzet-media");

  if (req.method === "GET") {
    const media = await store.get("media", { type: "json" }) || {};
    return json(media);
  }

  if (req.method === "POST") {
    const auth = requireAdmin(req);
    if (auth) return auth;

    const body = await req.json();
    await store.setJSON("media", body);
    return json({ success: true });
  }

  return json({ error: "Method not allowed" }, { status: 405 });
};
