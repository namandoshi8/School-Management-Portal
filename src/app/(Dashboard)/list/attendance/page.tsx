import AttendanceForm from "@/components/forms/AttendanceForm";
import ListPage from "@/components/ListPage";
import PageTitle from "@/components/PageTitle";
import Table from "@/components/Table";
import connectDB from "@/lib/db/connect";
import { AttendanceModel, LessonModel, StudentModel } from "@/lib/db/models";
import { DAYS, type Attendance, type Class, type Lesson, type Student, type Subject } from "@/lib/db/types";
import { parseId, parsePage, toPlain } from "@/lib/db/utils";
import { formatDate, formatTime, fullName } from "@/lib/format";
import { studentFilter } from "@/lib/scope";
import { requireUser, type CurrentUser } from "@/lib/session";
import { ITEM_PER_PAGE } from "@/lib/settings";
import Link from "next/link";

type SearchParams = { [key: string]: string | undefined };
type FullLesson = Lesson & { subject: Subject | null; class: Class | null };

async function AttendancePage(props: { searchParams: Promise<SearchParams> }) {
  const searchParams = await props.searchParams;
  const user = await requireUser();
  await connectDB();
  return user.role === "admin" || user.role === "teacher" ? (
    <Register user={user} searchParams={searchParams} />
  ) : (
    <History user={user} searchParams={searchParams} />
  );
}

/** Staff choose a day and a lesson, then mark who is there. */
async function Register({
  user,
  searchParams,
}: {
  user: CurrentUser;
  searchParams: SearchParams;
}) {
  const now = new Date();
  const [y, m, d] = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.date ?? "")
    ? searchParams.date!.split("-").map(Number)
    : [now.getFullYear(), now.getMonth() + 1, now.getDate()];
  const day = new Date(y, m - 1, d);
  const nextDay = new Date(y, m - 1, d + 1);
  const pad = (n: number) => String(n).padStart(2, "0");
  const iso = (x: Date) => `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
  const date = iso(day);

  const lessons = toPlain<FullLesson[]>(
    await LessonModel.find({
      day: { $in: DAYS.filter((_, i) => i === day.getDay() - 1) },
      ...(user.role === "teacher" && { teacherId: user.id }),
    })
      .populate(["subject", "class"])
      .lean()
  ).sort(
    (a, b) =>
      formatTime(a.startTime).localeCompare(formatTime(b.startTime)) ||
      (a.class?.name ?? "").localeCompare(b.class?.name ?? "")
  );
  const lesson = lessons.find((l) => l.id === parseId(searchParams.lessonId ?? ""));

  const [students, records] = lesson
    ? await Promise.all([
        StudentModel.find({ classId: lesson.classId }).sort({ name: 1 }).lean(),
        AttendanceModel.find({
          lessonId: lesson.id,
          date: { $gte: day, $lt: nextDay },
        }).lean(),
      ])
    : [[], []];
  const absent = new Set(records.filter((r) => !r.present).map((r) => r.studentId));

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageTitle title="Attendance" />
        <form className="flex items-end gap-3">
          <label className="font-medium">
            Day
            <input type="date" name="date" key={date} defaultValue={date} max={iso(now)} className="field mt-1" />
          </label>
          <button className="btn">Show</button>
        </form>
      </div>
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-3">
        <section className="panel">
          <h2 className="text-lg">Lessons on {formatDate(day)}</h2>
          {lessons.length === 0 && <p className="mt-3 text-muted">No lessons on this day.</p>}
          <ul className="mt-3 flex max-h-[28rem] flex-col gap-2 overflow-y-auto">
            {lessons.map((l) => (
              <li key={l.id}>
                <Link
                  href={`/list/attendance?date=${date}&lessonId=${l.id}`}
                  aria-current={l.id === lesson?.id ? "true" : undefined}
                  className={`block rounded-field px-4 py-2 ${
                    l.id === lesson?.id ? "bg-pick text-pick-ink" : "bg-raised hover:bg-soft hover:text-soft-ink"
                  }`}
                >
                  <span className="block font-medium">
                    {l.subject?.name ?? l.name}, {l.class?.name}
                  </span>
                  <span className="text-sm tabular-nums">
                    {formatTime(l.startTime)} to {formatTime(l.endTime)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel lg:col-span-2">
          {lesson ? (
            <>
              <h2 className="text-lg">
                {lesson.subject?.name ?? lesson.name}, {lesson.class?.name}
              </h2>
              <p className="mb-4 mt-1 text-muted">
                {records.length > 0
                  ? "Already marked. Saving again replaces the marks."
                  : "Not marked yet. Untick anyone who is absent."}
              </p>
              {students.length > 0 ? (
                <AttendanceForm
                  key={`${lesson.id} ${date}`}
                  lessonId={lesson.id}
                  date={date}
                  students={students.map((s) => ({
                    id: s._id,
                    name: fullName(s),
                    present: !absent.has(s._id),
                  }))}
                />
              ) : (
                <p>There are no students in this class.</p>
              )}
            </>
          ) : (
            <p className="py-10 text-center text-muted">Choose a lesson to mark its attendance.</p>
          )}
        </section>
      </div>
    </div>
  );
}

/** Students and parents see what has been marked. */
async function History({
  user,
  searchParams,
}: {
  user: CurrentUser;
  searchParams: SearchParams;
}) {
  const { p, skip } = parsePage(searchParams.page);
  const students = toPlain<Student[]>(await StudentModel.find(studentFilter(user)).lean());
  const query = { studentId: { $in: students.map((s) => s.id) } };
  const [rows, count] = await Promise.all([
    AttendanceModel.find(query).sort({ date: -1, _id: -1 }).skip(skip).limit(ITEM_PER_PAGE).lean(),
    AttendanceModel.countDocuments(query),
  ]);
  const lessons = toPlain<FullLesson[]>(
    await LessonModel.find({ _id: { $in: rows.map((r) => r.lessonId) } })
      .populate("subject")
      .lean()
  );

  const renderRow = (item: Attendance) => {
    const lesson = lessons.find((l) => l.id === item.lessonId);
    return (
      <tr key={item.id} className="border-b border-line last:border-0">
        <td className="whitespace-nowrap py-3 pr-4 font-medium">{formatDate(item.date)}</td>
        {user.role === "parent" && (
          <td className="py-3 pr-4">{students.find((s) => s.id === item.studentId)?.name}</td>
        )}
        <td className="py-3 pr-4">{lesson?.subject?.name ?? lesson?.name ?? "–"}</td>
        <td className="py-3 pr-4">
          <span
            className={`${item.present ? "hue-3" : "hue-2"} inline-block rounded-field bg-tint px-3 py-1 font-semibold text-on-tint`}
          >
            {item.present ? "Present" : "Absent"}
          </span>
        </td>
      </tr>
    );
  };

  return (
    <ListPage title="Attendance" page={p} count={count} search={false}>
      <Table
        columns={[
          { header: "Date", accessor: "date" },
          ...(user.role === "parent" ? [{ header: "Child", accessor: "child" }] : []),
          { header: "Lesson", accessor: "lesson" },
          { header: "Attendance", accessor: "present" },
        ]}
        renderRow={renderRow}
        data={toPlain<Attendance[]>(rows)}
      />
    </ListPage>
  );
}

export default AttendancePage;
