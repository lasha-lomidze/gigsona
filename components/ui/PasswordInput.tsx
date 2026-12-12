"use client";

import { useState, type InputHTMLAttributes } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { useT } from "@/lib/i18n/use-t";

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
    wrapperClassName?: string;
};

export function PasswordInput({
    className = "",
    wrapperClassName = "mt-1.5",
    disabled,
    ...props
}: PasswordInputProps) {
    const t = useT();
    const [visible, setVisible] = useState(false);

    return (
        <div className={`relative ${wrapperClassName}`}>
            <input
                {...props}
                disabled={disabled}
                type={visible ? "text" : "password"}
                className={`field pr-10 ${className}`}
            />
            <button
                type="button"
                disabled={disabled}
                onClick={() => setVisible((prev) => !prev)}
                aria-label={visible ? t("auth.common.hidePassword") : t("auth.common.showPassword")}
                aria-pressed={visible}
                className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded text-faint transition hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
                {visible
                    ? <FiEyeOff aria-hidden="true" className="size-4" />
                    : <FiEye aria-hidden="true" className="size-4" />}
            </button>
        </div>
    );
}
