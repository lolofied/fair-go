interface EraseCaseDataOptions {
    isSyncSignedIn: boolean;
    signOutSync: () => Promise<void>;
    eraseEverything: () => Promise<void>;
}

/**
 * Clear any unlocked sync session before local deletion so a newly seeded case
 * cannot be auto-synced over the user's existing remote case.
 */
export async function eraseCaseDataFromDevice({
    isSyncSignedIn,
    signOutSync,
    eraseEverything,
}: EraseCaseDataOptions): Promise<void> {
    if (isSyncSignedIn) {
        await signOutSync();
    }

    await eraseEverything();
}
