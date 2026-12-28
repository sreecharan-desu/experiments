import { readR2Config } from "@/lib/r2";
import { listVideos } from "@/lib/videos";
import { AdminPage } from "../page-shell";
import { RecordingsWorkspace } from "./recordings-workspace";

export const dynamic = "force-dynamic";

export default async function AdminVideosPage() {
  const videos = await listVideos();

  return (
    <AdminPage title="Recordings" description="Map each upload into a course week. Students see Week 1, then 1.1, 1.2.">
      <RecordingsWorkspace initialVideos={videos} r2Ready={Boolean(readR2Config())} />
    </AdminPage>
  );
}
