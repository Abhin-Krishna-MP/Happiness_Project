import "server-only";

/** Email behind an interface so the provider (Resend now, SES on AWS later) is swappable. */
export interface EmailMessage { to: string; subject: string; text: string }
export interface EmailSender { send(m: EmailMessage): Promise<void> }
export class NotConfiguredError extends Error { constructor(what: string) { super(`${what} is not configured`); } }

export class ResendSender implements EmailSender {
  constructor(private key: string, private from: string) {}
  async send(m: EmailMessage) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${this.key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: this.from, to: [m.to], subject: m.subject, text: m.text }),
    });
    if (!res.ok) throw new Error(`Resend responded ${res.status}`);
  }
}

export function defaultSender(): EmailSender {
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM;
  if (!key || !from) throw new NotConfiguredError("Email (RESEND_API_KEY / EMAIL_FROM)");
  return new ResendSender(key, from);
}
