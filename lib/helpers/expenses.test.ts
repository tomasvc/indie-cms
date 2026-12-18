import assert from "node:assert/strict";
import { test } from "node:test";
import { expenseTally, expensesToLineItems, feeMargin, rebilledByInvoice, unbilledExpenses } from "./expenses.ts";

const expenses = [
    { amount: 120, currency: "USD", rebillable: false, invoice_id: null },
    { amount: 80.5, currency: "USD", rebillable: true, invoice_id: null },
    { amount: 40, currency: "USD", rebillable: true, invoice_id: "inv-1" },
    { amount: 300, currency: "EUR", rebillable: true, invoice_id: null },
];

test("expenseTally splits own costs, what's left to rebill and what's rebilled, in one currency", () => {
    assert.deepEqual(expenseTally(expenses, "USD"), { total: 240.5, own: 120, toRebill: 80.5, rebilled: 40, otherCurrency: 1 });
});

test("unbilledExpenses keeps rebillable expenses not on an invoice, in the invoice's currency", () => {
    assert.deepEqual(unbilledExpenses(expenses, "USD").map((e) => e.amount), [80.5]);
    assert.deepEqual(unbilledExpenses(expenses, "EUR").map((e) => e.amount), [300]);
});

test("expensesToLineItems bills each expense at cost, oldest first, with its date", () => {
    const lines = expensesToLineItems([
        { description: "Courier", amount: 25, spent_on: "2026-12-12" },
        { description: "Stock photos", amount: 80.5, spent_on: "2026-12-03" },
    ]);
    assert.deepEqual(lines, [
        { description: "Stock photos (Dec 3, 2026)", quantity: 1, unit: "flat", unitPrice: 80.5 },
        { description: "Courier (Dec 12, 2026)", quantity: 1, unit: "flat", unitPrice: 25 },
    ]);
});

test("feeMargin takes time and own expenses off the fee, and can go negative", () => {
    assert.deepEqual(feeMargin(8500, 1190, 120), { costs: 1310, margin: 7190 });
    assert.deepEqual(feeMargin(1000, 1500, 0), { costs: 1500, margin: -500 });
});

test("rebilledByInvoice adds up the expenses on each invoice", () => {
    assert.deepEqual(rebilledByInvoice([
        { invoice_id: "a", amount: 240 },
        { invoice_id: "a", amount: 86.5 },
        { invoice_id: "b", amount: 10.1 },
        { invoice_id: null, amount: 999 },
    ]), { a: 326.5, b: 10.1 });
});
