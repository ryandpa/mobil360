-- P3.3: Replace legacy enum values (null-safe / idempotent)

DO $$ BEGIN
  ALTER TYPE "VehicleCondition" RENAME VALUE 'NEW' TO 'BARU';
EXCEPTION
  WHEN undefined_object THEN null;
  WHEN invalid_parameter_value THEN null;
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TYPE "VehicleCondition" RENAME VALUE 'USED' TO 'BEKAS';
EXCEPTION
  WHEN undefined_object THEN null;
  WHEN invalid_parameter_value THEN null;
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TYPE "Powertrain" RENAME VALUE 'GASOLINE' TO 'BENSIN';
EXCEPTION
  WHEN undefined_object THEN null;
  WHEN invalid_parameter_value THEN null;
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TYPE "Powertrain" RENAME VALUE 'ELECTRIC' TO 'LISTRIK';
EXCEPTION
  WHEN undefined_object THEN null;
  WHEN invalid_parameter_value THEN null;
  WHEN duplicate_object THEN null;
END $$;

-- Ensure column defaults align to new enum values (safe even if already set)
DO $$ BEGIN
  ALTER TABLE "Car" ALTER COLUMN "vehicleCondition" SET DEFAULT 'BEKAS';
EXCEPTION
  WHEN undefined_table THEN null;
  WHEN invalid_parameter_value THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE "Car" ALTER COLUMN "powertrain" SET DEFAULT 'BENSIN';
EXCEPTION
  WHEN undefined_table THEN null;
  WHEN invalid_parameter_value THEN null;
END $$;

