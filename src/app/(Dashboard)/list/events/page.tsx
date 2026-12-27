import FormContainer from "@/components/FormContainer";
import ListPage from "@/components/ListPage";
import Table from "@/components/Table";
import connectDB from "@/lib/db/connect";
import { EventModel } from "@/lib/db/models";
import type { Class, Event } from "@/lib/db/types";
import { contains, parsePage, toPlain } from "@/lib/db/utils";
import { formatDate, formatTime } from "@/lib/format";
import { noticeFilter } from "@/lib/scope";
import { requireUser } from "@/lib/session";
import { ITEM_PER_PAGE } from "@/lib/settings";

const columns = [
  {
    header: "Title",
    accessor: "title",
  },
  {
    header: "Class",
    accessor: "class",
  },
  {
    header: "Date",
    accessor: "date",
  },
  {
    header: "Start Time",
    accessor: "startTime",
    className: "hidden md:table-cell",
  },
  {
    header: "End Time",
    accessor: "endTime",
    className: "hidden md:table-cell",
  },
  {
    header: "Actions",
    accessor: "action",
  },
];

type EventList = Event & { class: Class | null };
async function EventListPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const user = await requireUser();
  const { role } = user;
  const renderRow = (item: EventList) => (
    <tr
      key={item.id}
      className="border-b border-line last:border-0 hover:bg-raised"
    >
      <td className="py-3 pr-4">
        <span className="font-medium">{item.title}</span>
        <span className="block max-w-prose text-sm text-muted">{item.description}</span>
      </td>
      <td className="py-3 pr-4">{item.class?.name ?? "Whole school"}</td>
      <td className="whitespace-nowrap py-3 pr-4">
        {formatDate(item.startTime)}
      </td>
      <td className="hidden py-3 pr-4 md:table-cell">
        {formatTime(item.startTime)}
      </td>
      <td className="hidden py-3 pr-4 md:table-cell">
        {formatTime(item.endTime)}
      </td>
      <td className="py-3 pr-4">
        <div className="flex items-center gap-2">
          {role === "admin" && (
            <>
              <FormContainer table="event" type="update" data={{
                  id: item.id,
                  title: item.title,
                  description: item.description,
                  classId: item.classId,
                  startTime: item.startTime,
                  endTime: item.endTime,
                }} />
              <FormContainer table="event" type="delete" id={item.id} />
            </>
          )}
        </div>
      </td>
    </tr>
  );

  await connectDB();
  const { page, ...queryParams } = await searchParams;

  const { p, skip } = parsePage(page);

  const query: Record<string, any> = await noticeFilter(user);

  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined) {
        switch (key) {
          case "search":
            query.title = contains(value);
            break;
          default:
            break;
        }
      }
    }
  }

  const [eventData, count] = await Promise.all([
    EventModel.find(query)
      .populate("class")
      .sort({ startTime: -1, _id: -1 })
      .skip(skip)
      .limit(ITEM_PER_PAGE)
      .lean(),
    EventModel.countDocuments(query),
  ]);

  return (
    <ListPage
      title="Events"
      page={p}
      count={count}
      action={role === "admin" && <FormContainer table="event" type="create" />}
    >
      <Table
        columns={role === "admin" ? columns : columns.slice(0, -1)}
        renderRow={renderRow}
        data={toPlain<EventList[]>(eventData)}
      />
    </ListPage>
  );
}

export default EventListPage;
