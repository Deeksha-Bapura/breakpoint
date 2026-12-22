import "server-only";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";

/**
 * There is no login. A random ID in a cookie gives each browser its own saved
 * shortlist, so two people reviewing the demo do not overwrite each other.
 */
const COOKIE = "workspace";

export async function readWorkspaceId(): Promise<string | null> {
  const value = (await cookies()).get(COOKIE)?.value;
  return z.uuid().safeParse(value).success ? value! : null;
}

/** Only works inside a route handler, where cookies can be written. */
export async function ensureWorkspaceId(): Promise<string> {
  const existing = await readWorkspaceId();
  if (existing) return existing;
  const id = randomUUID();
  (await cookies()).set(COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
  });
  return id;
}
