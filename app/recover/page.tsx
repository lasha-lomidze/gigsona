import Link from "next/link";
import { PageTitle } from "@/components/ui/PageTitle";
import { getT } from "@/lib/i18n/server";
import { BackupCodeRecoveryForm } from "./BackupCodeRecoveryForm";

export default async function RecoverPage() {
    const t = await getT();
    return (
        <main className="mx-auto max-w-md px-4 py-10">
            <PageTitle
                title={t("auth.recovery.title")}
                description={t("auth.recovery.description")}
            />
            <BackupCodeRecoveryForm />
            <p className="mt-8 text-center text-sm text-faint">
                <Link href="/" className="text-accent hover:underline">
                    {t("auth.recovery.backToSignIn")}
                </Link>
            </p>
        </main>
    );
}
