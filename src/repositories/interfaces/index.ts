import type {
  Address,
  AppMeta,
  Credentials,
  LaundryService,
  Notification,
  Order,
  OrderAdjustment,
  OrderStatusHistory,
  Partner,
  Payment,
  PlatformSettings,
  User,
} from "@/types/entities";
import type { CrudRepository } from "./crud.repository";

export type UserRepository = CrudRepository<User>;
export type CredentialsRepository = CrudRepository<Credentials>;
export type PartnerRepository = CrudRepository<Partner>;
export type ServiceRepository = CrudRepository<LaundryService>;
export type AddressRepository = CrudRepository<Address>;
export type OrderRepository = CrudRepository<Order>;
export type OrderHistoryRepository = CrudRepository<OrderStatusHistory>;
export type OrderAdjustmentRepository = CrudRepository<OrderAdjustment>;
export type PaymentRepository = CrudRepository<Payment>;
export type NotificationRepository = CrudRepository<Notification>;
export type SettingsRepository = CrudRepository<PlatformSettings>;
export type MetaRepository = CrudRepository<AppMeta>;

export interface Repositories {
  users: UserRepository;
  credentials: CredentialsRepository;
  partners: PartnerRepository;
  services: ServiceRepository;
  addresses: AddressRepository;
  orders: OrderRepository;
  orderHistory: OrderHistoryRepository;
  orderAdjustments: OrderAdjustmentRepository;
  payments: PaymentRepository;
  notifications: NotificationRepository;
  settings: SettingsRepository;
  meta: MetaRepository;
}
