import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/ui/container";
import { DailyLeaderboard } from "@/features/daily/leaderboard";

// The board depends on the current IST day, so it is rendered per request.
export const instant = false;

export const metadata: Metadata = {
  title: "Daily leaderboard",
  description: "Today's standings for the daily challenge, with a gold, silver and bronze place.",
};

export default function DailyLeaderboardPage() {
  return (
    <Container width="narrow">
      <header className="page-heading">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Daily leaderboard</h1>
        <p className="text-muted-foreground mt-1.5 max-w-prose text-[15px]">
          Equal scores share a rank. Abandoned, expired and voided attempts are not listed, and
          other modes never enter this board.
        </p>
      </header>
      <Suspense
        fallback={
          <p className="text-muted-foreground text-sm" role="status">
            Loading the board…
          </p>
        }
      >
        <DailyLeaderboard />
      </Suspense>
    </Container>
  );
}
