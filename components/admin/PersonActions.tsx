"use client";

import { useActionState, useState } from "react";
import { FiEdit2, FiTrash2, FiUserCheck, FiUserX, FiX } from "react-icons/fi";
import { changeProfileRoleAction, setProfileStatusAction } from "@/app/admin/role-actions";
import { deleteUserOrProfileAction } from "@/app/admin/user-actions";
import { useT } from "@/lib/i18n/use-t";
import {
    filterGroups,
    initialState,
    roleLabelKeys,
    statusLabelKeys,
    type AdminRole,
    type Group,
    type Person,
} from "./config";
import { Feedback, Field, fieldClass, selectClass } from "./shared";
import { PasswordResetButton } from "./PasswordResetButton";

interface PersonActionsProps {
    person: Person;
    role: AdminRole;
    groups: Group[];
    canManageMentorsAndGroups: boolean;
    isSelf?: boolean;
}

export function PersonActions({
    person,
    role,
    groups,
    canManageMentorsAndGroups,
    isSelf = false,
}: PersonActionsProps) {
    const [open, setOpen] = useState(false);
    const [confirmDeactivate, setConfirmDeactivate] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [nextRole, setNextRole] = useState<AdminRole>(role);
    const [selectedGroupIds, setSelectedGroupIds] = useState<number[]>(
        person.groupIds ?? (person.groupId ? [person.groupId] : []),
    );
    const [groupSearch, setGroupSearch] = useState("");
    const [roleState, roleAction, rolePending] = useActionState(changeProfileRoleAction, initialState);
    const [statusState, statusAction, statusPending] = useActionState(setProfileStatusAction, initialState);
    const [deleteState, deleteAction, deletePending] = useActionState(deleteUserOrProfileAction, initialState);
    const matchingGroups = filterGroups(groups, groupSearch);
    const matchingGroupIds = new Set(matchingGroups.map((group) => group.id));
    const t = useT();

    const toggleOpen = () => {
        if (open) {
            setOpen(false);
            setConfirmDeactivate(false);
            setConfirmDelete(false);
            setNextRole(role);
            setSelectedGroupIds(person.groupIds ?? (person.groupId ? [person.groupId] : []));
            setGroupSearch("");
        } else {
            setOpen(true);
        }
    };

    const shortName = person.name?.split(" ")[0] || t("admin.person.profileFallback");

    return (
        <article
            className={`rounded-xl border p-3.5 transition-colors sm:px-4 ${
                person.status === "inactive"
                    ? "border-danger/20 bg-danger/[0.03]"
                    : open
                      ? "border-accent/35 bg-surface/90"
                      : "border-line bg-canvas/55 hover:border-line/90 hover:bg-surface/60"
            }`}
        >
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span
                        aria-hidden="true"
                        className={`grid size-9 shrink-0 place-items-center rounded-full border text-xs font-semibold uppercase ${
                            person.status === "inactive"
                                ? "border-danger/25 bg-danger/10 text-danger"
                                : "border-accent/25 bg-accent/10 text-accent"
                        }`}
                    >
                        {(person.name || "?").slice(0, 1)}
                    </span>
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <h3 className="truncate text-sm font-semibold text-ink">
                                {person.name || t("admin.person.unnamedProfile")}
                            </h3>
                            {isSelf && (
                                <span className="rounded bg-accent/10 px-1.5 py-0.5 text-[10px] font-medium text-accent">
                                    {t("admin.person.currentSession")}
                                </span>
                            )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-faint">{person.email || t("admin.person.noEmail")}</p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 sm:justify-end sm:gap-2">
                    {person.groupName && (
                        <span className="max-w-44 truncate rounded-md border border-line bg-canvas/70 px-2 py-1 text-[11px] text-muted" title={person.groupName}>
                            {person.groupName}
                        </span>
                    )}
                    <span className={`rounded-md px-2 py-1 text-[11px] font-medium ${person.status === "inactive" ? "bg-danger/10 text-danger" : "bg-ok/10 text-ok"}`}>
                        {t(statusLabelKeys[person.status])}
                    </span>
                    <span className={`rounded-md px-2 py-1 text-[11px] ${person.userId ? "bg-surface-2 text-muted" : "bg-amber-400/10 text-amber-200"}`}>
                        {person.userId ? t("admin.person.accountLinked") : t("admin.person.awaitingSignup")}
                    </span>
                    <button
                        type="button"
                        aria-expanded={open}
                        onClick={toggleOpen}
                        className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition ${
                            open
                                ? "border-accent/40 bg-accent/10 text-accent"
                                : "border-line bg-canvas/70 text-muted hover:border-neutral-500 hover:text-ink"
                        }`}
                    >
                        {open ? <FiX aria-hidden="true" className="size-3.5" /> : <FiEdit2 aria-hidden="true" className="size-3.5" />}
                        {open ? t("admin.common.close") : t("admin.common.manageAccess")}
                    </button>
                </div>
            </div>

            {open && (
                <div className="mt-3.5 space-y-4 rounded-xl border border-line/80 bg-canvas/70 p-3.5 sm:p-4">
                    <form action={roleAction} className="grid gap-3 sm:grid-cols-[minmax(130px,0.75fr)_minmax(170px,1fr)_auto] sm:items-end">
                        <input type="hidden" name="profileId" value={person.profileId} />
                        {nextRole === "assistant" && canManageMentorsAndGroups && <input type="hidden" name="groupIds" value="" />}
                        <Field label={t("admin.person.role")}>
                            <select name="role" value={nextRole} onChange={(event) => setNextRole(event.target.value as AdminRole)} className={selectClass}>
                                <option value="student">{t(roleLabelKeys.student)}</option>
                                <option value="assistant">{t(roleLabelKeys.assistant)}</option>
                                {canManageMentorsAndGroups && <option value="mentor">{t(roleLabelKeys.mentor)}</option>}
                            </select>
                        </Field>
                        {nextRole === "mentor" ? (
                            <div className="min-w-0">
                                <p className="text-xs font-medium text-muted">{role === "mentor" ? t("admin.person.ownedGroups") : t("admin.person.currentGroups")}</p>
                                <div className="mt-1.5 flex min-h-11 flex-wrap items-center gap-1.5 rounded-lg border border-line bg-surface/60 px-3 py-2">
                                    {person.groupNames?.length ? person.groupNames.map((groupName) => (
                                        <span key={groupName} className="rounded border border-line px-2 py-0.5 text-[11px] text-muted">{groupName}</span>
                                    )) : <span className="text-xs text-faint">{t("admin.person.noGroupsOwned")}</span>}
                                </div>
                            </div>
                        ) : nextRole === "assistant" && canManageMentorsAndGroups ? (
                            <fieldset className="min-w-0">
                                <legend className="text-xs font-medium text-muted">{t("admin.person.assignedGroupsOptional")}</legend>
                                {(groups.length > 6 || groupSearch) && (
                                    <input
                                        type="search"
                                        value={groupSearch}
                                        onChange={(event) => setGroupSearch(event.target.value)}
                                        placeholder={t("admin.common.searchGroupsPlaceholder")}
                                        aria-label={t("admin.person.searchAssignedGroupsAria")}
                                        className={fieldClass}
                                    />
                                )}
                                <div className="mt-1.5 max-h-32 space-y-1 overflow-y-auto rounded-lg border border-line bg-surface/60 p-2">
                                    {groups.map((group) => (
                                        <label key={group.id} hidden={!matchingGroupIds.has(group.id)} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-xs text-muted hover:bg-surface">
                                            <input
                                                type="checkbox"
                                                name="groupIds"
                                                value={group.id}
                                                checked={selectedGroupIds.includes(group.id)}
                                                onChange={(event) => setSelectedGroupIds((current) => event.target.checked
                                                    ? [...current, group.id]
                                                    : current.filter((id) => id !== group.id))}
                                                className="accent-lime-300"
                                            />
                                            {group.name}
                                        </label>
                                    ))}
                                    {groups.length === 0 && <p className="px-2 py-1 text-xs text-faint">{t("admin.common.createGroupFirst")}</p>}
                                    {groups.length > 0 && matchingGroups.length === 0 && <p className="px-2 py-1 text-xs text-faint">{t("admin.common.noGroupsMatch")}</p>}
                                </div>
                            </fieldset>
                        ) : nextRole === "assistant" ? (
                            <p className="self-center text-xs leading-5 text-faint">{t("admin.person.groupAssignmentsManagedByMentors")}</p>
                        ) : (
                            <Field label={t("admin.person.groupAssignment")}>
                                <select name="groupId" defaultValue={(person.groupId ?? selectedGroupIds[0])?.toString() ?? ""} className={selectClass}>
                                    <option value="">{t("admin.common.noGroup")}</option>
                                    {groups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
                                </select>
                            </Field>
                        )}
                        <button type="submit" disabled={rolePending} className="btn btn-primary h-11">
                            {rolePending ? t("admin.common.saving") : t("admin.common.saveChanges")}
                        </button>
                        <div className="sm:col-span-3"><Feedback state={roleState} /></div>
                    </form>

                    <PasswordResetButton profileId={person.profileId} userId={person.userId} />

                    <div className="space-y-3 border-t border-line/70 pt-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <p className="max-w-xl text-xs leading-5 text-faint">
                                {person.status === "active"
                                    ? t("admin.person.deactivateDescription")
                                    : t("admin.person.reactivateDescription")}
                            </p>
                            {person.status === "active" ? (
                                confirmDeactivate ? (
                                    <div className="flex flex-wrap items-center gap-2">
                                        <button type="button" onClick={() => setConfirmDeactivate(false)} className="h-8 rounded-lg px-2.5 text-xs text-muted transition hover:text-ink">
                                            {t("admin.common.cancel")}
                                        </button>
                                        <form action={statusAction}>
                                            <input type="hidden" name="profileId" value={person.profileId} />
                                            <input type="hidden" name="status" value="inactive" />
                                            <button type="submit" disabled={statusPending} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-danger/15 px-3 text-xs font-semibold text-danger transition hover:bg-danger/25 disabled:opacity-50">
                                                <FiUserX aria-hidden="true" className="size-3.5" />
                                                {statusPending ? t("admin.common.deactivating") : t("admin.person.deactivateWithName", { name: shortName })}
                                            </button>
                                        </form>
                                    </div>
                                ) : (
                                    <button type="button" onClick={() => { setConfirmDeactivate(true); setConfirmDelete(false); }} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-danger/25 px-3 text-xs font-medium text-danger transition hover:border-danger/50 hover:bg-danger/10">
                                        <FiUserX aria-hidden="true" className="size-3.5" /> {t("admin.common.deactivate")}
                                    </button>
                                )
                            ) : (
                                <form action={statusAction}>
                                    <input type="hidden" name="profileId" value={person.profileId} />
                                    <input type="hidden" name="status" value="active" />
                                    <button type="submit" disabled={statusPending} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-ok/25 px-3 text-xs font-medium text-ok transition hover:border-ok/50 hover:bg-ok/10 disabled:opacity-50">
                                        <FiUserCheck aria-hidden="true" className="size-3.5" /> {statusPending ? t("admin.common.reactivating") : t("admin.common.reactivate")}
                                    </button>
                                </form>
                            )}
                        </div>
                        <Feedback state={statusState} />

                        {!isSelf && (
                            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/50 pt-3">
                                <p className="max-w-xl text-xs leading-5 text-faint">
                                    {t("admin.person.deleteDescription")}
                                </p>
                                {confirmDelete ? (
                                    <div className="flex flex-wrap items-center gap-2">
                                        <button type="button" onClick={() => setConfirmDelete(false)} className="h-8 rounded-lg px-2.5 text-xs text-muted transition hover:text-ink">
                                            {t("admin.common.cancel")}
                                        </button>
                                        <form action={deleteAction}>
                                            <input type="hidden" name="profileId" value={person.profileId} />
                                            <button type="submit" disabled={deletePending} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-danger/20 px-3 text-xs font-semibold text-danger transition hover:bg-danger/30 disabled:opacity-50">
                                                <FiTrash2 aria-hidden="true" className="size-3.5" />
                                                {deletePending ? t("admin.person.deleting") : t("admin.person.confirmDeleteWithName", { name: shortName })}
                                            </button>
                                        </form>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => { setConfirmDelete(true); setConfirmDeactivate(false); }}
                                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-danger/25 px-3 text-xs font-medium text-danger transition hover:border-danger/50 hover:bg-danger/10"
                                    >
                                        <FiTrash2 aria-hidden="true" className="size-3.5" />
                                        {t("admin.person.deleteAction")}
                                    </button>
                                )}
                            </div>
                        )}
                        <Feedback state={deleteState} />
                    </div>
                </div>
            )}
        </article>
    );
}
