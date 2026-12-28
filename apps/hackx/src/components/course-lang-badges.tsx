export function CourseLangBadges({ languages }: { languages: string[] }) {
  if (languages.length === 0) return null;
  return (
    <ul className="mt-3 flex flex-wrap gap-1.5">
      {languages.map((language) => {
        const tinglish = language === "Tinglish";
        return (
          <li
            key={language}
            title={tinglish ? "Telugu + English" : undefined}
            className={
              tinglish
                ? "inline-flex h-6 items-center rounded-full bg-accent px-2 text-[11px] font-medium tracking-wide text-white"
                : "inline-flex h-6 items-center rounded-full px-2 text-[11px] font-medium tracking-wide text-secondary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.16)]"
            }
          >
            {language}
          </li>
        );
      })}
    </ul>
  );
}
