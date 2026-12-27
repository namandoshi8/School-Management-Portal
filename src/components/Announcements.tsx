import connectDB from "@/lib/db/connect";
import { AnnouncementModel } from "@/lib/db/models";
import type { Announcement } from "@/lib/db/types";
import { toPlain } from "@/lib/db/utils";
import { noticeFilter } from "@/lib/scope";
import { requireUser } from "@/lib/session";
import Link from "next/link";

async function Announcements() {
  const user = await requireUser();
  await connectDB();
  const data = toPlain<Announcement[]>(
    await AnnouncementModel.find(await noticeFilter(user)).sort({ date: -1 }).limit(3).lean()
  );

  return (
    <section className="panel">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg">Announcements</h2>
        <Link href="/list/announcements" className="text-sm underline">
          View all
        </Link>
      </div>
      {data.length === 0 && <p className="mt-3 text-muted">No announcements.</p>}
      <ul className="mt-2 divide-y divide-line">
        {data.map((item) => (
          <li key={item.id} className="py-3">
            <div className="flex justify-between gap-3">
              <h3 className="text-base">{item.title}</h3>
              <span className="whitespace-nowrap text-sm text-muted">
                {new Intl.DateTimeFormat("en-GB").format(item.date)}
              </span>
            </div>
            <p className="mt-1 text-muted">{item.description}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default Announcements;
