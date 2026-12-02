// Program: page.tsx (route "/")
// Purpose: Main form page (spec 3.1). A static server component: the warning and footer are in the
//          server-rendered HTML, and only the form runs in the browser.

import type { Metadata } from "next";
import GiftForm from "@/components/GiftForm";

export const metadata: Metadata = { title: "Twinin" };

// Shown under the headline and again in the footer (spec 3.1 items 3 and 5).
const SAFETY_WARNING =
    "Never enter credit card details here. Cards are entered only on Sapiom's secure page. " +
    "Do not enter passwords or other sensitive information.";

function SafetyWarning() {
    return <p className="rounded border border-amber-400 bg-amber-50 p-3 text-sm">{SAFETY_WARNING}</p>;
}

export default function Page() {
    // Read when the page is built, so it stays static (spec: "needs no data at request time").
    // Changing APP_MODE means restarting dev or rebuilding.
    const sandbox = process.env.APP_MODE === "sandbox";

    return (
        <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 py-8">
            <header className="flex flex-col gap-2">
                <h1 className="text-3xl font-bold">Twinin</h1>
                {/* Font size grows with the screen width, and nowrap keeps the headline on one line from 320 px up. */}
                <p className="whitespace-nowrap text-[length:clamp(0.7rem,3.6vw,1.25rem)] font-medium">
                    Don&apos;t overthink it. Your bestie deserves a gift
                </p>
            </header>

            <SafetyWarning />
            <GiftForm sandbox={sandbox} />

            {process.env.NODE_ENV !== "production" && (
                <form method="post" action="/api/dev/pen">
                    <button className="rounded border border-dashed px-4 py-2 text-sm">
                        Dev only: Buy Sapiom pen (sandbox)
                    </button>
                </form>
            )}

            <footer className="flex flex-col gap-3 border-t pt-4 text-sm text-gray-600">
                <p>
                    Twinin gives no financial advice. Items are sold by third-party shops, not by Twinin.
                    Payment is handled by Sapiom.
                </p>
                {/* TODO (after working MVP, spec open question 2): Terms and Privacy links. */}
                <SafetyWarning />
            </footer>
        </main>
    );
}