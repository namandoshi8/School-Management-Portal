"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import connectDB from "./db/connect";
import { UserModel } from "./db/models";
import { verifyPassword } from "./password";
import { createSession, destroySession } from "./session";

const MAX_FAILED_LOGINS = 10;
const LOCK_MS = 15 * 60 * 1000;

const loginSchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
});

export type LoginState = { error: string | null };

export async function login(
  _state: LoginState,
  formData: FormData
): Promise<LoginState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Enter your username and password." };
  const { username, password } = parsed.data;

  let role: string;
  try {
    await connectDB();
    const user = await UserModel.findOne({ username }).lean();

    if (user?.lockedUntil && user.lockedUntil > new Date()) {
      return { error: "Too many failed attempts. Try again in 15 minutes." };
    }

    if (!(await verifyPassword(password, user?.passwordHash)) || !user) {
      if (user) {
        const updated = await UserModel.findOneAndUpdate(
          { _id: user._id },
          { $inc: { failedLogins: 1 } },
          { returnDocument: "after" }
        ).lean();
        if (updated && updated.failedLogins >= MAX_FAILED_LOGINS) {
          await UserModel.updateOne(
            { _id: user._id },
            { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MS) }
          );
        }
      }
      return { error: "Incorrect username or password." };
    }

    await UserModel.updateOne(
      { _id: user._id },
      { failedLogins: 0, lockedUntil: null }
    );
    await createSession(user._id, user.role);
    role = user.role;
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
