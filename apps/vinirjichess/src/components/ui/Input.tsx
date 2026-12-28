"use client";

import * as React from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "../../lib/cn";

const fieldBase =
  "w-full rounded-control border border-brand/40 bg-surface px-3.5 text-sm text-ink transition-colors duration-150 placeholder:text-faint focus:border-brand focus:outline-none focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:opacity-60";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  icon?: React.ReactNode;
  /** GetPGN account fields: 13px labels, 10px radius, paper fill. */
  variant?: "default" | "account";
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, hint, error, icon, id, variant = "default", ...props }, ref) => {
    const reactId = React.useId();
    const inputId = id ?? reactId;
    const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;
    const account = variant === "account";

    return (
      <div className="w-full">
        {label ? (
          <label
            htmlFor={inputId}
            className={
              account
                ? "mb-1.5 block text-[13px] font-medium tracking-[-0.01em] text-muted"
                : "mb-1.5 block text-eyebrow text-muted"
            }
          >
            {label}
          </label>
        ) : null}
        <div className="relative">
          {icon ? (
            <span
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden
            >
              {icon}
            </span>
          ) : null}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={cn(
              fieldBase,
              "h-11",
              account && "text-[13px] placeholder:text-faint",
              icon && "pl-10",
              error && "border-danger",
              className,
            )}
            {...props}
          />
        </div>
        {error ? (
          <p
            id={`${inputId}-error`}
            className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-danger"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden />
            {error}
          </p>
        ) : hint ? (
          <p id={`${inputId}-hint`} className="mt-1.5 text-xs text-muted">
            {hint}
          </p>
        ) : null}
      </div>
    );
  },
);
Input.displayName = "Input";

export interface SelectFieldProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  variant?: "default" | "account";
}

export const SelectField = React.forwardRef<HTMLSelectElement, SelectFieldProps>(
  ({ className, label, hint, error, id, children, variant = "default", ...props }, ref) => {
    const reactId = React.useId();
    const selectId = id ?? reactId;
    const account = variant === "account";
    const describedBy = error ? `${selectId}-error` : hint ? `${selectId}-hint` : undefined;
    return (
      <div className="w-full">
        {label ? (
          <label
            htmlFor={selectId}
            className={
              account
                ? "mb-1.5 block text-[13px] font-medium tracking-[-0.01em] text-muted"
                : "mb-1.5 block text-eyebrow text-muted"
            }
          >
            {label}
          </label>
        ) : null}
        <select
          ref={ref}
          id={selectId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            fieldBase,
            "h-11 cursor-pointer pr-8",
            account && "text-[13px]",
            error && "border-danger",
            className,
          )}
          {...props}
        >
          {children}
        </select>
        {error ? (
          <p id={`${selectId}-error`} className="mt-1.5 text-xs font-semibold text-danger">
            {error}
          </p>
        ) : hint ? (
          <p id={`${selectId}-hint`} className="mt-1.5 text-xs text-muted">
            {hint}
          </p>
        ) : null}
      </div>
    );
  },
);
SelectField.displayName = "SelectField";
