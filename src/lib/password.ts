import bcrypt from "bcryptjs";

export const hashPassword = (password: string) => bcrypt.hash(password, 12);

// Compared against when there is no such user, so that response times don't
// reveal which usernames exist.
const DUMMY_HASH = bcrypt.hashSync("no-such-user", 12);

export async function verifyPassword(
  password: string,
  hash: string | null | undefined
) {
  const matches = await bcrypt.compare(password, hash || DUMMY_HASH);
  return Boolean(hash) && matches;
}
