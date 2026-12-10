from z.harness.state import GameState, Move, Named, Pokemon

GENDERS = {0: "♂", 1: "♀"}


def label(value: Named | None) -> str:
    if value is None:
        return "-"
    return f"{value.name or '?'} ({value.id})"


def move_line(move: Move) -> str:
    return f"{label(move.move)} {move.pp}/{move.total_pp}"


def pokemon_lines(slot: int, pokemon: Pokemon) -> list[str]:
    flags = [
        flag
        for flag, on in (
            ("fainted", pokemon.fainted),
            ("shiny", pokemon.shiny),
            ("egg", pokemon.egg),
        )
        if on
    ]
    return [
        (
            f"  [{slot}] {pokemon.nickname}: {label(pokemon.species)} form {pokemon.form} "
            f"Lv{pokemon.level} {GENDERS.get(pokemon.gender, '-')} "
            f"HP {pokemon.hp}/{pokemon.stats.hp} {' '.join(flags)}"
        ).rstrip(),
        (
            f"      status {label(pokemon.status)}  nature {label(pokemon.nature)}  "
            f"ability {label(pokemon.ability)}  item {label(pokemon.item)}"
        ),
        f"      moves {', '.join(move_line(move) for move in pokemon.moves)}",
    ]


def state_lines(state: GameState) -> list[str]:
    context = state.context
    screen = f" ({context.screen})" if context.screen else ""
    lines = [f"tick {state.tick}: scene {state.scene}, context {context.name}{screen}"]
    if context.frame:
        lines.append(f"  frame {context.frame}")
    for payload in context.payloads:
        fields = {key: value for key, value in payload.items() if key not in ("kind", "tick")}
        lines.append(f"  {payload.get('kind')}: {fields}")
    if state.position is None:
        lines.append("position: none (no map loaded)")
    else:
        where = state.position
        moving = ", moving" if where.moving else ""
        lines.append(
            f"position: map {where.map_id} {where.map_name or '?'} at ({where.x}, {where.y}) "
            f"facing {where.facing}{moving}"
        )
    if state.transfer is not None:
        transfer = state.transfer
        lines.append(f"transfer pending to map {transfer.map_id} ({transfer.x}, {transfer.y})")
    if state.trainer is None:
        lines.append("trainer: none (no game loaded)")
    else:
        trainer = state.trainer
        lines.append(
            f"trainer: {trainer.name} (ID {trainer.public_id}), money {trainer.money}, "
            f"badges {trainer.badge_count} of {len(trainer.badges)}"
        )
    lines.append(f"party: {len(state.party)}")
    for slot, pokemon in enumerate(state.party):
        lines += pokemon_lines(slot, pokemon)
    if state.bag:
        counts = ", ".join(
            f"{pocket.name or pocket.index} {sum(quantity for _, quantity in pocket.items)}"
            for pocket in state.bag
        )
        lines.append(f"bag: {counts}")
    for id, value in state.switches.items():
        lines.append(f"switch {id}: {value}")
    for id, value in state.variables.items():
        lines.append(f"variable {id}: {value!r}")
    for event in state.events:
        lines.append(f"event {event.seq} tick {event.tick} {event.kind}: {event.data}")
    return lines
