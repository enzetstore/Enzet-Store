
/*
  ENZET STORE
  Fitur:
  - Menampilkan stock READY STOCK sebelum SOLD
  - Harga normal dan harga diskon
  - Persentase diskon otomatis
  - Login admin, upload foto, edit, hapus, dan zoom foto
*/

const WHATSAPP_NUMBER = "62882019680608";

const $ = (id) => document.getElementById(id);

let products = [];
let activeGame = "Semua";
let searchTerm = "";
let isAdmin = false;
let selectedImageData = [];

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: "same-origin",
    ...options
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `Terjadi kesalahan (${response.status}).`);
  }

  return data;
}

async function refreshProducts() {
  products = await api("/api/products");
  renderProducts();

  if (isAdmin) renderAdminList();
}

async function saveProductOnline(product) {
  const uploaded = [];

  for (const image of product.images || []) {
    if (
      image.startsWith("/api/media?id=") ||
      image.startsWith("https://")
    ) {
      uploaded.push(image);
      continue;
    }

    const blob = await (await fetch(image)).blob();
    const form = new FormData();

    form.append("file", blob, `enzet-stock-${Date.now()}.webp`);

    const result = await api("/api/media", {
      method: "POST",
      body: form
    });

    uploaded.push(result.url);
  }

  product.images = uploaded;
  product.image = uploaded[0] || "";

  const result = await api("/api/products", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "save",
      product
    })
  });

  products = result.products;
}

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(Number(value) || 0);
}

function waLink(message) {
  const number = WHATSAPP_NUMBER.replace(/\D/g, "");
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

/* Harga diskon yang valid */
function getSalePrice(product) {
  const regular = Number(product.price);
  const sale = Number(product.salePrice);

  if (
    Number.isFinite(sale) &&
    sale > 0 &&
    sale < regular
  ) {
    return sale;
  }

  return null;
}

function getEffectivePrice(product) {
  return getSalePrice(product) ?? Number(product.price) || 0;
}

/* Tampilan harga pada kartu dan detail */
function priceMarkup(product) {
  const regular = Number(product.price) || 0;
  const sale = getSalePrice(product);

  if (sale !== null) {
    const discount = Math.round((1 - sale / regular) * 100);

    return `
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:7px;">
        <span style="text-decoration:line-through;color:#999;font-size:12px;">
          ${formatRupiah(regular)}
        </span>
        <span style="background:#ffe1e1;color:#d92727;padding:3px 7px;border-radius:6px;font-size:11px;font-weight:800;">
          -${discount}%
        </span>
      </div>
      <strong class="price" style="color:#ef4444;">
        ${formatRupiah(sale)}
      </strong>
    `;
  }

  return `<strong class="price">${formatRupiah(regular)}</strong>`;
}

function productImages(product) {
  const list = Array.isArray(product.images)
    ? product.images.filter(Boolean)
    : [];

  if (!list.length && product.image) {
    list.push(product.image);
  }

  return list;
}

function productVisual(product) {
  const images = productImages(product);

  if (!images.length) {
    return `<span class="image-placeholder">${gameEmoji(product.game)}</span>`;
  }

  return `
    <button
      type="button"
      class="zoom-trigger product-main-photo"
      data-zoom-src="${safeText(images[0])}"
      data-zoom-alt="${safeText(product.name)}"
      aria-label="Perbesar foto ${safeText(product.name)}"
    >
      <img
        src="${safeText(images[0])}"
        alt="${safeText(product.name)}"
        onerror="this.closest('button').remove()"
      >
      ${images.length > 1
        ? `<span class="photo-count">＋${images.length - 1} foto</span>`
        : ""}
    </button>
  `;
}

function renderDetailGallery(product) {
  const images = productImages(product);

  if (!images.length) return productVisual(product);

  return `
    <div class="detail-photo-gallery ${product.sold ? "sold-gallery" : ""}">
      ${images.map((src, i) => `
        <button
          type="button"
          class="zoom-trigger detail-photo-thumb"
          data-zoom-src="${safeText(src)}"
          data-zoom-alt="${safeText(product.name)} - Foto ${i + 1}"
          aria-label="Perbesar foto ${i + 1}"
        >
          <img src="${safeText(src)}" alt="${safeText(product.name)} foto ${i + 1}">
          ${product.sold ? '<b class="thumb-sold">SOLD</b>' : ""}
          <span>Foto ${i + 1}</span>
        </button>
      `).join("")}
    </div>
  `;
}

function gameEmoji(game) {
  return {
    "Free Fire": "🔥",
    "Mobile Legends": "⚔️"
  }[game] || "🎮";
}

/* READY STOCK selalu berada di atas SOLD */
function renderProducts() {
  const filtered = products
    .filter(p =>
      (activeGame === "Semua" || p.game === activeGame) &&
      `${p.name} ${p.game} ${p.description}`
        .toLowerCase()
        .includes(searchTerm)
    )
    .slice()
    .sort((a, b) => Number(Boolean(a.sold)) - Number(Boolean(b.sold)));

  $("productGrid").innerHTML = filtered.map(p => `
    <article class="product-card ${p.sold ? "is-sold" : ""}">
      <div class="product-image">
        ${productVisual(p)}
        ${p.sold ? '<span class="sold-overlay">SOLD</span>' : ""}
        <span class="product-tag ${p.sold ? "sold-tag" : ""}">
          ${p.sold ? "SOLD" : safeText(p.tag || "READY STOCK")}
        </span>
      </div>

      <div class="product-body">
        <span class="game-label">${safeText(p.game)}</span>
        <h3>${safeText(p.name)}</h3>
        <p class="product-desc">${safeText(p.description)}</p>

        <div class="product-bottom">
          ${priceMarkup(p)}
          <button class="detail-btn" data-detail="${safeText(p.id)}">
            ${p.sold ? "Lihat Detail" : "Lihat Detail →"}
          </button>
        </div>
      </div>
    </article>
  `).join("");

  if ($("stockCount")) {
    $("stockCount").textContent = `${filtered.length} akun tersedia`;
  }

  $("emptyState").classList.toggle("hidden", filtered.length !== 0);
}

function openModal(id) {
  $(id).classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeModal(id) {
  $(id).classList.add("hidden");

  if (
    document.querySelectorAll(".modal:not(.hidden)").length === 0 &&
    $("imageLightbox").classList.contains("hidden")
  ) {
    document.body.style.overflow = "";
  }
}

/* Zoom foto */
let currentZoom = 1;

function setZoom(value) {
  currentZoom = Math.min(4, Math.max(1, value));
  $("lightboxImage").style.transform = `scale(${currentZoom})`;
}

function openImageZoom(src, alt) {
  $("lightboxImage").src = src;
  $("lightboxImage").alt = alt || "Foto stock akun";

  setZoom(1);
  $("imageLightbox").classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeImageZoom() {
  $("imageLightbox").classList.add("hidden");

  if (document.querySelectorAll(".modal:not(.hidden)").length === 0) {
    document.body.style.overflow = "";
  }
}

$("lightboxClose").addEventListener("click", closeImageZoom);
$("zoomIn").addEventListener("click", () => setZoom(currentZoom + 0.35));
$("zoomOut").addEventListener("click", () => setZoom(currentZoom - 0.35));
$("zoomReset").addEventListener("click", () => setZoom(1));

$("imageLightbox").addEventListener("click", e => {
  if (e.target === $("imageLightbox")) closeImageZoom();
});

$("lightboxImage").addEventListener("wheel", e => {
  e.preventDefault();
  setZoom(currentZoom + (e.deltaY < 0 ? 0.15 : -0.15));
}, { passive: false });

/* Detail akun */
function showDetail(id) {
  const p = products.find(item => item.id === id);
  if (!p) return;

  const sale = getSalePrice(p);
  const finalPrice = getEffectivePrice(p);

  $("detailContent").innerHTML = `
    <div class="detail-visual">
      ${renderDetailGallery(p)}
    </div>

    <span class="game-label">${safeText(p.game)}</span>
    <h2 id="detailTitle">${safeText(p.name)}</h2>

    <div class="detail-price">
      ${priceMarkup(p)}
    </div>

    <p class="detail-text">${safeText(p.description)}</p>

    ${p.sold
      ? `
        <div class="sold-notice">STOCK SUDAH TERJUAL</div>
        <p class="muted">
          Akun ini sudah berstatus SOLD dan tidak tersedia untuk dipesan.
        </p>
      `
      : `
        <p class="muted">
          Konfirmasi ketersediaan, detail akun, dan ketentuan transaksi
          kepada admin sebelum melakukan pembayaran.
        </p>

        <a
          class="primary-btn full-btn"
          href="${waLink(
            `Halo Admin Enzet Store, saya tertarik dengan ${p.name} (${p.game}) seharga ${formatRupiah(finalPrice)}${sale !== null ? ` (harga normal ${formatRupiah(p.price)})` : ""}. Apakah masih tersedia? Mohon info detail akun.`
          )}"
          target="_blank"
          rel="noopener"
        >
          Pesan via WhatsApp ↗
        </a>
      `
    }
  `;

  openModal("detailModal");
}

/* Daftar stock pada dashboard admin */
function renderAdminList() {
  $("adminStockCount").textContent = `${products.length} akun`;

  const sorted = products.slice().sort(
    (a, b) => Number(Boolean(a.sold)) - Number(Boolean(b.sold))
  );

  $("adminProductList").innerHTML = sorted.length
    ? sorted.map(p => `
      <div class="admin-row">
        <div class="admin-row-info">
          <b>
            ${safeText(p.name)}
            ${p.sold ? '<span class="admin-sold-label">SOLD</span>' : ""}
          </b>
          <small>
            ${safeText(p.game)} • ${formatRupiah(p.price)}
            ${getSalePrice(p) !== null
              ? ` • Diskon: ${formatRupiah(getSalePrice(p))}`
              : ""}
          </small>
        </div>

        <div class="admin-row-actions">
          <button
            class="mini-btn ${p.sold ? "unsold" : "mark-sold"}"
            data-sold="${safeText(p.id)}"
          >
            ${p.sold ? "Aktifkan" : "Tandai SOLD"}
          </button>

          <button class="mini-btn" data-edit="${safeText(p.id)}">
            Edit
          </button>

          <button class="mini-btn delete" data-delete="${safeText(p.id)}">
            Hapus
          </button>
        </div>
      </div>
    `).join("")
    : `
      <div class="empty-admin">
        Belum ada stock. Tambahkan akun melalui formulir di atas.
      </div>
    `;
}

/* Preview foto admin */
function renderImagePreview() {
  const holder = $("imagePreview");

  holder.innerHTML = selectedImageData.map((src, i) => `
    <div class="admin-preview-item">
      <img src="${src}" alt="Foto akun ${i + 1}">
      <button
        type="button"
        data-remove-photo="${i}"
        aria-label="Hapus foto ${i + 1}"
      >×</button>
      <small>Foto ${i + 1}</small>
    </div>
  `).join("");

  holder.classList.toggle("hidden", selectedImageData.length === 0);
}

function resetProductForm() {
  $("productForm").reset();
  $("editId").value = "";
  selectedImageData = [];

  renderImagePreview();

  $("saveProductBtn").textContent = "＋ Tambah Stock";
  $("cancelEdit").classList.add("hidden");
}

/* Edit akun */
function editProduct(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;

  $("editId").value = p.id;
  $("pName").value = p.name;
  $("pGame").value = p.game;
  $("pPrice").value = p.price;
  $("pSalePrice").value = p.salePrice || "";
  $("pTag").value = p.tag || "";
  $("pDescription").value = p.description || "";

  selectedImageData = productImages(p).slice();

  renderImagePreview();

  $("saveProductBtn").textContent = "Simpan Perubahan";
  $("cancelEdit").classList.remove("hidden");

  $("productForm").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

/* Kompres foto */
function compressImage(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      reject(new Error("Pilih file gambar yang benar."));
      return;
    }

    const reader = new FileReader();

    reader.onerror = () => reject(new Error("Foto tidak bisa dibaca."));

    reader.onload = () => {
      const img = new Image();

      img.onerror = () => reject(new Error("Format foto tidak didukung."));

      img.onload = () => {
        const max = 2400;
        const scale = Math.min(1, max / Math.max(img.width, img.height));

        const canvas = document.createElement("canvas");

        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));

        const ctx = canvas.getContext("2d", { alpha: false });

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const webp = canvas.toDataURL("image/webp", 0.90);

        resolve(
          webp.startsWith("data:image/webp")
            ? webp
            : canvas.toDataURL("image/jpeg", 0.92)
        );
      };

      img.src = reader.result;
    };

    reader.readAsDataURL(file);
  });
}

$("pImageFile").addEventListener("change", async e => {
  const files = Array.from(e.target.files || []);

  if (!files.length) return;

  if (selectedImageData.length + files.length > 12) {
    alert("Maksimal 12 foto untuk setiap akun.");
    e.target.value = "";
    return;
  }

  try {
    const compressed = await Promise.all(files.map(compressImage));
    selectedImageData.push(...compressed);
    renderImagePreview();
  } catch (err) {
    alert(err.message);
  }

  e.target.value = "";
});

$("imagePreview").addEventListener("click", e => {
  const btn = e.target.closest("[data-remove-photo]");
  if (!btn) return;

  selectedImageData.splice(Number(btn.dataset.removePhoto), 1);
  renderImagePreview();
});

/* Informasi halaman */
$("year").textContent = new Date().getFullYear();

$("contactAdmin").href = waLink(
  "Halo Admin Enzet Store, saya ingin bertanya tentang stock akun."
);

const trustWhatsApp = $("trustWhatsApp");

if (trustWhatsApp) {
  trustWhatsApp.href = waLink(
    "Halo Admin Enzet Store, saya ingin bertanya tentang stock akun."
  );
}

/* Pencarian */
$("searchInput").addEventListener("input", e => {
  searchTerm = e.target.value.toLowerCase().trim();
  renderProducts();
});

/* Filter game */
$("gameFilters").addEventListener("click", e => {
  const btn = e.target.closest("[data-game]");
  if (!btn) return;

  activeGame = btn.dataset.game;

  document.querySelectorAll(".game-tile").forEach(b => {
    b.classList.toggle("active", b === btn);
  });

  renderProducts();
});

/* Klik produk dan zoom */
$("productGrid").addEventListener("click", e => {
  const zoom = e.target.closest("[data-zoom-src]");

  if (zoom) {
    e.preventDefault();
    openImageZoom(zoom.dataset.zoomSrc, zoom.dataset.zoomAlt);
    return;
  }

  const btn = e.target.closest("[data-detail]");

  if (btn) showDetail(btn.dataset.detail);
});

$("detailContent").addEventListener("click", e => {
  const zoom = e.target.closest("[data-zoom-src]");

  if (zoom) {
    openImageZoom(zoom.dataset.zoomSrc, zoom.dataset.zoomAlt);
  }
});

/* Login admin */
function openAdminPanel() {
  if (isAdmin) {
    $("adminLoginView").classList.add("hidden");
    $("adminDashboard").classList.remove("hidden");
    renderAdminList();
  } else {
    $("adminLoginView").classList.remove("hidden");
    $("adminDashboard").classList.add("hidden");
  }

  openModal("adminModal");
}

/* Dashboard dibuka melalui URL ?admin=1 */
document.querySelectorAll("[data-close]").forEach(b => {
  b.addEventListener("click", () => closeModal(b.dataset.close));
});

document.querySelectorAll(".modal").forEach(m => {
  m.addEventListener("click", e => {
    if (e.target === m) closeModal(m.id);
  });
});

document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    document.querySelectorAll(".modal:not(.hidden)").forEach(m => {
      closeModal(m.id);
    });

    if (!$("imageLightbox").classList.contains("hidden")) {
      closeImageZoom();
    }
  }
});

$("loginForm").addEventListener("submit", async e => {
  e.preventDefault();

  const button = e.submitter || e.target.querySelector('button[type="submit"]');

  button.disabled = true;
  button.textContent = "Memeriksa...";

  try {
    await api("/api/admin-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: $("adminUsername").value,
        password: $("adminPassword").value
      })
    });

    isAdmin = true;
    $("loginError").textContent = "";

    $("adminLoginView").classList.add("hidden");
    $("adminDashboard").classList.remove("hidden");

    await refreshProducts();
    renderAdminList();

  } catch (err) {
    $("loginError").textContent = err.message;
  } finally {
    button.disabled = false;
    button.textContent = "Masuk Dashboard";
  }
});

/* Logout */
$("logoutBtn").addEventListener("click", async () => {
  try {
    await api("/api/admin-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ logout: true })
    });
  } catch {}

  isAdmin = false;
  $("adminPassword").value = "";

  $("adminLoginView").classList.remove("hidden");
  $("adminDashboard").classList.add("hidden");
});

/* Simpan akun baru atau perubahan */
$("productForm").addEventListener("submit", async e => {
  e.preventDefault();

  const button = $("saveProductBtn");

  const regularPrice = Number($("pPrice").value);
  const salePriceInput = $("pSalePrice").value.trim();
  const salePrice = salePriceInput === "" ? null : Number(salePriceInput);

  if (!Number.isFinite(regularPrice) || regularPrice <= 0) {
    alert("Harga normal harus lebih dari 0.");
    return;
  }

  if (
    salePrice !== null &&
    (!Number.isFinite(salePrice) || salePrice <= 0 || salePrice >= regularPrice)
  ) {
    alert("Harga diskon harus lebih dari 0 dan lebih rendah dari harga normal.");
    return;
  }

  button.disabled = true;
  button.textContent = "Mengunggah foto...";

  const id = $("editId").value || `ez-${Date.now()}`;
  const previous = products.find(p => p.id === id);

  const item = {
    id,
    name: $("pName").value.trim(),
    game: $("pGame").value,
    price: regularPrice,
    salePrice,
    tag: $("pTag").value.trim() || "READY STOCK",
    images: selectedImageData.slice(),
    image: selectedImageData[0] || "",
    description: $("pDescription").value.trim() ||
      "Hubungi admin untuk informasi detail akun.",
    sold: previous?.sold || false
  };

  try {
    await saveProductOnline(item);

    resetProductForm();
    renderProducts();
    renderAdminList();

    alert("Stock berhasil disimpan online.");
  } catch (err) {
    alert(`Stock belum tersimpan: ${err.message}`);
  } finally {
    button.disabled = false;

    button.textContent = $("editId").value
      ? "Simpan Perubahan"
      : "＋ Tambah Stock";
  }
});

$("cancelEdit").addEventListener("click", resetProductForm);

/* Edit, tandai SOLD, aktifkan kembali, dan hapus */
$("adminProductList").addEventListener("click", async e => {
  const edit = e.target.closest("[data-edit]");
  const del = e.target.closest("[data-delete]");
  const sold = e.target.closest("[data-sold]");

  if (edit) {
    editProduct(edit.dataset.edit);
    return;
  }

  try {
    if (sold) {
      const result = await api("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle",
          id: sold.dataset.sold
        })
      });

      products = result.products;
      renderProducts();
      renderAdminList();
    }

    if (del) {
      const p = products.find(x => x.id === del.dataset.delete);

      if (p && confirm(`Hapus "${p.name}" dari stock?`)) {
        const result = await api("/api/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "delete",
            id: p.id
          })
        });

        products = result.products;
        renderProducts();
        renderAdminList();
      }
    }
  } catch (err) {
    alert(err.message);
  }
});

/* Jalankan website */
async function startStore() {
  try {
    await refreshProducts();
  } catch (err) {
    console.error(err);

    $("emptyState").classList.remove("hidden");
    $("emptyState").querySelector("h3").textContent =
      "Stock sedang tidak dapat dimuat";
  }

  if (new URLSearchParams(window.location.search).get("admin") === "1") {
    openModal("adminModal");

    try {
      const session = await api("/api/admin-login");

      if (session.authenticated) {
        isAdmin = true;

        $("adminLoginView").classList.add("hidden");
        $("adminDashboard").classList.remove("hidden");

        await refreshProducts();
        renderAdminList();
      }
    } catch (err) {
      $("loginError").textContent = err.message;
    }
  }
}

startStore();
