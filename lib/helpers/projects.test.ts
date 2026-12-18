import assert from "node:assert/strict";
import { test } from "node:test";
import { parseTags, tagsText } from "./projects.ts";

test("tags survive the form round trip", () => {
    const tags = parseTags("UX, Design system,  Booking ,ux,, ");
    assert.deepEqual(tags.map((t) => t.name), ["UX", "Design system", "Booking"]);
    assert.deepEqual(tags.map((t) => t.id), ["ux", "design-system", "booking"]);
    assert.deepEqual(parseTags(tagsText(tags)), tags);
    assert.deepEqual(parseTags(""), []);
    assert.deepEqual(parseTags(null), []);
});
