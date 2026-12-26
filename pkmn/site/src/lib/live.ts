import { apiUrl } from "@/lib/api";
import { FEED_STREAM } from "../../shared/feed";

const FIRST_WAIT_MS = 1_000;
const LONGEST_WAIT_MS = 30_000;

function waitAfter(failures: number): number {
  return Math.min(LONGEST_WAIT_MS, FIRST_WAIT_MS * 2 ** failures) * (0.75 + Math.random() / 2);
}

export function followStream(name: "mark" | "progress", refresh: () => Promise<boolean>): () => void {
  let source: EventSource | null = null;
  let stopped = false;
  let seen: string | null = null;
  let latest: string | null = null;
  let dropped = false;
  let asking = false;
  let failedOpens = 0;
  let failedAsks = 0;
  let reopening: ReturnType<typeof setTimeout> | undefined;
  let retrying: ReturnType<typeof setTimeout> | undefined;

  const ask = async () => {
    clearTimeout(retrying);
    if (stopped || asking || latest === seen) return;
    asking = true;
    const wanted = latest;
    const fresh = await refresh().catch(() => false);
    asking = false;
    if (stopped) return;
    if (!fresh) {
      retrying = setTimeout(() => void ask(), waitAfter(failedAsks++));
      return;
    }
    failedAsks = 0;
    seen = wanted;
    void ask();
  };

  const open = () => {
    const opened = new EventSource(apiUrl(FEED_STREAM), { withCredentials: true });
    source = opened;
    opened.addEventListener("open", () => {
      failedOpens = 0;
    });
    opened.addEventListener(name, (event: MessageEvent<string>) => {
      latest = event.data;
      if (seen === null && !dropped) seen = latest;
      void ask();
    });
    opened.addEventListener("error", () => {
      dropped = true;
      if (stopped || opened.readyState !== EventSource.CLOSED) return;
      clearTimeout(reopening);
      reopening = setTimeout(open, waitAfter(failedOpens++));
    });
  };

  open();
  return () => {
    stopped = true;
    clearTimeout(reopening);
    clearTimeout(retrying);
    source?.close();
  };
}
