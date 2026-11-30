export type OpenAttempt = {
  id: string;
  mode: string;
  status: string;
  created_at: string;
  expires_at: string | null;
  question_count: number;
  correct_count: number;
  wrong_count: number;
  skipped_count: number;
};
/** Mirrors ready-attempt expiry and active deadlines without extending either. */
export function resumableAttempts(attempts: OpenAttempt[], now: number) {
  return attempts.filter(
    (attempt) =>
      attempt.mode !== "daily" &&
      (attempt.status === "ready"
        ? Date.parse(attempt.created_at) > now - 3_600_000
        : attempt.status === "active" &&
          (!attempt.expires_at || Date.parse(attempt.expires_at) > now)),
  );
}
