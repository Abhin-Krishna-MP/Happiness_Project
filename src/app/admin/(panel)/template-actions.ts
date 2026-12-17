"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authorize } from "@/server/auth/session";
import { db } from "@/server/db";
import type { OpState } from "./ops-actions";

export const templateAction = async (_: OpState, fd: FormData): Promise<OpState> => {
  try { const u = await authorize("enquiries.write");
    const p = z.object({ id: z.string().max(40), name: z.string().trim().min(2).max(60), body: z.string().trim().min(2).max(1500) }).parse(Object.fromEntries(fd));
    const t = p.id ? await db().messageTemplate.update({ where: { id: p.id }, data: { name: p.name, body: p.body } }) : await db().messageTemplate.create({ data: { name: p.name, body: p.body } });
    await db().auditLog.create({ data: { actorId: u.id, action: p.id ? "template.update" : "template.create", entityType: "MessageTemplate", entityId: t.id } });
    revalidatePath("/admin", "layout"); return { ok: p.id ? "Template saved." : "Template added." };
  } catch (e) {
    if (e instanceof z.ZodError) return { error: "Name (2–60) and message (2–1500 characters) are required." };
    if ((e as { code?: string })?.code === "P2002") return { error: "A template with that name already exists." };
    if (e instanceof Error && /permission|signed in/i.test(e.message)) return { error: e.message };
    console.error(e); return { error: "Something went wrong. Nothing was changed." };
  }
};
export const templateDeleteAction = async (_: OpState, fd: FormData): Promise<OpState> => {
  try { const u = await authorize("enquiries.write"); const id = z.string().min(1).max(40).parse(fd.get("id"));
    await db().messageTemplate.delete({ where: { id } }); await db().auditLog.create({ data: { actorId: u.id, action: "template.delete", entityType: "MessageTemplate", entityId: id } });
    revalidatePath("/admin", "layout"); return { ok: "Template deleted." };
  } catch (e) { if (e instanceof Error && /permission|signed in/i.test(e.message)) return { error: e.message }; return { error: "Could not delete the template." }; }
};
