
export default function Loading() {
  return (
    <main className="min-h-screen bg-[#191919] pt-32 pb-12 lg:pb-24 px-6 sm:px-12">
      <div className="max-w-7xl mx-auto grid lg:grid-cols-[300px_1fr] gap-12 lg:gap-24">
        {/* Left Column Skeleton */}
        <div className="space-y-8">
          <div className="h-10 w-48 bg-[#2f2f2f] animate-pulse rounded-md" />
          <div className="h-4 w-64 bg-[#202020] animate-pulse rounded-md" />
          <div className="h-32 w-full bg-[#202020] animate-pulse rounded-md" />
        </div>

        {/* Right Column (Blog List) Skeleton */}
        <div className="space-y-12">
          <div className="flex items-center gap-2 mb-8">
            <div className="h-4 w-4 bg-[#2f2f2f] animate-pulse rounded-full" />
            <div className="h-4 w-24 bg-[#202020] animate-pulse rounded-md" />
          </div>

          {[1, 2, 3].map((i) => (
            <div key={i} className="group cursor-pointer block space-y-3 bg-[#202020] border border-[#2f2f2f] rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="h-6 w-3/4 bg-[#2f2f2f] animate-pulse rounded-md" />
                <div className="h-4 w-20 bg-[#2f2f2f] animate-pulse rounded-md" />
              </div>
              <div className="h-4 w-full bg-[#2f2f2f] animate-pulse rounded-md" />
              <div className="h-4 w-2/3 bg-[#2f2f2f] animate-pulse rounded-md" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
