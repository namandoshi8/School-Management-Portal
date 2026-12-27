"use client";

import Logo from "@/components/Logo";
import RoleArt, { ROLE_HUE } from "@/components/RoleArt";
import { signInAs } from "@/lib/authActions";
import type { Role } from "@/lib/db/types";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";

const roles: { role: Role; label: string; detail: string }[] = [
  { role: "student", label: "Student", detail: "Lessons, exams and results" },
  { role: "teacher", label: "Teacher", detail: "Classes and attendance" },
  { role: "parent", label: "Parent", detail: "Follow your children" },
  { role: "admin", label: "Admin", detail: "Password needed" },
];

function RoleButtons({ onAdmin }: { onAdmin: () => void }) {
  const { pending, data } = useFormStatus();
  return (
    <div className="grid grid-cols-2 gap-4">
      {roles.map(({ role, label, detail }, i) => (
        <button
          key={role}
          type={role === "admin" ? "button" : "submit"}
          onClick={role === "admin" ? onAdmin : undefined}
          name="role"
          value={role}
          disabled={pending}
          style={{ animationDelay: `${150 + i * 90}ms` }}
          className={`${ROLE_HUE[role]} role-card group flex flex-col items-center rounded-panel border-2 border-transparent bg-tint px-3 pb-5 pt-5 text-center text-on-tint disabled:opacity-60`}
        >
          <RoleArt role={role} className="h-24 w-24 sm:h-28 sm:w-28" />
          <span className="mt-3 font-display text-xl font-semibold">{label}</span>
          <span className="mt-0.5 text-sm" aria-live="polite">
            {pending && data.get("role") === role ? "Signing in…" : detail}
          </span>
        </button>
      ))}
    </div>
  );
}

function AdminPassword({ onBack }: { onBack: () => void }) {
  const { pending } = useFormStatus();
  return (
    <div className="panel hue-4 flex flex-col items-center gap-5 !p-8">
      <RoleArt role="admin" className="pop h-28 w-28" />
      <input type="hidden" name="role" value="admin" />
      <div className="w-full">
        <label htmlFor="password" className="mb-1 block font-medium">
          Admin password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          autoFocus
          className="field"
        />
      </div>
      <div className="flex w-full gap-3">
        <button type="button" className="btn-quiet" onClick={onBack} disabled={pending}>
          Back
        </button>
        <button className="btn grow" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </div>
    </div>
  );
}

function LoginForm() {
  const [state, formAction] = useActionState(signInAs, { error: null });
  const [asAdmin, setAsAdmin] = useState(false);

  return (
    <form action={formAction} className="w-full max-w-md">
      <div className="mb-6 flex items-center gap-4">
        <Logo className="h-16 w-16" />
        <div>
          <h1 className="text-3xl leading-tight">Athenaeum School Portal</h1>
          <p className="text-muted">{asAdmin ? "Sign in as admin" : "Choose who you are to sign in"}</p>
        </div>
      </div>
      {state.error && (
        <p role="alert" className="mb-4 text-danger">
          {state.error}
        </p>
      )}
      {asAdmin ? (
        <AdminPassword onBack={() => setAsAdmin(false)} />
      ) : (
        <RoleButtons onAdmin={() => setAsAdmin(true)} />
      )}
    </form>
  );
}

export default LoginForm;
