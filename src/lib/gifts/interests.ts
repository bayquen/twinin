// Program: interests.ts
// Purpose: Builds the interest dropdown options from MERCHANTS, so the page and the
//          validator never hardcode merchants separately. Browser-safe: no "server-only" and no
//          env reads. The caller passes `sandbox` in.

import { MERCHANTS } from "@/lib/catalog/merchants.config";

export type InterestOption = { merchantId: string; interestLabel: string; sandboxOnly: boolean };

export function getInterestOptions(opts: { sandbox: boolean }): InterestOption[] {
    return MERCHANTS
        .filter((m) => opts.sandbox || !m.sandboxOnly)
        .map((m) => ({ merchantId: m.id, interestLabel: m.interestLabel, sandboxOnly: m.sandboxOnly ?? false }));
}