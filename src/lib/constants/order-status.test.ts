import { describe, expect, it } from "vitest";
import {
  actionRequiresNote,
  canTransition,
  getAllowedTransitions,
  isTerminalStatus,
  ORDER_ACTIONS,
  STATUS_LABELS,
  STATUS_TONES,
  TERMINAL_STATUSES,
  type OrderActor,
} from "./order-status";
import {
  FULFILLMENT_METHODS,
  ORDER_STATUSES,
  SERVICE_TYPES,
  type FulfillmentMethod,
  type OrderStatus,
  type ServiceType,
} from "@/types/entities";

function expectedAllowed(
  from: OrderStatus,
  serviceType: ServiceType,
  fulfillmentMethod: FulfillmentMethod,
  actor: OrderActor,
): OrderStatus[] {
  const cancellable =
    actor === "customer" || actor === "admin" ? ["cancelled" as OrderStatus] : [];

  switch (from) {
    case "pending_partner_confirmation":
      return actor === "partner" ? ["confirmed", "rejected"] : cancellable;
    case "confirmed":
      return actor === "partner"
        ? [fulfillmentMethod === "pickup_delivery" ? "awaiting_pickup" : "awaiting_customer_dropoff"]
        : cancellable;
    case "awaiting_pickup":
      return actor === "partner" ? ["picked_up"] : cancellable;
    case "awaiting_customer_dropoff":
      return actor === "partner" ? ["received_at_partner"] : cancellable;
    case "picked_up":
      return actor === "partner" ? ["received_at_partner"] : [];
    case "received_at_partner":
      return actor === "partner"
        ? [
            "awaiting_customer_approval",
            serviceType === "iron_only" ? "ironing" : "washing",
          ]
        : [];
    case "awaiting_customer_approval":
      if (actor === "customer") {
        return [
          serviceType === "iron_only" ? "ironing" : "washing",
          "cancelled",
        ];
      }
      return actor === "admin" ? ["cancelled"] : [];
    case "washing":
      return actor === "partner"
        ? [serviceType === "wash_and_iron" ? "drying" : "ready"]
        : [];
    case "drying":
      return actor === "partner"
        ? [serviceType === "wash_and_iron" ? "ironing" : "ready"]
        : [];
    case "ironing":
      return actor === "partner" ? ["ready"] : [];
    case "ready":
      return actor === "partner"
        ? [fulfillmentMethod === "pickup_delivery" ? "out_for_delivery" : "awaiting_customer_pickup"]
        : [];
    case "out_for_delivery":
      return actor === "customer" || actor === "partner" ? ["completed"] : [];
    case "awaiting_customer_pickup":
      return actor === "partner" ? ["completed"] : [];
    default:
      return [];
  }
}

describe("order status table", () => {
  it("menerima semua transisi sah dan menolak sisanya", () => {
    const actors: OrderActor[] = ["customer", "partner", "admin", "system"];

    for (const from of ORDER_STATUSES) {
      for (const serviceType of SERVICE_TYPES) {
        for (const fulfillmentMethod of FULFILLMENT_METHODS) {
          for (const actor of actors) {
            const context = { serviceType, fulfillmentMethod, actor };
            const expected = expectedAllowed(from, serviceType, fulfillmentMethod, actor);

            expect(getAllowedTransitions(from, context)).toEqual(expected);

            for (const to of ORDER_STATUSES) {
              expect(canTransition(from, to, context)).toBe(expected.includes(to));
            }
          }
        }
      }
    }
  });

  it("status akhir tidak dapat berpindah", () => {
    for (const status of TERMINAL_STATUSES) {
      const context = {
        serviceType: "wash_and_iron" as const,
        fulfillmentMethod: "pickup_delivery" as const,
        actor: "admin" as const,
      };

      expect(isTerminalStatus(status)).toBe(true);
      expect(getAllowedTransitions(status, context)).toEqual([]);
    }
  });

  it("menyediakan label Bahasa Indonesia untuk semua status", () => {
    for (const status of ORDER_STATUSES) {
      expect(STATUS_LABELS[status].length).toBeGreaterThan(0);
      expect(STATUS_LABELS[status]).not.toMatch(/^[a-z_]+$/);
    }
  });

  it("memetakan warna badge untuk semua status", () => {
    for (const status of ORDER_STATUSES) {
      expect(STATUS_TONES[status]).toBeTruthy();
    }
  });

  it("menyediakan label aksi unik untuk setiap transisi yang mungkin", () => {
    const actors: OrderActor[] = ["customer", "partner", "admin", "system"];

    for (const action of ORDER_ACTIONS) {
      expect(action.label).not.toMatch(/^[a-z_]+$/);
      expect(action.actors.length).toBeGreaterThan(0);
    }

    for (const from of ORDER_STATUSES) {
      for (const serviceType of SERVICE_TYPES) {
        for (const fulfillmentMethod of FULFILLMENT_METHODS) {
          for (const actor of actors) {
            const allowed = getAllowedTransitions(from, {
              serviceType,
              fulfillmentMethod,
              actor,
            });

            for (const to of allowed) {
              const matches = ORDER_ACTIONS.filter(
                (action) =>
                  action.to === to && action.actors.includes(actor),
              );
              expect(matches.length).toBe(1);
            }
          }
        }
      }
    }
  });

  it("memisahkan aksi transisi dan aksi layanan penimbangan", () => {
    const serviceActions = ORDER_ACTIONS.filter(
      (action) => action.kind === "service",
    );

    expect(serviceActions.map((action) => action.type)).toEqual([
      "record_weight",
      "approve_adjustment_wash",
      "approve_adjustment_iron",
    ]);
    expect(ORDER_ACTIONS.every((action) => action.kind !== undefined)).toBe(true);
    expect(
      ORDER_ACTIONS.filter((action) => action.to === "awaiting_customer_approval"),
    ).toHaveLength(1);
  });

  it("mewajibkan alasan sesuai aturan status", () => {
    const cancel = ORDER_ACTIONS.find((action) => action.to === "cancelled");
    const reject = ORDER_ACTIONS.find((action) => action.to === "rejected");

    expect(cancel && actionRequiresNote(cancel, "customer")).toBe(false);
    expect(cancel && actionRequiresNote(cancel, "admin")).toBe(true);
    expect(reject && actionRequiresNote(reject, "partner")).toBe(true);
  });
});
