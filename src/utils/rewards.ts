import type { Difficulty } from "../data/Challenge";
import type { Completion } from "./storage";

export const POINTS: Record<Difficulty, number> = {
    easy: 10,
    medium: 25,
    hard: 50,
};

