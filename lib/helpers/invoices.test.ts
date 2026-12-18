import assert from "node:assert/strict";
import { test } from "node:test";
import {
    feeTally,
    DEFAULT_PAYMENT_TERMS_DAYS,
    DEFAULT_REVERSE_CHARGE_NOTE,
    amountReceived,
    invoiceBalance,
    invoiceTaxDefaults,
    isPartPaid,
    paymentTermsDays,
    receivedBetween,
} from "./invoices.ts";

test("the balance is what's left after payments, and nothing on paid or void invoices", () => {
    assert.equal(invoiceBalance({ status: "sent", total: 1000, amount_paid: 400 }), 600);
    assert.equal(invoiceBalance({ status: "sent", total: 1000, amount_paid: 0 }), 1000);
    assert.equal(invoiceBalance({ status: "paid", total: 1000, amount_paid: 1000 }), 0);
    assert.equal(invoiceBalance({ status: "void", total: 1000, amount_paid: 0 }), 0);
    assert.equal(invoiceBalance({ status: "sent", total: 100.1, amount_paid: 33.37 }), 66.73);
});

test("part paid means sent with some money in", () => {
    assert.equal(isPartPaid({ status: "sent", total: 1000, amount_paid: 1 }), true);
    assert.equal(isPartPaid({ status: "sent", total: 1000, amount_paid: 0 }), false);
    assert.equal(isPartPaid({ status: "paid", total: 1000, amount_paid: 1000 }), false);
});

test("a paid row without amount_paid was paid in full", () => {
    assert.equal(amountReceived({ status: "paid", total: 500 }), 500);
    assert.equal(amountReceived({ status: "sent", total: 500 }), 0);
});

test("money received is dated by each payment", () => {
    const invoices = [
        { status: "sent" as const, total: 1000, amount_paid: 700, payments: [{ amount: 400, paid_on: "2026-11-20" }, { amount: 300, paid_on: "2026-12-03" }] },
        { status: "paid" as const, total: 200, amount_paid: 200, paid_date: "2026-12-10" },
        { status: "void" as const, total: 900, amount_paid: 0, payments: [] },
    ];
    const december = receivedBetween(invoices, "2026-12-01", "2026-12-31");
    assert.deepEqual(december.map((p) => p.amount), [300, 200]);
    assert.deepEqual(receivedBetween(invoices, "2026-11-01", "2026-11-30").map((p) => p.amount), [400]);
});

test("payment terms come from the client, then Settings, then the default", () => {
    assert.equal(paymentTermsDays({ payment_terms_days: 14 }, { payment_terms_days: 45 }), 14);
    assert.equal(paymentTermsDays({ payment_terms_days: null }, { payment_terms_days: 45 }), 45);
    assert.equal(paymentTermsDays(null, null), DEFAULT_PAYMENT_TERMS_DAYS);
    assert.equal(paymentTermsDays({ payment_terms_days: 0 }, null), 0);
});

test("tax defaults follow the client's treatment", () => {
    const profile = { tax_label: "VAT", tax_rate: 20, reverse_charge_note: null };
    assert.deepEqual(invoiceTaxDefaults({ tax_treatment: "standard" }, profile), { label: "VAT", rate: 20, note: "" });
    assert.deepEqual(invoiceTaxDefaults({ tax_treatment: "reverse_charge" }, profile), { label: "VAT", rate: 0, note: DEFAULT_REVERSE_CHARGE_NOTE });
    assert.deepEqual(invoiceTaxDefaults({ tax_treatment: "exempt" }, profile), { label: "VAT", rate: 0, note: "" });
    assert.deepEqual(invoiceTaxDefaults({ tax_treatment: "standard" }, null), { label: "Tax", rate: 0, note: "" });
});

test("feeTally keeps drafts apart from what's invoiced, and other currencies out", () => {
    const invoices = [
        { status: "sent" as const, currency: "USD", total: 2970, tax_amount: 270 },
        { status: "paid" as const, currency: "USD", total: 1000, tax_amount: 0 },
        { status: "draft" as const, currency: "USD", total: 1500, tax_amount: 0 },
        { status: "void" as const, currency: "USD", total: 5000, tax_amount: 0 },
        { status: "sent" as const, currency: "EUR", total: 900, tax_amount: 0 },
    ];
    assert.deepEqual(feeTally({ value: 8500, currency: "USD", written_off: 500 }, invoices), {
        fee: 8500, invoiced: 3700, drafted: 1500, left: 4300, undrafted: 2800,
    });
    // Expenses an invoice rebills aren't fee: an expenses-only draft leaves the fee untouched
    const withExpenses = [
        { id: "a", status: "sent" as const, currency: "USD", total: 2240, tax_amount: 0 },
        { id: "b", status: "draft" as const, currency: "USD", total: 240, tax_amount: 0 },
    ];
    assert.deepEqual(feeTally({ value: 9800, currency: "USD" }, withExpenses, { a: 240, b: 240 }), {
        fee: 9800, invoiced: 2000, drafted: 0, left: 7800, undrafted: 7800,
    });
    // A draft bigger than what's left never goes negative
    assert.equal(feeTally({ value: 1000, currency: "USD" }, [{ status: "draft", total: 1500 }]).undrafted, 0);
});
