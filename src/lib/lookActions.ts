"use server";

import { cookies } from "next/headers";
import { LOOK_COOKIE, parseLook } from "./look";

export async function setLook(formData: FormData) {
  (await cookies()).set(LOOK_COOKIE, parseLook(String(formData.get("look"))), {
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  });
}
