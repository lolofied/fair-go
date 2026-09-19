import "fake-indexeddb/auto";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { buildBackupPayload, decryptPayload, encryptPayload, encryptPayloadV1Legacy, restoreBackup } from "@/case/backup";
import { emptyCaseFile } from "@/case/seed";
import { getAllFiles, loadCaseFile, purgeAll, putFile, replaceCaseData } from "@/case/storage";
import type { BackupPayload } from "@/case/backup";
import type { CaseFile } from "@/case/types";

const ts = "2026-07-13T00:00:00.000Z";

function withDocument(fileRef: string, fileName = `${fileRef}.txt`): CaseFile {
    return {
        ...emptyCaseFile(),
        documents: [
            {
                id: `doc-${fileRef}`,
                title: fileName,
                docType: "other",
                fileRef,
                fileName,
                mimeType: "text/plain",
                size: 5,
                linkedEventIds: [],
                createdAt: ts,
            },
        ],
        meta: {
            createdAt: ts,
            updatedAt: ts,
            schemaVersion: 1,
            seededFromChecker: false,
        },
    };
}

function backupFile(text: string) {
    return {
        name: "evidence.txt",
        type: "text/plain",
        dataB64: btoa(text),
    };
}

beforeAll(() => {
    Object.defineProperty(globalThis, "window", { value: globalThis, configurable: true });
});

beforeEach(async () => {
    await purgeAll();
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

    it("exports only files referenced by the current case", async () => {
        await putFile("active-ref", new Blob(["active"], { type: "text/plain" }));
        await putFile("orphan-ref", new Blob(["orphan"], { type: "text/plain" }));

        const payload = await buildBackupPayload(withDocument("active-ref"));

        expect(Object.keys(payload.files)).toEqual(["active-ref"]);
    });

    it("replaces existing stored files when restoring a backup", async () => {
        await replaceCaseData(withDocument("old-ref"), {
            "old-ref": new Blob(["old"], { type: "text/plain" }),
            "stale-ref": new Blob(["stale"], { type: "text/plain" }),
        });

        const restoredCase = withDocument("new-ref", "new.txt");
        const payload: BackupPayload = {
            caseFile: restoredCase,
            files: {
                "new-ref": backupFile("new"),
                "legacy-orphan-ref": backupFile("legacy orphan"),
            },
        };

        await restoreBackup(payload);

        expect(await loadCaseFile()).toEqual(restoredCase);
        expect(Object.keys(await getAllFiles()).sort()).toEqual(["new-ref"]);
    });

    it("does not replace local data when a backup is missing a referenced file", async () => {
        const existingCase = withDocument("old-ref");
        await replaceCaseData(existingCase, {
            "old-ref": new Blob(["old"], { type: "text/plain" }),
        });

        await expect(
            restoreBackup({
                caseFile: withDocument("missing-ref", "missing.txt"),
                files: {},
            }),
        ).rejects.toThrow(/missing its stored file/i);

        expect(await loadCaseFile()).toEqual(existingCase);
        expect(Object.keys(await getAllFiles())).toEqual(["old-ref"]);
    });
});
