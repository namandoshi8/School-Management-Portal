import "server-only";
import type { DayData, DayLesson, Track } from "./day";
import connectDB from "./db/connect";
import {
  AssignmentModel,
  AttendanceModel,
  ClassModel,
  ExamModel,
  LessonModel,
  ParentModel,
  ResultModel,
  StudentModel,
  TeacherModel,
} from "./db/models";
import type { Assignment, Class, Exam, Lesson, Result, Student, Subject } from "./db/types";
import { DAYS } from "./db/types";
import { toPlain } from "./db/utils";
import { classIdsFor, studentFilter } from "./scope";
import type { CurrentUser } from "./session";

const minutes = (date: Date) => date.getHours() * 60 + date.getMinutes();
const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());
const title = (word: string) => word[0] + word.slice(1).toLowerCase();

type FullLesson = Lesson & { subject: Subject; class: Class };

export async function getDayData(user: CurrentUser): Promise<DayData> {
  await connectDB();
  const date = new Date();
  const weekday = date.getDay();
  const isToday = weekday >= 1 && weekday <= 5;
  // At weekends, look ahead to Monday.
  const day = DAYS[isToday ? weekday - 1 : 0];

  const mine = await classIdsFor(user);
  const [classRows, lessonRows, studentRows, absentRows] = await Promise.all([
    ClassModel.find().sort({ name: 1 }).lean(),
    LessonModel.find({
      day,
      ...(user.role === "teacher"
        ? { teacherId: user.id }
        : mine && { classId: { $in: mine } }),
    })
      .populate(["subject", "class"])
      .lean(),
    StudentModel.find(mine ? { classId: { $in: mine } } : {})
      .select("name classId parentId")
      .lean(),
    isToday
      ? AttendanceModel.distinct("studentId", {
          date: { $gte: startOfDay(date) },
          present: false,
        })
      : [],
  ]);
  const classes = toPlain<Class[]>(classRows).sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true })
  );
  const students = toPlain<Student[]>(studentRows);
  const absent = new Set(absentRows);

  const lessonsOf = new Map<number, DayLesson[]>();
  for (const l of toPlain<FullLesson[]>(lessonRows)) {
    const start = minutes(l.startTime);
    const end = minutes(l.endTime);
    lessonsOf.set(l.classId, [
      ...(lessonsOf.get(l.classId) ?? []),
      {
        id: l.id,
        subject: l.subject?.name ?? l.name,
        className: l.class?.name ?? "",
        start,
        end: end > start ? end : 24 * 60,
      },
    ]);
  }

  const visible = classes.filter((c) => !mine || mine.includes(c.id));
  const tracks: Track[] =
    user.role === "parent"
      ? students
          .filter((s) => s.parentId === user.id)
          .map((s) => ({
            key: s.id,
            label: s.name,
            lessons: lessonsOf.get(s.classId) ?? [],
          }))
      : visible
          .map((c) => ({
            key: String(c.id),
            label: c.name,
            lessons: lessonsOf.get(c.id) ?? [],
          }))
          .filter((t) => user.role !== "teacher" || t.lessons.length > 0);

  const all = Array.from(lessonsOf.values()).flat();
  const from = all.length
    ? Math.max(0, Math.floor((Math.min(...all.map((l) => l.start)) - 30) / 30) * 30)
    : 8 * 60;
  const to = all.length
    ? Math.min(24 * 60, Math.ceil((Math.max(...all.map((l) => l.end)) + 30) / 30) * 30)
    : 16 * 60;

  return {
    role: user.role,
    dayName: title(day),
    isToday,
    now: isToday ? minutes(date) : from,
    from,
    to,
    tracks,
    classes: classes.map((c) => {
      const isMine = !mine || mine.includes(c.id);
      const inClass = students.filter((s) => s.classId === c.id);
      return {
        id: c.id,
        name: c.name,
        mine: isMine,
        // Other classes are drawn as plain buildings with a stock window count.
        students: isMine ? inClass.length : 8,
        absent: isMine ? inClass.filter((s) => absent.has(s.id)).length : 0,
        lessons: isMine ? lessonsOf.get(c.id) ?? [] : [],
      };
    }),
  };
}

export type Bar = { label: string; value: number };
export type Todo = { title: string; detail: string; href: string };
export type HomeData = {
  figures: { value: string; label: string }[];
  barsTitle: string;
  bars: Bar[];
  todos: Todo[];
};

const percent = (part: number, whole: number) =>
  whole ? Math.round((part / whole) * 100) : null;

const when = (date: Date) =>
  new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);

export async function getHomeData(user: CurrentUser): Promise<HomeData> {
  await connectDB();
  const now = new Date();
  const today = startOfDay(now);
  const inAWeek = new Date(now.getTime() + 7 * 86400000);
  const family = user.role === "student" || user.role === "parent";
  const mine = await classIdsFor(user);

  const lessonIds = mine
    ? await LessonModel.distinct(
        "_id",
        user.role === "teacher" ? { teacherId: user.id } : { classId: { $in: mine } }
      )
    : null;
  const byLesson: Record<string, any> = lessonIds ? { lessonId: { $in: lessonIds } } : {};
  const studentIds: string[] | null = mine
    ? await StudentModel.distinct(
        "_id",
        family ? studentFilter(user) : { classId: { $in: mine } }
      )
    : null;
  const byStudent: Record<string, any> = studentIds ? { studentId: { $in: studentIds } } : {};

  const lessonDetail = { path: "lesson", populate: ["subject", "class"] };
  const [examRows, assignmentRows, examsThisWeek] = await Promise.all([
    ExamModel.find({ ...byLesson, startTime: { $gte: now } })
      .sort({ startTime: 1 })
      .limit(4)
      .populate(lessonDetail)
      .lean(),
    AssignmentModel.find({ ...byLesson, dueDate: { $gte: now } })
      .sort({ dueDate: 1 })
      .limit(4)
      .populate(lessonDetail)
      .lean(),
    ExamModel.countDocuments({ ...byLesson, startTime: { $gte: now, $lt: inAWeek } }),
  ]);
  type WithLesson = { lesson: FullLesson | null };
  // Name the subject only when the title doesn't already.
  const about = (title: string, l: FullLesson | null) =>
    [
      l?.subject && !title.toLowerCase().includes(l.subject.name.toLowerCase()) && l.subject.name,
      l?.class?.name,
    ]
      .filter(Boolean)
      .map((part) => `${part}, `)
      .join("");
  const upcoming = [
    ...toPlain<(Exam & WithLesson)[]>(examRows).map((e) => ({
      at: e.startTime,
      title: e.title,
      detail: `${about(e.title, e.lesson)}${when(e.startTime)}`,
      href: "/list/exams",
    })),
    ...toPlain<(Assignment & WithLesson)[]>(assignmentRows).map((a) => ({
      at: a.dueDate,
      title: a.title,
      detail: `${about(a.title, a.lesson)}due ${when(a.dueDate)}`,
      href: "/list/assignments",
    })),
  ]
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, 4)
    .map(({ at, ...todo }) => todo);

  const exams = { value: String(examsThisWeek), label: `${examsThisWeek === 1 ? "exam" : "exams"} in the next 7 days` };

  if (family) {
    const yearStart = new Date(now.getFullYear(), 0, 1);
    const [present, marked, resultRows, average] = await Promise.all([
      AttendanceModel.countDocuments({ ...byStudent, date: { $gte: yearStart }, present: true }),
      AttendanceModel.countDocuments({ ...byStudent, date: { $gte: yearStart } }),
      ResultModel.find(byStudent)
        .sort({ _id: -1 })
        .limit(5)
        .populate(["student", "exam", "assignment"])
        .lean(),
      ResultModel.aggregate([
        { $match: byStudent },
        { $group: { _id: null, score: { $avg: "$score" } } },
      ]),
    ]);
    const attendance = percent(present, marked);
    const results = toPlain<
      (Result & { student: Student; exam: Exam | null; assignment: Assignment | null })[]
    >(resultRows);
    return {
      figures: [
        ...(user.role === "parent"
          ? [{ value: String(studentIds!.length), label: studentIds!.length === 1 ? "child in school" : "children in school" }]
          : []),
        { value: attendance === null ? "–" : `${attendance}%`, label: "attendance this year" },
        { value: average[0] ? String(Math.round(average[0].score)) : "–", label: "average result" },
        exams,
      ],
      barsTitle: "Latest results",
      bars: results.map((r) => ({
        label: [
          user.role === "parent" && studentIds!.length > 1 ? r.student?.name : null,
          (r.exam ?? r.assignment)?.title ?? "Removed",
        ]
          .filter(Boolean)
          .join(": "),
        value: r.score,
      })),
      todos: upcoming,
    };
  }

  // Attendance on the last five days that have any records.
  const days: { _id: string; marked: number; present: number }[] =
    await AttendanceModel.aggregate([
      { $match: { ...byStudent, date: { $lte: now } } },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$date",
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            },
          },
          marked: { $sum: 1 },
          present: { $sum: { $cond: ["$present", 1, 0] } },
        },
      },
      { $sort: { _id: -1 } },
      { $limit: 5 },
    ]);
  const bars = days.reverse().map((d) => {
    const [y, m, n] = d._id.split("-").map(Number);
    const date = new Date(y, m - 1, n);
    return {
      label:
        date.getTime() === today.getTime()
          ? "Today"
          : new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" }).format(date),
      value: percent(d.present, d.marked) ?? 0,
    };
  });

  if (user.role === "teacher") {
    return {
      figures: [
        { value: String(lessonIds!.length), label: "lessons a week" },
        { value: String(studentIds!.length), label: "students in your classes" },
        exams,
      ],
      barsTitle: "Attendance in your classes, %",
      bars,
      todos: upcoming,
    };
  }

  const [students, teachers, parents, classRows] = await Promise.all([
    StudentModel.countDocuments(),
    TeacherModel.countDocuments(),
    ParentModel.countDocuments(),
    ClassModel.find().populate("studentCount").lean(),
  ]);
  const full = toPlain<(Class & { studentCount: number })[]>(classRows)
    .filter((c) => c.studentCount >= c.capacity)
    .slice(0, 2)
    .map((c) => ({
      title: `Class ${c.name} is full`,
      detail: `${c.studentCount} of ${c.capacity} places taken`,
      href: `/list/classes?search=${encodeURIComponent(c.name)}`,
    }));
  return {
    figures: [
      { value: String(students), label: "students" },
      { value: String(teachers), label: "teachers" },
      { value: String(parents), label: "parents" },
      exams,
    ],
    barsTitle: "School attendance, %",
    bars,
    todos: [...full, ...upcoming].slice(0, 5),
  };
}
