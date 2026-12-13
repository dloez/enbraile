import { useNavigate } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState } from "react";
import { listPage } from "@/components/page";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { feedReply, type FeedReply } from "../../shared/feed";
import { messages } from "../../shared/i18n";
import { seriesBannerList } from "../../shared/series";

const Feed = lazy(() => import("@/feed/feed").then((m) => ({ default: m.Feed })));

const t = messages({
  en: { failed: "Something went wrong" },
  es: { failed: "Algo ha fallado" },
});

export function HomePage() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [feed, setFeed] = useState<FeedReply | null>(null);

  useEffect(() => {
    const failed = (caught: unknown) => setError(caught instanceof Error ? caught.message : t.failed);
    api("/feed", feedReply).then((reply) => {
      if (reply.shown) return setFeed(reply);
      return api("/series", seriesBannerList).then((list) => {
        const running = list.find((s) => s.state === "running");
        if (running) void navigate({ to: "/series/$number", params: { number: String(running.number) }, replace: true });
        else void navigate({ to: "/series", replace: true });
      });
    }, failed).catch(failed);
  }, [navigate]);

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
