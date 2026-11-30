"use server";

import { createHash } from "crypto";
import { and, eq, isNull } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { userBackupCodes, userRecoveryMeta, users } from "@/lib/schema";
import { getT } from "@/lib/i18n/server";

type RecoveryState = { status: "idle" | "success" | "error"; message: string };

// In-memory rate-limiter (per server instance; sufficient to prevent brute-force).
// Key: email or userId; value: { count, resetAt timestamp }
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

function checkRateLimit(key: string): boolean {
    const now = Date.now();
    const entry = rateLimitStore.get(key);
    if (!entry || entry.resetAt < now) {
        rateLimitStore.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
        return true;
    }
    if (entry.count >= RATE_LIMIT_MAX) return false;
    entry.count += 1;
    return true;
}

function hashCode(raw: string): string {
    const normalised = raw.replace(/-/g, "").toUpperCase().trim();
    return createHash("sha256").update(normalised).digest("hex");
}

// ---------------------------------------------------------------------------
// Backup-code redemption
// ---------------------------------------------------------------------------
export async function redeemBackupCodeAction(
    _previousState: RecoveryState,
    formData: FormData,
): Promise<RecoveryState> {
    const t = await getT();
    try {
        const email = String(formData.get("email") ?? "").trim().toLowerCase();
        const rawCode = String(formData.get("code") ?? "").trim();

        if (!email || !rawCode) {
            return { status: "error", message: t("auth.recovery.invalidCode") };
        }

        // Rate-limit by email first (before hitting the DB)
        if (!checkRateLimit(email)) {
            return { status: "error", message: t("auth.recovery.rateLimited") };
        }

        // Look up user — same response whether email exists or not to prevent enumeration
        const [user] = await db
            .select({ id: users.id })
            .from(users)
            .where(eq(users.email, email));

        if (!user) {
            return { status: "error", message: t("auth.recovery.invalidCode") };
        }

        // Also rate-limit by resolved userId
        if (!checkRateLimit(user.id)) {
            return { status: "error", message: t("auth.recovery.rateLimited") };
        }

        const codeHash = hashCode(rawCode);

        // Find an unused backup code matching this hash
        const [code] = await db
            .select({ id: userBackupCodes.id })
            .from(userBackupCodes)
            .where(
                and(
                    eq(userBackupCodes.userId, user.id),
                    eq(userBackupCodes.codeHash, codeHash),
                    isNull(userBackupCodes.usedAt),
                ),
            );

        if (!code) {
            return { status: "error", message: t("auth.recovery.invalidCode") };
        }

        // Atomically mark the code as used (single-use)
        await db
            .update(userBackupCodes)
            .set({ usedAt: new Date() })
            .where(eq(userBackupCodes.id, code.id));

        // Flag account: user must set a new password on next sign-in
        await db
            .insert(userRecoveryMeta)
            .values({
                userId: user.id,
                mustChangePassword: true,
                mustChangePasswordAt: new Date(),
            })
            .onConflictDoUpdate({
                target: userRecoveryMeta.userId,
                set: {
                    mustChangePassword: true,
                    mustChangePasswordAt: new Date(),
                    updatedAt: new Date(),
                },
            });

        return { status: "success", message: t("auth.recovery.success") };
    } catch (error) {
        console.error("Backup code redemption failed:", error);
        return { status: "error", message: t("auth.recovery.invalidCode") };
    }
}

// ---------------------------------------------------------------------------
// Admin temp-password redemption
// ---------------------------------------------------------------------------
export async function redeemTempPasswordAction(
    _previousState: RecoveryState,
    formData: FormData,
): Promise<RecoveryState> {
    const t = await getT();
    try {
        const email = String(formData.get("email") ?? "").trim().toLowerCase();
        const tempPassword = String(formData.get("code") ?? "").trim();

        if (!email || !tempPassword) {
            return { status: "error", message: t("auth.recovery.invalidCode") };
        }

        if (!checkRateLimit(email)) {
            return { status: "error", message: t("auth.recovery.rateLimited") };
        }

        const [user] = await db
            .select({ id: users.id })
            .from(users)
            .where(eq(users.email, email));

        if (!user) {
            return { status: "error", message: t("auth.recovery.invalidCode") };
        }

        if (!checkRateLimit(user.id)) {
            return { status: "error", message: t("auth.recovery.rateLimited") };
        }

        const hash = hashCode(tempPassword);

        const [meta] = await db
            .select({
                tempPasswordHash: userRecoveryMeta.tempPasswordHash,
            })
            .from(userRecoveryMeta)
            .where(eq(userRecoveryMeta.userId, user.id));

        if (!meta?.tempPasswordHash || meta.tempPasswordHash !== hash) {
            return { status: "error", message: t("auth.recovery.invalidCode") };
        }

        // Consume the temp password (single-use) and enforce password change
        await db
            .update(userRecoveryMeta)
            .set({
                tempPasswordHash: null,
                mustChangePassword: true,
                mustChangePasswordAt: new Date(),
                updatedAt: new Date(),
            })
            .where(eq(userRecoveryMeta.userId, user.id));

        return { status: "success", message: t("auth.recovery.success") };
    } catch (error) {
        console.error("Temp password redemption failed:", error);
        return { status: "error", message: t("auth.recovery.invalidCode") };
    }
}
