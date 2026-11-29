import type { Order, Partner, Role, User } from "@/types/entities";

function hasRole(user: User | null, role: Role): boolean {
  return user !== null && user.status === "active" && user.role === role;
}

export function requireCustomer(user: User | null): boolean {
  return hasRole(user, "customer");
}

export function requirePartner(user: User | null): boolean {
  return hasRole(user, "partner");
}

export function requireAdmin(user: User | null): boolean {
  return hasRole(user, "admin");
}

export function canAccessRole(
  user: User | null,
  roles: Role | readonly Role[],
): boolean {
  const allowed = Array.isArray(roles) ? roles : [roles];
  return allowed.some((role) => hasRole(user, role));
}

export function canManagePartner(
  user: User | null,
  partner: Partner | null,
): boolean {
  return (
    partner !== null &&
    requirePartner(user) &&
    user !== null &&
    user.id === partner.ownerId
  );
}

export function canAccessOrder(
  user: User | null,
  order: Order,
  partnerOwnerId?: string,
): boolean {
  if (user === null || user.status !== "active") {
    return false;
  }

  if (user.role === "admin") {
    return true;
  }

  if (user.role === "customer") {
    return user.id === order.customerId;
  }

  if (user.role === "partner") {
    return partnerOwnerId !== undefined && user.id === partnerOwnerId;
  }

  return false;
}
