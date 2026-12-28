function Bone({ className }: { className?: string }) {
  return <div className={`animate-pulse bg-primary/[0.08] ${className ?? ""}`} />;
}

export function AdminPageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading</span>
      <Bone className="h-10 w-52 rounded-lg sm:h-12 sm:w-64" />
      <Bone className="mt-3 h-4 w-full max-w-md rounded-md" />
      <Bone className="mt-2 h-4 w-2/3 max-w-sm rounded-md" />

      <div className="mt-8 space-y-4">
        <Bone className="h-14 w-full rounded-2xl" />
        <div className="flex gap-2">
          <Bone className="h-8 w-24 rounded-full" />
          <Bone className="h-8 w-28 rounded-full" />
          <Bone className="h-8 w-32 rounded-full" />
        </div>
        <div className="flex gap-2">
          <Bone className="h-11 min-w-0 flex-1 rounded-lg" />
          <Bone className="h-11 w-24 rounded-full" />
        </div>
        <div className="overflow-hidden rounded-2xl border border-primary/[0.06] bg-card">
          {Array.from({ length: 6 }, (_, index) => (
            <div
              key={index}
              className="flex items-center gap-4 border-t border-primary/5 px-4 py-4 first:border-t-0 sm:px-5"
            >
              <Bone className="hidden aspect-video w-36 shrink-0 rounded-xl sm:block" />
              <div className="min-w-0 flex-1 space-y-2">
                <Bone className="h-4 w-2/5 rounded-md" />
                <Bone className="h-3 w-1/3 rounded-md" />
              </div>
              <Bone className="hidden h-9 w-16 rounded-full sm:block" />
              <Bone className="hidden h-9 w-16 rounded-full sm:block" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminShellSkeleton() {
  return (
    <>
      <header className="h-16 shrink-0 border-b border-primary/[0.06]">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-3 px-4 sm:px-6">
          <Bone className="h-6 w-24 rounded-md" />
          <div className="mx-auto hidden h-9 items-center gap-1 rounded-full border border-primary/[0.08] p-1 lg:flex">
            <Bone className="h-7 w-20 rounded-full" />
            <Bone className="h-7 w-16 rounded-full" />
            <Bone className="h-7 w-16 rounded-full" />
            <Bone className="h-7 w-20 rounded-full" />
            <Bone className="h-7 w-16 rounded-full" />
            <Bone className="h-7 w-16 rounded-full" />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Bone className="hidden h-9 w-20 rounded-full sm:block" />
            <Bone className="size-9 rounded-full" />
            <Bone className="size-9 rounded-full" />
          </div>
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-8 sm:px-6 sm:py-10">
        <AdminPageSkeleton />
      </div>
    </>
  );
}
