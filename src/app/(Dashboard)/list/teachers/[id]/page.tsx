import FormContainer from "@/components/FormContainer";
import PersonPage from "@/components/PersonPage";
import WeekSchedule from "@/components/WeekSchedule";
import connectDB from "@/lib/db/connect";
import { TeacherModel } from "@/lib/db/models";
import type { Subject, Teacher } from "@/lib/db/types";
import { toPlain } from "@/lib/db/utils";
import fetchUserRole from "@/lib/fetchUserRole";
import { notFound } from "next/navigation";

async function SingleTeacherPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const role = await fetchUserRole();

  await connectDB();
  const teacher = toPlain<
    (Teacher & { lessonCount: number; classCount: number; subjects: Subject[] }) | null
  >(
    await TeacherModel.findById(id)
      .populate(["lessonCount", "classCount", "subjects"])
      .lean()
  );
  if (!teacher) return notFound();

  return (
    <PersonPage
      person={teacher}
      subtitle={
        teacher.subjects.length > 0
          ? `Teaches ${teacher.subjects.map((s) => s.name).join(", ")}`
          : "Teacher"
      }
      action={
        role === "admin" && (
          <FormContainer
            table="teacher"
            type="update"
            data={{ ...teacher, subjects: teacher.subjectIds.map(String) }}
          />
        )
      }
      figures={[
        { value: String(teacher.lessonCount), label: "lessons a week" },
        { value: String(teacher.subjectIds.length), label: "subjects" },
        { value: String(teacher.classCount), label: "classes supervised" },
      ]}
      links={[
        { label: "Classes", href: `/list/classes?supervisorId=${teacher.id}` },
        { label: "Students", href: `/list/students?teacherId=${teacher.id}` },
        { label: "Lessons", href: `/list/lessons?teacherId=${teacher.id}` },
        { label: "Exams", href: `/list/exams?teacherId=${teacher.id}` },
        { label: "Assignments", href: `/list/assignments?teacherId=${teacher.id}` },
      ]}
    >
      <WeekSchedule title="Timetable" filter={{ teacherId: teacher.id }} showClass />
    </PersonPage>
  );
}

export default SingleTeacherPage;
