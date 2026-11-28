# ENZET STORE — Online Stock + HD Photo Upload

Versi ini mempertahankan tampilan Enzet Store, kategori Free Fire dan Mobile Legends, status SOLD, galeri multi-foto, zoom, tautan Top Up, dan Info & Kontak Admin. Penyimpanan stok dan foto kini memakai **Netlify Blobs**, sehingga data tersimpan online dan dapat dilihat semua pengunjung/perangkat.

## Fitur
- Stok disimpan online, bukan `localStorage`.
- Foto diproses hingga sisi terpanjang 2400 px dengan kualitas WebP/JPEG tinggi.
- Upload sampai 12 foto per akun langsung dari galeri HP.
- Foto asli hasil kompresi HD disimpan di Netlify Blobs; halaman katalog memakai foto sampul, detail menampilkan galeri, dan foto dapat diperbesar.
- Admin dapat menambah, mengedit, menghapus, serta menandai stok SOLD.
- Akses Admin tidak tampil sebagai tombol di halaman publik. Buka melalui `/?admin=1`.
- Login admin diverifikasi di server, memakai cookie HttpOnly dan password yang disimpan di environment Netlify, bukan di JavaScript publik.
- Nomor WhatsApp admin: +62 882-0196-80608.

## Penting: persiapan satu kali di Netlify

**Jangan unggah hanya `index.html`.** Deploy seluruh folder ini agar Netlify Functions dan penyimpanan online ikut aktif.

### 1. Pasang melalui GitHub (disarankan)
Netlify Functions perlu proses deploy yang mendukung fungsi. Cara paling mudah untuk pemakaian berkelanjutan adalah menghubungkan folder proyek ini ke repository GitHub lalu menghubungkan repository tersebut di Netlify.

1. Ekstrak ZIP.
2. Upload seluruh isi folder `enzet-store` ke repository GitHub baru.
3. Di Netlify, pilih **Add new project → Import an existing project** lalu pilih repository tersebut.
4. Build command: kosongkan. Publish directory: `.`
5. Deploy project.

Alternatif untuk komputer: install Node.js, jalankan `npm install`, lalu deploy memakai Netlify CLI (`npx netlify deploy --prod`).

### 2. Buat password admin di Netlify
Setelah project dibuat:
1. Buka **Project configuration → Environment variables**.
2. Tambahkan `ENZET_ADMIN_PASSWORD` dengan password kuat buatan sendiri (minimal 14 karakter).
3. Opsional: tambahkan `ENZET_ADMIN_USERNAME` jika ingin mengganti username; jika tidak diisi, username adalah `admin`.
4. Simpan lalu lakukan **Redeploy** agar environment variable aktif.

Jangan pernah menaruh password admin di file `app.js`, HTML, atau mengirimkannya di chat. Jangan gunakan password contoh.

### 3. Buka dan kelola stok
- Halaman toko: `https://DOMAIN-KAMU/`
- Panel admin rahasia: `https://DOMAIN-KAMU/?admin=1`
- Username bawaan: `admin` (kecuali kamu mengatur `ENZET_ADMIN_USERNAME`).
- Password: password yang kamu atur di Environment variables Netlify.

Setelah login, tambahkan nama akun, game, harga, label, pilih beberapa foto dari galeri HP, lalu tekan **Tambah Stock**. Foto dan data akan diunggah ke Netlify. Pengunjung lain akan melihat stok yang sama setelah halaman dimuat ulang.

## Catatan tentang stok lama
Stok pada versi sebelumnya tersimpan di penyimpanan browser HP admin (localStorage), bukan di server. Data lokal tersebut tidak dapat dibaca otomatis oleh versi online ini. Setelah versi ini aktif, masukkan kembali stok yang ingin ditampilkan melalui panel admin. Foto baru akan tersimpan online.

## Detail teknis
- `netlify/functions/products.mjs`: API katalog publik dan pengelolaan stok terproteksi.
- `netlify/functions/media.mjs`: upload dan penyajian gambar.
- `netlify/functions/admin-login.mjs`: login, logout, dan sesi admin.
- `netlify/lib/shared.mjs`: Netlify Blobs dan validasi sesi.
- `@netlify/blobs`: penyimpanan site-wide; region `ap-southeast-1` (Singapore).

Jika project Netlify memakai Deploy Preview, ingat bahwa Netlify Blobs site-wide berbagi data antar konteks deploy. Gunakan deploy production untuk mengelola data toko live.
