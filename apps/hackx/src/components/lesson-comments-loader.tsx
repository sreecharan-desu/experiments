import { isAdmin } from "@/lib/admin";
import { listComments } from "@/lib/comments";
import { LessonComments } from "@/components/lesson-comments";

export async function LessonCommentsLoader({ videoId, email }: { videoId: string; email: string }) {
  const [comments, admin] = await Promise.all([
    listComments(videoId, email),
    email ? isAdmin(email) : Promise.resolve(false),
  ]);
  return (
    <LessonComments
      videoId={videoId}
      initialComments={comments}
      signedIn={Boolean(email)}
      isAdmin={admin}
    />
  );
}
