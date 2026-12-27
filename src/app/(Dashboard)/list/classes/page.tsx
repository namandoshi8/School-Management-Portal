// import FormModal from "@/components/FormModal";
import FormContainer from "@/components/FormContainer";
import Pagination from "@/components/Pagination";
import Table from "@/components/Table";
import TableSearch from "@/components/TableSearch";
import fetchUserRole from "@/lib/fetchUserRole";
// import { classesData, role } from "@/lib/data";
import connectDB from "@/lib/db/connect";
import { ClassModel } from "@/lib/db/models";
import type { Class, Grade, Teacher } from "@/lib/db/types";
import { contains, parsePage, toPlain } from "@/lib/db/utils";
import { ITEM_PER_PAGE } from "@/lib/settings";
import Image from "next/image";

// type Class = {
//   id: number;
//   name: string;
//   capacity: number;
//   grade: number;
//   supervisor: string;
// };

type ClassList = Class & { supervisor: Teacher } & { grade: Grade };
async function ClassListPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | undefined };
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
      className="border-b border-gray-200 even:bg-slate-50 text-sm hover:bg-PurpleLight"
    >
      <td className="flex items-center gap-4 p-4">{item.name}</td>
      <td className="hidden md:table-cell">{item.capacity}</td>
      <td className="hidden md:table-cell">{item.grade.level}</td>
      <td className="hidden md:table-cell">{item.supervisor.name}</td>
      <td>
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
  const { page, ...queryParams } = searchParams;

  const { p, skip } = parsePage(page);

  const query: Record<string, any> = {};

  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined) {
        switch (key) {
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
    <div className="bg-white p-4 rounded-md flex-1 m-4 mt-0">
      {/* TOP */}
      <div className="flex items-center justify-between">
        <h1 className="hidden md:block text-lg font-semibold">All Classes</h1>
        <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto">
          <TableSearch />
          <div className="flex items-center gap-4 self-end">
            <button className="w-8 h-8 flex items-center justify-center rounded-full bg-Yellow">
              <Image src="/filter.png" alt="" width={14} height={14} />
            </button>
            <button className="w-8 h-8 flex items-center justify-center rounded-full bg-Yellow">
              <Image src="/sort.png" alt="" width={14} height={14} />
            </button>
            {role === "admin" && <FormContainer table="class" type="create" />}
          </div>
        </div>
      </div>
      {/* LIST */}
      <Table columns={columns} renderRow={renderRow} data={toPlain<ClassList[]>(classData)} />
      {/* PAGINATION */}
      <Pagination page={p} count={count} />
    </div>
  );
}

export default ClassListPage;
