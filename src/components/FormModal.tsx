"use client";

import {
  createExam,
  createParent,
  deleteAnnouncement,
  deleteAssignment,
  deleteClass,
  deleteEvent,
  deleteExam,
  deleteLesson,
  deleteParent,
  deleteResult,
  deleteStudent,
  deleteSubject,
  deleteTeacher,
  saveAnnouncement,
  saveAssignment,
  saveEvent,
  saveLesson,
  saveResult,
  updateExam,
  updateParent,
} from "@/lib/actions";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useFormState } from "react-dom";
import { toast } from "react-toastify";
import type { FormContainerProps } from "./FormContainer";
import type { Field } from "./forms/RecordForm";
import Icon from "./Icon";

type Table = FormContainerProps["table"];

const deleteActions: Record<Table, typeof deleteSubject> = {
  subject: deleteSubject,
  class: deleteClass,
  teacher: deleteTeacher,
  student: deleteStudent,
  parent: deleteParent,
  lesson: deleteLesson,
  exam: deleteExam,
  assignment: deleteAssignment,
  result: deleteResult,
  event: deleteEvent,
  announcement: deleteAnnouncement,
};

// USE LAZY LOADING
const loading = () => <p>Loading...</p>;
const customForms: { [key: string]: React.ComponentType<any> } = {
  teacher: dynamic(() => import("./forms/TeacherForm"), { loading }),
  student: dynamic(() => import("./forms/StudentForm"), { loading }),
  subject: dynamic(() => import("./forms/SubjectForm"), { loading }),
  class: dynamic(() => import("./forms/ClassForm"), { loading }),
};
const RecordForm = dynamic(() => import("./forms/RecordForm"), { loading });

const title: Field = { name: "title", label: "Title" };
const description: Field = { name: "description", label: "Description", type: "textarea", required: false };
const from: Field = { name: "startTime", label: "Starts", type: "datetime-local" };
const until: Field = { name: "endTime", label: "Ends", type: "datetime-local" };
const lesson: Field = { name: "lessonId", label: "Lesson", options: [] };
const forClass: Field = { name: "classId", label: "For", options: [], required: false };

/** Fields with empty options get theirs from the server (see formOptions). */
const recordForms: {
  [key: string]: { create: any; update: any; fields: Field[] };
} = {
  parent: {
    create: createParent,
    update: updateParent,
    fields: [
      { name: "username", label: "Username" },
      { name: "password", label: "Password", type: "password", required: false },
      { name: "name", label: "First name" },
      { name: "surname", label: "Last name" },
      { name: "email", label: "Email", type: "email", required: false },
      { name: "phone", label: "Phone" },
      { name: "address", label: "Address", required: false },
    ],
  },
  lesson: {
    create: saveLesson,
    update: saveLesson,
    fields: [
      { name: "name", label: "Name" },
      {
        name: "day",
        label: "Day",
        options: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map(
          (day) => ({ value: day.toUpperCase(), label: day })
        ),
      },
      { ...from, type: "time" },
      { ...until, type: "time" },
      { name: "subjectId", label: "Subject", options: [] },
      { name: "classId", label: "Class", options: [] },
      { name: "teacherId", label: "Teacher", options: [] },
    ],
  },
  exam: { create: createExam, update: updateExam, fields: [title, lesson, from, until] },
  assignment: {
    create: saveAssignment,
    update: saveAssignment,
    fields: [
      title,
      lesson,
      { name: "startDate", label: "Set on", type: "datetime-local" },
      { name: "dueDate", label: "Due", type: "datetime-local" },
    ],
  },
  result: {
    create: saveResult,
    update: saveResult,
    fields: [
      { name: "studentId", label: "Student", options: [] },
      { name: "assessment", label: "Exam or assignment", options: [] },
      { name: "score", label: "Score out of 100", type: "number" },
    ],
  },
  event: {
    create: saveEvent,
    update: saveEvent,
    fields: [title, forClass, from, until, description],
  },
  announcement: {
    create: saveAnnouncement,
    update: saveAnnouncement,
    fields: [title, forClass, { name: "date", label: "Date", type: "datetime-local" }, description],
  },
};

function DeleteForm({ table, id, onDone }: { table: Table; id: number | string; onDone: () => void }) {
  const [state, formAction] = useFormState(deleteActions[table], {
    success: false,
    error: false,
  });
  const router = useRouter();

  useEffect(() => {
    if (state.success) {
      toast(`The ${table} has been deleted!`);
      onDone();
      router.refresh();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="id" value={id} />
      <h2 className="pr-12 text-2xl">Delete this {table}?</h2>
      <p>This can&apos;t be undone.</p>
      {state.error && (
        <p role="alert" className="text-danger">
          {state.message}
        </p>
      )}
      <button className="btn self-start !bg-danger !text-danger-ink">Delete</button>
    </form>
  );
}

function FormModal({
  table,
  type,
  data,
  id,
  relatedData,
}: FormContainerProps & { relatedData?: any }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function renderForm() {
    if (type === "delete") {
      return id === undefined ? null : <DeleteForm table={table} id={id} onDone={close} />;
    }
    const CustomForm = customForms[table];
    if (CustomForm) {
      return <CustomForm type={type} data={data} setOpen={setOpen} relatedData={relatedData} />;
    }
    const form = recordForms[table];
    return (
      <RecordForm
        title={type === "create" ? `Add ${/^[aeiou]/.test(table) ? "an" : "a"} ${table}` : `Edit ${table}`}
        noun={table[0].toUpperCase() + table.slice(1)}
        action={form[type]}
        fields={form.fields.map((field) => ({
          ...field,
          options: relatedData?.[field.name] ?? field.options,
        }))}
        data={data}
        onDone={close}
      />
    );
  }

  return (
    <>
      {type === "create" ? (
        <button type="button" className="btn" onClick={() => setOpen(true)}>
          <Icon name="plus" /> Add {table}
        </button>
      ) : (
        <button
          type="button"
          className="btn-icon"
          aria-label={type === "update" ? `Edit ${table}` : `Delete ${table}`}
          onClick={() => setOpen(true)}
        >
          <Icon name={type === "update" ? "edit" : "trash"} />
        </button>
      )}
      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 p-4">
          <div role="dialog" aria-modal="true" className="panel relative w-full max-w-3xl p-6 text-left text-base font-normal">
            {renderForm()}
            <button type="button" className="btn-icon absolute right-4 top-4" aria-label="Close" onClick={close}>
              <Icon name="close" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default FormModal;
