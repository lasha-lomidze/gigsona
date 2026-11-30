"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { userBackupCodes, userRecoveryMeta } from "@/lib/schema";
import { generateBackupCodes, hashBackupCode } from "@/lib/recovery-crypto";
import { getT } from "@/lib/i18n/server";

type BackupCodeState = {
    status: "idle" | "success" | "error";
    message: string;
    codes?: string[];
};

export async function generateBackupCodesAction(
    _previousState: BackupCodeState,
    _formData: FormData,
): Promise<BackupCodeState> {
    const t = await getT();
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session?.user) {
            return { status: "error", message: t("settings.security.backupCodes.sessionRequired") };
        }

        const userId = session.user.id;

        // Invalidate all existing codes (used or unused) for this user
        await db.delete(userBackupCodes).where(eq(userBackupCodes.userId, userId));

        // Generate and store fresh codes
        const plainCodes = generateBackupCodes(8);
        await db.insert(userBackupCodes).values(
            plainCodes.map((code) => ({
                userId,
                codeHash: hashBackupCode(code),
            })),
        );

        // Update metadata timestamp
        await db
            .insert(userRecoveryMeta)
            .values({
                userId,
                mustChangePassword: false,
                backupCodesGeneratedAt: new Date(),
            })
            .onConflictDoUpdate({
                target: userRecoveryMeta.userId,
                set: {
                    backupCodesGeneratedAt: new Date(),
                    updatedAt: new Date(),
                },
            });

        revalidatePath("/settings");

        return {
            status: "success",
            message: t("settings.security.backupCodes.codesGenerated"),
            codes: plainCodes,
        };
    } catch (error) {
        console.error("Backup code generation failed:", error);
        return { status: "error", message: t("settings.security.backupCodes.generateFailed") };
    }
}
