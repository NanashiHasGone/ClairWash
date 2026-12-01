"use client";

import { useCallback, useMemo } from "react";
import type { AppError } from "@/lib/errors";
import type { Result } from "@/lib/result";
import {
  buildWeightAdjustmentPreview,
  createOrderService,
  selectOrderActions,
  type AdjustmentApprovalResult,
  type AdjustmentDecisionInput,
  type AdjustmentRejectionResult,
  type OrderAction,
  type RecordActualWeightInput,
  type WeightAdjustmentPreview,
  type WeightAdjustmentResult,
} from "@/services/order.service";
import {
  createPaymentService,
  type SimulatePaymentResult,
} from "@/services/payment.service";
import type { Order, Role } from "@/types/entities";

export function useWeightAdjustment() {
  const orderService = useMemo(() => createOrderService(), []);
  const paymentService = useMemo(() => createPaymentService(), []);

  const preview = useCallback(
    (
      order: Order,
      actualWeightInput: string | number,
    ): Result<WeightAdjustmentPreview, AppError> =>
      buildWeightAdjustmentPreview(order, actualWeightInput),
    [],
  );

  const actions = useCallback(
    (
      order: Pick<
        Order,
        "status" | "serviceTypeSnapshot" | "fulfillmentMethod" | "actualWeightKg"
      >,
      actor: Role,
    ): OrderAction[] => selectOrderActions(order, actor),
    [],
  );

  const recordWeight = useCallback(
    (input: RecordActualWeightInput): Result<WeightAdjustmentResult, AppError> =>
      orderService.recordActualWeight(input),
    [orderService],
  );

  const approve = useCallback(
    (input: AdjustmentDecisionInput): Result<AdjustmentApprovalResult, AppError> =>
      orderService.approveAdjustment(input),
    [orderService],
  );

  const reject = useCallback(
    (input: AdjustmentDecisionInput): Result<AdjustmentRejectionResult, AppError> =>
      orderService.rejectAdjustment(input),
    [orderService],
  );

  const payShortfall = useCallback(
    (orderId: string): Result<SimulatePaymentResult, AppError> =>
      paymentService.simulateTopUpPayment(orderId),
    [paymentService],
  );

  return { preview, actions, recordWeight, approve, reject, payShortfall };
}
