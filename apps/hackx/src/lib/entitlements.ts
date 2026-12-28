import { isAdmin } from "@/lib/admin";
import { COURSE_LIST, type CourseId } from "@/lib/courses";
import { purchasedCourseIds } from "@/lib/purchases";
import type { Video } from "@/lib/videos";

function allCourseIds(): CourseId[] {
  return COURSE_LIST.map((course) => course.id);
}

export type WatchAccess = {
  signedIn: boolean;
  admin: boolean;
  courses: Set<CourseId>;
};

export async function getWatchAccess(email: string | null | undefined): Promise<WatchAccess> {
  if (!email) return { signedIn: false, admin: false, courses: new Set() };
  const [admin, courses] = await Promise.all([isAdmin(email), purchasedCourseIds(email)]);
  return { signedIn: true, admin, courses: new Set(courses) };
}

export function canWatchWithAccess(video: Video, access: WatchAccess) {
  if (!access.signedIn) return false;
  if (video.isFree || access.admin) return true;
  return access.courses.has(video.courseId);
}

export async function canWatchVideo(email: string | null | undefined, video: Video) {
  return canWatchWithAccess(video, await getWatchAccess(email));
}

export async function accessibleCourseIds(email: string): Promise<CourseId[]> {
  if (await isAdmin(email)) return allCourseIds();
  return purchasedCourseIds(email);
}

export async function canAccessCourse(email: string | null | undefined, courseId: CourseId) {
  if (!email) return false;
  const access = await getWatchAccess(email);
  return access.admin || access.courses.has(courseId);
}
