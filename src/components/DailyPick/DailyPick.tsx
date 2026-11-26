import type { Challenge } from "../../data/Challenge";
import "./DailyPick.css";

export type DailyPickState = "available" | "active" | "done";

interface DailyPickProps {
    challenge: Challenge | null;
    state: DailyPickState;
    onStart: () => void;
}

const LABELS: Record<DailyPickState, string> = {
    available: "Today's pick",
    active: "Today's pick · in progress",
    done: " ✓ Today's pick · done",
};

function DailyPick({ challenge, state, onStart }: DailyPickProps)  {
    if (!challenge) return null;

    return (
        <section className={`dp dp-${state}`} aria-label="Today's pick">
            <div className="dp-text">
                <p className="dp-label">{LABELS[state]}</p>
                <p className="dp-challenge">{challenge.text}</p>
            </div>

            {state === "available" && (
                <button type="button" className="dp-btn" onClick={onStart}>
                    Do this one
                </button>
            )}
        </section>
    )
}

export default DailyPick;