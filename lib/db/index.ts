import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

/**
 * Un solo pool por proceso. En desarrollo Next recarga los módulos con
 * frecuencia; guardarlo en globalThis evita abrir un pool por recarga.
 */
const globalParaDb = globalThis as unknown as { poolActRecreativas?: Pool };

const pool =
  globalParaDb.poolActRecreativas ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
  });

if (process.env.NODE_ENV !== "production") {
  globalParaDb.poolActRecreativas = pool;
}

export const db = drizzle(pool, { schema });
export { pool, schema };
export default db;
