-- P3.3.20: Dashboard notifications for WhatsApp clicks (add type + waClickId)

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'NotificationType' AND e.enumlabel = 'WA_CLICK'
  ) THEN
    ALTER TYPE "NotificationType" ADD VALUE 'WA_CLICK';
  END IF;
END $$;

ALTER TABLE "Notification"
  ADD COLUMN IF NOT EXISTS "waClickId" INTEGER;

CREATE INDEX IF NOT EXISTS "Notification_waClickId_createdAt_idx"
  ON "Notification" ("waClickId", "createdAt");

