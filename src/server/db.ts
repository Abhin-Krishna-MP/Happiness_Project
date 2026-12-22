import "server-only";
import { existsSync } from "node:fs";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { Prisma, PrismaClient } from "@/generated/prisma/client";

/** Lazy singleton so pages that don't touch the database never need DATABASE_URL at build time. */
const g = globalThis as unknown as { __prisma?: PrismaClient };

export function db(): PrismaClient {
  if (!g.__prisma) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not configured");
    if (!process.env.PRISMA_QUERY_ENGINE_LIBRARY && process.platform === "linux") {
      const candidate = path.join(
        process.cwd(),
        "src/generated/prisma/libquery_engine-rhel-openssl-3.0.x.so.node",
      );
      if (existsSync(candidate)) process.env.PRISMA_QUERY_ENGINE_LIBRARY = candidate;
    }
    g.__prisma = new PrismaClient({ datasourceUrl: url });
  }
  return g.__prisma;
}

/** MongoDB stores explicit null and missing fields differently. Both mean no value here. */
export function nullOrMissing<K extends string>(field: K) {
  const isNull = { [field]: null } as Record<K, null>;
  const isMissing = { [field]: { isSet: false } } as Record<K, { isSet: boolean }>;
  return { OR: [isNull, isMissing] };
}

/** Retry whole transactions after a write conflict. Callbacks must only perform database work. */
export async function transaction<T>(
  work: (tx: Prisma.TransactionClient) => Promise<T>,
  retryUnique = false,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await db().$transaction(work);
    } catch (error) {
      const code = error instanceof Prisma.PrismaClientKnownRequestError ? error.code : undefined;
      if (attempt >= 9 || (code !== "P2034" && !(retryUnique && code === "P2002"))) throw error;
      await delay(Math.min(10 * 2 ** attempt, 250) + Math.random() * 20);
    }
  }
}
