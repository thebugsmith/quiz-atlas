"use client";
import { useCallback, useEffect, useState } from "react";
export type PublicTopic = {
  slug: string;
  name: string;
  description: string;
  iconKey: string;
  displayColor: string;
  available: number;
};
/** Loading, empty inventory and a failed connection are distinct user-facing states. */
export function useTopicCatalog() {
  const [topics, setTopics] = useState<PublicTopic[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const retry = useCallback(() => {
    setError(null);
    setTopics(null);
    setRevision((value) => value + 1);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/topics", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("unavailable");
        return response.json();
      })
      .then((body) => {
        if (!controller.signal.aborted) setTopics(body.topics ?? []);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("We couldn’t load the topics. Try that connection again.");
      });
    return () => controller.abort();
  }, [revision]);
  return { topics, error, retry };
}
export function useTopics() {
  return useTopicCatalog().topics;
}
