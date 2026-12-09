export interface QuoteEstimateInput {
  fileSizeBytes: number;
  material: string;
  infillPercent: number;
  layerHeightMm: number;
  quantity: number;
}

export interface QuoteEstimateResult {
  minPaise: number;
  maxPaise: number;
  midpointPaise: number;
  estimatedDays: string;
}

const MATERIAL_MULTIPLIER: Record<string, number> = {
  PLA: 1.0,
  "Silk PLA": 1.25,
  PETG: 1.2,
  TPU: 1.35,
  "UV Resin": 1.75,
};

const LAYER_MULTIPLIER: Record<string, number> = {
  "0.03": 1.55,
  "0.12": 1.35,
  "0.16": 1.15,
  "0.2": 1.0,
  "0.20": 1.0,
  "0.28": 0.85,
};

/**
 * Computes an instant indicative INR price range (in integer paise)
 * from uploaded mesh size, material, infill %, layer height, and quantity.
 * Final studio quote is confirmed after slicer inspection.
 */
export function estimateCustomPrintPrice(
  input: QuoteEstimateInput,
): QuoteEstimateResult {
  const fileMb = Math.max(0.2, input.fileSizeBytes / (1024 * 1024));
  const baseUnitPaise = 29900 + Math.min(240000, Math.round(fileMb * 18500));

  const matFactor = MATERIAL_MULTIPLIER[input.material] ?? 1.1;
  const layerKey = input.layerHeightMm.toFixed(2);
  const layerFactor =
    LAYER_MULTIPLIER[layerKey] ??
    LAYER_MULTIPLIER[String(input.layerHeightMm)] ??
    1.0;
  const infillFactor = 0.85 + (Math.min(100, Math.max(5, input.infillPercent)) / 100) * 0.45;

  const singleUnit = Math.round(
    (baseUnitPaise * matFactor * layerFactor * infillFactor) / 100,
  ) * 100;

  const qtyDiscount =
    input.quantity >= 10 ? 0.85 : input.quantity >= 5 ? 0.92 : 1.0;

  const midpointPaise = Math.max(
    29900,
    Math.round((singleUnit * input.quantity * qtyDiscount) / 100) * 100,
  );
  const minPaise = Math.max(24900, Math.round((midpointPaise * 0.85) / 100) * 100);
  const maxPaise = Math.round((midpointPaise * 1.2) / 100) * 100;

  const estimatedDays =
    input.material === "UV Resin" || input.quantity >= 5
      ? "3-5 business days"
      : "2-3 business days";

  return {
    minPaise,
    maxPaise,
    midpointPaise,
    estimatedDays,
  };
}
