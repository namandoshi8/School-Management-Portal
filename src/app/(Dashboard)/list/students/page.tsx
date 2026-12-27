import Avatar from "@/components/Avatar";
import Icon from "@/components/Icon";
import FormContainer from "@/components/FormContainer";
import ListPage from "@/components/ListPage";
import Table from "@/components/Table";
import fetchUserRole from "@/lib/fetchUserRole";
import connectDB from "@/lib/db/connect";
import { StudentModel, LessonModel } from "@/lib/db/models";
import type { Class, Student } from "@/lib/db/types";
import { contains, parsePage, toPlain } from "@/lib/db/utils";
import { fullName } from "@/lib/format";
import { ITEM_PER_PAGE } from "@/lib/settings";
import Link from "next/link";

type StudentList = Student & { class: Class };

async function StudentListPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const role = await fetchUserRole();

  const columns = [
    {
      header: "Info",
      accessor: "info",
    },
    {
      header: "Username",
      accessor: "studentId",
      className: "hidden md:table-cell",
    },
    {
      header: "Grade",
      accessor: "grade",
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

  const renderRow = (item: StudentList) => (
    <tr
      key={item.id}
      className="border-b border-line last:border-0 hover:bg-raised"
    >
      <td className="py-3 pr-4">
        <div className="flex items-center gap-3">
          <Avatar person={item} />
          <div>
            <h3 className="font-semibold">{fullName(item)}</h3>
            <p className="text-sm text-muted">{item.class?.name}</p>
          </div>
        </div>
      </td>
      <td className="hidden py-3 pr-4 md:table-cell">{item.username}</td>
      <td className="hidden py-3 pr-4 md:table-cell">{item.class?.name.match(/\d+/)?.[0]}</td>
      <td className="hidden whitespace-nowrap py-3 pr-4 lg:table-cell">{item.phone}</td>
      <td className="hidden py-3 pr-4 lg:table-cell">{item.address}</td>
      <td className="py-3 pr-4">
        <div className="flex items-center gap-2">
          <Link
            href={`/list/students/${item.id}`}
            className="btn-icon"
            aria-label={`View ${fullName(item)}`}
          >
            <Icon name="eye" />
          </Link>
          {role === "admin" && (
            <FormContainer table="student" type="delete" id={item.id} />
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
          case "teacherId":
            query.classId = {
              $in: await LessonModel.distinct("classId", { teacherId: value }),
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

  const [studentData, count] = await Promise.all([
    StudentModel.find(query)
      .populate("class")
      .sort({ _id: 1 })
      .skip(skip)
      .limit(ITEM_PER_PAGE)
      .lean(),
    StudentModel.countDocuments(query),
  ]);

  return (
    <ListPage
      title="Students"
      page={p}
      count={count}
      action={role === "admin" && <FormContainer table="student" type="create" />}
    >
      <Table
        columns={columns}
        renderRow={renderRow}
        data={toPlain<StudentList[]>(studentData)}
      />
    </ListPage>
  );
}

export default StudentListPage;
