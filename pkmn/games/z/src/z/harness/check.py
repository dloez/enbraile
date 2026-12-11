import json
import re
from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path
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

DRAW_LINE = "package draw ready"
DRAW_BADGES = range(13)
DRAW_RECORD = "draw-record.json"
DRAW_GIFTS = 40
DRAW_TRAINER_STEP = 50
DRAW_MEGA_TRAINERS = 10
DRAW_OTHER_BADGES = 6
DRAW_OTHER_MAP_SPECIES = 5

SCREEN_SPECIES_BATCH = 120
SCREEN_MOVES_BATCH = 80
TYPE_ROW = 28
DEX_TYPE_ROW = 32
BUTTON_ROW = 46
SUMMARY_TYPES_Y = 146
RELEARNER_TYPES_Y = 70
PC_TYPES_Y = 272
DEX_TYPES_Y = 118
BATTLE_TYPE_Y = 66
BATTLE_BOX_TYPES_Y = 36
BATTLE_SELECTED_X = 192
STATS_SHOWN = (0, 1, 2, 4, 5, 3)
NOT_ON_BUTTONS = frozenset({"STRUGGLE"})
CUT_MACHINE = "HM01"

EVOLUTION_FORM_FIELDS = ("type1", "type2", "getBaseStats", "getAbilityList")
EVOLUTION_FORM_SOURCES = (("BURMY", 1), ("BURMY", 2), ("PONYTA", 1), ("SLOWPOKE", 1))
EVOLUTION_CONTROL_STEP = 12
EVOLUTION_LINE = "package evolutions held to the official data"

GROUPS = {
    "newgame": (
        "package",
        "settings",
        "modes",
        "save-mark",
        "official",
        "draw",
        "screens",
        "evolutions",
    )
}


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


DRAW_POOLS_SOURCE = f"""
pools = []
{list(DRAW_BADGES)!r}.each do |badges|
  [true, false].each do |catchable|
    list, forms = ZDraw.pool(badges, catchable)
    rows = []
    list.each {{ |species| forms[species].each {{ |form| rows.push([getConstantName(PBSpecies, species), form]) }} }}
    pools.push([badges, catchable, rows])
  end
end
pools
"""

DRAW_STATE_SOURCE = """
[$PokemonGlobal.z_draw_seed, $Trainer.numbadges, ZDraw.windows,
 RandomizedChallenge::STATERS_VARIABLES.map { |id| $game_variables[id] && getConstantName(PBSpecies, $game_variables[id]) },
 ZDraw.starters.map { |species| getConstantName(PBSpecies, species) },
 RandomizedChallenge::RANDOM_STARTER_LIST.map { |species| getConstantName(PBSpecies, species) },
 ZDraw.megas.map do |species, stones|
   [getConstantName(PBSpecies, species), stones.map do |stone|
     pause_random_species
     poke = PokeBattle_Pokemon.new(species, 50)
     resume_random_species
     poke.setItem(stone)
     [getConstantName(PBItems, stone), MultipleForms.call("getMegaForm", poke)]
   end]
 end]
"""

DRAW_TRAINERS_SOURCE = f"""
data = load_data("Data/trainers.dat")
sample = []
data.each_with_index {{ |trainer, index| sample.push(trainer) if index % {DRAW_TRAINER_STEP} == 0 }}
data.select {{ |trainer| trainer[3].any? {{ |poke| ZDraw.mega_stone?(poke[TPITEM]) }} }}[0, {DRAW_MEGA_TRAINERS}].each {{ |trainer| sample.push(trainer) }}
read = lambda do |trainer|
  loaded = pbLoadTrainer(trainer[0], trainer[1], trainer[4])
  loaded[2].map do |poke|
    mega = ZDraw.mega_stone?(poke.item)
    [getConstantName(PBSpecies, poke.species), poke.form, poke.level, poke.item > 0 ? getConstantName(PBItems, poke.item) : nil,
     mega ? MultipleForms.call("getMegaForm", poke) : nil]
  end
end
key = lambda {{ |trainer| [getConstantName(PBTrainers, trainer[0]), trainer[1], trainer[4]] }}
seed = $PokemonGlobal.z_draw_seed
badges = $Trainer.badges
first = sample.map {{ |trainer| [key.call(trainer), read.call(trainer)] }}
again = sample.map {{ |trainer| read.call(trainer) }}
begin
  $PokemonGlobal.z_draw_seed = seed + 1
  other_seed = sample.map {{ |trainer| read.call(trainer) }}
  $PokemonGlobal.z_draw_seed = seed
  $Trainer.badges = Array.new(16) {{ |index| index < {DRAW_OTHER_BADGES} }}
  other_badges = sample.map {{ |trainer| read.call(trainer) }}
ensure
  $PokemonGlobal.z_draw_seed = seed
  $Trainer.badges = badges
end
[first, again, other_seed, other_badges]
"""

DRAW_TRAINERS_RELOAD_SOURCE = """
%s.map do |name, trainer_name, party|
  loaded = pbLoadTrainer(getConst(PBTrainers, name), trainer_name, party)
  [[name, trainer_name, party], loaded[2].map do |poke|
    mega = ZDraw.mega_stone?(poke.item)
    [getConstantName(PBSpecies, poke.species), poke.form, poke.level, poke.item > 0 ? getConstantName(PBItems, poke.item) : nil,
     mega ? MultipleForms.call("getMegaForm", poke) : nil]
  end]
end
"""

DRAW_WILD_SOURCE = f"""
map = $game_map.map_id
originals = ZDraw.encounter_species
original = originals.first || getConst(PBSpecies, :PIDGEY)
made = (0...2).map {{ pbGenerateWildPokemon(original, 5) }}
table = ZDraw.wild_table(map)
gifts = (0...{DRAW_GIFTS}).map {{ PokeBattle_Pokemon.new(original, 5) }}
data = load_data("Data/encounters.dat")
other = data.keys.sort.find {{ |id| id != map && !$PokemonGlobal.z_draw_wild[id] && data[id][1].compact.flatten.size >= {DRAW_OTHER_MAP_SPECIES} * 3 }}
other_table = nil
begin
  $PokemonEncounters.setup(other)
  drawn = ZDraw.wild_table(other)
  other_table = [other, ZDraw.encounter_species.size,
                 drawn.keys.sort.map {{ |key| [getConstantName(PBSpecies, key), getConstantName(PBSpecies, drawn[key][0]), drawn[key][1], drawn[key][2]] }}]
ensure
  $PokemonGlobal.z_draw_wild.delete(other)
  $PokemonEncounters.setup(map)
end
[map, getConstantName(PBSpecies, original), originals.map {{ |species| getConstantName(PBSpecies, species) }},
 table.keys.sort.map {{ |key| [getConstantName(PBSpecies, key), getConstantName(PBSpecies, table[key][0]), table[key][1], table[key][2]] }},
 made.map {{ |poke| [getConstantName(PBSpecies, poke.species), poke.form] }},
 gifts.map {{ |poke| [getConstantName(PBSpecies, poke.species), poke.form] }},
 ZDraw.wild_entry(map + 1, original) == ZDraw.wild_entry(map + 1, original),
 other_table]
"""


def draw_window(windows: list[dict[str, int]], badges: int) -> tuple[int, int]:
    rows = sorted(windows, key=lambda row: row["badges"])
    row = next((r for r in reversed(rows) if r["badges"] <= badges), rows[0])
    return row["min"], row["max"]


def expected_pools(badges: int, catchable: bool) -> set[tuple[str, int]]:
    data = official_data()["species"]
    settings = default_settings()["settings"]
    low, high = draw_window(settings["windows"], badges)
    cap = settings["catchMax"]
    plain = [e for e in data if not e["battle_only"] and not e["mega"]]
    best: dict[str, int] = {}
    for entry in plain:
        best[entry["species"]] = max(best.get(entry["species"], 0), sum(entry["stats"]))
    parents = {e["species"]: e["evolves_from"] for e in data if e["evolves_from"]}

    def descendants(name: str) -> list[str]:
        found = [child for child, parent in parents.items() if parent == name]
        return [*found, *(more for child in found for more in descendants(child))]

    wanted: set[tuple[str, int]] = set()
    for entry in plain:
        total = sum(entry["stats"])
        if not low <= total <= high:
            continue
        last = max([total, *(best[name] for name in descendants(entry["species"]))])
        if catchable and (total > cap or last > cap):
            continue
        wanted.add((entry["species"], entry["form"]))
    return wanted


def draw_record_path(session: Session) -> Path:
    return session.settings.data / DRAW_RECORD


def check_draw_pools(session: Session, result: CheckResult) -> dict[tuple[int, bool], set[Any]]:
    pools: dict[tuple[int, bool], set[Any]] = {}
    wrong = []
    for badges, catchable, rows in eval_json(session, DRAW_POOLS_SOURCE):
        seen = {(name, form) for name, form in rows}
        pools[(badges, catchable)] = seen
        wanted = expected_pools(badges, catchable)
        if seen != wanted:
            wrong.append(
                f"{badges} badges {'catchable' if catchable else 'trainer'}: "
                f"extra {sorted(seen - wanted)[:5]}, missing {sorted(wanted - seen)[:5]}"
            )
    for line in wrong[:SHOWN_MISMATCHES]:
        result.see(f"differs: {line}")
    sizes = ", ".join(f"{b}: {len(pools[(b, True)])}/{len(pools[(b, False)])}" for b in DRAW_BADGES)
    result.expect(not wrong, f"pools by badges (catchable/trainer) equal the data's: {sizes}")
    return pools


def check_draw(session: Session, result: CheckResult) -> None:
    settings = default_settings()["settings"]
    seed, badges, windows, starters, recomputed, starter_list, megas = eval_json(
        session, DRAW_STATE_SOURCE
    )
    result.expect(isinstance(seed, int), f"seed {seed} kept in $PokemonGlobal")
    result.expect(windows == sorted(settings["windows"], key=lambda r: r["badges"]), "windows")
    pools = check_draw_pools(session, result)
    opening = pools[(0, True)]
    result.expect(
        starters == recomputed
        and len(set(starters)) == len(starters)
        and all(name in starter_list and (name, 0) in opening for name in starters),
        f"starters {starters} drawn from the seed, distinct, in Z's list and the first window",
    )
    official_megas = {(e["species"], e["form"]) for e in official_data()["species"] if e["mega"]}
    result.expect(
        all(
            stones and all((name, form) in official_megas for _, form in stones)
            for name, stones in megas
        ),
        f"{len(megas)} Mega species for trainers, "
        f"{sum(len(stones) for _, stones in megas)} stones, each giving an official Mega",
    )
    first, again, other_seed, other_badges = eval_json(session, DRAW_TRAINERS_SOURCE)
    teams = [team for _, team in first]
    result.expect(teams == again, f"{len(teams)} trainers load the same team twice")
    trainer_pool = pools[(badges, False)]
    outside = []
    for (name, trainer_name, party), team in first:
        for species, form, _, _, mega_form in team:
            if mega_form is not None:
                if (species, mega_form) not in official_megas:
                    outside.append(
                        f"{name} {trainer_name} {party}: {species} Mega form {mega_form}"
                    )
            elif (species, form) not in trainer_pool:
                outside.append(f"{name} {trainer_name} {party}: {species} form {form}")
    for line in outside[:SHOWN_MISMATCHES]:
        result.see(f"outside: {line}")
    megas_seen = sum(1 for _, team in first for member in team if member[4] is not None)
    result.expect(
        not outside,
        f"every trainer Pokémon in the {badges}-badge trainer pool, "
        f"{megas_seen} Mega Stone holders official Megas",
    )
    changed_seed = sum(1 for a, b in zip(teams, other_seed, strict=True) if a != b)
    changed_badges = sum(1 for a, b in zip(teams, other_badges, strict=True) if a != b)
    result.expect(changed_seed > len(teams) // 2, f"{changed_seed} teams change with another seed")
    result.expect(
        changed_badges > len(teams) // 2,
        f"{changed_badges} teams change at {DRAW_OTHER_BADGES} badges",
    )
    map_id, original, originals, table, made, gifts, pure, other = eval_json(
        session, DRAW_WILD_SOURCE
    )
    entries = {row[0]: row for row in table}
    kept = entries.get(original)
    result.expect(
        kept is not None and all(pair == [kept[1], kept[2]] for pair in made),
        f"map {map_id}: wild {original} came out as {made}, table {kept}",
    )
    result.expect(
        set(originals) <= set(entries),
        f"map {map_id}'s table covers its {len(originals)} encounter species ({len(entries)} kept)",
    )
    result.expect(
        all((row[1], row[2]) in pools[(row[3], True)] for row in table),
        "every wild table entry in the catchable pool of the badges it was drawn at",
    )
    result.expect(pure is True, "a map's draw repeats before it is kept")
    other_map, other_count, other_rows = other
    result.expect(
        len(other_rows) == other_count
        and all((row[1], row[2]) in pools[(row[3], True)] for row in other_rows),
        f"map {other_map}'s whole table drawn and dropped again: {other_count} species, "
        f"{len({row[1] for row in other_rows})} drawn, all catchable",
    )
    result.expect(
        all((name, form) in pools[(badges, True)] for name, form in gifts),
        f"{len(gifts)} gifts in the catchable pool, {len(set(map(tuple, gifts)))} distinct",
    )
    saved = eval_json(session, "pbSave")
    result.expect(saved is True, f"pbSave answered {saved}")
    record = {"seed": seed, "map": map_id, "table": table, "trainers": first}
    draw_record_path(session).write_text(json.dumps(record), encoding="utf-8")
    result.see(f"recorded for draw-reload in {draw_record_path(session)}")
    count = len(log_lines(session, DRAW_LINE))
    result.expect(count == 1, f"{count} '{DRAW_LINE}' log lines")


def check_draw_reload(session: Session, result: CheckResult) -> None:
    path = draw_record_path(session)
    if not path.is_file():
        raise CheckError(f"no {path.name}: run `z check draw`, then reload the save")
    record = json.loads(path.read_text(encoding="utf-8"))
    seed = eval_json(session, "$PokemonGlobal.z_draw_seed")
    result.expect(seed == record["seed"], f"seed {seed}, recorded {record['seed']}")
    table = eval_json(
        session,
        f"t = ($PokemonGlobal.z_draw_wild || {{}})[{record['map']}] || {{}}; "
        "t.keys.sort.map { |key| [getConstantName(PBSpecies, key), "
        "getConstantName(PBSpecies, t[key][0]), t[key][1], t[key][2]] }",
    )
    result.expect(
        table == record["table"], f"map {record['map']}'s wild table, {len(table)} species"
    )
    keys = [key for key, _ in record["trainers"]]
    source = DRAW_TRAINERS_RELOAD_SOURCE % (
        "["
        + ", ".join(
            f"[{json.dumps(n)}, {json.dumps(t, ensure_ascii=False)}, {p}]" for n, t, p in keys
        )
        + "]"
    )
    loaded = eval_json(session, source)
    same = sum(1 for (_, a), (_, b) in zip(loaded, record["trainers"], strict=True) if a == b)
    result.expect(same == len(keys), f"{same} of {len(keys)} trainers load the recorded team")


SCREEN_HELPER_SOURCE = """
module ZScreenCheck
  def self.capture(target, seen)
    target.instance_variable_set(:@z_seen, seen)
    class << target
      def pbDrawTextPositions(bitmap, textpos)
        @z_seen.push(["text", textpos.map { |t| t[0].to_s }])
      end
      def pbDrawImagePositions(bitmap, imagepos)
        @z_seen.push(["image", imagepos.map { |i| [i[0], i[1], i[2], i[4]] }])
      end
      def drawTextEx(bitmap, x, y, width, lines, text, base, shadow)
        chunks = getLineBrokenChunks(bitmap, text, width, nil, true)
        whole = chunks.all? { |chunk| chunk[2] < lines * 32 }
        @z_seen.push(["textex", text, whole])
      end
      def pbFadeInAndShow(*args)
      end
      def pbFadeOutAndHide(*args)
      end
      def pbPlayCry(*args)
      end
    end
    target
  end

  def self.watch(bitmap, seen)
    bitmap.instance_variable_set(:@z_seen, seen)
    class << bitmap
      def blt(x, y, src, rect, *rest)
        @z_seen.push(["blt", x, y, rect.x, rect.y])
        super
      end
    end
    bitmap
  end

  def self.pokemon
    pause_random_species
    poke = PokeBattle_Pokemon.new(1, 50)
    resume_random_species
    poke
  end

  def self.blts(seen, y, step)
    seen.select { |e| e[0] == "blt" && e[2] == y }.map { |e| e[4] / step }
  end

  def self.texts(seen)
    seen.select { |e| e[0] == "text" }.last[1]
  end

  def self.images(seen, path)
    seen.select { |e| e[0] == "image" }.map { |e| e[1] }.flatten(1).select { |i| i[0] == path }.map { |i| i[3] }
  end

  def self.described(seen)
    seen.select { |e| e[0] == "textex" }.map { |e| e[1] }
  end

  def self.cut(seen)
    seen.any? { |e| e[0] == "textex" && !e[2] }
  end
end
"""


def screen_species_source(keys: list[tuple[str, int]]) -> str:
    pairs = ", ".join(f"[{json.dumps(name)}, {form}]" for name, form in keys)
    return f"""
seen = []
poke = ZScreenCheck.pokemon
poke.pbLearnMove(getConst(PBMoves, :TACKLE))
summary = ZScreenCheck.capture(PokemonSummaryScene.new, seen)
summary.pbStartScene([poke], 0)
relearner = ZScreenCheck.capture(MoveRelearnerScene.new, seen)
relearner.pbStartScene(poke, [[getConst(PBMoves, :TACKLE), ""]])
viewport = Viewport.new(0, 0, Graphics.width, Graphics.height)
viewport.z = 99999
sprites = {{
  "overlay" => BitmapSprite.new(Graphics.width, Graphics.height, viewport),
  "pokemon" => PokemonSprite.new(viewport),
  "entryicon" => PokemonSprite.new(viewport),
  "dexentry" => IconSprite.new(0, 0, viewport)
}}
holder = Object.new
def holder.pbHeldPokemon
  nil
end
storage = ZScreenCheck.capture(PokemonStorageScene.new, seen)
storage.instance_variable_set(:@sprites, sprites)
storage.instance_variable_set(:@screen, holder)
dex = ZScreenCheck.capture(PokemonPokedexScene.new, seen)
dex.instance_variable_set(:@sprites, sprites)
dex.instance_variable_set(:@dummypokemon, poke)
advanced = AdvancedPokedexScene.new
battle = Object.new
def battle.battlers
  @battlers || []
end
def battle.opponent
  nil
end
battler = PokeBattle_Battler.new(battle, 1)
battle.instance_variable_set(:@battlers, [battler] * 4)
rows = []
begin
  ZScreenCheck.watch(summary.instance_variable_get(:@sprites)["overlay"].bitmap, seen)
  ZScreenCheck.watch(relearner.instance_variable_get(:@sprites)["overlay"].bitmap, seen)
  ZScreenCheck.watch(sprites["overlay"].bitmap, seen)
  [{pairs}].each do |name, form|
    id = getConst(PBSpecies, name)
    poke.instance_variable_set(:@species, id)
    poke.forceForm(form)
    seen.clear
    summary.drawPageOne(poke)
    shown = [ZScreenCheck.blts(seen, {SUMMARY_TYPES_Y}, {TYPE_ROW})]
    seen.clear
    relearner.pbDrawMoveList
    shown.push(ZScreenCheck.blts(seen, {RELEARNER_TYPES_Y}, {TYPE_ROW}))
    seen.clear
    storage.pbUpdateOverlay(0, [poke])
    shown.push(ZScreenCheck.blts(seen, {PC_TYPES_Y}, {TYPE_ROW}))
    owned = $Trainer.owned[id]
    last = $Trainer.formlastseen[id]
    begin
      $Trainer.owned[id] = true
      $Trainer.formlastseen[id] = [0, form]
      seen.clear
      dex.pbChangeToDexEntry(id)
      shown.push(ZScreenCheck.blts(seen, {DEX_TYPES_Y}, {DEX_TYPE_ROW}))
    ensure
      $Trainer.owned[id] = owned
      $Trainer.formlastseen[id] = last
    end
    battler.pbInitPokemon(poke, 0)
    box = PokemonDataBox.new(battler, false, viewport)
    begin
      ZScreenCheck.watch(box.bitmap, seen)
      seen.clear
      box.refresh
      shown.push(ZScreenCheck.blts(seen, {BATTLE_BOX_TYPES_Y}, {TYPE_ROW}))
    ensure
      box.dispose
    end
    info = nil
    if form == 0
      advanced.instance_variable_set(:@species, id)
      advanced.instance_variable_set(:@infoPages, 3)
      lines = advanced.getInfo
      info = [advanced.instance_variable_get(:@type1), advanced.instance_variable_get(:@type2),
              lines[2][1], [lines[2][3], lines[2][4], lines[2][5]].compact.join(" ")]
    end
    rows.push([name, form, shown, info])
  end
ensure
  summary.pbEndScene
  relearner.pbEndScene
  pbDisposeSpriteHash(sprites)
  viewport.dispose
end
rows
"""


def screen_moves_source(names: list[str]) -> str:
    return f"""
seen = []
poke = ZScreenCheck.pokemon
names = {ruby_list(names)}
ids = names.map {{ |name| getConst(PBMoves, name) }}
summary = ZScreenCheck.capture(PokemonSummaryScene.new, seen)
summary.pbStartScene([poke], 0)
relearner = ZScreenCheck.capture(MoveRelearnerScene.new, seen)
relearner.pbStartScene(poke, ids.map {{ |id| [id, ""] }})
viewport = Viewport.new(0, 0, Graphics.width, Graphics.height)
viewport.z = 99999
buttons = ZScreenCheck.capture(FightMenuButtons.new(0, nil, viewport), seen)
ZScreenCheck.watch(buttons.bitmap, seen)
rows = []
begin
  ZScreenCheck.watch(summary.instance_variable_get(:@sprites)["overlay"].bitmap, seen)
  commands = relearner.instance_variable_get(:@sprites)["commands"]
  ids.each_with_index do |id, index|
    poke.instance_variable_set(:@moves, [PBMove.new(id)])
    seen.clear
    summary.drawPageFour(poke)
    listed = [ZScreenCheck.images(seen, "Graphics/Pictures/types").map {{ |y| y / {TYPE_ROW} }},
              ZScreenCheck.texts(seen).grep(/^\\d+\\/\\d+$/)]
    seen.clear
    summary.drawSelectedMove(poke, 0, id)
    detail = [ZScreenCheck.texts(seen)[-2, 2],
              ZScreenCheck.images(seen, "Graphics/Pictures/category").map {{ |y| y / {TYPE_ROW} }},
              ZScreenCheck.described(seen)]
    cut = [ZScreenCheck.cut(seen)]
    commands.index = index
    seen.clear
    relearner.pbDrawMoveList
    slot = index - commands.top_item
    texts = ZScreenCheck.texts(seen)
    relearned = [[ZScreenCheck.images(seen, "Graphics/Pictures/types").map {{ |y| y / {TYPE_ROW} }}[slot]],
                 [texts.grep(/^\\d+\\/\\d+$/)[slot]],
                 [texts[texts.index("POTENCIA") + 1], texts[texts.index("PRECISIÓN") + 1]],
                 ZScreenCheck.images(seen, "Graphics/Pictures/category").map {{ |y| y / {TYPE_ROW} }},
                 ZScreenCheck.described(seen)]
    cut.push(ZScreenCheck.cut(seen))
    battle = [id, 0, 0, 0].map {{ |move| PokeBattle_Move.pbFromPBMove(nil, PBMove.new(move)) }}
    seen.clear
    buttons.refresh(0, battle, 0)
    fought = [seen.select {{ |e| e[0] == "blt" && e[3] == {BATTLE_SELECTED_X} }}.map {{ |e| e[4] / {BUTTON_ROW} }},
              ZScreenCheck.blts(seen, {BATTLE_TYPE_Y}, {TYPE_ROW}),
              ZScreenCheck.texts(seen).grep(/^PP: /).map {{ |t| t.sub("PP: ", "") }}]
    rows.push([names[index], listed, detail, relearned, fought, cut])
  end
ensure
  summary.pbEndScene
  relearner.pbEndScene
  buttons.dispose
  viewport.dispose
end
rows
"""


SCREEN_MACHINES_SOURCE = """
adapter = PokemonMartAdapter.new
(1..PBItems.maxValue).select { |item| pbIsMachine?(item) }.map do |item|
  move = $ItemData[item][ITEMMACHINE]
  [getConstantName(PBItems, item), getConstantName(PBMoves, move),
   pbGetMessage(MessageTypes::ItemDescriptions, item), adapter.getDescription(item),
   pbGetMessage(MessageTypes::MoveDescriptions, move)]
end
"""


def batches[T](items: list[T], size: int) -> list[list[T]]:
    return [items[start : start + size] for start in range(0, len(items), size)]


def shown_types(types: list[Any]) -> list[Any]:
    return types[:1] if len(types) == 2 and types[0] == types[1] else types


def shown_power(power: int) -> str:
    if power <= 1:
        return "???" if power == 1 else "---"
    return str(power)


def check_screen_species(session: Session, result: CheckResult, data: dict[str, Any]) -> None:
    entries = {(entry["species"], entry["form"]): entry for entry in data["species"]}
    type_id = constant_ids(session, "PBTypes", {t for e in entries.values() for t in e["types"]})
    ability_names = dict(
        eval_json(
            session,
            f"{ruby_list(sorted({a for e in entries.values() for a in e['abilities'] or []}))}"
            ".map { |name| [name, PBAbilities.getName(getConst(PBAbilities, name))] }",
        )
    )
    screens = ("summary", "relearner", "PC", "Pokédex", "battle data box")
    wrong: list[str] = []
    read = 0
    advanced = 0
    abilities_short: list[str] = []
    for batch in batches(list(entries), SCREEN_SPECIES_BATCH):
        for name, form, shown, info in eval_json(session, screen_species_source(batch)):
            read += 1
            entry = entries[(name, form)]
            label = f"{name} form {form} ({entry['pokemon']})"
            wanted = [type_id[t] for t in entry["types"]]
            for screen, types in zip(screens, shown, strict=True):
                if types != wanted:
                    mismatch(result, wrong, f"{label} {screen} types {types}, data {wanted}")
            if info is None:
                continue
            advanced += 1
            type1, type2, stats_line, abilities_line = info
            if shown_types([type1, type2]) != wanted:
                mismatch(result, wrong, f"{label} Advanced Pokédex types {[type1, type2]}")
            stats = entry["stats"]
            wanted_stats = [*(stats[index] for index in STATS_SHOWN), sum(stats)]
            if [int(n) for n in re.findall(r"\d+", stats_line)] != wanted_stats:
                mismatch(result, wrong, f"{label} Advanced Pokédex {stats_line!r}, data {stats}")
            regular = [ability_names[a] for a in entry["abilities"] or []]
            if any(ability not in abilities_line for ability in regular):
                abilities_short.append(label)
    result.expect(
        not wrong and read == len(entries),
        f"{read} species-forms on the summary, relearner, PC, Pokédex entry and battle data box, "
        f"and {advanced} "
        f"base forms' types and base stats on the Advanced Pokédex, against the data file, "
        f"{len(wrong)} differ",
    )
    result.see(
        f"Advanced Pokédex abilities missing an official regular ability for "
        f"{len(abilities_short)} base forms (it reads the words as bytes; the run's abilities "
        f"are the Advanced Pokédex's own entry), e.g. {', '.join(abilities_short[:5])}"
    )


def check_screen_moves(session: Session, result: CheckResult, data: dict[str, Any]) -> None:
    moves = {entry["move"]: entry for entry in data["moves"]}
    type_id = constant_ids(session, "PBTypes", {entry["type"] for entry in moves.values()})
    wrong: list[str] = []
    cut_names: list[str] = []
    read = 0
    for batch in batches(list(moves), SCREEN_MOVES_BATCH):
        for name, listed, detail, relearned, fought, cut in eval_json(
            session, screen_moves_source(batch)
        ):
            read += 1
            if any(cut):
                cut_names.append(name)
            entry = moves[name]
            pp = f"{entry['pp']}/{entry['pp']}"
            accuracy = "---" if entry["accuracy"] == 0 else str(entry["accuracy"])
            power = None if entry["power"] is None else shown_power(entry["power"])
            kind = [type_id[entry["type"]]]
            description = [entry["description"]]
            seen = {
                "summary list": (listed[0], listed[1]),
                "summary detail": (detail[0], detail[1], detail[2]),
                "relearner": tuple(relearned),
                "battle": (fought[0], fought[1], fought[2]),
            }
            wanted = {
                "summary list": (kind, [pp]),
                "summary detail": (
                    [power or detail[0][0], accuracy],
                    [entry["category"]],
                    description,
                ),
                "relearner": (
                    kind,
                    [pp],
                    [power or relearned[2][0], accuracy],
                    [entry["category"]],
                    description,
                ),
                "battle": (kind, kind, [pp]),
            }
            if name in NOT_ON_BUTTONS:
                del seen["battle"]
            for screen, values in seen.items():
                if list(values) != list(wanted[screen]):
                    mismatch(result, wrong, f"{name} {screen} {values}, data {wanted[screen]}")
    result.expect(
        not wrong and read == len(moves),
        f"{read} moves on the summary's list and detail, the relearner and the battle's buttons "
        f"against the data file (type, PP, power, accuracy, category, description), "
        f"{len(wrong)} differ",
    )
    result.see(
        f"{len(cut_names)} descriptions run past the five lines the summary and the relearner "
        f"show, so their end is cut: {', '.join(cut_names)}"
    )


def check_screen_machines(session: Session, result: CheckResult, data: dict[str, Any]) -> None:
    descriptions = {entry["move"]: entry["description"] for entry in data["moves"]}
    machines = eval_json(session, SCREEN_MACHINES_SOURCE)
    wrong: list[str] = []
    official = 0
    for item, move, bag, mart, own in machines:
        wanted = descriptions.get(move, own)
        official += move in descriptions
        if bag != wanted or mart != wanted:
            mismatch(result, wrong, f"{item} ({move}) bag {bag!r}, mart {mart!r}, want {wanted!r}")
    result.expect(
        machines and not wrong,
        f"{len(machines)} TMs and HMs in the bag and the mart describe the move they teach "
        f"({official} official, from the data file), {len(wrong)} differ",
    )
    taught = {item: (move, bag) for item, move, bag, *_ in machines}
    move, bag = taught.get(CUT_MACHINE, (None, None))
    result.expect(
        move == "CUT" and bag == descriptions["CUT"],
        f"{CUT_MACHINE} teaches {move} and reads {bag!r}",
    )


def check_screens(session: Session, result: CheckResult) -> None:
    data = official_data()
    random_types = eval_json(session, f"{SCREEN_HELPER_SOURCE}\nrandom_types_enabled?")
    result.expect(random_types is False, f"random types {'on' if random_types else 'off'}")
    check_screen_species(session, result, data)
    check_screen_moves(session, result, data)
    check_screen_machines(session, result, data)


EVOLUTION_MAKE_SOURCE = """
make = lambda do |name, form|
  mon = PokeBattle_Pokemon.allocate
  mon.instance_variable_set(:@species, getConst(PBSpecies, name))
  mon.instance_variable_set(:@form, form)
  mon.forceForm(form)
  mon.instance_variable_set(:@eggsteps, 0)
  mon.instance_variable_set(:@item, 0)
  mon.instance_variable_set(:@moves, Array.new(4) { PBMove.new(0) })
  mon.instance_variable_set(:@personalID, 0)
  mon.instance_variable_set(:@happiness, 0)
  mon.instance_variable_set(:@beauty, 0)
  mon.instance_variable_set(:@attack, 0)
  mon.instance_variable_set(:@defense, 0)
  def mon.level
    100
  end
  mon
end
"""


def evolution_pairs(pairs: list[tuple[str, int]] | list[list[Any]]) -> str:
    return "[" + ", ".join(f"[{json.dumps(name)}, {form}]" for name, form, *_ in pairs) + "]"


def evolution_rows_source(sources: list[tuple[str, int]]) -> str:
    return (
        EVOLUTION_MAKE_SOURCE + f"{evolution_pairs(sources)}.map do |name, form|\n"
        "  mon = make.call(name, form)\n"
        "  rows = pbGetEvolvedFormData(mon.species).map { |m, p, t| [m, p, getConstantName(PBSpecies, t)] }\n"
        "  yielded = []\n"
        "  send(:pbCheckEvolutionEx, mon) { |p, m, l, t| yielded.push(getConstantName(PBSpecies, t)); -1 }\n"
        "  [name, form, mon.form, rows, yielded]\n"
        "end"
    )


def evolution_handlers_source(names: list[str]) -> str:
    return (
        f"{ruby_list(names)}.map do |name|\n"
        f"  {ruby_list(list(EVOLUTION_FORM_FIELDS))}.any? {{ |f| "
        "MultipleForms.hasFunction?(getConst(PBSpecies, name), f) } ? true : false\n"
        "end"
    )


def evolution_entry_source(samples: list[list[Any]]) -> str:
    rows = ", ".join(
        f"[{json.dumps(name)}, {form}, {method}, {param}]"
        for name, form, method, param, _ in samples
    )
    return (
        EVOLUTION_MAKE_SOURCE
        + "named = lambda { |id| id > 0 ? getConstantName(PBSpecies, id) : nil }\n"
        f"[{rows}].map do |name, form, method, param|\n"
        "  mon = make.call(name, form)\n"
        "  if method == PBEvolution::Trade\n"
        "    original = send(:z_evolution_check_evolution_ex, mon) { |p, e, l, t| e == method ? t : -1 }\n"
        "    answer = send(:pbTradeCheckEvolution, mon, make.call(name, form))\n"
        "  elsif method == PBEvolution::Item\n"
        "    original = send(:z_evolution_check_evolution_ex, mon) { |p, e, l, t| "
        "pbMiniCheckEvolutionItem(p, e, l, t, param) }\n"
        "    answer = send(:pbCheckEvolution, mon, param)\n"
        "  else\n"
        "    original = send(:z_evolution_check_evolution_ex, mon) { |p, e, l, t| "
        "pbMiniCheckEvolution(p, e, l, t) }\n"
        "    answer = send(:pbCheckEvolution, mon)\n"
        "  end\n"
        "  [named.call(original), named.call(answer)]\n"
        "end"
    )


def check_evolutions(session: Session, result: CheckResult) -> None:
    count = len(log_lines(session, EVOLUTION_LINE))
    result.expect(count == 1, f"{count} '{EVOLUTION_LINE}' log lines")
    marked = eval_json(session, "ZPackage.applied?")
    if marked is not True:
        raise CheckError("no game set up by the package is loaded; drive a new game first")
    data = official_data()
    official = {(entry["species"], entry["form"]) for entry in data["species"]}
    names = {entry["species"] for entry in data["species"]}
    level, item, trade, *trades = eval_json(
        session,
        "[PBEvolution::Level, PBEvolution::Item, PBEvolution::Trade, PBEvolution::TradeItem, "
        "PBEvolution::TradeSpecies]",
    )
    sources = sorted(official) + [key for key in EVOLUTION_FORM_SOURCES if key not in official]
    read = eval_json(session, evolution_rows_source(sources))
    targets = sorted({target for *_, rows, _ in read for _, _, target in rows})
    handled = dict(
        zip(targets, eval_json(session, evolution_handlers_source(targets)), strict=True)
    )

    def allowed(target: str, form: int) -> bool:
        return (target, form) in official or ((target, 0) in official and not handled[target])

    wrong: list[str] = []
    yields: dict[tuple[str, int], list[str]] = {}
    blocked: list[list[Any]] = []
    kept: list[list[Any]] = []
    for name, form, held, rows, yielded in read:
        wanted = [target for _, _, target in rows if allowed(target, form)]
        yields[(name, form)] = yielded
        if held != form:
            mismatch(result, wrong, f"{name} form {form} read as form {held}")
        if yielded != wanted:
            mismatch(
                result, wrong, f"{name} form {form} answers {yielded}, the data allows {wanted}"
            )
        if (name, form) not in official:
            continue
        for method, param, target in rows:
            row = [name, form, method, param, target]
            (kept if allowed(target, form) else blocked).append(row)
    result.expect(
        not wrong and len(read) == len(sources),
        f"{len(read)} species-forms' {len(kept) + len(blocked)} evolutions asked through "
        f"pbCheckEvolutionEx, {len(wrong)} answer other than the data file allows",
    )
    outside = sorted({target for *_, target in blocked})
    result.expect(
        bool(blocked) and not any(target in names for target in outside),
        f"{len(blocked)} evolutions of official species-forms blocked, into {len(outside)} species "
        f"outside the data file: {', '.join(outside)}",
    )
    burmy = yields.get(("BURMY", 2), [])
    result.expect("MOTHIM" in burmy, f"Burmy's form 2 still evolves into {burmy}")
    for name in ("PONYTA", "SLOWPOKE"):
        plain, carried = yields.get((name, 0), []), yields.get((name, 1), [])
        result.expect(
            bool(plain) and not carried,
            f"{name} form 0 evolves into {plain}, form 1 into {carried}",
        )
    traded = [row for row in kept + blocked if row[2] in (trade, *trades)]
    result.see(f"{len(traded)} trade evolutions of official species-forms in the game's data")
    asked = [row for row in blocked if row[2] in (level, item)]
    controls = [row for row in kept if row[2] in (level, item, trade)][::EVOLUTION_CONTROL_STEP]
    answers = eval_json(session, evolution_entry_source(asked + controls))
    caught = 0
    leaked: list[str] = []
    for (name, form, _, _, target), (original, answer) in zip(asked, answers, strict=False):
        caught += original == target
        if answer == target or (answer is not None and answer not in yields[(name, form)]):
            mismatch(result, leaked, f"{name} form {form} evolves into {answer}")
    result.expect(
        caught > 0 and not leaked,
        f"{len(asked)} blocked level and item evolutions asked through pbCheckEvolution at level "
        f"100, {caught} answered by the game without the hook, {len(leaked)} still answered",
    )
    dead = [
        f"{name} form {form} into {target}"
        for (name, form, _, _, target), (_, answer) in zip(
            controls, answers[len(asked) :], strict=True
        )
        if answer is None or answer not in yields[(name, form)]
    ]
    result.expect(
        bool(controls) and not dead,
        f"{len(controls)} allowed level, item and trade evolutions (one in "
        f"{EVOLUTION_CONTROL_STEP}) still answer through pbCheckEvolution and "
        f"pbTradeCheckEvolution, {len(dead)} do not"
        + (f": {', '.join(dead[:SHOWN_MISMATCHES])}" if dead else ""),
    )


CHECKS: dict[str, Callable[[Session, CheckResult], None]] = {
    "package": check_package,
    "settings": check_settings,
    "modes": check_modes,
    "save-mark": check_save_mark,
    "official": check_official,
    "draw": check_draw,
    "draw-reload": check_draw_reload,
    "screens": check_screens,
    "evolutions": check_evolutions,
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
