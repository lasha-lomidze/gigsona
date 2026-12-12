"use server";

import { createHash, randomUUID } from "crypto";
import { hashPassword } from "better-auth/crypto";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { hashBackupCode } from "@/lib/recovery-crypto";
import { accounts, userBackupCodes, userRecoveryMeta, users } from "@/lib/schema";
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

function hashTempPassword(raw: string): string {
    return createHash("sha256").update(raw.trim()).digest("hex");
}

async function setCredentialPassword(userId: string, newPassword: string): Promise<void> {
    const passwordHash = await hashPassword(newPassword);
    const updated = await db
        .update(accounts)
        .set({ password: passwordHash, updatedAt: new Date() })
        .where(and(eq(accounts.userId, userId), eq(accounts.providerId, "credential")))
        .returning({ id: accounts.id });

    if (updated.length === 0) {
        await db.insert(accounts).values({
            id: randomUUID(),
            accountId: userId,
            providerId: "credential",
            userId,
            password: passwordHash,
        });
    }
}

async function clearForcePasswordChange(userId: string): Promise<void> {
    await db
        .insert(userRecoveryMeta)
        .values({
            userId,
            mustChangePassword: false,
            mustChangePasswordAt: null,
            tempPasswordHash: null,
        })
        .onConflictDoUpdate({
            target: userRecoveryMeta.userId,
            set: {
                mustChangePassword: false,
                mustChangePasswordAt: null,
                tempPasswordHash: null,
                updatedAt: new Date(),
            },
        });
}

async function handleRecovery(
    mode: "backup" | "temp",
    formData: FormData,
): Promise<RecoveryState> {
    const t = await getT();
    try {
        const email = String(formData.get("email") ?? "").trim().toLowerCase();
        const rawCode = String(formData.get("code") ?? "").trim();
        const newPassword = String(formData.get("newPassword") ?? "").trim();
        const confirmPassword = String(formData.get("confirmPassword") ?? "").trim();

        if (!email || !rawCode) {
            return { status: "error", message: t("auth.recovery.invalidCode") };
        }
        if (newPassword.length < 8) {
            return { status: "error", message: t("auth.forceChange.tooShort") };
        }
        if (newPassword !== confirmPassword) {
            return { status: "error", message: t("auth.forceChange.mismatch") };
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

        if (mode === "backup") {
            const codeHash = hashBackupCode(rawCode);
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

            await setCredentialPassword(user.id, newPassword);
            await db
                .update(userBackupCodes)
                .set({ usedAt: new Date() })
                .where(eq(userBackupCodes.id, code.id));
            await clearForcePasswordChange(user.id);
        } else {
            const hash = hashTempPassword(rawCode);
            const [meta] = await db
                .select({ tempPasswordHash: userRecoveryMeta.tempPasswordHash })
                .from(userRecoveryMeta)
                .where(eq(userRecoveryMeta.userId, user.id));

            if (!meta?.tempPasswordHash || meta.tempPasswordHash !== hash) {
                return { status: "error", message: t("auth.recovery.invalidCode") };
            }

            await setCredentialPassword(user.id, newPassword);
            await clearForcePasswordChange(user.id);
        }

        return { status: "success", message: t("auth.recovery.success") };
    } catch (error) {
        console.error("Account recovery failed:", error);
        return { status: "error", message: t("auth.recovery.invalidCode") };
    }
}

export async function redeemBackupCodeAction(
    _previousState: RecoveryState,
    formData: FormData,
): Promise<RecoveryState> {
    return handleRecovery("backup", formData);
}

export async function redeemTempPasswordAction(
    _previousState: RecoveryState,
    formData: FormData,
): Promise<RecoveryState> {
    return handleRecovery("temp", formData);
}
