export interface TrainingLog {
    id: string;
    date: string; 
    challenge: string;
    challengeId?: number;
    moodBefore: string;
    moodAfter: string;
    difficulty: number;
    takeaway?: string;
}