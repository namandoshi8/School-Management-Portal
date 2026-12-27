import FormContainer from "@/components/FormContainer";
import Pagination from "@/components/Pagination";
import Table from "@/components/Table";
import TableSearch from "@/components/TableSearch";
// import { examsData, role } from "@/lib/data";
import connectDB from "@/lib/db/connect";
import { ExamModel, LessonModel, SubjectModel } from "@/lib/db/models";
import type { Class, Exam, Lesson, Subject, Teacher } from "@/lib/db/types";
import { contains, parseId, parsePage, toPlain } from "@/lib/db/utils";
import fetchUserRole from "@/lib/fetchUserRole";
import { ITEM_PER_PAGE } from "@/lib/settings";
import Image from "next/image";

// type Exam = {
//   id: number;
//   subject: string;
//   class: string;
//   teacher: string;
//   date: string;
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
    header: "Date",
    accessor: "date",
    className: "hidden md:table-cell",
  },
  {
    header: "Actions",
    accessor: "action",
  },
];

type ExamList = Exam & {
  lesson: { subject: Subject; class: Class; teacher: Teacher };
};

async function ExamListPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | undefined };
}) {
  const role = await fetchUserRole();

  const renderRow = (item: ExamList) => (
    <tr
      key={item.id}
      className="border-b border-gray-200 even:bg-slate-50 text-sm hover:bg-PurpleLight"
    >
      <td className="flex items-center gap-4 p-4">
        {item.lesson.subject.name}
      </td>
      <td>{item.lesson.class.name}</td>
      <td className="hidden md:table-cell">{item.lesson.teacher.name}</td>
      <td className="hidden md:table-cell">
        {new Intl.DateTimeFormat("en-US").format(item.startTime)}
      </td>
      <td>
        <div className="flex items-center gap-2">
          {(role === "admin" || role === "teacher") && (
            <>
              <FormContainer table="exam" type="update" data={item} />
              <FormContainer table="exam" type="delete" id={item.id} />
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
  const lessonFilter: Record<string, any> = {};

  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined) {
        switch (key) {
          case "search":
            lessonFilter.subjectId = {
              $in: await SubjectModel.distinct("_id", { name: contains(value) }),
            };
            break;
          case "classId":
            lessonFilter.classId = parseId(value);
            break;
          case "teacherId":
            lessonFilter.teacherId = value;
            break;
          default:
            break;
        }
      }
    }
  }

  if (Object.keys(lessonFilter).length > 0) {
    query.lessonId = { $in: await LessonModel.distinct("_id", lessonFilter) };
  }

  const [examData, count] = await Promise.all([
    ExamModel.find(query)
      .populate({ path: "lesson", populate: ["subject", "class", "teacher"] })
      .sort({ _id: 1 })
      .skip(skip)
      .limit(ITEM_PER_PAGE)
      .lean(),
    ExamModel.countDocuments(query),
  ]);

  return (
    <div className="bg-white p-4 rounded-md flex-1 m-4 mt-0">
      {/* TOP */}
      <div className="flex items-center justify-between">
        <h1 className="hidden md:block text-lg font-semibold">All Exams</h1>
        <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto">
          <TableSearch />
          <div className="flex items-center gap-4 self-end">
            <button className="w-8 h-8 flex items-center justify-center rounded-full bg-Yellow">
              <Image src="/filter.png" alt="" width={14} height={14} />
            </button>
            <button className="w-8 h-8 flex items-center justify-center rounded-full bg-Yellow">
              <Image src="/sort.png" alt="" width={14} height={14} />
            </button>
            {(role === "admin" || role === "teacher") && (
              <FormContainer table="exam" type="create" />
            )}
          </div>
        </div>
      </div>
      {/* LIST */}
      <Table columns={columns} renderRow={renderRow} data={toPlain<ExamList[]>(examData)} />
      {/* PAGINATION */}
      <Pagination page={p} count={count} />
    </div>
  );
}

export default ExamListPage;
