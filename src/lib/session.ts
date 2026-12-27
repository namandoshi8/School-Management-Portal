import "server-only";
import { randomUUID } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import connectDB from "./db/connect";
import { SessionModel, UserModel } from "./db/models";
import type { Role } from "./db/types";
import {
  SESSION_COOKIE,
  SESSION_SECONDS,
  signSessionToken,
  verifySessionToken,
} from "./sessionToken";

export type CurrentUser = { id: string; username: string; role: Role };

/** The signed-in user, checked against the database once per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!token) return null;

  await connectDB();
  const session = await SessionModel.findOne({
    _id: token.sessionId,
    userId: token.userId,
    expiresAt: { $gt: new Date() },
  }).lean();
  if (!session) return null;

  const user = await UserModel.findById(session.userId).lean();
  // The proxy trusts the token's role, so a role change ends the session.
  if (!user || user.role !== token.role) return null;
  return { id: user._id, username: user.username, role: user.role };
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/");
  return user;
}

export async function createSession(userId: string, role: Role) {
  const sessionId = randomUUID();
  await SessionModel.create({
    _id: sessionId,
    userId,
    expiresAt: new Date(Date.now() + SESSION_SECONDS * 1000),
  });
  (await cookies()).set(
    SESSION_COOKIE,
    await signSessionToken({ sessionId, userId, role }),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_SECONDS,
    }
  );
}

export async function destroySession() {
  const token = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (token) {
    await connectDB();
    await SessionModel.deleteOne({ _id: token.sessionId });
  }
  (await cookies()).delete(SESSION_COOKIE);
}
