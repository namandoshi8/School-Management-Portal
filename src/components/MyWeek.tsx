import connectDB from "@/lib/db/connect";
import { ClassModel, StudentModel } from "@/lib/db/models";
import type { Class, Student } from "@/lib/db/types";
import { toPlain } from "@/lib/db/utils";
import { hue } from "@/lib/hue";
import { studentFilter } from "@/lib/scope";
import { requireUser } from "@/lib/session";
import Link from "next/link";
import WeekSchedule from "./WeekSchedule";

/** The user's own timetable; admins get an overview of the classes instead. */
async function MyWeek() {
  const user = await requireUser();
  await connectDB();

  if (user.role === "teacher") {
    return <WeekSchedule title="Your week" filter={{ teacherId: user.id }} showClass />;
  }

  if (user.role === "admin") {
    const classes = toPlain<(Class & { studentCount: number })[]>(
      await ClassModel.find().sort({ name: 1 }).populate("studentCount").lean()
    );
    return (
      <section className="panel">
        <h2 className="text-lg">Places in each class</h2>
        <ul className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {classes.map((c, i) => (
            <li key={c.id} className={hue(i)}>
              <Link href={`/list/lessons?classId=${c.id}`} className="block hover:underline">
                <span className="flex justify-between gap-3">
                  <span className="font-medium">{c.name}</span>
                  <span className="tabular-nums">
                    {c.studentCount} of {c.capacity}
                  </span>
                </span>
                <span className="mt-1 block h-2.5 overflow-hidden rounded-full bg-raised">
                  <span
                    className="grow-x block h-full rounded-full bg-hue"
                    style={{ width: `${Math.min(100, (c.studentCount / c.capacity) * 100)}%` }}
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  const students = toPlain<Student[]>(await StudentModel.find(studentFilter(user)).lean());
  return (
    <div className="flex flex-col gap-5">
      {students.map((s) => (
        <WeekSchedule
          key={s.id}
          title={user.role === "parent" ? `${s.name}’s week` : "Your week"}
          filter={{ classId: s.classId }}
        />
      ))}
    </div>
  );
}

export default MyWeek;
