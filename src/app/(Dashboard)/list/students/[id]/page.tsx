import FormContainer from "@/components/FormContainer";
import PersonPage from "@/components/PersonPage";
import ScoreBars from "@/components/ScoreBars";
import WeekSchedule from "@/components/WeekSchedule";
import connectDB from "@/lib/db/connect";
import { AttendanceModel, ResultModel, StudentModel } from "@/lib/db/models";
import type { Assignment, Class, Exam, Result, Student } from "@/lib/db/types";
import { toPlain } from "@/lib/db/utils";
import fetchUserRole from "@/lib/fetchUserRole";
import { notFound } from "next/navigation";

async function SingleStudentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const role = await fetchUserRole();

  await connectDB();
  const student = toPlain<
    (Student & { class: (Class & { lessonCount: number }) | null }) | null
  >(
    await StudentModel.findById(id)
      .populate({ path: "class", populate: "lessonCount" })
      .lean()
  );
  if (!student) return notFound();

  const thisYear = { studentId: id, date: { $gte: new Date(new Date().getFullYear(), 0, 1) } };
  const [present, marked, resultRows, average] = await Promise.all([
    AttendanceModel.countDocuments({ ...thisYear, present: true }),
    AttendanceModel.countDocuments(thisYear),
    ResultModel.find({ studentId: id })
      .sort({ _id: -1 })
      .limit(6)
      .populate(["exam", "assignment"])
      .lean(),
    ResultModel.aggregate([
      { $match: { studentId: id } },
      { $group: { _id: null, score: { $avg: "$score" } } },
    ]),
  ]);
  const results = toPlain<
    (Result & { exam: Exam | null; assignment: Assignment | null })[]
  >(resultRows);
  const { class: classItem, ...fields } = student;

  return (
    <PersonPage
      person={student}
      subtitle={classItem ? `Student in class ${classItem.name}` : "Student"}
      action={
        role === "admin" && <FormContainer table="student" type="update" data={fields} />
      }
      figures={[
        {
          value: marked ? `${Math.round((present / marked) * 100)}%` : "–",
          label: "attendance this year",
        },
        { value: average[0] ? String(Math.round(average[0].score)) : "–", label: "average result" },
        { value: String(classItem?.lessonCount ?? 0), label: "lessons a week" },
      ]}
      links={[
        { label: "Lessons", href: `/list/lessons?classId=${student.classId}` },
        { label: "Teachers", href: `/list/teachers?classId=${student.classId}` },
        { label: "Exams", href: `/list/exams?classId=${student.classId}` },
        { label: "Assignments", href: `/list/assignments?classId=${student.classId}` },
        { label: "Results", href: `/list/results?studentId=${student.id}` },
      ]}
    >
      <WeekSchedule title="Timetable" filter={{ classId: student.classId }} />
      <section className="panel">
        <h2 className="text-lg">Latest results</h2>
        <ScoreBars
          bars={results.map((r) => ({
            label: (r.exam ?? r.assignment)?.title ?? "Removed",
            value: r.score,
          }))}
          empty="No results yet."
        />
      </section>
    </PersonPage>
  );
}

export default SingleStudentPage;
