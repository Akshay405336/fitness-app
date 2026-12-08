-- CreateEnum
CREATE TYPE "AdminRole" AS ENUM ('SUPER_ADMIN');

-- CreateEnum
CREATE TYPE "AdminStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "AdminProvisioningSource" AS ENUM ('ENV_SEED');

-- CreateEnum
CREATE TYPE "SessionRevocationReason" AS ENUM ('LOGOUT', 'LOGOUT_ALL', 'ADMIN_DEACTIVATED', 'PASSWORD_CHANGED', 'CREDENTIALS_ROTATED', 'TOKEN_REUSE_DETECTED', 'SESSION_EXPIRED', 'MANUAL_REVOCATION');

-- CreateEnum
CREATE TYPE "AuthAuditEventType" AS ENUM ('ADMIN_SEEDED', 'ADMIN_PROFILE_UPDATED', 'ADMIN_PASSWORD_UPDATED', 'ADMIN_DEACTIVATED', 'ADMIN_REACTIVATED', 'LOGIN_SUCCESS', 'LOGIN_FAILED', 'LOGIN_RATE_LIMITED', 'TOKEN_REFRESHED', 'TOKEN_REUSE_DETECTED', 'SESSION_REVOKED', 'LOGOUT', 'LOGOUT_ALL');

-- CreateEnum
CREATE TYPE "AuthAuditOutcome" AS ENUM ('SUCCESS', 'FAILURE');

-- CreateTable
CREATE TABLE "admin_users" (
    "id" UUID NOT NULL,
    "first_name" VARCHAR(100) NOT NULL,
    "last_name" VARCHAR(100) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "AdminRole" NOT NULL DEFAULT 'SUPER_ADMIN',
    "status" "AdminStatus" NOT NULL DEFAULT 'ACTIVE',
    "provisioning_source" "AdminProvisioningSource" NOT NULL DEFAULT 'ENV_SEED',
    "credential_version" INTEGER NOT NULL DEFAULT 1,
    "last_login_at" TIMESTAMPTZ(6),
    "password_changed_at" TIMESTAMPTZ(6),
    "deactivated_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "admin_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_auth_sessions" (
    "id" UUID NOT NULL,
    "admin_user_id" UUID NOT NULL,
    "token_family_id" UUID NOT NULL,
    "credential_version" INTEGER NOT NULL,
    "user_agent" VARCHAR(512),
    "ip_address" VARCHAR(64),
    "device_name" VARCHAR(150),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_used_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "absolute_expires_at" TIMESTAMPTZ(6) NOT NULL,
    "revoked_at" TIMESTAMPTZ(6),
    "revocation_reason" "SessionRevocationReason",
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "admin_auth_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_refresh_tokens" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "token_id" UUID NOT NULL,
    "token_hash" VARCHAR(128) NOT NULL,
    "issued_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "used_at" TIMESTAMPTZ(6),
    "revoked_at" TIMESTAMPTZ(6),
    "replaced_by_token_id" UUID,

    CONSTRAINT "admin_refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_login_attempts" (
    "id" UUID NOT NULL,
    "attempt_key" VARCHAR(128) NOT NULL,
    "account_identifier_hash" VARCHAR(64) NOT NULL,
    "ip_address" VARCHAR(64),
    "failed_count" INTEGER NOT NULL DEFAULT 0,
    "window_started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "locked_until" TIMESTAMPTZ(6),
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "auth_login_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_audit_logs" (
    "id" UUID NOT NULL,
    "admin_user_id" UUID,
    "session_id" UUID,
    "event_type" "AuthAuditEventType" NOT NULL,
    "outcome" "AuthAuditOutcome" NOT NULL,
    "request_id" VARCHAR(100),
    "ip_address" VARCHAR(64),
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "admin_users_email_key" ON "admin_users"("email");

-- CreateIndex
CREATE INDEX "admin_users_provisioning_source_status_idx" ON "admin_users"("provisioning_source", "status");

-- CreateIndex
CREATE UNIQUE INDEX "admin_auth_sessions_token_family_id_key" ON "admin_auth_sessions"("token_family_id");

-- CreateIndex
CREATE INDEX "admin_auth_sessions_admin_user_id_revoked_at_expires_at_idx" ON "admin_auth_sessions"("admin_user_id", "revoked_at", "expires_at");

-- CreateIndex
CREATE INDEX "admin_auth_sessions_expires_at_idx" ON "admin_auth_sessions"("expires_at");

-- CreateIndex
CREATE INDEX "admin_auth_sessions_revoked_at_idx" ON "admin_auth_sessions"("revoked_at");

-- CreateIndex
CREATE UNIQUE INDEX "admin_refresh_tokens_token_id_key" ON "admin_refresh_tokens"("token_id");

-- CreateIndex
CREATE INDEX "admin_refresh_tokens_session_id_revoked_at_idx" ON "admin_refresh_tokens"("session_id", "revoked_at");

-- CreateIndex
CREATE INDEX "admin_refresh_tokens_expires_at_idx" ON "admin_refresh_tokens"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "auth_login_attempts_attempt_key_key" ON "auth_login_attempts"("attempt_key");

-- CreateIndex
CREATE INDEX "auth_login_attempts_account_identifier_hash_idx" ON "auth_login_attempts"("account_identifier_hash");

-- CreateIndex
CREATE INDEX "auth_login_attempts_locked_until_idx" ON "auth_login_attempts"("locked_until");

-- CreateIndex
CREATE INDEX "auth_login_attempts_updated_at_idx" ON "auth_login_attempts"("updated_at");

-- CreateIndex
CREATE INDEX "auth_audit_logs_admin_user_id_created_at_idx" ON "auth_audit_logs"("admin_user_id", "created_at");

-- CreateIndex
CREATE INDEX "auth_audit_logs_event_type_created_at_idx" ON "auth_audit_logs"("event_type", "created_at");

-- CreateIndex
CREATE INDEX "auth_audit_logs_session_id_idx" ON "auth_audit_logs"("session_id");

-- AddForeignKey
ALTER TABLE "admin_auth_sessions" ADD CONSTRAINT "admin_auth_sessions_admin_user_id_fkey" FOREIGN KEY ("admin_user_id") REFERENCES "admin_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_refresh_tokens" ADD CONSTRAINT "admin_refresh_tokens_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "admin_auth_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_audit_logs" ADD CONSTRAINT "auth_audit_logs_admin_user_id_fkey" FOREIGN KEY ("admin_user_id") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_audit_logs" ADD CONSTRAINT "auth_audit_logs_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "admin_auth_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Partial unique index enforcing at most one active environment-seeded Super Admin
CREATE UNIQUE INDEX "uq_single_active_env_seed_super_admin"
  ON "admin_users"("provisioning_source")
  WHERE "provisioning_source" = 'ENV_SEED' AND "status" = 'ACTIVE';
