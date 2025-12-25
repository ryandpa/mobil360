import { Powertrain, VehicleCondition } from "@prisma/client";

export function parseVehicleCondition(input?: string): VehicleCondition | undefined {
  if (!input) return undefined;
  const v = input.trim().toUpperCase();
  if (v === "NEW") return VehicleCondition.BARU;
  if (v === "USED") return VehicleCondition.BEKAS;
  if (v === VehicleCondition.BARU || v === VehicleCondition.BEKAS) return v as VehicleCondition;
  return undefined;
}

export function parsePowertrain(input?: string): Powertrain | undefined {
  if (!input) return undefined;
  const v = input.trim().toUpperCase();
  if (v === "GASOLINE") return Powertrain.BENSIN;
  if (v === "ELECTRIC") return Powertrain.LISTRIK;
  if (v === Powertrain.BENSIN || v === Powertrain.LISTRIK) return v as Powertrain;
  return undefined;
}

export function normalizeVehicleCondition(value: unknown): VehicleCondition | null {
  return typeof value === "string" ? parseVehicleCondition(value) ?? null : null;
}

export function normalizePowertrain(value: unknown): Powertrain | null {
  return typeof value === "string" ? parsePowertrain(value) ?? null : null;
}
