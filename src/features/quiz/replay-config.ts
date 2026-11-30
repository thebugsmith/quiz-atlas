import type { CreateAttemptInput } from "./request-schemas";
/** Replaying retains the original rules, topic mix and practice source. Daily has its own route. */
export function replayConfig(attempt: {
  mode: string;
  question_count: number;
  config: {
    topics?: string[];
    difficulty?: string;
    count?: number;
    source?: "topics" | "bookmarks" | "missed";
    durationSeconds?: 30 | 60 | 120;
  };
}): Omit<CreateAttemptInput, "idempotencyKey"> {
  const mode =
    attempt.mode === "time_rush" || attempt.mode === "practice" || attempt.mode === "survival"
      ? attempt.mode
      : "classic";
  const difficulty = attempt.config.difficulty;
  return {
    mode,
    topics: attempt.config.topics ?? [],
    source: attempt.config.source ?? "topics",
    difficulty:
      difficulty === "easy" || difficulty === "medium" || difficulty === "hard"
        ? difficulty
        : "mixed",
    count: Math.max(1, Math.min(50, attempt.config.count ?? attempt.question_count)),
    ...(mode === "time_rush" ? { durationSeconds: attempt.config.durationSeconds ?? 60 } : {}),
  };
}
