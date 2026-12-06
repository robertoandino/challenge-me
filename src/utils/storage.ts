import { challenges } from "../data/challenges";
import type { ChallengeCategory, Difficulty } from "../data/Challenge";

export type { Difficulty };

export const KEYS = {
    challengeState: "challengeState",
    trainingLogs: "trainingLogs",
    theme: "theme",
    profile: "profile",
    weeklyGoal: "weeklyGoal",
} as const;

export const DIFFICULTIES: readonly Difficulty[] = ["easy", "medium", "hard"];

export const DEFAULT_CHALLENGE = "Time to train";

// Bump when the saved shape changes, and add a migration in loadChallengeState.
// v1: history held challenge text. 
// v2: history holds challenge ids.
// v3: the current challenge is an id too, and the day the daily pick was finished is saved.
// v4: every completion is saved as an event (completions) instead of a count and a set of dates.
export const STATE_VERSION = 4;

// One finished cahllenge. challengeId is null for completions recorded before ids were tracked.
export interface Completion {
    challengeId: number | null;
    date: string; // local YYYY-MM-DD
    points: number; // what it earned at the time
}

export interface ChallengeState {
    version: number;
    currentChallengeId: number | null; // the text is looked up from the challenge list.
    difficulty: Difficulty;
    selectedCategory: ChallengeCategory | "all";
    challengeHistory: number[]; // ids of challenges, newest first.
    completions: Completion[]; // the streak, counts and points are all derived from these
    hasGenerated: boolean;
    isChallengeCompleted: boolean;
    dailyDoneDate: string | null; // local YYYY-MM-DD on which today's pick was completed. 
}

/* LocalStorage (never throws) */

export function readJSON<T>(key: string, fallback: T): T {
    try {
        const raw = localStorage.getItem(key);
        return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
        return fallback;
    }
}

export function writeJSON(key: string, value: unknown): void {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        /* storage unavailable (private mode / quota): keep running in memory */
    }
}

export function removeKey(key: string): void {
    try {
        localStorage.removeItem(key);
    } catch {
        /* ignore */
    }
}

/* Dates */

// Local-time YYYY-MM-DD. toISOString() is UTC and shifts the date in the evening for anyone west of UTC.
export const dateKey = (d: Date = new Date()): string =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

//Consecutive days ending today. If today isn't done yet, the streak is still alive until midnight.
export function calcStreak(dates: ReadonlySet<string>): number {
    const day = new Date();
    if (!dates.has(dateKey(day))) day.setDate(day.getDate() - 1);

    let n = 0;
    while (dates.has(dateKey(day))) {
        n++;
        day.setDate(day.getDate() - 1);
    }
    return n;
}

/* Challenge State */

// Two challenges were reworded when the list was cleaned up. Their ids did not change,
// so older saves that hold the old wording still resolve.
const LEGACY_TEXT: Record<string, number> = {
    "Hold a wall sit for 20 minutes": 15,
    "Write full page about a challenge you're facing and how to solve it": 22,
};

// Old saves stored challenge text, so look the id up. Anything that no longer exists gives null.
const idFromText = (text: unknown): number | null => {
    if (typeof text !== "string") return null;
    return challenges.find((c) => c.text === text)?.id ?? LEGACY_TEXT[text] ?? null;
};

// v1 saves stored text, so look the ids up. Anything that no longer exists is dropped.
const toIds = (history: unknown[]): number[] =>
    history
        .map((h) => (typeof h === "number" ? h : idFromText(h)))
        .filter((id): id is number => typeof id !== null);

const isCompletion = (c: unknown): c is Completion => {
    if (typeof c !== "object" || c === null) return false;
    const x = c as Record<string, unknown>;
    return (
        typeof x.date === "string" &&
        typeof x.points === "number" &&
        (x.challengeId === null || typeof x.challengeId === "number")
    );
};

// Before v4 only a count and a set of dates were saved. Turn them into events with no id and no points,
// so the streak and the completed count stay exactly as they were.
const migrateCompletions = (dates: unknown, count: unknown): Completion[] => {
    const days = Array.isArray(dates) ? dates.filter((d): d is string => typeof d === "string") : [];
    const events: Completion[] = days.map((date) => ({ challengeId: null, date, points: 0}));

    const last = days[days.length - 1];
    const total = typeof count === "number" ? count : events.length;
    while (last !== undefined && events.length < total) events.push({ challengeId: null, date: last, points: 0 });

    return events;
}

export const completedDatesOf = (completions: readonly Completion[]): Set<string> =>
    new Set(completions.map((c) => c.date));

export const totalPoints = (completions: readonly Completion[]): number =>
    completions.reduce((sum, c) => sum + c.points, 0);

export function loadChallengeState(): ChallengeState {
    const s = readJSON
        <Partial<Omit<ChallengeState, "challengeHistory" | "completions">> & {
             challengeHistory?: unknown[];
             currentChallenge?: unknown;
             completions?: unknown;
             completedDates?: unknown; // v1 to v3
             completedCount?: unknown; // v1 to v3 
            }
        >(KEYS.challengeState, {});

    const saveId = s.currentChallengeId;
    const currentChallengeId = 
        typeof saveId === "number" && challenges.some((c) => c.id === saveId)
            ? saveId
            : idFromText(s.currentChallenge); // v1/v2 saves 

    return {
        version: STATE_VERSION,
        currentChallengeId,
        difficulty: DIFFICULTIES.includes(s.difficulty as Difficulty) ? (s.difficulty as Difficulty) : "easy",
        selectedCategory: s.selectedCategory || "all",
        challengeHistory: Array.isArray(s.challengeHistory) ? toIds(s.challengeHistory) : [],
        completions: Array.isArray(s.completions)
            ? s.completions.filter(isCompletion)
            : migrateCompletions(s.completedDates, s.completedCount),
        hasGenerated: !!s.hasGenerated && currentChallengeId !== null,
        isChallengeCompleted: !!s.isChallengeCompleted,
        dailyDoneDate: typeof s.dailyDoneDate === "string" ? s.dailyDoneDate : null,
    };
}

/* Theme */

export type Theme = "dark" | "light";

export function loadTheme(): Theme {
    try {
        return localStorage.getItem(KEYS.theme) === "light" ? "light" : "dark";
    } catch {
        return "dark";
    }
}

export function saveTheme(theme: Theme): void {
    try {
        localStorage.setItem(KEYS.theme, theme);
    } catch {
        /* ignore */
    }
}