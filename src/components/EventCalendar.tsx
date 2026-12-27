"use client";

import { useRouter, useSearchParams } from "next/navigation";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";

const pad = (n: number) => String(n).padStart(2, "0");

/** Picking a day puts it in the URL, which EventList reads on the server. */
function EventCalendar() {
  const router = useRouter();
  const date = useSearchParams().get("date");

  return (
    <Calendar
      locale="en-GB"
      value={date ? new Date(`${date}T00:00`) : new Date()}
      onClickDay={(day) =>
        router.push(
          `?date=${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`,
          { scroll: false }
        )
      }
    />
  );
}

export default EventCalendar;
