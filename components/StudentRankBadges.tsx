"use client";

import type { ComponentType } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
    PiCrownFill,
    PiFlameFill,
    PiMedalFill,
    PiSparkleFill,
    PiStarFourFill,
    PiTrophyFill,
} from "react-icons/pi";
import type { StudentLeaderboardRanks } from "@/lib/aura-stats-shared";
import type { MessageKey } from "@/lib/i18n";
import { useT } from "@/lib/i18n/use-t";

type RankScope = "global" | "group";
type RankTier = 1 | 2 | 3;

interface BadgeVisualConfig {
    labelKey: MessageKey;
    Icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
    container: string;
    medallion: string;
    rankPip: string;
    sparkleColor: string;
    haloColor: string;
    isChampion: boolean;
    hasSparkle: boolean;
}

const BADGE_CONFIGS: Record<RankScope, Record<RankTier, BadgeVisualConfig>> = {
    global: {
        1: {
            labelKey: "profile.badge.global.first",
            Icon: PiCrownFill,
            container:
                "border-amber-500/60 bg-linear-to-r from-amber-500/20 via-yellow-400/20 to-amber-500/15 text-amber-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_4px_18px_rgba(245,158,11,0.28)] hover:border-amber-500/85 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_6px_26px_rgba(245,158,11,0.45)] dark:border-amber-300/65 dark:from-amber-400/28 dark:via-yellow-300/20 dark:to-amber-500/22 dark:text-amber-50 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_0_22px_rgba(251,191,36,0.32)] dark:hover:border-amber-200/90 dark:hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_0_30px_rgba(251,191,36,0.52)]",
            medallion:
                "border-amber-500/50 bg-linear-to-br from-amber-300 to-yellow-500 text-amber-950 shadow-[0_0_10px_rgba(245,158,11,0.45)] dark:border-amber-200/70 dark:from-yellow-200 dark:to-amber-400 dark:text-amber-950",
            rankPip:
                "bg-amber-950/10 text-amber-900 dark:bg-amber-200/20 dark:text-amber-100",
            sparkleColor: "text-amber-600 dark:text-yellow-200",
            haloColor: "bg-amber-400/35 dark:bg-amber-300/30",
            isChampion: true,
            hasSparkle: true,
        },
        2: {
            labelKey: "profile.badge.global.second",
            Icon: PiMedalFill,
            container:
                "border-violet-500/50 bg-linear-to-r from-fuchsia-500/15 via-violet-500/15 to-sky-500/15 text-violet-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_4px_16px_rgba(139,92,246,0.22)] hover:border-violet-500/80 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_6px_22px_rgba(139,92,246,0.36)] dark:border-violet-300/55 dark:from-fuchsia-400/22 dark:via-violet-400/20 dark:to-sky-400/20 dark:text-violet-50 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_0_18px_rgba(167,139,250,0.26)] dark:hover:border-violet-200/85 dark:hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_26px_rgba(167,139,250,0.44)]",
            medallion:
                "border-violet-400/50 bg-linear-to-br from-fuchsia-300 via-violet-300 to-sky-300 text-violet-950 shadow-[0_0_8px_rgba(167,139,250,0.4)]",
            rankPip:
                "bg-violet-950/10 text-violet-900 dark:bg-violet-200/20 dark:text-violet-100",
            sparkleColor: "text-violet-600 dark:text-fuchsia-200",
            haloColor: "bg-violet-400/25 dark:bg-violet-300/20",
            isChampion: false,
            hasSparkle: true,
        },
        3: {
            labelKey: "profile.badge.global.third",
            Icon: PiTrophyFill,
            container:
                "border-orange-500/50 bg-linear-to-r from-orange-500/15 via-amber-500/15 to-rose-500/15 text-orange-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_4px_14px_rgba(249,115,22,0.2)] hover:border-orange-500/80 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_6px_20px_rgba(249,115,22,0.34)] dark:border-orange-300/50 dark:from-orange-400/22 dark:via-amber-400/18 dark:to-rose-400/18 dark:text-orange-50 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_0_16px_rgba(251,146,60,0.24)] dark:hover:border-orange-200/80 dark:hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_0_24px_rgba(251,146,60,0.4)]",
            medallion:
                "border-orange-400/50 bg-linear-to-br from-orange-300 via-amber-300 to-rose-300 text-orange-950 shadow-[0_0_8px_rgba(251,146,60,0.35)]",
            rankPip:
                "bg-orange-950/10 text-orange-900 dark:bg-orange-200/20 dark:text-orange-100",
            sparkleColor: "text-orange-600 dark:text-orange-200",
            haloColor: "bg-orange-400/25 dark:bg-orange-300/20",
            isChampion: false,
            hasSparkle: false,
        },
    },
    group: {
        1: {
            labelKey: "profile.badge.group.first",
            Icon: PiCrownFill,
            container:
                "border-lime-600/50 bg-linear-to-r from-lime-400/20 via-emerald-400/15 to-lime-500/20 text-lime-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_4px_16px_rgba(132,204,22,0.24)] hover:border-lime-600/80 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_6px_22px_rgba(132,204,22,0.4)] dark:border-lime-300/55 dark:from-lime-400/22 dark:via-emerald-400/16 dark:to-lime-300/20 dark:text-lime-50 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_0_18px_rgba(163,230,53,0.26)] dark:hover:border-lime-200/85 dark:hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_0_26px_rgba(163,230,53,0.44)]",
            medallion:
                "border-lime-500/50 bg-linear-to-br from-lime-300 to-emerald-400 text-lime-950 shadow-[0_0_9px_rgba(163,230,53,0.45)]",
            rankPip:
                "bg-lime-950/10 text-lime-900 dark:bg-lime-200/20 dark:text-lime-100",
            sparkleColor: "text-lime-700 dark:text-lime-200",
            haloColor: "bg-lime-400/30 dark:bg-lime-300/25",
            isChampion: true,
            hasSparkle: true,
        },
        2: {
            labelKey: "profile.badge.group.second",
            Icon: PiMedalFill,
            container:
                "border-sky-500/45 bg-linear-to-r from-sky-400/15 via-cyan-400/15 to-blue-400/15 text-sky-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_4px_14px_rgba(14,165,233,0.18)] hover:border-sky-500/75 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_6px_20px_rgba(14,165,233,0.32)] dark:border-sky-300/50 dark:from-sky-400/20 dark:via-cyan-400/16 dark:to-blue-400/16 dark:text-sky-50 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_0_14px_rgba(56,189,248,0.22)] dark:hover:border-sky-200/80 dark:hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_0_22px_rgba(56,189,248,0.36)]",
            medallion:
                "border-sky-400/50 bg-linear-to-br from-sky-300 to-cyan-400 text-sky-950 shadow-[0_0_8px_rgba(56,189,248,0.35)]",
            rankPip:
                "bg-sky-950/10 text-sky-900 dark:bg-sky-200/20 dark:text-sky-100",
            sparkleColor: "text-sky-600 dark:text-cyan-200",
            haloColor: "bg-sky-400/25 dark:bg-sky-300/20",
            isChampion: false,
            hasSparkle: false,
        },
        3: {
            labelKey: "profile.badge.group.third",
            Icon: PiFlameFill,
            container:
                "border-orange-500/45 bg-linear-to-r from-orange-400/15 via-amber-400/15 to-orange-500/15 text-orange-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_4px_14px_rgba(249,115,22,0.16)] hover:border-orange-500/75 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_6px_18px_rgba(249,115,22,0.28)] dark:border-orange-300/45 dark:from-orange-400/18 dark:via-amber-400/14 dark:to-orange-500/16 dark:text-orange-50 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_0_12px_rgba(251,146,60,0.2)] dark:hover:border-orange-200/75 dark:hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.26),0_0_20px_rgba(251,146,60,0.34)]",
            medallion:
                "border-orange-400/50 bg-linear-to-br from-orange-300 to-amber-400 text-orange-950 shadow-[0_0_8px_rgba(251,146,60,0.32)]",
            rankPip:
                "bg-orange-950/10 text-orange-900 dark:bg-orange-200/20 dark:text-orange-100",
            sparkleColor: "text-orange-600 dark:text-amber-200",
            haloColor: "bg-orange-400/20 dark:bg-orange-300/15",
            isChampion: false,
            hasSparkle: false,
        },
    },
};

function isRankTier(rank: number | null): rank is RankTier {
    return rank === 1 || rank === 2 || rank === 3;
}

export function StudentRankBadges({ ranks }: { ranks: StudentLeaderboardRanks | null }) {
    const t = useT();
    const prefersReducedMotion = useReducedMotion();

    if (!ranks) return null;

    const activeBadges: { scope: RankScope; rank: RankTier }[] = [];
    if (isRankTier(ranks.globalRank)) {
        activeBadges.push({ scope: "global", rank: ranks.globalRank });
    }
    if (isRankTier(ranks.groupRank)) {
        activeBadges.push({ scope: "group", rank: ranks.groupRank });
    }

    if (activeBadges.length === 0) return null;

    return (
        <>
            {activeBadges.map(({ scope, rank }, index) => {
                const config = BADGE_CONFIGS[scope][rank];
                const Icon = config.Icon;
                const SparkleIcon = config.isChampion ? PiSparkleFill : PiStarFourFill;

                return (
                    <motion.span
                        key={scope}
                        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.85, y: 6 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{
                            type: "spring",
                            stiffness: 420,
                            damping: 22,
                            delay: prefersReducedMotion ? 0 : index * 0.08,
                        }}
                        whileHover={
                            prefersReducedMotion
                                ? undefined
                                : { y: -2, scale: 1.035, transition: { type: "spring", stiffness: 450, damping: 20 } }
                        }
                        whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                        className={`group relative isolate inline-flex cursor-default select-none items-center gap-1 overflow-hidden rounded-full border py-0.5 pl-1 pr-2 text-[10px] font-semibold tracking-wide transition-[border-color,box-shadow] duration-300 ${config.container}`}
                    >
                        {/* Sweeping metallic/holographic light sheen */}
                        {!prefersReducedMotion && (
                            <span
                                aria-hidden="true"
                                className={`pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-linear-to-r from-transparent via-white/35 to-transparent group-hover:via-white/50 ${
                                    index === 0 ? "animate-badge-sheen" : "animate-badge-sheen-delayed"
                                }`}
                            />
                        )}

                        {/* Glowing icon medallion */}
                        <span className="relative grid size-4 shrink-0 place-items-center">
                            {config.isChampion && !prefersReducedMotion && (
                                <span
                                    aria-hidden="true"
                                    className={`pointer-events-none absolute inset-0 rounded-full blur-[4px] ${config.haloColor}`}
                                />
                            )}
                            <span
                                className={`relative grid size-4 place-items-center rounded-full border ${config.medallion} ${
                                    config.isChampion && !prefersReducedMotion ? "animate-badge-float" : ""
                                }`}
                            >
                                <Icon aria-hidden={true} className="size-2.5" />
                            </span>
                        </span>

                        {/* Rank number pip */}
                        <span
                            className={`relative rounded-full px-1 py-0.5 text-[8.5px] font-extrabold tabular-nums leading-none ${config.rankPip}`}
                        >
                            #{rank}
                        </span>

                        {/* Badge title */}
                        <span className="relative leading-none">{t(config.labelKey)}</span>

                        {/* Twinkling prestige sparkle */}
                        {config.hasSparkle && (
                            <SparkleIcon
                                aria-hidden="true"
                                className={`relative size-2.5 shrink-0 ${config.sparkleColor} ${
                                    prefersReducedMotion ? "" : "animate-badge-sparkle"
                                }`}
                            />
                        )}
                    </motion.span>
                );
            })}
        </>
    );
}
