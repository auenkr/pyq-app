import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Db = ReturnType<typeof createDb>;

export function createDb(databaseUrl = process.env.DATABASE_URL ?? "postgres://pyq:pyq@localhost:5432/pyq") {
  const client = postgres(databaseUrl, { prepare: false });
  return drizzle(client, { schema });
}

export const db = createDb();
