"use client";

import { useActionState, useState } from "react";
import { FiCheckSquare, FiSquare, FiTrash2, FiUserPlus, FiX } from "react-icons/fi";
import { assignRoleAction } from "@/app/admin/role-actions";
import { bulkDeleteUnassignedUsersAction, deleteUserOrProfileAction } from "@/app/admin/user-actions";
import { useT } from "@/lib/i18n/use-t";
import { initialState, roleLabelKeys, type Account, type ActionState, type AdminRole, type Group } from "./config";
import { Feedback, selectClass } from "./shared";

interface UnassignedAccountsPanelProps {
    accounts: Account[];
    totalCount: number;
    groups: Group[];
    canManageMentorsAndGroups: boolean;
    currentUserId?: string;
    searchQuery: string;
}

function UnassignedAccountRow({
    account,
    groups,
    canManageMentorsAndGroups,
    isSelf,
    checked,
    onToggleSelect,
}: {
    account: Account;
    groups: Group[];
    canManageMentorsAndGroups: boolean;
    isSelf: boolean;
    checked: boolean;
    onToggleSelect: () => void;
}) {
    const t = useT();
    const [mode, setMode] = useState<"idle" | "assign" | "confirm-delete">("idle");
    const [assignRole, setAssignRole] = useState<AdminRole>("student");
    const [roleState, roleAction, rolePending] = useActionState(assignRoleAction, initialState);
    const [deleteState, deleteAction, deletePending] = useActionState(deleteUserOrProfileAction, initialState);

    return (
        <article
            className={`rounded-xl border p-3.5 transition-colors sm:px-4 ${
                checked
                    ? "border-accent/40 bg-accent/[0.04]"
                    : mode === "confirm-delete"
                      ? "border-danger/30 bg-danger/[0.03]"
                      : "border-line bg-canvas/55 hover:border-line/90 hover:bg-surface/60"
            }`}
        >
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                    <button
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        aria-label={account.name || account.email}
                        disabled={isSelf}
                        onClick={onToggleSelect}
                        className="grid size-5 shrink-0 place-items-center rounded text-muted transition hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        {checked ? (
                            <FiCheckSquare aria-hidden="true" className="size-4 text-accent" />
                        ) : (
                            <FiSquare aria-hidden="true" className="size-4" />
                        )}
                    </button>
                    <span
                        aria-hidden="true"
                        className="grid size-9 shrink-0 place-items-center rounded-full border border-amber-400/25 bg-amber-400/10 text-xs font-semibold uppercase text-amber-200"
                    >
                        {(account.name || account.email || "?").slice(0, 1)}
                    </span>
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <h3 className="truncate text-sm font-semibold text-ink">{account.name}</h3>
                            {isSelf && (
                                <span className="rounded bg-accent/10 px-1.5 py-0.5 text-[10px] font-medium text-accent">
                                    {t("admin.person.currentSession")}
                                </span>
                            )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-faint">{account.email}</p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <span className="rounded-md bg-amber-400/10 px-2 py-1 text-[11px] font-medium text-amber-200">
                        {t("admin.assign.notLinked")}
                    </span>
                    <button
                        type="button"
                        onClick={() => setMode(mode === "assign" ? "idle" : "assign")}
                        className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition ${
                            mode === "assign"
                                ? "border-accent/40 bg-accent/10 text-accent"
                                : "border-line bg-canvas/70 text-muted hover:border-accent/40 hover:text-ink"
                        }`}
                    >
                        {mode === "assign" ? <FiX aria-hidden="true" className="size-3.5" /> : <FiUserPlus aria-hidden="true" className="size-3.5" />}
                        {mode === "assign" ? t("admin.common.close") : t("admin.unassigned.quickAssign")}
                    </button>
                    {!isSelf && (
                        <button
                            type="button"
                            onClick={() => setMode(mode === "confirm-delete" ? "idle" : "confirm-delete")}
                            aria-label={t("admin.person.deleteAction")}
                            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition ${
                                mode === "confirm-delete"
                                    ? "border-danger/40 bg-danger/10 text-danger"
                                    : "border-danger/25 bg-canvas/70 text-danger/90 hover:border-danger/50 hover:bg-danger/10"
                            }`}
                        >
                            <FiTrash2 aria-hidden="true" className="size-3.5" />
                            <span className="hidden sm:inline">{t("admin.person.deleteAction")}</span>
                        </button>
                    )}
                </div>
            </div>

            {mode === "assign" && (
                <form
                    action={roleAction}
                    className="mt-3 grid gap-2.5 rounded-xl border border-line/80 bg-canvas/70 p-3 sm:grid-cols-[minmax(140px,0.7fr)_minmax(160px,1fr)_auto] sm:items-end"
                >
                    <input type="hidden" name="mode" value="existing" />
                    <input type="hidden" name="userId" value={account.id} />
                    <label className="block min-w-0 text-xs font-medium text-muted">
                        {t("admin.person.role")}
                        <select
                            name="role"
                            value={assignRole}
                            onChange={(event) => setAssignRole(event.target.value as AdminRole)}
                            className={selectClass}
                        >
                            <option value="student">{t(roleLabelKeys.student)}</option>
                            <option value="assistant">{t(roleLabelKeys.assistant)}</option>
                            {canManageMentorsAndGroups && <option value="mentor">{t(roleLabelKeys.mentor)}</option>}
                        </select>
                    </label>
                    {assignRole === "student" ? (
                        <label className="block min-w-0 text-xs font-medium text-muted">
                            {t("admin.assign.groupOptional")}
                            <select name="groupId" defaultValue="" className={selectClass}>
                                <option value="">{t("admin.assign.noGroupYet")}</option>
                                {groups.map((group) => (
                                    <option key={group.id} value={group.id}>
                                        {group.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                    ) : (
                        <div className="self-center text-xs text-faint">
                            {assignRole === "assistant" && !canManageMentorsAndGroups
                                ? t("admin.person.groupAssignmentsManagedByMentors")
                                : null}
                        </div>
                    )}
                    <button type="submit" disabled={rolePending} className="btn btn-primary h-11">
                        {rolePending ? t("admin.common.saving") : t("admin.assign.assignRole")}
                    </button>
                    <div className="sm:col-span-3">
                        <Feedback state={roleState} />
                    </div>
                </form>
            )}

            {mode === "confirm-delete" && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/25 bg-danger/[0.04] p-3">
                    <p className="max-w-xl text-xs leading-5 text-muted">
                        {t("admin.person.deleteDescription")}
                    </p>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setMode("idle")}
                            className="h-8 rounded-lg px-2.5 text-xs text-muted transition hover:text-ink"
                        >
                            {t("admin.common.cancel")}
                        </button>
                        <form action={deleteAction}>
                            <input type="hidden" name="userId" value={account.id} />
                            <button
                                type="submit"
                                disabled={deletePending}
                                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-danger/20 px-3 text-xs font-semibold text-danger transition hover:bg-danger/30 disabled:opacity-50"
                            >
                                <FiTrash2 aria-hidden="true" className="size-3.5" />
                                {deletePending
                                    ? t("admin.person.deleting")
                                    : t("admin.person.confirmDeleteWithName", { name: account.name?.split(" ")[0] || account.email })}
                            </button>
                        </form>
                    </div>
                    <div className="w-full">
                        <Feedback state={deleteState} />
                    </div>
                </div>
            )}
        </article>
    );
}

export function UnassignedAccountsPanel({
    accounts,
    totalCount,
    groups,
    canManageMentorsAndGroups,
    currentUserId,
    searchQuery,
}: UnassignedAccountsPanelProps) {
    const t = useT();
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [confirmBulk, setConfirmBulk] = useState(false);

    const selectableIds = accounts
        .filter((account) => account.id !== currentUserId)
        .map((account) => account.id);
    const activeSelectedIds = selectedIds.filter((id) => selectableIds.includes(id));
    const allSelected = selectableIds.length > 0 && activeSelectedIds.length === selectableIds.length;

    const handleBulkDelete = async (previousState: ActionState, formData: FormData) => {
        const result = await bulkDeleteUnassignedUsersAction(previousState, formData);
        if (result.status === "success") {
            setSelectedIds([]);
            setConfirmBulk(false);
        }
        return result;
    };
    const [bulkState, bulkAction, bulkPending] = useActionState(handleBulkDelete, initialState);

    const toggleOne = (id: string) => {
        setSelectedIds((current) =>
            current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
        );
        setConfirmBulk(false);
    };

    const toggleAll = () => {
        setSelectedIds(allSelected ? [] : selectableIds);
        setConfirmBulk(false);
    };

    return (
        <section className="panel p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="text-base font-semibold text-ink">{t("admin.unassigned.title")}</h2>
                    <p className="mt-1 text-xs leading-5 text-faint">{t("admin.unassigned.subtitle")}</p>
                </div>
                <span className="rounded-full border border-line bg-canvas px-2.5 py-1 text-xs tabular-nums text-muted">
                    {searchQuery.trim()
                        ? t("admin.directory.filteredRecords", { count: accounts.length, total: totalCount })
                        : t("admin.directory.records", { count: accounts.length })}
                </span>
            </div>

            {selectableIds.length > 0 && (
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-canvas/60 px-3 py-2">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={toggleAll}
                            className="inline-flex items-center gap-2 text-xs font-medium text-muted transition hover:text-ink"
                        >
                            {allSelected ? (
                                <FiCheckSquare aria-hidden="true" className="size-4 text-accent" />
                            ) : (
                                <FiSquare aria-hidden="true" className="size-4" />
                            )}
                            {allSelected ? t("admin.unassigned.deselectAll") : t("admin.unassigned.selectAll")}
                        </button>
                        {activeSelectedIds.length > 0 && (
                            <span className="text-xs tabular-nums text-faint">
                                {t("admin.unassigned.selectedCount", { count: activeSelectedIds.length })}
                            </span>
                        )}
                    </div>

                    {activeSelectedIds.length > 0 && (
                        confirmBulk ? (
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs text-danger">
                                    {t("admin.unassigned.confirmBulkDelete", { count: activeSelectedIds.length })}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setConfirmBulk(false)}
                                    className="h-8 rounded-lg px-2.5 text-xs text-muted transition hover:text-ink"
                                >
                                    {t("admin.common.cancel")}
                                </button>
                                <form action={bulkAction}>
                                    {activeSelectedIds.map((id) => (
                                        <input key={id} type="hidden" name="userIds" value={id} />
                                    ))}
                                    <button
                                        type="submit"
                                        disabled={bulkPending}
                                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-danger/20 px-3 text-xs font-semibold text-danger transition hover:bg-danger/30 disabled:opacity-50"
                                    >
                                        <FiTrash2 aria-hidden="true" className="size-3.5" />
                                        {bulkPending ? t("admin.person.deleting") : t("admin.unassigned.deleteSelected", { count: activeSelectedIds.length })}
                                    </button>
                                </form>
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setConfirmBulk(true)}
                                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-danger/30 bg-danger/10 px-3 text-xs font-medium text-danger transition hover:bg-danger/20"
                            >
                                <FiTrash2 aria-hidden="true" className="size-3.5" />
                                {t("admin.unassigned.deleteSelected", { count: activeSelectedIds.length })}
                            </button>
                        )
                    )}
                </div>
            )}

            {bulkState.message && (
                <div className="mb-3">
                    <Feedback state={bulkState} />
                </div>
            )}

            <div
                role="region"
                aria-label={t("admin.unassigned.title")}
                tabIndex={0}
                className="max-h-[38rem] space-y-2.5 overflow-y-auto overscroll-contain pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
            >
                {accounts.map((account) => (
                    <UnassignedAccountRow
                        key={account.id}
                        account={account}
                        groups={groups}
                        canManageMentorsAndGroups={canManageMentorsAndGroups}
                        isSelf={account.id === currentUserId}
                        checked={activeSelectedIds.includes(account.id)}
                        onToggleSelect={() => toggleOne(account.id)}
                    />
                ))}
                {accounts.length === 0 && (
                    <p className="rounded-xl border border-dashed border-line px-4 py-10 text-center text-sm text-faint">
                        {searchQuery.trim() ? t("admin.assign.noUnassignedAccounts") : t("admin.unassigned.emptyAll")}
                    </p>
                )}
            </div>
        </section>
    );
}
