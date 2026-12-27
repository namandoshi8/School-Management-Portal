import FormContainer from "@/components/FormContainer";
import ListPage from "@/components/ListPage";
import Table from "@/components/Table";
import fetchUserRole from "@/lib/fetchUserRole";
import connectDB from "@/lib/db/connect";
import { LessonModel, ClassModel, SubjectModel, TeacherModel } from "@/lib/db/models";
import type { Class, Lesson, Subject, Teacher } from "@/lib/db/types";
import { contains, parseId, parsePage, toPlain } from "@/lib/db/utils";
import { formatTime, fullName } from "@/lib/format";
import { ITEM_PER_PAGE } from "@/lib/settings";

const columns = [
  {
    header: "Subject",
    accessor: "name",
  },
  {
    header: "Class",
    accessor: "class",
  },
  {
    header: "When",
    accessor: "when",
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
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const role = await fetchUserRole();
  const renderRow = (item: LessonList) => (
    <tr
      key={item.id}
      className="border-b border-line last:border-0 hover:bg-raised"
    >
      <td className="py-3 pr-4 font-medium">{item.subject?.name ?? item.name}</td>
      <td className="py-3 pr-4">{item.class?.name}</td>
      <td className="py-3 pr-4 capitalize">
        {item.day.toLowerCase()}{" "}
        <span className="block text-sm normal-case tabular-nums text-muted">
          {formatTime(item.startTime)} to {formatTime(item.endTime)}
        </span>
      </td>
      <td className="hidden py-3 pr-4 md:table-cell">{fullName(item.teacher)}</td>
      <td className="py-3 pr-4">
        <div className="flex items-center gap-2">
          {role === "admin" && (
            <>
              <FormContainer table="lesson" type="update" data={{
                  id: item.id,
                  name: item.name,
                  day: item.day,
                  startTime: item.startTime,
                  endTime: item.endTime,
                  subjectId: item.subjectId,
                  classId: item.classId,
                  teacherId: item.teacherId,
                }} />
              <FormContainer table="lesson" type="delete" id={item.id} />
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
    <ListPage
      title="Lessons"
      page={p}
      count={count}
      action={role === "admin" && <FormContainer table="lesson" type="create" />}
    >
      <Table
        columns={columns}
        renderRow={renderRow}
        data={toPlain<LessonList[]>(lessonData)}
      />
    </ListPage>
  );
}

export default LessonListPage;
