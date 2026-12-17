/**
 * Role → permission matrix. Pure data so it is importable on server and client and fully unit-tested.
 * The SERVER is the authority: every protected action calls requirePermission(); hiding a button is only cosmetics.
 */
export const ROLES = ["OWNER", "MANAGER", "BOOKING_STAFF", "FLEET_MANAGER", "EVENT_MANAGER", "DRIVER"] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  "dashboard.view",
  "enquiries.read", "enquiries.write",
  "customers.read", "customers.write", "customers.contact", // contact = see phone/email
  "bookings.read", "bookings.write",
  "quotations.write",
  "fleet.read", "fleet.write", "fleet.assign", "calendar.read",
  "drivers.read", "drivers.write", "drivers.documents",
  "packages.read", "packages.write",
  "events.read", "events.write", "gallery.write",
  "finance.read", "finance.write",
  "reports.read",
  "tasks.write", "settings.write", "users.manage", "audit.read", "recycle.manage",
  "driver.trips", // the restricted driver interface only
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const all = [...PERMISSIONS].filter((p) => p !== "driver.trips");

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  OWNER: all,
  MANAGER: all.filter((p) => !["users.manage", "settings.write"].includes(p)),
  BOOKING_STAFF: ["dashboard.view", "enquiries.read", "enquiries.write", "customers.read", "customers.write", "customers.contact", "bookings.read", "bookings.write", "quotations.write", "calendar.read", "fleet.read", "packages.read", "tasks.write"],
  FLEET_MANAGER: ["dashboard.view", "fleet.read", "fleet.write", "fleet.assign", "calendar.read", "drivers.read", "drivers.write", "drivers.documents", "bookings.read", "tasks.write"],
  EVENT_MANAGER: ["dashboard.view", "events.read", "events.write", "gallery.write", "enquiries.read", "enquiries.write", "customers.read", "customers.contact", "bookings.read", "tasks.write"],
  DRIVER: ["driver.trips"],
};

export const can = (role: Role, p: Permission) => ROLE_PERMISSIONS[role].includes(p);
/** Roles allowed into the /admin area at all (drivers get /driver only). */
export const isStaff = (role: Role) => role !== "DRIVER";
