# Handoff — VIBR Admin (Figma + Backend)

> Copy-paste prompt di bawah ini ke agent baru (Claude Code, Cursor, dsb) untuk melanjutkan pengerjaan. Dokumen ini juga berfungsi sebagai ringkasan status proyek admin layer.

---

## 📋 Prompt untuk agent lanjutan

```
Saya melanjutkan capstone VIBR — platform AI social media content & scheduling (Next.js web admin + mobile app + landing page, semuanya connect ke satu backend NestJS).

Status saat ini:

BACKEND (NestJS + TypeORM, folder: vibr-api/)
- 6 admin module lengkap di src/admin/*: ai-models, platform-credentials,
  content-rules, alert-rules, feature-flags, system-settings.
  Semua di-protect @UseGuards(AdminGuard) dengan prefix /admin/*.
- Foundation: UserRole enum (user|admin) + kolom role di User entity,
  JWT payload bawa role, AdminGuard di src/common/guards/admin.guard.ts.
- Seeder (src/database/seed.ts) idempoten: admin pertama admin@vibr.app /
  AdminPass123 + sample data per tabel admin.
- SQL migration production di src/database/migrations/001_admin_layer.sql
  (idempoten, pakai IF NOT EXISTS + DO $$ EXCEPTION).
- Build sukses (npx tsc --noEmit bersih di semua file admin).
- Docs: docs/API.md bagian 18 (Admin endpoints), docs/ADMIN-PANEL-STRUCTURE.md
  (struktur + checklist implementasi), docs/vibr-api.postman_collection.json
  folder "17 Admin (butuh role admin)" dengan 27 request siap-pakai.

FIGMA DESIGN (file: udkAOrFPgW1A2MTokUvqFa, page "Admin Panel" id 415:924)
- 13 halaman monitoring: Admin Dashboard, Users, Brands, Posts, Social Accounts,
  AI Jobs Monitor, Comments Moderation, Comment detail, Analytics, Activity Logs,
  User detail, Brand detail, Post detail.
- 5 halaman settings: Settings · AI Models, Platform APIs, Content Policy,
  Notifications, System.
- 3 halaman tambahan terakhir (y=15300): Admin · Login, Admin · Access Control,
  Admin · Billing & Usage.
- 14 modal drawer (560×900 right-side): User Detail, Suspend/Activate/Delete User,
  Retry AI Job, Bulk Action, Export Data, Add/Edit AI Model, Add API Key,
  Rotate API Token, Edit Content Rule, Edit Notification Rule, Edit Feature Flag.
- 2 component showcase: Toasts, Empty States.
- 6 auth screens (user-facing): Login, Register, Forgot/Reset Password,
  2FA Verification, Session Expired.
- Overview: "Admin — System Map" di y=14000 (node 524:1129).
- Sidebar struktur final: Dashboard alone → MONITORING section (Users/Brands/Posts/
  Social Accounts/AI Jobs/Comments Moderation/Analytics/Activity Logs) → SETTINGS
  section (AI Models/Platform APIs/Content Policy/Notifications/System).
- SETTINGS pakai lucide-style stroke icons (bukan emoji); sidebar active state
  mengikuti page yang dibuka; prototyping sudah di-wire (sidebar nav, action
  buttons → modal, modal close → BACK).

KONVENSI
- Semua CRUD admin extend AuditedEntity (created_by/updated_by/deleted_at),
  dipanggil dari service dengan adminId yang diambil dari @CurrentUser().
- DTO pakai class-validator + PartialType untuk update.
- Enum admin di src/common/enums.ts.
- Mapped-types untuk PartialType (import dari @nestjs/mapped-types).
- Service pakai softRemove untuk delete.
- Fonts yang dipakai: Plus Jakarta Sans (Bold/SemiBold/Medium/Regular),
  Inter (Regular/Medium/Semi Bold). Load font SEBELUM edit text.
- Warna utama: indigo #4F46E5, amber #F59E0B, teal/green #10B981, muted #6B7280.
- Figma Plugin API: kalau mau manipulasi lagi, load figma-use + figma-generate-design
  skills; pakai pola vFix/hFix/af/text helpers; set counterAxisSizingMode="FIXED"
  + primaryAxisSizingMode="AUTO" untuk hug-height VERTICAL frames.

YANG MASIH BISA DIKERJAKAN (prioritas urut)

1. Fix minor: KPI card di Admin · Billing & Usage pecah text ("$1,/284") karena
   stat card terlalu sempit untuk angka ribuan. Perbesar card width atau atur
   textAutoResize text angka.

2. Web admin frontend (Next.js / React / Tailwind) consume /admin/* endpoints.
   - Guard client-side yang baca `role` dari JWT, redirect ke /login kalau bukan admin.
   - Form tiap modal pakai React Hook Form + Zod schema yang mirror DTO backend.
   - Tabel pakai TanStack Table untuk sorting/filtering/pagination.
   - Chart (Daily spend, AI vs Infra, Cost by provider) pakai Recharts.

3. Mobile app user-facing (Expo / React Native) — konsumen endpoint existing
   (brands/posts/media/schedules/comments). Lihat spec di docs/PANDUAN-PRAKTIK.md.

4. Landing page promo víbr — spec ada di dua file di Downloads:
   spesifikasi_website_promosi_vibr.md dan spesifikasi_desain_figma_website_promosi_vibr.md.
   Desain Figma sudah ada di page "víbr Landing" (node 454:924). Belum di-implement
   jadi HTML/Next.js — ini scope opsional.

5. Endpoint baru di backend yang design-nya sudah ada tapi API belum:
   - GET /admin/users (sekarang masih pakai endpoint user-facing /users dgn filter manual)
   - POST /ai-jobs/:id/retry (untuk Modal · Retry AI Job)
   - POST /post-schedules/bulk (untuk Modal · Bulk Action)
   - Enkripsi actual secret ke vault (sekarang platform_credentials.secret_ref cuma pointer string).

6. E2E test admin flow pakai supertest + vitest (sudah ada setup di vitest.config.e2e.ts).
   Test minimal: admin login → create AI model → update → delete, dan role=user → 403.

7. Admin audit log — berbeda dari activity_logs user. Log setiap perubahan di admin
   tabel (who/when/what field changed). Bisa pakai TypeORM subscriber di AuditedEntity.

SETUP (sekali)
  cd vibr-api
  npm install
  npm run db:up                      # butuh Docker
  npm run build
  npm run seed                       # bikin admin + demo user + sample data admin
  npm run start:dev

AKSES
- Admin login: admin@vibr.app / AdminPass123 (GANTI segera di prod)
- User demo:   zahira@vibr.app / Password123
- API docs: docs/API.md bagian 18 untuk admin endpoints
- Postman: import docs/vibr-api.postman_collection.json, jalankan folder "17 Admin"

Prioritas saya sekarang: [TULIS DI SINI apa yang mau dikerjakan — contoh:
"fix KPI billing card pecah text", atau "setup web admin Next.js project", dst].
```

---

## 🗂️ Peta file (untuk referensi cepat)

### Backend admin (sudah ada)

```
src/
├── admin/
│   ├── ai-models/              # CRUD + default-per-useCase invariant
│   │   ├── entities/ai-model.entity.ts
│   │   ├── dto/ai-model.dto.ts
│   │   ├── ai-models.service.ts
│   │   ├── ai-models.controller.ts
│   │   └── ai-models.module.ts
│   ├── platform-credentials/   # CRUD + POST :id/rotate
│   ├── content-rules/          # CRUD standard
│   ├── alert-rules/            # CRUD standard
│   ├── feature-flags/          # CRUD + POST :id/kill
│   └── system-settings/        # PUT upsert by key + GET all/by-key + DELETE
├── common/
│   ├── enums.ts                # +UserRole, RuleState, ContentRuleAction,
│   │                           #  AlertChannel, FeatureFlagState, PlatformCredentialEnv
│   ├── guards/
│   │   ├── jwt-auth.guard.ts   # update: payload.role → req.user.role
│   │   └── admin.guard.ts      # NEW: cek req.user.role === UserRole.ADMIN
│   └── decorators/current-user.decorator.ts  # update: AuthUser.role
├── users/entities/user.entity.ts             # +kolom role (enum UserRole)
├── auth/auth.service.ts                      # issueToken bawa role
├── database/
│   ├── seed.ts                 # +seedAdmin() function
│   └── migrations/
│       └── 001_admin_layer.sql # idempoten, untuk production
└── app.module.ts               # +6 admin modules ter-register

docs/
├── API.md                      # +bagian 18 Admin endpoints
├── ADMIN-PANEL-STRUCTURE.md    # spesifikasi design + checklist
├── HANDOFF-ADMIN.md            # ← dokumen ini
└── vibr-api.postman_collection.json  # +folder "17 Admin" (27 request)
```

### Figma (file key: `udkAOrFPgW1A2MTokUvqFa`)

```
Page "Admin Panel" (id 415:924)
├── y=-530 to y=705: 13 monitoring pages (horizontal row + Content Policy di kanan)
├── y=705 to y=1769: lebih banyak monitoring + AI Models (48, 705) + Platform APIs (1580, 705)
├── y=1005: Settings · System (7811, 1005)
├── y=2217–2529: detail screens + Notifications
├── y=3522: 5 modal drawer (User Detail/Suspend/Delete/Retry/Bulk)
├── y=4819: Component showcase (Toasts, Empty States)
├── y=7520–9480: 6 auth screens (user-facing)
├── y=10500: 4 modal drawer (Add Model/Rotate Token/Export/Activate User)
├── y=12000: 5 modal drawer CRUD (Add API Key/Edit Rule/Edit Flag/Edit Model)
├── y=14000: Admin — System Map overview (2010×1091)
└── y=15300: 3 halaman admin baru (Login/Access Control/Billing & Usage)
```

---

## 🔧 Debug & gotchas yang sudah ketemu (jangan diulang)

- `vector.characters` butuh `figma.loadFontAsync(node.fontName)` **sebelum** edit; hardcode font-style string "SemiBold" vs "Semi Bold" beda per family (Plus Jakarta Sans pakai "SemiBold", Inter pakai "Semi Bold").
- `resize()` reset sizing mode ke FIXED — set `primaryAxisSizingMode="AUTO"` **setelah** resize untuk VERTICAL frame yang hug-height.
- `layoutSizingHorizontal = undefined` **INVALID** — valid values: `"FIXED"|"HUG"|"FILL"` saja. Kalau mau skip, jangan panggil properti-nya.
- `layoutSizing*` (child) ≠ `*AxisSizingMode` (frame itself) — enum berbeda.
- Modal frame pakai struktur: `Context / X` (sidebar + main content) + `Backdrop` + `drawer`. Kalau restructure sidebar, operasi harus 2 level deep.
- Reactions API: `node.reactions = [{trigger: {type:"ON_CLICK"}, actions: [{type:"NODE", destinationId, navigation:"NAVIGATE", transition:{type:"DISSOLVE", easing:{type:"EASE_OUT"}, duration:0.15}}]}]`. BACK pakai `{type:"BACK"}`.
- TypeORM yang dipakai adalah **fork custom 1.1.2** (bukan 0.3.x resmi) — sesuaikan dengan cara yang sudah ada.
- Dev mode pakai `synchronize: true` (auto-create table dari entity). Production **harus** pakai migration SQL, jangan synchronize.
- `secret_ref` di `platform_credentials` adalah pointer (e.g. `vault://...`), BUKAN nilai secret asli. Enkripsi actual di luar DB (vault/KMS/HSM) belum di-implement — tambahkan sebelum deploy ke prod.
- Scope admin: **monitoring + settings/platform config**, bukan CRUD data user. User create brand/post sendiri lewat aplikasi utama; admin hanya moderation (suspend/delete/retry).
