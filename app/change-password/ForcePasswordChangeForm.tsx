"use client";

import { useActionState } from "react";
import { useT } from "@/lib/i18n/use-t";
import { changePasswordAction } from "./actions";
import { PasswordInput } from "@/components/ui/PasswordInput";

const initialState = { status: "idle" as const, message: "" };

export function ForcePasswordChangeForm() {
    const t = useT();
    const [state, action, pending] = useActionState(changePasswordAction, initialState);

    return (
        <form action={action} className="mt-6 space-y-4">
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
            <button
                type="submit"
                disabled={pending}
                className="btn btn-primary h-11 w-full"
            >
                {pending ? t("auth.forceChange.pending") : t("auth.forceChange.submit")}
            </button>
            {state.message && (
                <p
                    aria-live="polite"
                    className={`text-sm ${state.status === "error" ? "text-danger" : "text-accent"}`}
                >
                    {state.message}
                </p>
            )}
        </form>
    );
}
