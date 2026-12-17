/** Pure booking state machine — no I/O, so it is trivially testable and shared by UI and server. */
export const BOOKING_STATUSES = ["NEW_ENQUIRY", "UNDER_REVIEW", "QUOTATION_SENT", "AWAITING_ADVANCE", "CONFIRMED", "ASSIGNED", "IN_PROGRESS", "COMPLETED", "CANCELLED"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const TRANSITIONS: Record<BookingStatus, readonly BookingStatus[]> = {
  NEW_ENQUIRY: ["UNDER_REVIEW", "CANCELLED"],
  UNDER_REVIEW: ["QUOTATION_SENT", "CANCELLED"],
  QUOTATION_SENT: ["AWAITING_ADVANCE", "UNDER_REVIEW", "CANCELLED"],
  AWAITING_ADVANCE: ["CONFIRMED", "QUOTATION_SENT", "CANCELLED"],
  CONFIRMED: ["ASSIGNED", "CANCELLED"],
  ASSIGNED: ["IN_PROGRESS", "CONFIRMED", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export const STATUS_LABEL: Record<BookingStatus, string> = {
  NEW_ENQUIRY: "New", UNDER_REVIEW: "Under review", QUOTATION_SENT: "Quotation sent", AWAITING_ADVANCE: "Awaiting advance",
  CONFIRMED: "Confirmed", ASSIGNED: "Vehicle assigned", IN_PROGRESS: "In progress", COMPLETED: "Completed", CANCELLED: "Cancelled",
};

export const isTerminal = (s: BookingStatus) => TRANSITIONS[s].length === 0;
export const nextStatuses = (s: BookingStatus) => TRANSITIONS[s];
/** Moving to ASSIGNED / IN_PROGRESS needs a vehicle held; cancelling needs a reason. */
export const needsAssignment = (to: BookingStatus) => to === "ASSIGNED" || to === "IN_PROGRESS";
export const needsReason = (to: BookingStatus) => to === "CANCELLED";

export function checkTransition(from: BookingStatus, to: BookingStatus, ctx: { hasActiveAssignment: boolean; reason?: string }): string | null {
  if (!TRANSITIONS[from].includes(to)) return `A booking can't go from "${STATUS_LABEL[from]}" to "${STATUS_LABEL[to]}".`;
  if (needsAssignment(to) && !ctx.hasActiveAssignment) return "Assign a vehicle before moving to this status.";
  if (needsReason(to) && !(ctx.reason && ctx.reason.trim().length >= 3)) return "Please give a reason for cancelling.";
  return null;
}
