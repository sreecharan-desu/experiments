import {
  getReferralSettings,
  getReferralStats,
  listCreditLedger,
  listReferralCodes,
  listReferralConversions,
  creditBalance,
  parseReferralTab,
} from "@/lib/referrals";
import { AdminPage } from "../page-shell";
import { ReferralsAdmin } from "./referrals-form";

export const dynamic = "force-dynamic";

export default async function AdminReferralsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; cq?: string; email?: string; tab?: string }>;
}) {
  const { q = "", cq = "", email = "", tab } = await searchParams;
  const [settings, stats, codes, conversions] = await Promise.all([
    getReferralSettings(),
    getReferralStats(),
    listReferralCodes(q),
    listReferralConversions(cq),
  ]);
  const walletEmail = email.trim().toLowerCase();
  const wallet = walletEmail
    ? {
        email: walletEmail,
        balance: await creditBalance(walletEmail),
        entries: await listCreditLedger(walletEmail),
      }
    : null;

  return (
    <AdminPage
      title="Referrals"
      description="Turn the program on or off, set rewards, freeze codes, and adjust wallets. Checkout picks this up on the next quote."
    >
      <ReferralsAdmin
        initialSettings={settings}
        initialStats={stats}
        initialCodes={codes}
        initialConversions={conversions}
        codeQuery={q}
        conversionQuery={cq}
        initialTab={parseReferralTab(tab, q, cq)}
        initialWallet={wallet}
      />
    </AdminPage>
  );
}
