import { describe, expect, it } from "vitest";
import { enquirySchema, normalisePhone } from "../src/server/validation";

const key = "k".repeat(20);
describe("normalisePhone", () => {
  it.each([["8921363027", "+918921363027"], ["+91 89213-63027", "+918921363027"], ["08921363027", "+918921363027"], ["918921363027", "+918921363027"]])("%s", (i, o) => expect(normalisePhone(i)).toBe(o));
  it.each(["12345", "5921363027", "abcdefghij", ""])("rejects %s", (i) => expect(normalisePhone(i)).toBeNull());
});
describe("enquirySchema", () => {
  it("accepts a valid vehicle enquiry and normalises the phone", () => {
    const r = enquirySchema.parse({ kind: "VEHICLE", name: "Anu", phone: "89213 63027", pickup: "Thrissur", destination: "Munnar", startDate: "2027-01-10", passengers: "12", idempotencyKey: key });
    expect(r.phone).toBe("+918921363027");
  });
  it("rejects client-supplied unknown fields such as status or price", () => {
    const r = enquirySchema.safeParse({ kind: "TOUR", name: "Anu", phone: "8921363027", packageSlug: "x", idempotencyKey: key, status: "CONVERTED" });
    expect(r.success).toBe(false);
  });
  it("rejects bad phone, missing name and impossible passenger counts", () => {
    expect(enquirySchema.safeParse({ kind: "TOUR", name: "A", phone: "123", packageSlug: "x", passengers: 0, idempotencyKey: key }).success).toBe(false);
  });
});
