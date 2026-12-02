import { describe, expect, it } from "vitest";
import { dollarsToCents, formDataToInput } from "./formInput";
import { makeGiftFormSchema } from "./giftForm";

describe("dollarsToCents", () => {
    it.each([["25", 2500], [" 15 ", 1500], ["200", 20000]])("%j -> %j", (raw, cents) => {
        expect(dollarsToCents(raw)).toBe(cents);
    });
    it.each(["", "25.50", "abc", "-5", "1e3"])("%j -> NaN", (raw) => {
        expect(dollarsToCents(raw)).toBeNaN();
    });
});

describe("formDataToInput", () => {
    const fd = () => {
        const f = new FormData();
        const values: Record<string, string> = {
            merchantId: "wildone", budgetDollars: "40",
            first_name: "Ada", last_name: "Lovelace", street_address: "1 Main St",
            address_locality: "Austin", address_region: "TX", postal_code: "78701", address_country: "US",
            "contact.email": "ada@example.com", "contact.phone_number": "5551234567",
            card_number: "4242424242424242",   // must never pass through
        };
        for (const [k, v] of Object.entries(values)) f.set(k, v);
        return f;
    };

    it("builds the nested shape and passes the schema", () => {
        const input = formDataToInput(fd());
        expect(input.budgetCents).toBe(4000);
        expect(input.contact).toEqual({ email: "ada@example.com", phone_number: "5551234567" });
        expect(makeGiftFormSchema({ sandbox: false }).safeParse(input).success).toBe(true);
    });

    it("ignores fields the schema doesn't know", () => {
        expect(formDataToInput(fd())).not.toHaveProperty("card_number");
    });

    it("turns missing fields into empty strings (so the schema says 'Required.')", () => {
        expect(formDataToInput(new FormData()).first_name).toBe("");
    });
});