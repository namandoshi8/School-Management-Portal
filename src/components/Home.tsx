import { cookies } from "next/headers";
import Link from "next/link";
import { getDayData, getHomeData } from "@/lib/homeData";
import { hue } from "@/lib/hue";
import { LOOK_COOKIE, parseLook } from "@/lib/look";
import { requireUser } from "@/lib/session";
import type { Role } from "@/lib/db/types";
import { redirect } from "next/navigation";
import Announcements from "./Announcements";
import DayView from "./day/DayView";
import EventCalendar from "./EventCalendar";
import EventList from "./EventList";
import Icon, { type IconName } from "./Icon";
import MyWeek from "./MyWeek";
import ScoreBars from "./ScoreBars";

const todoLook: Record<string, [IconName, string]> = {
  "/list/exams": ["exam", "hue-2"],
  "/list/assignments": ["task", "hue-4"],
};

/** The dashboard for every role; the data decides what each one sees. */
async function Home({ role, date }: { role: Role; date?: string }) {
  const user = await requireUser();
  if (user.role !== role) redirect(`/${user.role}`);

  const look = parseLook((await cookies()).get(LOOK_COOKIE)?.value);
  const [day, home] = await Promise.all([getDayData(user), getHomeData(user)]);

  return (
    <>
      <div className="mx-auto w-full max-w-[1440px] px-4 pb-5 pt-6 lg:px-8">
        <DayView day={day} look={look} />
      </div>
      <div className="grow">
        <div className="mx-auto w-full max-w-[1440px] px-4 pb-10 lg:px-8">
          <dl className="grid grid-cols-2 gap-4 sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none">
            {home.figures.map((figure, i) => (
              <div key={figure.label} className={`${hue(i)} tile flex flex-col-reverse justify-end rounded-panel bg-tint px-5 py-4 text-on-tint max-sm:last:odd:col-span-2`}>
                <dt>{figure.label}</dt>
                <dd className="font-display text-4xl font-semibold tabular-nums">{figure.value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-5 grid gap-5 lg:grid-cols-3">
            <section className="panel">
              <h2 className="text-lg">Coming up</h2>
              {home.todos.length === 0 && <p className="mt-3 text-muted">Nothing coming up.</p>}
              <ul className="mt-2 divide-y divide-line">
                {home.todos.map((todo, i) => (
                  <li key={i}>
                    <Link href={todo.href} className="flex items-center gap-3 py-3 hover:underline">
                      <span
                        className={`${todoLook[todo.href]?.[1] ?? "hue-5"} inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-field bg-tint text-hue`}
                      >
                        <Icon name={todoLook[todo.href]?.[0] ?? "building"} />
                      </span>
                      <span>
                        <span className="block font-medium">{todo.title}</span>
                        <span className="text-sm text-muted">{todo.detail}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
            <section className="panel">
              <h2 className="text-lg">{home.barsTitle}</h2>
              <ScoreBars bars={home.bars} empty="Nothing recorded yet." varied={role === "student" || role === "parent"} />
            </section>
            <Announcements />
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-3">
            <section className="panel">
              <h2 className="mb-3 text-lg">Events</h2>
              <EventCalendar />
              <div className="mt-4">
                <EventList dateParam={date} />
              </div>
            </section>
            <div className="lg:col-span-2">
              <MyWeek />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default Home;
