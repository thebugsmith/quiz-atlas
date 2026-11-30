import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/ui/container";
import { ButtonLink } from "@/components/ui/button";
import { AccountShell } from "@/features/account/account-shell";

export const metadata: Metadata = {
  title: "Account",
  description: "Create an account or sign in to keep your quizzes.",
};

export default function AccountPage() {
  return (
    <Container>
      <header className="page-heading">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Account</h1>
        <p className="text-muted-foreground mt-1.5 max-w-prose text-[15px]">
          Guests can play everything. An account keeps the results, bookmarks and daily runs.
        </p>
      </header>
      <nav aria-label="Your quiz space" className="mb-6 flex flex-wrap gap-3">
        <ButtonLink href="/bookmarks" variant="secondary">
          Saved questions
        </ButtonLink>
        <ButtonLink href="/daily" variant="secondary">
          Daily challenge
        </ButtonLink>
        <ButtonLink href="/progress" variant="secondary">
          My progress
        </ButtonLink>
      </nav>
      <Suspense
        fallback={
          <p className="text-muted-foreground text-sm" role="status">
            Loading…
          </p>
        }
      >
        <AccountShell />
      </Suspense>
    </Container>
  );
}
