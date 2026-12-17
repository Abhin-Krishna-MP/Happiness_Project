import { PrismaClient, type Prisma } from "../src/generated/prisma/client";

const prisma = new PrismaClient();
const nullableUnique = {
  bookings: "invoice_no",
  drivers: "admin_user_id",
  vehicles: "registration",
};

const length = (minLength: number, maxLength: number) => ({ bsonType: "string", minLength, maxLength });
const positivePaise = { bsonType: "long", minimum: 1 };
const validators: Record<string, Prisma.InputJsonObject> = {
  enquiries: {
    $jsonSchema: { properties: {
      passengers: { bsonType: ["int", "long", "null"], minimum: 1, maximum: 200 },
      guests: { bsonType: ["int", "long", "null"], minimum: 1, maximum: 20000 },
    } },
    $or: [{ start_date: null }, { end_date: null }, { $expr: { $gte: ["$end_date", "$start_date"] } }],
  },
  vehicles: { $jsonSchema: { properties: { seats: { bsonType: ["int", "long"], minimum: 1, maximum: 100 } } } },
  vehicle_assignments: { $expr: { $gt: ["$end_at", "$start_at"] } },
  bookings: { $jsonSchema: { properties: {
    quoted_paise: { bsonType: ["long", "null"], minimum: 0 },
    advance_paise: { bsonType: ["long", "null"], minimum: 0 },
  } } },
  payments: { $jsonSchema: { properties: { amount_paise: positivePaise } } },
  expenses: { $jsonSchema: { properties: { amount_paise: positivePaise } } },
  enquiry_notes: { $jsonSchema: { properties: { body: length(1, 2000) } } },
  follow_up_tasks: { $jsonSchema: { properties: { title: length(2, 200) } } },
  media_files: { $jsonSchema: { properties: {
    mime: { enum: ["image/jpeg", "image/png", "image/webp", "application/pdf"] },
    size_bytes: { bsonType: ["int", "long"], minimum: 1, maximum: 3145728 },
  } } },
  driver_documents: { $jsonSchema: { properties: { kind: length(2, 40) } } },
  message_templates: { $jsonSchema: { properties: { name: length(2, 60), body: length(2, 1500) } } },
};

async function setup() {
  for (const [collection, field] of Object.entries(nullableUnique)) {
    await prisma.$runCommandRaw({
      createIndexes: collection,
      indexes: [{
        name: `${collection}_${field}_non_null_key`,
        key: { [field]: 1 },
        unique: true,
        partialFilterExpression: { [field]: { $type: "string" } },
      }],
    });
  }
  for (const [collection, validator] of Object.entries(validators)) {
    await prisma.$runCommandRaw({ collMod: collection, validator });
  }
  console.log("MongoDB indexes and validators are ready.");
}

setup().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
