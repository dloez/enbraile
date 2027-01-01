import json
import re
from importlib.resources import files
from typing import Any

VERSION = 21
PRELOAD_ORDER = (
    "z_package_json.rb",
    "z_constants.rb",
    "z_abilities.rb",
    "z_official.rb",
    "z_draw.rb",
    "z_evolution.rb",
    "z_items.rb",
    "z_texts.rb",
    "z_random.rb",
    "z_more_machines.rb",
    "z_machines.rb",
    "z_nests.rb",
    "z_bosses.rb",
    "z_battle_calls.rb",
    "z_stones.rb",
    "z_nuzlocke.rb",
    "z_grey.rb",
    "z_captures.rb",
    "z_replacing.rb",
    "z_strong.rb",
    "z_level_caps.rb",
    "z_closed.rb",
    "z_fossils.rb",
    "z_digs.rb",
    "z_eggs.rb",
    "z_nicknames.rb",
    "z_trades.rb",
    "z_menus.rb",
    "z_move_text.rb",
    "z_fight_cursor.rb",
    "z_autosave.rb",
    "z_shops.rb",
    "z_drops.rb",
    "z_battle_items.rb",
    "z_rewards.rb",
    "z_shinies.rb",
    "z_fallen.rb",
    "z_sync.rb",
    "z_trainers.rb",
    "z_trainer_ai.rb",
    "z_battle_mark.rb",
    "z_replays.rb",
    "z_fights.rb",
    "z_settings.rb",
    "z_gifts.rb",
    "z_team_changes.rb",
    "z_actions.rb",
    "z_removed.rb",
    "z_submit.rb",
    "z_prison.rb",
    "z_options.rb",
    "z_companion.rb",
    "z_points_left.rb",
    "z_sprites.rb",
    "z_update.rb",
    "z_checkup.rb",
    "z_package.rb",
)
VERSION_FILE = "z_package_version.rb"
OFFICIAL_FILE = "z_official_data.rb"
OFFICIAL_DATA = "official.json"
STRETCHES_FILE = "z_stretch_data.rb"
STRETCHES_DATA = "trainer_stretches.json"
SETTINGS_FILE = "z_settings.json"
PLAYER_FILE = "z_player.json"
DEFAULT_SETTINGS = "default_settings.json"


def version_source() -> bytes:
    return (
        f'module ZPackageVersion\n  VERSION = {VERSION}\n  SETTINGS_FILE = "{SETTINGS_FILE}"\nend\n'
    ).encode()


def ruby_literal(value: Any) -> str:
    if value is None:
        return "nil"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, int):
        return str(value)
    if isinstance(value, str):
        return "'" + value.replace("\\", "\\\\").replace("'", "\\'") + "'"
    return "[" + ", ".join(ruby_literal(item) for item in value) + "]"


def official_data() -> dict[str, Any]:
    return json.loads((files("z.package") / "data" / OFFICIAL_DATA).read_text(encoding="utf-8"))


def drawable(entry: dict[str, Any]) -> bool:
    return not entry["battle_only"] and not entry["mega"]


def evolved_totals(species: list[dict[str, Any]]) -> dict[str, int]:
    children: dict[str, set[str]] = {}
    totals: dict[str, int] = {}
    for entry in species:
        if entry["evolves_from"] is not None:
            children.setdefault(entry["evolves_from"], set()).add(entry["species"])
        if drawable(entry):
            totals[entry["species"]] = max(totals.get(entry["species"], 0), sum(entry["stats"]))

    def highest(name: str) -> int:
        return max([0, *(max(totals[child], highest(child)) for child in children.get(name, ()))])

    return {name: highest(name) for name in totals}


def draw_rows(data: dict[str, Any]) -> tuple[list[list[Any]], list[list[Any]]]:
    evolved = evolved_totals(data["species"])
    draws = [
        [s["species"], s["form"], sum(s["stats"]), max(sum(s["stats"]), evolved[s["species"]])]
        for s in data["species"]
        if drawable(s)
    ]
    megas = [[s["species"], s["form"]] for s in data["species"] if s["mega"]]
    return draws, megas


def showdown_id(text: str) -> str:
    return re.sub("[^a-z0-9]", "", text.lower())


NAMED_BASE_FORMS = frozenset({"pumpkaboo-small", "gourgeist-small"})


def showdown_row(entry: dict[str, Any]) -> list[Any]:
    name = entry["pokemon"]
    inner = showdown_id(entry["species"])
    base, _, rest = name.partition("-")
    if entry["form"] == 0 and name not in NAMED_BASE_FORMS:
        return [
            entry["species"],
            0,
            inner if rest and showdown_id(base) == inner else showdown_id(name),
            "",
        ]
    suffix = "-".join(part.capitalize() for part in rest.split("-")) if rest else ""
    return [entry["species"], entry["form"], showdown_id(name), suffix]


def official_source() -> bytes:
    data = official_data()
    draws, megas = draw_rows(data)
    species = [
        [s["species"], s["form"], s["types"], s["stats"], s["abilities"], s["hidden"]]
        for s in data["species"]
    ]
    moves = [
        [
            m["move"],
            int(m["function"], 16),
            m["power"],
            m["type"],
            m["category"],
            m["accuracy"],
            m["pp"],
            m["effect_chance"],
            m["priority"],
            m["description"],
            m["target"],
            m["ghost_target"],
        ]
        for m in data["moves"]
    ]
    lines = ["module ZOfficialData", "  SPECIES = ["]
    lines += [f"    {ruby_literal(row)}," for row in species]
    added = [[a["ability"], a["id"], a["name"], a["description"]] for a in data["added_abilities"]]
    lines += ["  ]", f"  ABILITIES = {ruby_literal(data['abilities'])}"]
    lines += [f"  SPECIES_BOUND_ABILITIES = {ruby_literal(data['species_bound_abilities'])}"]
    lines += [f"  OWN_SPECIES_ABILITIES = {ruby_literal(data['own_species_abilities'])}"]
    lines += [f"  OWN_SPECIES_HOLDERS = {ruby_literal(data['own_species_holders'])}"]
    lines += [f"  ABILITY_MAX_VALUE = {data['ability_max_value']}", "  ADDED_ABILITIES = ["]
    lines += [f"    {ruby_literal(row)}," for row in added]
    lines += ["  ]", f"  METRONOME_MOVES = {ruby_literal(data['metronome_moves'])}"]
    lines += [f"  DANCE_MOVES = {ruby_literal(data['dance_moves'])}"]
    lines += [f"  SOUND_MOVES = {ruby_literal(data['sound_moves'])}"]
    lines += [f"  DEFROST_MOVES = {ruby_literal(data['defrost_moves'])}"]
    lines += [f"  CONTACT_MOVES = {ruby_literal(data['contact_moves'])}"]
    move_flags = [[flag, names] for flag, names in data["move_flags"].items()]
    lines += [f"  MOVE_FLAGS = {ruby_literal(move_flags)}"]
    lines += [f"  HIGH_CRITICAL_MOVES = {ruby_literal(data['high_critical_moves'])}"]
    lines += [f"  KINGS_ROCK_MOVES = {ruby_literal(data['kings_rock_moves'])}"]
    lines += [f"  MINIMIZE_MOVES = {ruby_literal(data['minimize_moves'])}"]
    lines += [f"  FAIL_MIMIC_MOVES = {ruby_literal(data['fail_mimic_moves'])}"]
    lines += [f"  FAIL_ENCORE_MOVES = {ruby_literal(data['fail_encore_moves'])}"]
    lines += [f"  NO_SLEEP_TALK_MOVES = {ruby_literal(data['no_sleep_talk_moves'])}"]
    lines += [f"  NO_ASSIST_MOVES = {ruby_literal(data['no_assist_moves'])}"]
    lines += [f"  MOVE_DURATIONS = {ruby_literal(data['move_durations'])}"]
    lines += [f"  THAWS_TARGET_MOVES = {ruby_literal(data['thaws_target_moves'])}"]
    lines += [f"  SHEER_FORCE_MOVES = {ruby_literal(data['sheer_force_moves'])}"]
    lines += [f"  SELF_EFFECT_MOVES = {ruby_literal(data['self_effect_moves'])}"]
    lines += [f"  PARENTAL_BOND_EXCLUDED = {ruby_literal(data['parental_bond_excluded'])}"]
    lines += [f"  PRESSURE_MOVES = {ruby_literal(data['pressure_moves'])}"]
    lines += [f"  SIDE_BOUNCED_MOVES = {ruby_literal(data['side_bounced_moves'])}"]
    lines += [f"  KLUTZ_ITEMS = {ruby_literal(data['klutz_items'])}"]
    lines += [f"  HIDDEN_POWER_TYPES = {ruby_literal(data['hidden_power_types'])}"]
    flags = [[flag, names] for flag, names in data["ability_flags"].items()]
    lines += [f"  ABILITY_FLAGS = {ruby_literal(flags)}", "  MOVES = ["]
    lines += [f"    {ruby_literal(row)}," for row in moves]
    lines += ["  ]", "  DRAWS = ["]
    lines += [f"    {ruby_literal(row)}," for row in draws]
    lines += ["  ]", "  MEGAS = ["]
    lines += [f"    {ruby_literal(row)}," for row in megas]
    stones = [[s["stone"], s["species"], s["form"]] for s in data["mega_stones"]]
    lines += ["  ]", "  MEGA_STONES = ["]
    lines += [f"    {ruby_literal(row)}," for row in stones]
    lines += ["  ]", "  SHOWDOWN_SPECIES = ["]
    lines += [f"    {ruby_literal(showdown_row(s))}," for s in data["species"]]
    showdown_moves = [[m["move"], m["showdown"]] for m in data["moves"]]
    lines += ["  ]", f"  SHOWDOWN_MOVES = {ruby_literal(showdown_moves)}"]
    lines += [f"  SHOWDOWN_ABILITIES = {ruby_literal(sorted(data['showdown_abilities'].items()))}"]
    stone_ids = sorted({(s["stone"], s["showdown"]) for s in data["mega_stones"] if s["showdown"]})
    lines += [f"  SHOWDOWN_STONES = {ruby_literal([list(row) for row in stone_ids])}"]
    lines += [f"  LEGENDARIES = {ruby_literal(data['legendaries'])}", "end", ""]
    return "\n".join(lines).encode()


def trainer_stretches() -> list[list[Any]]:
    return json.loads((files("z.package") / "data" / STRETCHES_DATA).read_text(encoding="utf-8"))


def stretches_source() -> bytes:
    rows = [f"    {ruby_literal(row)}," for row in trainer_stretches()]
    return "\n".join(["module ZStretchData", "  TRAINERS = [", *rows, "  ]", "end", ""]).encode()


def default_settings_bytes() -> bytes:
    return (files("z.package") / DEFAULT_SETTINGS).read_bytes()


def default_settings() -> dict[str, Any]:
    return json.loads(default_settings_bytes())


def package_files() -> dict[str, bytes]:
    package = files("z.package") / "ruby"
    sources = {name: (package / name).read_bytes() for name in PRELOAD_ORDER}
    return {
        VERSION_FILE: version_source(),
        OFFICIAL_FILE: official_source(),
        STRETCHES_FILE: stretches_source(),
        **sources,
        SETTINGS_FILE: default_settings_bytes(),
    }


def preload_scripts() -> list[str]:
    return [VERSION_FILE, OFFICIAL_FILE, STRETCHES_FILE, *PRELOAD_ORDER]
