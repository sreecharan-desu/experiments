import { cn } from "@/lib/utils";

type UserAvatarProps = {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const SIZE = {
  sm: "h-8 w-8 text-[13px]",
  md: "h-11 w-11 text-[15px]",
  lg: "h-16 w-16 text-xl",
} as const;

export function UserAvatar({
  name,
  email,
  image,
  size = "sm",
  className,
}: UserAvatarProps) {
  const initial = (name?.trim() || email?.trim() || "?").charAt(0).toUpperCase();

  if (image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt=""
        referrerPolicy="no-referrer"
        className={cn(
          "rounded-full object-cover ring-1 ring-line",
          SIZE[size],
          className
        )}
      />
    );
  }

  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-ink font-semibold text-paper",
        SIZE[size],
        className
      )}
      aria-hidden
    >
      {initial}
    </span>
  );
}
