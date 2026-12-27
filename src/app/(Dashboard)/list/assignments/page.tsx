import FormContainer from "@/components/FormContainer";
import ListPage from "@/components/ListPage";
import Table from "@/components/Table";
import connectDB from "@/lib/db/connect";
import { AssignmentModel, LessonModel, SubjectModel } from "@/lib/db/models";
import type { Assignment, Class, Lesson, Subject, Teacher } from "@/lib/db/types";
import { contains, parseId, parsePage, toPlain } from "@/lib/db/utils";
import { formatDate, formatTime, fullName } from "@/lib/format";
import { classIdsFor } from "@/lib/scope";
import { requireUser } from "@/lib/session";
import { ITEM_PER_PAGE } from "@/lib/settings";

type AssignmentList = Assignment & {
  lesson: (Lesson & { subject: Subject; class: Class; teacher: Teacher }) | null;
};

async function AssignmentListPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const user = await requireUser();
  const { role } = user;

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
      header: "Due Date",
      accessor: "dueDate",
    },
    {
      header: "Actions",
      accessor: "action",
    },
  ];

  const renderRow = (item: AssignmentList) => (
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
        {formatDate(item.dueDate)}
        <span className="block text-sm text-muted">{formatTime(item.dueDate)}</span>
      </td>
      <td className="py-3 pr-4">
        <div className="flex items-center gap-2">
          {(role === "admin" ||
            (role === "teacher" && item.lesson?.teacherId === user.id)) && (
            <>
              <FormContainer table="assignment" type="update" data={{
                  id: item.id,
                  title: item.title,
                  lessonId: item.lessonId,
                  startDate: item.startDate,
                  dueDate: item.dueDate,
                }} />
              <FormContainer table="assignment" type="delete" id={item.id} />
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

  if (role === "teacher") lessonFilter.$and = [{ teacherId: user.id }];
  if (role === "student" || role === "parent") {
    lessonFilter.$and = [{ classId: { $in: await classIdsFor(user) } }];
  }

  if (Object.keys(lessonFilter).length > 0) {
    query.lessonId = { $in: await LessonModel.distinct("_id", lessonFilter) };
  }

  const [assignmentData, count] = await Promise.all([
    AssignmentModel.find(query)
      .populate({ path: "lesson", populate: ["subject", "class", "teacher"] })
      .sort({ dueDate: -1, _id: -1 })
      .skip(skip)
      .limit(ITEM_PER_PAGE)
      .lean(),
    AssignmentModel.countDocuments(query),
  ]);

  return (
    <ListPage
      title="Assignments"
      page={p}
      count={count}
      action={(role === "admin" || role === "teacher") && <FormContainer table="assignment" type="create" />}
    >
      <Table
        columns={
          role === "admin" || role === "teacher" ? columns : columns.slice(0, -1)
        }
        renderRow={renderRow}
        data={toPlain<AssignmentList[]>(assignmentData)}
      />
    </ListPage>
  );
}

export default AssignmentListPage;
