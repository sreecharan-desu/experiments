import Link from "next/link";
import { UserAvatar } from "@/components/UserAvatar";
import { cn } from "@/lib/cn";
import { playerDisplayName } from "@/lib/displayName";
import { isProfileHandle, profilePath } from "@/lib/username";

export function PlayerLink({
  username,
  name,
  photoURL,
  showAvatar = false,
  avatarSize = "sm",
  className,
}: {
  username?: string | null;
  name?: string;
  photoURL?: string;
  showAvatar?: boolean;
  avatarSize?: "sm" | "md" | "lg";
  className?: string;
}) {
  const handle = username?.trim() ?? "";
  const label = playerDisplayName({ name, username: handle || "Player" });
  const href = isProfileHandle(handle) ? profilePath(handle) : null;
  const inner = (
    <>
      {showAvatar ? <UserAvatar name={label} photoURL={photoURL} size={avatarSize} /> : null}
      <span className="min-w-0 truncate">{label}</span>
    </>
  );

  if (!href) {
    return (
      <span className={cn("inline-flex min-w-0 items-center gap-2.5", className)}>{inner}</span>
    );
  }

  return (
    <Link
      href={href}
      className={cn(
        "inline-flex min-w-0 items-center gap-2.5 rounded-control hover:underline",
        className,
      )}
    >
      {inner}
    </Link>
  );
}
