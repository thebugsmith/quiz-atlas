import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSetupQuery, parseSetupParams } from "../src/features/quiz/setup-params";
import { replayConfig } from "../src/features/quiz/replay-config";
import { createAttemptSchema } from "../src/features/quiz/request-schemas";
import { resumableAttempts, type OpenAttempt } from "../src/features/quiz/resume-policy";

test("shared setup restores Survival and every topic selection", () => {
  const original = {
    topics: ["history", "science"],
    difficulty: "hard" as const,
    count: 20,
    mode: "survival" as const,
    source: "topics" as const,
  };
  const parsed = parseSetupParams(
    Object.fromEntries(new URLSearchParams(buildSetupQuery(original))),
  );
  assert.equal(parsed.mode, "survival");
  assert.deepEqual(parsed.topics, original.topics);
  assert.equal(parsed.count, 20);
  assert.equal(parsed.difficulty, "hard");
  assert.deepEqual(parsed.problems, []);
});
test("a shared Time Rush retains the chosen deadline duration", () => {
  for (const durationSeconds of [30, 60, 120] as const) {
    const query = buildSetupQuery({
      topics: [],
      difficulty: "mixed",
      count: 10,
      mode: "time-rush",
      durationSeconds,
    });
    assert.equal(
      parseSetupParams(Object.fromEntries(new URLSearchParams(query))).durationSeconds,
      durationSeconds,
    );
  }
  assert.ok(parseSetupParams({ duration: "90" }).problems.length > 0);
});
test("replay retains the rules and produces a valid API request for every quiz mode", () => {
  for (const mode of ["classic", "time_rush", "practice", "survival"]) {
    const config = replayConfig({
      mode,
      question_count: 50,
      config: { topics: [], difficulty: "hard", count: 20, source: "missed", durationSeconds: 30 },
    });
    assert.equal(config.mode, mode);
    assert.deepEqual(config.topics, []);
    assert.equal(config.count, 20);
    assert.equal(config.difficulty, "hard");
    if (mode === "practice") assert.equal(config.source, "missed");
    if (mode === "time_rush") assert.equal(config.durationSeconds, 30);
    assert.ok(
      createAttemptSchema.safeParse({ ...config, idempotencyKey: "retry-unchanged-key" }).success,
    );
  }
});
test("replay does not invent History as the topic for legacy mixed attempts", () => {
  assert.deepEqual(replayConfig({ mode: "classic", question_count: 10, config: {} }).topics, []);
});
test("resume excludes expired, finished and daily attempts without extending timers", () => {
  const now = Date.parse("2026-11-30T10:00:00Z");
  const base: OpenAttempt = {
    id: "open",
    mode: "classic",
    status: "active",
    created_at: "2026-11-29T10:00:00Z",
    expires_at: null,
    question_count: 10,
    correct_count: 2,
    wrong_count: 1,
    skipped_count: 0,
  };
  const attempts = [
    base,
    { ...base, id: "expired-clock", expires_at: "2026-11-30T09:59:00Z" },
    { ...base, id: "expired-ready", status: "ready" },
    { ...base, id: "complete", status: "completed" },
    { ...base, id: "daily", mode: "daily" },
    { ...base, id: "new", status: "ready", created_at: "2026-11-30T09:30:00Z" },
  ];
  assert.deepEqual(
    resumableAttempts(attempts, now).map((a) => a.id),
    ["open", "new"],
  );
});
