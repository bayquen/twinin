import { describe, expect, it } from "vitest";
import { getInterestOptions } from "./interests";
import { MERCHANTS } from "@/lib/catalog/merchants.config";

describe("getInterestOptions", () => {
    it("hides the sandbox store outside sandbox mode, keeping MERCHANTS order", () => {
        expect(getInterestOptions({ sandbox: false }).map((o) => o.merchantId))
            .toEqual(["vivisports", "exoticsnacks", "wildone"]);
    });

    it("adds the sandbox store last in sandbox mode", () => {
        const opts = getInterestOptions({ sandbox: true });
        expect(opts.map((o) => o.merchantId)).toEqual(["vivisports", "exoticsnacks", "wildone", "sapiom-test"]);
        expect(opts.at(-1)?.sandboxOnly).toBe(true);
    });

    it("takes labels from MERCHANTS (no second copy)", () => {
        for (const o of getInterestOptions({ sandbox: true })) {
            expect(o.interestLabel).toBe(MERCHANTS.find((m) => m.id === o.merchantId)?.interestLabel);
        }
    });
});