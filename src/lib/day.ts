// Pure helpers for the live day view. Times are minutes since midnight.

import type { Role } from "./db/types";

export type DayLesson = {
  id: number;
  subject: string;
  className: string;
  start: number;
  end: number;
};
/** One ring of the dial: a class, or a child for parents. */
export type Track = { key: string; label: string; lessons: DayLesson[] };
export type ClassBlock = {
  id: number;
  name: string;
  /** Whether this user may see what happens in the class. */
  mine: boolean;
  students: number;
  absent: number;
  lessons: DayLesson[];
};
export type DayData = {
  role: Role;
  dayName: string;
  isToday: boolean;
  now: number;
  from: number;
  to: number;
  tracks: Track[];
  classes: ClassBlock[];
};

export const clock = (m: number) =>
  `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.floor(m) % 60).padStart(2, "0")}`;

export const lessonAt = (lessons: DayLesson[], now: number) =>
  lessons.find((l) => now >= l.start && now < l.end);
export const lessonAfter = (lessons: DayLesson[], now: number) =>
  lessons
    .filter((l) => l.start > now)
    .sort((a, b) => a.start - b.start)
    .at(0);

export function headline(day: DayData, now: number): [string, string] {
  const { role, tracks } = day;
  const all = tracks.flatMap((t) => t.lessons);
  if (all.length === 0) return [`No lessons on ${day.dayName}`, "Enjoy the quiet"];

  const name = (l: DayLesson) =>
    role === "teacher" ? `${l.subject} with ${l.className}` : l.subject;
  const next = lessonAfter(all, now);
  const first = Math.min(...all.map((l) => l.start));

  if (now < first && next) {
    return [
      `${day.isToday ? "The day" : day.dayName} starts at ${clock(first)}`,
      role === "admin" ? `${all.length} lessons planned` : `${name(next)} is up first`,
    ];
  }

  if (role === "parent") {
    const states = tracks.map((t) => {
      const lesson = lessonAt(t.lessons, now);
      if (lesson) return `${t.label} is in ${lesson.subject}`;
      return lessonAfter(t.lessons, now)
        ? `${t.label} is on a break`
        : `${t.label} is done for the day`;
    });
    return [states[0], states.slice(1).join(". ") || (next ? `Next lesson at ${clock(next.start)}` : "")];
  }

  const current = all.filter((l) => now >= l.start && now < l.end);
  if (current.length > 0) {
    const until = clock(Math.min(...current.map((l) => l.end)));
    if (role === "admin") {
      const n = tracks.filter((t) => lessonAt(t.lessons, now)).length;
      return [`${n} ${n === 1 ? "class" : "classes"} in session`, `Next change at ${until}`];
    }
    return [name(current[0]), `Until ${until}`];
  }
  if (next) {
    return ["Break", role === "admin" ? `Next lessons at ${clock(next.start)}` : `${name(next)} next, at ${clock(next.start)}`];
  }
  return ["Lessons are done for the day", "See you next time"];
}
