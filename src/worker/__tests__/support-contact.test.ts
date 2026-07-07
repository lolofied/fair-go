import { describe, expect, it } from "vitest";
import { handleSupportContactRequest } from "../../../worker/support-contact";

describe("handleSupportContactRequest", () => {
    it("does not report success when the honeypot field is populated", async () => {
        const response = await handleSupportContactRequest(
            new Request("https://fair-go.ai/api/support", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    topic: "product",
                    email: "user@example.com",
                    message: "I need help.",
                    company: "Acme Corp",
                }),
            }),
            { RESEND_API_KEY: "test-key" },
        );

        expect(response.status).toBe(400);
        await expect(response.json()).resolves.toEqual({ ok: false, error: "submission_blocked" });
    });
});
