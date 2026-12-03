-- ============================================================================
-- Migration 001: Admin layer
-- ============================================================================
-- Dijalankan sekali di production. Di development, TypeORM synchronize membuat
-- tabel/kolom ini otomatis. Script idempoten: aman dijalankan ulang.
--
-- Cara apply di production:
--   psql "$DATABASE_URL" -f src/database/migrations/001_admin_layer.sql
--
-- Setelah apply, jalankan `npm run seed` untuk membuat admin pertama.
-- ============================================================================

BEGIN;

-- 1. Enum baru --------------------------------------------------------------

DO $$ BEGIN
  CREATE TYPE "users_role_enum" AS ENUM ('user', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "content_rules_action_enum" AS ENUM ('warn', 'block', 'review');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "rule_state_enum" AS ENUM ('draft', 'active', 'disabled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "alert_channel_enum" AS ENUM ('email', 'slack', 'webhook', 'inapp');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "feature_flag_state_enum" AS ENUM ('on', 'off', 'partial');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "platform_credential_env_enum" AS ENUM ('production', 'staging', 'sandbox');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Reuse platform enum sudah ada dari modul social-accounts.
-- CREATE TYPE "platform_enum" AS ENUM ('facebook', 'instagram', 'threads');  -- sudah ada

-- 2. Kolom baru di users ----------------------------------------------------

ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "role" "users_role_enum" NOT NULL DEFAULT 'user';

-- 3. Tabel ai_models --------------------------------------------------------

CREATE TABLE IF NOT EXISTS "ai_models" (
  "id"              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "created_at"      timestamptz NOT NULL DEFAULT now(),
  "updated_at"      timestamptz NOT NULL DEFAULT now(),
  "deleted_at"      timestamptz,
  "created_by"      uuid,
  "updated_by"      uuid,
  "modelId"         varchar(100) NOT NULL,
  "displayName"     varchar(100) NOT NULL,
  "provider"        varchar(50) NOT NULL,
  "use_case"        varchar(50) NOT NULL,
  "cost_per_1k"     numeric(10,4) NOT NULL DEFAULT 0,
  "monthly_cap_usd" numeric(10,2),
  "is_enabled"      boolean NOT NULL DEFAULT true,
  "is_default"      boolean NOT NULL DEFAULT false,
  "notes"           text
);

CREATE UNIQUE INDEX IF NOT EXISTS "ux_ai_models_model_id_alive"
  ON "ai_models" ("modelId") WHERE "deleted_at" IS NULL;

-- 4. Tabel platform_credentials --------------------------------------------

CREATE TABLE IF NOT EXISTS "platform_credentials" (
  "id"              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "created_at"      timestamptz NOT NULL DEFAULT now(),
  "updated_at"      timestamptz NOT NULL DEFAULT now(),
  "deleted_at"      timestamptz,
  "created_by"      uuid,
  "updated_by"      uuid,
  "platform"        "platform_enum" NOT NULL,
  "environment"     "platform_credential_env_enum" NOT NULL DEFAULT 'production',
  "label"           varchar(100) NOT NULL,
  "app_id"          varchar(255) NOT NULL,
  "secret_ref"      varchar(255) NOT NULL,
  "scopes"          jsonb NOT NULL DEFAULT '[]'::jsonb,
  "expires_at"      timestamptz,
  "last_rotated_at" timestamptz,
  "is_active"       boolean NOT NULL DEFAULT true
);

CREATE INDEX IF NOT EXISTS "ix_platform_credentials_platform"
  ON "platform_credentials" ("platform");

-- 5. Tabel content_rules ---------------------------------------------------

CREATE TABLE IF NOT EXISTS "content_rules" (
  "id"          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "created_at"  timestamptz NOT NULL DEFAULT now(),
  "updated_at"  timestamptz NOT NULL DEFAULT now(),
  "deleted_at"  timestamptz,
  "created_by"  uuid,
  "updated_by"  uuid,
  "name"        varchar(120) NOT NULL,
  "type"        varchar(30) NOT NULL,
  "patterns"    jsonb NOT NULL DEFAULT '[]'::jsonb,
  "threshold"   numeric(4,3),
  "action"      "content_rules_action_enum" NOT NULL DEFAULT 'review',
  "state"       "rule_state_enum" NOT NULL DEFAULT 'draft',
  "priority"    int NOT NULL DEFAULT 100,
  "notes"       text
);

-- 6. Tabel alert_rules -----------------------------------------------------

CREATE TABLE IF NOT EXISTS "alert_rules" (
  "id"              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "created_at"      timestamptz NOT NULL DEFAULT now(),
  "updated_at"      timestamptz NOT NULL DEFAULT now(),
  "deleted_at"      timestamptz,
  "created_by"      uuid,
  "updated_by"      uuid,
  "name"            varchar(120) NOT NULL,
  "event"           varchar(80) NOT NULL,
  "condition"       varchar(255),
  "debounce_minutes" int NOT NULL DEFAULT 0,
  "priority"        varchar(20) NOT NULL DEFAULT 'medium',
  "channel"         "alert_channel_enum" NOT NULL,
  "target"          varchar(255),
  "recipients"      jsonb NOT NULL DEFAULT '[]'::jsonb,
  "state"           "rule_state_enum" NOT NULL DEFAULT 'draft',
  "notes"           text
);

-- 7. Tabel feature_flags ---------------------------------------------------

CREATE TABLE IF NOT EXISTS "feature_flags" (
  "id"              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "created_at"      timestamptz NOT NULL DEFAULT now(),
  "updated_at"      timestamptz NOT NULL DEFAULT now(),
  "deleted_at"      timestamptz,
  "created_by"      uuid,
  "updated_by"      uuid,
  "key"             varchar(80) NOT NULL,
  "label"           varchar(120) NOT NULL,
  "description"     text,
  "state"           "feature_flag_state_enum" NOT NULL DEFAULT 'off',
  "rollout_percent" int NOT NULL DEFAULT 0,
  "audience"        jsonb NOT NULL DEFAULT '{}'::jsonb,
  "badge"           varchar(20)
);

CREATE UNIQUE INDEX IF NOT EXISTS "ux_feature_flags_key_alive"
  ON "feature_flags" ("key") WHERE "deleted_at" IS NULL;

-- 8. Tabel system_settings -------------------------------------------------

CREATE TABLE IF NOT EXISTS "system_settings" (
  "id"          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "created_at"  timestamptz NOT NULL DEFAULT now(),
  "updated_at"  timestamptz NOT NULL DEFAULT now(),
  "deleted_at"  timestamptz,
  "created_by"  uuid,
  "updated_by"  uuid,
  "key"         varchar(80) NOT NULL,
  "value"       jsonb NOT NULL,
  "description" text
);

CREATE UNIQUE INDEX IF NOT EXISTS "ux_system_settings_key_alive"
  ON "system_settings" ("key") WHERE "deleted_at" IS NULL;

COMMIT;
