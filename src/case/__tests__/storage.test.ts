import { afterEach, describe, expect, it, vi } from "vitest";
import { purgeAll } from "@/case/storage";

function mockDeleteDatabase() {
    const request: Partial<IDBOpenDBRequest> = {};
    const indexedDB = {
        deleteDatabase: vi.fn(() => request as IDBOpenDBRequest),
    } as unknown as IDBFactory;

    vi.stubGlobal("window", { indexedDB });
    vi.stubGlobal("indexedDB", indexedDB);

    return request;
}

describe("case storage erasure", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("resolves when IndexedDB deletion succeeds", async () => {
        const request = mockDeleteDatabase();

        const purged = purgeAll();
        (request.onsuccess as ((event: Event) => void) | null)?.({} as Event);

        await expect(purged).resolves.toBeUndefined();
    });

    it("rejects when IndexedDB deletion is blocked by another tab", async () => {
        const request = mockDeleteDatabase();

        const purged = purgeAll();
        (request.onblocked as ((event: IDBVersionChangeEvent) => void) | null)?.({} as IDBVersionChangeEvent);

        await expect(purged).rejects.toThrow(/another tab or window/i);
    });
});
