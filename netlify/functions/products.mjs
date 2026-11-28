
import {
  json,
  readCatalog,
  writeCatalog,
  validAdminSession
} from "../lib/shared.mjs";

function cleanProduct(input) {
  const allowedGames = ["Free Fire", "Mobile Legends"];

  const price = Math.max(
    0,
    Math.round(Number(input.price) || 0)
  );

  const saleInput = Number(input.salePrice);

  const salePrice =
    Number.isFinite(saleInput) &&
    salePriceIsValid(saleInput, price)
      ? Math.round(saleInput)
      : null;

  const images = Array.isArray(input.images)
    ? input.images
        .filter(
          (x) =>
            typeof x === "string" &&
            (
              x.startsWith("/api/media?id=") ||
              x.startsWith("https://")
            )
        )
        .slice(0, 12)
    : [];

  return {
    id: String(input.id || `ez-${Date.now()}`).slice(0, 80),

    name: String(input.name || "")
      .trim()
      .slice(0, 120),

    game: allowedGames.includes(input.game)
      ? input.game
      : "Free Fire",

    price,
    salePrice,

    tag: String(input.tag || "READY STOCK")
      .trim()
      .slice(0, 40),

    images,
    image: images[0] || "",

    description: String(input.description || "")
      .trim()
      .slice(0, 2500),

    sold: Boolean(input.sold)
  };
}

function salePriceIsValid(salePrice, regularPrice) {
  return (
    salePrice > 0 &&
    salePrice < regularPrice
  );
}

export default async function handler(request) {
  if (request.method === "GET") {
    try {
      const catalog = await readCatalog();

      return json(
        Array.isArray(catalog.products)
          ? catalog.products
          : [],
        200,
        {
          "Cache-Control": "public, max-age=10, stale-while-revalidate=30"
        }
      );
    } catch (error) {
      console.error("Gagal membaca stock:", error);
      return json(
        { error: "Gagal memuat daftar stock." },
        500
      );
    }
  }

  if (request.method !== "POST") {
    return json(
      { error: "Method tidak diizinkan." },
      405,
      { Allow: "GET, POST" }
    );
  }

  if (!validAdminSession(request)) {
    return json(
      { error: "Sesi admin berakhir. Silakan login kembali." },
      401
    );
  }

  let body;

  try {
    body = await request.json();
  } catch {
    return json(
      { error: "Data tidak valid." },
      400
    );
  }

  try {
    const catalog = await readCatalog();

    catalog.products = Array.isArray(catalog.products)
      ? catalog.products
      : [];

    if (body.action === "save") {
      const product = cleanProduct(body.product || {});

      if (!product.name || product.price <= 0) {
        return json(
          { error: "Nama akun dan harga normal wajib diisi." },
          400
        );
      }

      const index = catalog.products.findIndex(
        (item) => item.id === product.id
      );

      if (index >= 0) {
        catalog.products[index] = product;
      } else {
        catalog.products.unshift(product);
      }

    } else if (body.action === "toggle") {
      const product = catalog.products.find(
        (item) => item.id === String(body.id)
      );

      if (!product) {
        return json(
          { error: "Stock tidak ditemukan." },
          404
        );
      }

      product.sold = !product.sold;

    } else if (body.action === "delete") {
      catalog.products = catalog.products.filter(
        (item) => item.id !== String(body.id)
      );

    } else {
      return json(
        { error: "Aksi tidak dikenal." },
        400
      );
    }

    await writeCatalog(catalog);

    return json({
      ok: true,
      products: catalog.products
    });

  } catch (error) {
    console.error("Products function error:", error);

    return json(
      { error: "Gagal menyimpan perubahan stock." },
      500
    );
  }
}
