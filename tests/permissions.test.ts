import { describe, expect, it } from "vitest";
import { can, isStaff, PERMISSIONS, ROLE_PERMISSIONS, ROLES } from "../src/lib/permissions";

describe("permission matrix", () => {
  it("every role maps only to known permissions", () => { for (const r of ROLES) for (const p of ROLE_PERMISSIONS[r]) expect(PERMISSIONS).toContain(p); });
  it("owner can do everything except the driver-only screen", () => { for (const p of PERMISSIONS.filter((x) => x !== "driver.trips")) expect(can("OWNER", p)).toBe(true); expect(can("OWNER", "driver.trips")).toBe(false); });
  it("a driver can ONLY use the driver interface", () => {
    expect(ROLE_PERMISSIONS.DRIVER).toEqual(["driver.trips"]);
    for (const p of PERMISSIONS.filter((x) => x !== "driver.trips")) expect(can("DRIVER", p)).toBe(false);
    expect(isStaff("DRIVER")).toBe(false);
  });
  it("only the owner manages users and settings", () => {
    for (const r of ROLES.filter((x) => x !== "OWNER")) { expect(can(r, "users.manage")).toBe(false); expect(can(r, "settings.write")).toBe(false); }
  });
  it("finance is limited to owner and manager", () => { for (const r of ROLES) expect(can(r, "finance.read")).toBe(r === "OWNER" || r === "MANAGER"); });
  it("booking staff cannot touch fleet assignment, drivers or finance", () => { for (const p of ["fleet.write", "fleet.assign", "drivers.read", "drivers.documents", "finance.read", "finance.write"] as const) expect(can("BOOKING_STAFF", p)).toBe(false); });
  it("fleet manager cannot see customer contact details or finance", () => { for (const p of ["customers.contact", "customers.read", "finance.read"] as const) expect(can("FLEET_MANAGER", p)).toBe(false); });
  it("event manager cannot manage fleet or finance", () => { for (const p of ["fleet.write", "fleet.assign", "finance.read", "drivers.read"] as const) expect(can("EVENT_MANAGER", p)).toBe(false); });
});
