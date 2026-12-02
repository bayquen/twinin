// Program: formInput.ts
// Purpose: Turns the form's flat FormData into the nested shape the gift schema expects, and the
//          budget box's whole dollars into integer cents. Pure and browser-safe.

// "25" -> 2500. Anything that isn't whole dollars (empty, "25.50", "abc", "-5") -> NaN,
// which the schema rejects with its budget-range message.
export function dollarsToCents(raw: string): number {
    const trimmed = raw.trim();
    if (!/^\d+$/.test(trimmed)) return Number.NaN;
    return Number(trimmed) * 100;
}

// Reads only the fields the schema knows; anything else in the form is ignored.
export function formDataToInput(fd: FormData) {
    const get = (key: string) => String(fd.get(key) ?? "");
    return {
        merchantId: get("merchantId"),
        budgetCents: dollarsToCents(get("budgetDollars")),
        first_name: get("first_name"),
        last_name: get("last_name"),
        street_address: get("street_address"),
        address_locality: get("address_locality"),
        address_region: get("address_region"),
        postal_code: get("postal_code"),
        address_country: get("address_country"),
        contact: { email: get("contact.email"), phone_number: get("contact.phone_number") },
    };
}