import { Container } from "@/components/ui/container";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <Container className="text-muted-foreground flex flex-col gap-2 text-sm sm:flex-row sm:items-center sm:justify-between">
        <p>Stay curious. See you next round.</p>
        <p>No accounts needed to play. Progress syncs when you sign up.</p>
      </Container>
    </footer>
  );
}
