import { spawn } from "node:child_process";
import { once } from "node:events";
import { createInterface } from "node:readline";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client";
import { toPaise } from "../src/lib/money";

const tables = [
  "business_settings", "destinations", "packages", "package_destinations", "package_days",
  "vehicles", "pricing_rules", "event_categories", "event_tiers", "catering_menus",
  "decorations", "testimonials", "faqs", "customers", "enquiries", "custom_itineraries", "itinerary_stops",
  "admin_users", "admin_sessions", "drivers", "bookings", "booking_status_history", "vehicle_assignments",
  "payments", "expenses", "follow_up_tasks", "enquiry_notes", "notifications", "outbox_events",
  "audit_logs", "media_files", "driver_documents", "message_templates",
] as const;
const sequences = {
  enquiry: "enquiry_ref_seq",
  booking: "booking_ref_seq",
  receipt: "receipt_no_seq",
  invoice: "invoice_no_seq",
};
const calendarDates = new Set(["start_date", "end_date", "licence_expiry", "received_on", "spent_on", "due_on", "expires_on"]);
const versioned = new Set(["bookings", "drivers", "vehicles"]);
const decimalColumns: Record<string, string> = {
  quoted_amount: "quoted_paise",
  advance_amount: "advance_paise",
  amount: "amount_paise",
};

function toDocument(table: string, row: Prisma.InputJsonObject): Prisma.InputJsonObject {
  if (table === "counters") return { _id: row.id, value: { $numberLong: String(row.value) } };
  const doc: Record<string, Prisma.InputJsonValue | null> = {
    _id: table === "package_destinations" ? `${row.package_id}:${row.destination_id}` : row.id!,
  };
  for (const [field, value] of Object.entries(row)) {
    if (field === "id" || value === undefined) continue;
    const money = decimalColumns[field];
    if (money) doc[money] = value === null ? null : { $numberLong: String(toPaise(Number(value))) };
    else if (typeof value === "string" && (field.endsWith("_at") || calendarDates.has(field))) {
      doc[field] = { $date: new Date(value).toISOString() };
    } else if (table === "media_files" && field === "data") {
      doc[field] = { $binary: { base64: Buffer.from(String(value).slice(2), "hex").toString("base64"), subType: "00" } };
    } else {
      doc[field] = value;
    }
  }
  if (versioned.has(table)) doc.write_version = { $numberLong: "0" };
  return doc;
}

const prisma = new PrismaClient();

async function main() {
  const sourceUrl = process.env.POSTGRES_SOURCE_URL;
  if (!sourceUrl || !/^postgres(?:ql)?:\/\//.test(sourceUrl)) throw new Error("Set POSTGRES_SOURCE_URL to the PostgreSQL source database.");
  if (!/^mongodb(?:\+srv)?:\/\//.test(process.env.DATABASE_URL ?? "")) throw new Error("Set DATABASE_URL to a new MongoDB target database.");
  const source = new URL(sourceUrl);
  const password = source.searchParams.get("password") ?? (source.password ? decodeURIComponent(source.password) : process.env.PGPASSWORD);
  source.password = "";
  source.searchParams.delete("password");

  for (const collection of [...tables, "counters"]) {
    const result = await prisma.$runCommandRaw({ count: collection, limit: 1 });
    if (result.n !== 0) throw new Error(`MongoDB collection ${collection} must be empty. Use a fresh database for the import.`);
  }

  const sql = [
    "BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;",
    "SET LOCAL TIME ZONE 'UTC';",
    "SET LOCAL bytea_output = 'hex';",
    ...tables.map((table) =>
      `SELECT json_build_object('table', '${table}', 'row', row_to_json(t)) FROM public.${table} AS t;`),
    ...Object.entries(sequences).map(([kind, seq]) =>
      `SELECT json_build_object('table', 'counters', 'row', json_build_object('id', '${kind}', 'value', (CASE WHEN is_called THEN last_value ELSE last_value - 1 END)::text)) FROM public.${seq};`),
    "COMMIT;",
  ].join("\n");

  const psql = spawn("psql", ["-XqAtw", "-v", "ON_ERROR_STOP=1", "--dbname", source.href, "-f", "-"], {
    env: { ...process.env, PGPASSWORD: password },
    stdio: ["pipe", "pipe", "inherit"],
  });
  const finished = once(psql, "close");
  // A missing psql binary can fail before stdout has been consumed.
  void finished.catch(() => {});
  psql.stdin.on("error", () => {});
  psql.stdin.end(sql);

  let collection = "";
  let documents: Prisma.InputJsonObject[] = [];
  let bytes = 0;
  let imported = 0;
  const flush = async () => {
    if (!documents.length) return;
    const result = await prisma.$runCommandRaw({ insert: collection, documents, ordered: true });
    if (result.n !== documents.length || result.writeErrors || result.writeConcernError) {
      throw new Error(`MongoDB rejected part of the ${collection} import. Retry with a fresh target database.`);
    }
    imported += documents.length;
    documents = [];
    bytes = 0;
  };
  try {
    for await (const line of createInterface({ input: psql.stdout, crlfDelay: Infinity })) {
      const { table, row } = JSON.parse(line) as { table: string; row: Prisma.InputJsonObject };
      const document = toDocument(table, row);
      const size = Buffer.byteLength(JSON.stringify(document));
      if (collection !== table || documents.length >= 500 || bytes + size > 8 * 1024 * 1024) await flush();
      collection = table;
      documents.push(document);
      bytes += size;
    }
    const [status] = await finished;
    if (status !== 0) throw new Error("PostgreSQL export failed. Retry with a fresh target database.");
    await flush();
    console.log(`Imported ${imported} MongoDB documents, including the reference counters.`);
  } finally {
    if (psql.exitCode === null) psql.kill();
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
