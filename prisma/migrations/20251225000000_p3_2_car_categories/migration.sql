-- P3.2: Car categories + detail fields

DO $$ BEGIN
  CREATE TYPE "VehicleCondition" AS ENUM ('BARU', 'BEKAS');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "Powertrain" AS ENUM ('BENSIN', 'LISTRIK');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "Transmission" AS ENUM ('MANUAL', 'AUTOMATIC');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

ALTER TABLE "Car"
  ADD COLUMN IF NOT EXISTS "vehicleCondition" "VehicleCondition" NOT NULL DEFAULT 'BEKAS',
  ADD COLUMN IF NOT EXISTS "powertrain" "Powertrain" NOT NULL DEFAULT 'BENSIN',
  ADD COLUMN IF NOT EXISTS "mileageKm" INTEGER,
  ADD COLUMN IF NOT EXISTS "engineCapacityCc" INTEGER,
  ADD COLUMN IF NOT EXISTS "passengerCount" INTEGER,
  ADD COLUMN IF NOT EXISTS "sellerNotes" TEXT,
  ADD COLUMN IF NOT EXISTS "specs" JSONB,
  ADD COLUMN IF NOT EXISTS "equipments" JSONB;

-- Convert legacy string transmission to enum (null-safe)
ALTER TABLE "Car"
  ALTER COLUMN "transmission" DROP NOT NULL;

ALTER TABLE "Car"
  ALTER COLUMN "transmission" TYPE "Transmission"
  USING (
    CASE
      WHEN "transmission" ILIKE 'manual' THEN 'MANUAL'::"Transmission"
      WHEN "transmission" ILIKE 'automatic' THEN 'AUTOMATIC'::"Transmission"
      WHEN "transmission" ILIKE 'cvt' THEN 'AUTOMATIC'::"Transmission"
      WHEN "transmission" ILIKE 'dct' THEN 'AUTOMATIC'::"Transmission"
      ELSE NULL
    END
  );
