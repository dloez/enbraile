import type { CSSProperties, ReactNode } from "react";
import { readPage } from "@/components/page";
import { PixelIcon } from "@/components/pixel-icon";
import { cn } from "@/lib/utils";

export type BandId = "enforced" | "yours" | "game";

const ICONS = { enforced: "lock", yours: "flag", game: "monitor" } as const;

export const bandStyle = (id: BandId) => ({ "--band": `var(--band-${id})` }) as CSSProperties;

export const bandInk = "text-[color:var(--band,var(--primary))]";

export function Band({ id, title, aside, children }: { id: BandId; title: string; aside?: string; children: ReactNode }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      style={bandStyle(id)}
      className="scroll-mt-0 border-t-3 border-(--band) bg-[color-mix(in_srgb,var(--band)_9%,var(--background))] pt-6 pb-9 sm:pt-8 sm:pb-12"
    >
      <div className={cn(readPage, "gap-4 sm:gap-5")}>
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
          <span className="grid size-11 flex-none place-items-center rounded-xl border-3 border-(--band) bg-ink text-(--band) sm:size-12">
            <PixelIcon name={ICONS[id]} className="size-6" />
          </span>
          <h2 id={`${id}-title`} className="m-0 font-heading text-[2.125rem] leading-none font-normal sm:text-[2.75rem]">
            {title}
          </h2>
          {aside && <span className="font-heading text-xl text-muted-foreground">{aside}</span>}
        </div>
        {children}
      </div>
    </section>
  );
}
