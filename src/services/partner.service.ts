import type { ZodError } from "zod";
import { PRICE_BANDS, type PriceBandId } from "@/lib/constants/catalog";
import { createError, type AppError } from "@/lib/errors";
import { err, ok, type Result } from "@/lib/result";
import {
  featuredLimitSchema,
  partnerFiltersSchema,
  partnerIdSchema,
} from "@/schemas/catalog";
import type {
  FulfillmentMethod,
  LaundryService,
  OperatingHours,
  Partner,
  ServiceType,
} from "@/types/entities";
import { createDefaultContainer, type ServiceContainer } from "./container";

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
  };
}
