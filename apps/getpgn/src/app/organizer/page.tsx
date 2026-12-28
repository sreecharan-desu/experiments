import { redirect } from 'next/navigation';
import { getCurrentUser, getPostAuthRedirectPath } from '@/lib/session';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Enterprise plan',
  description: 'Subscribe to GetPGN Enterprise — tournament library, share links, and yearly scan allowance.',
};

/** Client delivery: prepaid packs removed — upsell Enterprise subscription instead. */
export default async function OrganizerPlanPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/dashboard?upgrade=enterprise');
  const postAuth = getPostAuthRedirectPath(user);
  if (postAuth !== '/dashboard') redirect(postAuth);
  redirect('/dashboard?upgrade=enterprise');
}
