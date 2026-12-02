"use client";
// Program: GiftForm.tsx
// Purpose: The gift form. Uses the shared schema to check each field when the
//          visitor leaves it, update it live after that, and check everything again on submit.
//          Sending to the server is added in Bucket 6.

import { useMemo, useState, type FocusEvent, type FormEvent, type InputHTMLAttributes, type ReactNode } from "react";
import { BUDGET_MAX_CENTS, BUDGET_MIN_CENTS, makeGiftFormSchema, toFieldErrors, US_STATE_CODES } from "@/lib/gifts/giftForm";
import { getInterestOptions } from "@/lib/gifts/interests";
import { formDataToInput } from "@/lib/gifts/formInput";

// Tailwind has no `aria-invalid:` shortcut, so the bracket form styles invalid fields.
const INPUT = "w-full rounded border border-gray-400 px-3 py-2 aria-[invalid=true]:border-red-700";

// Label + input + error message, stacked. `field` is the schema path and doubles as the input id.
function Field({ field, label, error, children }: { field: string; label: string; error?: string; children: ReactNode }) {
    return (
        <div className="flex flex-col gap-1">
            <label htmlFor={field} className="font-medium">{label}</label>
            {children}
            {error && <p id={`${field}-error`} className="text-sm text-red-700">{error}</p>}
        </div>
    );
}

export default function GiftForm({ sandbox }: { sandbox: boolean }) {
    const options = useMemo(() => getInterestOptions({ sandbox }), [sandbox]);
    const schema = useMemo(() => makeGiftFormSchema({ sandbox }), [sandbox]);

    const [errors, setErrors] = useState<Record<string, string>>({});
    const [touched, setTouched] = useState<Set<string>>(() => new Set());
    const [submitted, setSubmitted] = useState(false);
    const [notice, setNotice] = useState<string | null>(null);

    // Checks every field against the current values. Errors are stored for all fields;
    // errorFor() decides which ones are shown.
    function check(form: HTMLFormElement) {
        const result = schema.safeParse(formDataToInput(new FormData(form)));
        const next = result.success ? {} : toFieldErrors(result.error);
        setErrors(next);
        return { ok: result.success, next };
    }

    // Shows a message only after the visitor has left the field or tried to submit, so they aren't nagged mid-typing.
    const errorFor = (field: string) => (submitted || touched.has(field) ? errors[field] : undefined);

    // Ties an input to its error message for screen readers (spec 7).
    const a11y = (field: string) => ({
        id: field,
        "aria-invalid": errorFor(field) ? true : undefined,
        "aria-describedby": errorFor(field) ? `${field}-error` : undefined,
    });

    // One labelled text input whose name and id are the schema path (DRY for the 8 text fields).
    const textField = (field: string, label: string, extra: InputHTMLAttributes<HTMLInputElement>) => (
        <Field field={field} label={label} error={errorFor(field)}>
            <input name={field} type="text" className={INPUT} {...extra} {...a11y(field)} />
        </Field>
    );

    function handleBlur(e: FocusEvent<HTMLFormElement>) {
        const field = (e.target as HTMLElement).id;
        if (!field) return;                       // e.g. the submit button
        setTouched((prev) => new Set(prev).add(field));
        check(e.currentTarget);
    }

    function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setSubmitted(true);
        setNotice(null);
        const { ok, next } = check(e.currentTarget);
        if (!ok) {
            document.getElementById(Object.keys(next)[0])?.focus();   // first problem, in form order
            return;
        }
        // Bucket 6 replaces this with the POST to /api/gifts. Never log the form: it holds PII (spec 6).
        setNotice("Form looks good. Sending it is wired up in a later bucket.");
    }

    return (
        <form noValidate onSubmit={handleSubmit} onBlur={handleBlur} onChange={(e) => check(e.currentTarget)}
              className="flex flex-col gap-4">
            <Field field="merchantId" label="Interest" error={errorFor("merchantId")}>
                <select name="merchantId" defaultValue="" className={INPUT} {...a11y("merchantId")}>
                    <option value="">Choose an interest</option>
                    {options.map((o) => <option key={o.merchantId} value={o.merchantId}>{o.interestLabel}</option>)}
                    <option disabled>Custom interests coming soon</option>
                </select>
            </Field>

            <Field field="budgetCents" label={`Budget in whole dollars ($${BUDGET_MIN_CENTS / 100}–$${BUDGET_MAX_CENTS / 100})`}
                   error={errorFor("budgetCents")}>
                {/* name differs from id: the box holds dollars, but errors come back keyed by budgetCents. */}
                <input name="budgetDollars" type="text" inputMode="numeric" autoComplete="off" className={INPUT}
                       {...a11y("budgetCents")} />
            </Field>

            <fieldset className="flex flex-col gap-4">
                <legend className="mb-2 font-semibold">Ship to</legend>
                {textField("first_name", "First name", { autoComplete: "given-name", maxLength: 50 })}
                {textField("last_name", "Last name", { autoComplete: "family-name", maxLength: 50 })}
                {textField("street_address", "Street address", { autoComplete: "address-line1", maxLength: 100 })}
                {textField("address_locality", "City", { autoComplete: "address-level2", maxLength: 50 })}
                <Field field="address_region" label="State" error={errorFor("address_region")}>
                    <select name="address_region" defaultValue="" autoComplete="address-level1" className={INPUT}
                            {...a11y("address_region")}>
                        <option value="">Choose a state</option>
                        {US_STATE_CODES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                </Field>
                {textField("postal_code", "ZIP code", { autoComplete: "postal-code", maxLength: 10 })}
                <Field field="address_country" label="Country" error={errorFor("address_country")}>
                    <select name="address_country" defaultValue="US" autoComplete="country" className={INPUT}
                            {...a11y("address_country")}>
                        <option value="US">United States</option>
                    </select>
                </Field>
            </fieldset>

            <fieldset className="flex flex-col gap-4">
                <legend className="mb-2 font-semibold">Your contact info (for order updates)</legend>
                {textField("contact.email", "Email", { type: "email", autoComplete: "email", maxLength: 254 })}
                {textField("contact.phone_number", "Phone", { type: "tel", autoComplete: "tel", maxLength: 12 })}
            </fieldset>

            <button type="submit" className="rounded bg-black px-4 py-2 font-semibold text-white disabled:opacity-50">
                Find Gift
            </button>
            {/* Always in the DOM so screen readers announce changes (aria-live). */}
            <p role="status" className="text-sm">{notice}</p>
        </form>
    );
}