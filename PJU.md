# PJU: Foto Bukti Perbaikan

Dokumen ini mencatat keputusan dan perilaku fitur unggah foto perbaikan PJU (penerangan jalan umum) yang sudah diimplementasikan.

## Ruang lingkup

- Hanya foto **bukti perbaikan** yang disimpan, yaitu kategori `sebelum_perbaikan` dan `sesudah_perbaikan`.
- Foto **inspeksi** tidak disimpan oleh fitur ini.
- Foto tidak pernah disajikan lewat URL publik.

## Penyimpanan

- Disk privat `local`.
- Path: `pju/perbaikan/{tahun}/{bulan}/{uuid}.webp`.
- Nama file memakai UUID, bukan nama asli dari pengunggah.

## Pemrosesan foto

Logika ada di `App\Services\Pju\FotoPerbaikanService::simpan()`.

1. Tipe file diuji dari isi file, bukan dari ekstensi atau header klien.
   Tipe yang diterima: JPEG, PNG, WebP, HEIC, HEIF, AVIF.
2. Hash SHA-256 dihitung dari isi file. Jika foto identik sudah ada untuk perbaikan yang sama, foto itu dipakai ulang dan tidak disimpan lagi.
3. Foto di-decode, orientasinya diterapkan (`orient()`), lalu diperkecil agar sisi terpanjang tidak lebih dari **1600 px** (`scaleDown`).
4. Hasil di-encode ke **WebP kualitas 80** dengan `strip: true`.
   Proses decode lalu encode ulang membuang seluruh metadata EXIF, termasuk GPS.
5. File ditulis ke disk, lalu baris `pju_foto` dibuat dalam transaksi database.
   Jika transaksi gagal, file yang baru ditulis dihapus.

Batas ukuran upload awal: **15 MB** (`UKURAN_MAKSIMAL_KB = 15360`).

## Penghapusan

- `FotoPerbaikanService::hapus()` menghapus baris database dulu, lalu menghapus file fisik lewat `DB::afterCommit`.
  File tidak dihapus jika transaksi belum berhasil.

## Retensi 3 tahun

- Perintah `pju:prune-foto` menghapus foto yang lebih tua dari tiga tahun.
- Perintah dijadwalkan harian di `routes/console.php`.

## Skema tabel `pju_foto`

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | bigint | Primary key |
| `perbaikan_id` | unsigned bigint | Terindeks. Belum ada foreign key (lihat di bawah) |
| `path` | string(255) | Unik |
| `kategori_foto` | enum | `sebelum_perbaikan` atau `sesudah_perbaikan` |
| `hash_sha256` | char(64) | Terindeks |
| `ukuran_bytes` | unsigned int | Ukuran file hasil kompresi |
| `lebar_px`, `tinggi_px` | unsigned smallint | Dimensi setelah diperkecil |
| `mime_type` | string(30) | Selalu `image/webp` |
| `diupload_oleh` | FK `users.id` | Nullable, `nullOnDelete` |
| `timestamps` | | |

Indeks gabungan: `(perbaikan_id, kategori_foto)`.

Kolom koordinat GPS tidak ada. GPS dibuang saat kompresi, sehingga tidak disimpan.

## Batasan yang diketahui

- **Foreign key `perbaikan_id` belum ada.** Tabel `pju_perbaikan` belum dibuat. Foreign key harus ditambahkan saat tabel itu dibuat.
- **Tes HEIC dengan GPS belum bisa diuji di lingkungan ini.** ImageMagick di sini bisa membuat file HEIC yang valid, tetapi tidak menulis tag EXIF apa pun, termasuk GPS. Tes HEIC yang ada hanya memastikan decode dan kompresi berhasil, tanpa memverifikasi penghapusan GPS.
- **Tes penghapusan EXIF memakai JPEG sintetis.** Segmen APP1 EXIF yang berisi GPS disisipkan langsung ke JPEG. Tes memastikan GPS terbaca dari sumber sebelum kompresi, dan tidak terbaca dari hasil WebP.
- Nilai `KUALITAS_WEBP = 80` dan batas 1600 px dipilih untuk keterbacaan kondisi tiang dan lampu. Keduanya belum divalidasi dengan foto lapangan.
