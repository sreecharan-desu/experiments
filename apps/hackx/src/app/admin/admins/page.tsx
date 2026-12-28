import { auth } from "@/auth";
import { listAdmins } from "@/lib/admin";
import { adminList, adminStatusChip } from "../fields";
import { AdminPage } from "../page-shell";
import { AdminsForm, RemoveAdminButton } from "./admins-form";

export const dynamic = "force-dynamic";

export default async function AdminAdminsPage() {
  const session = await auth();
  const currentEmail = session?.user?.email?.trim() ?? "";
  const admins = await listAdmins();

  return (
    <AdminPage title="Admins" description="Add a Google email. They can sign in and open admin after.">
      <AdminsForm currentEmail={currentEmail} />
      <ul className={`mt-6 ${adminList}`}>
        {admins.map((admin) => (
          <li
            key={`${admin.source}:${admin.email}`}
            className="flex flex-wrap items-center gap-3 px-4 py-4 transition-colors duration-300 hover:bg-primary/[0.02] sm:px-5"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium text-primary">{admin.email}</p>
                <span className={adminStatusChip}>{admin.source === "env" ? "ADMIN_EMAILS" : "Added"}</span>
              </div>
            </div>
            {admin.source === "added" && admin.email !== currentEmail.toLowerCase() ? (
              <RemoveAdminButton email={admin.email} />
            ) : null}
          </li>
        ))}
      </ul>
    </AdminPage>
  );
}
