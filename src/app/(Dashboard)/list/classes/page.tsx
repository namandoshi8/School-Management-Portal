import FormContainer from "@/components/FormContainer";
import ListPage from "@/components/ListPage";
import Table from "@/components/Table";
import fetchUserRole from "@/lib/fetchUserRole";
import connectDB from "@/lib/db/connect";
import { ClassModel } from "@/lib/db/models";
import type { Class, Grade, Teacher } from "@/lib/db/types";
import { contains, parsePage, toPlain } from "@/lib/db/utils";
import { fullName } from "@/lib/format";
import { ITEM_PER_PAGE } from "@/lib/settings";

type ClassList = Class & { supervisor: Teacher | null } & { grade: Grade };
async function ClassListPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const role = await fetchUserRole();

  const columns = [
    {
      header: "Class Name",
      accessor: "name",
    },
    {
      header: "Capacity",
      accessor: "capacity",
      className: "hidden md:table-cell",
    },
    {
      header: "Grade",
      accessor: "grade",
      className: "hidden md:table-cell",
    },
    {
      header: "Supervisor",
      accessor: "supervisor",
      className: "hidden md:table-cell",
    },
    {
      header: "Actions",
      accessor: "action",
    },
  ];

  const renderRow = (item: ClassList) => (
    <tr
      key={item.id}
      className="border-b border-line last:border-0 hover:bg-raised"
    >
      <td className="py-3 pr-4 font-medium">{item.name}</td>
      <td className="hidden py-3 pr-4 md:table-cell">{item.capacity}</td>
      <td className="hidden py-3 pr-4 md:table-cell">{item.grade?.level}</td>
      <td className="hidden py-3 pr-4 md:table-cell">{fullName(item.supervisor)}</td>
      <td className="py-3 pr-4">
        <div className="flex items-center gap-2">
          {role === "admin" && (
            <>
              <FormContainer table="class" type="update" data={item} />
              <FormContainer table="class" type="delete" id={item.id} />
            </>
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
          case "supervisorId":
            query.supervisorId = value;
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

  const [classData, count] = await Promise.all([
    ClassModel.find(query)
      .populate(["supervisor", "grade"])
      .sort({ _id: 1 })
      .skip(skip)
      .limit(ITEM_PER_PAGE)
      .lean(),
    ClassModel.countDocuments(query),
  ]);

  return (
    <ListPage
      title="Classes"
      page={p}
      count={count}
      action={role === "admin" && <FormContainer table="class" type="create" />}
    >
      <Table
        columns={columns}
        renderRow={renderRow}
        data={toPlain<ClassList[]>(classData)}
      />
    </ListPage>
  );
}

export default ClassListPage;
