import FormContainer from "@/components/FormContainer";
import ListPage from "@/components/ListPage";
import Table from "@/components/Table";
import connectDB from "@/lib/db/connect";
import { ExamModel, LessonModel, SubjectModel } from "@/lib/db/models";
import type { Class, Exam, Lesson, Subject, Teacher } from "@/lib/db/types";
import { contains, parseId, parsePage, toPlain } from "@/lib/db/utils";
import { formatDate, formatTime, fullName } from "@/lib/format";
import { classIdsFor } from "@/lib/scope";
import { requireUser } from "@/lib/session";
import { ITEM_PER_PAGE } from "@/lib/settings";

const columns = [
  { header: "Title", accessor: "title" },
  { header: "Subject", accessor: "subject" },
  { header: "Class", accessor: "class", className: "hidden sm:table-cell" },
  {
    header: "Teacher",
    accessor: "teacher",
    className: "hidden md:table-cell",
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

type ExamList = Exam & {
  lesson: (Lesson & { subject: Subject; class: Class; teacher: Teacher }) | null;
};

async function ExamListPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const user = await requireUser();
  const { role } = user;

  const renderRow = (item: ExamList) => (
    <tr
      key={item.id}
      className="border-b border-line last:border-0 hover:bg-raised"
    >
      <td className="py-3 pr-4 font-medium">
        {item.title}
      </td>
      <td className="py-3 pr-4">{item.lesson?.subject?.name}</td>
      <td className="hidden py-3 pr-4 sm:table-cell">{item.lesson?.class?.name}</td>
      <td className="hidden py-3 pr-4 md:table-cell">{fullName(item.lesson?.teacher)}</td>
      <td className="whitespace-nowrap py-3 pr-4">
        {formatDate(item.startTime)}
        <span className="block text-sm text-muted">{formatTime(item.startTime)}</span>
      </td>
      <td className="py-3 pr-4">
        <div className="flex items-center gap-2">
          {(role === "admin" ||
            (role === "teacher" && item.lesson?.teacherId === user.id)) && (
            <>
              <FormContainer table="exam" type="update" data={{
                  id: item.id,
                  title: item.title,
                  lessonId: item.lessonId,
                  startTime: item.startTime,
                  endTime: item.endTime,
                }} />
              <FormContainer table="exam" type="delete" id={item.id} />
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
  const lessonFilter: Record<string, any> = {};

  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined) {
        switch (key) {
          case "search":
            query.$or = [
              { title: contains(value) },
              {
                lessonId: {
                  $in: await LessonModel.distinct("_id", {
                    subjectId: {
                      $in: await SubjectModel.distinct("_id", { name: contains(value) }),
                    },
                  }),
                },
              },
            ];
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

  if (role === "student" || role === "parent") {
    lessonFilter.$and = [{ classId: { $in: await classIdsFor(user) } }];
  }

  if (Object.keys(lessonFilter).length > 0) {
    query.lessonId = { $in: await LessonModel.distinct("_id", lessonFilter) };
  }

  const [examData, count] = await Promise.all([
    ExamModel.find(query)
      .populate({ path: "lesson", populate: ["subject", "class", "teacher"] })
      .sort({ startTime: -1, _id: -1 })
      .skip(skip)
      .limit(ITEM_PER_PAGE)
      .lean(),
    ExamModel.countDocuments(query),
  ]);

  return (
    <ListPage
      title="Exams"
      page={p}
      count={count}
      action={(role === "admin" || role === "teacher") && <FormContainer table="exam" type="create" />}
    >
      <Table
        columns={
          role === "admin" || role === "teacher" ? columns : columns.slice(0, -1)
        }
        renderRow={renderRow}
        data={toPlain<ExamList[]>(examData)}
      />
    </ListPage>
  );
}

export default ExamListPage;
