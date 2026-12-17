"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { authorize } from "@/server/auth/session";
import { db } from "@/server/db";
import { OpsError } from "@/server/bookings";
import { storeUpload } from "@/server/media";
import { CONTENT_TAG } from "@/lib/content";
import type { OpState } from "./ops-actions";

const id = z.string().min(1).max(40);
const IMG = ["image/jpeg", "image/png", "image/webp"] as const;
const wrap = async (fn: () => Promise<OpState>): Promise<OpState> => {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof OpsError) return { error: e.message };
    if (e instanceof z.ZodError) return { error: `Please check: ${e.issues[0]?.path.join(".")} — ${e.issues[0]?.message}` };
    if (e instanceof Error && /permission|signed in/i.test(e.message)) return { error: e.message };
    console.error("media action failed", e);
    return { error: "Upload failed. Nothing was changed." };
  }
};

/** Sets the website photo for a package, vehicle, destination, event category, decoration, or hero experience. */
export const imageAction = async (_: OpState, fd: FormData) =>
  wrap(async () => {
    const p = z
      .object({
        kind: z.enum(["package", "vehicle", "destination", "eventCategory", "decoration", "heroExperience"]),
        id,
        alt: z.string().trim().min(3).max(140),
      })
      .parse({ kind: fd.get("kind"), id: fd.get("id"), alt: fd.get("alt") });

    const perm =
      p.kind === "vehicle"
        ? "fleet.write"
        : p.kind === "eventCategory" || p.kind === "decoration"
          ? "events.write"
          : p.kind === "heroExperience"
            ? "settings.write"
            : "packages.write";

    const u = await authorize(perm);
    const mediaId = await storeUpload(fd.get("file") as File, { allow: [...IMG], public: true, userId: u.id });
    const data = { imageSrc: `/media/${mediaId}`, imageAlt: p.alt, imageCreditName: null, imageCreditUrl: null, imageRepresentative: false };

    if (p.kind === "package") await db().tourPackage.update({ where: { id: p.id }, data });
    else if (p.kind === "vehicle") await db().vehicle.update({ where: { id: p.id }, data });
    else if (p.kind === "destination") await db().destination.update({ where: { id: p.id }, data });
    else if (p.kind === "eventCategory") await db().eventCategory.update({ where: { id: p.id }, data });
    else if (p.kind === "decoration") await db().decoration.update({ where: { id: p.id }, data });
    else await db().heroExperience.update({ where: { id: p.id }, data: { imageSrc: `/media/${mediaId}`, imageAlt: p.alt } });

    await db().auditLog.create({ data: { actorId: u.id, action: `${p.kind}.image`, entityType: p.kind, entityId: p.id, meta: { mediaId } } });
    revalidateTag(CONTENT_TAG);
    revalidatePath("/", "layout");
    return { ok: "Photo updated and live on the website." };
  });

export const driverDocAction = async (_: OpState, fd: FormData) =>
  wrap(async () => {
    const u = await authorize("drivers.documents");
    const p = z
      .object({ driverId: id, kind: z.string().trim().min(2).max(40), expiresOn: z.string().max(10) })
      .parse({ driverId: fd.get("driverId"), kind: fd.get("kind"), expiresOn: fd.get("expiresOn") ?? "" });
    if (p.expiresOn && Number.isNaN(Date.parse(p.expiresOn))) return { error: "Enter a valid expiry date." };
    const mediaId = await storeUpload(fd.get("file") as File, { allow: [...IMG, "application/pdf"], public: false, userId: u.id });
    const d = await db().driverDocument.create({
      data: { driverId: p.driverId, kind: p.kind, expiresOn: p.expiresOn ? new Date(`${p.expiresOn}T00:00:00Z`) : null, mediaId },
    });
    await db().auditLog.create({
      data: { actorId: u.id, action: "driver.document.add", entityType: "Driver", entityId: p.driverId, meta: { documentId: d.id, kind: p.kind } },
    });
    revalidatePath("/admin/drivers");
    return { ok: "Document saved." };
  });
