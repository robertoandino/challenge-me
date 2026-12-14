import type { Difficulty } from "../data/Challenge";
import type { Completion } from "./storage";

export const POINTS: Record<Difficulty, number> = {
    easy: 10,
    medium: 25,
    hard: 50,
};

// Completions are self-reported, so rewards are limited to keep them meaningful.
// Past the limit a completion still counts for the streak and history, it just earns no points.
export const MAX_REWARDED_PER_DAY = 3;

export type RewardReason = "ok" | "repeat" | "daily-limit";

export interface Reward {
    points: number;
    reason: RewardReason;
}

/** Points for completing this challenge now, given everything completed so far. */
export function rewardFor(
    difficulty: Difficulty,
    challengeId: number,
    today: string,
    completions: readonly Completion[]
): Reward {
    const todays = completions.filter((c) => c.date === today);

    // the same challenge twice in one day only pays once.
    if (todays.some((c) => c.challengeId === challengeId)) return { points: 0, reason: "repeat"};

    if (todays.filter((c) => c.points > 0).length >= MAX_REWARDED_PER_DAY) {
        return { points: 0, reason: "daily-limit" };
    }

    return { points: POINTS[difficulty], reason: "ok" };
}