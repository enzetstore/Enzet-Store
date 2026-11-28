
import { getStore } from "@netlify/blobs";
import { randomUUID } from "node:crypto";
import { json, validAdminSession } from "../lib/shared.mjs";

const store = getStore({
  name: "enzet-media",
  region: "ap-southeast-1"
});

export default async function handler(request) {
  try {
    if (request.method === "GET") {
      const id = new URL(request.url).searchParams.get("id");

      if (!id || !/^[a-f0-9-]{36}$/i.test(id)) {
        return json({ error: "ID foto tidak valid." }, 400);
      }

      const item = await store.getWithMetadata(id, {
        type: "arrayBuffer"
      });

      if (!item || !item.data) {
        return json({ error: "Foto tidak ditemukan." }, 404);
      }

      return new Response(item.data, {
        status: 200,
        headers: {
          "Content-Type": item.metadata?.contentType || "image/webp",
          "Cache-Control": "public, max-age=31536000, immutable"
        }
      });
    }

    if (request.method !== "POST") {
      return json(
        { error: "Method tidak diizinkan." },
        405,
        { Allow: "GET, POST" }
      );
    }

    if (!validAdminSession(request)) {
      return json({ error: "Akses admin ditolak." }, 401);
    }

    const form = await request.formData();
    const file = form.get("file");

    if (!file || typeof file.arrayBuffer !== "function") {
      return json({ error: "File foto tidak ditemukan." }, 400);
    }

    const allowedTypes = [
      "image/webp",
      "image/jpeg",
      "image/png"
    ];

    if (!allowedTypes.includes(file.type)) {
      return json({ error: "Format foto tidak didukung." }, 400);
    }

    if (file.size > 8 * 1024 * 1024) {
      return json({ error: "Ukuran foto maksimal 8 MB." }, 400);
    }

    const id = randomUUID();

    await store.set(id, file, {
      metadata: {
        contentType: file.type
      }
    });

    return json({
      success: true,
      url: `/api/media?id=${id}`
    });

  } catch (error) {
    console.error("Media function error:", error);

    return json({
      error: "Gagal mengunggah foto. Silakan coba lagi."
    }, 500);
  }
}
