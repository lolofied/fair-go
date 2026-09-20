import { clearCheckerStorage } from "@/checker/storage";
import type { CaseFile } from "@/case/types";

/**
 * Cases restored from backup or pulled from sync are authoritative replacements.
 * Stale checker answers from a prior case must not be merged into them on reload.
 */
export function prepareExternalCaseReplacement(next: CaseFile): CaseFile {
    clearCheckerStorage();
    return next;
}
