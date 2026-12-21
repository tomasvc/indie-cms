import assert from "node:assert/strict";
import { test } from "node:test";
import { chaseState, expensesToRebill, milestonesToInvoice, timeToInvoice, upcomingDeadlines } from "./attention.ts";

const today = "2026-12-17";

test("a reminder is due when an overdue invoice was never chased, or not for a week", () => {
    assert.equal(chaseState({ last_reminded_at: null, reminder_count: 0 }, today).due, true);
    assert.equal(chaseState({ last_reminded_at: "2026-12-14T09:00:00Z", reminder_count: 1 }, today).due, false);
    assert.equal(chaseState({ last_reminded_at: "2026-12-10T09:00:00Z", reminder_count: 1 }, today).due, true);
});

test("reached milestones with an amount and no live invoice are to invoice, on fixed-fee projects", () => {
    const projects = [{ id: "p", billing_type: "fixed", status: "active" }, { id: "h", billing_type: "hourly", status: "active" }];
    const milestones = [
        { id: "a", project_id: "p", title: "Design", amount: 3000, due_date: "2026-12-01", reached_on: "2026-12-05" },
        { id: "b", project_id: "p", title: "Build", amount: 3000, due_date: "2026-12-20", reached_on: null },
        { id: "c", project_id: "p", title: "Launch", amount: 0, due_date: "2026-12-01", reached_on: "2026-12-02" },
        { id: "d", project_id: "p", title: "Billed", amount: 500, due_date: null, reached_on: "2026-12-01" },
        { id: "e", project_id: "h", title: "Hourly", amount: 500, due_date: null, reached_on: "2026-12-01" },
        { id: "f", project_id: "p", title: "Voided", amount: 700, due_date: null, reached_on: "2026-12-03" },
    ];
    const invoices = [
        { id: "i1", status: "sent" as const, milestone_id: "d" },
        { id: "i2", status: "void" as const, milestone_id: "f" },
    ];
    assert.deepEqual(milestonesToInvoice(milestones, invoices, projects).map((m) => m.id), ["f", "a"]);
});

test("expenses to rebill add up per project in its own currency", () => {
    const rows = expensesToRebill(
        [
            { project_id: "p", amount: 240, currency: "USD" },
            { project_id: "p", amount: 86.5, currency: "USD" },
            { project_id: "p", amount: 50, currency: "EUR" },
            { project_id: "x", amount: 10, currency: "USD" },
        ],
        [{ id: "p", currency: "USD", status: "active" }, { id: "x", currency: "USD", status: "archived" }],
    );
    assert.deepEqual(rows, [["p", { amount: 326.5, count: 2, currency: "USD" }]]);
});

test("deadlines mix open tasks and unreached milestones in the next 14 days, milestone first on a tie", () => {
    const list = upcomingDeadlines(
        [
            { id: "t1", title: "Wireframes", due_date: "2026-12-20", project_id: "p", status: "todo" },
            { id: "t2", title: "Done already", due_date: "2026-12-19", project_id: "p", status: "done" },
            { id: "t3", title: "Far away", due_date: "2027-02-01", project_id: "p", status: "todo" },
        ],
        [
            { id: "m1", title: "Design sign-off", due_date: "2026-12-20", project_id: "p", reached_on: null },
            { id: "m2", title: "Reached", due_date: "2026-12-18", project_id: "p", reached_on: "2026-12-16" },
        ],
        today,
    );
    assert.deepEqual(list.map((d) => d.id), ["m1", "t1"]);
});

test("time to invoice counts only hourly projects, in the project's currency, most first", () => {
    const projects = [
        { id: "h1", currency: "EUR", billing_type: "hourly" },
        { id: "h2", currency: "GBP", billing_type: "hourly" },
        { id: "f1", currency: "USD", billing_type: "fixed" },
    ];
    const entries = [
        { project_id: "h1", hours: 2, rate: 110 },
        { project_id: "h1", hours: "2", rate: "110" },
        { project_id: "h2", hours: 9.5, rate: 80 },
        { project_id: "f1", hours: 10, rate: 85 },
        { project_id: null, hours: 1, rate: 50 },
        { project_id: "h2", hours: 1, rate: null },
    ];
    assert.deepEqual(timeToInvoice(entries, projects), [
        ["h2", { hours: 10.5, amount: 760, currency: "GBP" }],
        ["h1", { hours: 4, amount: 440, currency: "EUR" }],
    ]);
});
