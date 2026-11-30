import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { ProgressScreen } from "@/features/progress/progress-screen";

export const metadata: Metadata = {
  title: "Progress",
  description: "Your quizzes, accuracy by topic, streaks and achievements.",
};

export default function ProgressPage() {
  return (
    <Container>
      <header className="page-heading">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Look how far you’ve come.
        </h1>
        <p className="text-muted-foreground mt-1.5 max-w-prose text-[15px]">
          Built from the answers you submitted. Practice runs and revealed answers stay out of these
          numbers.
        </p>
      </header>
      <ProgressScreen />
    </Container>
  );
}
