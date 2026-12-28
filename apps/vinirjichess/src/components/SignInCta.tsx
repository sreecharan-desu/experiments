"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { safeNextPath } from "@/lib/safeNext";

export function SignInCta({
  next,
  className,
}: {
  next?: string;
  className?: string;
}) {
  const pathname = usePathname();
  const target = safeNextPath(next ?? pathname);
  const q = target && target !== "/" ? `?next=${encodeURIComponent(target)}` : "";

  return (
    <div className={cn("flex justify-center", className)}>
      <Button asChild>
        <Link href={`/login${q}`}>Sign in</Link>
      </Button>
    </div>
  );
}
