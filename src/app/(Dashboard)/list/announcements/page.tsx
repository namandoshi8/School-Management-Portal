import FormContainer from "@/components/FormContainer";
import ListPage from "@/components/ListPage";
import Table from "@/components/Table";
import connectDB from "@/lib/db/connect";
import { AnnouncementModel } from "@/lib/db/models";
import type { Announcement, Class } from "@/lib/db/types";
import { contains, parsePage, toPlain } from "@/lib/db/utils";
import { formatDate } from "@/lib/format";
import { noticeFilter } from "@/lib/scope";
import { requireUser } from "@/lib/session";
import { ITEM_PER_PAGE } from "@/lib/settings";

type AnnouncementList = Announcement & { class: Class };

async function AnnouncementListPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const user = await requireUser();
  const { role } = user;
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
      header: "Actions",
      accessor: "action",
    },
  ];

  const renderRow = (item: AnnouncementList) => (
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
        {formatDate(item.date)}
      </td>
      <td className="py-3 pr-4">
        <div className="flex items-center gap-2">
          {role === "admin" && (
            <>
              <FormContainer table="announcement" type="update" data={{
                  id: item.id,
                  title: item.title,
                  description: item.description,
                  classId: item.classId,
                  date: item.date,
                }} />
              <FormContainer table="announcement" type="delete" id={item.id} />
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

  const [announcementData, count] = await Promise.all([
    AnnouncementModel.find(query)
      .populate("class")
      .sort({ date: -1, _id: -1 })
      .skip(skip)
      .limit(ITEM_PER_PAGE)
      .lean(),
    AnnouncementModel.countDocuments(query),
  ]);

  return (
    <ListPage
      title="Announcements"
      page={p}
      count={count}
      action={role === "admin" && <FormContainer table="announcement" type="create" />}
    >
      <Table
        columns={role === "admin" ? columns : columns.slice(0, -1)}
        renderRow={renderRow}
        data={toPlain<AnnouncementList[]>(announcementData)}
      />
    </ListPage>
  );
}

export default AnnouncementListPage;
