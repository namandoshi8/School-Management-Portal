"use client";

import { login } from "@/lib/authActions";
import Image from "next/image";
import { useFormState, useFormStatus } from "react-dom";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className="bg-blue-500 text-white my-1 rounded-md text-sm p-[10px] disabled:opacity-50"
    >
      {pending ? "Signing in..." : "Sign In"}
    </button>
  );
}

function LoginForm() {
  const [state, formAction] = useFormState(login, { error: null });

  return (
    <form
      action={formAction}
      className="bg-white p-12 rounded-md shadow-2xl flex flex-col gap-2 w-full max-w-sm"
    >
      <Image
        src="/logo.png"
        alt=""
        width={48}
        height={48}
        className="mx-auto items-center"
      />
      <h1 className="text-xl font-bold flex items-center gap-2 justify-center">
        ND School Portal
      </h1>
      <h2 className="text-gray-400">Sign in to your account</h2>
      {state.error && (
        <p role="alert" className="text-sm text-red-400">
          {state.error}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <label htmlFor="username" className="text-xs text-gray-500">
          Username
        </label>
        <input
          id="username"
          name="username"
          type="text"
          autoComplete="username"
          required
          className="p-2 rounded-md ring-1 ring-gray-300"
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="password" className="text-xs text-gray-500">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="p-2 rounded-md ring-1 ring-gray-300"
        />
      </div>
      <SubmitButton />
    </form>
  );
}

export default LoginForm;
