"use client";

import { useMemo, useState } from "react";
import { Inbox, Search } from "lucide-react";
import { PartnerOrderCard } from "@/components/partner/partner-order-card";
import { EmptyState, QueryErrorState } from "@/components/ui/empty-state";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { usePartnerOrders } from "@/hooks/use-partner-orders";
import { useSession } from "@/hooks/use-session";
import {
  PARTNER_ORDER_GROUPS,
  countPartnerOrdersByGroup,
  groupPartnerOrders,
  type PartnerOrderGroupId,
} from "@/lib/utils/partner-order-groups";

interface PartnerOrderListProps {
  groups?: readonly PartnerOrderGroupId[];
  defaultGroup?: PartnerOrderGroupId;
  emptyDescription?: string;
}

export function PartnerOrderList({
  groups = PARTNER_ORDER_GROUPS.map((group) => group.id),
  defaultGroup = "new",
  emptyDescription = "Pesanan yang masuk akan muncul di halaman ini.",
}: PartnerOrderListProps) {
  const { user, isReady } = useSession();
  const { data, isLoading, error, retry } = usePartnerOrders(user?.id ?? null);
  const [group, setGroup] = useState<PartnerOrderGroupId>(defaultGroup);
  const [search, setSearch] = useState("");

  const visibleGroups = useMemo(
    () => PARTNER_ORDER_GROUPS.filter((item) => groups.includes(item.id)),
    [groups],
  );
  const orders = useMemo(() => data ?? [], [data]);
  const grouped = useMemo(() => groupPartnerOrders(orders), [orders]);
  const counts = useMemo(() => countPartnerOrdersByGroup(orders), [orders]);
  const keyword = search.trim().toLowerCase();
  const visibleOrders = useMemo(
    () =>
      grouped[group].filter((order) =>
        [
          order.orderCode,
          order.customerNameSnapshot,
          order.serviceNameSnapshot,
        ].some((value) => value.toLowerCase().includes(keyword)),
      ),
    [group, grouped, keyword],
  );

  if (!isReady || isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2" role="status">
        <span className="sr-only">Memuat pesanan...</span>
        {[0, 1, 2, 3].map((item) => (
          <LoadingSkeleton key={item} className="h-64 rounded-card" />
        ))}
      </div>
    );
  }

  if (error) {
    return <QueryErrorState message={error} onRetry={retry} />;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {visibleGroups.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setGroup(item.id)}
              aria-pressed={group === item.id}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                group === item.id
                  ? "bg-primary-600 text-white"
                  : "bg-primary-50 text-primary-700 hover:bg-primary-50/70"
              }`}
            >
              {item.label} ({counts[item.id]})
            </button>
          ))}
        </div>
        <label className="relative block w-full sm:w-64">
          <span className="sr-only">Cari pesanan</span>
          <Search
            aria-hidden="true"
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-body"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari kode atau nama"
            className="min-h-11 w-full rounded-control border border-line-200 bg-white pl-9 pr-3 text-sm text-navy-900 outline-none focus-visible:border-primary-600"
          />
        </label>
      </div>

      {visibleOrders.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={keyword ? "Pesanan tidak ditemukan" : "Belum ada pesanan"}
          description={
            keyword
              ? "Coba kata kunci lain atau pilih kategori berbeda."
              : emptyDescription
          }
        />
      ) : (
        <div className="grid items-start gap-4 sm:grid-cols-2">
          {visibleOrders.map((order) => (
            <PartnerOrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </div>
  );
}
