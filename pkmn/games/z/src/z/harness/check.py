import json
from collections.abc import Callable
from dataclasses import dataclass, field
from typing import Any

from z.harness.investigate import Session
from z.harness.lock import read_lock
from z.install.deploy import game_dir, read_stamp
from z.install.windows import window_title
from z.package.sources import (
    SETTINGS_FILE,
    default_settings,
    default_settings_bytes,
    official_data,
)

PACKAGE_VERSION = 1
WINDOW_TITLE = f"Pokémon Z Randomlocke v{PACKAGE_VERSION}"
NORMAL_DIFFICULTY = 0
SET_STYLE = 1
MODE_SWITCHES = {
    109: True,
    110: False,
    111: False,
    319: True,
    320: False,
    321: False,
    322: False,
    323: True,
    666: False,
    698: False,
}
RANDOM_SWITCH = 409
CARRIAGE_SWITCH = 60
MODE_VARIABLES = {103: 1, 104: 1}
STARTER_VARIABLES = (803, 804, 805)
ABILITY_MODE = "FULL_RANDOM_ABS"
BRIDGE_LOG = "bridge.log"
INSTALLED_LINE = f"package v{PACKAGE_VERSION} installed"
NEW_GAME_LINE = "package new game set up"
RANDOMIZER_LINE = "package randomizer on"
CARRIAGE_LINE = "package carriage random menu skipped"
SAVE_FILE = "Game.rxdata"

OFFICIAL_LINE = "package official data applied"
OFFICIAL_SAMPLES = {
    ("PIKACHU", 0): ["ELECTRIC"],
    ("GRENINJA", 0): ["WATER", "DARK"],
}
OFFICIAL_MOVE_SAMPLES = {"STRENGTH": ("NORMAL", 0x000, None), "ROCKSLIDE": ("ROCK", 0x00F, 30)}
SHOWN_MISMATCHES = 10

GROUPS = {"newgame": ("package", "settings", "modes", "save-mark", "official")}


class CheckError(Exception):
    pass


@dataclass
class CheckResult:
    name: str
    lines: list[str] = field(default_factory=list)
    failures: list[str] = field(default_factory=list)

    def see(self, line: str) -> None:
        self.lines.append(line)

    def expect(self, ok: bool, line: str) -> None:
        self.lines.append(f"{'ok' if ok else 'FAIL'}: {line}")
        if not ok:
            self.failures.append(line)

    @property
    def passed(self) -> bool:
        return not self.failures


def eval_json(session: Session, source: str) -> Any:
    answer = session.eval(f'ZJSON.encode(begin\n{source}\nend).unpack("H*")[0]')
    return json.loads(bytes.fromhex(answer.value.inspect.strip('"')).decode("utf-8"))


def bridge_log(session: Session) -> list[str]:
    path = session.session_dir / BRIDGE_LOG
    if not path.is_file():
        return []
    return path.read_text(encoding="utf-8", errors="replace").splitlines()


def log_lines(session: Session, marker: str) -> list[str]:
    return [line for line in bridge_log(session) if marker in line]


def check_package(session: Session, result: CheckResult) -> None:
    stamp = read_stamp(game_dir(session.settings))
    stamped = None if stamp is None else stamp.package_version
    result.expect(stamped == PACKAGE_VERSION, f"stamp package version {stamped}")
    version, title = eval_json(session, "[ZPackage::VERSION, ZPackage::TITLE]")
    result.expect(version == PACKAGE_VERSION, f"game package version {version}")
    result.expect(title == WINDOW_TITLE, f"package title {title!r}")
    lock = read_lock(session.settings.lock_file)
    shown = None if lock is None or lock.game_pid is None else window_title(lock.game_pid)
    result.expect(shown == WINDOW_TITLE, f"window title {shown!r}")
    installed = log_lines(session, INSTALLED_LINE)
    result.expect(len(installed) == 1, f"{len(installed)} '{INSTALLED_LINE}' log lines")


def check_settings(session: Session, result: CheckResult) -> None:
    expected = default_settings()
    deployed = game_dir(session.settings) / SETTINGS_FILE
    same_file = deployed.is_file() and deployed.read_bytes() == default_settings_bytes()
    result.expect(same_file, f"{SETTINGS_FILE} in the working copy matches the repository's")
    version, settings = eval_json(session, "[ZPackage.settings_version, ZPackage.settings]")
    result.expect(version == expected["version"], f"settings version {version}")
    result.expect(settings == expected["settings"], f"{len(settings or {})} settings read in game")
    differing = sorted(
        key
        for key in set(expected["settings"]) | set(settings or {})
        if (settings or {}).get(key) != expected["settings"].get(key)
    )
    if differing:
        result.see(f"settings that differ: {', '.join(differing)}")


def modes_source() -> str:
    switches = [*MODE_SWITCHES, RANDOM_SWITCH, CARRIAGE_SWITCH]
    variables = [*MODE_VARIABLES, *STARTER_VARIABLES]
    return (
        "{"
        '"difficulty" => $PokemonSystem.difficulty, '
        '"battle_style" => $PokemonSystem.battlestyle, '
        '"stored_battle_style" => $PokemonSystem.instance_variable_get(:@battlestyle), '
        '"nuzlocke" => $PokemonGlobal.nuzlocke, '
        '"progressive" => $PokemonGlobal.progressive_random, '
        '"semi_random" => semi_random_mode?, '
        '"ability_mode" => $PokemonGlobal.random_ability_mode, '
        '"mark" => $PokemonGlobal.z_package_version, '
        f'"switches" => {switches!r}.map {{ |id| [id, $game_switches[id]] }}, '
        f'"variables" => {variables!r}.map {{ |id| [id, $game_variables[id]] }}'
        "}"
    )


def check_modes(session: Session, result: CheckResult) -> None:
    modes = eval_json(session, modes_source())
    switches = {id: value for id, value in modes["switches"]}
    variables = {id: value for id, value in modes["variables"]}
    if not switches[CARRIAGE_SWITCH]:
        raise CheckError(
            f"S{CARRIAGE_SWITCH} is off: drive the new game past the carriage (map 66) first"
        )
    result.expect(modes["difficulty"] == NORMAL_DIFFICULTY, f"difficulty {modes['difficulty']}")
    result.expect(
        modes["battle_style"] == SET_STYLE and modes["stored_battle_style"] == SET_STYLE,
        f"battle style {modes['battle_style']}, stored {modes['stored_battle_style']}",
    )
    result.expect(not modes["nuzlocke"], f"Z's nuzlocke {modes['nuzlocke']}")
    for id, wanted in MODE_SWITCHES.items():
        result.expect(bool(switches[id]) == wanted, f"S{id} {switches[id]}")
    for id, wanted in MODE_VARIABLES.items():
        result.expect(variables[id] == wanted, f"V{id} {variables[id]}")
    result.expect(
        switches[RANDOM_SWITCH] is True, f"randomizer S{RANDOM_SWITCH} {switches[RANDOM_SWITCH]}"
    )
    result.expect(modes["progressive"] is True, f"progressive {modes['progressive']}")
    result.expect(modes["semi_random"] is False, f"semi-random {modes['semi_random']}")
    result.expect(modes["ability_mode"] == ABILITY_MODE, f"abilities {modes['ability_mode']}")
    starters = [variables[id] for id in STARTER_VARIABLES]
    drawn = log_lines(session, RANDOMIZER_LINE)
    result.expect(
        len(drawn) == 1 and f"starters {starters}" in drawn[0],
        f"starters {starters}, drawn once at the carriage ({len(drawn)} log lines)",
    )
    result.expect(modes["mark"] == PACKAGE_VERSION, f"save mark {modes['mark']}")
    for marker in (NEW_GAME_LINE, CARRIAGE_LINE):
        count = len(log_lines(session, marker))
        result.expect(count == 1, f"{count} '{marker}' log lines")


SAVE_MARK_SOURCE = (
    f'saved = pbSave; path = RTP.getSaveFileName("{SAVE_FILE}"); objects = []; '
    'File.open(path, "rb") { |io| objects << Marshal.load(io) until io.eof? }; '
    "global = objects.find { |o| o.is_a?(PokemonGlobalMetadata) }; "
    "system = objects.find { |o| o.is_a?(PokemonSystem) }; "
    "[saved, path, objects.size, global && global.z_package_version, "
    "system && system.instance_variable_get(:@battlestyle), system && system.difficulty]"
)


def check_save_mark(session: Session, result: CheckResult) -> None:
    live = eval_json(session, "$PokemonGlobal.z_package_version")
    result.expect(live == PACKAGE_VERSION, f"live mark {live}")
    saved, path, count, mark, style, difficulty = eval_json(session, SAVE_MARK_SOURCE)
    result.expect(saved is True, f"pbSave answered {saved}, {count} dumps in {path}")
    result.expect(mark == PACKAGE_VERSION, f"saved mark {mark}")
    result.expect(style == SET_STYLE, f"saved battle style {style}")
    result.expect(difficulty == NORMAL_DIFFICULTY, f"saved difficulty {difficulty}")


def ruby_list(names: list[str]) -> str:
    return "[" + ", ".join(json.dumps(name) for name in names) + "]"


def official_species_source(keys: list[tuple[str, int]]) -> str:
    pairs = ", ".join(f"[{json.dumps(name)}, {form}]" for name, form in keys)
    return (
        f"[{pairs}].map do |name, form|\n"
        "  id = getConst(PBSpecies, name)\n"
        "  next [name, form, nil] unless id\n"
        "  pokemon = PokeBattle_Pokemon.allocate\n"
        "  pokemon.instance_variable_set(:@species, id)\n"
        "  pokemon.forceForm(form)\n"
        "  dex = nil\n"
        "  if form == 0\n"
        "    dex = pbOpenDexData { |f| pbDexDataOffset(f, id, 2); a = [f.fgetw, f.fgetw]; "
        "pbDexDataOffset(f, id, 8); t = [f.fgetb, f.fgetb]; s = (0...6).map { f.fgetb }; "
        "pbDexDataOffset(f, id, 40); h = (0...4).map { f.fgetw }; [t, s, a, h] }\n"
        "  end\n"
        "  [name, form, [pokemon.type1_random, pokemon.type2_random], pokemon.baseStats, "
        "pokemon.random_getAbilityList, dex]\n"
        "end"
    )


def official_moves_source(names: list[str]) -> str:
    return (
        f"{ruby_list(names)}.map do |name|\n"
        "  id = getConst(PBMoves, name)\n"
        "  next [name, nil] unless id\n"
        "  d = PBMoveData.new(id)\n"
        "  [name, [d.function, d.basedamage, d.type, d.category, d.accuracy, d.totalpp, "
        'd.addlEffect, d.priority, Object.const_defined?(sprintf("PokeBattle_Move_%03X", '
        "d.function))]]\n"
        "end"
    )


def constant_ids(session: Session, module: str, names: set[str]) -> dict[str, int | None]:
    ordered = sorted(names)
    ids = eval_json(session, f"{ruby_list(ordered)}.map {{ |name| getConst({module}, name) }}")
    return dict(zip(ordered, ids, strict=True))


def ability_list(entry: dict[str, Any], ability_id: dict[str, int | None]) -> list[list[Any]]:
    regular = [[ability_id[name], index] for index, name in enumerate(entry["abilities"])]
    hidden = [[ability_id[name], 2 + index] for index, name in enumerate(entry["hidden"])]
    return [*regular, *hidden]


def mismatch(result: CheckResult, shown: list[str], line: str) -> None:
    if len(shown) < SHOWN_MISMATCHES:
        result.see(f"differs: {line}")
    shown.append(line)


def check_official_species(session: Session, result: CheckResult, data: dict[str, Any]) -> None:
    entries = {(entry["species"], entry["form"]): entry for entry in data["species"]}
    type_id = constant_ids(session, "PBTypes", {t for e in entries.values() for t in e["types"]})
    ability_id = constant_ids(
        session,
        "PBAbilities",
        {a for e in entries.values() for a in [*(e["abilities"] or []), *e["hidden"]]},
    )
    read = eval_json(session, official_species_source(list(entries)))
    wrong: list[str] = []
    for name, form, types, stats, abilities, dex in read:
        entry = entries[(name, form)]
        label = f"{name} form {form} ({entry['pokemon']})"
        if types is None:
            mismatch(result, wrong, f"{label}: no such species in game")
            continue
        wanted_types = [type_id[t] for t in entry["types"]]
        wanted_types = wanted_types if len(wanted_types) == 2 else wanted_types * 2
        if types != wanted_types:
            mismatch(result, wrong, f"{label} types {types}, data {wanted_types}")
        if stats != entry["stats"]:
            mismatch(result, wrong, f"{label} stats {stats}, data {entry['stats']}")
        wanted_abilities = ability_list(entry, ability_id) if entry["abilities"] else None
        if wanted_abilities is not None and abilities != wanted_abilities:
            mismatch(result, wrong, f"{label} abilities {abilities}, data {wanted_abilities}")
        if dex is not None:
            dex_types, dex_stats, dex_regular, dex_hidden = dex
            if dex_types != wanted_types or dex_stats != entry["stats"]:
                mismatch(result, wrong, f"{label} dexdata {dex_types} {dex_stats}")
            if wanted_abilities is not None:
                regular = [a for a, index in wanted_abilities if index < 2]
                hidden = [a for a, index in wanted_abilities if index >= 2]
                if dex_regular != (regular + [0, 0])[:2] or dex_hidden != (hidden + [0] * 4)[:4]:
                    mismatch(result, wrong, f"{label} dexdata abilities {dex_regular} {dex_hidden}")
    result.expect(
        not wrong and len(read) == len(entries),
        f"{len(read)} species-forms read in game against the data file, {len(wrong)} differ",
    )
    names = {value: key for key, value in type_id.items()}
    shown = {(name, form): types for name, form, types, *_ in read}
    for key, wanted in OFFICIAL_SAMPLES.items():
        seen = [names.get(t) for t in shown.get(key) or []]
        seen = seen[:1] if len(seen) == 2 and seen[0] == seen[1] else seen
        result.expect(seen == wanted, f"{key[0]} is {'/'.join(map(str, seen))}")


def check_official_moves(session: Session, result: CheckResult, data: dict[str, Any]) -> None:
    moves = {entry["move"]: entry for entry in data["moves"]}
    type_id = constant_ids(session, "PBTypes", {entry["type"] for entry in moves.values()})
    read = eval_json(session, official_moves_source(list(moves)))
    wrong: list[str] = []
    seen: dict[str, list[Any]] = {}
    for name, values in read:
        entry = moves[name]
        if values is None:
            mismatch(result, wrong, f"{name}: no such move in game")
            continue
        seen[name] = values
        function, power, type_, category, accuracy, pp, chance, priority, defined = values
        wanted = {
            "function": int(entry["function"], 16),
            "type": type_id[entry["type"]],
            "category": entry["category"],
            "accuracy": entry["accuracy"],
            "pp": entry["pp"],
            "effect chance": entry["effect_chance"],
            "priority": entry["priority"],
        }
        got = {
            "function": function,
            "type": type_,
            "category": category,
            "accuracy": accuracy,
            "pp": pp,
            "effect chance": chance,
            "priority": priority,
        }
        if entry["power"] is not None:
            wanted["power"] = entry["power"]
            got["power"] = power
        for field_name, value in wanted.items():
            if got[field_name] != value:
                mismatch(result, wrong, f"{name} {field_name} {got[field_name]}, data {value}")
        if not defined:
            mismatch(result, wrong, f"{name} function {function:03X} has no class")
    result.expect(
        not wrong and len(read) == len(moves),
        f"{len(read)} moves read in game against the data file, {len(wrong)} differ",
    )
    for name, (type_name, function, chance) in OFFICIAL_MOVE_SAMPLES.items():
        values = seen.get(name)
        if values is None:
            result.expect(False, f"{name} not read")
            continue
        ok = values[2] == type_id.get(type_name) and values[0] == function and values[8]
        if chance is not None:
            ok = ok and values[6] == chance
        result.expect(
            ok,
            f"{name}: type {values[2]} ({type_name} is {type_id.get(type_name)}), "
            f"function {values[0]:03X}, effect chance {values[6]}, class defined {values[8]}",
        )


def check_official(session: Session, result: CheckResult) -> None:
    data = official_data()
    check_official_species(session, result, data)
    check_official_moves(session, result, data)
    applied = log_lines(session, OFFICIAL_LINE)
    result.expect(len(applied) == 1, f"{len(applied)} '{OFFICIAL_LINE}' log lines")


CHECKS: dict[str, Callable[[Session, CheckResult], None]] = {
    "package": check_package,
    "settings": check_settings,
    "modes": check_modes,
    "save-mark": check_save_mark,
    "official": check_official,
}


def expand(names: tuple[str, ...]) -> list[str]:
    wanted: list[str] = []
    for name in names or ("newgame",):
        for check in GROUPS.get(name, (name,)):
            if check not in CHECKS:
                raise CheckError(f"unknown check {check}; known: {', '.join([*GROUPS, *CHECKS])}")
            if check not in wanted:
                wanted.append(check)
    return wanted


def run_checks(session: Session, names: list[str]) -> list[CheckResult]:
    results = []
    for name in names:
        result = CheckResult(name)
        try:
            CHECKS[name](session, result)
        except CheckError as error:
            result.expect(False, str(error))
        results.append(result)
    return results
