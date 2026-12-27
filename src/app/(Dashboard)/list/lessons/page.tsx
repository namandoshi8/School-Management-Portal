import FormModal from "@/components/FormModal";
import Pagination from "@/components/Pagination";
import Table from "@/components/Table";
import TableSearch from "@/components/TableSearch";
import fetchUserRole from "@/lib/fetchUserRole";
// import { lessonsData, role } from "@/lib/data";
import connectDB from "@/lib/db/connect";
import { LessonModel, ClassModel, SubjectModel, TeacherModel } from "@/lib/db/models";
import type { Class, Lesson, Subject, Teacher } from "@/lib/db/types";
import { contains, parseId, parsePage, toPlain } from "@/lib/db/utils";
import { ITEM_PER_PAGE } from "@/lib/settings";
import Image from "next/image";

// type Lesson = {
//   id: number;
//   subject: string;
//   class: string;
//   teacher: string;
// };

const columns = [
  {
    header: "Subject Name",
    accessor: "name",
  },
  {
    header: "Class",
    accessor: "class",
  },
  {
    header: "Teacher",
    accessor: "teacher",
    className: "hidden md:table-cell",
  },
  {
    header: "Actions",
    accessor: "action",
  },
];

type LessonList = Lesson & { teacher: Teacher } & { class: Class } & {
  subject: Subject;
};

async function LessonListPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | undefined };
}) {
  const role = await fetchUserRole();
  const renderRow = (item: LessonList) => (
    <tr
      key={item.id}
      className="border-b border-gray-200 even:bg-slate-50 text-sm hover:bg-PurpleLight"
    >
      <td className="flex items-center gap-4 p-4">{item.subject.name}</td>
      <td>{item.class.name}</td>
      <td className="hidden md:table-cell">{item.teacher.name}</td>
      <td>
        <div className="flex items-center gap-2">
          {role === "admin" && (
            <>
              <FormModal table="lesson" type="update" data={item} />
              <FormModal table="lesson" type="delete" id={item.id} />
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
          case "teacherId":
            query.teacherId = value;
            break;
          case "classId":
            query.classId = parseId(value);
            break;
          case "search": {
            const byName = { name: contains(value) };
            query.$or = [
              { subjectId: { $in: await SubjectModel.distinct("_id", byName) } },
              { classId: { $in: await ClassModel.distinct("_id", byName) } },
              { teacherId: { $in: await TeacherModel.distinct("_id", byName) } },
            ];
            break;
          }
          default:
            break;
        }
      }
    }
  }

  const [lessonData, count] = await Promise.all([
    LessonModel.find(query)
      .populate(["subject", "class", "teacher"])
      .sort({ _id: 1 })
      .skip(skip)
      .limit(ITEM_PER_PAGE)
      .lean(),
    LessonModel.countDocuments(query),
  ]);

  return (
    <div className="bg-white p-4 rounded-md flex-1 m-4 mt-0">
      {/* TOP */}
      <div className="flex items-center justify-between">
        <h1 className="hidden md:block text-lg font-semibold">All Lessons</h1>
        <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto">
          <TableSearch />
          <div className="flex items-center gap-4 self-end">
            <button className="w-8 h-8 flex items-center justify-center rounded-full bg-Yellow">
              <Image src="/filter.png" alt="" width={14} height={14} />
            </button>
            <button className="w-8 h-8 flex items-center justify-center rounded-full bg-Yellow">
              <Image src="/sort.png" alt="" width={14} height={14} />
            </button>
            {role === "admin" && <FormModal table="lesson" type="create" />}
          </div>
        </div>
      </div>
      {/* LIST */}
      <Table columns={columns} renderRow={renderRow} data={toPlain<LessonList[]>(lessonData)} />
      {/* PAGINATION */}
      <Pagination page={p} count={count} />
    </div>
  );
}

export default LessonListPage;
