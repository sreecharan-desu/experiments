"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, User, X } from "lucide-react";
import {
  countFilledVariables,
  VARIABLE_FIELDS,
  type VariableKey,
  type VariableMap,
} from "@/lib/variables";

type VariablesPanelProps = {
  open: boolean;
  onClose: () => void;
  profile: VariableMap;
  onSave: (profile: VariableMap) => void;
  syncing?: boolean;
};

const FIELD_GROUPS: { title: string; keys: VariableKey[] }[] = [
  {
    title: "Profile",
    keys: [
      "your_name",
      "your_email",
      "your_handle",
      "portfolio_link",
      "your_service",
      "your_niche",
    ],
  },
  {
    title: "Payments",
    keys: [
      "your_upi",
      "bank_name",
      "bank_account",
      "bank_ifsc",
      "payment_link",
      "payment_terms",
    ],
  },
];

export function VariablesPanel({
  open,
  onClose,
  profile,
  onSave,
  syncing,
}: VariablesPanelProps) {
  const [draft, setDraft] = useState<VariableMap>(profile);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (open) setDraft(profile);
  }, [open, profile]);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const handleSave = () => {
    onSave(draft);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const filled = countFilledVariables(draft);
  const progress = Math.round((filled / VARIABLE_FIELDS.length) * 100);

  if (!open) return null;

  const fieldsByKey = new Map(VARIABLE_FIELDS.map((field) => [field.key, field]));

  return (
    <>
      <button
        type="button"
        className="variables-panel-backdrop"
        onClick={onClose}
        aria-label="Close panel"
      />
      <aside className="variables-panel" role="dialog" aria-modal="true" aria-labelledby="variables-panel-title">
        <div className="variables-panel-header">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-surface text-ink-soft">
                <User className="h-3.5 w-3.5" strokeWidth={2} />
              </span>
              <div className="min-w-0">
                <h2 id="variables-panel-title" className="text-[15px] font-bold tracking-tight text-ink">
                  Your details
                </h2>
                <p className="text-[11px] text-muted-2">
                  {filled} of {VARIABLE_FIELDS.length} fields set
                </p>
              </div>
            </div>
            <p className="mt-3 text-[12px] leading-relaxed text-muted">
              Fill once — applied across every template. You can also click
              highlighted fields inline in a doc.
            </p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface">
              <div
                className="h-full rounded-full bg-razorpay transition-[width] duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="variables-panel-close"
            aria-label="Close"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        <div className="variables-panel-body">
          {FIELD_GROUPS.map((group) => (
            <section key={group.title} className="variables-panel-section">
              <h3 className="variables-panel-section-title">{group.title}</h3>
              <div className="space-y-3.5">
                {group.keys.map((key) => {
                  const field = fieldsByKey.get(key);
                  if (!field) return null;

                  return (
                    <div key={field.key}>
                      <label
                        htmlFor={`var-${field.key}`}
                        className="field-label flex items-baseline justify-between gap-2"
                      >
                        <span>{field.label}</span>
                        {"hint" in field && field.hint && (
                          <span className="text-[10px] font-normal text-muted-2">
                            {field.hint}
                          </span>
                        )}
                      </label>
                      <input
                        id={`var-${field.key}`}
                        type="text"
                        className="library-var-input"
                        placeholder={field.placeholder}
                        value={draft[field.key] ?? ""}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        <div className="variables-panel-footer">
          <button
            type="button"
            onClick={handleSave}
            disabled={syncing}
            className="btn-primary btn-lg h-11 w-full rounded-xl"
          >
            {syncing && !saved ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving…
              </>
            ) : saved ? (
              <>
                <Check className="h-4 w-4 text-positive" />
                Saved — applied everywhere
              </>
            ) : (
              "Save & apply to all templates"
            )}
          </button>
          <p className="mt-2.5 text-center text-[10px] leading-relaxed text-muted-2">
            Per-client fields like company or recipient — click them inline in
            any template.
          </p>
        </div>
      </aside>
    </>
  );
}
