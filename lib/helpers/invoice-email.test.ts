import assert from "node:assert/strict";
import { test } from "node:test";
import { composeInvoiceEmail, mailtoHref } from "./invoice-email.ts";

const base = {
    invoice: { code: "2405", currency: "GBP", total: 2400, balance: 2400, received: 0, due_date: "2026-12-30" },
    client: { name: "Maya Lindqvist", company: "Lumen Studio" },
    sender: { full_name: "Sam Rivera", company_name: "Rivera Design", payment_details: "Sort code 00-00-00\nAccount 12345678" },
    project: "Website redesign",
    link: "https://example.test/share/invoice/abc",
    locale: "en-GB",
    today: "2026-12-16",
};

test("a send names the amount, date, link and how to pay", () => {
    const { subject, body } = composeInvoiceEmail({ ...base, mode: "send" });
    assert.equal(subject, "Invoice INV-2405 from Rivera Design");
    assert.match(body, /^Hi Maya,/);
    assert.match(body, /INV-2405 for Website redesign: £2,400\.00, due 30 December 2026\./);
    assert.match(body, /https:\/\/example\.test\/share\/invoice\/abc/);
    assert.match(body, /How to pay:\nSort code 00-00-00/);
    assert.match(body, /Thank you,\nSam Rivera$/);
});

test("a chase asks for the balance and thanks for any part payment", () => {
    const invoice = { ...base.invoice, balance: 1400, received: 1000, due_date: "2026-12-01" };
    const { subject, body } = composeInvoiceEmail({ ...base, invoice, mode: "chase" });
    assert.equal(subject, "Reminder: invoice INV-2405 is overdue");
    assert.match(body, /£1,400\.00 is still owed on invoice INV-2405, which was due on 1 December 2026\. Thank you for the £1,000\.00 already paid\./);
});

test("a chase with nothing paid names the invoice and its amount", () => {
    const invoice = { ...base.invoice, due_date: "2026-12-01" };
    const { body } = composeInvoiceEmail({ ...base, invoice, mode: "chase" });
    assert.match(body, /invoice INV-2405 for £2,400\.00 was due on 1 December 2026\.\n/);
});

test("without a name, link or details it still reads", () => {
    const { body } = composeInvoiceEmail({ ...base, client: null, sender: { full_name: "Sam" }, link: null, project: null, mode: "send" });
    assert.equal(body, "Hi there,\n\nHere's invoice INV-2405: £2,400.00, due 30 December 2026.\n\nThank you,\nSam");
});

test("mailto keeps line breaks", () => {
    assert.equal(mailtoHref("a@b.test", "Hi", "one\ntwo"), "mailto:a@b.test?subject=Hi&body=one%0D%0Atwo");
});
