import type { CheckerAnswers, StepId } from "@/checker/types";

export type CheckerScreen = "intro" | "result" | StepId;

export interface PersistedCheckerState {
    answers: CheckerAnswers;
    screen: CheckerScreen;
    /** Visited question steps, for Back navigation. */
    history: StepId[];
}

const STORAGE_KEY = "fairgo.checker.v1";

const initialState: PersistedCheckerState = { answers: {}, screen: "intro", history: [] };

export function loadPersistedCheckerState(): PersistedCheckerState {
    if (typeof window === "undefined") return initialState;
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return initialState;
        const parsed = JSON.parse(raw) as Partial<PersistedCheckerState>;
        return {
            answers: parsed.answers ?? {},
            screen: parsed.screen ?? "intro",
            history: parsed.history ?? [],
        };
    } catch {
        return initialState;
    }
}

export function savePersistedCheckerState(state: PersistedCheckerState): void {
    if (typeof window === "undefined") return;
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
        /* storage may be unavailable (private mode), so fail silently */
    }
}

/** The persisted checker answers, for the documentation module's zero re-entry seeding. */
export function loadCheckerAnswers(): CheckerAnswers {
    return loadPersistedCheckerState().answers;
}

/** The persisted checker screen (intro, result, or an in-progress step). */
export function loadCheckerScreen(): CheckerScreen {
    return loadPersistedCheckerState().screen;
}

/** Remove the persisted checker state (used by the case module's right-to-erasure). */
export function clearCheckerStorage(): void {
    if (typeof window === "undefined") return;
    try {
        window.localStorage.removeItem(STORAGE_KEY);
    } catch {
        /* storage may be unavailable; nothing to clear */
    }
}
