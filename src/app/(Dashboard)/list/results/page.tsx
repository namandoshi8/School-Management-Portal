import FormContainer from "@/components/FormContainer";
import ListPage from "@/components/ListPage";
import Table from "@/components/Table";
import connectDB from "@/lib/db/connect";
import { AssignmentModel, ExamModel, ResultModel, StudentModel } from "@/lib/db/models";
import type { Assignment, Class, Exam, Lesson, Result, Student, Subject, Teacher } from "@/lib/db/types";
import { contains, parsePage, toPlain } from "@/lib/db/utils";
import { formatDate, fullName } from "@/lib/format";
import { studentFilter } from "@/lib/scope";
import { requireUser } from "@/lib/session";
import { ITEM_PER_PAGE } from "@/lib/settings";

type WithLesson = {
  lesson: (Lesson & { subject: Subject; class: Class; teacher: Teacher }) | null;
};
type PopulatedResult = Result & {
  student: Student | null;
  exam: (Exam & WithLesson) | null;
  assignment: (Assignment & WithLesson) | null;
};

const columns = [
  {
    header: "Title",
    accessor: "title",
  },
  {
    header: "Student",
    accessor: "student",
  },
  {
    header: "Score",
    accessor: "score",
  },
  {
    header: "Teacher",
    accessor: "teacher",
    className: "hidden md:table-cell",
  },
  {
    header: "Class",
    accessor: "class",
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

async function ResultListPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const user = await requireUser();
  const { role } = user;

  const renderRow = (item: PopulatedResult) => {
    // The exam or assignment may have been deleted since.
    const assessment = item.exam ?? item.assignment;
    const lesson = assessment?.lesson;
    return (
      <tr key={item.id} className="border-b border-line last:border-0 hover:bg-raised">
        <td className="py-3 pr-4 font-medium">{assessment?.title ?? "Removed"}</td>
        <td className="py-3 pr-4">{fullName(item.student)}</td>
        <td className="py-3 pr-4 font-semibold tabular-nums">{item.score}</td>
        <td className="hidden py-3 pr-4 md:table-cell">{fullName(lesson?.teacher)}</td>
        <td className="hidden py-3 pr-4 md:table-cell">{lesson?.class?.name}</td>
        <td className="hidden py-3 pr-4 md:table-cell">
          {item.exam
            ? formatDate(item.exam.startTime)
            : item.assignment && formatDate(item.assignment.dueDate)}
        </td>
        <td className="py-3 pr-4">
          <div className="flex items-center gap-2">
            {(role === "admin" ||
              (role === "teacher" && lesson?.teacherId === user.id)) && (
              <>
                <FormContainer
                  table="result"
                  type="update"
                  data={{
                    id: item.id,
                    studentId: item.studentId,
                    score: item.score,
                    assessment: item.exam
                      ? `exam:${item.exam.id}`
                      : item.assignment && `assignment:${item.assignment.id}`,
                    labels: { studentId: fullName(item.student) },
                  }}
                />
                <FormContainer table="result" type="delete" id={item.id} />
              </>
            )}
          </div>
        </td>
      </tr>
    );
  };

  await connectDB();
  const { page, ...queryParams } = await searchParams;

  const { p, skip } = parsePage(page);

  const query: Record<string, any> = {};

  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined) {
        switch (key) {
          case "search": {
            const byTitle = { title: contains(value) };
            query.$or = [
              { examId: { $in: await ExamModel.distinct("_id", byTitle) } },
              {
                assignmentId: {
                  $in: await AssignmentModel.distinct("_id", byTitle),
                },
              },
              {
                studentId: {
                  $in: await StudentModel.distinct("_id", {
                    name: contains(value),
                  }),
                },
              },
              ...(Number.isInteger(Number(value))
                ? [{ score: Number(value) }]
                : []),
            ];
            break;
          }
          case "studentId":
            query.studentId = value;
            break;
        }
      }
    }
  }

  if (role === "student" || role === "parent") {
    query.$and = [
      { studentId: { $in: await StudentModel.distinct("_id", studentFilter(user)) } },
    ];
  }

  const [resultData, count] = await Promise.all([
    ResultModel.find(query)
      .populate([
        "student",
        {
          path: "exam",
          populate: { path: "lesson", populate: ["subject", "class", "teacher"] },
        },
        {
          path: "assignment",
          populate: { path: "lesson", populate: ["subject", "class", "teacher"] },
        },
      ])
      .sort({ _id: -1 })
      .skip(skip)
      .limit(ITEM_PER_PAGE)
      .lean(),
    ResultModel.countDocuments(query),
  ]);

  return (
    <ListPage
      title="Results"
      page={p}
      count={count}
      action={(role === "admin" || role === "teacher") && <FormContainer table="result" type="create" />}
    >
      <Table
        columns={
          role === "admin" || role === "teacher" ? columns : columns.slice(0, -1)
        }
        renderRow={renderRow}
        data={toPlain<PopulatedResult[]>(resultData)}
      />
    </ListPage>
  );
}

export default ResultListPage;
