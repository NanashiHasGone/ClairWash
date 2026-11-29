import type { Role } from "@/types/entities";

export const DEMO_ACCOUNT_KEYS = [
  "customer",
  "customer2",
  "customer3",
  "partner-a",
  "partner-b",
  "partner-c",
  "admin",
] as const;

export type DemoAccountKey = (typeof DEMO_ACCOUNT_KEYS)[number];

export interface DemoAccount {
  key: DemoAccountKey;
  label: string;
  fullName: string;
  email: string;
  phone: string;
  role: Role;
}

export const DEMO_ACCOUNTS: readonly DemoAccount[] = [
  {
    key: "customer",
    label: "Pelanggan",
    fullName: "Rani Pratiwi",
    email: "customer@clairwash.demo",
    phone: "0812-0000-0001",
    role: "customer",
  },
  {
    key: "customer2",
    label: "Pelanggan 2",
    fullName: "Dimas Saputra",
    email: "customer2@clairwash.demo",
    phone: "0812-0000-0002",
    role: "customer",
  },
  {
    key: "customer3",
    label: "Pelanggan 3",
    fullName: "Siti Maharani",
    email: "customer3@clairwash.demo",
    phone: "0812-0000-0003",
    role: "customer",
  },
  {
    key: "partner-a",
    label: "Mitra A",
    fullName: "Rizky Ananda",
    email: "partner-a@clairwash.demo",
    phone: "0812-0000-0004",
    role: "partner",
  },
  {
    key: "partner-b",
    label: "Mitra B",
    fullName: "Nadia Kusuma",
    email: "partner-b@clairwash.demo",
    phone: "0812-0000-0005",
    role: "partner",
  },
  {
    key: "partner-c",
    label: "Mitra C",
    fullName: "Farhan Maulana",
    email: "partner-c@clairwash.demo",
    phone: "0812-0000-0006",
    role: "partner",
  },
  {
    key: "admin",
    label: "Administrator",
    fullName: "Admin ClairWash",
    email: "admin@clairwash.demo",
    phone: "0812-0000-0007",
    role: "admin",
  },
];

export function getDemoAccount(key: DemoAccountKey): DemoAccount {
  const account = DEMO_ACCOUNTS.find((item) => item.key === key);

  if (!account) {
    throw new Error(`Demo account ${key} is missing.`);
  }

  return account;
}

export const QUICK_LOGIN_KEYS = [
  "customer",
  "partner-a",
  "partner-b",
  "partner-c",
  "admin",
] as const satisfies readonly DemoAccountKey[];
