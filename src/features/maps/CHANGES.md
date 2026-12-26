# Jejak Perubahan & Keputusan Desain — Fitur `maps`

Dokumen ini mencatat setiap perubahan desain/spesifikasi pada `src/features/maps/` di luar desain baseline agar dapat ditelusuri (*traceable*), diaudit terhadap prinsip IMK (`CONTRACT.md` §8), dan mudah dikembalikan (*rollback*) apabila timbul masalah di kemudian hari.

---

## `CHG-MAPS-001` — Visualisasi Poligon Batas Administratif Wilayah (ADM2)

| Field | Nilai |
|---|---|
| **ID** | `CHG-MAPS-001` |
| **Tanggal** | 2026-12-26 |
| **Pemilik fitur** | Anggota 2 (`src/features/maps/`) |
| **Status** | **Diterapkan & Terverifikasi** (lolos `npm run verify`, `check:scope`, dan audit browser 1440 px & 390 px) |
| **Persetujuan** | Disetujui koordinator setelah diskusi desain |
| **Target SPEC** | [SPEC.md](./SPEC.md) (Kebutuhan #2, #3, #5, Di luar scope, Kriteria selesai) |
| **Scope file** | 100% di dalam `src/features/maps/` (mematuhi `npm run check:scope -- maps`) |

### 1. Latar Belakang & Keputusan
Sebelumnya peta hanya menampilkan marker lingkaran angka pada koordinat titik `(lat, lon)`. Untuk memperjelas cakupan spasial masing-masing wilayah (terutama kawasan gabungan **Jabodetabek** serta batas kota lainnya), disepakati penambahan layer poligon batas wilayah dengan 3 keputusan yang dikunci:

1. **Poligon wilayah + badge angka tetap tampil (bukan menggantikan angka):**
   - **Alasan IMK:** Memenuhi **S2** (kategori tidak boleh hanya dibedakan dengan warna), **N6/S8** (nilai ISPU langsung terbaca tanpa klik), serta keterbacaan & target klik ≥ 44 px saat zoom seluruh Indonesia ketika luas kota kecil hanya beberapa piksel.
2. **Level geografis ADM2 resmi (Kota & kawasan Jabodetabek, bukan Provinsi):**
   - **Alasan IMK:** Memenuhi **N2** (*kesesuaian dengan dunia nyata*, sesuai checklist `SPEC.md`: *"Nama kota (bukan provinsi)"*). Mewarnai seluruh provinsi dari satu titik kota akan menyesatkan.
   - **Jabodetabek (`jakarta`)** menggabungkan 13 unit ADM2 daratan: Jakarta Pusat, Jakarta Utara, Jakarta Barat, Jakarta Selatan, Jakarta Timur, Kota Bogor, Kab. Bogor, Kota Depok, Kota Tangerang, Kota Tangerang Selatan, Kab. Tangerang, Kota Bekasi, dan Kab. Bekasi *(Kepulauan Seribu dikecualikan agar bingkai fokus daratan Jabodetabek tidak tertarik jauh ke Laut Jawa)*.
   - **8 lokasi lain** memakai batas administratif **Kota**: Kota Serang, Kota Bandung, Kota Surabaya, Kota Yogyakarta, Kota Denpasar, Kota Medan, Kota Pekanbaru, dan Kota Ambon.
3. **Semua aset & dokumentasi disimpan di `src/features/maps/`:**
   - **Alasan teknis:** Mematuhi `CONTRACT.md` §2 (tidak mengubah `src/shared/` atau `package.json`) dan `CONTRACT.md` §5 (tanpa `fetch` runtime ke server eksternal).

### 2. Sumber Data & Lisensi (*Data Provenance*)
- **Sumber aktual:** **geoBoundaries `gbOpen` Indonesia ADM2** (`https://www.geoboundaries.org/api/current/gbOpen/IDN/ADM2/`, snapshot `geoBoundaries-IDN-ADM2_simplified.geojson`), bersumber dari **Badan Pusat Statistik (BPS - Statistics Indonesia), World Food Programme, OCHA ROAP** (tahun data 2020).
- **Lisensi aktual:** **Creative Commons Attribution 3.0 Intergovernmental Organisations (CC BY 3.0 IGO)**.
- **Penyimpanan:** `src/features/maps/data/regionBoundaries.json` (statis, diimpor lewat `regionBoundaries.js` sehingga hanya masuk ke *lazy-loaded* chunk `MapsPage`).
- **Penyederhanaan geometri:** Algoritma Douglas-Peucker (`tolerance = 0.0012°` ≈ 130 m) + pembulatan koordinat 4 desimal (±11 m), menghasilkan ukuran aktual **68,06 KB** (3.578 vertex untuk seluruh 9 wilayah).
- **Metadata di dalam file JSON:** `source`, `sourceUrl`, `metadataUrl`, `boundaryYearRepresented`, `license`, `licenseShort`, `fetchedAt`, `simplification`, `notes`, serta `regions` (memuat `sourceAdminNames`, `sourceShapeIds`, `bbox`, dan `geometry` untuk setiap `locationId`).
- **Atribusi di UI:** Ditampilkan bersama atribusi OpenStreetMap di sudut kanan bawah peta (`© OpenStreetMap contributors · Batas wilayah: geoBoundaries (BPS, CC BY 3.0 IGO)`).

### 3. Arsitektur Komponen yang Diterapkan
- `src/features/maps/data/regionBoundaries.json` — data geometri 9 wilayah ADM2 + metadata provenance (68,06 KB).
- `src/features/maps/regionBoundaries.js` — utilitas non-JSX untuk konversi & cache `[lon, lat]` → `[lat, lon]`, perhitungan `L.latLngBounds` per wilayah, dan konstanta atribusi (dipisah dari JSX agar bebas warning `react-refresh/only-export-components`).
- `src/features/maps/RegionBoundariesLayer.jsx` — komponen terisolasi yang merender `<Polygon>` (`react-leaflet`) secara reaktif terhadap metrik aktif (`ISPU` / `PM2.5` / `UV`), status aktif/terpilih (`bringToFront()` otomatis), tooltip hover, klik wilayah, serta guard defensif untuk lingkungan tanpa renderer vektor.
- `src/features/maps/MapsPage.jsx` — mengintegrasikan `RegionBoundariesLayer` di bawah badge angka (`overlayPane` < `markerPane`) dan meningkatkan tombol **"Perbesar ke \<Lokasi\>"** agar melakukan `fitBounds` ke batas poligon lokasi terpilih.
- `src/features/maps/maps.module.css` — styling path poligon dan pembungkusan teks atribusi di 390 px (100% token CSS `var(--...)`).
- `src/features/maps/MapsPage.test.jsx` — tambahan unit test integritas 9 wilayah di JSON (termasuk pengecualian Kepulauan Seribu dan verifikasi titik koordinat di dalam bbox), render 9 poligon, klik langsung poligon, dan pergantian metrik warna (ditambah stub `SVGElement.prototype.createSVGRect` khusus `jsdom`).

### 4. Risiko & Mitigasi
| Risiko | Dampak | Mitigasi |
|---|---|---|
| Kota kecil (Yogyakarta, Denpasar, Bandung) hanya tampak 1–4 px di zoom Indonesia | Sulit dilihat/diklik di tampilan awal | Badge angka 40–46 px tetap tampil di atas poligon; klik **"Perbesar ke \<Lokasi\>"** membingkai poligon dengan `fitBounds`. |
| Ukuran GeoJSON mentah terlalu besar (puluhan MB) | Memperlambat halaman `/maps` | Hanya mengekstrak 9 wilayah (21 poligon ADM2 sumber) dan menyederhanakan koordinat hingga target ≤ 120 KB (diukur di hasil `npm run build`). |
| Warna poligon menutupi label nama kota/jalan pada tile OSM | Keterbacaan peta menurun (N8, S2) | `fillOpacity` dijaga lembut (`0.28` normal, `0.42` terpilih) dengan garis batas tegas (`weight: 2`–`3`) memakai token CSS `var(--cat-...)` / `var(--uv-...)`. |
| Pengujian di `jsdom` gagal merender SVG/canvas Leaflet | `npm test` gagal | Memakai `<Polygon>` SVG bawaan `react-leaflet` dan mengecek guard `getSize()` seperti pada `MapViewportController`. |
| `.env.example` terhapus di working tree lokal | `npm run check:scope -- maps` gagal | Dipulihkan ke state `HEAD` sebelum verifikasi akhir. |

### 5. Rencana Rollback (Jika Terjadi Masalah di Masa Depan)
Karena layer poligon diisolasi pada file tersendiri:
1. Hapus pemanggilan `<RegionBoundariesLayer ... />` dan impor `regionBoundaries.js` di `MapsPage.jsx`, lalu kembalikan `handleFocusSelectedOnMap` ke `setView([lat, lon], FOCUS_ZOOM)`.
2. Hapus `src/features/maps/RegionBoundariesLayer.jsx`, `src/features/maps/regionBoundaries.js`, dan `src/features/maps/data/regionBoundaries.json`.
3. Kembalikan atribusi `TileLayer` ke `© OpenStreetMap contributors` saja, lalu jalankan `npm run verify`.

### 6. Catatan Eksekusi Aktual (2026-12-26)
- **Kebersihan scope:** `.env.example` dipulihkan ke `HEAD` (tanpa menghapus `.env` lokal); `npm run check:scope -- maps` lulus (8 file berubah, seluruhnya di `src/features/maps/`).
- **Ukuran aset & bundle build:**
  - `src/features/maps/data/regionBoundaries.json`: **68,06 KB** (3.578 vertex: Jabodetabek 13 sub-poligon / 2.507 vertex + 8 kota 59–241 vertex).
  - Chunk produksi `MapsPage`: `244,25 kB` (**71,55 kB gzip**, CSS `26,70 kB`); chunk utama `index` tidak terdampak (`225,00 kB`).
- **Verifikasi otomatis (`npm run verify`):** ESLint 0 error/warning, **10/10 file test / 123 test lulus** (12 test di `MapsPage.test.jsx`), `vite build` sukses.
- **Verifikasi browser (1440 px & 390 px):**
  - 9/9 poligon & badge tampil dalam peta; atribusi OSM + geoBoundaries terbaca rapi (wrap 2 baris di 390 px, 0 horizontal overflow, 0 console error).
  - Klik **"Perbesar ke Jabodetabek"**, **"Perbesar ke Bandung"**, dan **"Perbesar ke Yogyakarta"** membingkai siluet batas wilayah secara proporsional; **"Lihat semua"** mengembalikan 9/9 lokasi.
  - Klik langsung pada area poligon (di luar badge) mengganti `DetailPanel` dengan benar; pergantian `ISPU`/`PM2.5`/`UV` dan state `?simulasi=kosong` / `?simulasi=gagal` berjalan normal.
  - Penyempurnaan akhir hasil inspeksi visual: garis tepi poligon terpilih menggunakan `var(--color-border-strong)` agar tetap kontras di atas tile peta OSM terang pada mode terang maupun gelap.

---

## `CHG-MAPS-002` — Perbesar Otomatis ke Wilayah saat Klik Marker, Poligon, atau Daftar Lokasi

| Field | Nilai |
|---|---|
| **ID** | `CHG-MAPS-002` |
| **Tanggal** | 2026-12-26 |
| **Pemilik fitur** | Anggota 2 (`src/features/maps/`) |
| **Status** | **Diterapkan & Terverifikasi** |
| **Target SPEC** | [SPEC.md](./SPEC.md) (Kebutuhan #5, Checklist IMK N7 & S7, Kriteria selesai) |
| **Scope file** | `src/features/maps/MapsPage.jsx`, `MapsPage.test.jsx`, `SPEC.md`, `CHANGES.md` |

### 1. Perubahan Perilaku
- Saat halaman `/maps` pertama dibuka, peta **tetap menampilkan seluruh 9 lokasi Indonesia** (tidak langsung zoom ke satu lokasi) agar pengguna tetap mendapat gambaran nasional terlebih dahulu.
- Ketika pengguna mengklik **marker angka**, **poligon wilayah**, atau **baris lokasi di Daftar Lokasi**, `handleSelectLocation` kini langsung memicu `focusLocation` sehingga peta membingkai (`fitBounds`) ke batas poligon ADM2 wilayah tersebut secara instan (`animate: false`, ramah `prefers-reduced-motion`).
- Halaman **tidak melakukan auto-scroll** (tetap patuh `CONTRACT.md` §8.3), dan pengguna dapat langsung kembali ke tampilan seluruh Indonesia lewat tombol **"Lihat semua"** (N3 / S6) atau memfokuskan ulang setelah menggeser peta lewat **"Perbesar ke \<Lokasi\>"** (N7).

### 2. Rencana Rollback
Cukup hapus pemanggilan `if (target) focusLocation(target.location);` di `handleSelectLocation` pada `src/features/maps/MapsPage.jsx` jika ingin kembali ke mode fokus manual lewat tombol saja.

