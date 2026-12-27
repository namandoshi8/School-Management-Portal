"use server";

import type { Model } from "mongoose";
import { ZodError } from "zod";
import {
  announcementSchema,
  assignmentSchema,
  attendanceSchema,
  classSchema,
  ClassSchema,
  eventSchema,
  examSchema,
  lessonSchema,
  parentSchema,
  ParentSchema,
  resultSchema,
  ExamSchema,
  studentSchema,
  StudentSchema,
  subjectSchema,
  SubjectSchema,
  teacherSchema,
  TeacherSchema,
} from "./formValidationSchemas";
import { randomUUID } from "crypto";
import connectDB from "./db/connect";
import {
  AnnouncementModel,
  AssignmentModel,
  AttendanceModel,
  ClassModel,
  EventModel,
  ExamModel,
  GradeModel,
  LessonModel,
  nextId,
  ParentModel,
  ResultModel,
  SessionModel,
  StudentModel,
  SubjectModel,
  TeacherModel,
  UserModel,
} from "./db/models";
import { DAYS, type Role } from "./db/types";
import { hashPassword } from "./password";
import { isQuickAccount } from "./quickAccounts";
import { getCurrentUser, type CurrentUser } from "./session";

type CurrentState = { success: boolean; error: boolean; message?: string };

/** An error whose message is safe and useful to show to the user. */
class UserError extends Error {}

function explain(err: unknown) {
  if (err instanceof UserError) return err.message;
  if (err instanceof ZodError) return err.issues[0]?.message;
  if (err && typeof err === "object" && "code" in err && err.code === 11000) {
    const field = Object.keys((err as any).keyPattern ?? {})[0];
    return `That ${field && field !== "_id" ? field : "record"} is already in use.`;
  }
  return "Something went wrong!";
}

/**
 * Runs a mutation for users with one of the given roles. Server actions are
 * public endpoints, so each one has to check the caller and parse its input.
 */
async function mutate(
  roles: Role[],
  fn: (user: CurrentUser) => Promise<void>,
): Promise<CurrentState> {
  try {
    const user = await getCurrentUser();
    if (!user || !roles.includes(user.role)) throw new UserError("You are not allowed to do that.");
    await connectDB();
    await fn(user);
    return { success: true, error: false };
  } catch (err) {
    if (!(err instanceof UserError || err instanceof ZodError)) console.error(err);
    return { success: false, error: true, message: explain(err) };
  }
}

// MongoDB has no foreign keys, so references are checked here.
async function assertExists(model: Model<any>, id: string | number) {
  if (!(await model.exists({ _id: id }))) {
    throw new UserError(`${model.modelName} "${id}" does not exist.`);
  }
}

async function assertUnused(
  model: Model<any>,
  filter: Record<string, unknown>,
) {
  if (await model.exists(filter)) {
    throw new UserError(
      `This can't be deleted while it still has ${model.modelName.toLowerCase()} records.`
    );
  }
}

function assertMatched({ matchedCount }: { matchedCount: number }) {
  if (matchedCount === 0) throw new UserError("Record not found.");
}

function numericId(data: FormData) {
  const id = Number(data.get("id") || NaN);
  if (!Number.isInteger(id)) throw new UserError("Invalid id.");
  return id;
}

/* LOGINS */

/** Creates a login plus its profile, removing the login if the profile fails. */
async function createWithLogin(
  role: Role,
  username: string,
  password: string | undefined,
  createProfile: (id: string) => Promise<unknown>,
) {
  if (!password) throw new UserError("A password is required.");
  const id = randomUUID();
  await UserModel.create({
    _id: id,
    username,
    role,
    passwordHash: await hashPassword(password),
  });
  try {
    await createProfile(id);
  } catch (err) {
    await UserModel.deleteOne({ _id: id });
    throw err;
  }
}

/** Updates a login plus its profile, restoring the login if the profile fails. */
async function updateWithLogin(
  role: Role,
  id: string,
  username: string,
  password: string | undefined,
  updateProfile: () => Promise<{ matchedCount: number }>,
) {
  const existing = await UserModel.findOne({ _id: id, role }).lean();
  if (
    existing &&
    isQuickAccount(existing.username) &&
    (password || username !== existing.username)
  ) {
    throw new UserError(
      "This account is used on the sign-in page, so its username and password can't be changed."
    );
  }

  const previous = await UserModel.findOneAndUpdate(
    { _id: id, role },
    {
      username,
      ...(password && {
        passwordHash: await hashPassword(password),
        failedLogins: 0,
        lockedUntil: null,
      }),
    },
    { returnDocument: "before" },
  ).lean();
  if (!previous) throw new UserError("Login not found.");

  try {
    assertMatched(await updateProfile());
  } catch (err) {
    await UserModel.updateOne(
      { _id: id },
      { username: previous.username, passwordHash: previous.passwordHash },
    );
    throw err;
  }
  // A new password signs the user out everywhere.
  if (password) await SessionModel.deleteMany({ userId: id });
}

async function deleteLogin(id: string) {
  const user = await UserModel.findById(id).lean();
  if (user && isQuickAccount(user.username)) {
    throw new UserError("This account is used on the sign-in page, so it can't be deleted.");
  }
  await UserModel.deleteOne({ _id: id });
  await SessionModel.deleteMany({ userId: id });
}

/* SUBJECTS */

async function setSubjectTeachers(subjectId: number, teacherIds: string[]) {
  await TeacherModel.updateMany(
    { subjectIds: subjectId, _id: { $nin: teacherIds } },
    { $pull: { subjectIds: subjectId } },
  );
  await TeacherModel.updateMany(
    { _id: { $in: teacherIds } },
    { $addToSet: { subjectIds: subjectId } },
  );
}

export const createSubject = async (
  currentState: CurrentState,
  input: SubjectSchema,
) =>
  mutate(["admin"], async () => {
    const data = subjectSchema.parse(input);
    const id = await nextId("Subject");
    await SubjectModel.create({ _id: id, name: data.name });
    await setSubjectTeachers(id, data.teachers);
  });

export const updateSubject = async (
  currentState: CurrentState,
  input: SubjectSchema,
) =>
  mutate(["admin"], async () => {
    const data = subjectSchema.required({ id: true }).parse(input);
    assertMatched(
      await SubjectModel.updateOne({ _id: data.id }, { name: data.name }),
    );
    await setSubjectTeachers(data.id, data.teachers);
  });

export const deleteSubject = async (
  currentState: CurrentState,
  data: FormData,
) =>
  mutate(["admin"], async () => {
    const id = numericId(data);
    await assertUnused(LessonModel, { subjectId: id });
    await SubjectModel.deleteOne({ _id: id });
    await setSubjectTeachers(id, []);
  });

/* CLASSES */

async function classFields(data: ClassSchema) {
  const supervisorId = data.supervisorId || null;
  await assertExists(GradeModel, data.gradeId);
  if (supervisorId) await assertExists(TeacherModel, supervisorId);
  return {
    name: data.name,
    capacity: data.capacity,
    gradeId: data.gradeId,
    supervisorId,
  };
}

export const createClass = async (
  currentState: CurrentState,
  input: ClassSchema,
) =>
  mutate(["admin"], async () => {
    const fields = await classFields(classSchema.parse(input));
    await ClassModel.create({ _id: await nextId("Class"), ...fields });
  });

export const updateClass = async (
  currentState: CurrentState,
  input: ClassSchema,
) =>
  mutate(["admin"], async () => {
    const data = classSchema.required({ id: true }).parse(input);
    assertMatched(
      await ClassModel.updateOne({ _id: data.id }, await classFields(data)),
    );
  });

export const deleteClass = async (currentState: CurrentState, data: FormData) =>
  mutate(["admin"], async () => {
    const id = numericId(data);
    await assertUnused(LessonModel, { classId: id });
    await assertUnused(StudentModel, { classId: id });
    await ClassModel.deleteOne({ _id: id });
    await EventModel.updateMany({ classId: id }, { classId: null });
    await AnnouncementModel.updateMany({ classId: id }, { classId: null });
  });

/* TEACHERS */

function personFields(data: TeacherSchema | StudentSchema) {
  return {
    username: data.username,
    name: data.name,
    surname: data.surname,
    email: data.email || null,
    phone: data.phone || null,
    address: data.address,
    // The forms only send an image when a new one was uploaded.
    ...(data.img && { img: data.img }),
    bloodType: data.bloodType,
    sex: data.sex,
    birthday: data.birthday,
  };
}

async function teacherFields(data: TeacherSchema) {
  const subjectIds = Array.from(new Set((data.subjects ?? []).map(Number)));
  for (const id of subjectIds) await assertExists(SubjectModel, id);
  return { ...personFields(data), subjectIds };
}

export const createTeacher = async (
  currentState: CurrentState,
  input: TeacherSchema,
) =>
  mutate(["admin"], async () => {
    const data = teacherSchema.parse(input);
    const fields = await teacherFields(data);
    await createWithLogin("teacher", data.username, data.password, (id) =>
      TeacherModel.create({ _id: id, ...fields }),
    );
  });

export const updateTeacher = async (
  currentState: CurrentState,
  input: TeacherSchema,
) =>
  mutate(["admin"], async () => {
    const data = teacherSchema.required({ id: true }).parse(input);
    const fields = await teacherFields(data);
    await updateWithLogin(
      "teacher",
      data.id,
      data.username,
      data.password,
      () =>
        TeacherModel.updateOne({ _id: data.id }, fields, {
          runValidators: true,
        }),
    );
  });

export const deleteTeacher = async (
  currentState: CurrentState,
  data: FormData,
) =>
  mutate(["admin"], async () => {
    const id = String(data.get("id"));
    await assertExists(TeacherModel, id);
    await assertUnused(LessonModel, { teacherId: id });
    await deleteLogin(id);
    await TeacherModel.deleteOne({ _id: id });
    await ClassModel.updateMany({ supervisorId: id }, { supervisorId: null });
  });

/* STUDENTS */

async function studentFields(data: StudentSchema) {
  await assertExists(GradeModel, data.gradeId);
  await assertExists(ClassModel, data.classId);
  await assertExists(ParentModel, data.parentId);
  return {
    ...personFields(data),
    gradeId: data.gradeId,
    classId: data.classId,
    parentId: data.parentId,
  };
}

export const createStudent = async (
  currentState: CurrentState,
  input: StudentSchema,
) =>
  mutate(["admin"], async () => {
    const data = studentSchema.parse(input);
    const fields = await studentFields(data);

    const classItem = await ClassModel.findById(data.classId).lean();
    const enrolled = await StudentModel.countDocuments({
      classId: data.classId,
    });
    if (classItem && enrolled >= classItem.capacity) {
      throw new UserError("That class is full.");
    }

    await createWithLogin("student", data.username, data.password, (id) =>
      StudentModel.create({ _id: id, ...fields }),
    );
  });

export const updateStudent = async (
  currentState: CurrentState,
  input: StudentSchema,
) =>
  mutate(["admin"], async () => {
    const data = studentSchema.required({ id: true }).parse(input);
    const fields = await studentFields(data);
    await updateWithLogin(
      "student",
      data.id,
      data.username,
      data.password,
      () =>
        StudentModel.updateOne({ _id: data.id }, fields, {
          runValidators: true,
        }),
    );
  });

export const deleteStudent = async (
  currentState: CurrentState,
  data: FormData,
) =>
  mutate(["admin"], async () => {
    const id = String(data.get("id"));
    await assertExists(StudentModel, id);
    await assertUnused(ResultModel, { studentId: id });
    await assertUnused(AttendanceModel, { studentId: id });
    await deleteLogin(id);
    await StudentModel.deleteOne({ _id: id });
  });

/* EXAMS */

/** Teachers may only manage exams for their own lessons. */
async function assertLessonAccess(user: CurrentUser, lessonId: number) {
  const allowed = await LessonModel.exists({
    _id: lessonId,
    ...(user.role === "teacher" && { teacherId: user.id }),
  });
  if (!allowed) throw new UserError("You can only do this for your own lessons.");
}

async function assertExamAccess(user: CurrentUser, examId: number) {
  const exam = await ExamModel.findById(examId).lean();
  if (!exam) throw new UserError("Exam not found.");
  await assertLessonAccess(user, exam.lessonId);
}

export const createExam = async (
  currentState: CurrentState,
  input: ExamSchema,
) =>
  mutate(["admin", "teacher"], async (user) => {
    const { title, startTime, endTime, lessonId } = examSchema.parse(input);
    if (endTime <= startTime) throw new UserError("The end must be after the start!");
    await assertLessonAccess(user, lessonId);
    await ExamModel.create({
      _id: await nextId("Exam"),
      title,
      startTime,
      endTime,
      lessonId,
    });
  });

export const updateExam = async (
  currentState: CurrentState,
  input: ExamSchema,
) =>
  mutate(["admin", "teacher"], async (user) => {
    const { id, title, startTime, endTime, lessonId } = examSchema
      .required({ id: true })
      .parse(input);
    await assertExamAccess(user, id);
    if (endTime <= startTime) throw new UserError("The end must be after the start!");
    await assertLessonAccess(user, lessonId);
    await ExamModel.updateOne(
      { _id: id },
      { title, startTime, endTime, lessonId },
    );
  });

export const deleteExam = async (currentState: CurrentState, data: FormData) =>
  mutate(["admin", "teacher"], async (user) => {
    const id = numericId(data);
    await assertExamAccess(user, id);
    await ExamModel.deleteOne({ _id: id });
    await ResultModel.updateMany({ examId: id }, { examId: null });
  });

/* PARENTS */

const parentFields = (data: ParentSchema) => ({
  username: data.username,
  name: data.name,
  surname: data.surname,
  email: data.email || null,
  phone: data.phone,
  address: data.address,
});

export const createParent = async (currentState: CurrentState, input: unknown) =>
  mutate(["admin"], async () => {
    const data = parentSchema.parse(input);
    await createWithLogin("parent", data.username, data.password, (id) =>
      ParentModel.create({ _id: id, ...parentFields(data) })
    );
  });

export const updateParent = async (currentState: CurrentState, input: unknown) =>
  mutate(["admin"], async () => {
    const data = parentSchema.required({ id: true }).parse(input);
    await updateWithLogin("parent", data.id, data.username, data.password, () =>
      ParentModel.updateOne({ _id: data.id }, parentFields(data), {
        runValidators: true,
      })
    );
  });

export const deleteParent = async (currentState: CurrentState, data: FormData) =>
  mutate(["admin"], async () => {
    const id = String(data.get("id"));
    await assertExists(ParentModel, id);
    await assertUnused(StudentModel, { parentId: id });
    await deleteLogin(id);
    await ParentModel.deleteOne({ _id: id });
  });

/* LESSONS, ASSIGNMENTS, RESULTS, EVENTS, ANNOUNCEMENTS */

/** Creates the record, or updates it when the form carried an id. */
async function save(
  model: Model<any>,
  id: number | undefined,
  fields: Record<string, unknown>
) {
  if (id === undefined) {
    await model.create({ _id: await nextId(model.modelName), ...fields });
  } else {
    assertMatched(
      await model.updateOne({ _id: id }, fields, { runValidators: true })
    );
  }
}

export const saveLesson = async (currentState: CurrentState, input: unknown) =>
  mutate(["admin"], async () => {
    const { id, ...fields } = lessonSchema.parse(input);
    await assertExists(SubjectModel, fields.subjectId);
    await assertExists(ClassModel, fields.classId);
    await assertExists(TeacherModel, fields.teacherId);
    await save(LessonModel, id, fields);
  });

export const deleteLesson = async (currentState: CurrentState, data: FormData) =>
  mutate(["admin"], async () => {
    const id = numericId(data);
    await assertUnused(ExamModel, { lessonId: id });
    await assertUnused(AssignmentModel, { lessonId: id });
    await assertUnused(AttendanceModel, { lessonId: id });
    await LessonModel.deleteOne({ _id: id });
  });

async function assertAssignmentAccess(user: CurrentUser, id: number) {
  const assignment = await AssignmentModel.findById(id).lean();
  if (!assignment) throw new UserError("Assignment not found.");
  await assertLessonAccess(user, assignment.lessonId);
}

export const saveAssignment = async (
  currentState: CurrentState,
  input: unknown
) =>
  mutate(["admin", "teacher"], async (user) => {
    const { id, ...fields } = assignmentSchema.parse(input);
    if (id !== undefined) await assertAssignmentAccess(user, id);
    await assertLessonAccess(user, fields.lessonId);
    await save(AssignmentModel, id, fields);
  });

export const deleteAssignment = async (
  currentState: CurrentState,
  data: FormData
) =>
  mutate(["admin", "teacher"], async (user) => {
    const id = numericId(data);
    await assertAssignmentAccess(user, id);
    await AssignmentModel.deleteOne({ _id: id });
    await ResultModel.updateMany({ assignmentId: id }, { assignmentId: null });
  });

async function assertResultAccess(user: CurrentUser, id: number) {
  const result = await ResultModel.findById(id).lean();
  if (!result) throw new UserError("Result not found.");
  if (result.examId) await assertExamAccess(user, result.examId);
  else if (result.assignmentId) {
    await assertAssignmentAccess(user, result.assignmentId);
  } else if (user.role !== "admin") {
    throw new UserError("Only an admin can change this result.");
  }
}

export const saveResult = async (currentState: CurrentState, input: unknown) =>
  mutate(["admin", "teacher"], async (user) => {
    const { id, studentId, assessment, score } = resultSchema.parse(input);
    if (id !== undefined) await assertResultAccess(user, id);

    const [kind, rawId] = assessment.split(":");
    const examId = kind === "exam" ? Number(rawId) : null;
    const assignmentId = kind === "assignment" ? Number(rawId) : null;
    if (examId) await assertExamAccess(user, examId);
    if (assignmentId) await assertAssignmentAccess(user, assignmentId);
    await assertExists(StudentModel, studentId);
    if (id === undefined) {
      const assessed = examId
        ? await ExamModel.findById(examId).lean()
        : await AssignmentModel.findById(assignmentId).lean();
      const student = await StudentModel.findById(studentId).lean();
      const lesson = await LessonModel.findById(assessed?.lessonId).lean();
      if (lesson?.classId !== student?.classId) {
        throw new UserError("That student isn't in the class this was set for.");
      }
    }

    await save(ResultModel, id, { studentId, score, examId, assignmentId });
  });

export const deleteResult = async (currentState: CurrentState, data: FormData) =>
  mutate(["admin", "teacher"], async (user) => {
    const id = numericId(data);
    await assertResultAccess(user, id);
    await ResultModel.deleteOne({ _id: id });
  });

export const saveEvent = async (currentState: CurrentState, input: unknown) =>
  mutate(["admin"], async () => {
    const { id, ...fields } = eventSchema.parse(input);
    if (fields.classId !== null) await assertExists(ClassModel, fields.classId);
    await save(EventModel, id, fields);
  });

export const deleteEvent = async (currentState: CurrentState, data: FormData) =>
  mutate(["admin"], async () => {
    await EventModel.deleteOne({ _id: numericId(data) });
  });

export const saveAnnouncement = async (
  currentState: CurrentState,
  input: unknown
) =>
  mutate(["admin"], async () => {
    const { id, ...fields } = announcementSchema.parse(input);
    if (fields.classId !== null) await assertExists(ClassModel, fields.classId);
    await save(AnnouncementModel, id, fields);
  });

export const deleteAnnouncement = async (
  currentState: CurrentState,
  data: FormData
) =>
  mutate(["admin"], async () => {
    await AnnouncementModel.deleteOne({ _id: numericId(data) });
  });

/* ATTENDANCE */

/** Saves the register for one lesson on one day, replacing any earlier marks. */
export const saveAttendance = async (
  currentState: CurrentState,
  formData: FormData
) =>
  mutate(["admin", "teacher"], async (user) => {
    const data = attendanceSchema.parse({
      lessonId: formData.get("lessonId"),
      date: formData.get("date"),
      present: formData.getAll("present"),
    });
    await assertLessonAccess(user, data.lessonId);
    const lesson = (await LessonModel.findById(data.lessonId).lean())!;

    const [y, m, d] = data.date.split("-").map(Number);
    const start = new Date(y, m - 1, d);
    const end = new Date(y, m - 1, d + 1);
    if (DAYS[start.getDay() - 1] !== lesson.day) {
      throw new UserError("This lesson isn't on that day.");
    }
    if (start > new Date()) throw new UserError("That day hasn't happened yet.");

    const students = await StudentModel.find({ classId: lesson.classId })
      .select("_id")
      .lean();
    for (const { _id: studentId } of students) {
      const present = data.present.includes(studentId);
      const filter = {
        studentId,
        lessonId: lesson._id,
        date: { $gte: start, $lt: end },
      };
      const { matchedCount } = await AttendanceModel.updateMany(filter, { present });
      if (matchedCount === 0) {
        await AttendanceModel.create({
          _id: await nextId("Attendance"),
          studentId,
          lessonId: lesson._id,
          date: new Date(
            y, m - 1, d,
            lesson.startTime.getHours(),
            lesson.startTime.getMinutes()
          ),
          present,
        });
      }
    }
  });
