export const STORAGE_NAMESPACE = "ClairWash";

export const STORAGE_KEYS = {
  users: "ClairWash:users",
  credentials: "ClairWash:credentials",
  partners: "ClairWash:partners",
  services: "ClairWash:services",
  addresses: "ClairWash:addresses",
  orders: "ClairWash:orders",
  orderHistory: "ClairWash:order-history",
  orderAdjustments: "ClairWash:order-adjustments",
  payments: "ClairWash:payments",
  notifications: "ClairWash:notifications",
  settings: "ClairWash:settings",
  meta: "ClairWash:meta",
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

export const SESSION_KEY = "ClairWash:session";

export function isClairWashKey(key: string): boolean {
  return key.startsWith(`${STORAGE_NAMESPACE}:`);
}
