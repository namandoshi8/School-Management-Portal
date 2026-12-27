"use client";

import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect } from "react";
import { toast } from "react-toastify";

type Option = { value: string | number; label: string };
export type Field = {
  name: string;
  label: string;
  type?: "text" | "password" | "email" | "number" | "textarea" | "time" | "datetime-local";
  options?: Option[];
  required?: boolean;
};
type State = { success: boolean; error: boolean; message?: string };

const pad = (n: number) => String(n).padStart(2, "0");

function toInput(value: unknown, type: Field["type"]) {
  if (value === null || value === undefined) return "";
  if (!(value instanceof Date)) return String(value);
  const time = `${pad(value.getHours())}:${pad(value.getMinutes())}`;
  if (type === "time") return time;
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}T${time}`;
}

/** A create/update form described by a list of fields. */
function RecordForm({
  title,
  noun,
  fields,
  action,
  data,
  onDone,
}: {
  title: string;
  noun: string;
  fields: Field[];
  action: (state: State, input: unknown) => Promise<State>;
  data?: any;
  onDone: () => void;
}) {
  const [state, formAction] = useActionState(action, { success: false, error: false });
  const router = useRouter();

  useEffect(() => {
    if (state.success) {
      toast(`${noun} saved!`);
      onDone();
      router.refresh();
    }
    // Only when a submission finishes; onDone changes on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = new FormData(e.currentTarget);
    const input: Record<string, unknown> = { id: data?.id };
    for (const field of fields) {
      const value = String(values.get(field.name) ?? "");
      // Convert here, in the user's time zone, rather than on the server.
      if (field.type === "datetime-local") input[field.name] = new Date(value);
      else if (field.type === "time") input[field.name] = new Date(`2024-01-01T${value}`);
      else input[field.name] = value;
    }
    startTransition(() => formAction(input));
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <h2 className="pr-12 text-2xl">{title}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => {
          const props = {
            id: `field-${field.name}`,
            name: field.name,
            required: field.required ?? true,
            defaultValue: toInput(data?.[field.name], field.type),
            className: "field",
          };
          // Keep the current choice selectable even when it isn't offered.
          const current = data?.labels?.[field.name];
          const options =
            current && !field.options?.some((o) => o.value === data[field.name])
              ? [{ value: data[field.name], label: current }, ...(field.options ?? [])]
              : field.options;
          return (
            <div key={field.name} className={field.type === "textarea" ? "sm:col-span-2" : ""}>
              <label htmlFor={props.id} className="mb-1 block font-medium">
                {field.label}
              </label>
              {options ? (
                <select {...props}>
                  {(field.required ?? true) && <option value="">Choose…</option>}
                  {options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : field.type === "textarea" ? (
                <textarea {...props} rows={4} />
              ) : (
                <input {...props} type={field.type ?? "text"} />
              )}
            </div>
          );
        })}
      </div>
      {state.error && (
        <p role="alert" className="text-danger">
          {state.message}
        </p>
      )}
      <button className="btn self-start">Save</button>
    </form>
  );
}

export default RecordForm;
