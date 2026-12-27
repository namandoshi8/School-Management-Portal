/**
 * Fills an empty MongoDB database with demo data.
 *
 *   SEED_PASSWORD=... npm run db:seed
 *
 * Every demo user (admin1, teacher1, student1, parentId1, ...) gets
 * SEED_PASSWORD as their password.
 */
import mongoose from "mongoose";
import connectDB from "../src/lib/db/connect";
import {
  AdminModel,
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
  StudentModel,
  SubjectModel,
  TeacherModel,
  UserModel,
} from "../src/lib/db/models";
import { DAYS, type Role } from "../src/lib/db/types";
import { hashPassword } from "../src/lib/password";

async function main() {
  const password = process.env.SEED_PASSWORD;
  if (!password || password.length < 8) {
    throw new Error("Set SEED_PASSWORD (at least 8 characters)");
  }
  await connectDB();
  if ((await UserModel.exists({})) || (await GradeModel.exists({}))) {
    throw new Error("The database is not empty");
  }

  const passwordHash = await hashPassword(password);
  const createUser = (id: string, role: Role) =>
    UserModel.create({ _id: id, username: id, role, passwordHash });

  // ADMIN
  await AdminModel.create({
    _id: "admin1",
    username: "admin1",
  });
  await createUser("admin1", "admin");
  await AdminModel.create({
    _id: "admin2",
    username: "admin2",
  });
  await createUser("admin2", "admin");

  // GRADE
  for (let i = 1; i <= 6; i++) {
    await GradeModel.create({
      _id: await nextId("Grade"),
      level: i,
    });
  }

  // CLASS
  for (let i = 1; i <= 6; i++) {
    await ClassModel.create({
      _id: await nextId("Class"),
      name: `${i}A`,
      gradeId: i,
      capacity: Math.floor(Math.random() * (20 - 15 + 1)) + 15,
    });
  }

  // SUBJECT
  const subjectData = [
    { name: "Mathematics" },
    { name: "Science" },
    { name: "English" },
    { name: "History" },
    { name: "Geography" },
    { name: "Physics" },
    { name: "Chemistry" },
    { name: "Biology" },
    { name: "Computer Science" },
    { name: "Art" },
  ];

  for (const subject of subjectData) {
    await SubjectModel.create({ _id: await nextId("Subject"), ...subject });
  }

  // TEACHER
  for (let i = 1; i <= 15; i++) {
    await TeacherModel.create({
      _id: `teacher${i}`, // Unique ID for the teacher
      username: `teacher${i}`,
      name: `TName${i}`,
      surname: `TSurname${i}`,
      email: `teacher${i}@example.com`,
      phone: `123-456-789${i}`,
      address: `Address${i}`,
      bloodType: "A+",
      sex: i % 2 === 0 ? "MALE" : "FEMALE",
      subjectIds: [(i % 10) + 1],
      birthday: new Date(new Date().setFullYear(new Date().getFullYear() - 30)),
    });
    await createUser(`teacher${i}`, "teacher");
  }

  // Classes 1-6 end up supervised by the last teacher assigned to them.
  for (let i = 1; i <= 15; i++) {
    await ClassModel.updateOne(
      { _id: (i % 6) + 1 },
      { supervisorId: `teacher${i}` },
    );
  }

  // LESSON
  for (let i = 1; i <= 30; i++) {
    await LessonModel.create({
      _id: await nextId("Lesson"),
      name: `Lesson${i}`,
      day: DAYS[Math.floor(Math.random() * DAYS.length)],
      startTime: new Date(new Date().setHours(new Date().getHours() + 1)),
      endTime: new Date(new Date().setHours(new Date().getHours() + 3)),
      subjectId: (i % 10) + 1,
      classId: (i % 6) + 1,
      teacherId: `teacher${(i % 15) + 1}`,
    });
  }

  // PARENT
  for (let i = 1; i <= 25; i++) {
    await ParentModel.create({
      _id: `parentId${i}`,
      username: `parentId${i}`,
      name: `PName ${i}`,
      surname: `PSurname ${i}`,
      email: `parent${i}@example.com`,
      phone: `123-456-789${i}`,
      address: `Address${i}`,
    });
    await createUser(`parentId${i}`, "parent");
  }

  // STUDENT
  for (let i = 1; i <= 50; i++) {
    await StudentModel.create({
      _id: `student${i}`,
      username: `student${i}`,
      name: `SName${i}`,
      surname: `SSurname ${i}`,
      email: `student${i}@example.com`,
      phone: `987-654-321${i}`,
      address: `Address${i}`,
      bloodType: "O-",
      sex: i % 2 === 0 ? "MALE" : "FEMALE",
      parentId: `parentId${Math.ceil(i / 2) % 25 || 25}`,
      gradeId: (i % 6) + 1,
      classId: (i % 6) + 1,
      birthday: new Date(new Date().setFullYear(new Date().getFullYear() - 10)),
    });
    await createUser(`student${i}`, "student");
  }

  // EXAM
  for (let i = 1; i <= 10; i++) {
    await ExamModel.create({
      _id: await nextId("Exam"),
      title: `Exam ${i}`,
      startTime: new Date(new Date().setHours(new Date().getHours() + 1)),
      endTime: new Date(new Date().setHours(new Date().getHours() + 2)),
      lessonId: (i % 30) + 1,
    });
  }

  // ASSIGNMENT
  for (let i = 1; i <= 10; i++) {
    await AssignmentModel.create({
      _id: await nextId("Assignment"),
      title: `Assignment ${i}`,
      startDate: new Date(new Date().setHours(new Date().getHours() + 1)),
      dueDate: new Date(new Date().setDate(new Date().getDate() + 1)),
      lessonId: (i % 30) + 1,
    });
  }

  // RESULT
  for (let i = 1; i <= 10; i++) {
    await ResultModel.create({
      _id: await nextId("Result"),
      score: 90,
      studentId: `student${i}`,
      ...(i <= 5 ? { examId: i } : { assignmentId: i - 5 }),
    });
  }

  // ATTENDANCE
  for (let i = 1; i <= 10; i++) {
    await AttendanceModel.create({
      _id: await nextId("Attendance"),
      date: new Date(),
      present: true,
      studentId: `student${i}`,
      lessonId: (i % 30) + 1,
    });
  }

  // EVENT
  for (let i = 1; i <= 5; i++) {
    await EventModel.create({
      _id: await nextId("Event"),
      title: `Event ${i}`,
      description: `Description for Event ${i}`,
      startTime: new Date(new Date().setHours(new Date().getHours() + 1)),
      endTime: new Date(new Date().setHours(new Date().getHours() + 2)),
      classId: (i % 5) + 1,
    });
  }

  // ANNOUNCEMENT
  for (let i = 1; i <= 5; i++) {
    await AnnouncementModel.create({
      _id: await nextId("Announcement"),
      title: `Announcement ${i}`,
      description: `Description for Announcement ${i}`,
      date: new Date(),
      classId: (i % 5) + 1,
    });
  }

  console.log("Seeding completed successfully.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
