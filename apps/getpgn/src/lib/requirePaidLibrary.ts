import { NextResponse } from 'next/server';
import { hasPaidLibraryAccess, type ProAccessUser } from '@/lib/proAccess';

const LIBRARY_DENIED_MESSAGE =
  'Save and library features require a Pro or Enterprise subscription.';

/** Pro or Enterprise subscription — required for saved games. */
export async function requirePaidLibraryAccess(user: ProAccessUser & { id: string }) {
  if (!hasPaidLibraryAccess(user)) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: LIBRARY_DENIED_MESSAGE }, { status: 403 }),
    };
  }
  return { ok: true as const };
}
