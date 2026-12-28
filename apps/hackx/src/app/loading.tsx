export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 sm:py-24" aria-busy="true">
      <span className="sr-only">Loading</span>
      <div className="h-10 w-48 rounded-lg bg-primary/[0.06]" />
      <div className="mt-4 h-4 w-full max-w-md rounded-md bg-primary/[0.06]" />
      <div className="mt-2 h-4 w-2/3 max-w-sm rounded-md bg-primary/[0.06]" />
    </div>
  );
}
