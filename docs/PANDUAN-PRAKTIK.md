# Panduan Praktik API vibr (langkah demi langkah)

Panduan ini untuk **mencoba sendiri** API vibr dari nol memakai Postman: cara mengisi `POST`, `GET`,
`PATCH`, dan `DELETE`, apa yang harus muncul sebagai hasil, dan apa artinya kalau muncul error.

Setiap contoh respons di bawah diambil dari API yang benar-benar berjalan (dipersingkat supaya mudah dibaca).
Daftar semua endpoint ada di [API.md](API.md); panduan ini fokus pada **cara memakainya**.

---

## 0. Tiga hal yang paling sering bikin gagal

| # | Hal | Yang benar |
|---|---|---|
| 1 | **Prefix `/api`.** Semua endpoint ada di bawah `/api`. | `http://localhost:3100/api/auth/login` (bukan `.../auth/login`). Tanpa `/api` hasilnya `404 Cannot POST /auth/login`. |
| 2 | **Port.** Dibaca dari `PORT` di file `.env`. | Di proyek ini `3100`, bukan `3000` seperti di README. |
| 3 | **Token.** Hampir semua endpoint butuh login. | Header `Authorization: Bearer <accessToken>`. Tanpa itu hasilnya `401`. |

---

## 1. Pastikan server jalan

Dari folder `vibr-api`:

```bash
npm run db:up        # PostgreSQL di Docker
npm run build        # hanya perlu kalau kode berubah
npm run start:prod   # atau: npm run start:dev  (auto-reload)
```

Cek di Postman: **GET** `http://localhost:3100/api/health` harus menjawab `200`:

```json
{ "success": true, "statusCode": 200, "message": "Success",
  "data": { "status": "ok", "service": "vibr-api", "time": "2026-11-09T00:34:41.538Z" } }
```

Kalau `Could not get response` / connection refused, API belum jalan (atau port-nya beda).

> Data demo (akun `zahira@vibr.app`, brand "Vibr Studio", jadwal, posting tayang, komentar) diisi dengan
> `npm run seed`. Ini opsional; panduan ini juga memakai akun baru supaya tidak mengotori data demo.

---

## 2. Setup Postman (sekali saja)

1. **Environment** → *Create* → beri nama `vibr-local`, isi variabel:

   | Variable | Initial value |
   |---|---|
   | `baseUrl` | `http://localhost:3100/api` |
   | `token` | *(kosongkan)* |
   | `brandId`, `socialAccountId`, `folderId`, `mediaId`, `captionId`, `scheduleId`, `aiJobId`, `commentId` | *(kosongkan)* |

   Lalu pilih `vibr-local` di pojok kanan atas (sekarang masih tertulis *No environment*).

2. **Collection** baru bernama `vibr` → tab **Authorization** → Type **Bearer Token** → isi `{{token}}`.
   Semua request di dalam collection otomatis ikut (Auth request: *Inherit auth from parent*).
   Untuk request publik (register, login, health) pilih *No Auth*.

3. Untuk `POST` / `PATCH`: tab **Body** → **raw** → **JSON**.

4. **Otomatisasi** (disarankan). Di tab **Scripts** → *Post-response* pada request tertentu, simpan nilai dari respons:

   ```javascript
   // Login: simpan token
   pm.environment.set("token", pm.response.json().data.accessToken);

   // Buat brand / media / jadwal / dst: simpan id-nya
   pm.environment.set("brandId", pm.response.json().data.id);
   ```

   Ganti `"brandId"` sesuai ID yang disimpan (`socialAccountId`, `folderId`, `mediaId`, `captionId`, `scheduleId`, ...).

---

## 3. Cara membaca respons

Sukses:

```json
{ "success": true, "statusCode": 200, "message": "Success", "data": { } }
```

Gagal:

```json
{ "success": false, "statusCode": 400, "message": "Validation failed", "errors": ["..."] }
```

| Kode | Artinya | Penyebab umum |
|---|---|---|
| `200` | OK | `GET`, `PATCH`, `DELETE`, dan aksi seperti `publish-now` |
| `201` | Berhasil dibuat | `POST` yang membuat data baru |
| `202` | Diterima, diproses di latar belakang | Job AI (`generate-image`, dll.), lalu pantau lewat `GET /ai-jobs/:id` |
| `400` | Isi request tidak valid | Field wajib kosong, format salah, atau **ada field di luar daftar** (lihat bawah) |
| `401` | Belum login | Token kosong, salah, atau kedaluwarsa; atau email/password login salah |
| `403` | Dilarang | Akun berstatus `suspended` |
| `404` | Tidak ditemukan | ID salah, data sudah dihapus, **atau milik user lain**; atau lupa prefix `/api` |
| `409` | Konflik | Email sudah terdaftar, nama folder kembar, atau jadwal yang sudah tayang diubah |

**Aturan penting:** API menolak field yang tidak dikenal (`forbidNonWhitelisted`). Body `{ "name": "A", "foo": 1 }`
menghasilkan `400` dengan pesan `property foo should not exist`. Jadi tulis nama field persis seperti di panduan
(`toneOfVoice`, bukan `tone_of_voice`).

---

## 4. Praktik berurutan (dari login sampai posting tayang)

Ikuti urutannya karena langkah berikutnya memakai ID dari langkah sebelumnya.

### Langkah 1. Daftar akun, **POST** `{{baseUrl}}/auth/register` (publik)

Body:

```json
{
  "name": "Budi Santoso",
  "email": "budi@example.com",
  "password": "Password123"
}
```

Hasil `201`:

```json
{ "success": true, "statusCode": 201, "message": "Success",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "user": { "id": "813cf325-...", "name": "Budi Santoso", "email": "budi@example.com",
              "avatarUrl": null, "status": "active" } } }
```

Password 8–72 karakter. Email yang sama didaftarkan lagi → `409`.
(Atau lewati langkah ini dan login memakai akun demo `zahira@vibr.app` / `Password123`.)

### Langkah 2. Login, **POST** `{{baseUrl}}/auth/login` (publik)

```json
{
  "email": "budi@example.com",
  "password": "Password123"
}
```

Hasil `200`: isinya sama seperti register. **Salin `data.accessToken` ke variabel `token`** (atau pakai script di
bagian 2). Salah email/password → `401`.

### Langkah 3. Cek profil, **GET** `{{baseUrl}}/users/me`

Tanpa body. Hasil `200` berisi `id`, `name`, `email`, `status`, `lastLogin`. Kalau ini `401`, token belum terpasang:
cek tab Authorization collection dan variabel `token`.

Ubah profil, **PATCH** `{{baseUrl}}/users/me` (semua field opsional):

```json
{ "name": "Budi S.", "avatarUrl": "https://example.com/avatar.png" }
```

### Langkah 4. Buat brand, **POST** `{{baseUrl}}/brands`

```json
{
  "name": "Kopi Senja",
  "description": "Kedai kopi lokal dengan suasana hangat.",
  "industry": "Food & Beverage",
  "toneOfVoice": "santai, ramah",
  "primaryColor": "#7C3AED",
  "secondaryColor": "#34D399"
}
```

Hasil `201` (dipersingkat):

```json
{ "success": true, "statusCode": 201, "message": "Success",
  "data": { "id": "a51fe29b-799c-4f13-9283-fcd0f3552c94",
            "name": "Kopi Senja", "industry": "Food & Beverage", "toneOfVoice": "santai, ramah",
            "primaryColor": "#7C3AED", "secondaryColor": null, "logoAssetId": null } }
```

**Simpan `data.id` ke `brandId`.** Hanya `name` yang wajib. Warna harus `#RRGGBB`.

Lihat semua brand, **GET** `{{baseUrl}}/brands` | lihat satu, **GET** `{{baseUrl}}/brands/{{brandId}}`

Ubah, **PATCH** `{{baseUrl}}/brands/{{brandId}}`:

```json
{ "name": "Kopi Senja Official", "toneOfVoice": "profesional" }
```

### Langkah 5. Hubungkan akun sosial, **POST** `{{baseUrl}}/brands/{{brandId}}/social-accounts`

```json
{
  "platform": "instagram",
  "accountName": "@kopisenja",
  "accountId": "17841400000000001",
  "accessToken": "token-dari-oauth"
}
```

Hasil `201`:

```json
{ "success": true, "statusCode": 201, "message": "Success",
  "data": { "id": "ed75d988-97db-4abf-af79-d155379c2d41", "brandId": "a51fe29b-...",
            "platform": "instagram", "accountName": "@kopisenja",
            "accountId": "17841400000000001", "status": "connected" } }
```

**Simpan `data.id` ke `socialAccountId`.** `platform` hanya boleh `facebook`, `instagram`, atau `threads`.
Token tidak pernah ditampilkan di respons. Daftar akun: **GET** `{{baseUrl}}/brands/{{brandId}}/social-accounts`.

### Langkah 6. Folder dan media

**POST** `{{baseUrl}}/brands/{{brandId}}/folders`:

```json
{ "name": "Campaign November" }
```

Hasil `201`, **simpan `data.id` ke `folderId`**. Nama kembar di brand yang sama → `409`
(`Nama folder sudah dipakai di brand ini`).

**POST** `{{baseUrl}}/brands/{{brandId}}/media` (API **tidak menerima file**, hanya mendaftarkan metadata file yang
sudah diunggah ke storage):

```json
{
  "storageKey": "brands/kopi-senja/latte.png",
  "filename": "latte.png",
  "mimeType": "image/png",
  "size": 245000,
  "folderId": "{{folderId}}",
  "width": 1080,
  "height": 1080
}
```

Hasil `201` (dipersingkat):

```json
{ "success": true, "statusCode": 201, "message": "Success",
  "data": { "id": "99316e1e-6e4e-4f48-95ac-c753dc779831", "brandId": "a51fe29b-...",
            "folderId": "b9e5f886-...", "type": "image", "origin": "gallery",
            "storageKey": "brands/kopi-senja/latte.png", "filename": "latte.png",
            "mimeType": "image/png", "size": 245000, "width": 1080, "height": 1080,
            "url": "http://localhost:3000/files/brands/kopi-senja/latte.png" } }
```

**Simpan `data.id` ke `mediaId`.** `url` hanyalah `STORAGE_BASE_URL` + `storageKey`; filenya tidak otomatis ada.
Gambar lebih dari 10 MB (`size` > 10485760) → `400`.

Daftar media: **GET** `{{baseUrl}}/brands/{{brandId}}/media` (filter opsional: `?origin=gallery&type=image&folderId={{folderId}}`).
Pindahkan folder: **PATCH** `{{baseUrl}}/media/{{mediaId}}` dengan `{ "folderId": null }` untuk mengeluarkannya dari folder.

### Langkah 7. Buat caption dengan AI, **POST** `{{baseUrl}}/brands/{{brandId}}/captions/generate`

```json
{ "prompt": "Promo kopi susu gula aren" }
```

Hasil `201` (dipersingkat; provider AI masih **mock**, jadi hasilnya templat sederhana):

```json
{ "success": true, "statusCode": 201, "message": "Success",
  "data": { "id": "166a7852-cfa1-4484-9546-cb270f917eec", "brandId": "eaf38ca5-...",
            "prompt": "Promo kopi susu gula aren",
            "caption": "Promo kopi susu gula aren ✦ (santai, ramah)",
            "hashtags": ["KopiSenja", "Food..."] } }
```

**Simpan `data.id` ke `captionId`.** Edit: **PATCH** `{{baseUrl}}/captions/{{captionId}}` dengan
`{ "caption": "Weekend jadi lebih manis!", "hashtags": ["KopiSenja", "Promo"] }` (hashtag tanpa `#`).
Hapus: **DELETE** `{{baseUrl}}/captions/{{captionId}}`.

### Langkah 8. Buat jadwal posting (draft), **POST** `{{baseUrl}}/brands/{{brandId}}/schedules`

```json
{
  "socialAccountId": "{{socialAccountId}}",
  "title": "Promo akhir pekan",
  "postType": "post",
  "captionId": "{{captionId}}",
  "mediaAssetIds": ["{{mediaId}}"]
}
```

Hasil `201`: `status` = `"draft"` karena belum ada `scheduledAt`. **Simpan `data.id` ke `scheduleId`.**

Aturan:
- Isi **`captionId` atau `caption`**, tidak keduanya (kalau keduanya → `400 Isi captionId atau caption, tidak keduanya`).
- `postType`: `post` | `story` | `reel`. Maksimal 10 media.
- Satu jadwal = satu akun sosial. Untuk Instagram **dan** Facebook buat dua jadwal.

### Langkah 9. Jadwalkan, batalkan, atau tayangkan langsung

Jadwalkan, **POST** `{{baseUrl}}/schedules/{{scheduleId}}/schedule`:

```json
{ "scheduledAt": "2026-12-01T02:00:00Z" }
```

Waktu harus **di masa depan**, kalau tidak → `400 Waktu jadwal harus di masa depan`. Status jadi `scheduled`.
(Format waktu ISO 8601 dalam UTC; `02:00:00Z` = 09:00 WIB.)

Batalkan jadwal, **POST** `{{baseUrl}}/schedules/{{scheduleId}}/unschedule`: tanpa body, status kembali `draft`.

Tayangkan sekarang, **POST** `{{baseUrl}}/schedules/{{scheduleId}}/publish-now`: tanpa body. Hasil `200`
dengan `status` = `"published"`. Karena publisher masih mock, tidak ada yang benar-benar terkirim ke Instagram,
tapi data posting tayang dan notifikasi tetap dibuat.

Setelah tayang, jadwal **tidak bisa diubah** lagi. **PATCH** `{{baseUrl}}/schedules/{{scheduleId}}` memberi:

```json
{ "success": false, "statusCode": 409,
  "message": "Jadwal berstatus \"published\" tidak dapat diubah" }
```

### Langkah 10. Lihat hasilnya (semua `GET`)

| Request | Yang dilihat |
|---|---|
| `{{baseUrl}}/brands/{{brandId}}/schedules` | Daftar jadwal. Filter: `?status=published&page=1&limit=20` |
| `{{baseUrl}}/schedules/{{scheduleId}}` | Detail satu jadwal beserta media dan akunnya |
| `{{baseUrl}}/brands/{{brandId}}/published-posts` | Posting yang sudah tayang. Ada `platformPostId` (`mock_...`), caption, dan thumbnail |
| `{{baseUrl}}/brands/{{brandId}}/calendar?month=2026-11` | Kalender per bulan (`YYYY-MM`). Yang berstatus `scheduled` muncul di tanggalnya; brand baru memberi `"isEmpty": true, "days": []` |
| `{{baseUrl}}/notifications` | Berisi "Posting berhasil tayang" setelah `publish-now` |
| `{{baseUrl}}/brands/{{brandId}}/dashboard/home` | Sapaan (`"Hi, Budi"`), statistik `scheduled`/`publishedThisWeek`/`needReply` |
| `{{baseUrl}}/brands/{{brandId}}/insights/overview?range=30d` | Reach, engagement, best post time (kosong untuk brand baru; isi untuk akun seed) |

### Langkah 11. Job AI gambar (respons `202` lalu polling)

**POST** `{{baseUrl}}/brands/{{brandId}}/ai-jobs/generate-image`:

```json
{ "prompt": "Latte ungu pastel, gaya minimalis", "style": "minimal", "aspectRatio": "1:1" }
```

Hasil **`202`** dengan `jobType` `"generate_image"` dan status `pending`. **Simpan `data.id` ke `aiJobId`**, lalu
ulangi **GET** `{{baseUrl}}/ai-jobs/{{aiJobId}}` sampai `status` berubah menjadi `completed` (atau `failed`).
Pilihan: `model` = `flux-schnell` | `sdxl` | `pollinations`; `style` = `realistic` | `illustration` | `minimal` |
`vibrant`; `aspectRatio` = `1:1` | `4:5` | `9:16`. Gambar hasil masih berupa metadata (provider mock).

### Langkah 12. Komentar (paling mudah dicoba dengan data seed)

Brand baru belum punya komentar. Login sebagai `zahira@vibr.app`, ambil `brandId` dari **GET** `/brands`, lalu:

- **GET** `{{baseUrl}}/brands/{{brandId}}/comments?filter=questions`, simpan salah satu `id` ke `commentId`
- **POST** `{{baseUrl}}/comments/{{commentId}}/analyze`, analisis sentimen (tanpa body)
- **POST** `{{baseUrl}}/comments/{{commentId}}/replies` dengan `{ "replyText": "Terima kasih! 💜" }`; membalas otomatis menandai selesai
- **POST** `{{baseUrl}}/comments/{{commentId}}/resolve` dan `/reopen`: tanpa body

---

## 5. Hapus data (**DELETE**)

Semua `DELETE` tanpa body dan menjawab `200`. Hasilnya soft delete (data ditandai terhapus, tidak hilang dari database),
sehingga `GET` pada ID yang sama berikutnya memberi `404`.

| Request | Pesan sukses |
|---|---|
| `DELETE {{baseUrl}}/schedules/{{scheduleId}}` | `Jadwal posting dihapus` |
| `DELETE {{baseUrl}}/captions/{{captionId}}` | |
| `DELETE {{baseUrl}}/media/{{mediaId}}` | |
| `DELETE {{baseUrl}}/folders/{{folderId}}` | media di dalamnya tetap ada, hanya tanpa folder |
| `DELETE {{baseUrl}}/social-accounts/{{socialAccountId}}` | memutus akun dan menghapus tokennya |
| `DELETE {{baseUrl}}/brands/{{brandId}}` | `Brand dihapus` |
| `DELETE {{baseUrl}}/users/me` | `Akun dihapus`; akunmu hilang, token tidak berguna lagi |

Praktik bagus: setelah `DELETE`, panggil `GET` pada ID yang sama dan pastikan hasilnya
`404 { "message": "Brand tidak ditemukan" }`.

---

## 6. Aturan pengisian per resource

`*` = wajib.

**Brand**: `name`* (maks. 100), `description` (maks. 2000), `industry` (maks. 100), `toneOfVoice` (maks. 100),
`primaryColor` / `secondaryColor` (`#RRGGBB`), `logoAssetId` (hanya PATCH, UUID media milik brand).

**Akun sosial**: `platform`* (`facebook`/`instagram`/`threads`), `accountName`* (maks. 150), `accountId`* (maks. 100),
`accessToken`*, `refreshToken`, `expiresAt` (ISO 8601). Mengirim akun yang sama lagi = *reconnect* (token diperbarui).

**Media**: `storageKey`* (maks. 500), `filename`* (maks. 255), `mimeType`* (maks. 100), `size`* (byte, integer ≥ 1),
`type` (`image`/`video`, otomatis dari `mimeType`), `origin` (`gallery`/`image_ai`/`canva`/`background_removal`),
`folderId`, `width`, `height`, `duration` (detik, untuk video), `thumbnail`. Gambar maks. 10 MB.

**Folder**: `name`* (maks. 100, unik per brand).

**Caption**: generate: `prompt`* (maks. 2000). Edit: `caption` (maks. 2200), `hashtags` (maks. 30 item, tiap item maks. 100, tanpa `#`).

**Jadwal**: `socialAccountId`*, `title`* (maks. 150), `postType`, `captionId` **atau** `caption` (maks. 2200),
`mediaAssetIds` (maks. 10, tanpa duplikat, urutan = urutan tampil), `scheduledAt` (masa depan). PATCH: semua opsional,
`mediaAssetIds` mengganti seluruh daftar.

**Komentar**: reply: `replyText`* (maks. 2200). Filter list: `all` | `positive` | `questions` | `negative`.

**Auth**: `email` format valid; `password` 8–72 karakter; `name` maks. 100.

---

## 7. Tes negatif (hasilnya sudah dicoba)

| Skenario | Request | Hasil nyata |
|---|---|---|
| Tanpa token | `GET /brands` tanpa header | `401 Token tidak ditemukan` |
| Field tak dikenal | `POST /brands` `{ "name": "A", "foo": 1 }` | `400 property foo should not exist` |
| Body salah | `POST /brands` `{ "primaryColor": "merah" }` | `400`, `errors` memuat `name should not be empty` dan `primaryColor harus berformat #RRGGBB` |
| Folder kembar | `POST .../folders` dengan nama yang sama | `409 Nama folder sudah dipakai di brand ini` |
| Caption ganda | jadwal dengan `captionId` **dan** `caption` | `400 Isi captionId atau caption, tidak keduanya` |
| Jadwal masa lalu | `scheduledAt` `"2020-01-01T00:00:00Z"` | `400 Waktu jadwal harus di masa depan` |
| Edit setelah tayang | `PATCH /schedules/:id` setelah publish | `409 Jadwal berstatus "published" tidak dapat diubah` |
| Data sudah dihapus | `GET /brands/:id` setelah DELETE | `404 Brand tidak ditemukan` |
| Lupa `/api` | `POST http://localhost:3100/auth/login` | `404 Cannot POST /auth/login` (HTML, bukan JSON) |

---

## 8. Kalau ada masalah

| Gejala | Kemungkinan penyebab dan solusi |
|---|---|
| `Could not get response` / connection refused | API belum jalan atau port salah. Jalankan `npm run start:prod`, cek `PORT` di `.env`. |
| `404 Cannot POST /...` berisi HTML | Lupa `/api` di URL. |
| `401` di semua request kecuali login | Variabel `token` kosong, atau collection tidak memakai `Bearer {{token}}`. Login lagi (token berlaku sesuai `JWT_EXPIRES_IN`, default 7 hari). |
| `{{baseUrl}}` muncul apa adanya di URL | Environment belum dipilih (pojok kanan atas Postman) atau variabel belum disimpan. |
| `400` padahal body tampak benar | Cek nama field (huruf besar/kecil) dan field tambahan yang tidak dikenal, lalu baca array `errors`. |
| `404` pada brand/jadwal yang jelas ada | ID salah salin, atau data milik akun lain (API sengaja menjawab 404, bukan 403). |
| Login demo `401` | Seed belum dijalankan: `npm run build` lalu `npm run seed`. |
| `ECONNREFUSED` ke database | Container `vibr-db` belum jalan: `npm run db:up`. Port DB di `.env` (`DB_PORT`) harus sama dengan port yang dipublikasikan Docker. |
