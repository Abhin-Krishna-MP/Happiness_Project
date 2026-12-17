export const fmtDate = (d?: Date | null, utc = false) => d ? d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: utc ? "UTC" : "Asia/Kolkata" }) : "—";
export const fmtDateTime = (d?: Date | null) => d ? d.toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }) : "—";
/** yyyy-mm-dd of an instant, in IST — what the user sees on a calendar. */
export const istDay = (d: Date) => new Date(d.getTime() + 330 * 60_000).toISOString().slice(0, 10);
export const maskPhone = (p: string) => p.slice(0, 3) + "•••••" + p.slice(-2);
