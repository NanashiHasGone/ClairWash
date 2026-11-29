export function LoadingSkeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-control bg-line-200/70 ${className}`.trim()}
    />
  );
}

export function PartnerCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-card border border-line-200 bg-white" role="status">
      <span className="sr-only">Memuat mitra...</span>
      <LoadingSkeleton className="aspect-video w-full rounded-none" />
      <div className="space-y-3 p-5">
        <LoadingSkeleton className="h-5 w-2/3" />
        <LoadingSkeleton className="h-4 w-1/3" />
        <LoadingSkeleton className="h-4 w-1/2" />
        <LoadingSkeleton className="h-10 w-full" />
      </div>
    </div>
  );
}
