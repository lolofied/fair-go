import { beforeEach, describe, expect, it, vi } from "vitest";
import { emptyCaseFile } from "@/case/seed";
import { decryptPayload, encryptPayload, encryptPayloadV1Legacy, restoreBackupToDevice } from "@/case/backup";
import { saveCaseFile } from "@/case/storage";

vi.mock("@/case/storage", () => ({
    getAllFiles: vi.fn(async () => ({})),
    putFile: vi.fn(async () => undefined),
    saveCaseFile: vi.fn(async () => undefined),
}));

beforeEach(() => {
    vi.clearAllMocks();
});

describe("encrypted backup round-trip", () => {
    it("decrypts v2 backups with the right passphrase", async () => {
        const payload = { hello: "world", events: [{ id: "e1", n: 42 }] };
        const envelope = await encryptPayload(payload, "correct horse battery staple");

        expect(envelope.format).toBe("fairgo-case-backup");
        expect(envelope.version).toBe(2);
        expect(envelope.cipherB64).not.toContain("world");

        const restored = await decryptPayload<typeof payload>(envelope, "correct horse battery staple");
        expect(restored).toEqual(payload);
    });

    it("still imports v1 backups", async () => {
        const payload = { legacy: true };
        const envelope = await encryptPayloadV1Legacy(payload, "legacy-passphrase");
        const restored = await decryptPayload<typeof payload>(envelope, "legacy-passphrase");
        expect(restored).toEqual(payload);
    });

    it("fails with a clear error on the wrong passphrase", async () => {
        const envelope = await encryptPayload({ secret: true }, "right-passphrase");
        await expect(decryptPayload(envelope, "wrong-passphrase")).rejects.toThrow(/could not decrypt/i);
    });

    it("leaves encrypted sync before restoring local backup data", async () => {
        const calls: string[] = [];
        const caseFile = emptyCaseFile();
        const signOutOfSync = vi.fn(async () => {
            calls.push("sign-out");
        });
        vi.mocked(saveCaseFile).mockImplementation(async () => {
            calls.push("save");
        });

        await restoreBackupToDevice({ caseFile, files: {} }, { signOutOfSync });

        expect(signOutOfSync).toHaveBeenCalledTimes(1);
        expect(saveCaseFile).toHaveBeenCalledWith(caseFile);
        expect(calls).toEqual(["sign-out", "save"]);
    });
});
