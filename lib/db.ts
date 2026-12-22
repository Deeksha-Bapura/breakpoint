import { Pool } from "pg";

// Next.js reloads modules in development. Keeping the pool on globalThis avoids leaking connections.
const holder = globalThis as unknown as { pool?: Pool };

export function db(): Pool {
  if (!holder.pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is not set. See README.md, \"Running locally\".");
    holder.pool = new Pool({ connectionString, max: 5 });
    holder.pool.on("error", (error) => console.error("Idle database connection failed", error));
  }
  return holder.pool;
}
