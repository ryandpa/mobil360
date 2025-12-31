-- P3.3.29: performance indexes for fast first load

CREATE INDEX IF NOT EXISTS "Car_salesId_isAvailable_createdAt_idx"
  ON "Car"("salesId", "isAvailable", "createdAt");

CREATE INDEX IF NOT EXISTS "Lead_salesId_status_createdAt_idx"
  ON "Lead"("salesId", "status", "createdAt");

