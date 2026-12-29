import { useEffect, useRef, useState, type FormEvent } from 'react';
import { TrainingLog } from '../../types/TrainingLog.ts';
import { dateKey } from "../../utils/storage"; 
import "./TrainingLogModal.css";

const MOODS = [
    { emoji: "😔", label: "Low" },
    { emoji: "😑", label: "Flat" },
    { emoji: "🫠", label: "Good" },
    { emoji: "🦾", label: "Strong" },
] as const;

const LEVELS = [1, 2, 3, 4, 5] as const;

type Mood = (typeof MOODS)[number]["emoji"];
type Level = (typeof LEVELS)[number];

interface TrainingLogModalProps {
    challengeTitle: string;
    challengeId: number | null;
    onClose: () => void;
    onSave: (log: TrainingLog) => void;
}

interface MoodPickerProps {
    legend: string;
    value: Mood | null;
    onChange: (mood: Mood) => void;
}

function MoodPicker({ legend, value, onChange }: MoodPickerProps) {
    return (
        <fieldset className="log-field">
            <legend>{legend}</legend>
            <div className="mood-row">
                {MOODS.map((m) => (
                    <button
                        key={m.emoji}
                        type="button"
                        className={`mood-btn${value === m.emoji ? " active" : ""}`}
                        aria-pressed={value === m.emoji}
                        aria-label={m.label}
                        title={m.label}
                        onClick={() => onChange(m.emoji)}
                    >
                        {m.emoji}
                    </button>
                ))}
            </div>
        </fieldset>
    )
}

function TrainingLogModal({ challengeTitle, onClose, onSave }: TrainingLogModalProps) {
    const [moodBefore, setMoodBefore] = useState<Mood | null>(null);
    const [moodAfter, setMoodAfter] = useState<Mood | null>(null);
    const [difficulty, setDifficulty] = useState<Level | null>(null);
    const [takeaway, setTakeaway] = useState("");

    const dialogRef = useRef<HTMLDivElement>(null);

    // Keep the latest onClose in a ref so the effect below runs once. Otherwise every parent
    // re-render (e.g. the toast dissapearing) would re-run it and pull focus out of the input.
    const onCloseRef = useRef(onClose);
    useEffect(() => {
        onCloseRef.current = onClose;
    })

    // Focus the dialog, close on Escape, and stop the page behind from scrolling.
    useEffect(() => {
        dialogRef.current?.focus();

        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onCloseRef.current();
        };
        document.addEventListener("keydown", onKey);

        const previousOverFlow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = previousOverFlow;
        };
    }, []);

    const canSave = moodBefore !== null && moodAfter !== null && difficulty !== null;

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!moodBefore || !moodAfter || !difficulty) return;

        const log: TrainingLog = {
            id: crypto.randomUUID(),
            date: dateKey(), // local date; toISOString() is UTC and can be "tomorrow" in the evening
            challenge: challengeTitle,
            moodBefore,
            moodAfter,
            difficulty,
            takeaway: takeaway.trim(),
        };

        onSave(log);
        onClose();
    };

    return (
        <div 
            className="log-overlay"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}    
        >
            <div
                className="log-modal"
                role="dialog"
                aria-model="true"
                aria-labelledby="log-title"
                tabIndex={-1}
                ref={dialogRef}
            >
                <form onSubmit={handleSubmit}>
                    <h2 id="log-title" className="log-title">Log your training</h2>
                    <p className="challenge-name">{challengeTitle}</p>

                    <MoodPicker legend="Mood before" value={moodBefore} onChange={setMoodBefore} />
                    <MoodPicker legend="Mood after" value={moodAfter} onChange={setMoodAfter} />

                    <fieldset className="log-field">
                        <legend>Difficulty</legend>
                        <div className="difficulty-row">
                            {LEVELS.map((level) => (
                                <button
                                    key={level}
                                    type="button"
                                    className={`difficultt-dot${difficulty !== null && difficulty >= level ? " filled" : ""}`}
                                    aria-label={`Difficulty ${level} of ${LEVELS.length}`}
                                    aria-pressed={difficulty === level}
                                    onClick={() => setDifficulty(level)}
                                />
                            ))}
                        </div>
                    </fieldset>
                    
                    <div className="log-field">
                        <label htmlFor="log-takeaway" className="log-label">Takeaway</label>
                        <input
                            id="log-takeaway"
                            className="log-input"
                            type="text"
                            maxLength={120}
                            placeholder="One thing you noticed today..."
                            value={takeaway}
                            onChange={(e) => setTakeaway(e.target.value)}
                        />
                    </div>

                    {!canSave && (
                        <p className="log-hint">Choose a mood before, a mood after and difficulty to save.</p>
                    )}

                    <div className="log-actions">
                        <button type="button" onClick={onClose} className="cancel-btn">
                            Skip
                        </button>
                        <button type="submit" className="save-btn" disabled={!canSave}>
                            Save log
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default TrainingLogModal;