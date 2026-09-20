import { afterEach, describe, expect, it, vi } from "vitest";
import { loadCheckerAnswers } from "@/checker/storage";
import { prepareExternalCaseReplacement } from "@/case/case-replacement";
import { emptyCaseFile } from "@/case/seed";

const CHECKER_STORAGE_KEY = "fairgo.checker.v1";

function createMemoryStorage(): Storage {
    const data = new Map<string, string>();

    return {
        get length() {
            return data.size;
        },
        clear: () => data.clear(),
        getItem: (key: string) => data.get(key) ?? null,
        key: (index: number) => Array.from(data.keys())[index] ?? null,
        removeItem: (key: string) => data.delete(key),
        setItem: (key: string, value: string) => data.set(key, value),
    } as Storage;
}

describe("prepareExternalCaseReplacement", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("clears stale checker answers before accepting a backup or sync case replacement", () => {
        const localStorage = createMemoryStorage();
        vi.stubGlobal("window", { localStorage });

        localStorage.setItem(
            CHECKER_STORAGE_KEY,
            JSON.stringify({
                answers: { name: "Alex Worker", role: "Old case role" },
                screen: "result",
                history: [],
            }),
        );
        expect(loadCheckerAnswers()).toMatchObject({ name: "Alex Worker" });

        const restored = emptyCaseFile();
        const replacement = prepareExternalCaseReplacement(restored);

        expect(replacement).toBe(restored);
        expect(loadCheckerAnswers()).toEqual({});
    });
});
