-- P3.3.17: Promo per mobil (fields on Car)

ALTER TABLE "Car"
  ADD COLUMN IF NOT EXISTS "promoEnabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "promoLabel" TEXT,
  ADD COLUMN IF NOT EXISTS "promoText" TEXT,
  ADD COLUMN IF NOT EXISTS "promoPrice" INTEGER,
  ADD COLUMN IF NOT EXISTS "promoStartAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "promoEndAt" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "Car_salesId_promoEnabled_promoEndAt_idx"
  ON "Car"("salesId", "promoEnabled", "promoEndAt");

