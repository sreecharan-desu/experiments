import { redirect } from "next/navigation";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "admin",
  description: "Upload course recordings.",
  path: "/admin",
  noIndex: true,
});

export default function AdminIndexPage() {
  redirect("/admin/videos");
}
