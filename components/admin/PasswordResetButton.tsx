"use client";

import { useActionState, useState } from "react";
import { FiKey, FiCopy, FiCheck, FiX, FiAlertCircle } from "react-icons/fi";
import { generateTempPasswordAction } from "@/app/admin/password-reset-actions";
import { useT } from "@/lib/i18n/use-t";
import { Feedback } from "./shared";

type PasswordResetState = {
    status: "idle" | "success" | "error";
    message: string;
    tempPassword?: string;
};

const initialState: PasswordResetState = { status: "idle", message: "" };

export function PasswordResetButton({
    profileId,
    userId,
    hasTempPassword = false,
}: {
    profileId: number;
    userId: string | null;
    hasTempPassword?: boolean;
}) {
    const t = useT();
    const [open, setOpen] = useState(false);
    const [copied, setCopied] = useState(false);
    const [state, action, pending] = useActionState(generateTempPasswordAction, initialState);

    const copyPassword = async () => {
        if (!state.tempPassword) return;
        await navigator.clipboard.writeText(state.tempPassword);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    // Track whether a password was committed in this session
    const wasGenerated = state.status === "success" && !!state.tempPassword;
    // Show the "already active" badge if the DB says so and nothing was freshly generated
    const showActiveBadge = hasTempPassword && !wasGenerated;

    // Don't render if the profile has no linked account
    if (!userId) return null;

    return (
        <div className="mt-3 border-t border-line/60 pt-3">
            {!open ? (
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setOpen(true)}
                        className="inline-flex h-8 items-center gap-2 rounded-md border border-line px-2.5 text-xs text-muted transition hover:border-neutral-500 hover:text-ink"
                    >
                        <FiKey aria-hidden="true" className="size-3.5" />
                        {t("admin.passwordReset.heading")}
                    </button>
                    {showActiveBadge && (
                        <span className="inline-flex items-center gap-1 rounded-sm bg-amber-300/10 px-2 py-0.5 text-[11px] font-medium text-amber-200">
                            <FiAlertCircle aria-hidden="true" className="size-3 shrink-0" />
                            {t("admin.passwordReset.alreadyActiveLabel")}
                        </span>
                    )}
                </div>
            ) : (
                <div className="space-y-3 rounded-md border border-line bg-surface/50 p-3">
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-xs font-medium text-ink">
                                {t("admin.passwordReset.heading")}
                            </p>
                            <p className="mt-0.5 text-xs text-faint">
                                {t("admin.passwordReset.description")}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            aria-label={t("admin.passwordReset.close")}
                            className="shrink-0 text-faint transition hover:text-ink"
                        >
                            <FiX aria-hidden="true" className="size-4" />
                        </button>
                    </div>

                    {wasGenerated ? (
                        /* ── Password freshly generated: show it with copy button ── */
                        <div className="space-y-2">
                            <p className="text-xs text-faint">
                                {t("admin.passwordReset.copyHint")}
                            </p>
                            <div className="flex items-center gap-2 rounded-md border border-accent/25 bg-accent/5 px-3 py-2">
                                <code className="min-w-0 flex-1 truncate font-mono text-xs text-lime-200">
                                    {state.tempPassword}
                                </code>
                                <button
                                    type="button"
                                    onClick={copyPassword}
                                    aria-label={t("admin.passwordReset.copy")}
                                    className="shrink-0 text-faint transition hover:text-lime-200"
                                >
                                    {copied ? (
                                        <FiCheck aria-hidden="true" className="text-ok" />
                                    ) : (
                                        <FiCopy aria-hidden="true" />
                                    )}
                                </button>
                            </div>
                            {/* Explicit confirmation that closing is safe — it's already committed */}
                            <p className="text-xs text-faint">
                                ✓ {t("admin.passwordReset.success")}
                            </p>
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                className="text-xs text-muted transition hover:text-ink"
                            >
                                {t("admin.passwordReset.close")}
                            </button>
                        </div>
                    ) : (
                        /* ── Generate form (or re-generate if one is already active) ── */
                        <div className="space-y-2">
                            {showActiveBadge && (
                                <p className="text-xs text-amber-200">
                                    {t("admin.passwordReset.activeNotice")}
                                </p>
                            )}
                            <form action={action}>
                                <input type="hidden" name="profileId" value={profileId} />
                                <button
                                    type="submit"
                                    disabled={pending}
                                    className="inline-flex h-8 items-center gap-2 rounded-md border border-line px-2.5 text-xs font-medium text-muted transition hover:border-accent/40 hover:text-lime-200 disabled:opacity-50"
                                >
                                    <FiKey aria-hidden="true" className="size-3.5" />
                                    {pending
                                        ? t("admin.passwordReset.generating")
                                        : showActiveBadge
                                          ? t("admin.passwordReset.regenerate")
                                          : t("admin.passwordReset.generate")}
                                </button>
                            </form>
                        </div>
                    )}

                    {state.status === "error" && <Feedback state={state} />}
                </div>
            )}
        </div>
    );
}
