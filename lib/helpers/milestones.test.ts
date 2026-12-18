import assert from "node:assert/strict";
import { test } from "node:test";
import { feeInvoiceLine, feeLeftToInvoice, feeSchedule, milestoneInvoice, milestoneState, nextMilestone, readSchedule, sortMilestones, weightedDone } from "./milestones.ts";

const TODAY = "2026-12-16";
const m = (id: string, due_date: string | null, extra: Record<string, unknown> = {}) => ({
    id,
    title: `Milestone ${id}`,
    due_date,
    reached_on: null as string | null,
    position: 0,
    created_at: `2026-01-0${id.length}T00:00:00Z`,
    amount: null as number | null,
    ...extra,
});

test("a milestone's state comes from its invoice first, then reached, then its date", () => {
    assert.equal(milestoneState(m("a", "2026-12-01"), { status: "paid" }, TODAY), "paid");
    assert.equal(milestoneState(m("a", "2026-12-01"), { status: "sent" }, TODAY), "invoiced");
    assert.equal(milestoneState(m("a", "2026-12-01", { reached_on: "2026-12-02" }), null, TODAY), "reached");
    assert.equal(milestoneState(m("a", "2026-12-15"), null, TODAY), "overdue");
    assert.equal(milestoneState(m("a", "2026-12-23"), null, TODAY), "due_soon");
    assert.equal(milestoneState(m("a", "2026-12-24"), null, TODAY), "upcoming");
    assert.equal(milestoneState(m("a", null), null, TODAY), "upcoming");
});

test("a void invoice no longer bills its milestone", () => {
    const invoices = [{ id: "i1", status: "void", milestone_id: "a" }, { id: "i2", status: "sent", milestone_id: "b" }] as const;
    assert.equal(milestoneInvoice("a", invoices), null);
    assert.equal(milestoneInvoice("b", invoices)?.id, "i2");
});

test("milestones sort by date, undated last", () => {
    const sorted = sortMilestones([m("c", null), m("b", "2027-02-01"), m("a", "2027-01-01")]);
    assert.deepEqual(sorted.map((x) => x.id), ["a", "b", "c"]);
});

test("the next milestone skips reached and invoiced ones", () => {
    const list = [m("a", "2026-11-01", { reached_on: "2026-11-01" }), m("bb", "2026-12-01"), m("ccc", "2027-01-01")];
    assert.equal(nextMilestone(list, [{ id: "i", status: "sent", milestone_id: "bb" }], TODAY)?.id, "ccc");
    assert.equal(nextMilestone(list, [], TODAY)?.id, "bb");
});

test("the fee schedule shows what's left to place, and over-scheduling", () => {
    assert.deepEqual(feeSchedule(10000, [{ amount: 4000 }, { amount: null }, { amount: 2500.5 }]), { scheduled: 6500.5, unscheduled: 3499.5 });
    assert.deepEqual(feeSchedule(5000, [{ amount: 6000 }]), { scheduled: 6000, unscheduled: -1000 });
});

test("fee left to invoice takes off invoices and write-offs, never below zero", () => {
    assert.equal(feeLeftToInvoice(54500, 22100), 32400);
    assert.equal(feeLeftToInvoice(54500, 22100, 32400), 0);
    assert.equal(feeLeftToInvoice(1000, 1200), 0);
});

test("weighted progress counts unestimated tasks as the average estimate", () => {
    assert.equal(weightedDone([]), null);
    // No estimates: every task weighs the same
    assert.equal(weightedDone([{ status: "done" }, { status: "todo" }, { status: "todo" }, { status: "todo" }]), 25);
    // A 2h task done against a 30h one open: little done
    assert.equal(weightedDone([{ status: "done", estimated_hours: 2 }, { status: "todo", estimated_hours: 30 }]), 6);
    // The unestimated task weighs the average (16h)
    assert.equal(weightedDone([{ status: "done", estimated_hours: 2 }, { status: "todo", estimated_hours: 30 }, { status: "done" }]), 38);
});

const base = { today: TODAY, start: "2026-12-01", due: "2027-03-01", completed: false, progress: 50, invoices: [] };

test("without milestones the project's work is compared with its time", () => {
    assert.deepEqual(readSchedule({ ...base, milestones: [], tasks: [] }).verdict, { label: "On track", tone: "ok" });
    assert.deepEqual(readSchedule({ ...base, progress: 0, start: "2026-06-01", milestones: [], tasks: [] }).verdict, { label: "Behind schedule", tone: "late" });
    assert.deepEqual(readSchedule({ ...base, due: "2026-12-10", milestones: [], tasks: [] }).verdict, { label: "6 days past due", tone: "late" });
    assert.deepEqual(readSchedule({ ...base, completed: true, milestones: [], tasks: [] }).verdict, { label: "Completed", tone: "ok" });
});

test("an overdue milestone puts the project at risk even when overall progress looks fine", () => {
    const read = readSchedule({ ...base, progress: 90, milestones: [m("a", "2026-12-10")], tasks: [{ status: "todo", milestone_id: "a" }] });
    assert.deepEqual(read.verdict, { label: "Milestone overdue", tone: "late" });
    assert.equal(read.next?.milestone.id, "a");
    assert.equal(read.next?.openTasks, 1);
});

test("the next milestone's pace decides, over its own window", () => {
    // Window Dec 1 → Dec 21: 75% gone. Its one big task is open, the small one done: behind
    const tasks = [
        { status: "done", milestone_id: "a", estimated_hours: 2 },
        { status: "todo", milestone_id: "a", estimated_hours: 20 },
        { status: "done", milestone_id: null, estimated_hours: 40 },
    ] as const;
    const read = readSchedule({ ...base, progress: 70, milestones: [m("a", "2026-12-21")], tasks });
    assert.deepEqual(read.verdict, { label: "At risk", tone: "late" });
    assert.equal(read.next?.workDone, 9);
    assert.equal(Math.round(read.next?.timeUsed ?? 0), 75);
});

test("a milestone's window opens at the milestone before it", () => {
    const milestones = [m("a", "2026-12-14", { reached_on: "2026-12-14" }), m("bb", "2026-12-24")];
    const read = readSchedule({ ...base, milestones, tasks: [{ status: "done", milestone_id: "bb" }, { status: "todo", milestone_id: "bb" }] });
    // Dec 14 → Dec 24, two days in: 20% gone, half the work done
    assert.equal(Math.round(read.next?.timeUsed ?? 0), 20);
    assert.deepEqual(read.verdict, { label: "On track", tone: "ok" });
});

test("a next milestone without tasks falls back to the project's pace", () => {
    const read = readSchedule({ ...base, progress: 0, start: "2026-06-01", milestones: [m("a", "2027-01-20")], tasks: [] });
    assert.deepEqual(read.verdict, { label: "Behind schedule", tone: "late" });
    assert.equal(read.next?.workDone, null);
});

test("fee lines read well to the client and say what they bill", () => {
    const ctx = { fee: 12000, left: 7200, currency: "EUR", locale: "en" };
    assert.deepEqual(feeInvoiceLine({ kind: "percent", percent: 40 }, ctx), {
        lineItem: { description: "40% of the agreed fee of €12,000", quantity: 1, unit: "flat", unitPrice: 4800 },
        summary: "Billing 40% of the fee.",
    });
    assert.equal(feeInvoiceLine({ kind: "final" }, ctx)?.lineItem.description, "Balance of the agreed fee of €12,000");
    assert.equal(feeInvoiceLine({ kind: "final" }, ctx)?.lineItem.unitPrice, 7200);
    assert.equal(feeInvoiceLine({ kind: "amount", amount: 1500.5 }, ctx)?.summary, "Billing €1,500.50 of the fee.");
    assert.equal(feeInvoiceLine({ kind: "milestone", title: "Design sign-off", amount: 4000 }, ctx)?.lineItem.description, "Design sign-off");
    assert.equal(feeInvoiceLine({ kind: "final" }, { ...ctx, left: 0 }), null);
});
