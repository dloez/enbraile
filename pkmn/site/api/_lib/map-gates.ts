import { mapStretch } from "../../shared/trainer-stretches.js";
import { changesIn, type Command, type Opens } from "./map-objects.js";

type Setter = { map: number; opens: Opens };

type Where = { id: number; name: string; area: string | null; place: string };

const DEPTH = 8;

export class Gates {
  private switches = new Map<number, Setter[]>();
  private variables = new Map<number, Setter[]>();
  private memo = new Map<string, number | null>();
  private undone = new Set<string>();

  add(map: number, event: number, pages: { commands: Command[]; opens: Opens }[]) {
    for (const page of pages) {
      for (const change of changesIn(page.commands, map, event)) {
        if (change.switchOff !== undefined) this.undone.add(`s${change.switchOff}`);
        if (change.variable !== undefined && change.set === 0) this.undone.add(`v${change.variable}`);
        if (change.switchOn !== undefined) this.switches.set(change.switchOn, [...(this.switches.get(change.switchOn) ?? []), { map, opens: page.opens }]);
        if (change.variable !== undefined && (change.add || (change.set ?? 0) > 0)) {
          this.variables.set(change.variable, [...(this.variables.get(change.variable) ?? []), { map, opens: page.opens }]);
        }
      }
    }
  }

  lasting(opens: Opens): boolean {
    return opens.switches.every((id) => !this.undone.has(`s${id}`)) && (!opens.variable || !this.undone.has(`v${opens.variable.id}`));
  }

  stretchOf(opens: Opens, where: (map: number) => Where | null): number | null {
    return this.condition(opens, where, 0);
  }

  private condition(opens: Opens, where: (map: number) => Where | null, depth: number): number | null {
    let most = 0;
    for (const id of opens.switches) {
      const at = this.earliest(`s${id}`, this.switches.get(id) ?? [], where, depth);
      if (at === null) return null;
      most = Math.max(most, at);
    }
    if (opens.variable) {
      const at = this.earliest(`v${opens.variable.id}`, this.variables.get(opens.variable.id) ?? [], where, depth);
      if (at === null) return null;
      most = Math.max(most, at);
    }
    return most;
  }

  private earliest(key: string, setters: Setter[], where: (map: number) => Where | null, depth: number): number | null {
    if (this.memo.has(key)) return this.memo.get(key)!;
    if (depth > DEPTH) return null;
    this.memo.set(key, null);
    let best: number | null = null;
    for (const setter of setters) {
      const place = where(setter.map);
      const own = place ? mapStretch(place) : undefined;
      const before = this.condition(setter.opens, where, depth + 1);
      if (own === undefined || before === null) continue;
      const at = Math.max(own, before);
      best = best === null ? at : Math.min(best, at);
    }
    this.memo.set(key, best);
    return best;
  }
}
