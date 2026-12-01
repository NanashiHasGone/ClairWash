import type { AdjustmentResult } from "@/types/entities";

export interface WeightAdjustmentPolicy {
  weighingEnabled: boolean;
  customerApprovalEnabled: boolean;
  approvalThresholdPercent: number;
  approvalRequiredOnIncrease: boolean;
  approvalRequiredOnDecrease: boolean;
  maxActualWeightKg: number;
}

export const WEIGHT_ADJUSTMENT_POLICY: Readonly<WeightAdjustmentPolicy> = {
  weighingEnabled: true,
  customerApprovalEnabled: true,
  approvalThresholdPercent: 20,
  approvalRequiredOnIncrease: true,
  approvalRequiredOnDecrease: false,
  maxActualWeightKg: 100,
};

export interface AdjustmentEvaluation {
  result: AdjustmentResult;
  thresholdExceeded: boolean;
  requiresApproval: boolean;
  isWithinLimit: boolean;
}

export function resolveAdjustmentPolicy(
  overrides: Partial<WeightAdjustmentPolicy> = {},
): WeightAdjustmentPolicy {
  return { ...WEIGHT_ADJUSTMENT_POLICY, ...overrides };
}

export function evaluateAdjustment(
  estimatedWeightKg: number,
  actualWeightKg: number,
  policy: Readonly<WeightAdjustmentPolicy> = WEIGHT_ADJUSTMENT_POLICY,
): AdjustmentEvaluation {
  const difference = actualWeightKg - estimatedWeightKg;
  const tolerance = 1e-9;
  const result: AdjustmentResult =
    Math.abs(difference) <= tolerance
      ? "tidak_berubah"
      : difference > 0
        ? "naik"
        : "turun";

  const thresholdWeight =
    (estimatedWeightKg * policy.approvalThresholdPercent) / 100;
  const absoluteDifference = Math.abs(difference);
  const thresholdExceeded =
    result !== "tidak_berubah" &&
    absoluteDifference > thresholdWeight &&
    Math.abs(absoluteDifference - thresholdWeight) > tolerance;

  const requiresApproval =
    policy.weighingEnabled &&
    policy.customerApprovalEnabled &&
    thresholdExceeded &&
    (result === "naik"
      ? policy.approvalRequiredOnIncrease
      : policy.approvalRequiredOnDecrease);

  return {
    result,
    thresholdExceeded,
    requiresApproval,
    isWithinLimit: actualWeightKg <= policy.maxActualWeightKg,
  };
}
