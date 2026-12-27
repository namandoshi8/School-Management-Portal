import connectDB from "@/lib/db/connect";
import { EventModel } from "@/lib/db/models";
import type { Event } from "@/lib/db/types";
import { toPlain } from "@/lib/db/utils";
import { noticeFilter } from "@/lib/scope";
import { requireUser } from "@/lib/session";

async function EventList({ dateParam }: { dateParam: string | undefined }) {
  const user = await requireUser();
  const picked = dateParam ? new Date(`${dateParam}T00:00`) : new Date();
  const date = Number.isNaN(picked.getTime()) ? new Date() : picked;
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);

  await connectDB();
  const data = toPlain<Event[]>(
    await EventModel.find({
      ...(await noticeFilter(user)),
      startTime: { $gte: start, $lt: end },
    })
      .sort({ startTime: 1 })
      .lean()
  );

  if (data.length === 0) return <p className="text-muted">No events on this day.</p>;
  return (
    <ul className="flex flex-col gap-2">
      {data.map((event) => (
        <li key={event.id} className="hue-6 tile rounded-field bg-tint px-4 py-3 text-on-tint">
          <div className="flex justify-between gap-3">
            <h3 className="text-base">{event.title}</h3>
            <span className="tabular-nums">
              {event.startTime.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
            </span>
          </div>
          <p className="text-sm">{event.description}</p>
        </li>
      ))}
    </ul>
  );
}

export default EventList;
