/**
 * Sets a user's password, or creates an admin.
 *
 *   npm run user:set -- <username>
 *   npm run user:set -- <username> --create-admin
 *
 * Prompts for the password, or reads it from piped input.
 */
import { randomUUID } from "crypto";
import mongoose from "mongoose";
import { createInterface } from "readline";
import { Writable } from "stream";
import connectDB from "../src/lib/db/connect";
import { AdminModel, SessionModel, UserModel } from "../src/lib/db/models";
import { hashPassword } from "../src/lib/password";

function readPassword(): Promise<string> {
  process.stdout.write("New password (at least 8 characters): ");
  const silent = new Writable({ write: (_chunk, _encoding, done) => done() });
  const reader = createInterface({
    input: process.stdin,
    output: silent,
    terminal: process.stdin.isTTY,
  });
  return new Promise((resolve) => {
    let answered = false;
    reader.once("line", (line) => {
      answered = true;
      reader.close();
      resolve(line);
    });
    reader.once("close", () => {
      process.stdout.write("\n");
      if (!answered) resolve("");
    });
  });
}

async function main() {
  const [username, option] = process.argv.slice(2);
  if (!username || (option && option !== "--create-admin")) {
    throw new Error("Usage: npm run user:set -- <username> [--create-admin]");
  }

  await connectDB();
  const existing = await UserModel.findOne({ username }).lean();
  if (option && existing) throw new Error(`"${username}" already exists`);
  if (!option && !existing) throw new Error(`No user named "${username}"`);

  const password = await readPassword();
  if (password.length < 8) throw new Error("Password is too short");
  const passwordHash = await hashPassword(password);

  if (existing) {
    await UserModel.updateOne(
      { _id: existing._id },
      { passwordHash, failedLogins: 0, lockedUntil: null }
    );
    await SessionModel.deleteMany({ userId: existing._id });
    console.log(`Password set for ${existing.role} "${username}"`);
  } else {
    const id = randomUUID();
    await UserModel.create({ _id: id, username, role: "admin", passwordHash });
    await AdminModel.create({ _id: id, username });
    console.log(`Created admin "${username}"`);
  }
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
