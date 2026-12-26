# SPEC: Fitur `maps` (Peta Kualitas Udara)

**Pemilik:** Anggota 2 · **Folder:** `src/features/maps/` · **Branch:** `fitur/maps`
**Baca dulu:** `CONTRACT.md` (terutama §8 Prinsip IMK)

## Tujuan
Pengguna melihat sebaran kualitas udara di semua lokasi dalam satu peta, lalu bisa membuka detail lokasi dan berpindah ke Beranda untuk lokasi itu.

## Tampil di
Halaman `/maps` (`MapsPage.jsx`, default export). Menu sidebar "Peta".

## Desain
Belum ada desain di Figma, dan **tidak perlu dibuat**. Pakai pola halaman bersama: `PageHeader` di atas, lalu peta dan daftar lokasi berdampingan (bertumpuk di layar sempit). Panel detail memakai `Card`.

## Yang sudah tersedia (`@shared`)
- `useCurrentAll()` → pembacaan jam ini untuk 9 lokasi. `useLocations()` → `{ id, name, region, lat, lon }`.
- `assess(reading)` → `{ ispu, category, dominant, pollutants, uv }`.
- `categoryInfo(category)` → `{ label, colorVar, onColorVar }`. Pakai `var(${info.colorVar})` untuk warna poligon wilayah dan badge marker.
- `useActiveLocation()` → `{ locationId, setLocationId }`. `setLocationId(id, { to: "/" })` mengganti lokasi sekaligus membuka Beranda.
- Komponen: `PageHeader`, `Card`, `Button`, `CategoryPill`, `UvPill`, `CategoryLegend`, `InfoTip`, `Skeleton`, `ErrorState`.
- `POLLUTANTS` (label + nama lengkap + satuan), `formatConcentration`, `formatDateTime`.
- Package terpasang: **`leaflet@1.9.4`** dan **`react-leaflet@4.2.1`**. Impor CSS-nya di file fitur: `import "leaflet/dist/leaflet.css";`
- Halaman sudah di-*lazy load*, jadi Leaflet dan data batas wilayah tidak membebani halaman lain.

## Data batas wilayah lokal (disetujui koordinator — `CHG-MAPS-001`)
- Disimpan statis di `src/features/maps/data/regionBoundaries.json` agar tetap dalam scope fitur (`npm run check:scope -- maps`) dan tanpa `fetch` runtime (`CONTRACT.md` §5).
- Sumber resmi terbuka: batas administratif **ADM2 (Kota/Kabupaten) Indonesia** dari **geoBoundaries (`gbOpen/IDN/ADM2`, sumber BPS/WFP/OCHA ROAP, CC BY 3.0 IGO)**, disederhanakan agar ukuran file ringan (aktual **68,06 KB**, di bawah target ≤ 120 KB) dan menyertakan metadata sumber, lisensi, tanggal ambil, serta daftar nama ADM2 di dalam JSON.
- Cakupan eksak 9 wilayah:
  - `jakarta` (**Jabodetabek**): gabungan 13 ADM2 daratan — Jakarta Pusat, Jakarta Utara, Jakarta Barat, Jakarta Selatan, Jakarta Timur, Kota Bogor, Kab. Bogor, Kota Depok, Kota Tangerang, Kota Tangerang Selatan, Kab. Tangerang, Kota Bekasi, Kab. Bekasi *(Kepulauan Seribu dikecualikan agar bingkai fokus daratan Jabodetabek tetap proporsional)*.
  - 8 lokasi lainnya (`serang`, `bandung`, `surabaya`, `yogyakarta`, `denpasar`, `medan`, `pekanbaru`, `ambon`): batas administratif **Kota** masing-masing (bukan provinsi, menjaga N2).
- Detail keputusan, risiko, dan panduan rollback dicatat di `src/features/maps/CHANGES.md` (`CHG-MAPS-001`).

## Kebutuhan
1. `PageHeader` berjudul "Peta Kualitas Udara" dengan deskripsi singkat ("Pilih lokasi di peta atau di daftar untuk melihat detailnya.").
2. **Peta** berpusat di Indonesia dengan `fitBounds` otomatis agar seluruh 9 lokasi terlihat penuh saat pertama dibuka (baik di 1440 px maupun 390 px), tile OpenStreetMap dengan **atribusi wajib tampil**: `© OpenStreetMap contributors` serta atribusi sumber batas wilayah (`geoBoundaries (BPS, CC BY 3.0 IGO)`).
3. **Poligon bentuk wilayah + badge angka per lokasi (`CHG-MAPS-001`):**
   - Setiap lokasi menampilkan **poligon batas wilayah ADM2** yang diwarnai mengikuti kategori parameter aktif (`ISPU` / `PM2.5` / `UV`) memakai token CSS `var(${info.colorVar})` (tanpa kode hex), dengan *fill* semi-transparan agar label & jalan pada peta dasar tetap terbaca di mode terang maupun gelap, serta garis batas yang ditebalkan saat lokasi aktif/terpilih.
   - **Badge angka** (lingkaran kecil berwarna kategori dengan nilai numerik di dalamnya) **tetap ditampilkan** di atas tiap wilayah agar angka terbaca tanpa klik (N6/S8), tidak hanya mengandalkan warna (S2), dan tetap mudah dilihat/diklik pada zoom seluruh Indonesia (ketika ukuran kota kecil hanya beberapa piksel).
   - Mengklik poligon wilayah maupun badge angkanya sama-sama memilih lokasi dan membuka panel detail.
4. **Lokasi aktif** (`useActiveLocation`) dipilih saat halaman dibuka: poligon dan badge dipertegas garis tepinya, dan panel detailnya terbuka.
5. **Fokus wilayah responsif terhadap klik pengguna (`CHG-MAPS-002`):** saat halaman pertama dibuka, peta tetap menampilkan seluruh 9 lokasi Indonesia. Begitu pengguna mengklik marker, poligon wilayah, atau baris di Daftar Lokasi, peta langsung membingkai (`fitBounds`) batas poligon wilayah tersebut (tanpa auto-scroll halaman). Tombol **"Lihat semua"** mengembalikan tampilan ke seluruh 9 lokasi Indonesia, dan tombol **"Perbesar ke \<Lokasi\>"** tetap tersedia untuk memfokuskan ulang setelah pengguna menggeser atau mereset peta.
6. **Klik poligon/marker** membuka panel detail (`Card`) berisi nama dan wilayah, ISPU + `CategoryPill`, polutan dominan (label + nama lengkap), nilai kelima polutan + UV (`formatConcentration`, `UvPill`), dan waktu pembaruan (`formatDateTime`). Panel punya tombol tutup dan bisa ditutup dengan `Esc` bertingkat (jika `InfoTip` terbuka, `Esc` pertama hanya menutup `InfoTip`).
7. **Tombol "Lihat di Beranda"** (`Button variant="primary"`): `setLocationId(id, { to: "/" })`. Tombol Back browser kembali ke Peta.
8. **Legenda**: `<CategoryLegend />` selalu terlihat di atas area peta & daftar (saat mode UV, legenda UV tampil di atas dan `<CategoryLegend compact />` tetap tampil di bawahnya untuk panel detail).
9. **Daftar lokasi** di samping peta (di atas peta pada layar sempit): diurutkan dari nilai parameter aktif tertinggi, setiap baris berupa `<button>` dengan nama + `CategoryPill`/`UvPill`. Memilih baris = memilih wilayah di peta dan membuka panel. Ini juga jalur akses untuk keyboard dan pembaca layar.
10. State memuat (skeleton peta dan daftar), gagal (`ErrorState`), kosong (`EmptyState`), serta penanganan data bolong (Medan).
11. Opsional (sudah diterapkan): `SegmentedControl` untuk memilih parameter yang diwarnai (ISPU / PM2.5 / UV).

## Di luar scope
- Heatmap atau interpolasi antarlokasi (poligon hanya menampilkan batas administratif 9 lokasi resmi, bukan interpolasi nilai antarwilayah dan bukan batas provinsi).
- Geolokasi perangkat ("lokasi saya").

## Catatan teknis
- Leaflet butuh tinggi eksplisit. Beri container peta `height` (misalnya `min(70vh, 540px)`) di CSS Module.
- Ikon marker bawaan Leaflet sering rusak di Vite. `divIcon` untuk badge angka dan `<Polygon>` dari `react-leaflet` untuk bentuk wilayah menghindari masalah ini sekaligus menjaga reaktivitas warna tanpa remount.
- Layer poligon dipisah ke komponen khusus (`RegionBoundariesLayer.jsx`) agar mudah diuji dan mudah di-rollback bila terjadi masalah.
- Jangan memasang package ikon, peta, atau GIS tambahan di `package.json`.

## Checklist IMK
| Kode | Harus terlihat di fitur ini |
|---|---|
| N1 | Lokasi aktif & terpilih ditandai tegas pada poligon wilayah, badge, dan daftar; waktu pembaruan di panel detail |
| N2 | Batas administratif **Kota** & kawasan **Jabodetabek** (bukan provinsi); nama lengkap polutan; atribusi sumber data jelas |
| N3 / S6 | Panel detail bisa ditutup (tombol + Esc bertingkat); tombol "Lihat semua" mengembalikan zoom; Back dari Beranda kembali ke Peta |
| N4 / S1 | `PageHeader`, `Card`, `Button`, `CategoryPill`, `CategoryLegend`, `SegmentedControl`, `InfoTip` dari `@shared` |
| N6 / S8 | Angka ISPU tetap tertulis di badge atas poligon (tidak perlu klik untuk tahu); legenda selalu terlihat |
| N7 | Klik marker, poligon, atau baris daftar langsung membingkai bentuk wilayah terpilih; tombol "Perbesar ke \<Lokasi\>" & "Lihat semua" mempercepat navigasi ulang |
| N8 | Poligon memakai fill semi-transparan agar peta dasar tetap bersih; panel detail ringkas tanpa teks duplikat |
| N10 | `InfoTip` pada ISPU, polutan dominan, sub-indeks, satuan, dan tiap parameter di panel detail (tanpa terpotong di 390 px) |
| S2 | Daftar lokasi sebagai alternatif peta untuk keyboard & pembaca layar; warna poligon selalu disertai badge angka & label teks |
| S4 | "Lihat di Beranda" menutup alur dengan jelas (pindah ke Beranda dengan lokasi itu + toast) |
| S7 | Tampilan awal tetap se-Indonesia; zoom wilayah hanya terjadi atas aksi klik pengguna (tanpa auto-scroll halaman) dan mudah dibalik lewat "Lihat semua" |

## Kriteria selesai
### Baseline v1 & perbaikan audit (sudah selesai)
- [x] 9 marker tampil dengan warna dan angka ISPU yang benar (bandingkan dengan `assess`). Marker Jabodetabek mewakili satu wilayah, dengan keterangan cakupan tanpa duplikasi.
- [x] Di mode `mock`, Medan (data bolong) tetap tampil dengan benar.
- [x] "Lihat di Beranda" membuka `/` dengan lokasi itu aktif, dan Back kembali ke Peta.
- [x] Legenda dan atribusi OSM terlihat.
- [x] Semua lokasi bisa dipilih dengan keyboard lewat daftar.
- [x] Di 390 px: daftar dan peta bertumpuk, tidak ada scroll horizontal, dan `InfoTip` tidak terpotong.
- [x] Hasil `npm run build` menunjukkan Leaflet hanya ada di chunk `MapsPage`.
- [x] Rapi di terang dan gelap.

### Target perubahan `CHG-MAPS-001` (poligon batas wilayah ADM2 — selesai & terverifikasi)
- [x] `src/features/maps/data/regionBoundaries.json` tersedia untuk semua 9 `locationId` (ADM2 resmi BPS/geoBoundaries, ter-simplify **68,06 KB** ≤ 120 KB, lengkap dengan metadata sumber & lisensi, tanpa `fetch` runtime).
- [x] 9 poligon batas wilayah tampil di peta dengan warna token `var(--...)` sesuai parameter aktif (`ISPU` / `PM2.5` / `UV`), transparan rapi di mode terang & gelap, dan badge angka tetap tampil di atasnya.
- [x] Klik pada poligon wilayah maupun badge angka memilih lokasi dan membuka `DetailPanel`; hover menampilkan tooltip wilayah.
- [x] Mengklik marker, poligon wilayah, atau baris di Daftar Lokasi langsung memperbesar (`fitBounds`) ke geometri poligon wilayah tersebut (tanpa auto-scroll halaman); tampilan awal tetap 9/9 lokasi Indonesia dan tombol "Lihat semua" mengembalikannya (`CHG-MAPS-002`).
- [x] Atribusi sumber batas wilayah (`geoBoundaries (BPS, CC BY 3.0 IGO)`) tampil bersama atribusi OpenStreetMap dan terbungkus rapi di layar 390 px.
- [x] Hasil `npm run build` memastikan Leaflet + data poligon hanya masuk ke chunk `MapsPage` (tidak membebani chunk utama).
- [x] Unit test memverifikasi integritas 9 wilayah di `regionBoundaries.json`, render poligon, interaksi klik poligon, pergantian metrik, serta data bolong Medan.
- [x] Semua baris di checklist IMK & Definition of Done `CONTRACT.md` §9 (termasuk `npm run verify` dan `npm run check:scope -- maps`) lulus.

## Riwayat perubahan SPEC
- **2026-11-04 (v1):** Implementasi awal peta Leaflet 9 marker + daftar lokasi + panel detail + switcher ISPU/PM2.5/UV.
- **2026-12-25 (audit):** Perbaikan viewport `fitBounds`, `Escape` bertingkat, posisi `InfoTip` di 390 px, duplikasi teks Jabodetabek, dan legenda mode UV.
- **2026-12-26 (`CHG-MAPS-001` — diterapkan & terverifikasi):** Penambahan poligon batas administratif ADM2 (Kota & kawasan Jabodetabek) di bawah badge angka atas persetujuan koordinator. Lihat [CHANGES.md](./CHANGES.md).
- **2026-12-26 (`CHG-MAPS-002` — diterapkan & terverifikasi):** Mengklik marker, poligon wilayah, atau baris Daftar Lokasi langsung membingkai (`fitBounds`) ke poligon wilayah tersebut tanpa auto-scroll halaman; tampilan awal tetap seluruh Indonesia dan mudah dikembalikan lewat "Lihat semua". Lihat [CHANGES.md](./CHANGES.md).

## Prompt awal untuk AI agent
```
Kerjakan fitur "maps" di repo ini. Ini tugas mata kuliah IMK: ikuti prinsip Nielsen
dan Shneiderman di CONTRACT.md §8. Baca AGENTS.md, CONTRACT.md, dan
src/features/maps/SPEC.md dulu. Tulis kode hanya di src/features/maps/.
Ganti placeholder MapsPage.jsx dengan peta Leaflet (react-leaflet sudah terpasang) dan
daftar lokasi sesuai SPEC, memakai PageHeader, Card, Button, CategoryPill, CategoryLegend
dari "@shared". Warna hanya dari token CSS dan categoryInfo(). Akhiri dengan
npm run verify dan npm run check:scope -- maps, lalu isi tabel "Prinsip IMK yang diterapkan".
```
