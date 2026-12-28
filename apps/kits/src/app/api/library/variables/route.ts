import { NextResponse } from "next/server";
import {
  getLibraryVariables,
  hasValidPurchase,
  saveLibraryVariables,
} from "@/lib/db";
import { resolveLibraryPaymentId } from "@/lib/library-access";
import { normalizeStore, type LibraryVariableStore } from "@/lib/variable-store";
import { VARIABLE_FIELDS, type VariableMap } from "@/lib/variables";

function sanitizeProfile(variables: Record<string, unknown>): VariableMap {
  const profile: VariableMap = {};
  for (const field of VARIABLE_FIELDS) {
    const value = variables[field.key];
    if (typeof value === "string" && value.trim()) {
      profile[field.key] = value.trim();
    }
  }
  return profile;
}

function sanitizeStore(raw: unknown): LibraryVariableStore {
  const store = normalizeStore(raw);
  return {
    ...store,
    profile: sanitizeProfile(store.profile as Record<string, unknown>),
    fills: Object.fromEntries(
      Object.entries(store.fills).filter(
        ([, v]) => typeof v === "string" && v.trim()
      )
    ),
    templates: Object.fromEntries(
      Object.entries(store.templates)
        .map(([path, map]) => [
          path,
          Object.fromEntries(
            Object.entries(map).filter(
              ([, v]) => typeof v === "string" && v.trim()
            )
          ),
        ])
        .filter(([, map]) => Object.keys(map).length > 0)
    ),
    updatedAt: new Date().toISOString(),
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const paymentId = await resolveLibraryPaymentId(searchParams.get("payment_id"));

  if (!paymentId) {
    return NextResponse.json({ error: "Access denied" }, { status: 401 });
  }

  if (!(await hasValidPurchase(paymentId, "builder-os-v1"))) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  const raw = await getLibraryVariables(paymentId);
  const store = normalizeStore(raw);
  return NextResponse.json({ store, variables: store.profile, fields: VARIABLE_FIELDS });
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { paymentId: rawPaymentId, store, variables } = body as {
      paymentId: string;
      store?: unknown;
      variables?: Record<string, string>;
    };

    const paymentId = await resolveLibraryPaymentId(rawPaymentId);

    if (!paymentId) {
      return NextResponse.json({ error: "Access denied" }, { status: 401 });
    }

    if (!(await hasValidPurchase(paymentId, "builder-os-v1"))) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    let next: LibraryVariableStore;
    if (store) {
      next = sanitizeStore(store);
    } else if (variables) {
      next = sanitizeStore({ profile: variables, fills: {}, templates: {} });
    } else {
      return NextResponse.json({ error: "No data to save" }, { status: 400 });
    }

    await saveLibraryVariables(paymentId, next);
    return NextResponse.json({ success: true, store: next, variables: next.profile });
  } catch (error) {
    console.error("Save variables error:", error);
    return NextResponse.json(
      { error: "Failed to save variables" },
      { status: 500 }
    );
  }
}
