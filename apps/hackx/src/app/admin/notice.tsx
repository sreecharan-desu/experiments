export function AdminNotice({ error, status }: { error?: string; status?: string }) {
  if (!error && !status) return null;
  return (
    <p
      role="status"
      className={`rounded-xl border px-3.5 py-2.5 text-sm ${
        error
          ? "border-error/30 bg-error/10 text-error"
          : "border-primary/[0.08] bg-card text-secondary"
      }`}
    >
      {error || status}
    </p>
  );
}
