"use server";

import { redirect } from "next/navigation";
import connectDB from "./db/connect";
import { UserModel } from "./db/models";
import { ROLES, type User } from "./db/types";
import { toPlain } from "./db/utils";
import { QUICK_ACCOUNTS } from "./quickAccounts";
import { verifyPassword } from "./password";
import { createSession, destroySession } from "./session";

const MAX_FAILED_LOGINS = 10;
const LOCK_MS = 15 * 60 * 1000;

export type LoginState = { error: string | null };

/** Checks a password, locking the account for a while after many failures. */
async function passwordError(user: User, password: string) {
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    return "Too many failed attempts. Try again in 15 minutes.";
  }
  if (await verifyPassword(password, user.passwordHash)) {
    await UserModel.updateOne({ _id: user.id }, { failedLogins: 0, lockedUntil: null });
    return null;
  }
  const updated = await UserModel.findOneAndUpdate(
    { _id: user.id },
    { $inc: { failedLogins: 1 } },
    { returnDocument: "after" }
  ).lean();
  if (updated && updated.failedLogins >= MAX_FAILED_LOGINS) {
    await UserModel.updateOne(
      { _id: user.id },
      { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MS) }
    );
  }
  return "Incorrect password.";
}

/** Signs in to the ready-made account for a role. Only admin needs a password. */
export async function signInAs(
  _state: LoginState,
  formData: FormData
): Promise<LoginState> {
  const role = ROLES.find((r) => r === formData.get("role"));
  if (!role) return { error: "Choose how you want to sign in." };

  try {
    await connectDB();
    const usernames = QUICK_ACCOUNTS[role];
    const users = await UserModel.find({ role, username: { $in: usernames } }).lean();
    const user = usernames
      .map((username) => users.find((u) => u.username === username))
      .find(Boolean);
    if (!user) return { error: `There is no ${role} account to sign in to yet.` };
    if (role === "admin") {
      const error = await passwordError(
        toPlain<User>(user),
        String(formData.get("password") ?? "")
      );
      if (error) return { error };
    }
    await createSession(user._id, user.role);
  } catch (err) {
    console.error(err);
    return { error: "Something went wrong. Please try again." };
  }

  // Outside the try block: redirect() works by throwing.
  redirect(`/${role}`);
}

export async function logout() {
  await destroySession();
  redirect("/");
}
