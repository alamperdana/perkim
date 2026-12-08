Berikut rancangan ulang (_refactored blueprint_) yang berfokus murni pada ekosistem **PJU (Penerangan Jalan Umum)** beserta infrastruktur pendukungnya—mulai dari sumber kelistrikan, fisik tiang, inspeksi rutin, pengaduan masyarakat, hingga logistik perbaikan—tanpa melebar ke modul lain.

Dokumen ini siap dijadikan acuan langsung untuk menulis spesifikasi teknis (`PJU.md`).

---

## 1. Arsitektur Entitas Utama PJU

Dalam operasional PJU di lapangan, masalah tidak hanya terjadi pada bola lampu, tetapi sering kali bersumber dari **Box Panel / KWh Meter** (MCB turun, kontaktor rusak, atau tunggakan tagihan PLN). Karena itu, struktur data dibagi menjadi dua hierarki fisik: **Panel Kelistrikan** dan **Titik Tiang PJU**.

### A. `pju_panel` (Box Panel / APP PLN)

Mewakili titik sumber daya listrik yang menyuplai puluhan titik tiang PJU sekaligus.

- `id` (bigint, PK)
- `kode_panel` (string, unique) — Misal: `PNL-JBI-0045`
- `id_pelanggan_pln` (string, nullable, indexed) — Nomor IDPEL untuk rekonsiliasi tagihan listrik
- `nomor_meter` (string, nullable)
- `daya_va` (integer, nullable) — Misal: `2200`, `3500`, `5500`
- `jenis_tarif` (enum: `meterisasi`, `abodemen`, `non_pln`)
- `lat`, `lng` (decimal 10,7)
- `wilayah_id` (FK ke `peta_wilayah`)
- `alamat_lokasi` (string, nullable)
- `status_panel` (enum: `normal`, `gangguan`, `rusak`)
- `is_aktif` (boolean, default true)
- `timestamps`, `softDeletes()`

### B. `pju_titik` (Satu Baris = Satu Tiang PJU)

Entitas inti yang menyimpan spesifikasi fisik, kelistrikan, dan status terkini tiap tiang.

- `id` (bigint, PK)
- `kode_pju` (string, unique) — ID fisik tiang, misal: `PJU-JBI-00123` (bisa dicetak ke QR Code stiker tiang)
- `kategori` (enum: `jalan`, `pemukiman`)
- `panel_id` (FK nullable ke `pju_panel`) — Kosong jika PJU Solar Cell (PJUTS) mandiri
- `sumber_daya` (enum: `pln`, `solar_cell`, `hybrid`)
- `lat`, `lng` (decimal 10,7)
- `geometry` (jsonb, nullable) — Koordinat jaringan kabel/segmen jika dipetakan
- `wilayah_id` (FK ke `peta_wilayah`) — Kecamatan/Kelurahan
- `nama_jalan` (string, nullable) — Disimpan sebagai teks agar tidak bergantung pada ID eksternal OSM yang dinamis
- `jenis_jalan_id` (FK nullable ke `ref_jenis_jalan`) — Arteri, kolektor, lokal, lingkungan
- `jenis_tiang_id` (FK nullable ke `ref_jenis_tiang`) — Oktagonal galvanis, beton, pipa besi, tiang PLN numpang
- `tinggi_tiang_m` (decimal 4,1, nullable) — Menentukan armada perbaikan (tangga biasa vs _skylift/crane_)
- `jenis_lengan` (enum: `single`, `double`, `triple`, `sorot`)
- `jenis_lampu_id` (FK ke `ref_jenis_lampu`)
- `jumlah_mata_lampu` (smallint, default 1)
- `daya_watt` (smallint, nullable) — Daya per mata lampu (atau total daya terpasang)
- `tahun_pasang` (smallint, nullable)
- `masa_garansi_bulan` (smallint, nullable) — Untuk melacak klaim garansi lampu LED
- `status_lampu_id` (FK ke `ref_status_lampu`) — Menyala, mati, redup, berkedip (denormalisasi status terkini)
- `kondisi_fisik_id` (FK ke `ref_kondisi`) — Baik, miring, keropos/korosi, roboh (denormalisasi kondisi terkini)
- `pemeriksaan_terakhir_at` (timestamp, nullable)
- `perbaikan_terakhir_at` (timestamp, nullable)
- `is_aktif` (boolean, default true)
- `timestamps`, `softDeletes()`

---

## 2. Entitas Operasional & Siklus Pemeliharaan

Untuk mendukung kerja tim teknis di lapangan dari mulai deteksi kerusakan hingga penyelesaian pekerjaan (_work order_):

### A. `pju_pengaduan` (Laporan Warga / Call Center)

Menampung keluhan lampu mati atau tiang roboh dari masyarakat sebelum diverifikasi ke titik PJU tertentu.

- `id` (bigint, PK)
- `kode_tiket` (string, unique) — Misal: `TKT-202612-0012`
- `pju_id` (FK nullable ke `pju_titik`) — Bisa kosong saat warga melapor via patokan lokasi, lalu diisi operator setelah dipetakan
- `panel_id` (FK nullable ke `pju_panel`) — Diisi jika ternyata gangguan massal satu jalur panel
- `nama_pelapor` (string)
- `no_hp_pelapor` (string, nullable)
- `sumber_laporan` (enum: `web`, `whatsapp`, `call_center`, `patroli`)
- `deskripsi_keluhan` (text)
- `lat`, `lng` (decimal 10,7, nullable) — Pin lokasi dari pelapor
- `wilayah_id` (FK nullable ke `peta_wilayah`)
- `status_tiket` (enum: `baru`, `terverifikasi`, `proses_perbaikan`, `selesai`, `tidak_valid`)
- `ditangani_oleh` (FK nullable ke `users`)
- `timestamps`, `softDeletes()`

### B. `pju_pemeriksaan` (Inspeksi Rutin / Patroli Malam)

Mencatat hasil pengecekan berkala oleh petugas lapangan.

- `id` (bigint, PK)
- `pju_id` (FK ke `pju_titik`)
- `tanggal` (datetime)
- `petugas_id` (FK ke `users`)
- `status_lampu_id` (FK ke `ref_status_lampu`)
- `kondisi_fisik_id` (FK ke `ref_kondisi`)
- `tegangan_volt` (decimal 5,1, nullable) — Opsional jika dilakukan pengukuran kelistrikan
- `catatan` (text, nullable)
- `butuh_tindak_lanjut` (boolean, default false)
- `timestamps`
  _(Trigger/Observer: Setiap kali baris baru disimpan, sistem otomatis memperbarui `status_lampu_id`, `kondisi_fisik_id`, dan `pemeriksaan_terakhir_at` pada tabel `pju_titik`.)_

### C. `pju_perbaikan` (Riwayat Pemeliharaan & Penggantian Komponen)

Mencatat tindakan perbaikan baik yang berasal dari temuan patroli maupun pengaduan warga.

- `id` (bigint, PK)
- `pju_id` (FK nullable ke `pju_titik`)
- `panel_id` (FK nullable ke `pju_panel`)
- `pengaduan_id` (FK nullable ke `pju_pengaduan`) — Pemicu dari tiket warga
- `pemeriksaan_id` (FK nullable ke `pju_pemeriksaan`) — Pemicu dari inspeksi rutin
- `tanggal_perbaikan` (datetime)
- `teknisi_id` (FK ke `users`)
- `jenis_tindakan` (enum: `ganti_lampu`, `ganti_driver_ballast`, `perbaikan_kabel`, `perbaikan_panel_mcb`, `ganti_baterai_solar`, `perbaikan_tiang`, `lainnya`)
- `komponen_diganti` (string, nullable) — Misal: "Lampu LED Philips 90W"
- `jumlah_unit` (smallint, default 1)
- `sumber_stok` (enum: `gudang_dinas`, `klaim_garansi`, `pengadaan_langsung`)
- `estimasi_biaya` (decimal 12,2, nullable)
- `catatan_teknis` (text, nullable)
- `status_pasca_perbaikan` (enum: `menyala_normal`, `butuh_tindakan_lanjutan`)
- `timestamps`

### D. `pju_foto` (Dokumentasi Visual Terpusat)

Menyimpan seluruh bukti foto aset, inspeksi, pengaduan, maupun bukti _before-after_ perbaikan.

- `id` (bigint, PK)
- `pju_id` (FK nullable ke `pju_titik`)
- `panel_id` (FK nullable ke `pju_panel`)
- `pemeriksaan_id` (FK nullable ke `pju_pemeriksaan`)
- `perbaikan_id` (FK nullable ke `pju_perbaikan`)
- `pengaduan_id` (FK nullable ke `pju_pengaduan`)
- `path` (string) — Path di Laravel Storage (`public/pju/...`)
- `kategori_foto` (enum: `aset_tiang`, `aset_lampu`, `aset_panel`, `inspeksi`, `pengaduan`, `sebelum_perbaikan`, `sesudah_perbaikan`)
- `exif_lat`, `exif_lng` (decimal 10,7, nullable) — Validasi lokasi pengambilan foto
- `ukuran_bytes` (integer)
- `diambil_at` (timestamp, nullable)
- `diupload_oleh` (FK nullable ke `users`)
- `timestamps`

---

## 3. Tabel Referensi (Master Data PJU)

- `ref_jenis_lampu`: `id`, `kode`, `nama` (LED, SON-T, Merkuri, LVD, Solar All-in-One), `watt_default`, `umur_teknis_jam`.
- `ref_jenis_tiang`: `id`, `kode`, `nama` (Oktagonal Galvanis, Bulat Galvanis, Beton, Pipa Besi, Numpang Tiang PLN).
- `ref_status_lampu`: `id`, `kode`, `nama` (Menyala, Mati Total, Berkedip, Redup, Menyala Siang Hari / _Photocell_ Rusak), `warna_marker_hex` (untuk pewarnaan pin di peta secara otomatis).
- `ref_kondisi`: `id`, `kode`, `nama` (Baik, Perlu Perbaikan Ringan, Rusak Berat / Miring, Roboh / Membahayakan).
- `ref_jenis_jalan`: `id`, `kode`, `nama` (Arteri Primer, Arteri Sekunder, Kolektor, Lokal, Lingkungan / Gang).

---

## 4. Strategi Indeks & Query Peta (PostgreSQL)

Agar dashboard peta tetap responsif meski data mencapai puluhan ribu titik tiang:

1. **Composite Index pada `pju_titik`:**

- `(wilayah_id, kategori, status_lampu_id)` — Mempercepat filter kombinasi di sidebar dashboard (misal: _Tampilkan PJU Jalan yang Mati di Kecamatan Alam Barajo_).
- `(panel_id)` — Mempercepat visualisasi garis konektivitas antara Box Panel dan tiang-tiang di bawahnya pada peta.
- `(lat, lng)` atau **PostGIS `GIST` index** jika kolom `geom` diaktifkan — Wajib untuk fitur _"Tampilkan PJU dalam viewport peta saat ini (`BBOX`)"_ dan _"Cari tiang terdekat dari lokasi pengaduan warga"_.

2. **Composite Index pada Riwayat:**

- `pju_pemeriksaan(pju_id, tanggal DESC)`
- `pju_perbaikan(pju_id, tanggal_perbaikan DESC)`
- `pju_pengaduan(status_tiket, created_at DESC)`

3. **Pola Loading Peta:**

- Endpoint API `/api/pju/geojson` menerima parameter `min_lng, min_lat, max_lng, max_lat` (_bounding box_) serta filter `kategori`, `status_lampu_id`, dan `wilayah_id`.
- Kembalikan payload ringkas khusus properti peta (`id`, `kode_pju`, `lat`, `lng`, `status_warna`, `kategori`) agar ukuran JSON kecil, lalu muat detail lengkap (`panel`, `foto`, `riwayat`) hanya saat pengguna mengklik pin tiang (_lazy load_ ke `/api/pju/{id}`).

---

## 5. Rangkuman Keputusan Arsitektur untuk `PJU.md`

- **Kemandirian Data Jalan:** Tidak mengikat FK keras ke ID jalan OSM. Gunakan `wilayah_id` (poligon internal) dan simpan `nama_jalan` sebagai string yang diisi otomatis via _reverse geocoding_ saat titik dibuat/digeser.
- **Integrasi QR Code Lapangan:** `kode_pju` menjadi kunci unik yang dicetak pada stiker tiang. Petugas cukup memindai QR Code untuk langsung membuka form `pju_pemeriksaan` atau `pju_perbaikan` tanpa mencari titik secara manual di peta.
- **Single Source of Truth Status:** Status terkini selalu dibaca dari `pju_titik` (cepat untuk dashboard & peta), sementara jejak perubahan dijamin konsisten melalui `pju_pemeriksaan` dan `pju_perbaikan`.
