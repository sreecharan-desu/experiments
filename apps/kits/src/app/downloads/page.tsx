import { redirect } from "next/navigation";
import { BUILDER_OS_CHECKOUT } from "@/lib/constants";

type Props = {
  searchParams: Promise<{ payment_id?: string }>;
};

/** Legacy downloads URL → Builder OS app */
export default async function DownloadsPage({ searchParams }: Props) {
  const { payment_id } = await searchParams;
  if (payment_id) {
    redirect(`/builder-os?payment_id=${payment_id}`);
  }
  redirect(BUILDER_OS_CHECKOUT);
}
