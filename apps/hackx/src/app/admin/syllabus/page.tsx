import { listSyllabi } from "@/lib/syllabus";
import { AdminPage } from "../page-shell";
import { SyllabusForm } from "./syllabus-form";

export const dynamic = "force-dynamic";

export default async function AdminSyllabusPage() {
  const syllabi = await listSyllabi();
  return (
    <AdminPage title="Syllabus" description="Live on each course. DSA is shared.">
      <SyllabusForm initial={syllabi} />
    </AdminPage>
  );
}
