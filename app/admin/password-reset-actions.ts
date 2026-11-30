"use server";

import { createHash } from "crypto";
import { eq } from "drizzle-orm";
import { profiles, userRecoveryMeta } from "@/lib/schema";
import { db } from "@/lib/db";
import { generateTemporaryPassword } from "@/lib/recovery-crypto";
import { getT } from "@/lib/i18n/server";
import { requireAdminAccess, formText, type AdminActionState } from "./action-helpers";

type PasswordResetState = AdminActionState & { tempPassword?: string };

export async function generateTempPasswordAction(
    _previousState: PasswordResetState,
    formData: FormData,
): Promise<PasswordResetState> {
    const t = await getT();
    try {
        const actor = await requireAdminAccess(t);
        const profileId = Number.parseInt(formText(formData, "profileId"), 10);

        if (!Number.isInteger(profileId) || profileId <= 0) {
            return { status: "error", message: t("errors.admin.profileNotFound") };
        }

        const [targetProfile] = await db
            .select({
                id: profiles.id,
                userId: profiles.userId,
                role: profiles.role,
                status: profiles.status,
            })
            .from(profiles)
            .where(eq(profiles.id, profileId));

        if (!targetProfile || targetProfile.role === "anonymous") {
            return { status: "error", message: t("errors.admin.profileNotFound") };
        }

        // Permission gate: assistants cannot reset mentor passwords; only mentors can.
        if (actor.role === "assistant" && targetProfile.role === "mentor") {
            return {
                status: "error",
                message: t("admin.passwordReset.assistantCannotResetMentor"),
            };
        }

        if (!targetProfile.userId) {
            return { status: "error", message: t("admin.passwordReset.noAccount") };
        }

        const tempPassword = generateTemporaryPassword();
        // Store a SHA-256 hash — single-use, consumed on the /recover page.
        const tempPasswordHash = createHash("sha256")
            .update(tempPassword)
            .digest("hex");

        await db
            .insert(userRecoveryMeta)
            .values({
                userId: targetProfile.userId,
                mustChangePassword: true,
                mustChangePasswordAt: new Date(),
                tempPasswordHash,
            })
            .onConflictDoUpdate({
                target: userRecoveryMeta.userId,
                set: {
                    mustChangePassword: true,
                    mustChangePasswordAt: new Date(),
                    tempPasswordHash,
                    updatedAt: new Date(),
                },
            });

        return {
            status: "success",
            message: t("admin.passwordReset.success"),
            tempPassword,
        };
    } catch (error) {
        console.error("Temp password generation failed:", error);
        return { status: "error", message: t("admin.passwordReset.failed") };
    }
}
