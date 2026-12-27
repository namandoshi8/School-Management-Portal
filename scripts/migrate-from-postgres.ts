/**
 * Copies all school data from the old Postgres database into MongoDB.
 *
 *   npm run db:migrate-from-postgres -- [--clerk-export users.csv]
 *
 * Reads DATABASE_URL (Postgres, never modified) and MONGODB_URI. The MongoDB
 * collections must be empty. A Clerk user export (CSV) carries over existing
 * passwords; anyone without one needs `npm run user:set` before signing in.
 */
import { readFileSync } from "fs";
import mongoose, { Model } from "mongoose";
import pg from "pg";
import connectDB from "../src/lib/db/connect";
import * as models from "../src/lib/db/models";
import type { Role } from "../src/lib/db/types";
import { parseCsv } from "./csv";

// Prisma stored UTC in "timestamp without time zone" columns, which pg would
// otherwise read as local time.
pg.types.setTypeParser(1114, (value) => new Date(`${value.replace(" ", "T")}Z`));

const TABLES: [string, Model<any>][] = [
  ["Admin", models.AdminModel],
  ["Grade", models.GradeModel],
  ["Subject", models.SubjectModel],
  ["Teacher", models.TeacherModel],
  ["Class", models.ClassModel],
  ["Parent", models.ParentModel],
  ["Student", models.StudentModel],
  ["Lesson", models.LessonModel],
  ["Exam", models.ExamModel],
  ["Assignment", models.AssignmentModel],
  ["Result", models.ResultModel],
  ["Attendance", models.AttendanceModel],
  ["Event", models.EventModel],
  ["Announcement", models.AnnouncementModel],
];
const PEOPLE: [string, Role][] = [
  ["Admin", "admin"],
  ["Teacher", "teacher"],
  ["Student", "student"],
  ["Parent", "parent"],
];

type ClerkUser = { id: string; username: string; hash: string };

function readClerkExport(path: string): ClerkUser[] {
  const rows = parseCsv(readFileSync(path, "utf8"));
  for (const column of ["id", "username", "password_digest"]) {
    if (!rows[0] || !(column in rows[0])) {
      throw new Error(`Clerk export has no "${column}" column`);
    }
  }
  return rows
    .filter((row) => /^\$2[aby]\$/.test(row.password_digest))
    .map((row) => ({
      id: row.id,
      username: row.username,
      hash: row.password_digest,
    }));
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  const flag = process.argv.indexOf("--clerk-export");
  if (flag !== -1 && !process.argv[flag + 1]) {
    throw new Error("--clerk-export needs a file path");
  }
  const clerkUsers =
    flag === -1 ? [] : readClerkExport(process.argv[flag + 1]);

  const postgres = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await postgres.connect();
  await connectDB();

  for (const [, model] of [
    ...TABLES,
    ["User", models.UserModel] as [string, Model<any>],
  ]) {
    if (await model.exists({})) {
      throw new Error(
        `MongoDB already has ${model.modelName} records; use an empty database`
      );
    }
    await model.init(); // build unique indexes before inserting
  }

  // One snapshot for all reads, so related tables agree with each other.
  await postgres.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  const rows = new Map<string, any[]>();
  for (const [table] of TABLES) {
    rows.set(table, (await postgres.query(`SELECT * FROM "${table}"`)).rows);
  }
  const links = await postgres.query(
    'SELECT "A" AS subject, "B" AS teacher FROM "_SubjectToTeacher"'
  );
  await postgres.query("COMMIT");

  const subjectsByTeacher = new Map<string, number[]>();
  for (const { subject, teacher } of links.rows) {
    subjectsByTeacher.set(teacher, [
      ...(subjectsByTeacher.get(teacher) ?? []),
      subject,
    ]);
  }

  // Work out logins before writing, so a clash leaves MongoDB empty.
  const users = PEOPLE.flatMap(([table, role]) =>
    rows.get(table)!.map((person) => {
      const clerkUser =
        clerkUsers.find((u) => u.id === person.id) ??
        clerkUsers.find((u) => u.username === person.username);
      return {
        _id: person.id,
        username: person.username,
        role,
        passwordHash: clerkUser?.hash ?? null,
      };
    })
  );
  for (const key of ["_id", "username"] as const) {
    const seen = new Set<string>();
    for (const user of users) {
      if (seen.has(user[key])) {
        throw new Error(`Two people share the ${key} "${user[key]}"`);
      }
      seen.add(user[key]);
    }
  }

  for (const [table, model] of TABLES) {
    const docs = rows.get(table)!.map(({ id, ...rest }) => ({
      _id: id,
      ...rest,
      ...(table === "Teacher" && {
        subjectIds: subjectsByTeacher.get(id) ?? [],
      }),
    }));
    // create() rather than insertMany(): any invalid row stops the migration.
    if (docs.length > 0) await model.create(docs);

    const count = await model.countDocuments();
    if (count !== docs.length) {
      throw new Error(`${table}: expected ${docs.length}, found ${count}`);
    }
    if (typeof docs[0]?._id === "number") {
      await models.CounterModel.updateOne(
        { _id: table },
        { seq: Math.max(...docs.map((doc) => doc._id)) },
        { upsert: true }
      );
    }
    console.log(`${table}: ${count}`);
  }

  if (users.length > 0) await models.UserModel.create(users);
  const withPassword = users.filter((user) => user.passwordHash).length;
  console.log(`Logins: ${users.length}, ${withPassword} with a password`);

  const matched = new Set(users.map((user) => user.passwordHash));
  const unmatched = clerkUsers.filter((user) => !matched.has(user.hash));
  if (unmatched.length > 0) {
    console.log(
      "Clerk users with no matching person (not imported): " +
        unmatched.map((user) => user.username || user.id).join(", ")
    );
  }
  await postgres.end();
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
    if (process.exitCode) process.exit();
  });
