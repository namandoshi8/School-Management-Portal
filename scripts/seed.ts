/**
 * Fills an empty MongoDB database with demo data.
 *
 *   SEED_PASSWORD=... npm run db:seed
 *
 * Every demo user gets SEED_PASSWORD as their password. Only the admin
 * (admin1) needs it to sign in.
 */
import mongoose from "mongoose";
import connectDB from "../src/lib/db/connect";
import {
  AdminModel,
  ClassModel,
  GradeModel,
  nextId,
  ParentModel,
  StudentModel,
  SubjectModel,
  TeacherModel,
  UserModel,
} from "../src/lib/db/models";
import type { Role } from "../src/lib/db/types";
import { hashPassword } from "../src/lib/password";
import { fillAnnouncements, fillSchedule, refreshPeople } from "./demo-data";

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

  // Realistic names, a timetable, records and announcements
  await refreshPeople();
  await fillSchedule();
  await fillAnnouncements();

  console.log("Seeding completed successfully.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
