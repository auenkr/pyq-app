import { and, eq, gt } from "drizzle-orm";
import { createDb, sessions, users, type Db } from "@pyq/db";
import { hashToken } from "../auth/tokens";

export type AuthUser = {
  id: string;
  username: string;
  email: string;
  role: "admin" | "client";
  emailVerified: boolean;
};

export type Context = {
  db: Db;
  user: AuthUser | null;
  sessionId: string | null;
};

export async function createContext(req: Request, db = createDb()): Promise<Context> {
  const authorization = req.headers.get("authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice("Bearer ".length) : null;

  if (!token) {
    return { db, user: null, sessionId: null };
  }

  const [session] = await db
    .select({ sessionId: sessions.id, user: users })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, await hashToken(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);

  if (!session || session.user.emailVerified === false) {
    return { db, user: null, sessionId: null };
  }

  return {
    db,
    sessionId: session.sessionId,
    user: {
      id: session.user.id,
      username: session.user.username,
      email: session.user.email,
      role: session.user.role,
      emailVerified: session.user.emailVerified
    }
  };
}
