import connectDB from "@/lib/db/connect";
import { LessonModel } from "@/lib/db/models";
import { DAYS, type Class, type Lesson, type Subject } from "@/lib/db/types";
import { hueOf } from "@/lib/hue";
import { toPlain } from "@/lib/db/utils";

const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

/** Monday to Friday timetable for a class, a teacher, or the whole school. */
async function WeekSchedule({
  title,
  filter,
  showClass = false,
}: {
  title: string;
  filter: { classId: number } | { teacherId: string };
  showClass?: boolean;
}) {
  await connectDB();
  const lessons = toPlain<(Lesson & { subject: Subject; class: Class })[]>(
    await LessonModel.find(filter).populate(["subject", "class"]).lean()
  ).sort(
    (a, b) =>
      a.startTime.getHours() * 60 + a.startTime.getMinutes() -
      (b.startTime.getHours() * 60 + b.startTime.getMinutes())
  );

  return (
    <section className="panel">
      <h2 className="text-lg">{title}</h2>
      <div className="mt-4 grid auto-cols-[65%] grid-flow-col gap-4 overflow-x-auto pb-2 pt-1 sm:auto-cols-[35%] md:auto-cols-fr"
        tabIndex={0}
        role="group"
        aria-label={title}>
        {DAYS.map((day) => {
          const today = lessons.filter((l) => l.day === day);
          return (
            <div key={day} className="min-w-0">
              <h3 className="text-base capitalize">{day.toLowerCase()}</h3>
              <ul className="mt-2 flex flex-col gap-2">
                {today.map((l) => (
                  <li key={l.id} className={`${hueOf(l.subject?.name ?? l.name)} lift rounded-field bg-tint px-2.5 py-2 text-on-tint`}>
                    <span className="block whitespace-nowrap text-sm tabular-nums">
                      {time.format(l.startTime)}–{time.format(l.endTime)}
                    </span>
                    <span className="font-medium">{l.subject?.name ?? l.name}</span>
                    {showClass && <span className="block text-sm">{l.class?.name}</span>}
                  </li>
                ))}
                {today.length === 0 && <li className="text-sm text-muted">No lessons</li>}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default WeekSchedule;
