import { test } from "node:test";
import assert from "node:assert/strict";
import { exitDuration, releaseVelocity, track, type Sample } from "./gesture.ts";

test("release velocity averages the recent window", () => {
    const samples: Sample[] = [];
    for (let t = 0; t <= 200; t += 16) track(samples, t * 0.5, t);
    assert.ok(Math.abs(releaseVelocity(samples, 200) - 0.5) < 1e-9);
    assert.ok(samples[samples.length - 1].t - samples[0].t <= 100);
});

test("a finger that paused before lifting has no velocity", () => {
    const samples: Sample[] = [];
    track(samples, 0, 0);
    track(samples, 40, 16);
    assert.equal(releaseVelocity(samples, 16 + 80), 0);
});

test("one jittery sample doesn't dominate", () => {
    const samples: Sample[] = [];
    [0, 16, 32, 48, 64].forEach((t) => track(samples, t * 0.1, t));
    track(samples, 6.4 + 8, 70); // 8px jump in 6ms: 1.3 px/ms on its own
    assert.ok(releaseVelocity(samples, 70) < 0.25);
});

test("exit duration follows the finger and stays in bounds", () => {
    assert.equal(exitDuration(300, 2), 150);
    assert.equal(exitDuration(300, 0.1), 260);
    assert.equal(exitDuration(10, 3), 120);
});
