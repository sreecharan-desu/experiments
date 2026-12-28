import { defaultResumeData } from "./defaults";
import type { ResumeData } from "./types";

export const RESUME_STORAGE_KEY = "resume-builder-data";
export const RESUME_PAYMENT_KEY = "resume-builder-payment-id";
export const RESUME_PRINT_PENDING_KEY = "resume-builder-print-pending";
export const RESUME_PRODUCT_SLUG = "resume-builder" as const;
export const RESUME_VERSION_KEY = "resume-builder-data-version";

/** Bump when default sample content changes — refreshes stale localStorage. */
export const RESUME_DATA_VERSION = 7;

export const MAX_RESUME_PROJECTS = 6;

export function loadStoredResumeData(): ResumeData {
  if (typeof window === "undefined") {
    return defaultResumeData;
  }

  const storedVersion = localStorage.getItem(RESUME_VERSION_KEY);
  if (storedVersion !== String(RESUME_DATA_VERSION)) {
    persistResumeData(defaultResumeData);
    return defaultResumeData;
  }

  const saved = localStorage.getItem(RESUME_STORAGE_KEY);
  if (!saved) {
    persistResumeData(defaultResumeData);
    return defaultResumeData;
  }

  try {
    return JSON.parse(saved) as ResumeData;
  } catch {
    persistResumeData(defaultResumeData);
    return defaultResumeData;
  }
}

export function persistResumeData(data: ResumeData) {
  localStorage.setItem(RESUME_STORAGE_KEY, JSON.stringify(data));
  localStorage.setItem(RESUME_VERSION_KEY, String(RESUME_DATA_VERSION));
}

export function resetToSampleResume(): ResumeData {
  persistResumeData(defaultResumeData);
  return defaultResumeData;
}

export { defaultResumeData };
