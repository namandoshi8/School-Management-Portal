import type { Role } from "./db/types";

/**
 * The account each card on the sign-in page opens: admin with its password, the
 * others WITHOUT one. The first username that exists is used; the second is the
 * one `db:seed` creates.
 */
export const QUICK_ACCOUNTS: Record<Role, string[]> = {
  student: ["student", "student1"],
  teacher: ["teacher", "teacher1"],
  parent: ["parent", "parentId1"],
  admin: ["admin", "admin1"],
};

/** These accounts can't be renamed, deleted or given a new password. */
export const isQuickAccount = (username: string) =>
  Object.values(QUICK_ACCOUNTS).flat().includes(username);
