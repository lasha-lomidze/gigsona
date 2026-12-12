"use client";

import { useState, type FormEvent } from "react";
import { FiLock } from "react-icons/fi";
import { authClient } from "@/lib/auth-client";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useT } from "@/lib/i18n/use-t";

export function ChangePasswordSection() {
    const t = useT();
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [pending, setPending] = useState(false);
    const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
    const [message, setMessage] = useState("");

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setStatus("idle");
        setMessage("");

        if (newPassword.length < 8) {
            setStatus("error");
            setMessage(t("settings.security.password.tooShort"));
            return;
        }
        if (newPassword !== confirmPassword) {
            setStatus("error");
            setMessage(t("settings.security.password.mismatch"));
            return;
        }

        setPending(true);
        try {
            const { error } = await authClient.changePassword({
                currentPassword,
                newPassword,
                revokeOtherSessions: false,
            });

            if (error) {
                setStatus("error");
                if (error.message === "Invalid password") {
                    setMessage(t("settings.security.password.invalidCurrent"));
                } else {
                    setMessage(t("settings.security.password.failed"));
                }
                return;
            }

            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setStatus("success");
            setMessage(t("settings.security.password.updated"));
        } catch {
            setStatus("error");
            setMessage(t("settings.security.password.failed"));
        } finally {
            setPending(false);
        }
    };

    return (
        <section className="panel max-w-2xl p-5 space-y-4">
            <div className="flex items-start gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-line bg-line/40 text-accent">
                    <FiLock aria-hidden="true" className="size-4" />
                </div>
                <div>
                    <h2 className="text-sm font-semibold text-ink">{t("settings.security.password.title")}</h2>
                    <p className="mt-0.5 text-xs text-muted">{t("settings.security.password.description")}</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
                <label className="block text-xs font-medium text-muted">
                    {t("settings.security.password.current")}
                    <PasswordInput
                        required
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={(event) => setCurrentPassword(event.target.value)}
                    />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-xs font-medium text-muted">
                        {t("settings.security.password.new")}
                        <PasswordInput
                            required
                            minLength={8}
                            autoComplete="new-password"
                            value={newPassword}
                            onChange={(event) => setNewPassword(event.target.value)}
                        />
                    </label>
                    <label className="block text-xs font-medium text-muted">
                        {t("settings.security.password.confirm")}
                        <PasswordInput
                            required
                            minLength={8}
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(event) => setConfirmPassword(event.target.value)}
                        />
                    </label>
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button type="submit" disabled={pending} className="btn btn-primary btn-sm">
                        {pending ? t("settings.security.password.pending") : t("settings.security.password.submit")}
                    </button>
                    {message && (
                        <p aria-live="polite" className={`text-xs ${status === "success" ? "text-ok" : "text-danger"}`}>
                            {message}
                        </p>
                    )}
                </div>
            </form>
        </section>
    );
}
