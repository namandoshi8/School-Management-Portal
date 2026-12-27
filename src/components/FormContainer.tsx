import connectDB from "@/lib/db/connect";
import {
  ClassModel,
  GradeModel,
  LessonModel,
  SubjectModel,
  TeacherModel,
} from "@/lib/db/models";
import { toPlain } from "@/lib/db/utils";
import FormModal from "./FormModal";
import { requireUser } from "@/lib/session";

export type FormContainerProps = {
  table:
    | "teacher"
    | "student"
    | "parent"
    | "subject"
    | "class"
    | "lesson"
    | "exam"
    | "assignment"
    | "result"
    | "attendance"
    | "event"
    | "announcement";
  type: "create" | "update" | "delete";
  data?: any;
  id?: number | string;
};

async function FormContainer({ table, type, data, id }: FormContainerProps) {
  let relatedData = {};

  const user = await requireUser();

  if (type !== "delete") {
    await connectDB();
    switch (table) {
      case "subject":
        const subjectTeachers = toPlain(
          await TeacherModel.find().select("name surname").lean(),
        );
        relatedData = { teachers: subjectTeachers };
        break;
      case "class":
        const classGrades = toPlain(
          await GradeModel.find().select("level").lean(),
        );
        const classTeachers = toPlain(
          await TeacherModel.find().select("name surname").lean(),
        );
        relatedData = { teachers: classTeachers, grades: classGrades };
        break;
      case "teacher":
        const teacherSubjects = toPlain(
          await SubjectModel.find().select("name").lean(),
        );
        relatedData = { subjects: teacherSubjects };
        break;
      case "student":
        const studentGrades = toPlain(
          await GradeModel.find().select("level").lean(),
        );
        const studentClasses = toPlain(
          await ClassModel.find().populate("studentCount").lean(),
        );
        relatedData = { classes: studentClasses, grades: studentGrades };
        break;
      case "exam":
        const examLessons = toPlain(
          await LessonModel.find(
            user.role === "teacher" ? { teacherId: user.id } : {},
          )
            .select("name")
            .lean(),
        );
        relatedData = { lessons: examLessons };
        break;

      default:
        break;
    }
  }

  return (
    <div className="">
      <FormModal
        table={table}
        type={type}
        data={data}
        id={id}
        relatedData={relatedData}
      />
    </div>
  );
}

export default FormContainer;
