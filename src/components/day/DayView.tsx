"use client";

import { useEffect, useState } from "react";
import { clock, headline, lessonAfter, lessonAt, type DayData } from "@/lib/day";
import type { Look } from "@/lib/look";
import CampusScene from "./CampusScene";
import OrbitDial from "./OrbitDial";

/** The live picture of the school day, with a slider to look ahead or back. */
function DayView({ day, look }: { day: DayData; look: Look }) {
  const [passed, setPassed] = useState({ since: day.now, minutes: 0 });
  const [picked, setPicked] = useState<number | null>(null);
  const [selected, setSelected] = useState(day.classes.find((c) => c.mine)?.id);

  // Advance from the server's clock, so the viewer's time zone doesn't matter.
  useEffect(() => {
    if (!day.isToday) return;
    const startedAt = Date.now();
    const timer = setInterval(
      () => setPassed({ since: day.now, minutes: (Date.now() - startedAt) / 60000 }),
      20000
    );
    return () => clearInterval(timer);
  }, [day.now, day.isToday]);

  // Minutes counted from an earlier page load don't apply to a newer one.
  const live = day.now + (passed.since === day.now ? passed.minutes : 0);
  const now = Math.floor(picked ?? live);
  const [title, detail] = headline(day, now);
  const caption = day.isToday ? "Today" : day.dayName;
  const selectedClass = day.classes.find((c) => c.id === selected);
  const current = selectedClass && lessonAt(selectedClass.lessons, now);
  const next = selectedClass && lessonAfter(selectedClass.lessons, now);

  return (
    <section
      className={`flex flex-wrap items-center gap-y-6 ${
        look === "orbit" ? "gap-x-14" : "panel sky flex-row-reverse gap-x-10 overflow-hidden lg:p-7"
      }`}
    >
      <div className={`min-w-0 grow ${look === "orbit" ? "basis-[440px] max-w-[620px]" : "basis-[440px] sm:grow-[1.5]"} max-sm:basis-full`}>
        {look === "orbit" ? (
          <OrbitDial tracks={day.tracks} from={day.from} to={day.to} now={now} caption={caption} />
        ) : (
          <CampusScene classes={day.classes} now={now} selected={selected} onSelect={setSelected} />
        )}
      </div>
      <div className="min-w-0 grow basis-[300px] max-sm:basis-full">
        <h1
          className={`leading-[1.1] ${look === "orbit" ? "text-[clamp(32px,3.6vw,50px)]" : "text-[clamp(26px,2.4vw,34px)]"}`}
        >{title}</h1>
        <p className={`mt-2 min-h-7 ${look === "orbit" ? "text-xl text-accent" : "text-lg"}`}>{detail}</p>

        <div className="mt-6 flex items-end justify-between gap-4">
          <label htmlFor="day-time">Move through the day</label>
          {look === "campus" && (
            <span className="text-right">
              <span className="block text-sm">{caption}</span>
              <span className="font-display text-2xl font-semibold leading-none tabular-nums">{clock(now)}</span>
            </span>
          )}
        </div>
        <input
          id="day-time"
          type="range"
          min={day.from}
          max={day.to}
          step={5}
          value={Math.min(day.to, Math.max(day.from, now))}
          aria-valuetext={clock(now)}
          onChange={(e) => setPicked(Number(e.target.value))}
          className="w-full h-11 cursor-pointer"
        />
        <button type="button" className="btn-quiet" disabled={picked === null} onClick={() => setPicked(null)}>
          {day.isToday ? "Back to now" : "Reset"}
        </button>

        {look === "campus" && selectedClass && (
          <div className="mt-5 rounded-panel bg-panel px-5 py-4" aria-live="polite">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-xl">Class {selectedClass.name}</h2>
              <span>
                {selectedClass.students} {selectedClass.students === 1 ? "student" : "students"}
              </span>
            </div>
            <p className="mt-1">
              {current
                ? `${current.subject} until ${clock(current.end)}`
                : next
                ? `${next.subject} starts at ${clock(next.start)}`
                : "No more lessons"}
            </p>
            <p className="mt-2 text-sm text-muted">
              Each window is a student: lit in a lesson, dark when absent or free.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

export default DayView;
