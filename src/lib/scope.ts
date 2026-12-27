import "server-only";
import { cache } from "react";
import connectDB from "./db/connect";
import { LessonModel, StudentModel } from "./db/models";
import type { CurrentUser } from "./session";

/** Classes the user belongs to; null means every class (admins). */
export const classIdsFor = cache(
  async (user: CurrentUser): Promise<number[] | null> => {
    if (user.role === "admin") return null;
    await connectDB();
    if (user.role === "teacher") {
      return LessonModel.distinct("classId", { teacherId: user.id });
    }
    return StudentModel.distinct("classId", studentFilter(user));
  }
);

/** Matches the students whose records a student or parent may see. */
export const studentFilter = (user: CurrentUser): Record<string, string> =>
  user.role === "parent" ? { parentId: user.id } : { _id: user.id };

/** Events and announcements for the user's classes or the whole school. */
export async function noticeFilter(user: CurrentUser): Promise<Record<string, any>> {
  const classIds = await classIdsFor(user);
  return classIds ? { classId: { $in: [null, ...classIds] } } : {};
}
