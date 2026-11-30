"use client";

import { useCallback, useEffect, useState } from "react";
import { Trophy } from "lucide-react";

type Row = {
  rank: number;
  display_name: string | null;
  score: number;
  correct_count: number;
  question_count: number;
  is_self: boolean;
};

type Board = {
  date: string;
  closed: boolean;
  live: boolean;
  exists: boolean;
  voided: boolean;
  void_reason: string | null;
  rows: Row[];
  total: number;
  limit: number;
  offset: number;
  page: number;
  me: { rank: number; score: number; correct_count: number; question_count: number } | null;
};

/** The daily challenge runs on Indian time, so "today" is the IST date, not the browser's. */
function istToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

/** The last few challenge dates, newest first, counted back from IST today. */
function recentDates(count: number): string[] {
  const [year, month, day] = istToday().split("-").map(Number);
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1, day - index));
    return date.toISOString().slice(0, 10);
  });
}

const TROPHIES: Record<number, { className: string; label: string }> = {
  1: { className: "text-[#c9a227]", label: "Gold" },
  2: { className: "text-[#9aa3af]", label: "Silver" },
  3: { className: "text-[#b06a3b]", label: "Bronze" },
};

export function DailyLeaderboard() {
  const [dates] = useState(() => recentDates(8));
  const [date, setDate] = useState(() => istToday());
  const [page, setPage] = useState(1);
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const response = await fetch(`/api/daily/leaderboard?date=${date}&page=${page}`, {
      cache: "no-store",
    });
    if (!response.ok) {
      setError("Could not load that leaderboard.");
      return;
    }
    setBoard(await response.json());
  }, [date, page]);

  useEffect(() => {
    let cancelled = false;
    void fetch(`/api/daily/leaderboard?date=${date}&page=${page}`, { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("failed"))))
      .then((body: Board) => {
        if (!cancelled) setBoard(body);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load that leaderboard.");
      });
    return () => {
      cancelled = true;
    };
  }, [date, page]);

  const lastPage = board ? Math.max(1, Math.ceil(board.total / board.limit)) : 1;
  const isToday = date === istToday();

  return (
    <div className="max-w-2xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <label htmlFor="board-date" className="mb-1 block text-sm font-medium">
            Challenge date
          </label>
          <select
            id="board-date"
            className="border-border bg-surface h-10 rounded-[var(--radius-control)] border px-3 text-sm"
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              setPage(1);
            }}
          >
            {dates.map((value) => (
              <option key={value} value={value}>
                {value === istToday() ? `${value} (today)` : value}
              </option>
            ))}
          </select>
        </div>
        <p className="text-muted-foreground text-sm">
          {isToday
            ? "Standings update as players finish. Answers stay hidden until midnight IST."
            : "Final standings for that challenge."}
        </p>
      </div>

      {error ? (
        <p className="text-danger text-sm" role="alert">
          {error}
        </p>
      ) : null}

      {board && !board.exists ? (
        <p className="text-muted-foreground text-sm">No challenge was played on that date.</p>
      ) : null}

      {board?.voided ? (
        <p className="border-warning-border bg-warning-soft rounded-[var(--radius-card)] border px-4 py-3 text-sm">
          This challenge was voided{board.void_reason ? `: ${board.void_reason}` : ""}. Its results
          are kept but no longer ranked.
        </p>
      ) : null}

      {board?.me ? (
        <p className="border-border bg-surface rounded-[var(--radius-card)] border px-4 py-3 text-sm">
          Your position: <strong>#{board.me.rank}</strong> with {board.me.score} points (
          {board.me.correct_count}/{board.me.question_count} correct).
        </p>
      ) : null}

      {board && board.exists && board.rows.length > 0 ? (
        <>
          <div className="border-border bg-surface overflow-hidden rounded-[var(--radius-card)] border">
            <table className="w-full border-collapse text-sm">
              <caption className="sr-only">
                Daily leaderboard for {board.date}: rank, player and score
              </caption>
              <thead>
                <tr className="text-muted-foreground bg-surface-muted text-left text-xs tracking-wide uppercase">
                  <th scope="col" className="w-16 px-4 py-2.5 text-center font-medium">
                    Rank
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-medium">
                    Player
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">
                    Score
                  </th>
                </tr>
              </thead>
              <tbody>
                {board.rows.map((row, index) => {
                  const trophy = TROPHIES[row.rank];
                  return (
                    <tr
                      key={`${row.rank}-${index}`}
                      className={
                        row.is_self
                          ? "bg-primary-soft border-border border-t"
                          : "border-border border-t"
                      }
                    >
                      <td className="px-4 py-3 text-center tabular-nums">
                        <span className={trophy ? "font-semibold" : ""}>{row.rank}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-2">
                          {trophy ? (
                            <Trophy
                              className={`size-4 shrink-0 ${trophy.className}`}
                              aria-hidden="true"
                            />
                          ) : null}
                          <span className="font-medium">
                            {row.display_name ?? (
                              <span className="text-muted-foreground">Hidden player</span>
                            )}
                          </span>
                          {row.is_self ? (
                            <span className="text-muted-foreground text-xs">(you)</span>
                          ) : null}
                        </span>
                        <span className="text-muted-foreground mt-0.5 block text-xs">
                          {row.correct_count}/{row.question_count} correct
                        </span>
                        {trophy ? <span className="sr-only">{trophy.label} trophy</span> : null}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        {row.score}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {lastPage > 1 ? (
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1}
                className="border-border-strong bg-surface h-9 rounded-[var(--radius-control)] border px-3 text-sm disabled:opacity-50"
              >
                Previous
              </button>
              <p className="text-muted-foreground text-xs">
                Page {page} of {lastPage} · {board.total} ranked attempt
                {board.total === 1 ? "" : "s"}
              </p>
              <button
                type="button"
                onClick={() => setPage((current) => Math.min(lastPage, current + 1))}
                disabled={page >= lastPage}
                className="border-border-strong bg-surface h-9 rounded-[var(--radius-control)] border px-3 text-sm disabled:opacity-50"
              >
                Next
              </button>
            </div>
          ) : (
            <p className="text-muted-foreground text-xs">
              {board.total} ranked attempt{board.total === 1 ? "" : "s"}
              {isToday ? " so far today" : ""}.
            </p>
          )}
          <button type="button" onClick={() => void load()} className="sr-only">
            Refresh
          </button>
        </>
      ) : null}

      {board && board.exists && board.rows.length === 0 && !board.voided ? (
        <p className="text-muted-foreground text-sm">
          {isToday
            ? "Nobody has finished today's challenge yet. Finish it to take the top spot."
            : "Nobody finished that challenge."}
        </p>
      ) : null}
    </div>
  );
}
