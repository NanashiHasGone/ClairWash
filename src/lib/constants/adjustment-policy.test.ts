import { describe, expect, it } from "vitest";
import {
  evaluateAdjustment,
  resolveAdjustmentPolicy,
  WEIGHT_ADJUSTMENT_POLICY,
  type WeightAdjustmentPolicy,
} from "./adjustment-policy";

describe("weight adjustment policy", () => {
  it("menetapkan nilai awal yang disepakati", () => {
    expect(WEIGHT_ADJUSTMENT_POLICY).toEqual({
      weighingEnabled: true,
      customerApprovalEnabled: true,
      approvalThresholdPercent: 20,
      approvalRequiredOnIncrease: true,
      approvalRequiredOnDecrease: false,
      maxActualWeightKg: 100,
    });
  });

  it.each([
    [true, true, true, true, true],
    [true, true, true, false, true],
    [true, true, false, true, false],
    [true, true, false, false, false],
    [true, false, true, true, false],
    [true, false, true, false, false],
    [true, false, false, true, false],
    [true, false, false, false, false],
    [false, true, true, true, false],
    [false, true, true, false, false],
    [false, true, false, true, false],
    [false, true, false, false, false],
    [false, false, true, true, false],
    [false, false, true, false, false],
    [false, false, false, true, false],
    [false, false, false, false, false],
  ])(
    "mengevaluasi kombinasi kebijakan %s %s %s %s menjadi %s",
    (
      weighingEnabled,
      customerApprovalEnabled,
      approvalRequiredOnIncrease,
      approvalRequiredOnDecrease,
      expected,
    ) => {
      const policy = resolveAdjustmentPolicy({
        weighingEnabled,
        customerApprovalEnabled,
        approvalRequiredOnIncrease,
        approvalRequiredOnDecrease,
      });

      expect(
        evaluateAdjustment(3.4, 4.5, policy).requiresApproval,
      ).toBe(expected);
      expect(
        evaluateAdjustment(3.4, 2.2, policy).requiresApproval,
      ).toBe(customerApprovalEnabled && weighingEnabled && approvalRequiredOnDecrease);
    },
  );

  it("menggunakan contoh 3,4 kg menjadi 3,9 kg tanpa persetujuan", () => {
    const evaluation = evaluateAdjustment(3.4, 3.9);

    expect(evaluation.result).toBe("naik");
    expect(evaluation.thresholdExceeded).toBe(false);
    expect(evaluation.requiresApproval).toBe(false);
    expect(evaluation.isWithinLimit).toBe(true);
  });

  it("menggunakan contoh 3,4 kg menjadi 4,5 kg dengan persetujuan", () => {
    const evaluation = evaluateAdjustment(3.4, 4.5);

    expect(evaluation.result).toBe("naik");
    expect(evaluation.thresholdExceeded).toBe(true);
    expect(evaluation.requiresApproval).toBe(true);
  });

  it("menggunakan contoh 3,4 kg menjadi 2,2 kg tanpa persetujuan", () => {
    const evaluation = evaluateAdjustment(3.4, 2.2);

    expect(evaluation.result).toBe("turun");
    expect(evaluation.thresholdExceeded).toBe(true);
    expect(evaluation.requiresApproval).toBe(false);
  });

  it("menganggap berat sama sebagai tidak berubah dan tidak melewati ambang", () => {
    const evaluation = evaluateAdjustment(3.4, 3.4);

    expect(evaluation.result).toBe("tidak_berubah");
    expect(evaluation.thresholdExceeded).toBe(false);
    expect(evaluation.requiresApproval).toBe(false);
  });

  it("menolak berat di atas batas kebijakan", () => {
    expect(evaluateAdjustment(3.4, WEIGHT_ADJUSTMENT_POLICY.maxActualWeightKg + 1).isWithinLimit).toBe(false);
  });

  it("mengizinkan override kebijakan tanpa mengubah nilai bawaan", () => {
    const override: Partial<WeightAdjustmentPolicy> = {
      approvalThresholdPercent: 35,
      approvalRequiredOnDecrease: true,
    };
    const policy = resolveAdjustmentPolicy(override);

    expect(policy.approvalThresholdPercent).toBe(35);
    expect(evaluateAdjustment(3.4, 4.5, policy).requiresApproval).toBe(false);
    expect(evaluateAdjustment(3.4, 2.2, policy).requiresApproval).toBe(true);
    expect(WEIGHT_ADJUSTMENT_POLICY.approvalThresholdPercent).toBe(20);
    expect(WEIGHT_ADJUSTMENT_POLICY.approvalRequiredOnDecrease).toBe(false);
  });
});
