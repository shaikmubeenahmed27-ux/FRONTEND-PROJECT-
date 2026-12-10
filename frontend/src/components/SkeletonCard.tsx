export function SkeletonCard() {
  return (
    <div className="bg-white rounded-lg overflow-hidden border border-beige/80 shadow-card animate-pulse">
      <div className="aspect-[4/3] bg-beige/70" />
      <div className="p-5 space-y-3">
        <div className="h-3 w-24 bg-beige rounded" />
        <div className="h-5 w-3/4 bg-beige/90 rounded" />
        <div className="h-4 w-1/3 bg-beige rounded" />
        <div className="pt-2 flex gap-2">
          <div className="h-9 flex-1 bg-beige/80 rounded" />
          <div className="h-9 flex-1 bg-beige/60 rounded" />
        </div>
      </div>
    </div>
  );
}
