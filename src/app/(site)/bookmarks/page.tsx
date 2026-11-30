import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { BookmarksList } from "@/features/quiz/bookmarks-list";

export const metadata: Metadata = {
  title: "Bookmarks",
  description: "Questions you saved while playing.",
};

export default function BookmarksPage() {
  return (
    <Container>
      <header className="page-heading">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Keep the good questions.
        </h1>
        <p className="text-muted-foreground mt-1.5 max-w-prose text-[15px]">
          Your collection of “I want to come back to that.” Turn it into a practice round whenever
          you like.
        </p>
      </header>
      <BookmarksList />
    </Container>
  );
}
