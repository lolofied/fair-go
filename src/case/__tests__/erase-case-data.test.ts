import { describe, expect, it, vi } from "vitest";
import { eraseCaseDataFromDevice } from "@/case/erase-case-data";

describe("eraseCaseDataFromDevice", () => {
    it("signs out of sync before erasing local case data", async () => {
        const calls: string[] = [];
        const signOutSync = vi.fn(async () => {
            calls.push("sign-out");
        });
        const eraseEverything = vi.fn(async () => {
            calls.push("erase");
        });

        await eraseCaseDataFromDevice({
            isSyncSignedIn: true,
            signOutSync,
            eraseEverything,
        });

        expect(signOutSync).toHaveBeenCalledOnce();
        expect(eraseEverything).toHaveBeenCalledOnce();
        expect(calls).toEqual(["sign-out", "erase"]);
    });

    it("erases local case data without signing out when sync is not signed in", async () => {
        const signOutSync = vi.fn();
        const eraseEverything = vi.fn(async () => undefined);

        await eraseCaseDataFromDevice({
            isSyncSignedIn: false,
            signOutSync,
            eraseEverything,
        });

        expect(signOutSync).not.toHaveBeenCalled();
        expect(eraseEverything).toHaveBeenCalledOnce();
    });
});
