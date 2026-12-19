import { lazy, Suspense, useEffect, useState } from "react";
import { listPage } from "@/components/page";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { feedReply, type FeedReply } from "../../shared/feed";
import { messages } from "../../shared/i18n";

const Feed = lazy(() => import("@/feed/feed").then((m) => ({ default: m.Feed })));

const t = messages({
  en: { failed: "Something went wrong" },
  es: { failed: "Algo ha fallado" },
});

export function HomePage() {
  const [error, setError] = useState<string | null>(null);
  const [feed, setFeed] = useState<FeedReply | null>(null);

  useEffect(() => {
    api("/feed", feedReply).then(setFeed, (caught: unknown) => setError(caught instanceof Error ? caught.message : t.failed));
  }, []);

  return (
    <main className={cn(listPage, "items-center py-5.5 sm:py-9")}>
      {error && (
        <p role="alert" className="m-0 text-destructive">
          {error}
        </p>
      )}
      {feed && (
        <Suspense>
          <Feed initial={feed} />
        </Suspense>
      )}
    </main>
  );
}
