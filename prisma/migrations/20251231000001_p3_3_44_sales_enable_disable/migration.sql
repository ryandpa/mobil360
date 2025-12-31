-- P3.3.44: Add Sales enable/disable flag (default enabled).
ALTER TABLE "Sales" ADD COLUMN IF NOT EXISTS "isEnabled" BOOLEAN NOT NULL DEFAULT TRUE;

CREATE INDEX IF NOT EXISTS "Sales_isEnabled_idx" ON "Sales"("isEnabled");

