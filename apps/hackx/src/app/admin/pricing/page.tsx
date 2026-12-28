import { getAdminCatalog } from "@/lib/catalog";
import { listCommunity } from "@/lib/whatsapp";
import { AdminPage } from "../page-shell";
import { PricingForm } from "./pricing-form";

export const dynamic = "force-dynamic";

export default async function AdminPricingPage() {
  const [{ catalog, coupons }, community] = await Promise.all([getAdminCatalog(), listCommunity()]);
  return (
    <AdminPage title="Pricing" description="Students pick this up immediately, including mid-checkout.">
      <PricingForm initialCatalog={catalog} initialCoupons={coupons} initialCommunity={community} />
    </AdminPage>
  );
}
