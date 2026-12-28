
export default function Loading() {
  return (
    <main className="min-h-screen bg-[#191919] pb-28">
      {/* Cover Image Skeleton */}
      <div className="w-full h-[30vh] md:h-[40vh] bg-[#202020] animate-pulse relative">
        <div className="absolute top-6 left-6 md:left-12 z-20">
          <div className="w-12 h-12 rounded-full bg-[#2f2f2f]/50 backdrop-blur-md" />
        </div>
      </div>

      <article className="max-w-3xl mx-auto px-6 sm:px-12 relative pt-12">
        {/* Header Skeleton */}
        <header className="mb-10 pb-8 space-y-4">
          <div className="h-12 w-full md:w-3/4 bg-[#202020] animate-pulse rounded-md" />
          <div className="h-12 w-2/3 md:w-1/2 bg-[#202020] animate-pulse rounded-md" />
        </header>

        {/* Content Skeleton */}
        <div className="space-y-6">
          <div className="h-4 w-full bg-[#202020] animate-pulse rounded-md" />
          <div className="h-4 w-full bg-[#202020] animate-pulse rounded-md" />
          <div className="h-4 w-5/6 bg-[#202020] animate-pulse rounded-md" />
          <div className="h-32 w-full bg-[#2f2f2f] animate-pulse rounded-md my-8" />
          <div className="h-4 w-full bg-[#202020] animate-pulse rounded-md" />
          <div className="h-4 w-4/5 bg-[#202020] animate-pulse rounded-md" />
        </div>
      </article>
    </main>
  );
}
