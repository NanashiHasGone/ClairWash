import { z } from "zod";
import { PRICE_BAND_IDS } from "@/lib/constants/catalog";
import { FULFILLMENT_METHODS, SERVICE_TYPES } from "@/types/entities";

export const partnerFiltersSchema = z.object({
  search: z.string().trim().max(100).optional(),
  area: z.string().trim().max(100).optional(),
  serviceType: z.enum(SERVICE_TYPES).optional(),
  priceBand: z.enum(PRICE_BAND_IDS).optional(),
  fulfillmentMethod: z.enum(FULFILLMENT_METHODS).optional(),
});

export const partnerIdSchema = z.string().trim().min(1).max(120);

export const featuredLimitSchema = z.number().int().min(1).max(12);
