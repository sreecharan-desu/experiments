"use client";

import { Input, SelectField } from "@/components/ui/Input";

export const GENDER_OPTIONS = ["Male", "Female", "Other"] as const;

export type AccountDetailsForm = {
  age: string;
  gender: string;
  organisation: string;
  coach: string;
};

export function detailsFromProfile(profile: {
  age?: number | null;
  gender?: string | null;
  organisation?: string | null;
  coach?: string | null;
}): AccountDetailsForm {
  const age = typeof profile.age === "number" && profile.age > 0 ? String(profile.age) : "";
  const gender = profile.gender?.trim() ?? "";
  return {
    age,
    gender,
    organisation: profile.organisation?.trim() ?? "",
    coach: profile.coach?.trim() ?? "",
  };
}

export function AccountDetailsFields({
  value,
  onChange,
  disabled,
}: {
  value: AccountDetailsForm;
  onChange: (next: AccountDetailsForm) => void;
  disabled?: boolean;
}) {
  const set = (key: keyof AccountDetailsForm) => (raw: string) =>
    onChange({ ...value, [key]: raw });

  return (
    <div className="grid gap-2.5 sm:grid-cols-2">
      <Input
        label="Age"
        type="number"
        min={5}
        max={120}
        inputMode="numeric"
        placeholder="Not set"
        value={value.age}
        disabled={disabled}
        onChange={(e) => set("age")(e.target.value)}
      />
      <SelectField
        label="Gender"
        value={value.gender}
        disabled={disabled}
        onChange={(e) => set("gender")(e.target.value)}
      >
        <option value="">Not set</option>
        {GENDER_OPTIONS.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
        {value.gender && !GENDER_OPTIONS.includes(value.gender as (typeof GENDER_OPTIONS)[number]) ? (
          <option value={value.gender}>{value.gender}</option>
        ) : null}
      </SelectField>
      <Input
        label="Chess academy"
        placeholder="Not set"
        value={value.organisation}
        disabled={disabled}
        onChange={(e) => set("organisation")(e.target.value)}
      />
      <Input
        label="Coach"
        placeholder="Not set"
        value={value.coach}
        disabled={disabled}
        onChange={(e) => set("coach")(e.target.value)}
      />
    </div>
  );
}
