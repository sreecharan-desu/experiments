import { COURSES } from "@/lib/courses";
import { listPurchases } from "@/lib/purchases";
import { adminList, adminPrimaryBtn, adminSearch, adminStatusChip } from "../fields";
import { AdminPage } from "../page-shell";
import { RefundButton } from "./refund-button";

export const dynamic = "force-dynamic";

function formatWhen(value: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default async function AdminRefundsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const purchases = await listPurchases(q);

  return (
    <AdminPage
      title="Refunds"
      description="Money always goes back through Razorpay. You choose whether they keep the course."
    >
      <form className="flex gap-2">
        <input type="search" name="q" defaultValue={q} placeholder="Email, payment, or order" className={adminSearch} />
        <button type="submit" className={adminPrimaryBtn}>
          Search
        </button>
      </form>

      <ul className={`mt-6 ${adminList}`}>
        {purchases.length === 0 ? (
          <li className="px-5 py-8 text-sm text-secondary">
            {q.trim() ? "No purchases matched that search." : "No purchases yet."}
          </li>
        ) : (
          purchases.map((purchase) => (
            <li
              key={purchase.id}
              className="flex flex-col gap-3 px-4 py-4 transition-colors duration-300 hover:bg-primary/[0.02] sm:flex-row sm:items-center sm:px-5"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium text-primary">{purchase.email}</p>
                  <span className={adminStatusChip}>
                    {purchase.refundedAt
                      ? purchase.keepAccess
                        ? "Refunded · access kept"
                        : "Refunded · access gone"
                      : "Paid"}
                  </span>
                </div>
                <p className="mt-1 text-[13px] text-secondary">
                  {COURSES[purchase.courseId].name}
                  <span className="mx-1.5 text-primary/20">·</span>
                  {formatWhen(purchase.createdAt)}
                  <span className="mx-1.5 text-primary/20">·</span>
                  <span className="font-mono">{purchase.paymentId || purchase.orderId || "—"}</span>
                </p>
              </div>
              <RefundButton
                purchaseId={purchase.id}
                email={purchase.email}
                course={COURSES[purchase.courseId].name}
                refunded={Boolean(purchase.refundedAt)}
                keepAccess={purchase.keepAccess}
              />
            </li>
          ))
        )}
      </ul>
    </AdminPage>
  );
}
