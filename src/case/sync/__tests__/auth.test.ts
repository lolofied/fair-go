import type { KdfParams } from "@/case/crypto/types";
import { changeSyncPassphrase } from "@/case/sync/auth";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockState = vi.hoisted(() => {
    const previousProfile = {
        kdf_salt: "\\x0102",
        kdf_params: { algorithm: "argon2id", opsLimit: 2, memLimit: 1024 } as KdfParams,
        wrapped_dek_passphrase: "\\x0304",
        wrapped_dek_passphrase_nonce: "\\x0506",
    };

    const state = {
        authUpdateResults: [] as Array<{ error: Error | null }>,
        profileUpdateResults: [] as Array<{ error: Error | null }>,
        updatePayloads: [] as Array<Record<string, unknown>>,
        previousProfile,
    };

    const supabaseClient = {
        auth: {
            getUser: vi.fn(async () => ({ data: { user: { id: "user-1", email: "case@example.com" } } })),
            signOut: vi.fn(),
            updateUser: vi.fn(async () => state.authUpdateResults.shift() ?? { error: null }),
        },
        from: vi.fn(() => ({
            select: vi.fn(() => ({
                eq: vi.fn(() => ({
                    single: vi.fn(async () => ({ data: previousProfile, error: null })),
                })),
            })),
            update: vi.fn((payload: Record<string, unknown>) => {
                state.updatePayloads.push(payload);
                return {
                    eq: vi.fn(async () => state.profileUpdateResults.shift() ?? { error: null }),
                };
            }),
            upsert: vi.fn(async () => ({ error: null })),
        })),
    };

    return { state, supabaseClient };
});

vi.mock("@/case/sync/client", () => ({
    getSupabaseClient: () => mockState.supabaseClient,
}));

vi.mock("@/case/sync/session", () => ({
    clearSyncSession: vi.fn(),
    getSyncDek: vi.fn(() => new Uint8Array([9, 9, 9])),
    setSyncSession: vi.fn(),
}));

vi.mock("@/case/crypto", () => ({
    authHashToSupabasePassword: vi.fn((hash: Uint8Array) => `password-${Array.from(hash).join("-")}`),
    createSignupBundle: vi.fn(),
    deriveMasterKey: vi.fn(),
    deriveSubkeys: vi.fn(),
    rewrapForNewPassphrase: vi.fn(async () => ({
        authHash: new Uint8Array([7, 8, 9]),
        dek: new Uint8Array([9, 9, 9]),
        kdfParams: { algorithm: "argon2id", opsLimit: 3, memLimit: 2048 },
        salt: new Uint8Array([10, 11]),
        wrappedDekPassphrase: {
            ciphertext: new Uint8Array([12, 13]),
            nonce: new Uint8Array([14, 15]),
        },
    })),
    unlockWithPassphrase: vi.fn(async () => ({ dek: new Uint8Array([9, 9, 9]) })),
    unlockWithRecoveryKey: vi.fn(),
}));

describe("changeSyncPassphrase", () => {
    beforeEach(() => {
        mockState.state.authUpdateResults = [];
        mockState.state.profileUpdateResults = [];
        mockState.state.updatePayloads = [];
        vi.clearAllMocks();
    });

    it("restores the previous profile crypto fields when the auth password update fails", async () => {
        mockState.state.profileUpdateResults = [{ error: null }, { error: null }];
        mockState.state.authUpdateResults = [{ error: new Error("auth unavailable") }];

        await expect(
            changeSyncPassphrase("case@example.com", "current-passphrase", "new-passphrase"),
        ).rejects.toThrow("auth unavailable");

        expect(mockState.state.updatePayloads).toHaveLength(2);
        expect(mockState.state.updatePayloads[0]).toMatchObject({
            kdf_salt: "\\x0a0b",
            wrapped_dek_passphrase: "\\x0c0d",
            wrapped_dek_passphrase_nonce: "\\x0e0f",
        });
        expect(mockState.state.updatePayloads[1]).toEqual(mockState.state.previousProfile);
        expect(mockState.supabaseClient.auth.updateUser).toHaveBeenCalledTimes(1);
    });
});
