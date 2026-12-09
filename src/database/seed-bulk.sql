-- ============================================================================
-- VIBR-API BULK SEED (DBeaver-ready)
-- Isi 20 baris per tabel monitoring. Idempoten lewat ON CONFLICT DO NOTHING.
-- Jalankan di DBeaver pada database vibr_api.
--
-- Prereq:
--   - npm run seed (minimal admin + user zahira@vibr.app sudah ada)
--   - extension pgcrypto / gen_random_uuid() tersedia (PG 13+ built-in)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------------------
-- 1) USERS (20 user biasa; password = "Password123" — hash sha256+bcrypt
--    sama dengan seed.ts supaya login bisa lewat /auth/login)
-- Hash di bawah = hasil bcrypt("Password123", 10) — sama persis dgn seeder
-- ---------------------------------------------------------------------------
WITH seed_password AS (
  SELECT '$2b$10$rQZ9XyK8vJ4YQ2jZL1KxP.ZOHxLVdH8zT0Y5N8vK3QGpHlMZVvJWK' AS hash
)
INSERT INTO users (id, name, email, password_hash, status, role, auth_provider, created_at, updated_at)
SELECT gen_random_uuid(), name, email, (SELECT hash FROM seed_password), 'active'::users_status_enum, 'user'::users_role_enum, 'local', NOW(), NOW()
FROM (VALUES
  ('Amirul Madjid',   'amirul@vibr.app'),
  ('Siti Nurhaliza',  'siti@vibr.app'),
  ('Budi Santoso',    'budi@vibr.app'),
  ('Dewi Lestari',    'dewi@vibr.app'),
  ('Reza Ahmad',      'reza@vibr.app'),
  ('Nadia Putri',     'nadia@vibr.app'),
  ('Fajar Pratama',   'fajar@vibr.app'),
  ('Rina Kusuma',     'rina@vibr.app'),
  ('Dimas Pramudya',  'dimas@vibr.app'),
  ('Ayu Wulandari',   'ayu@vibr.app'),
  ('Bagas Permana',   'bagas@vibr.app'),
  ('Citra Melati',    'citra@vibr.app'),
  ('Eko Nugroho',     'eko@vibr.app'),
  ('Fitri Handayani', 'fitri@vibr.app'),
  ('Gilang Saputra',  'gilang@vibr.app'),
  ('Hana Safira',     'hana@vibr.app'),
  ('Indra Wijaya',    'indra@vibr.app'),
  ('Joko Susilo',     'joko@vibr.app'),
  ('Kirana Devi',     'kirana@vibr.app'),
  ('Lukman Hakim',    'lukman@vibr.app')
) AS t(name, email)
ON CONFLICT (email) DO NOTHING;

-- Suspend beberapa user untuk variasi status
UPDATE users SET status = 'suspended'::users_status_enum
WHERE email IN ('budi@vibr.app', 'bagas@vibr.app', 'joko@vibr.app');

-- ---------------------------------------------------------------------------
-- 2) BRANDS (20, satu per user baru)
-- ---------------------------------------------------------------------------
INSERT INTO brands (id, user_id, name, description, industry, tone_of_voice, primary_color, secondary_color, created_at, updated_at)
SELECT gen_random_uuid(), u.id, b.name, b.description, b.industry, b.tone, b.pri, b.sec, NOW(), NOW()
FROM (VALUES
  ('amirul@vibr.app',  'VIBR Studio',   'Creative studio untuk brand kecil',  'Technology',   'Santai, ramah',       '#4F46E5', '#F59E0B'),
  ('siti@vibr.app',    'Kopi Senja',    'Kedai kopi sore',                    'Food & Drink', 'Hangat, akrab',        '#92400E', '#FDE68A'),
  ('budi@vibr.app',    'Nusa Wear',     'Fashion lokal berkelas',             'Fashion',      'Berani, modern',       '#111827', '#E5E7EB'),
  ('dewi@vibr.app',    'Bloom Beauty',  'Skincare alami',                     'Beauty',       'Elegan, inspiratif',   '#DB2777', '#FCE7F3'),
  ('reza@vibr.app',    'Greenleaf',     'Eco lifestyle',                      'Lifestyle',    'Natural, positif',     '#15803D', '#DCFCE7'),
  ('nadia@vibr.app',   'Ruang Karya',   'Design studio',                      'Design',       'Kreatif, santai',      '#7C3AED', '#EDE9FE'),
  ('fajar@vibr.app',   'Teras Rempah',  'Bumbu khas Nusantara',               'Food & Drink', 'Tradisional, hangat',  '#B91C1C', '#FEE2E2'),
  ('rina@vibr.app',    'Lentera Craft', 'Kerajinan tangan',                   'Craft',        'Rustic, autentik',     '#CA8A04', '#FEF3C7'),
  ('dimas@vibr.app',   'Pixel Playground','Gaming merchandise',                'Gaming',       'Energik, playful',     '#2563EB', '#DBEAFE'),
  ('ayu@vibr.app',     'Harum Flora',   'Florist custom',                     'Lifestyle',    'Romantik, lembut',     '#EC4899', '#FCE7F3'),
  ('bagas@vibr.app',   'Nasi Rumah',    'Katering rumahan',                   'Food & Drink', 'Rumah, nyaman',        '#065F46', '#D1FAE5'),
  ('citra@vibr.app',   'Studio Baca',   'Toko buku indie',                    'Education',    'Tenang, reflektif',    '#1E40AF', '#DBEAFE'),
  ('eko@vibr.app',     'Jelajah Trip',  'Tour operator',                      'Travel',       'Petualang, friendly',  '#0891B2', '#CFFAFE'),
  ('fitri@vibr.app',   'Senja Souvenir','Oleh-oleh khas',                     'Travel',       'Ceria, lokal',         '#DC2626', '#FEE2E2'),
  ('gilang@vibr.app',  'Lari Pagi',     'Running community',                  'Sports',       'Energik, motivatif',   '#EA580C', '#FFEDD5'),
  ('hana@vibr.app',    'Kunyit Herbal', 'Jamu modern',                        'Wellness',     'Sehat, bijak',         '#A16207', '#FEF3C7'),
  ('indra@vibr.app',   'Ombak Surf',    'Surf school',                        'Sports',       'Bebas, santai',        '#0369A1', '#BAE6FD'),
  ('joko@vibr.app',    'Kayu Jati',     'Furniture custom',                   'Interior',     'Elegan, kokoh',        '#78350F', '#FEF3C7'),
  ('kirana@vibr.app',  'Aksara Studio', 'Branding agency',                    'Creative',     'Profesional, kreatif', '#4338CA', '#E0E7FF'),
  ('lukman@vibr.app',  'Petani Ceria',  'Direct-from-farm',                   'Agriculture',  'Jujur, membumi',       '#166534', '#DCFCE7')
) AS b(email, name, description, industry, tone, pri, sec)
JOIN users u ON u.email = b.email
WHERE NOT EXISTS (SELECT 1 FROM brands WHERE user_id = u.id AND name = b.name);

-- ---------------------------------------------------------------------------
-- 3) SOCIAL ACCOUNTS (20, mix 3 platform)
-- ---------------------------------------------------------------------------
INSERT INTO social_accounts (id, brand_id, platform, account_name, account_id, status, created_at, updated_at)
SELECT gen_random_uuid(), b.id, sa.platform::social_accounts_platform_enum, sa.account_name, sa.account_id, sa.status::social_accounts_status_enum, NOW(), NOW()
FROM (VALUES
  ('VIBR Studio',     'instagram', '@vibr.studio',      '17842301', 'connected'),
  ('VIBR Studio',     'facebook',  'VIBR Studio',       '10876924', 'connected'),
  ('VIBR Studio',     'threads',   '@vibr.studio',      '19281763', 'expired'),
  ('Kopi Senja',      'instagram', '@kopisenja',        '17843555', 'connected'),
  ('Kopi Senja',      'facebook',  'Kopi Senja',        '10894421', 'disconnected'),
  ('Nusa Wear',       'instagram', '@nusawear',         '17851583', 'connected'),
  ('Bloom Beauty',    'instagram', '@bloom.beauty',     '17844042', 'connected'),
  ('Bloom Beauty',    'threads',   '@bloom.beauty',     '19282111', 'connected'),
  ('Greenleaf',       'instagram', '@greenleaf.id',     '17871100', 'connected'),
  ('Ruang Karya',     'instagram', '@ruangkarya.co',    '17885521', 'connected'),
  ('Teras Rempah',    'facebook',  'Teras Rempah',      '10891155', 'connected'),
  ('Lentera Craft',   'instagram', '@lenteracraft',     '17891212', 'connected'),
  ('Pixel Playground','instagram', '@pixelplay.id',     '17893333', 'connected'),
  ('Harum Flora',     'instagram', '@harumflora',       '17894444', 'connected'),
  ('Nasi Rumah',      'facebook',  'Nasi Rumah',        '10895555', 'connected'),
  ('Studio Baca',     'instagram', '@studiobaca',       '17896666', 'expired'),
  ('Jelajah Trip',    'instagram', '@jelajahtrip',      '17897777', 'connected'),
  ('Senja Souvenir',  'instagram', '@senjasouvenir',    '17898888', 'connected'),
  ('Lari Pagi',       'instagram', '@laripagi.id',      '17899999', 'connected'),
  ('Kunyit Herbal',   'threads',   '@kunyitherbal',     '19289999', 'connected')
) AS sa(brand_name, platform, account_name, account_id, status)
JOIN brands b ON b.name = sa.brand_name
WHERE NOT EXISTS (SELECT 1 FROM social_accounts WHERE brand_id = b.id AND platform = sa.platform::social_accounts_platform_enum AND account_id = sa.account_id);

-- ---------------------------------------------------------------------------
-- 4) POST SCHEDULES (20, mix status)
-- ---------------------------------------------------------------------------
INSERT INTO post_schedules (id, brand_id, social_account_id, title, post_type, status, scheduled_at, published_at, created_at, updated_at)
SELECT gen_random_uuid(), b.id, sa.id, ps.title, ps.ptype::post_schedules_post_type_enum, ps.pstatus::post_schedules_status_enum,
       ps.scheduled_at::timestamptz, ps.published_at::timestamptz, NOW(), NOW()
FROM (VALUES
  ('VIBR Studio',     'instagram', 'New Collection Launch',        'reel',  'published',  '2026-12-02 09:00', '2026-12-02 09:01'),
  ('VIBR Studio',     'facebook',  'Behind the studio',            'post',  'published',  '2026-12-01 16:00', '2026-12-01 16:01'),
  ('Kopi Senja',      'instagram', 'Slow mornings, good coffee',   'post',  'scheduled',  '2026-12-10 08:00', NULL),
  ('Bloom Beauty',    'instagram', 'Glow naturally',               'story', 'publishing', '2026-12-09 14:00', NULL),
  ('Nusa Wear',       'instagram', 'A new way to wear it',         'post',  'draft',      NULL,                NULL),
  ('Greenleaf',       'instagram', 'Make room for nature',         'reel',  'failed',     '2026-12-05 10:00', NULL),
  ('Nusa Wear',       'instagram', 'Weekend essentials',           'post',  'scheduled',  '2026-12-11 11:00', NULL),
  ('Kopi Senja',      'instagram', 'House blend baru',             'post',  'published',  '2026-11-28 08:00', '2026-11-28 08:02'),
  ('Ruang Karya',     'instagram', 'Workshop Logo Design',         'post',  'scheduled',  '2026-12-15 10:00', NULL),
  ('Teras Rempah',    'facebook',  'Rendang mingguan',             'post',  'published',  '2026-11-30 12:00', '2026-11-30 12:01'),
  ('Lentera Craft',   'instagram', 'Souvenir pernikahan',          'post',  'scheduled',  '2026-12-12 09:00', NULL),
  ('Pixel Playground','instagram', 'Giveaway kaos limited',        'post',  'draft',      NULL,                NULL),
  ('Harum Flora',     'instagram', 'Bouquet Valentine',            'reel',  'scheduled',  '2026-12-14 07:00', NULL),
  ('Nasi Rumah',      'facebook',  'Menu minggu depan',            'post',  'published',  '2026-11-29 09:00', '2026-11-29 09:02'),
  ('Studio Baca',     'instagram', 'Buku bulan ini',               'post',  'draft',      NULL,                NULL),
  ('Jelajah Trip',    'instagram', 'Open trip Bromo',              'reel',  'scheduled',  '2026-12-20 06:00', NULL),
  ('Senja Souvenir',  'instagram', 'Bingkisan akhir tahun',        'post',  'published',  '2026-11-27 10:00', '2026-11-27 10:03'),
  ('Lari Pagi',       'instagram', 'Fun run 10K',                  'reel',  'scheduled',  '2026-12-22 05:00', NULL),
  ('Kunyit Herbal',   'threads',   'Jamu untuk musim hujan',       'post',  'published',  '2026-11-26 16:00', '2026-11-26 16:01'),
  ('VIBR Studio',     'instagram', 'Year in review 2026',          'reel',  'draft',      NULL,                NULL)
) AS ps(brand_name, platform, title, ptype, pstatus, scheduled_at, published_at)
JOIN brands b ON b.name = ps.brand_name
JOIN social_accounts sa ON sa.brand_id = b.id AND sa.platform = ps.platform::social_accounts_platform_enum
WHERE NOT EXISTS (SELECT 1 FROM post_schedules WHERE brand_id = b.id AND title = ps.title);

-- ---------------------------------------------------------------------------
-- 5) PUBLISHED POSTS (untuk schedule yang berstatus published)
-- ---------------------------------------------------------------------------
INSERT INTO published_posts (id, schedule_id, platform_post_id, platform_url, published_at, created_at, updated_at)
SELECT gen_random_uuid(), ps.id,
  'pid_' || substring(md5(ps.id::text), 1, 12),
  'https://social.example/' || substring(md5(ps.id::text), 1, 8),
  ps.published_at, NOW(), NOW()
FROM post_schedules ps
WHERE ps.status = 'published'::post_schedules_status_enum
  AND NOT EXISTS (SELECT 1 FROM published_posts pp WHERE pp.schedule_id = ps.id);

-- ---------------------------------------------------------------------------
-- 6) AI JOBS (20)
-- ---------------------------------------------------------------------------
INSERT INTO ai_jobs (id, brand_id, job_type, model, status, input_json, output_json, created_at, updated_at)
SELECT gen_random_uuid(), b.id, j.jtype::ai_jobs_job_type_enum, j.model, j.jstatus::ai_jobs_status_enum,
       j.input_json::jsonb, j.output_json::jsonb, NOW() - (j.offset_sec || ' seconds')::interval, NOW()
FROM (VALUES
  ('VIBR Studio',     'generate_image',    'flux-schnell', 'processing', '{"prompt":"Product studio 4:5"}',  'null',                                   120),
  ('Kopi Senja',      'caption',           'gpt-4',        'completed',  '{"topic":"coffee launch"}',        '{"caption":"Pagi yang hangat..."}',      240),
  ('Bloom Beauty',    'remove_background', '',             'completed',  '{"asset":"product-01.jpg"}',       '{"asset_id":"a1b2c3"}',                   360),
  ('VIBR Studio',     'regenerate_image',  'sdxl',         'failed',     '{"style":"minimal","ratio":"1:1"}', '{"error":"Provider timeout"}',           480),
  ('Nusa Wear',       'sentiment',         'gpt-4',        'pending',    '{"batch":24}',                     'null',                                   600),
  ('Greenleaf',       'generate_image',    'flux-schnell', 'completed',  '{"prompt":"Nature calm 4:5"}',     '{"asset_id":"leaf-01"}',                 720),
  ('Ruang Karya',     'caption',           'gpt-4',        'completed',  '{"topic":"workshop"}',             '{"caption":"Yuk belajar bareng..."}',   840),
  ('Teras Rempah',    'generate_image',    'sdxl',         'completed',  '{"prompt":"Bumbu nusantara"}',     '{"asset_id":"rempah-01"}',              960),
  ('Lentera Craft',   'remove_background', '',             'failed',     '{"asset":"craft-02.jpg"}',         '{"error":"Invalid format"}',           1080),
  ('Pixel Playground','generate_image',    'flux-schnell', 'pending',    '{"prompt":"Gaming poster"}',       'null',                                  1200),
  ('Harum Flora',     'caption',           'gpt-4',        'completed',  '{"topic":"valentine"}',            '{"caption":"Cinta dalam sekuntum..."}', 1320),
  ('Nasi Rumah',      'sentiment',         'gpt-4',        'completed',  '{"batch":12}',                     '{"positive":8,"negative":2,"question":2}',1440),
  ('Studio Baca',     'generate_image',    'sdxl',         'processing', '{"prompt":"Book cover minimal"}',  'null',                                  1560),
  ('Jelajah Trip',    'caption',           'gpt-4',        'completed',  '{"topic":"open trip bromo"}',      '{"caption":"Petualangan menanti..."}', 1680),
  ('Senja Souvenir',  'generate_image',    'flux-schnell', 'completed',  '{"prompt":"Oleh-oleh khas"}',      '{"asset_id":"souv-01"}',               1800),
  ('Lari Pagi',       'regenerate_image',  'sdxl',         'completed',  '{"style":"vibrant"}',              '{"asset_id":"run-01"}',                1920),
  ('Kunyit Herbal',   'caption',           'gpt-4',        'failed',     '{"topic":"jamu musim hujan"}',     '{"error":"Rate limit"}',               2040),
  ('Ombak Surf',      'generate_image',    'flux-schnell', 'completed',  '{"prompt":"Surf wave sunset"}',    '{"asset_id":"surf-01"}',               2160),
  ('Kayu Jati',       'caption',           'gpt-4',        'pending',    '{"topic":"custom furniture"}',     'null',                                  2280),
  ('Aksara Studio',   'sentiment',         'gpt-4',        'completed',  '{"batch":8}',                      '{"positive":5,"negative":1,"question":2}',2400)
) AS j(brand_name, jtype, model, jstatus, input_json, output_json, offset_sec)
JOIN brands b ON b.name = j.brand_name
WHERE NOT EXISTS (SELECT 1 FROM ai_jobs WHERE brand_id = b.id AND job_type = j.jtype::ai_jobs_job_type_enum AND input_json::text = j.input_json);

-- ---------------------------------------------------------------------------
-- 7) COMMENTS (20) + labels
-- ---------------------------------------------------------------------------
INSERT INTO comments (id, published_post_id, platform_comment_id, author_name, message, commented_at, resolved, created_at, updated_at)
SELECT gen_random_uuid(), pp.id,
  'cmt_' || substring(md5(random()::text || c.author), 1, 14),
  c.author, c.message, NOW() - (c.offset_hr || ' hours')::interval, c.resolved::boolean, NOW(), NOW()
FROM (
  SELECT 'rani.putri'   AS author, 'Produknya kok lama banget ya, sudah seminggu belum sampai.' AS message, 'false' AS resolved, 1 AS offset_hr, 1 AS rn UNION ALL
  SELECT 'dimas.pr',      'Apakah koleksi terbaru tersedia dalam ukuran XL?',                 'false', 2,  2 UNION ALL
  SELECT 'nadia.s',       'Suka banget desain barunya! Warnanya cantik sekali.',              'true',  3,  3 UNION ALL
  SELECT 'arif.w',        'Kapan restock warna charcoal? Sudah ditunggu nih.',                'false', 4,  4 UNION ALL
  SELECT 'bunga.ayu',     'Terima kasih, paketnya sudah sampai. Kualitasnya bagus!',          'true',  5,  5 UNION ALL
  SELECT 'tami.id',       'Harga grosirnya berapa untuk 10pcs?',                              'false', 6,  6 UNION ALL
  SELECT 'raka.p',        'Pengiriman ke Papua ada ga?',                                      'false', 7,  7 UNION ALL
  SELECT 'melati.w',      'Oke banget warna barunya, lanjutkan!',                             'true',  8,  8 UNION ALL
  SELECT 'citra.l',       'Kecewa, barang datang pecah.',                                     'false', 9,  9 UNION ALL
  SELECT 'wulan.k',       'Apakah bisa custom size?',                                         'false', 10, 10 UNION ALL
  SELECT 'budi.s',        'Keren, harganya terjangkau juga!',                                 'true',  11, 11 UNION ALL
  SELECT 'siska.p',       'Follow dulu ya, nanti order!',                                     'true',  12, 12 UNION ALL
  SELECT 'rangga.a',      'Lama banget responsnya, 3 hari tidak dibalas.',                    'false', 13, 13 UNION ALL
  SELECT 'via.m',         'Sudah 2x order, tidak pernah kecewa.',                             'true',  14, 14 UNION ALL
  SELECT 'dion.r',        'Boleh info COD area Jakarta?',                                     'false', 15, 15 UNION ALL
  SELECT 'anisa.f',       'Keren, bakal jadi pelanggan tetap!',                               'true',  16, 16 UNION ALL
  SELECT 'hendra.k',      'Expired date-nya kapan?',                                          'false', 17, 17 UNION ALL
  SELECT 'laras.m',       'Kemasannya bagus dan rapi, terima kasih!',                         'true',  18, 18 UNION ALL
  SELECT 'wisnu.p',       'Return policy ada ga?',                                            'false', 19, 19 UNION ALL
  SELECT 'tami.z',        'Saya kapok beli di sini, lama banget prosesnya.',                  'false', 20, 20
) c
JOIN (
  SELECT pp.id, ROW_NUMBER() OVER (ORDER BY pp.published_at DESC) AS rn
  FROM published_posts pp
) pp ON ((c.rn - 1) % GREATEST((SELECT COUNT(*) FROM published_posts), 1)) + 1 = pp.rn
WHERE NOT EXISTS (SELECT 1 FROM comments WHERE author_name = c.author AND message = c.message);

-- Labels (positive/negative/question) untuk sebagian comments
INSERT INTO comment_labels (id, comment_id, label, confidence, model_name, created_at, updated_at)
SELECT gen_random_uuid(), c.id,
  CASE
    WHEN c.message ILIKE '%suka%' OR c.message ILIKE '%keren%' OR c.message ILIKE '%bagus%' OR c.message ILIKE '%terima kasih%' OR c.message ILIKE '%tidak pernah kecewa%'
      THEN 'positive'::comment_labels_label_enum
    WHEN c.message ILIKE '%?%' OR c.message ILIKE '%bisa%' OR c.message ILIKE '%ada ga%' OR c.message ILIKE '%berapa%' OR c.message ILIKE '%kapan%'
      THEN 'question'::comment_labels_label_enum
    ELSE 'negative'::comment_labels_label_enum
  END,
  0.78 + random() * 0.2,
  'gpt-4',
  NOW(), NOW()
FROM comments c
WHERE NOT EXISTS (SELECT 1 FROM comment_labels WHERE comment_id = c.id);

-- ---------------------------------------------------------------------------
-- 8) ACTIVITY LOGS (20)
-- ---------------------------------------------------------------------------
INSERT INTO activity_logs (id, user_id, action, entity, entity_id, metadata, created_at)
SELECT gen_random_uuid(), u.id, al.action, al.entity, NULL, al.meta::jsonb, NOW() - (al.offset_min || ' minutes')::interval
FROM (VALUES
  ('amirul@vibr.app',  'create',    'brands',           '{"name":"VIBR Studio"}',          5),
  ('amirul@vibr.app',  'publish',   'post_schedules',   '{"title":"New Collection Launch"}', 60),
  ('siti@vibr.app',    'create',    'post_schedules',   '{"title":"Slow mornings"}',       120),
  ('dewi@vibr.app',    'update',    'brands',           '{"field":"primary_color"}',       180),
  ('reza@vibr.app',    'connect',   'social_accounts',  '{"platform":"instagram"}',        240),
  ('nadia@vibr.app',   'delete',    'media_assets',     '{"name":"logo-old.png"}',         300),
  ('fajar@vibr.app',   'create',    'post_schedules',   '{"title":"Rendang mingguan"}',    360),
  ('rina@vibr.app',    'update',    'brands',           '{"field":"tone_of_voice"}',       420),
  ('dimas@vibr.app',   'publish',   'post_schedules',   '{"title":"Giveaway kaos"}',       480),
  ('ayu@vibr.app',     'connect',   'social_accounts',  '{"platform":"instagram"}',        540),
  ('bagas@vibr.app',   'create',    'post_schedules',   '{"title":"Menu minggu depan"}',   600),
  ('citra@vibr.app',   'delete',    'post_schedules',   '{"title":"Draft lama"}',          660),
  ('eko@vibr.app',     'update',    'social_accounts',  '{"status":"reconnected"}',        720),
  ('fitri@vibr.app',   'create',    'brands',           '{"name":"Senja Souvenir"}',       780),
  ('gilang@vibr.app',  'publish',   'post_schedules',   '{"title":"Fun run 10K"}',         840),
  ('hana@vibr.app',    'update',    'brands',           '{"field":"description"}',         900),
  ('indra@vibr.app',   'connect',   'social_accounts',  '{"platform":"threads"}',          960),
  ('joko@vibr.app',    'delete',    'ai_jobs',          '{"model":"sdxl"}',               1020),
  ('kirana@vibr.app',  'create',    'post_schedules',   '{"title":"Portfolio drop"}',     1080),
  ('lukman@vibr.app',  'publish',   'post_schedules',   '{"title":"Panen mingguan"}',     1140)
) AS al(email, action, entity, meta, offset_min)
JOIN users u ON u.email = al.email
WHERE NOT EXISTS (
  SELECT 1 FROM activity_logs
  WHERE user_id = u.id AND action = al.action AND entity = al.entity AND metadata::text = al.meta
);

-- ---------------------------------------------------------------------------
-- DONE
-- ---------------------------------------------------------------------------
SELECT 'Seed bulk completed.' AS status,
       (SELECT COUNT(*) FROM users)            AS users,
       (SELECT COUNT(*) FROM brands)           AS brands,
       (SELECT COUNT(*) FROM social_accounts)  AS social_accounts,
       (SELECT COUNT(*) FROM post_schedules)   AS post_schedules,
       (SELECT COUNT(*) FROM published_posts)  AS published_posts,
       (SELECT COUNT(*) FROM ai_jobs)          AS ai_jobs,
       (SELECT COUNT(*) FROM comments)         AS comments,
       (SELECT COUNT(*) FROM comment_labels)   AS comment_labels,
       (SELECT COUNT(*) FROM activity_logs)    AS activity_logs;
