import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { istDay } from "@/lib/format";

const references = {
  enquiry: { prefix: "HP", digits: 6 },
  booking: { prefix: "HP-B", digits: 5 },
  receipt: { prefix: "HP-R", digits: 5 },
  invoice: { prefix: "HP-I", digits: 5 },
} as const;

export async function nextReference(tx: Prisma.TransactionClient, kind: keyof typeof references) {
  const { value } = await tx.counter.upsert({
    where: { id: kind },
    create: { id: kind, value: 1n },
    update: { value: { increment: 1n } },
  });
  const { prefix, digits } = references[kind];
  const now = new Date();
  const year = kind === "enquiry" ? istDay(now).slice(0, 4) : now.getUTCFullYear();
  return `${prefix}-${year}-${String(value).padStart(digits, "0")}`;
}
