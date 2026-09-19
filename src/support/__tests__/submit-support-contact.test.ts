import { afterEach, describe, expect, it, vi } from "vitest";
import { submitSupportContact, supportContactErrorMessage } from "@/support/submit-support-contact";

describe("submitSupportContact", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it("maps blocked honeypot responses to a direct-email fallback error", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn().mockResolvedValue(
                new Response(JSON.stringify({ ok: false, error: "submission_blocked" }), {
                    status: 400,
                    headers: { "Content-Type": "application/json" },
                }),
            ),
        );

        const result = await submitSupportContact({
            topic: "product",
            email: "user@example.com",
            message: "I need help.",
            company: "Acme Corp",
        });

        expect(result).toEqual({ ok: false, error: "blocked" });
        expect(result.ok ? "" : supportContactErrorMessage(result.error)).toContain("Email us directly");
    });
});
