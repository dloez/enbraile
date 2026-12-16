import { readPage } from "@/components/page";
import { SCENE_LOOK, SceneArt } from "@/components/scene";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import type { SeriesBanner } from "../../shared/series";

export function GateHeader({ series }: { series: Pick<SeriesBanner, "name" | "scene"> }) {
  const look = SCENE_LOOK[series.scene];
  const desktop = useMediaQuery("(min-width: 40rem)");
  return (
    <section aria-labelledby="series-title" className={cn("relative overflow-hidden", look.ground)}>
      <SceneArt scene={series.scene} width={desktop ? 360 : 98} height={desktop ? 65 : 55} />
      <div className={cn(readPage, "relative items-start pt-9 pb-14 sm:pt-12 sm:pb-18")}>
        <h1 id="series-title" className={cn("m-0 font-heading text-6xl leading-[0.8] font-normal text-white sm:text-7xl", look.title)}>
          {series.name}
        </h1>
      </div>
    </section>
  );
}
