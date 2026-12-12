import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import type { StudentLeaderboardRanks } from "@/lib/aura-stats-shared";

type RankRow = {
    global_rank: number | string;
    group_rank: number | string | null;
};

export async function getStudentLeaderboardRanks(profileId: number): Promise<StudentLeaderboardRanks | null> {
    const now = new Date();
    const currentMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
        .toISOString()
        .slice(0, 10);
    const nextMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1))
        .toISOString()
        .slice(0, 10);

    const result = await db.execute(sql`
        WITH current_month_scores AS (
            SELECT
                student_id,
                SUM(aura)::int AS month_aura,
                COUNT(DISTINCT lesson_date)::int AS month_active_days
            FROM (
                SELECT DISTINCT ON (student_id, lesson_date, category)
                    student_id,
                    lesson_date,
                    new_aura AS aura
                FROM daily_aura_changes
                WHERE lesson_date >= ${currentMonthStart}::date
                    AND lesson_date < ${nextMonthStart}::date
                ORDER BY student_id, lesson_date, category, id DESC
            ) AS daily_scores
            GROUP BY student_id
        ),
        student_leaderboard AS (
            SELECT
                s.profile_id,
                s.group_id,
                s.id AS student_id,
                COALESCE(m.month_aura, 0) AS month_aura,
                COALESCE(m.month_active_days, 0) AS month_active_days
            FROM students s
            INNER JOIN profiles p ON p.id = s.profile_id AND p.role = 'student' AND p.status = 'active'
            LEFT JOIN current_month_scores m ON m.student_id = s.id
            WHERE s.status = 'active'
        ),
        ranked_students AS (
            SELECT
                profile_id,
                group_id,
                ROW_NUMBER() OVER (
                    ORDER BY month_aura DESC, month_active_days DESC, student_id ASC
                )::int AS global_rank,
                CASE WHEN group_id IS NULL THEN NULL ELSE
                    ROW_NUMBER() OVER (
                        PARTITION BY group_id
                        ORDER BY month_aura DESC, month_active_days DESC, student_id ASC
                    )::int
                END AS group_rank
            FROM student_leaderboard
        )
        SELECT global_rank, group_rank
        FROM ranked_students
        WHERE profile_id = ${profileId}
    `);

    const row = result.rows[0] as RankRow | undefined;
    return row
        ? {
            globalRank: Number(row.global_rank),
            groupRank: row.group_rank === null ? null : Number(row.group_rank),
        }
        : null;
}
