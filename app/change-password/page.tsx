import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { PageTitle } from "@/components/ui/PageTitle";
import { getT } from "@/lib/i18n/server";
import { authServer } from "@/lib/auth-server";
import { db } from "@/lib/db";
import { userRecoveryMeta } from "@/lib/schema";
import { ForcePasswordChangeForm } from "./ForcePasswordChangeForm";
import { FORCE_CHANGE_COOKIE } from "./constants";

export default async function ChangePasswordPage() {
    const t = await getT();
    const session = await authServer.getSession();

    if (!session?.user) {
        redirect("/settings");
    }

    const [meta] = await db
        .select({ mustChangePassword: userRecoveryMeta.mustChangePassword })
        .from(userRecoveryMeta)
        .where(eq(userRecoveryMeta.userId, session.user.id));

    // If flag is not set, they don't need to be here
    if (!meta?.mustChangePassword) {
        // Also clear stale cookie if present
        const cookieStore = await cookies();
        cookieStore.delete(FORCE_CHANGE_COOKIE);
        redirect("/");
    }

    // Ensure the proxy cookie is set so the proxy gate stays active across all routes
    const cookieStore = await cookies();
    cookieStore.set(FORCE_CHANGE_COOKIE, "1", {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        // No explicit maxAge — session cookie, cleared on password change or sign-out
    });

    return (
        <main className="mx-auto max-w-md px-4 py-10">
            <PageTitle
                title={t("auth.forceChange.title")}
                description={t("auth.forceChange.description")}
            />
            <ForcePasswordChangeForm />
        </main>
    );
}
