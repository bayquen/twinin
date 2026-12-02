import { describe, expect, it } from "vitest";
import { makeGiftFormSchema, toFieldErrors } from "./giftForm";

const valid = {
    merchantId: "vivisports",
    budgetCents: 2500,
    first_name: "Ada", last_name: "Lovelace",
    street_address: "1 Main St", address_locality: "Austin",
    address_region: "TX", postal_code: "78701", address_country: "US",
    contact: { email: "ada@example.com", phone_number: "5551234567" },
};

// Field-error map for `valid` with `patch` applied; {} means it passed.
function errorsFor(patch: Record<string, unknown>, sandbox = false) {
    const r = makeGiftFormSchema({ sandbox }).safeParse({ ...valid, ...patch });
    return r.success ? {} : toFieldErrors(r.error);
}
const contact = (c: Partial<typeof valid.contact>) => ({ contact: { ...valid.contact, ...c } });

describe("gift form schema", () => {
    it("accepts valid input and trims text", () => {
        const r = makeGiftFormSchema({ sandbox: false }).parse({ ...valid, first_name: "  Ada  " });
        expect(r.first_name).toBe("Ada");
    });

    it("drops unknown keys, so card data can never get through", () => {
        const r = makeGiftFormSchema({ sandbox: false }).parse({ ...valid, card_number: "4242424242424242" });
        expect(r).not.toHaveProperty("card_number");
    });

    it.each(["", "custom", "nope"])("rejects merchantId %j", (merchantId) => {
        expect(errorsFor({ merchantId })).toHaveProperty("merchantId");
    });

    it("accepts sapiom-test only in sandbox", () => {
        expect(errorsFor({ merchantId: "sapiom-test" }, false)).toHaveProperty("merchantId");
        expect(errorsFor({ merchantId: "sapiom-test" }, true)).toEqual({});
    });

    it.each([1499, 20001, 2500.5, "2500"])("rejects budget %j with the range message", (budgetCents) => {
        expect(errorsFor({ budgetCents }).budgetCents).toBe("Budget must be from $15 to $200.");
    });
    it.each([1500, 20000])("accepts boundary budget %j", (budgetCents) => {
        expect(errorsFor({ budgetCents })).toEqual({});
    });

    it("enforces required + length on text fields", () => {
        expect(errorsFor({ first_name: "   " }).first_name).toBe("Required.");
        expect(errorsFor({ last_name: "a".repeat(51) })).toHaveProperty("last_name");
        expect(errorsFor({ street_address: "a".repeat(101) })).toHaveProperty("street_address");
        expect(errorsFor({ street_address: "a".repeat(100) })).toEqual({});
    });

    it.each(["ZZ", "tx", "PR"])("rejects region %j", (address_region) => {
        expect(errorsFor({ address_region })).toHaveProperty("address_region");
    });

    it.each(["12345", "12345-6789"])("accepts postal %j", (postal_code) => {
        expect(errorsFor({ postal_code })).toEqual({});
    });
    it.each(["1234", "123456", "12345-678", "ABCDE"])("rejects postal %j", (postal_code) => {
        expect(errorsFor({ postal_code })).toHaveProperty("postal_code");
    });

    it("rejects non-US country", () => {
        expect(errorsFor({ address_country: "CA" })).toHaveProperty("address_country");
    });

    it("validates email", () => {
        expect(errorsFor(contact({ email: "nope" }))).toHaveProperty("contact.email");
        expect(errorsFor(contact({ email: `${"a".repeat(243)}@example.com` }))).toHaveProperty("contact.email"); // 255 chars
    });

    it.each(["5551234567", "+15551234567", "15551234567"])("accepts phone %j", (phone_number) => {
        expect(errorsFor(contact({ phone_number }))).toEqual({});
    });
    it.each(["555-123-4567", "555123456", "25551234567", "+1555123456x"])("rejects phone %j", (phone_number) => {
        expect(errorsFor(contact({ phone_number }))).toHaveProperty("contact.phone_number");
    });
});