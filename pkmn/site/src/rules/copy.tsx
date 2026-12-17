import { Check, Copy } from "lucide-react";
import { type RefObject, useEffect, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { markdownOf } from "@/rules/markdown";
import { t as text } from "@/rules/text";
import { lang, locale, messages } from "../../shared/i18n";
import { rulesIn, type SeriesRulesPage } from "../../shared/series-rules";

const t = messages({
  en: {
    copy: "Copy the rules for an AI",
    short: "Copy for an AI",
    copied: "Copied",
    failed: "Couldn't copy",
    note: "Includes a note asking it to help you learn.",
    title: (name: string) => `${name}: rules`,
    when: (date: string) => `Copied on ${date}. Any rule can change, so copy them again if time has passed.`,
    rules: "Rules",
    help: `I'm a player in this series and these are its rules. Help me understand them, like this:

- If I have a doubt, answer it directly and briefly, and tell me which rule it comes from.
- If I paste a question with options to choose from, it's probably from the rules exam, and I want to work it out myself. Show me the rule that matters, word for word, and ask me which option I'd pick and why. Don't apply the rule to the question for me or hint at which option is right.
- If I ask for the answer without having tried, don't give it to me yet: rule out one wrong option, explain why, and ask me again. Give me the answer only if I ask once more after that.
- When I pick one, tell me if I'm right and why. If I'm wrong, explain what I missed without saying which one is right, and let me try again. If I miss twice, give me the answer with the reason.
- Don't lecture me or ask more than one question at a time.
- If the rules don't say it, tell me so instead of guessing. Doubts are settled by the group's referee.`,
  },
  es: {
    copy: "Copiar las reglas para una IA",
    short: "Copiar para una IA",
    copied: "Copiado",
    failed: "No se ha podido copiar",
    note: "Incluye una nota para que te ayude a aprender.",
    title: (name: string) => `${name}: reglas`,
    when: (date: string) => `Copiado el ${date}. Cualquier regla puede cambiar, así que cópialas otra vez si ha pasado tiempo.`,
    rules: "Reglas",
    help: `Juego en esta serie y estas son sus reglas. Ayúdame a entenderlas, así:

- Si tengo una duda, respóndela directamente y en pocas palabras, y dime de qué regla sale.
- Si pego una pregunta con opciones para elegir, seguramente es del examen de las reglas, y quiero sacarla yo. Enséñame la regla que importa, tal y como está escrita, y pregúntame qué opción elegiría y por qué. No apliques la regla a la pregunta por mí ni des pistas de cuál es la buena.
- Si te pido la respuesta sin haberlo intentado, no me la des todavía: descarta una opción incorrecta, explica por qué y vuelve a preguntarme. Dámela solo si después de eso te la pido otra vez.
- Cuando elija una, dime si he acertado y por qué. Si fallo, explícame qué se me ha escapado sin decir cuál es la buena, y déjame intentarlo otra vez. Si fallo dos veces, dame la respuesta con el motivo.
- No me des lecciones ni me hagas más de una pregunta a la vez.
- Si las reglas no lo dicen, dímelo en vez de inventar. Las dudas las resuelve el árbitro del grupo.`,
  },
});

const drawn = (root: Element, id: string) => {
  const section = root.querySelector(`#${id}`);
  return section ? markdownOf(section) : null;
};

function wholeText(page: SeriesRulesPage, root: Element): string {
  const own = rulesIn(lang, page).trim().replace(/^#+(?= )/gm, (marks) => `#${marks}`);
  return [
    `# ${t.title(page.name)}`,
    t.help,
    "---",
    t.when(new Date().toLocaleDateString(locale, { dateStyle: "long" })),
    page.settings && `${text.mayChange} ${text.mayChangeHow}`,
    page.state === "draft" && text.draftNote,
    drawn(root, "enforced"),
    own && `## ${page.settings ? text.sections.yours : t.rules}\n\n${own}`,
    drawn(root, "game"),
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function CopyRules({ page, within, floating = false }: { page: SeriesRulesPage; within: RefObject<HTMLElement | null>; floating?: boolean }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2500);
    return () => clearTimeout(timer);
  }, [state]);
  const copy = () => {
    if (!within.current) return;
    navigator.clipboard.writeText(wholeText(page, within.current)).then(
      () => setState("copied"),
      () => setState("failed"),
    );
  };
  const Icon = state === "copied" ? Check : Copy;
  return (
    <button type="button" aria-label={t.copy} title={floating ? `${t.copy}. ${t.note}` : t.note} onClick={copy} className={cn(buttonVariants({ variant: "go" }), floating ? "border-3 border-ink shadow-lg" : "w-full flex-none justify-center px-2 text-lg")}>
      <Icon aria-hidden="true" className={cn("flex-none", floating ? "size-4.5" : "size-4")} />
      <span role="status" className={cn(floating && state === "idle" && "sr-only sm:not-sr-only")}>
        {state !== "idle" ? t[state] : floating ? t.short : t.copy}
      </span>
    </button>
  );
}
