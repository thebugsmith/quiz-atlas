"use client";
import { useEffect, useState } from "react";
import { useGuestSession } from "@/features/auth/guest-session";
import { ButtonLink } from "@/components/ui/button";
import { BookmarkCheck } from "lucide-react";
import type { OpenAttempt } from "./resume-policy";
export function ResumeCard() {
  const session = useGuestSession();
  const [attempt, setAttempt] = useState<OpenAttempt | null>(null);
  useEffect(() => {
    if (session.status !== "ready") return;
    const controller = new AbortController();
    fetch("/api/attempts", { signal: controller.signal, cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((body) => {
        if (!controller.signal.aborted) setAttempt(body?.attempts?.[0] ?? null);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [session]);
  if (!attempt || session.status !== "ready") return null;
  return (
    <aside
      className="border-primary/30 bg-primary-soft flex flex-wrap items-center gap-4 rounded-xl border p-5"
      aria-label="Unfinished quiz"
    >
      <BookmarkCheck className="text-primary" aria-hidden="true" />
      <div className="flex-1">
        <p className="font-semibold">Your next question is waiting.</p>
        <p className="text-muted-foreground text-sm capitalize">
          {attempt.mode.replace("_", " ")} ·{" "}
          {attempt.correct_count + attempt.wrong_count + attempt.skipped_count} of{" "}
          {attempt.question_count} answered
        </p>
      </div>
      <ButtonLink href={`/quiz/${attempt.id}`} size="sm">
        Resume quiz
      </ButtonLink>
    </aside>
  );
}
