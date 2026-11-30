import { and, eq, ne, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { transferOwnership } from "@/lib/group-members";
import { groupMembers, profiles } from "@/lib/schema";
import type { Translate } from "./action-helpers";

/** Transfers group ownership from a mentor profile before role change, deactivation, or deletion. */
export async function transferMentorGroups(profileId: number, actingProfileId: number, t: Translate) {
    const [{ count }] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(groupMembers)
        .where(and(eq(groupMembers.profileId, profileId), eq(groupMembers.role, "owner")));
    if (count === 0) return;

    if (profileId !== actingProfileId) {
        await transferOwnership(profileId, actingProfileId);
        return;
    }

    const [replacement] = await db
        .select({ profileId: profiles.id })
        .from(profiles)
        .where(and(
            eq(profiles.role, "mentor"),
            eq(profiles.status, "active"),
            ne(profiles.id, profileId),
        ));
    if (!replacement) {
        throw new Error(t("errors.admin.mentorOwnsGroups"));
    }
    await transferOwnership(profileId, replacement.profileId);
}

/** Returns true if at least one other active mentor exists besides the given profile. */
export async function hasAnotherActiveMentor(profileId: number) {
    const [otherMentor] = await db
        .select({ id: profiles.id })
        .from(profiles)
        .where(and(
            eq(profiles.role, "mentor"),
            eq(profiles.status, "active"),
            ne(profiles.id, profileId),
        ));
    return Boolean(otherMentor);
}
