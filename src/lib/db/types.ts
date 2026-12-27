export const USER_SEXES = ["MALE", "FEMALE", "OTHER"] as const;
export type UserSex = (typeof USER_SEXES)[number];

export const DAYS = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
] as const;
export type Day = (typeof DAYS)[number];

export const ROLES = ["admin", "teacher", "student", "parent"] as const;
export type Role = (typeof ROLES)[number];

export type Admin = { id: string; username: string };

type Person = {
  id: string;
  username: string;
  name: string;
  surname: string;
  email: string | null;
  address: string;
  createdAt: Date;
};

export type Student = Person & {
  phone: string | null;
  img: string | null;
  bloodType: string;
  sex: UserSex;
  birthday: Date;
  parentId: string;
  classId: number;
  gradeId: number;
};

export type Teacher = Person & {
  phone: string | null;
  img: string | null;
  bloodType: string;
  sex: UserSex;
  birthday: Date;
  subjectIds: number[];
};

export type Parent = Person & { phone: string };

export type Grade = { id: number; level: number };

export type Class = {
  id: number;
  name: string;
  capacity: number;
  supervisorId: string | null;
  gradeId: number;
};

export type Subject = { id: number; name: string };

export type Lesson = {
  id: number;
  name: string;
  day: Day;
  startTime: Date;
  endTime: Date;
  subjectId: number;
  classId: number;
  teacherId: string;
};

export type Exam = {
  id: number;
  title: string;
  startTime: Date;
  endTime: Date;
  lessonId: number;
};

export type Assignment = {
  id: number;
  title: string;
  startDate: Date;
  dueDate: Date;
  lessonId: number;
};

export type Result = {
  id: number;
  score: number;
  examId: number | null;
  assignmentId: number | null;
  studentId: string;
};

export type Attendance = {
  id: number;
  date: Date;
  present: boolean;
  studentId: string;
  lessonId: number;
};

export type Event = {
  id: number;
  title: string;
  description: string;
  startTime: Date;
  endTime: Date;
  classId: number | null;
};

export type Announcement = {
  id: number;
  title: string;
  description: string;
  date: Date;
  classId: number | null;
};

/** Login credentials. `id` is the id of the matching admin/teacher/student/parent. */
export type User = {
  id: string;
  username: string;
  role: Role;
  /** null until a password is set; such accounts cannot sign in. */
  passwordHash: string | null;
  failedLogins: number;
  lockedUntil: Date | null;
};

export type Session = {
  id: string;
  userId: string;
  expiresAt: Date;
};
