import { requireUser } from "./session";

export default async function fetchUserRole() {
  return (await requireUser()).role;
}

export async function fetchUserId() {
  return (await requireUser()).id;
}
