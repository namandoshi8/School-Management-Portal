/**
 * Makes the data in the database presentable: realistic names and contact
 * details for every student, teacher and parent, a full timetable, five weeks
 * of attendance and results, and exams, assignments, events and announcements
 * around today's date.
 *
 *   npm run db:demo-data -- --replace
 *
 * This OVERWRITES people's details, and DELETES every existing lesson, exam,
 * assignment, result, attendance record, event and announcement. Ids, classes,
 * grades and the accounts on the sign-in page stay.
 */
import mongoose from "mongoose";
import connectDB from "../src/lib/db/connect";
import {
  AnnouncementModel,
  AssignmentModel,
  AttendanceModel,
  ClassModel,
  CounterModel,
  EventModel,
  ExamModel,
  LessonModel,
  ParentModel,
  ResultModel,
  StudentModel,
  SubjectModel,
  TeacherModel,
  UserModel,
} from "../src/lib/db/models";
import { DAYS, type Role, type UserSex } from "../src/lib/db/types";
import { QUICK_ACCOUNTS } from "../src/lib/quickAccounts";

type AnyModel = mongoose.Model<any>;

/** Inserts many records at once, giving them the next free ids. */
async function insertAll(model: AnyModel, rows: Record<string, unknown>[]) {
  if (rows.length === 0) return [];
  const counter = await CounterModel.findOneAndUpdate(
    { _id: model.modelName },
    { $inc: { seq: rows.length } },
    { upsert: true, returnDocument: "after" },
  ).lean();
  const first = counter!.seq - rows.length + 1;
  await model.insertMany(rows.map((row, i) => ({ _id: first + i, ...row })));
  return rows.map((_, i) => first + i);
}

/* PEOPLE */

type Name = [string, UserSex];
const f = (name: string): Name => [name, "FEMALE"];
const m = (name: string): Name => [name, "MALE"];

// Surname, parent, and that parent's children.
const FAMILIES: [string, string, Name[]][] = [
  ["Mehta", "Kavita", [m("Aarav"), f("Anaya")]],
  ["Sharma", "Rajesh", [f("Diya"), m("Vihaan")]],
  ["Iyer", "Lakshmi", [m("Aditya"), f("Meera")]],
  ["Fernandes", "Carlos", [f("Alisha"), m("Ryan")]],
  ["Khan", "Farah", [m("Zain"), f("Sara")]],
  ["Patel", "Nilesh", [f("Riya"), m("Dev")]],
  ["Reddy", "Sunitha", [m("Arjun"), f("Kavya")]],
  ["Nair", "Suresh", [f("Ananya"), m("Rohan")]],
  ["Banerjee", "Moushumi", [m("Ishaan"), f("Tara")]],
  ["Kulkarni", "Prakash", [f("Isha"), m("Atharv")]],
  ["Singh", "Harpreet", [m("Kabir"), f("Simran")]],
  ["Desai", "Hetal", [f("Myra"), m("Yash")]],
  ["Joshi", "Manoj", [m("Reyansh"), f("Aarohi")]],
  ["Pinto", "Maria", [f("Naomi"), m("Joel")]],
  ["Chatterjee", "Anirban", [m("Neel"), f("Ira")]],
  ["Menon", "Deepa", [f("Nitya"), m("Pranav")]],
  ["Gupta", "Alok", [m("Shaurya"), f("Kiara")]],
  ["Shaikh", "Imran", [f("Zoya"), m("Ayaan")]],
  ["Rao", "Vidya", [m("Karthik"), f("Sanvi")]],
  ["Malhotra", "Neeraj", [f("Aisha"), m("Veer")]],
  ["Pillai", "Radhika", [m("Vivaan"), f("Navya")]],
  ["Bose", "Subrata", [f("Trisha"), m("Aryan")]],
  ["Chopra", "Pooja", [m("Rudra"), f("Avni")]],
  ["Shetty", "Ganesh", [f("Pari"), m("Dhruv")]],
  ["Verma", "Sangeeta", [m("Krish"), f("Saanvi")]],
];
const MORE_CHILDREN = [f("Mira"), m("Om"), f("Tanvi"), m("Nikhil"), f("Leela"), m("Samar")];

const TEACHERS: [Name, string][] = [
  [f("Nandini"), "Krishnan"],
  [m("Vikram"), "Sethi"],
  [f("Shalini"), "Bhatt"],
  [m("Joseph"), "Mathew"],
  [f("Rukmini"), "Deshpande"],
  [m("Arvind"), "Saxena"],
  [f("Fatima"), "Qureshi"],
  [m("Sanjay"), "Kapoor"],
  [f("Anjali"), "Mukherjee"],
  [m("Ramesh"), "Hegde"],
  [f("Priyanka"), "Thakur"],
  [m("Daniel"), "D'Souza"],
  [f("Swati"), "Agarwal"],
  [m("Mahesh"), "Gaikwad"],
  [f("Leena"), "Varghese"],
];

const STREETS = [
  "Rose Garden Road", "Lake View Street", "Temple Lane", "Station Road", "Hill Crest Avenue",
  "Palm Grove", "Orchard Street", "Mango Lane", "River Side Road", "Park Avenue",
];
const AREAS = ["Kothrud", "Baner", "Aundh", "Viman Nagar", "Wakad", "Hadapsar"];
const BLOOD_TYPES = ["O+", "B+", "A+", "O+", "AB+", "B+", "O-", "A-"];

const address = (i: number) =>
  `${((i * 17) % 90) + 3} ${STREETS[i % STREETS.length]}, ${AREAS[(i * 5) % AREAS.length]}, Pune`;
// No Indian number has a 0 here, so these can't belong to anyone.
const phone = (i: number) => `+91 555${i % 10} 0${String(10000 + ((i * 7919) % 89989)).slice(0, 5)}`;
const born = (year: number, i: number) => new Date(year, (i * 5) % 12, ((i * 11) % 28) + 1);

/** First-come usernames such as "aarav.mehta", with a number when taken. */
function usernames(taken: string[]) {
  const used = new Set(taken);
  return (name: string, surname: string) => {
    const base = `${name}.${surname}`.toLowerCase().replace(/[^a-z.]/g, "");
    let username = base;
    for (let n = 2; used.has(username); n++) username = `${base}${n}`;
    used.add(username);
    return username;
  };
}

export async function refreshPeople() {
  const [parents, students, teachers, subjects, logins, classes] = await Promise.all([
    ParentModel.find().sort({ _id: 1 }).lean(),
    StudentModel.find().sort({ _id: 1 }).lean(),
    TeacherModel.find().sort({ _id: 1 }).lean(),
    SubjectModel.find().sort({ _id: 1 }).lean(),
    UserModel.find().lean(),
    ClassModel.find().lean(),
  ]);
  const year = new Date().getFullYear();

  // The accounts on the sign-in page keep their usernames.
  const quickId = (role: Role) =>
    QUICK_ACCOUNTS[role]
      .map((username) => logins.find((u) => u.role === role && u.username === username))
      .find(Boolean)?._id;
  const quick = { student: quickId("student"), teacher: quickId("teacher"), parent: quickId("parent") };
  const kept = new Set<string | undefined>(Object.values(quick));
  const makeUsername = usernames(logins.filter((u) => kept.has(u._id) || u.role === "admin").map((u) => u.username));

  // The student and the parent on the sign-in page belong to the same family.
  const quickStudent = students.find((s) => s._id === quick.student);
  if (quickStudent && quick.parent && quickStudent.parentId !== quick.parent) {
    // Swap with a child from the same class, so that siblings stay in different ones.
    const siblings = students.filter((s) => s.parentId === quick.parent);
    const other = siblings.find((s) => s.classId === quickStudent.classId) ?? siblings[0];
    if (other) other.parentId = quickStudent.parentId;
    quickStudent.parentId = quick.parent;
  }

  const makeEmail = usernames([]);

  type Update = { id: string; fields: Record<string, unknown> };
  const people: Record<"parent" | "student" | "teacher", Update[]> = { parent: [], student: [], teacher: [] };
  let n = 0;
  const contact = (id: string, name: string, surname: string, username: string, home: string) => ({
    name,
    surname,
    username: kept.has(id) ? username : makeUsername(name, surname),
    email: `${makeEmail(name, surname)}@example.com`,
    phone: phone(++n),
    address: home,
  });

  parents.forEach((parent, p) => {
    const [surname, first, children] = FAMILIES[p % FAMILIES.length];
    const home = address(p);
    people.parent.push({ id: parent._id, fields: contact(parent._id, first, surname, parent.username, home) });
    students
      .filter((s) => s.parentId === parent._id)
      // The student on the sign-in page comes first, so gets the first name.
      .sort((a, b) => Number(b._id === quick.student) - Number(a._id === quick.student))
      .forEach((student, c) => {
        const [name, sex] = children[c] ?? MORE_CHILDREN[(p + c) % MORE_CHILDREN.length];
        const grade = Number(classes.find((k) => k._id === student.classId)?.name.match(/\d+/)?.[0] ?? 3);
        const i = people.student.length;
        people.student.push({
          id: student._id,
          fields: {
            ...contact(student._id, name, surname, student.username, home),
            sex,
            parentId: student.parentId,
            bloodType: BLOOD_TYPES[i % BLOOD_TYPES.length],
            birthday: born(year - grade - 6, i),
            createdAt: new Date(year - Math.min(grade - 1, i % 4) - 1, 5, (i % 20) + 3),
          },
        });
      });
  });

  teachers.forEach((teacher, i) => {
    const [[name, sex], surname] = TEACHERS[i % TEACHERS.length];
    people.teacher.push({
      id: teacher._id,
      fields: {
        ...contact(teacher._id, name, surname, teacher.username, address(i + 40)),
        sex,
        bloodType: BLOOD_TYPES[(i * 3) % BLOOD_TYPES.length],
        birthday: born(year - 28 - ((i * 7) % 26), i + 3),
        createdAt: new Date(year - 1 - (i % 8), 5, (i % 20) + 1),
        // Everybody teaches one subject, and every subject has a teacher.
        ...(subjects.length > 0 && { subjectIds: [subjects[i % subjects.length]._id] }),
      },
    });
  });

  const models: Record<keyof typeof people, AnyModel> = {
    parent: ParentModel,
    student: StudentModel,
    teacher: TeacherModel,
  };
  for (const role of ["parent", "student", "teacher"] as const) {
    const updates = people[role];
    if (updates.length === 0) continue;
    // Clear the unique fields first, so that new values can't clash with old ones.
    for (const step of [
      (u: Update) => ({ username: `_${u.id}`, email: null, phone: null }),
      (u: Update) => u.fields,
    ]) {
      await models[role].bulkWrite(
        updates.map((u) => ({ updateOne: { filter: { _id: u.id }, update: { $set: step(u) } } })),
      );
    }
  }
  const everyone = [...people.parent, ...people.student, ...people.teacher].filter((u) => !kept.has(u.id));
  for (const step of [(u: Update) => `_${u.id}`, (u: Update) => String(u.fields.username)]) {
    await UserModel.bulkWrite(
      everyone.map((u) => ({
        updateOne: { filter: { _id: u.id }, update: { $set: { username: step(u) } } },
      })),
    );
  }
  await SubjectModel.updateOne({ name: "Physical Ed" }, { name: "Physical Education" });
}

/* TIMETABLE AND RECORDS */

// Start and end of each period, in minutes since midnight.
const PERIODS = [
  [510, 560],
  [565, 615],
  [635, 685],
  [690, 740],
  [800, 850],
  [855, 905],
];

/** `minutes` past midnight, `days` from today. */
function at(days: number, minutes: number) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, 0, minutes);
}
const isWeekday = (date: Date) => date.getDay() >= 1 && date.getDay() <= 5;

// Month and day, for the holidays that fall on the same date every year.
const HOLIDAYS = ["1-1", "1-26", "8-15", "10-2", "12-25"];
const isSchoolDay = (date: Date) =>
  isWeekday(date) && !HOLIDAYS.includes(`${date.getMonth() + 1}-${date.getDate()}`);

const PAST_DAYS = 35;
const COMING_DAYS = 21;

export async function fillSchedule() {
  const [classes, teachers, subjects, students] = await Promise.all([
    ClassModel.find().sort({ _id: 1 }).lean(),
    TeacherModel.find().sort({ _id: 1 }).lean(),
    SubjectModel.find().sort({ _id: 1 }).lean(),
    StudentModel.find().sort({ _id: 1 }).lean(),
  ]);

  // Every period moves the teachers on by one class, so nobody is double-booked.
  const slots: { id: number; dayIndex: number; period: number; classId: number; subject: string }[] = [];
  const lessonRows: Record<string, unknown>[] = [];
  for (let slot = 0; slot < DAYS.length * PERIODS.length; slot++) {
    const dayIndex = Math.floor(slot / PERIODS.length);
    const period = slot % PERIODS.length;
    for (let c = 0; c < classes.length; c++) {
      const teacher = teachers[(slot + c) % teachers.length];
      const subject =
        subjects.find((s) => s._id === teacher.subjectIds[slot % (teacher.subjectIds.length || 1)]) ??
        subjects[(slot + c) % subjects.length];
      lessonRows.push({
        name: `${subject.name} ${classes[c].name}`,
        day: DAYS[dayIndex],
        startTime: at(0, PERIODS[period][0]),
        endTime: at(0, PERIODS[period][1]),
        subjectId: subject._id,
        classId: classes[c]._id,
        teacherId: teacher._id,
      });
      slots.push({ id: 0, dayIndex, period, classId: classes[c]._id, subject: subject.name });
    }
  }
  (await insertAll(LessonModel, lessonRows)).forEach((id, i) => (slots[i].id = id));

  // Each student does about as well, and turns up about as often, every time.
  const traits = new Map(
    students.map((s, i) => [s._id, { ability: 62 + ((i * 13) % 30), presence: 0.9 + ((i * 7) % 10) / 100 }]),
  );
  const inClass = (classId: number) => students.filter((s) => s.classId === classId);

  const attendance: Record<string, unknown>[] = [];
  const exams: Record<string, unknown>[] = [];
  const assignments: Record<string, unknown>[] = [];
  const examFor: { classId: number; past: boolean }[] = [];
  const assignmentFor: typeof examFor = [];
  let turn = 0;
  for (let days = -PAST_DAYS; days <= COMING_DAYS; days++) {
    const date = at(days, 0);
    if (!isSchoolDay(date)) continue;
    const today = slots.filter((s) => s.dayIndex === date.getDay() - 1);

    if (days < 0) {
      for (const lesson of today.filter((s) => s.period === 0)) {
        for (const student of inClass(lesson.classId)) {
          attendance.push({
            date: at(days, PERIODS[0][0]),
            present: Math.random() < traits.get(student._id)!.presence,
            studentId: student._id,
            lessonId: lesson.id,
          });
        }
      }
    }

    // One exam and one assignment a day, for the classes in turn.
    const forClass = (offset: number, step: number) => {
      const classId = classes[(turn + offset) % classes.length]._id;
      const lessons = today.filter((s) => s.classId === classId);
      return lessons[(turn * step) % lessons.length];
    };
    const exam = forClass(0, 1);
    exams.push({
      title: `${exam.subject} ${["unit test", "quiz", "term exam"][turn % 3]}`,
      startTime: at(days, PERIODS[exam.period][0]),
      endTime: at(days, PERIODS[exam.period][1]),
      lessonId: exam.id,
    });
    examFor.push({ classId: exam.classId, past: days < 0 });
    const task = forClass(Math.ceil(classes.length / 2), 5);
    assignments.push({
      title: `${task.subject} ${["worksheet", "project", "reading", "exercises"][turn % 4]}`,
      startDate: at(days - 5, PERIODS[task.period][0]),
      dueDate: at(days, PERIODS[task.period][0]),
      lessonId: task.id,
    });
    assignmentFor.push({ classId: task.classId, past: days < 0 });
    turn++;
  }
  await insertAll(AttendanceModel, attendance);
  const examIds = await insertAll(ExamModel, exams);
  const assignmentIds = await insertAll(AssignmentModel, assignments);

  const results: Record<string, unknown>[] = [];
  const mark = (row: (typeof examFor)[number], link: Record<string, number>) => {
    if (!row.past) return;
    for (const student of inClass(row.classId)) {
      const score = traits.get(student._id)!.ability + Math.round(Math.random() * 16 - 8);
      results.push({ score: Math.min(100, score), studentId: student._id, ...link });
    }
  };
  // In date order, because the newest results are shown first.
  examIds.forEach((examId, i) => {
    mark(examFor[i], { examId });
    mark(assignmentFor[i], { assignmentId: assignmentIds[i] });
  });
  await insertAll(ResultModel, results);

  const events: [number, string, string, number, number][] = [
    [-6, "Inter-house quiz", "Four houses, one trophy.", 600, 720],
    [1, "Library open late", "A quiet place to study, for every class.", 915, 1020],
    [2, "Football match", "Come and support the school team on the main ground.", 930, 1020],
    [4, "Book fair", "New and second-hand books in the entrance hall.", 540, 900],
    [8, "Science fair", "Student projects on show in the main hall.", 600, 840],
    [10, "Parents’ evening", "Meet the teachers and talk about progress.", 1020, 1200],
    [15, "Music concert", "Choir and orchestra in the main hall.", 1050, 1170],
    [18, "Sports day", "Races, relays and team games on the main ground.", 510, 900],
  ];
  await insertAll(
    EventModel,
    events.map(([wanted, title, description, start, end]) => {
      let days = wanted;
      while (!isSchoolDay(at(days, 0))) days++;
      return { title, description, startTime: at(days, start), endTime: at(days, end), classId: null };
    }),
  );
}

export async function fillAnnouncements() {
  const classes = await ClassModel.find().sort({ _id: 1 }).lean();
  const notices: [number, string, string, number | null][] = [
    [0, "Parents’ evening: book your slot", "Choose a time with each teacher at the front office or by phone.", null],
    [-1, "Sports day teams are up", "House lists are on the notice board. Practice starts this week.", null],
    [-2, "New books in the library", "Over two hundred new titles, from picture books to science.", null],
    [-4, "Class trip to the planetarium", "Please return the signed permission slip to the class teacher.", 0],
    [-5, "Bring your art supplies", "Paints, brushes and an apron are needed for the next art lesson.", 1],
    [-7, "Science fair entries open", "Work alone or in pairs. Give your idea to your science teacher.", null],
    [-9, "Lost and found", "Bottles, jackets and one tennis racket are waiting at the front office.", null],
  ];
  await insertAll(
    AnnouncementModel,
    notices.map(([days, title, description, c]) => ({
      title,
      description,
      date: at(days, 9 * 60),
      classId: c === null ? null : classes[c]?._id ?? null,
    })),
  );
}

async function main() {
  if (!process.argv.includes("--replace")) {
    throw new Error(
      "This overwrites people's details and deletes all lessons, exams, assignments, results, attendance, events and announcements. Add --replace to go ahead.",
    );
  }
  await connectDB();
  const [classCount, teacherCount, subjectCount] = await Promise.all([
    ClassModel.countDocuments(),
    TeacherModel.countDocuments(),
    SubjectModel.countDocuments(),
  ]);
  if (!classCount || !subjectCount || teacherCount < classCount) {
    throw new Error("Needs classes, subjects, and at least one teacher per class. Nothing was changed.");
  }
  await refreshPeople();
  for (const model of [
    AttendanceModel, ResultModel, ExamModel, AssignmentModel, EventModel, AnnouncementModel, LessonModel,
  ]) {
    await (model as AnyModel).deleteMany({});
  }
  await fillSchedule();
  await fillAnnouncements();
  console.log("Demo data created.");
}

if (process.argv[1]?.endsWith("demo-data.ts")) {
  main()
    .catch((err) => {
      console.error(err instanceof Error ? err.message : err);
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}
