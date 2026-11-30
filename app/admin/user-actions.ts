"use server";

import { and, eq, inArray, isNull, or } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { db } from "@/lib/db";
import { getT } from "@/lib/i18n/server";
import { MANAGE_ROSTER_TAG } from "@/lib/manage-roster";
import { profiles, users } from "@/lib/schema";
import { formText, requireAdminAccess, type AdminActionState } from "./action-helpers";
import { hasAnotherActiveMentor, transferMentorGroups } from "./role-helpers";

function revalidateAdminDerivedPaths() {
    updateTag(MANAGE_ROSTER_TAG);
    revalidatePath("/admin");
    revalidatePath("/manage");
    revalidatePath("/search");
    revalidatePath("/leaderboard");
    revalidatePath("/history");
    revalidatePath("/");
}

/**
 * Permanently deletes a user account (and its cascaded profile, sessions,
 * recovery metadata, role records, and aura history) or a reserved profile.
 */
export async function deleteUserOrProfileAction(
    _previousState: AdminActionState,
    formData: FormData,
): Promise<AdminActionState> {
    const t = await getT();
    try {
        const actor = await requireAdminAccess(t);
        const profileIdRaw = formText(formData, "profileId");
        const userIdRaw = formText(formData, "userId");
        const profileId = profileIdRaw ? Number.parseInt(profileIdRaw, 10) : null;

        if (profileId !== null && (!Number.isInteger(profileId) || profileId <= 0)) {
            return { status: "error", message: t("errors.admin.profileNotFound") };
        }
        if (profileId === null && !userIdRaw) {
            return { status: "error", message: t("errors.admin.accountNotFound") };
        }

        if (profileId !== null) {
            const [targetProfile] = await db.select().from(profiles).where(eq(profiles.id, profileId));
            if (!targetProfile) {
                return { status: "error", message: t("errors.admin.profileNotFound") };
            }
            if (targetProfile.id === actor.profileId || (targetProfile.userId && targetProfile.userId === actor.userId)) {
                return { status: "error", message: t("errors.admin.cannotDeleteOwnAccount") };
            }
            if (actor.role === "assistant" && targetProfile.role === "mentor") {
                return { status: "error", message: t("errors.admin.assistantsCannotDeleteMentors") };
            }
            if (targetProfile.role === "mentor") {
                if (targetProfile.status === "active" && !(await hasAnotherActiveMentor(targetProfile.id))) {
                    return { status: "error", message: t("errors.admin.addAnotherActiveMentorBeforeDeletingLastMentor") };
                }
                await transferMentorGroups(targetProfile.id, actor.profileId, t);
            }

            const targetName = targetProfile.displayName || targetProfile.email || t("errors.admin.profileFallbackName");
            if (targetProfile.userId) {
                await db.delete(users).where(eq(users.id, targetProfile.userId));
            } else {
                await db.delete(profiles).where(eq(profiles.id, targetProfile.id));
            }

            revalidateAdminDerivedPaths();
            return {
                status: "success",
                message: t("errors.admin.userDeleted", { name: targetName }),
            };
        }

        if (userIdRaw === actor.userId) {
            return { status: "error", message: t("errors.admin.cannotDeleteOwnAccount") };
        }

        const [targetUser] = await db
            .select({
                id: users.id,
                name: users.name,
                email: users.email,
                profileId: profiles.id,
                profileRole: profiles.role,
                profileStatus: profiles.status,
            })
            .from(users)
            .leftJoin(profiles, eq(users.id, profiles.userId))
            .where(eq(users.id, userIdRaw));

        if (!targetUser) {
            return { status: "error", message: t("errors.admin.accountNotFound") };
        }
        if (targetUser.profileId !== null && targetUser.profileRole && targetUser.profileRole !== "anonymous") {
            if (actor.role === "assistant" && targetUser.profileRole === "mentor") {
                return { status: "error", message: t("errors.admin.assistantsCannotDeleteMentors") };
            }
            if (targetUser.profileRole === "mentor") {
                if (targetUser.profileStatus === "active" && !(await hasAnotherActiveMentor(targetUser.profileId))) {
                    return { status: "error", message: t("errors.admin.addAnotherActiveMentorBeforeDeletingLastMentor") };
                }
                await transferMentorGroups(targetUser.profileId, actor.profileId, t);
            }
        }

        await db.delete(users).where(eq(users.id, targetUser.id));
        revalidateAdminDerivedPaths();

        return {
            status: "success",
            message: t("errors.admin.userDeleted", { name: targetUser.name || targetUser.email }),
        };
    } catch (error) {
        console.error("User deletion failed:", error);
        return {
            status: "error",
            message: error instanceof Error ? error.message : t("errors.admin.deleteUserFailed"),
        };
    }
}

/**
 * Permanently deletes multiple unassigned (anonymous or profile-less) user accounts.
 */
export async function bulkDeleteUnassignedUsersAction(
    _previousState: AdminActionState,
    formData: FormData,
): Promise<AdminActionState> {
    const t = await getT();
    try {
        const actor = await requireAdminAccess(t);
        const requestedIds = [...new Set(
            formData.getAll("userIds")
                .map((value) => String(value).trim())
                .filter((id) => id.length > 0 && id !== actor.userId),
        )];

        if (requestedIds.length === 0) {
            return { status: "error", message: t("errors.admin.selectAccountsToDelete") };
        }

        const eligibleRows = await db
            .select({ id: users.id })
            .from(users)
            .leftJoin(profiles, eq(users.id, profiles.userId))
            .where(and(
                inArray(users.id, requestedIds),
                or(isNull(profiles.id), eq(profiles.role, "anonymous")),
            ));

        const idsToDelete = eligibleRows.map((row) => row.id);

        if (idsToDelete.length === 0) {
            return { status: "error", message: t("errors.admin.noEligibleUnassignedAccounts") };
        }

        const deleted = await db
            .delete(users)
            .where(inArray(users.id, idsToDelete))
            .returning({ id: users.id });

        revalidateAdminDerivedPaths();
        return {
            status: "success",
            message: t("errors.admin.bulkUsersDeleted", { count: deleted.length }),
        };
    } catch (error) {
        console.error("Bulk unassigned user deletion failed:", error);
        return {
            status: "error",
            message: error instanceof Error ? error.message : t("errors.admin.deleteUserFailed"),
        };
    }
}
