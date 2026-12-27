import FormContainer from "@/components/FormContainer";
import ListPage from "@/components/ListPage";
import Table from "@/components/Table";
import fetchUserRole from "@/lib/fetchUserRole";
import connectDB from "@/lib/db/connect";
import { ParentModel } from "@/lib/db/models";
import type { Parent, Student } from "@/lib/db/types";
import { contains, parsePage, toPlain } from "@/lib/db/utils";
import { fullName } from "@/lib/format";
import { ITEM_PER_PAGE } from "@/lib/settings";

const columns = [
  {
    header: "Info",
    accessor: "info",
  },
  {
    header: "Student Names",
    accessor: "students",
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

type ParentList = Parent & { students: Student[] };

async function ParentListPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const role = await fetchUserRole();

  const renderRow = (item: ParentList) => (
    <tr
      key={item.id}
      className="border-b border-line last:border-0 hover:bg-raised"
    >
      <td className="py-3 pr-4 font-medium">
        <h3 className="font-semibold">{fullName(item)}</h3>
        <p className="text-sm text-muted">{item.email}</p>
      </td>
      <td className="hidden py-3 pr-4 md:table-cell">
        {item.students.map((student) => fullName(student)).join(", ")}
      </td>
      <td className="hidden whitespace-nowrap py-3 pr-4 lg:table-cell">{item.phone}</td>
      <td className="hidden py-3 pr-4 lg:table-cell">{item.address}</td>
      <td className="py-3 pr-4">
        <div className="flex items-center gap-2">
          {role === "admin" && (
            <>
              <FormContainer table="parent" type="update" data={item} />
              <FormContainer table="parent" type="delete" id={item.id} />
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
          case "search":
            query.name = contains(value);
            break;
          default:
            break;
        }
      }
    }
  }

  const [parentData, count] = await Promise.all([
    ParentModel.find(query)
      .populate("students")
      .sort({ _id: 1 })
      .skip(skip)
      .limit(ITEM_PER_PAGE)
      .lean(),
    ParentModel.countDocuments(query),
  ]);

  return (
    <ListPage
      title="Parents"
      page={p}
      count={count}
      action={role === "admin" && <FormContainer table="parent" type="create" />}
    >
      <Table
        columns={columns}
        renderRow={renderRow}
        data={toPlain<ParentList[]>(parentData)}
      />
    </ListPage>
  );
}

export default ParentListPage;
