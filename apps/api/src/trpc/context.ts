import { db, type Db } from "@pyq/db";
import { auth } from "../auth/auth";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "client";
  emailVerified: boolean;
};

export type Context = {
  db: Db;
  user: AuthUser | null;
  sessionId: string | null;
};

export async function createContext(req: Request, database: Db = db): Promise<Context> {
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session) {
    return { db: database, user: null, sessionId: null };
  }

  return {
    db: database,
    sessionId: session.session.id,
    user: {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      role: session.user.role as "admin" | "client",
      emailVerified: session.user.emailVerified
    }
  };
}
