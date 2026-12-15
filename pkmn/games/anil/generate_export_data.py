# /// script
# requires-python = ">=3.11"
# dependencies = ["rubymarshal==1.2.10"]
# ///

import json
import re
import sys
import unicodedata
from pathlib import Path
from urllib.request import urlopen

from rubymarshal.reader import load

ROOT = Path(__file__).parent
SITE_DATA = ROOT.parent.parent / "site" / "api" / "_lib" / "export" / "data.json"
MOD = ROOT / "src" / "anil" / "mod"
MOD_DATA = MOD / "data"
GAME_DATA = ROOT / "game" / "base" / "es-v4.14" / "Data"
RANDOMIZER_CONFIG = (
    ROOT / "game" / "extracted" / "es-v4.14" / "plugins" / "Random Pokemon & Moves + Randomizer EX (Abilities)" / "000_Config.rb"
)
SHOWDOWN_KINDS = ("species", "abilities", "items", "moves", "natures")
SHOWDOWN_TYPES = {
    "NORMAL", "FIGHTING", "FLYING", "POISON", "GROUND", "ROCK", "BUG", "GHOST", "STEEL",
    "FIRE", "WATER", "GRASS", "ELECTRIC", "PSYCHIC", "ICE", "DRAGON", "DARK", "FAIRY",
}
NON_EVOLUTIONS = {"None", "Shedinja"}
SHOWDOWN_ITEMS = "https://raw.githubusercontent.com/smogon/pokemon-showdown/master/data/items.ts"
UNMODELED_ITEMS_KEPT = {"TINYMUSHROOM"}
SHOWDOWN_ITEM_KEY = re.compile(r"^\t([a-z0-9]+): \{$", re.MULTILINE)


def showdown_id(name: str) -> str:
    return re.sub(r"[^a-z0-9]", "", name.lower())


def symbol(value) -> str:
    return value.name


def attribute(game_object, name: str):
    return game_object.attributes[f"@{name}"]


def read_lines(path: Path) -> list[list[str]]:
    return [line.split() for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]


def showdown_ids() -> dict[str, dict[str, str]]:
    tables: dict[str, dict[str, str]] = {kind: {} for kind in SHOWDOWN_KINDS}
    text = (MOD_DATA / "showdown.txt").read_text(encoding="utf-8")
    for line in text.splitlines():
        kind, game_id, name = line.split(" ", 2)
        tables[kind][game_id] = showdown_id(name)
    return tables


def english_names() -> dict[str, dict[str, str]]:
    tables: dict[str, dict[str, str]] = {"items": {}, "moves": {}}
    for line in (MOD_DATA / "showdown.txt").read_text(encoding="utf-8").splitlines():
        kind, game_id, name = line.split(" ", 2)
        if kind in tables:
            tables[kind][game_id] = name
    return tables


def spanish_key(name: str) -> str:
    return re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFKD", name.lower()))


def by_spanish(game_data: dict, english: dict[str, str]) -> dict[str, str]:
    found: dict[str, tuple[str, set[str]]] = {}
    for game_id, entry in game_data.items():
        if game_id not in english:
            continue
        spanish = str(attribute(entry, "real_name"))
        found.setdefault(spanish_key(spanish), (spanish, set()))[1].add(english[game_id])
    return {spanish: next(iter(names)) for spanish, names in found.values() if len(names) == 1}


def modeled_items() -> set[str]:
    with urlopen(SHOWDOWN_ITEMS, timeout=30) as response:
        text = response.read().decode("utf-8")
    keys = set(SHOWDOWN_ITEM_KEY.findall(text))
    if not keys:
        sys.exit(f"no items found in {SHOWDOWN_ITEMS}")
    return keys


def modeled_names(names: dict[str, str], tm_moves: dict[str, str], modeled: set[str]) -> dict[str, str]:
    return {
        game_id: item
        for game_id, item in names.items()
        if item in modeled or game_id in tm_moves or game_id in UNMODELED_ITEMS_KEPT
    }


def randomlocke_version() -> int:
    source = (MOD / "sources.py").read_text(encoding="utf-8")
    match = re.search(r"^VERSION = (\d+)$", source, re.MULTILINE)
    if not match:
        sys.exit(f"no VERSION in {MOD / 'sources.py'}")
    return int(match.group(1))


def read_marshal(path: Path) -> dict:
    with path.open("rb") as handle:
        return {symbol(key): value for key, value in load(handle).items()}


def fixed_abilities(species: dict, named: dict[str, str]) -> dict[str, dict[str, list[str]]]:
    config = RANDOMIZER_CONFIG.read_text(encoding="utf-8")
    match = re.search(r"SPECIES_WITHOUT_RANDOM_ABS\s*=\s*\[([^\]]*)\]", config)
    if not match:
        sys.exit(f"no SPECIES_WITHOUT_RANDOM_ABS in {RANDOMIZER_CONFIG}")
    return {
        game_id: {
            "base": [symbol(ability) for ability in attribute(species[game_id], "abilities")],
            "hidden": [symbol(ability) for ability in attribute(species[game_id], "hidden_abilities")],
        }
        for game_id in re.findall(r":(\w+)", match.group(1))
        if game_id in named and game_id in species
    }


def species_types(species: dict, mod_types: dict[str, list[str]], named: dict[str, str]) -> dict[str, list[str]]:
    types = {}
    for game_id in named:
        listed = mod_types.get(game_id) or [symbol(kind) for kind in attribute(species[game_id], "types")]
        unknown = [kind for kind in listed if kind not in SHOWDOWN_TYPES]
        if unknown:
            sys.exit(f"{game_id} has types with no Showdown ID: {', '.join(unknown)}")
        types[game_id] = [kind.lower() for kind in listed]
    return types


def parameter(value):
    return symbol(value) if hasattr(value, "name") else value


def evolutions(species: dict, allowed: set[str]) -> dict[str, list[list]]:
    evolutions = {}
    for game_id, data in species.items():
        entries = [
            [symbol(entry[0]), symbol(entry[1]), parameter(entry[2])]
            for entry in attribute(data, "evolutions")
            if len(entry) == 4
            and entry[3] is False
            and symbol(entry[1]) not in NON_EVOLUTIONS
            and symbol(entry[0]) in allowed
        ]
        if entries:
            evolutions[game_id] = entries
    return evolutions


def build() -> dict:
    showdown = showdown_ids()
    mod_types = {line[0]: line[1:] for line in read_lines(MOD_DATA / "types.txt")}
    allowed = {line[0] for line in read_lines(MOD_DATA / "species.txt")}
    species = read_marshal(GAME_DATA / "species.dat")
    items = read_marshal(GAME_DATA / "items.dat")
    moves = read_marshal(GAME_DATA / "moves.dat")
    tm_moves = {
        game_id: symbol(attribute(item, "move"))
        for game_id, item in items.items()
        if game_id.startswith("TM") and attribute(item, "move") is not None
    }
    showdown["items"] = modeled_names(showdown["items"], tm_moves, modeled_items())
    english = english_names()
    return {
        "randomlocke_version": randomlocke_version(),
        "showdown": showdown,
        "types": species_types(species, mod_types, showdown["species"]),
        "fixed_abilities": fixed_abilities(species, showdown["species"]),
        "pockets": {game_id: attribute(item, "pocket") for game_id, item in items.items()},
        "tm_moves": tm_moves,
        "move_types": {game_id: symbol(attribute(move, "type")).lower() for game_id, move in moves.items()},
        "evolutions": evolutions(species, allowed),
        "english_names": {
            **english,
            "items_by_spanish": by_spanish(items, english["items"]),
            "moves_by_spanish": by_spanish(moves, english["moves"]),
        },
    }


def main() -> None:
    data = build()
    site = json.dumps(data, ensure_ascii=False, indent=1) + "\n"
    changed = not SITE_DATA.is_file() or SITE_DATA.read_text(encoding="utf-8") != site
    if changed:
        SITE_DATA.parent.mkdir(parents=True, exist_ok=True)
        SITE_DATA.write_text(site, encoding="utf-8")
    counts = ", ".join(f"{len(table)} {kind}" for kind, table in data["showdown"].items())
    print(
        f"Randomlocke version {data['randomlocke_version']}; Showdown IDs: {counts}; "
        f"{len(data['types'])} species-form types, {len(data['fixed_abilities'])} with fixed abilities, {len(data['pockets'])} item pockets, "
        f"{len(data['tm_moves'])} TM moves, {len(data['move_types'])} move types, {len(data['evolutions'])} species with "
        f"evolutions, {len(data['english_names']['items'])} English item and {len(data['english_names']['moves'])} move names; {'written to' if changed else 'unchanged:'} {SITE_DATA}"
    )


if __name__ == "__main__":
    main()
