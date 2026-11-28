
import { json, readCatalog, writeCatalog, validAdminSession } from "../lib/shared.mjs";";

function cleanProduct(input) {
  const allowedGames = ["Free Fire", "Mobile Legends"];
  const images = Array.isArray(input.images)
    ? input.images.filter(x => typeof x === "string" && (x.startsWith("/api/media?id=") || x.startsWith("https://"))).slice(0, 12)
    : [];

  return {
    id: String(input.id || `ez-${Date.now()}`).slice(0, 80),
    name: String(input.name || "").trim().slice(0, 120),
    game: allowedGames.includes(input.game) ? input.game : "Free Fire",
    price: Math.max(0, Math.round(Number(input.price) || 0)),
    tag: String(input.tag || "READY STOCK").trim().slice(0, 40),
    images,
    image: images[0] || "",
    description: String(input.description || "").trim().slice(0, 2500),
    sold: Boolean(input.sold)
  };
}

export default async (request) => {
  if (request.method === "GET") {
    const c = await readCatalog();
    return json(Array.isArray(c.products) ? c.products : [], 200, {
      "Cache-Control": "public, max-age=10, stale-while-revalidate=30"
    });
  }

  if (request.method !== "POST") {
    return json({ error: "Method tidak diizinkan." }, 405, { Allow: "GET, POST" });
  }

  if (!validAdminSession(request)) {
    return json({ error: "Sesi admin berakhir. Silakan login kembali." }, 401);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Data tidak valid." }, 400);
  }

  const c = await readCatalog();
  c.products = Array.isArray(c.products) ? c.products : [];

  if (body.action === "save") {
    const p = cleanProduct(body.product || {});
    if (!p.name || !p.price) {
      return json({ error: "Nama akun dan harga wajib diisi." }, 400);
    }
    const i = c.products.findIndex(x => x.id === p.id);
    if (i >= 0) c.products[i] = p;
    else c.products.unshift(p);
  } else if (body.action === "toggle") {
    const p = c.products.find(x => x.id === String(body.id));
    if (!p) return json({ error: "Stock tidak ditemukan." }, 404);
    p.sold = !p.sold;
  } else if (body.action === "delete") {
    c.products = c.products.filter(x => x.id !== String(body.id));
  } else {
    return json({ error: "Aksi tidak dikenal." }, 400);
  }

  await writeCatalog(c);
  return json({ ok: true, products: c.products });
};
