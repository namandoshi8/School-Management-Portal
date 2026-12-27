import mongoose, { Model, Schema, SchemaDefinition } from "mongoose";
import { DAYS, ROLES, USER_SEXES } from "./types";
import type * as T from "./types";

// Documents are stored with `_id` in place of `id`. People have string ids,
// everything else has sequential numeric ids (see nextId).
type Doc<D extends { id: string | number }> = Omit<D, "id"> & { _id: D["id"] };

type Virtual = {
  ref: string;
  localField: string;
  foreignField: string;
  justOne?: boolean;
  count?: boolean;
};

// Let `required` accept empty strings; the forms allow some, e.g. for address.
Schema.Types.String.checkRequired((value) => typeof value === "string");

const str = { type: String, required: true };
const num = { type: Number, required: true };
const date = { type: Date, required: true };
const optionalStr = { type: String, default: null };
const optionalNum = { type: Number, default: null };

function define<D extends { id: string | number }>(
  name: string,
  definition: SchemaDefinition,
  virtuals: Record<string, Virtual> = {},
  configure?: (schema: Schema) => void,
): Model<Doc<D>> {
  // Reuse the compiled model across dev hot reloads.
  if (mongoose.models[name]) {
    return mongoose.models[name] as unknown as Model<Doc<D>>;
  }

  const schema = new Schema(definition, { versionKey: false, id: false });
  for (const [key, options] of Object.entries(virtuals)) {
    schema.virtual(key, options);
  }
  configure?.(schema);
  return mongoose.model(name, schema) as unknown as Model<Doc<D>>;
}

const one = (ref: string, localField: string): Virtual => ({
  ref,
  localField,
  foreignField: "_id",
  justOne: true,
});
const many = (ref: string, foreignField: string): Virtual => ({
  ref,
  localField: "_id",
  foreignField,
});
const count = (ref: string, foreignField: string): Virtual => ({
  ...many(ref, foreignField),
  count: true,
});

// Unique only when present, so any number of people can have no email/phone.
const uniqueIfSet = (field: string) => (schema: Schema) => {
  schema.index(
    { [field]: 1 },
    { unique: true, partialFilterExpression: { [field]: { $type: "string" } } },
  );
};
const uniqueContacts = (schema: Schema) => {
  uniqueIfSet("email")(schema);
  uniqueIfSet("phone")(schema);
};

export const AdminModel = define<T.Admin>("Admin", {
  _id: str,
  username: { ...str, unique: true },
});

const person = {
  _id: str,
  username: { ...str, unique: true },
  name: str,
  surname: str,
  email: optionalStr,
  phone: optionalStr,
  address: str,
  createdAt: { type: Date, default: () => new Date() },
};
const profile = {
  img: optionalStr,
  bloodType: str,
  sex: { ...str, enum: USER_SEXES },
  birthday: date,
};

export const StudentModel = define<T.Student>(
  "Student",
  {
    ...person,
    ...profile,
    parentId: { ...str, index: true },
    classId: { ...num, index: true },
    gradeId: num,
  },
  { class: one("Class", "classId") },
  uniqueContacts,
);

export const TeacherModel = define<T.Teacher>(
  "Teacher",
  {
    ...person,
    ...profile,
    subjectIds: { type: [Number], default: [], index: true },
  },
  {
    subjects: { ref: "Subject", localField: "subjectIds", foreignField: "_id" },
    classes: many("Class", "supervisorId"),
    lessonCount: count("Lesson", "teacherId"),
    classCount: count("Class", "supervisorId"),
  },
  uniqueContacts,
);

export const ParentModel = define<T.Parent>(
  "Parent",
  { ...person, phone: str },
  { students: many("Student", "parentId") },
  uniqueContacts,
);

export const GradeModel = define<T.Grade>("Grade", {
  _id: num,
  level: { ...num, unique: true },
});

export const ClassModel = define<T.Class>(
  "Class",
  {
    _id: num,
    name: { ...str, unique: true },
    capacity: num,
    supervisorId: { ...optionalStr, index: true },
    gradeId: num,
  },
  {
    supervisor: one("Teacher", "supervisorId"),
    grade: one("Grade", "gradeId"),
    lessonCount: count("Lesson", "classId"),
    studentCount: count("Student", "classId"),
  },
);

export const SubjectModel = define<T.Subject>(
  "Subject",
  { _id: num, name: { ...str, unique: true } },
  { teachers: many("Teacher", "subjectIds") },
);

export const LessonModel = define<T.Lesson>(
  "Lesson",
  {
    _id: num,
    name: str,
    day: { ...str, enum: DAYS },
    startTime: date,
    endTime: date,
    subjectId: { ...num, index: true },
    classId: { ...num, index: true },
    teacherId: { ...str, index: true },
  },
  {
    subject: one("Subject", "subjectId"),
    class: one("Class", "classId"),
    teacher: one("Teacher", "teacherId"),
  },
);

export const ExamModel = define<T.Exam>(
  "Exam",
  {
    _id: num,
    title: str,
    startTime: date,
    endTime: date,
    lessonId: { ...num, index: true },
  },
  { lesson: one("Lesson", "lessonId") },
);

export const AssignmentModel = define<T.Assignment>(
  "Assignment",
  {
    _id: num,
    title: str,
    startDate: date,
    dueDate: date,
    lessonId: { ...num, index: true },
  },
  { lesson: one("Lesson", "lessonId") },
);

export const ResultModel = define<T.Result>(
  "Result",
  {
    _id: num,
    score: num,
    examId: { ...optionalNum, index: true },
    assignmentId: { ...optionalNum, index: true },
    studentId: { ...str, index: true },
  },
  {
    student: one("Student", "studentId"),
    exam: one("Exam", "examId"),
    assignment: one("Assignment", "assignmentId"),
  },
);

export const AttendanceModel = define<T.Attendance>("Attendance", {
  _id: num,
  date: { ...date, index: true },
  present: { type: Boolean, required: true },
  studentId: { ...str, index: true },
  lessonId: num,
});

export const EventModel = define<T.Event>(
  "Event",
  {
    _id: num,
    title: str,
    description: str,
    startTime: { ...date, index: true },
    endTime: date,
    classId: optionalNum,
  },
  { class: one("Class", "classId") },
);

export const AnnouncementModel = define<T.Announcement>(
  "Announcement",
  {
    _id: num,
    title: str,
    description: str,
    date: { ...date, index: true },
    classId: optionalNum,
  },
  { class: one("Class", "classId") },
);

export const UserModel = define<T.User>("User", {
  _id: str,
  username: { ...str, unique: true },
  role: { ...str, enum: ROLES },
  passwordHash: optionalStr,
  failedLogins: { type: Number, default: 0 },
  lockedUntil: { type: Date, default: null },
});

export const SessionModel = define<T.Session>("Session", {
  _id: str,
  userId: { ...str, index: true },
  // MongoDB removes sessions once they expire.
  expiresAt: { ...date, index: { expires: 0 } },
});

type Counter = { id: string; seq: number };
export const CounterModel = define<Counter>("Counter", { _id: str, seq: num });

/** Next sequential numeric id for a collection, e.g. nextId("Subject"). */
export async function nextId(modelName: string): Promise<number> {
  const counter = await CounterModel.findOneAndUpdate(
    { _id: modelName },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after" },
  ).lean();
  return counter!.seq;
}
