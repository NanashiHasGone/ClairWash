import type { ZodError } from "zod";
import { canManagePartner, requirePartner } from "@/lib/auth/permissions";
import { PRICE_BANDS, type PriceBandId } from "@/lib/constants/catalog";
import { isTerminalStatus } from "@/lib/constants/order-status";
import { createError, type AppError } from "@/lib/errors";
import { err, ok, type Result } from "@/lib/result";
import { nowIso } from "@/lib/utils/date";
import { createId } from "@/lib/utils/id";
import {
  featuredLimitSchema,
  partnerFiltersSchema,
  partnerIdSchema,
} from "@/schemas/catalog";
import { partnerProfileInputSchema, type PartnerProfileInput } from "@/schemas/partner";
import { serviceIdSchema, serviceInputSchema, type ServiceInput } from "@/schemas/service";
import type {
  FulfillmentMethod,
  LaundryService,
  OperatingHours,
  Partner,
  ServiceType,
  User,
} from "@/types/entities";
import { createDefaultContainer, type ServiceContainer } from "./container";
import {
  summarizePartnerEarnings,
  type PartnerEarningsSummary,
} from "./pricing.service";

export interface PartnerSummary {
  id: string;
  businessName: string;
  description: string;
  area: string;
  imageUrl: string;
  ratingDummy: number;
  isOpen: boolean;
  operatingHours: OperatingHours;
  startingPricePerKg: number;
  longestEstimatedHours: number;
  fulfillmentMethods: FulfillmentMethod[];
  serviceTypes: ServiceType[];
}

export interface PartnerDetail {
  partner: Partner;
  services: LaundryService[];
}

export interface PartnerFilterOptions {
  areas: string[];
}

export interface PartnerDashboardStats {
  newOrders: number;
  activeOrders: number;
  completedOrders: number;
  grossTotal: number;
  estimatedNet: number;
}

export interface PartnerFilters {
  search?: string;
  area?: string;
  serviceType?: ServiceType;
  priceBand?: PriceBandId;
  fulfillmentMethod?: FulfillmentMethod;
}

export interface PartnerService {
  list(filters?: PartnerFilters): Result<PartnerSummary[]>;
  getDetail(partnerId: string): Result<PartnerDetail | null>;
  getFeatured(limit?: number): Result<PartnerSummary[]>;
  getFilterOptions(): Result<PartnerFilterOptions>;
  getForOwner(actorUserId: string): Result<Partner | null>;
  listServicesForOwner(actorUserId: string): Result<LaundryService[]>;
  getDashboardStats(actorUserId: string): Result<PartnerDashboardStats>;
  getEarningsForOwner(actorUserId: string): Result<PartnerEarningsSummary>;
  updateProfile(
    actorUserId: string,
    input: PartnerProfileInput,
    now?: Date,
  ): Result<Partner>;
  createService(actorUserId: string, input: ServiceInput): Result<LaundryService>;
  updateService(
    actorUserId: string,
    serviceId: string,
    input: ServiceInput,
  ): Result<LaundryService>;
  setServiceActive(
    actorUserId: string,
    serviceId: string,
    isActive: boolean,
  ): Result<LaundryService>;
}

function validationError(error: ZodError): AppError {
  return createError(
    "VALIDATION_FAILED",
    error.issues[0]?.message ?? "Filter tidak valid.",
  );
}

function compareNames(a: string, b: string): number {
  return a.localeCompare(b, "id");
}

export function createPartnerService(
  container: ServiceContainer = createDefaultContainer(),
): PartnerService {
  const partnerRepository = container.repositories.partners;
  const serviceRepository = container.repositories.services;
  const userRepository = container.repositories.users;
  const orderRepository = container.repositories.orders;

  function resolveOwnedPartner(
    actorUserId: string,
  ): Result<{ user: User; partner: Partner }> {
    const userId = actorUserId.trim();

    if (!userId) {
      return err(createError("FORBIDDEN", "Akun mitra tidak ditemukan."));
    }

    const userResult = userRepository.getById(userId);

    if (!userResult.ok) {
      return err(userResult.error);
    }

    const user = userResult.value;

    if (!requirePartner(user)) {
      return err(createError("FORBIDDEN"));
    }

    const partnersResult = partnerRepository.getAll();

    if (!partnersResult.ok) {
      return err(partnersResult.error);
    }

    const partner = partnersResult.value.find(
      (item) => item.ownerId === userId,
    );

    if (!user || !partner || !canManagePartner(user, partner)) {
      return err(createError("FORBIDDEN"));
    }

    return ok({ user, partner });
  }

  function buildSummaries(): Result<PartnerSummary[]> {
    const partnersResult = partnerRepository.getAll();

    if (!partnersResult.ok) {
      return err(partnersResult.error);
    }

    const servicesResult = serviceRepository.getAll();

    if (!servicesResult.ok) {
      return err(servicesResult.error);
    }

    const activeServices = servicesResult.value.filter((item) => item.isActive);
    const summaries: PartnerSummary[] = [];

    for (const partner of partnersResult.value) {
      if (!partner.isActive) {
        continue;
      }

      const ownServices = activeServices.filter(
        (item) => item.partnerId === partner.id,
      );

      // A partner without an active service cannot be ordered from the catalog.
      if (ownServices.length === 0) {
        continue;
      }

      summaries.push({
        id: partner.id,
        businessName: partner.businessName,
        description: partner.description,
        area: partner.area,
        imageUrl: partner.imageUrl,
        ratingDummy: partner.ratingDummy,
        isOpen: partner.isOpen,
        operatingHours: partner.operatingHours,
        startingPricePerKg: Math.min(
          ...ownServices.map((item) => item.pricePerKg),
        ),
        longestEstimatedHours: Math.max(
          ...ownServices.map((item) => item.estimatedHours),
        ),
        fulfillmentMethods: [
          ...(partner.pickupDeliveryAvailable
            ? (["pickup_delivery"] as const)
            : []),
          ...(partner.dropoffPickupAvailable
            ? (["dropoff_pickup"] as const)
            : []),
        ],
        serviceTypes: Array.from(new Set(ownServices.map((item) => item.type))),
      });
    }

    summaries.sort(
      (a, b) =>
        b.ratingDummy - a.ratingDummy ||
        compareNames(a.businessName, b.businessName),
    );

    return ok(summaries);
  }

  interface AppliedFilters {
    search: string;
    area: string;
    serviceType?: ServiceType;
    priceBand?: PriceBandId;
    fulfillmentMethod?: FulfillmentMethod;
  }

  function matchesFilters(
    summary: PartnerSummary,
    filters: AppliedFilters,
  ): boolean {
    if (
      filters.search &&
      !summary.businessName.toLocaleLowerCase("id").includes(filters.search.toLocaleLowerCase("id"))
    ) {
      return false;
    }

    if (filters.area && summary.area !== filters.area) {
      return false;
    }

    if (
      filters.serviceType &&
      !summary.serviceTypes.includes(filters.serviceType)
    ) {
      return false;
    }

    if (filters.priceBand) {
      const band = PRICE_BANDS.find((item) => item.id === filters.priceBand);

      if (
        !band ||
        summary.startingPricePerKg < band.min ||
        summary.startingPricePerKg > band.max
      ) {
        return false;
      }
    }

    if (
      filters.fulfillmentMethod &&
      !summary.fulfillmentMethods.includes(filters.fulfillmentMethod)
    ) {
      return false;
    }

    return true;
  }

  return {
    list(filters: PartnerFilters = {}): Result<PartnerSummary[]> {
      const parsed = partnerFiltersSchema.safeParse(filters);

      if (!parsed.success) {
        return err(validationError(parsed.error));
      }

      const summariesResult = buildSummaries();

      if (!summariesResult.ok) {
        return err(summariesResult.error);
      }

      const query = {
        search: parsed.data.search ?? "",
        area: parsed.data.area ?? "",
        serviceType: parsed.data.serviceType,
        priceBand: parsed.data.priceBand,
        fulfillmentMethod: parsed.data.fulfillmentMethod,
      };

      return ok(summariesResult.value.filter((item) => matchesFilters(item, query)));
    },

    getDetail(partnerId: string): Result<PartnerDetail | null> {
      const parsedId = partnerIdSchema.safeParse(partnerId);

      if (!parsedId.success) {
        return err(validationError(parsedId.error));
      }

      const partnerResult = partnerRepository.getById(parsedId.data);

      if (!partnerResult.ok) {
        return err(partnerResult.error);
      }

      const partner = partnerResult.value;

      if (!partner || !partner.isActive) {
        return ok(null);
      }

      const servicesResult = serviceRepository.getAll();

      if (!servicesResult.ok) {
        return err(servicesResult.error);
      }

      const services = servicesResult.value
        .filter(
          (item) => item.partnerId === partner.id && item.isActive,
        )
        .sort((a, b) => a.pricePerKg - b.pricePerKg || compareNames(a.name, b.name));

      return ok({ partner, services });
    },

    getFeatured(limit = 3): Result<PartnerSummary[]> {
      const parsedLimit = featuredLimitSchema.safeParse(limit);

      if (!parsedLimit.success) {
        return err(validationError(parsedLimit.error));
      }

      const summariesResult = buildSummaries();

      if (!summariesResult.ok) {
        return err(summariesResult.error);
      }

      return ok(summariesResult.value.slice(0, parsedLimit.data));
    },

    getFilterOptions(): Result<PartnerFilterOptions> {
      const partnersResult = partnerRepository.getAll();

      if (!partnersResult.ok) {
        return err(partnersResult.error);
      }

      const areas = Array.from(
        new Set(
          partnersResult.value
            .filter((item) => item.isActive)
            .flatMap((item) => [item.area, ...item.serviceAreas]),
        ),
      )
        .filter((item) => item.trim().length > 0)
        .sort(compareNames);

      return ok({ areas });
    },

    getForOwner(actorUserId: string): Result<Partner | null> {
      const owned = resolveOwnedPartner(actorUserId);

      if (!owned.ok) {
        return err(owned.error);
      }

      return ok(owned.value.partner);
    },

    listServicesForOwner(actorUserId: string): Result<LaundryService[]> {
      const owned = resolveOwnedPartner(actorUserId);

      if (!owned.ok) {
        return err(owned.error);
      }

      const servicesResult = serviceRepository.getAll();

      if (!servicesResult.ok) {
        return err(servicesResult.error);
      }

      return ok(
        servicesResult.value
          .filter((item) => item.partnerId === owned.value.partner.id)
          .sort((a, b) => a.pricePerKg - b.pricePerKg || compareNames(a.name, b.name)),
      );
    },

    getDashboardStats(actorUserId: string): Result<PartnerDashboardStats> {
      const owned = resolveOwnedPartner(actorUserId);

      if (!owned.ok) {
        return err(owned.error);
      }

      const ordersResult = orderRepository.getAll();

      if (!ordersResult.ok) {
        return err(ordersResult.error);
      }

      const orders = ordersResult.value.filter(
        (item) => item.partnerId === owned.value.partner.id,
      );
      const earnings = summarizePartnerEarnings(orders);

      return ok({
        newOrders: orders.filter(
          (item) => item.status === "pending_partner_confirmation",
        ).length,
        activeOrders: orders.filter((item) => !isTerminalStatus(item.status)).length,
        completedOrders: earnings.completedCount,
        grossTotal: earnings.grossTotal,
        estimatedNet: earnings.netTotal,
      });
    },

    getEarningsForOwner(actorUserId: string): Result<PartnerEarningsSummary> {
      const owned = resolveOwnedPartner(actorUserId);

      if (!owned.ok) {
        return err(owned.error);
      }

      const ordersResult = orderRepository.getAll();

      if (!ordersResult.ok) {
        return err(ordersResult.error);
      }

      return ok(
        summarizePartnerEarnings(
          ordersResult.value.filter(
            (item) => item.partnerId === owned.value.partner.id,
          ),
        ),
      );
    },

    updateProfile(
      actorUserId: string,
      input: PartnerProfileInput,
      now: Date = new Date(),
    ): Result<Partner> {
      const owned = resolveOwnedPartner(actorUserId);

      if (!owned.ok) {
        return err(owned.error);
      }

      const parsed = partnerProfileInputSchema.safeParse(input);

      if (!parsed.success) {
        return err(validationError(parsed.error));
      }

      const updated: Partner = {
        ...owned.value.partner,
        businessName: parsed.data.businessName,
        description: parsed.data.description,
        address: parsed.data.address,
        area: parsed.data.area,
        serviceAreas: parsed.data.serviceAreas,
        phone: parsed.data.phone,
        operatingHours: parsed.data.operatingHours,
        minimumWeight: parsed.data.minimumWeight,
        deliveryFee: parsed.data.deliveryFee,
        pickupDeliveryAvailable: parsed.data.pickupDeliveryAvailable,
        dropoffPickupAvailable: parsed.data.dropoffPickupAvailable,
        isOpen: parsed.data.isOpen,
        imageUrl: parsed.data.imageUrl,
        updatedAt: nowIso(now),
      };
      const result = partnerRepository.update(updated);

      return result.ok ? ok(result.value) : err(result.error);
    },

    createService(actorUserId: string, input: ServiceInput): Result<LaundryService> {
      const owned = resolveOwnedPartner(actorUserId);

      if (!owned.ok) {
        return err(owned.error);
      }

      const parsed = serviceInputSchema.safeParse(input);

      if (!parsed.success) {
        return err(validationError(parsed.error));
      }

      const service: LaundryService = {
        id: createId("svc_"),
        partnerId: owned.value.partner.id,
        ...parsed.data,
      };
      const result = serviceRepository.create(service);

      return result.ok ? ok(result.value) : err(result.error);
    },

    updateService(
      actorUserId: string,
      serviceId: string,
      input: ServiceInput,
    ): Result<LaundryService> {
      const owned = resolveOwnedPartner(actorUserId);

      if (!owned.ok) {
        return err(owned.error);
      }

      const parsedId = serviceIdSchema.safeParse(serviceId);

      if (!parsedId.success) {
        return err(validationError(parsedId.error));
      }

      const existingResult = serviceRepository.getById(parsedId.data);

      if (!existingResult.ok) {
        return err(existingResult.error);
      }

      const existing = existingResult.value;

      if (!existing || existing.partnerId !== owned.value.partner.id) {
        return err(createError("NOT_FOUND", "Layanan tidak ditemukan."));
      }

      const parsed = serviceInputSchema.safeParse(input);

      if (!parsed.success) {
        return err(validationError(parsed.error));
      }

      const result = serviceRepository.update({
        ...existing,
        ...parsed.data,
      });

      return result.ok ? ok(result.value) : err(result.error);
    },

    setServiceActive(
      actorUserId: string,
      serviceId: string,
      isActive: boolean,
    ): Result<LaundryService> {
      const owned = resolveOwnedPartner(actorUserId);

      if (!owned.ok) {
        return err(owned.error);
      }

      const parsedId = serviceIdSchema.safeParse(serviceId);

      if (!parsedId.success) {
        return err(validationError(parsedId.error));
      }

      const existingResult = serviceRepository.getById(parsedId.data);

      if (!existingResult.ok) {
        return err(existingResult.error);
      }

      const existing = existingResult.value;

      if (!existing || existing.partnerId !== owned.value.partner.id) {
        return err(createError("NOT_FOUND", "Layanan tidak ditemukan."));
      }

      const result = serviceRepository.update({ ...existing, isActive });

      return result.ok ? ok(result.value) : err(result.error);
    },
  };
}
