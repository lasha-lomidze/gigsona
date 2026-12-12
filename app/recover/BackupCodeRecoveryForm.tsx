"use client";

import { useActionState, useState } from "react";
import { FiShield, FiKey } from "react-icons/fi";
import { useT } from "@/lib/i18n/use-t";
import { redeemBackupCodeAction, redeemTempPasswordAction } from "@/actions/recovery";
import { PasswordInput } from "@/components/ui/PasswordInput";

type RecoveryMode = "backup" | "temp";
const initialState = { status: "idle" as const, message: "" };

export function BackupCodeRecoveryForm() {
    const t = useT();
    const [mode, setMode] = useState<RecoveryMode>("backup");
    const [backupState, backupAction, backupPending] = useActionState(redeemBackupCodeAction, initialState);
    const [tempState, tempAction, tempPending] = useActionState(redeemTempPasswordAction, initialState);

    const state = mode === "backup" ? backupState : tempState;
    const pending = mode === "backup" ? backupPending : tempPending;
    const succeeded = state.status === "success";

    const passwordFields = (
        <>
            <label className="block text-xs font-medium text-muted">
                {t("auth.forceChange.newPassword")}
                <PasswordInput
                    name="newPassword"
                    required
                    minLength={8}
                    autoComplete="new-password"
                />
            </label>
            <label className="block text-xs font-medium text-muted">
                {t("auth.forceChange.confirmPassword")}
                <PasswordInput
                    name="confirmPassword"
                    required
                    minLength={8}
                    autoComplete="new-password"
                />
            </label>
        </>
    );

    return (
        <div className="mt-6 space-y-6">
            {/* Mode toggle — hidden after success */}
            {!succeeded && (
                <div className="grid grid-cols-2 rounded-md border border-line p-1" aria-label={t("auth.recovery.title")}>
                    <button
                        type="button"
                        onClick={() => setMode("backup")}
                        className={`flex items-center justify-center gap-1.5 rounded px-2 py-2 text-xs font-medium transition ${mode === "backup" ? "bg-line text-ink" : "text-faint hover:text-ink"}`}
                    >
                        <FiShield aria-hidden="true" className="size-3.5 shrink-0" />
                        {t("auth.recovery.modeBackup")}
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode("temp")}
                        className={`flex items-center justify-center gap-1.5 rounded px-2 py-2 text-xs font-medium transition ${mode === "temp" ? "bg-line text-ink" : "text-faint hover:text-ink"}`}
                    >
                        <FiKey aria-hidden="true" className="size-3.5 shrink-0" />
                        {t("auth.recovery.modeTemp")}
                    </button>
                </div>
            )}

            {/* Success state — tell the user exactly what to do next */}
            {succeeded ? (
                <div className="space-y-3 rounded-md border border-ok/20 bg-ok/5 px-4 py-4">
                    <p className="text-sm font-medium text-ok">{state.message}</p>
                    <p className="text-xs text-muted">{t("auth.recovery.successHint")}</p>
                </div>
            ) : mode === "backup" ? (
                <form action={backupAction} className="space-y-4">
                    <label className="block text-xs font-medium text-muted">
                        {t("auth.common.email")}
                        <input
                            name="email"
                            type="email"
                            required
                            autoComplete="email"
                            className="field mt-1.5"
                        />
                    </label>
                    <label className="block text-xs font-medium text-muted">
                        {t("auth.recovery.codeLabel")}
                        <input
                            name="code"
                            type="text"
                            required
                            placeholder={t("auth.recovery.codePlaceholder")}
                            autoComplete="off"
                            spellCheck={false}
                            className="field mt-1.5 font-mono tracking-widest uppercase"
                        />
                    </label>
                    {passwordFields}
                    <button type="submit" disabled={pending} className="btn btn-primary h-11 w-full">
                        {pending ? t("auth.recovery.pending") : t("auth.recovery.submit")}
                    </button>
                    {state.message && (
                        <p aria-live="polite" className="text-sm text-danger">
                            {state.message}
                        </p>
                    )}
                </form>
            ) : (
                <form action={tempAction} className="space-y-4">
                    <label className="block text-xs font-medium text-muted">
                        {t("auth.common.email")}
                        <input
                            name="email"
                            type="email"
                            required
                            autoComplete="email"
                            className="field mt-1.5"
                        />
                    </label>
                    <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-muted">
                            {t("auth.recovery.tempPasswordLabel")}
                            <input
                                name="code"
                                type="text"
                                required
                                autoComplete="off"
                                spellCheck={false}
                                className="field mt-1.5 font-mono"
                            />
                        </label>
                        <p className="text-xs text-faint">{t("auth.recovery.tempPasswordHint")}</p>
                    </div>
                    {passwordFields}
                    <button type="submit" disabled={pending} className="btn btn-primary h-11 w-full">
                        {pending ? t("auth.recovery.pending") : t("auth.recovery.submit")}
                    </button>
                    {state.message && (
                        <p aria-live="polite" className="text-sm text-danger">
                            {state.message}
                        </p>
                    )}
                </form>
            )}
        </div>
    );
}
