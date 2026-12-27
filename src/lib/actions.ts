"use server";

import type { Model } from "mongoose";
import {
  classSchema,
  ClassSchema,
  examSchema,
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
import type { Role } from "./db/types";
import { hashPassword } from "./password";
import { getCurrentUser, type CurrentUser } from "./session";

type CurrentState = { success: boolean; error: boolean };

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
    if (!user || !roles.includes(user.role)) throw new Error("Not allowed");
    await connectDB();
    await fn(user);
    return { success: true, error: false };
  } catch (err) {
    console.error(err);
    return { success: false, error: true };
  }
}

// MongoDB has no foreign keys, so references are checked here.
async function assertExists(model: Model<any>, id: string | number) {
  if (!(await model.exists({ _id: id }))) {
    throw new Error(`${model.modelName} ${id} does not exist`);
  }
}

async function assertUnused(
  model: Model<any>,
  filter: Record<string, unknown>,
) {
  if (await model.exists(filter)) {
    throw new Error(`Still referenced by ${model.modelName}`);
  }
}

function assertMatched({ matchedCount }: { matchedCount: number }) {
  if (matchedCount === 0) throw new Error("Record not found");
}

function numericId(data: FormData) {
  const id = Number(data.get("id") || NaN);
  if (!Number.isInteger(id)) throw new Error("Invalid id");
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
  if (!password) throw new Error("A password is required");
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
  if (!previous) throw new Error("Login not found");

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
      throw new Error("Class is full");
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
  if (!allowed) throw new Error("Lesson not found or not yours");
}

async function assertExamAccess(user: CurrentUser, examId: number) {
  const exam = await ExamModel.findById(examId).lean();
  if (!exam) throw new Error("Exam not found");
  await assertLessonAccess(user, exam.lessonId);
}

export const createExam = async (
  currentState: CurrentState,
  input: ExamSchema,
) =>
  mutate(["admin", "teacher"], async (user) => {
    const { title, startTime, endTime, lessonId } = examSchema.parse(input);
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
