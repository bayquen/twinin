// Program: giftForm.ts
// Purpose: The one validation schema for the gift form. The browser uses it for
//          per-field messages, and the server runs the SAME schema again on submit.
//          Browser-safe: no "server-only" and no env reads.

import { z } from "zod";
import { getInterestOptions } from "./interests";

export const BUDGET_MIN_CENTS = 1_500;   // $15
export const BUDGET_MAX_CENTS = 20_000;  // $200

// 50 states + DC (spec: 2-letter US state code). Uppercase only; the UI offers these as a <select>.
export const US_STATE_CODES = [
    "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "DC", "FL", "GA", "HI", "ID", "IL", "IN", "IA", "KS",
    "KY", "LA", "ME", "MD", "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ", "NM", "NY", "NC",
    "ND", "OH", "OK", "OR", "PA", "RI", "SC", "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY",
] as const;

const BUDGET_MSG = `Budget must be from $${BUDGET_MIN_CENTS / 100} to $${BUDGET_MAX_CENTS / 100}.`;

// Trimmed, required, length-capped text field (names, street, city).
const requiredText = (max: number) =>
    z.string({ error: "Required." }).trim()
        .min(1, { error: "Required." })
        .max(max, { error: `Max ${max} characters.` });

// A factory, not a constant: valid merchant ids depend on sandbox mode (spec 2.2 and §4).
export function makeGiftFormSchema(opts: { sandbox: boolean }) {
    const allowedIds = new Set(getInterestOptions(opts).map((o) => o.merchantId));

    return z.object({
        // The "Choose an interest" placeholder ("") and "coming soon" option fail here because they're not in allowedIds.
        merchantId: z.string({ error: "Choose an interest." })
            .refine((id) => allowedIds.has(id), { error: "Choose an interest." }),
        // The schema-level `error` is the default for .int/.min/.max, so every budget failure shows the range.
        budgetCents: z.number({ error: BUDGET_MSG }).int().min(BUDGET_MIN_CENTS).max(BUDGET_MAX_CENTS),
        first_name: requiredText(50),
        last_name: requiredText(50),
        street_address: requiredText(100),
        address_locality: requiredText(50),
        address_region: z.enum(US_STATE_CODES, { error: "Choose a US state." }),
        postal_code: z.string({ error: "Required." }).trim()
            .regex(/^\d{5}(-\d{4})?$/, { error: "Use 12345 or 12345-6789." }),
        address_country: z.literal("US", { error: "Only US addresses are supported." }),
        contact: z.object({
            email: z.email({ error: "Enter a valid email." }).max(254, { error: "Max 254 characters." }),
            // 10 digits, or 11 starting with 1, with an optional leading "+".
            phone_number: z.string({ error: "Required." }).trim()
                .regex(/^\+?1?\d{10}$/, { error: "Use 10 digits, e.g. 5551234567 or +15551234567." }),
        }),
    });
}

export type GiftFormInput = z.infer<ReturnType<typeof makeGiftFormSchema>>;

// zod issues -> { "contact.email": "Enter a valid email." }. Keys match each input's `name`
// attribute, so the UI can show each message beside its field. The first message per field wins.
export function toFieldErrors(error: z.ZodError): Record<string, string> {
    const out: Record<string, string> = {};
    for (const issue of error.issues) out[issue.path.join(".")] ??= issue.message;
    return out;
}