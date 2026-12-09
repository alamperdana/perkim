## Standar Halaman Index dan Form (React)

Semua halaman CRUD baru atau yang diubah wajib mengikuti pola ini:

- Gunakan `AuthenticatedLayout` dengan `title`, `description`, dan `headerAction` (tombol tambah).
- Index: tabel di dalam `Card`, kolom pertama `No`, kolom `Aksi` rata kanan (`text-right w-28 pr-4`), tombol edit dan hapus berupa ikon `size="icon"`.
- Form tambah/edit: pakai `FormDialog` dari `@/components/crud/form-dialog`.
- Konfirmasi hapus: pakai `ConfirmDeleteDialog` dari `@/components/crud/confirm-delete-dialog`.
- Controller: `Inertia::render('<folder>/<halaman>', [...])` untuk index, dan `redirect()->with('success', ...)` untuk store, update, dan destroy.

Halaman acuan: `resources/js/pages/master-data/users.tsx` (beserta controller `app/Http/Controllers/MasterData/UserController.php`). Setiap form tambah/edit dan halaman index baru di project ini wajib mengikuti pola users, termasuk struktur dialog, konfirmasi hapus, dan kolom Aksi. Jika ada perbedaan dengan halaman lain, pola users yang dipakai.


## Pelaporan Commit dan Push

- Setiap kali commit dan push selesai, laporan penyelesaian wajib menyebut hash commit penuh dan pendek, nama branch, dan remote yang dituju (contoh: `bddc927` di `main`, `origin/main`).
- Tujuannya agar jika ada perubahan, pengguna tahu harus kembali ke commit yang mana.
- Jika push belum berhasil, laporkan hash commit lokal dan status push-nya. Jangan tulis bahwa push sudah selesai.

<!-- antislop:start -->
## antislop
For UI, copy, people, mobile layout, or code comments work, read these installed skill files directly (use these paths even if a same-named global skill exists):
- Core filter, always on: `antislop`: `.agents/skills/antislop/SKILL.md`
- UI / visual: `antislop-ui`: `.agents/skills/antislop-ui/SKILL.md`
- Copy & text: `antislop-copywriting`: `.agents/skills/antislop-copywriting/SKILL.md`
- People: `antislop-human`: `.agents/skills/antislop-human/SKILL.md`
- Mobile / responsive: `antislop-layoutmobile`: `.agents/skills/antislop-layoutmobile/SKILL.md`
- Code comments: `antislop-code`: `.agents/skills/antislop-code/SKILL.md`
Before starting, follow the core's "Two Usage Modes" section in strict order: explicit session instruction first, then global preference, then ask. A session instruction always wins. For a resolved mode, say `antislop active: <mode> (session override).` or `antislop active: <mode> (global preference).` once before presenting findings or making edits, using the actual mode and source. Acknowledging the user's request without naming the source does not replace this notice.
Only an explicit choice of antislop during or after selects a session mode. A request to review, audit, or avoid file edits does not select a mode; read the global preference in that case. Another skill's mode does not select antislop's mode.
If the mode is unresolved, ask during/after and end the response; wait for the answer before any UI review, planning, or concept. For read-only tasks, put the active-mode notice only at the start of the final answer, never in progress messages. For editing tasks, announce before the first edit and omit it from the final answer.
To update antislop later: `npx antislop-ai --update`, or run `npx antislop-ai` and pick Overwrite them.
<!-- antislop:end -->
