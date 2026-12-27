import "server-only";
import { cache } from "react";
import connectDB from "./db/connect";
import {
  AssignmentModel,
  ClassModel,
  ExamModel,
  GradeModel,
  LessonModel,
  StudentModel,
  SubjectModel,
  TeacherModel,
} from "./db/models";
import type { Class, Lesson } from "./db/types";
import { toPlain } from "./db/utils";
import { requireUser } from "./session";

type Named = { id: number | string; name: string; surname?: string };
type Titled = { id: number; title: string };

const options = (rows: Named[]) =>
  rows.map((r) => ({
    value: r.id,
    label: [r.name, r.surname].filter(Boolean).join(" "),
  }));

async function myLessons() {
  const user = await requireUser();
  return toPlain<(Lesson & { class: Class | null })[]>(
    await LessonModel.find(user.role === "teacher" ? { teacherId: user.id } : {})
      .select("name classId day")
      .sort({ _id: 1 })
      .populate({ path: "class", select: "name" })
      .lean()
  );
}
const lessonOptions = async () =>
  (await myLessons()).map((l) => ({
    value: l.id,
    label: `${l.name}${l.class ? `, ${l.class.name}` : ""}, ${l.day[0]}${l.day.slice(1).toLowerCase()}`,
  }));
const classOptions = async () =>
  options(toPlain(await ClassModel.find().select("name").sort({ name: 1 }).lean()));

/** Choices for each form's selects. Cached, as every table row asks for them. */
export const getFormOptions = cache(async (table: string): Promise<any> => {
  await connectDB();
  switch (table) {
    case "subject":
      return { teachers: toPlain(await TeacherModel.find().select("name surname").lean()) };
    case "class":
      return {
        teachers: toPlain(await TeacherModel.find().select("name surname").lean()),
        grades: toPlain(await GradeModel.find().select("level").lean()),
      };
    case "teacher":
      return { subjects: toPlain(await SubjectModel.find().select("name").lean()) };
    case "student":
      return {
        grades: toPlain(await GradeModel.find().select("level").lean()),
        classes: toPlain(await ClassModel.find().populate("studentCount").lean()),
      };
    case "lesson":
      return {
        subjectId: options(toPlain(await SubjectModel.find().select("name").lean())),
        classId: await classOptions(),
        teacherId: options(toPlain(await TeacherModel.find().select("name surname").lean())),
      };
    case "exam":
    case "assignment":
      return { lessonId: await lessonOptions() };
    case "result": {
      const lessons = await myLessons();
      const byLesson = { lessonId: { $in: lessons.map((l) => l.id) } };
      const [exams, assignments, students] = await Promise.all([
        ExamModel.find(byLesson).select("title").lean(),
        AssignmentModel.find(byLesson).select("title").lean(),
        StudentModel.find({ classId: { $in: lessons.map((l) => l.classId) } })
          .select("name surname")
          .lean(),
      ]);
      return {
        studentId: options(toPlain(students)),
        assessment: [
          ...toPlain<Titled[]>(exams).map((e) => ({ value: `exam:${e.id}`, label: e.title })),
          ...toPlain<Titled[]>(assignments).map((a) => ({ value: `assignment:${a.id}`, label: a.title })),
        ],
      };
    }
    case "event":
    case "announcement":
      return { classId: [{ value: "", label: "Whole school" }, ...(await classOptions())] };
    default:
      return {};
  }
});
