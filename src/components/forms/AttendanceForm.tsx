"use client";

import { saveAttendance } from "@/lib/actions";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect } from "react";
import { toast } from "react-toastify";

/** Everyone starts as present, so only absences need a tap. */
function AttendanceForm({
  lessonId,
  date,
  students,
}: {
  lessonId: number;
  date: string;
  students: { id: string; name: string; present: boolean }[];
}) {
  const [state, formAction] = useActionState(saveAttendance, {
    success: false,
    error: false,
  });
  const router = useRouter();

  useEffect(() => {
    if (state.success) {
      toast("Attendance saved!");
      router.refresh();
    }
  }, [state, router]);

  // Not `action={formAction}`: React would then undo every tap if saving fails.
  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = new FormData(e.currentTarget);
    startTransition(() => formAction(values));
  }

  return (
    <form onSubmit={handleSubmit}>
      <input type="hidden" name="lessonId" value={lessonId} />
      <input type="hidden" name="date" value={date} />
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {students.map((s) => (
          <li key={s.id}>
            <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl bg-raised px-4">
              <input
                type="checkbox"
                name="present"
                value={s.id}
                defaultChecked={s.present}
                className="h-5 w-5"
              />
              {s.name}
            </label>
          </li>
        ))}
      </ul>
      {state.error && (
        <p role="alert" className="mt-4 text-danger">
          {state.message}
        </p>
      )}
      <button className="btn mt-5">Save attendance</button>
    </form>
  );
}

export default AttendanceForm;
