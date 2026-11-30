"use client";
import Link from "next/link";
import { Shuffle } from "lucide-react";
import { TopicIcon } from "./topic-icon";
import { useTopicCatalog } from "./use-topics";
import { Button } from "@/components/ui/button";
export function HomeTopicGrid() {
  const { topics, error, retry } = useTopicCatalog();
  return (
    <div>
      {error ? (
        <div
          className="border-border flex flex-wrap items-center gap-4 rounded-xl border p-5"
          role="alert"
        >
          <p className="text-muted-foreground text-sm">{error}</p>
          <Button variant="secondary" size="sm" onClick={retry}>
            Try again
          </Button>
        </div>
      ) : null}
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <li>
          <Link href="/play?mix=1" className="topic-tile mix">
            <span className="bg-primary text-primary-foreground inline-flex size-12 items-center justify-center rounded-xl">
              <Shuffle size={23} aria-hidden="true" />
            </span>
            <span>
              <strong>A bit of everything</strong>
              <small>Mix all topics. Surprise yourself.</small>
            </span>
          </Link>
        </li>
        {!topics && !error
          ? Array.from({ length: 5 }, (_, i) => (
              <li
                key={i}
                className="bg-surface-muted h-24 animate-pulse rounded-xl"
                aria-hidden="true"
              />
            ))
          : null}
        {(topics ?? []).slice(0, 5).map((topic) => (
          <li key={topic.slug}>
            <Link href={`/play?topics=${topic.slug}`} className="topic-tile">
              <TopicIcon topic={topic} className="size-12" />
              <span>
                <strong>{topic.name}</strong>
                <small>{topic.available.toLocaleString()} questions to explore</small>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {topics?.length === 0 ? (
        <p className="text-muted-foreground mt-4 text-sm">
          New topics will appear here when questions are ready.
        </p>
      ) : null}
    </div>
  );
}
