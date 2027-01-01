import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { joinedOn } from "@/lib/admin-format";
import { lang, messages } from "../../shared/i18n";
import { Z_CHANGELOG } from "../../shared/z-changelog";

const t = messages({
  en: { title: "What's new", version: (n: number) => `Version ${n}`, current: "Current" },
  es: { title: "Novedades", version: (n: number) => `Versión ${n}`, current: "Actual" },
});

export function Changelog({ version, open, onOpenChange }: { version: number; open: boolean; onOpenChange: (open: boolean) => void }) {
  const shown = Z_CHANGELOG.filter((entry) => entry.version <= version);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="flex max-h-[90svh] flex-col gap-4 border-3 bg-card px-0 pt-5.5 pb-0 text-base ring-0 sm:max-w-[min(60rem,calc(100%-3rem))] max-sm:top-auto max-sm:bottom-0 max-sm:max-w-full max-sm:translate-y-0 max-sm:rounded-b-none max-sm:border-b-0"
      >
        <DialogTitle className="m-0 px-6 font-heading text-4xl leading-[0.9] font-normal">{t.title}</DialogTitle>
        <ol className="m-0 flex min-h-0 flex-1 list-none flex-col gap-2.5 overflow-y-auto px-6 pb-6 [scrollbar-color:var(--cell-hi)_transparent] [scrollbar-width:thin]">
          {shown.map((entry) => (
            <li key={entry.version} className="flex flex-col gap-2 rounded-xl border-2 border-cell bg-box px-3.5 py-3">
              <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h3 className="m-0 font-heading text-2xl leading-none font-normal">{t.version(entry.version)}</h3>
                {entry.version === version && <span className="rounded-[5px] bg-primary px-1.75 font-heading text-[1.0625rem] leading-5.5 text-primary-foreground">{t.current}</span>}
                <time dateTime={entry.date} className="ml-auto text-xs font-bold text-muted-foreground">
                  {joinedOn(`${entry.date}T12:00:00`)}
                </time>
              </span>
              <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-[0.9375rem] leading-normal text-prose marker:text-muted-foreground">
                {entry.changes[lang].map((change) => (
                  <li key={change}>{change}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </DialogContent>
    </Dialog>
  );
}
