"use server";

import { eq } from "drizzle-orm";
import { headers, cookies } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { userRecoveryMeta } from "@/lib/schema";
import { getT } from "@/lib/i18n/server";

type ChangePasswordState = { status: "idle" | "success" | "error"; message: string };

export const FORCE_CHANGE_COOKIE = "gigsona:force-pw-change";

export async function changePasswordAction(
    _previousState: ChangePasswordState,
    formData: FormData,
): Promise<ChangePasswordState> {
    const t = await getT();
    try {
        const reqHeaders = await headers();
        const session = await auth.api.getSession({ headers: reqHeaders });
        if (!session?.user) {
            return { status: "error", message: t("auth.forceChange.sessionRequired") };
        }

        const newPassword = String(formData.get("newPassword") ?? "").trim();
        const confirmPassword = String(formData.get("confirmPassword") ?? "").trim();

        if (newPassword.length < 8) {
            return { status: "error", message: t("auth.forceChange.tooShort") };
        }
        if (newPassword !== confirmPassword) {
            return { status: "error", message: t("auth.forceChange.mismatch") };
        }

        // Use better-auth's setPassword (no current-password required — suitable for forced change)
        await auth.api.setPassword({
            body: { newPassword },
            headers: reqHeaders,
        });

        // Clear the must-change flag
        await db
            .update(userRecoveryMeta)
            .set({
                mustChangePassword: false,
                mustChangePasswordAt: null,
                updatedAt: new Date(),
            })
            .where(eq(userRecoveryMeta.userId, session.user.id));

        // Clear the proxy gate cookie
        const cookieStore = await cookies();
        cookieStore.delete(FORCE_CHANGE_COOKIE);
    } catch (error) {
        console.error("Force password change failed:", error);
        return { status: "error", message: t("auth.forceChange.failed") };
    }

    // redirect must be called outside try/catch
    redirect("/");
}
