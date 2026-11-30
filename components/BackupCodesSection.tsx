"use client";

import { useActionState, useState } from "react";
import { FiCopy, FiCheck, FiShield, FiRefreshCw, FiAlertTriangle } from "react-icons/fi";
import { generateBackupCodesAction } from "@/actions/backup-codes";
import { useT } from "@/lib/i18n/use-t";

type BackupCodesState = {
    status: "idle" | "success" | "error";
    message: string;
    codes?: string[];
};

const initialState: BackupCodesState = { status: "idle", message: "" };

export function BackupCodesSection({
    hasExistingCodes,
    lastGeneratedAt,
}: {
    hasExistingCodes: boolean;
    lastGeneratedAt: Date | null;
}) {
    const t = useT();
    const [state, action, pending] = useActionState(generateBackupCodesAction, initialState);
    const [confirmRegenerate, setConfirmRegenerate] = useState(false);
    const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
    const [copiedAll, setCopiedAll] = useState(false);

    const generatedCodes = state.codes ?? [];
    const showCodes = state.status === "success" && generatedCodes.length > 0;
    // After generation, treat as "has codes" for UX
    const effectivelyHasCodes = hasExistingCodes || showCodes;

    const copyCode = async (code: string, index: number) => {
        await navigator.clipboard.writeText(code);
        setCopiedIndex(index);
        setTimeout(() => setCopiedIndex(null), 2000);
    };

    const copyAll = async () => {
        await navigator.clipboard.writeText(generatedCodes.join("\n"));
        setCopiedAll(true);
        setTimeout(() => setCopiedAll(false), 2000);
    };

    return (
        <section className="panel max-w-2xl p-5">
            <div className="flex items-start gap-3">
                <span
                    className="grid size-9 shrink-0 place-items-center rounded-xl border border-accent/15 bg-accent/5 text-accent"
                    aria-hidden="true"
                >
                    <FiShield className="size-4" />
                </span>
                <div className="min-w-0">
                    <h2 className="text-base font-semibold text-ink">
                        {t("settings.security.backupCodes.title")}
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                        {t("settings.security.backupCodes.description")}
                    </p>
                </div>
            </div>

            <div className="mt-5 space-y-4">
                {/* Status line */}
                {!showCodes && (
                    <p className="text-sm text-faint">
                        {effectivelyHasCodes
                            ? t("settings.security.backupCodes.alreadyHave")
                            : t("settings.security.backupCodes.none")}
                        {hasExistingCodes && lastGeneratedAt && (
                            <span className="ml-2 text-xs">
                                · {t("settings.security.backupCodes.lastGeneratedAt")}:{" "}
                                {lastGeneratedAt.toLocaleDateString()}
                            </span>
                        )}
                    </p>
                )}

                {/* CTA buttons */}
                {!showCodes && (
                    <>
                        {effectivelyHasCodes && !confirmRegenerate && (
                            <div className="flex flex-wrap items-center gap-3">
                                <p className="flex items-center gap-1.5 text-xs text-amber-200">
                                    <FiAlertTriangle aria-hidden="true" className="shrink-0" />
                                    {t("settings.security.backupCodes.warningRegenerate")}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setConfirmRegenerate(true)}
                                    className="inline-flex h-9 items-center gap-2 rounded-md border border-line px-3 text-xs font-medium text-muted transition hover:border-neutral-500 hover:text-ink"
                                >
                                    <FiRefreshCw aria-hidden="true" className="size-3.5" />
                                    {t("settings.security.backupCodes.regenerate")}
                                </button>
                            </div>
                        )}

                        {effectivelyHasCodes && confirmRegenerate && (
                            <div className="flex flex-wrap items-center gap-3">
                                <form action={action}>
                                    <button
                                        type="submit"
                                        disabled={pending}
                                        className="inline-flex h-9 items-center gap-2 rounded-md bg-danger/15 px-3 text-xs font-semibold text-danger transition hover:bg-danger/25 disabled:opacity-50"
                                    >
                                        {pending
                                            ? t("settings.security.backupCodes.pending")
                                            : t("settings.security.backupCodes.confirmRegenerate")}
                                    </button>
                                </form>
                                <button
                                    type="button"
                                    onClick={() => setConfirmRegenerate(false)}
                                    className="h-9 rounded-md px-3 text-xs text-muted transition hover:text-ink"
                                >
                                    {t("settings.security.backupCodes.cancel")}
                                </button>
                            </div>
                        )}

                        {!effectivelyHasCodes && (
                            <form action={action}>
                                <button
                                    type="submit"
                                    disabled={pending}
                                    className="btn btn-primary h-9"
                                >
                                    {pending
                                        ? t("settings.security.backupCodes.pending")
                                        : t("settings.security.backupCodes.generate")}
                                </button>
                            </form>
                        )}
                    </>
                )}

                {/* Newly generated codes display */}
                {showCodes && (
                    <>
                        <div className="flex items-start gap-2 rounded-md border border-amber-300/25 bg-amber-300/5 px-3 py-2.5">
                            <FiAlertTriangle
                                aria-hidden="true"
                                className="mt-0.5 shrink-0 text-amber-200"
                            />
                            <p className="text-xs leading-5 text-amber-200">
                                {t("settings.security.backupCodes.warning")}
                            </p>
                        </div>

                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                            {generatedCodes.map((code, i) => (
                                <button
                                    key={code}
                                    type="button"
                                    onClick={() => copyCode(code, i)}
                                    title={t("settings.security.backupCodes.code", { n: String(i + 1) })}
                                    className="group flex items-center justify-between gap-1 rounded-md border border-line bg-surface px-3 py-2 font-mono text-xs text-ink transition hover:border-accent/40 hover:bg-accent/5"
                                >
                                    <span className="truncate">{code}</span>
                                    {copiedIndex === i ? (
                                        <FiCheck
                                            aria-hidden="true"
                                            className="shrink-0 text-ok"
                                        />
                                    ) : (
                                        <FiCopy
                                            aria-hidden="true"
                                            className="shrink-0 text-faint opacity-0 transition group-hover:opacity-100"
                                        />
                                    )}
                                </button>
                            ))}
                        </div>

                        <button
                            type="button"
                            onClick={copyAll}
                            className="inline-flex h-8 items-center gap-2 rounded-md border border-line px-3 text-xs text-muted transition hover:border-accent/40 hover:text-lime-200"
                        >
                            {copiedAll ? (
                                <FiCheck aria-hidden="true" className="text-ok" />
                            ) : (
                                <FiCopy aria-hidden="true" />
                            )}
                            {copiedAll
                                ? t("settings.security.backupCodes.copied")
                                : t("settings.security.backupCodes.copyAll")}
                        </button>
                    </>
                )}

                {/* Feedback */}
                {state.message && (state.status === "error" || (!showCodes && state.status === "success")) && (
                    <p
                        aria-live="polite"
                        className={`text-sm ${state.status === "error" ? "text-danger" : "text-accent"}`}
                    >
                        {state.message}
                    </p>
                )}
            </div>
        </section>
    );
}
