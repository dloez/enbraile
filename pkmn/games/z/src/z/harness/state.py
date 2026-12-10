from pathlib import Path
from typing import Any

from pydantic import BaseModel, ValidationError

from z.bridge.protocol import Event, ReadRequest
from z.harness.context import UNKNOWN, Context, classify, log_unknown
from z.harness.investigate import Answer, Session

type Raw = Any

NAMES_FILE = "names.json"
MESSAGE_TABLES = {"species": 1, "moves": 5, "items": 7, "abilities": 10, "types": 12}
CODE_NAME_LIMIT = 64
STATE_DEPTH = 10
FACINGS = {2: "down", 4: "left", 6: "right", 8: "up"}
POKEMON_CALLS = [
    "level",
    "nature",
    "ability",
    "gender",
    "form",
    "isShiny?",
    "isEgg?",
    "type1",
    "type2",
]
STOP_CLASSES = ["PokeBattle_Battle", "PokeBattle_Scene"]
OPTIONAL_PATHS = ("map.name",)
INTERPRETER_RUNNING = ("interpreter.running", "$game_system.map_interpreter.running?")


class StateError(Exception):
    pass


class Names(BaseModel):
    species: list[str | None]
    moves: list[str | None]
    items: list[str | None]
    abilities: list[str | None]
    types: list[str | None]
    natures: list[str | None]
    statuses: list[str | None]
    pockets: list[str | None]


class Named(BaseModel):
    id: int
    name: str | None


class Stats(BaseModel):
    hp: int
    attack: int
    defense: int
    speed: int
    special_attack: int
    special_defense: int


class Move(BaseModel):
    move: Named
    pp: int
    total_pp: int
    pp_ups: int | None


class Pokemon(BaseModel):
    species: Named
    form: int
    nickname: str
    level: int
    exp: int
    gender: int
    shiny: bool
    egg: bool
    fainted: bool
    types: list[Named]
    hp: int
    stats: Stats
    ivs: Stats
    evs: Stats
    nature: Named
    ability: Named
    item: Named | None
    status: Named
    moves: list[Move]
    happiness: int


class Trainer(BaseModel):
    name: str
    id: int
    public_id: int
    money: int
    badges: list[bool]

    @property
    def badge_count(self) -> int:
        return sum(self.badges)


class Pocket(BaseModel):
    index: int
    name: str | None
    items: list[tuple[Named, int]]


class Position(BaseModel):
    map_id: int
    map_name: str | None
    x: int
    y: int
    facing: str
    moving: bool


class Transfer(BaseModel):
    map_id: int
    x: int
    y: int
    facing: str | None


class GameState(BaseModel):
    tick: int
    scene: str | None
    context: Context
    trainer: Trainer | None
    party: list[Pokemon]
    bag: list[Pocket]
    position: Position | None
    transfer: Transfer | None
    switches: dict[int, bool | None]
    variables: dict[int, Any]
    events: list[Event] = []


def ivars(raw: Raw) -> dict[str, Any]:
    if not isinstance(raw, dict) or "ivars" not in raw:
        raise StateError(f"expected an object, got {str(raw)[:200]}")
    return raw["ivars"]


def called(raw: Raw) -> dict[str, Any]:
    ivars(raw)
    results = raw.get("calls", {})
    for method, value in results.items():
        if isinstance(value, dict) and "error" in value and "class" not in value:
            raise StateError(f"{raw['class']}#{method} failed: {value['error']}")
    return results


def named(table: list[str | None], id: int) -> Named:
    name = table[id] if 0 <= id < len(table) else None
    return Named(id=id, name=name or None)


def item(names: Names, id: int | None) -> Named | None:
    return named(names.items, id) if id else None


def stats(values: list[int]) -> Stats:
    hp, attack, defense, speed, special_attack, special_defense = values[:6]
    return Stats(
        hp=hp,
        attack=attack,
        defense=defense,
        speed=speed,
        special_attack=special_attack,
        special_defense=special_defense,
    )


def move(raw: Raw, names: Names) -> Move | None:
    if raw is None:
        return None
    fields = ivars(raw)
    if not fields.get("id"):
        return None
    return Move(
        move=named(names.moves, fields["id"]),
        pp=fields["pp"],
        total_pp=called(raw)["totalpp"],
        pp_ups=fields.get("ppup"),
    )


def pokemon(raw: Raw, names: Names) -> Pokemon | None:
    if raw is None:
        return None
    fields = ivars(raw)
    results = called(raw)
    type_ids = [results["type1"], results["type2"]]
    egg = results["isEgg?"]
    moves = [parsed for parsed in (move(entry, names) for entry in fields["moves"]) if parsed]
    return Pokemon(
        species=named(names.species, fields["species"]),
        form=results["form"],
        nickname=fields["name"],
        level=results["level"],
        exp=fields["exp"],
        gender=results["gender"],
        shiny=results["isShiny?"],
        egg=egg,
        fainted=not egg and fields["hp"] <= 0,
        types=[named(names.types, id) for id in dict.fromkeys(type_ids)],
        hp=fields["hp"],
        stats=stats(
            [
                fields["totalhp"],
                fields["attack"],
                fields["defense"],
                fields["speed"],
                fields["spatk"],
                fields["spdef"],
            ]
        ),
        ivs=stats(fields["iv"]),
        evs=stats(fields["ev"]),
        nature=named(names.natures, results["nature"]),
        ability=named(names.abilities, results["ability"]),
        item=item(names, fields["item"]),
        status=named(names.statuses, fields["status"]),
        moves=moves,
        happiness=fields["happiness"],
    )


def trainer(values: dict[str, Any]) -> Trainer | None:
    if values["trainer.name"] is None:
        return None
    return Trainer(
        name=values["trainer.name"],
        id=values["trainer.id"],
        public_id=values["trainer.public_id"],
        money=values["trainer.money"],
        badges=[bool(badge) for badge in values["trainer.badges"] or []],
    )


def bag(raw: list[Raw] | None, names: Names) -> list[Pocket]:
    pockets = []
    for index, contents in enumerate(raw or []):
        if contents is None:
            continue
        pocket_name = names.pockets[index] if index < len(names.pockets) else None
        items = [(named(names.items, id), quantity) for id, quantity in contents]
        pockets.append(Pocket(index=index, name=pocket_name or None, items=items))
    return pockets


def position(values: dict[str, Any]) -> Position | None:
    if values["map.id"] is None or values["player.x"] is None:
        return None
    return Position(
        map_id=values["map.id"],
        map_name=values["map.name"] or None,
        x=values["player.x"],
        y=values["player.y"],
        facing=FACINGS.get(values["player.direction"], str(values["player.direction"])),
        moving=bool(values["player.moving"]),
    )


def transfer(values: dict[str, Any]) -> Transfer | None:
    if not values["transfer.pending"]:
        return None
    direction = values["transfer.direction"]
    return Transfer(
        map_id=values["transfer.map"],
        x=values["transfer.x"],
        y=values["transfer.y"],
        facing=FACINGS.get(direction) if direction else None,
    )


def state_request(switches: list[int], variables: list[int]) -> ReadRequest:
    paths: list[tuple[str, str] | tuple[str, str, int]] = [
        ("scene", "$scene.class.name"),
        ("trainer.name", "$Trainer@name"),
        ("trainer.id", "$Trainer@id"),
        ("trainer.public_id", "$Trainer.publicID"),
        ("trainer.money", "$Trainer@money"),
        ("trainer.badges", "$Trainer@badges"),
        ("party", "$Trainer@party"),
        ("bag", "$PokemonBag@pockets"),
        ("map.id", "$game_map.map_id"),
        ("map.name", "$game_map.name"),
        ("player.x", "$game_player.x"),
        ("player.y", "$game_player.y"),
        ("player.direction", "$game_player.direction"),
        ("player.moving", "$game_player.moving?"),
        ("transfer.pending", "$game_temp.player_transferring"),
        ("transfer.map", "$game_temp.player_new_map_id"),
        ("transfer.x", "$game_temp.player_new_x"),
        ("transfer.y", "$game_temp.player_new_y"),
        ("transfer.direction", "$game_temp.player_new_direction"),
        INTERPRETER_RUNNING,
    ]
    paths += [(f"switch.{id}", f"$game_switches[{id}]") for id in switches]
    paths += [(f"variable.{id}", f"$game_variables[{id}]") for id in variables]
    return ReadRequest(
        paths=paths,
        depth=STATE_DEPTH,
        calls={
            "PokeBattle_Pokemon": POKEMON_CALLS,
            "PBMove": ["totalpp"],
        },
        stop=STOP_CLASSES,
    )


def read_names(session: Session) -> Names:
    cached = session.session_dir / NAMES_FILE
    if cached.exists():
        return Names.model_validate_json(cached.read_text())
    names = fetch_names(session)
    write_names(cached, names)
    return names


def write_names(path: Path, names: Names) -> None:
    partial = path.with_suffix(".part")
    partial.write_text(names.model_dump_json())
    partial.replace(path)


def fetch_names(session: Session) -> Names:
    paths: list[tuple[str, str] | tuple[str, str, int]] = [("load", "MessageTypes.getCount(1)")]
    for table, type_id in MESSAGE_TABLES.items():
        paths.append((f"{table}.primary", f"MessageTypes@@messages@messages[{type_id}]", 1))
        paths.append(
            (f"{table}.fallback", f"MessageTypes@@messagesFallback@messages[{type_id}]", 1)
        )
    paths += [(f"natures.{id}", f"PBNatures.getName({id})") for id in range(CODE_NAME_LIMIT)]
    paths += [(f"statuses.{id}", f"PBStatuses.getName({id})") for id in range(CODE_NAME_LIMIT)]
    paths.append(("pockets", "PokemonBag.pocketNames", 1))
    result = session.read(ReadRequest(paths=paths)).value
    if result.errors:
        raise StateError(f"reading the name tables failed: {result.errors}")
    values = result.values
    tables = {table: message_table(values, table) for table in MESSAGE_TABLES}
    return Names(
        **tables,
        natures=code_names(values, "natures"),
        statuses=code_names(values, "statuses"),
        pockets=values["pockets"],
    )


def message_table(values: dict[str, Any], table: str) -> list[str | None]:
    primary = values[f"{table}.primary"] or []
    fallback = values[f"{table}.fallback"] or []
    if not primary and not fallback:
        raise StateError(f"the game's {table} message table is empty")
    size = max(len(primary), len(fallback))
    return [
        (primary[id] if id < len(primary) and primary[id] else None)
        or (fallback[id] if id < len(fallback) and fallback[id] else None)
        for id in range(size)
    ]


def code_names(values: dict[str, Any], table: str) -> list[str | None]:
    names = []
    for id in range(CODE_NAME_LIMIT):
        name = values[f"{table}.{id}"]
        if name is None:
            break
        names.append(name)
    return names


def read_state(
    session: Session,
    *,
    switches: list[int] | None = None,
    variables: list[int] | None = None,
) -> GameState:
    names = read_names(session)
    answer = session.read(state_request(switches or [], variables or []))
    result = answer.value
    failed = {name: error for name, error in result.errors.items() if name not in OPTIONAL_PATHS}
    if failed:
        raise StateError(f"state read failed at tick {answer.tick}: {failed}")
    for name in OPTIONAL_PATHS:
        result.values.setdefault(name, None)
    context = classify(answer.caller, answer.payloads, bool(result.values["interpreter.running"]))
    if context.name == UNKNOWN:
        log_unknown(session.session_dir, answer.tick, answer.caller)
    try:
        state = build_state(answer.tick, context, result.values, names, switches, variables)
    except (StateError, ValidationError, KeyError, TypeError, ValueError) as error:
        raise StateError(
            f"state at tick {answer.tick} does not match its layout: {error}"
        ) from error
    state.events = session.take_events()
    return state


def read_context(session: Session) -> Answer[Context]:
    answer = session.read(ReadRequest(paths=[INTERPRETER_RUNNING]))
    if answer.value.errors:
        raise StateError(f"context read failed at tick {answer.tick}: {answer.value.errors}")
    running = bool(answer.value.values[INTERPRETER_RUNNING[0]])
    context = classify(answer.caller, answer.payloads, running)
    if context.name == UNKNOWN:
        log_unknown(session.session_dir, answer.tick, answer.caller)
    return Answer(answer.tick, context, answer.caller, answer.payloads, answer.digest)


def build_state(
    tick: int,
    context: Context,
    values: dict[str, Any],
    names: Names,
    switches: list[int] | None,
    variables: list[int] | None,
) -> GameState:
    party = [pokemon(entry, names) for entry in values["party"] or []]
    return GameState(
        tick=tick,
        scene=values["scene"],
        context=context,
        trainer=trainer(values),
        party=[entry for entry in party if entry is not None],
        bag=bag(values["bag"], names),
        position=position(values),
        transfer=transfer(values),
        switches={id: values[f"switch.{id}"] for id in switches or []},
        variables={id: values[f"variable.{id}"] for id in variables or []},
    )
