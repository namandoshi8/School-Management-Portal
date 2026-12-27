import FormContainer from "@/components/FormContainer";
import ListPage from "@/components/ListPage";
import Table from "@/components/Table";
import fetchUserRole from "@/lib/fetchUserRole";
import connectDB from "@/lib/db/connect";
import { SubjectModel } from "@/lib/db/models";
import type { Subject, Teacher } from "@/lib/db/types";
import { contains, parsePage, toPlain } from "@/lib/db/utils";
import { fullName } from "@/lib/format";
import { ITEM_PER_PAGE } from "@/lib/settings";

const columns = [
  {
    header: "Subject Name",
    accessor: "name",
  },
  {
    header: "Teachers",
    accessor: "teachers",
    className: "hidden md:table-cell",
  },
  {
    header: "Actions",
    accessor: "action",
  },
];

type SubjectList = Subject & { teachers: Teacher[] };

async function SubjectListPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const role = await fetchUserRole();

  const renderRow = (item: SubjectList) => (
    <tr
      key={item.id}
      className="border-b border-line last:border-0 hover:bg-raised"
    >
      <td className="py-3 pr-4 font-medium">{item.name}</td>
      <td className="hidden py-3 pr-4 md:table-cell">
        {item.teachers.map((teacher) => fullName(teacher)).join(", ")}
      </td>
      <td className="py-3 pr-4">
        <div className="flex items-center gap-2">
          {role === "admin" && (
            <>
              <FormContainer
                table="subject"
                type="update"
                data={{
                  id: item.id,
                  name: item.name,
                  teachers: item.teachers.map((teacher) => teacher.id),
                }}
              />
              <FormContainer table="subject" type="delete" id={item.id} />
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

  const [subjectData, count] = await Promise.all([
    SubjectModel.find(query)
      .populate("teachers")
      .sort({ _id: 1 })
      .skip(skip)
      .limit(ITEM_PER_PAGE)
      .lean(),
    SubjectModel.countDocuments(query),
  ]);

  return (
    <ListPage
      title="Subjects"
      page={p}
      count={count}
      action={role === "admin" && <FormContainer table="subject" type="create" />}
    >
      <Table
        columns={columns}
        renderRow={renderRow}
        data={toPlain<SubjectList[]>(subjectData)}
      />
    </ListPage>
  );
}

export default SubjectListPage;
