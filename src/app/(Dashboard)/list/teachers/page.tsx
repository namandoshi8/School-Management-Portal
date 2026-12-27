import Avatar from "@/components/Avatar";
import Icon from "@/components/Icon";
import FormContainer from "@/components/FormContainer";
import ListPage from "@/components/ListPage";
import Table from "@/components/Table";
import fetchUserRole from "@/lib/fetchUserRole";
import connectDB from "@/lib/db/connect";
import { TeacherModel, LessonModel } from "@/lib/db/models";
import type { Class, Subject, Teacher } from "@/lib/db/types";
import { contains, parseId, parsePage, toPlain } from "@/lib/db/utils";
import { fullName } from "@/lib/format";
import { ITEM_PER_PAGE } from "@/lib/settings";
import Link from "next/link";

type TeacherList = Teacher & { subjects: Subject[] } & { classes: Class[] };

const columns = [
  {
    header: "Info",
    accessor: "info",
  },
  {
    header: "Username",
    accessor: "teacherId",
    className: "hidden md:table-cell",
  },
  {
    header: "Subjects",
    accessor: "subjects",
    className: "hidden md:table-cell",
  },
  {
    header: "Classes",
    accessor: "classes",
    className: "hidden md:table-cell",
  },
  {
    header: "Phone",
    accessor: "phone",
    className: "hidden lg:table-cell",
  },
  {
    header: "Address",
    accessor: "address",
    className: "hidden lg:table-cell",
  },
  {
    header: "Actions",
    accessor: "action",
  },
];

async function TeacherListPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const role = await fetchUserRole();

  const renderRow = (item: TeacherList) => (
    <tr
      key={item.id}
      className="border-b border-line last:border-0 hover:bg-raised"
    >
      <td className="py-3 pr-4">
        <div className="flex items-center gap-3">
          <Avatar person={item} />
          <div>
            <h3 className="font-semibold">{fullName(item)}</h3>
            <p className="text-sm text-muted">{item.email}</p>
          </div>
        </div>
      </td>
      <td className="hidden py-3 pr-4 md:table-cell">{item.username}</td>
      <td className="hidden py-3 pr-4 md:table-cell">
        {item.subjects.map((subject) => subject.name).join(", ")}
      </td>
      <td className="hidden py-3 pr-4 md:table-cell">
        {item.classes.map((classx) => classx.name).join(", ")}
      </td>
      <td className="hidden whitespace-nowrap py-3 pr-4 lg:table-cell">{item.phone}</td>
      <td className="hidden py-3 pr-4 lg:table-cell">{item.address}</td>
      <td className="py-3 pr-4">
        <div className="flex items-center gap-2">
          <Link
            href={`/list/teachers/${item.id}`}
            className="btn-icon"
            aria-label={`View ${fullName(item)}`}
          >
            <Icon name="eye" />
          </Link>
          {role === "admin" && (
            <FormContainer table="teacher" type="delete" id={item.id} />
          )}
        </div>
      </td>
    </tr>
  );
  await connectDB();
  const { page, ...queryParams } = await searchParams;

  const { p, skip } = parsePage(page);

  const query: Record<string, any> = {};

  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined) {
        switch (key) {
          case "classId":
            query._id = {
              $in: await LessonModel.distinct("teacherId", {
                classId: parseId(value),
              }),
            };
            break;
          case "search":
            query.name = contains(value);
            break;
          default:
            break;
        }
      }
    }
  }

  const [teacher, count] = await Promise.all([
    TeacherModel.find(query)
      .populate(["subjects", "classes"])
      .sort({ _id: 1 })
      .skip(skip)
      .limit(ITEM_PER_PAGE)
      .lean(),
    TeacherModel.countDocuments(query),
  ]);

  return (
    <ListPage
      title="Teachers"
      page={p}
      count={count}
      action={role === "admin" && <FormContainer table="teacher" type="create" />}
    >
      <Table
        columns={columns}
        renderRow={renderRow}
        data={toPlain<TeacherList[]>(teacher)}
      />
    </ListPage>
  );
}

export default TeacherListPage;
