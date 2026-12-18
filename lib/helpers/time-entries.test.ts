import assert from "node:assert/strict";
import { test } from "node:test";
import { billsTime, defaultTimeRate, timeEntriesToLineItems } from "./time-entries.ts";

test("only hourly projects bill their time", () => {
    assert.equal(billsTime({ billing_type: "hourly" }), true);
    assert.equal(billsTime({ billing_type: "fixed" }), false);
    assert.equal(billsTime(null), false);
});

test("the default rate never crosses currencies", () => {
    const usd = { currency: "USD", hourly_rate: 85 };
    assert.equal(defaultTimeRate({ currency: "GBP", hourly_rate: 70 }, usd), 70);
    assert.equal(defaultTimeRate({ currency: "USD", hourly_rate: null }, usd), 85);
    assert.equal(defaultTimeRate({ currency: "GBP", hourly_rate: null }, usd), null);
    assert.equal(defaultTimeRate({ currency: "GBP", hourly_rate: 0 }, usd), null);
    assert.equal(defaultTimeRate({ currency: "USD" }, { currency: "USD", hourly_rate: 0 }), null);
});

test("time lines name the day in the invoice's language", () => {
    const [line] = timeEntriesToLineItems([{ description: "Readout deck", hours: 4.5, rate: 85, entry_date: "2026-12-16" }], "en-GB");
    assert.equal(line.description, "Readout deck (16 Dec 2026)");
    assert.equal(line.quantity, 4.5);
});
