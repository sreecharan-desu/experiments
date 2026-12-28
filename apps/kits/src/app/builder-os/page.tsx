import { Suspense } from "react";
import { LibraryViewer } from "@/components/library/library-viewer";

export default function BuilderOsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-0 flex-1 items-center justify-center text-muted">
          Loading Builder OS…
        </div>
      }
    >
      <LibraryViewer />
    </Suspense>
  );
}
