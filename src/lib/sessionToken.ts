// Subpath imports keep jose's Node-only JWE code out of the edge bundle.
import { SignJWT } from "jose/jwt/sign";
import { jwtVerify } from "jose/jwt/verify";
import { ROLES, type Role } from "./db/types";

// Imported by the proxy, which runs on every request, so no database access here.

export const SESSION_COOKIE = "session";
export const SESSION_SECONDS = 60 * 60 * 24 * 7;

export type SessionToken = { sessionId: string; userId: string; role: Role };

function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) {
    throw new Error("AUTH_SECRET must be set to at least 32 characters");
  }
  return new TextEncoder().encode(value);
}

export function signSessionToken({ sessionId, userId, role }: SessionToken) {
  return new SignJWT({ role })
    .setProtectedHeader({ alg: "HS256" })
    .setJti(sessionId)
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(secret());
}

export async function verifySessionToken(
  token: string | undefined
): Promise<SessionToken | null> {
  if (!token) return null;
  const key = secret();
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    const role = ROLES.find((r) => r === payload.role);
    if (!payload.jti || !payload.sub || !role) return null;
    return { sessionId: payload.jti, userId: payload.sub, role };
  } catch {
    return null;
  }
}
