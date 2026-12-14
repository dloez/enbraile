import base64
import csv
import hashlib
import io
import json
import re
import subprocess
import sys
import tarfile
import tempfile
import urllib.error
import urllib.request
from collections import Counter, defaultdict
from collections.abc import Callable, Iterable
from functools import cache
from pathlib import Path
from typing import Any

PROJECT_ROOT = Path(__file__).resolve().parents[3]
DEFAULT_PBS = PROJECT_ROOT / "game" / "base" / "es-v2.19" / "PBS"
DEFAULT_SCRIPTS = PROJECT_ROOT / "game" / "extracted" / "es-v2.19" / "scripts"
MOVE_EFFECTS = "083_PokeBattle_MoveEffects.rb"
TARGETS_SCRIPT = "077_PBTargets.rb"
MEGA_SCRIPTS = ("123_Pokemon_MultipleForms.rb", "124_Pokemon_MegaEvolution.rb")
DATA_FILE = Path(__file__).resolve().parent / "data" / "official.json"
POKEAPI_COMMIT = "bc92d3b6029ef1abe9e7ad424c400b338f3c11fe"
POKEAPI_CSV = (
    f"https://raw.githubusercontent.com/PokeAPI/pokeapi/{POKEAPI_COMMIT}/data/v2/csv/{{name}}.csv"
)
SITE_LOCK = PROJECT_ROOT.parents[1] / "site" / "package-lock.json"
SHOWDOWN_PACKAGE = "node_modules/@pkmn/dex"
SHOWDOWN_DOCKERFILE = PROJECT_ROOT.parents[1] / "showdown" / "Dockerfile"
SHOWDOWN_SOURCE = (
    "https://raw.githubusercontent.com/smogon/pokemon-showdown/{commit}/data/mods/{mod}/{name}.ts"
)
SHOWDOWN_DATA = "https://raw.githubusercontent.com/smogon/pokemon-showdown/{commit}/data/{name}.ts"
SERVER_COMMIT = re.compile(r"^ARG SERVER_COMMIT=(\w+)$", re.MULTILINE)
MOD_INHERIT = re.compile(r"\binherit: '(\w+)'")
SHOWDOWN_STATS = ("hp", "atk", "def", "spe", "spa", "spd")
SHOWDOWN_CATEGORY = {"Physical": 0, "Special": 1, "Status": 2}
SHOWDOWN_FORMS = {"minior-red-meteor": "minior-meteor"}
SHOWDOWN_SLOTS = {"0": (1, False), "1": (2, False), "H": (3, True)}
SHOWDOWN_TARGETS = {
    "normal": "SingleNonUser",
    "any": "SingleNonUser",
    "adjacentFoe": "SingleOpposing",
    "randomNormal": "RandomOpposing",
    "allAdjacentFoes": "AllOpposing",
    "allAdjacent": "AllNonUsers",
    "adjacentAlly": "Partner",
    "adjacentAllyOrSelf": "UserOrPartner",
}
SHOWDOWN_NO_TARGETS = ("self", "scripted", "allySide", "allyTeam", "foeSide", "all")
Z_NO_TARGETS = ("NoTarget", "User", "UserSide", "BothSides", "OpposingSide")
SHOWDOWN_READER = """
const dex = require(process.argv[1]).Dex.forGen(7);
const HIDDEN_POWER_STATS = ["hp", "atk", "def", "spe", "spa", "spd"];
const asked = JSON.parse(require("fs").readFileSync(0, "utf8"));
const mods = JSON.parse(process.argv[5]).map((file) => require(file).Moves);
const secondariesOf = (entry) => {
  for (const mod of mods) {
    const own = mod[entry.id];
    if (own && (Object.hasOwn(own, "secondary") || Object.hasOwn(own, "secondaries"))) {
      return own.secondaries || own.secondary ? entry.secondaries : null;
    }
  }
  return entry.secondaries;
};
const species = {};
for (const names of asked) {
  for (const name of names) {
    const found = dex.species.get(name);
    if (found.exists) {
      species[names[0]] = {
        num: found.num,
        types: found.types,
        stats: found.baseStats,
        abilities: found.abilities,
        battleOnly: Boolean(found.battleOnly),
      };
      break;
    }
  }
}
const moves = [];
for (const move of dex.moves.all()) {
  moves.push({
    name: move.name,
    num: move.num,
    type: move.type,
    category: move.category,
    power: move.basePower,
    accuracy: move.accuracy,
    pp: move.pp,
    priority: move.priority,
    target: move.target,
    nonGhostTarget: move.nonGhostTarget || null,
    metronome: (!move.isNonstandard || move.isNonstandard === "Unobtainable") && Boolean(move.flags.metronome),
    secondaries: secondariesOf(move) || [],
  });
}
const flagged = (all, flag) =>
  all.filter((entry) => entry.num > 0 && entry.flags[flag]).map((entry) => ({name: entry.name, gen: entry.gen}));
const dance = flagged(dex.moves.all(), "dance");
const sound = flagged(dex.moves.all(), "sound");
const defrost = flagged(dex.moves.all(), "defrost");
const contact = flagged(dex.moves.all(), "contact");
const minimize = flagged(dex.moves.all(), "minimize");
const failMimic = flagged(dex.moves.all(), "failmimic");
const failEncore = flagged(dex.moves.all(), "failencore");
const noSleepTalk = dex.moves
  .all()
  .filter((entry) => entry.num > 0 && (entry.flags.nosleeptalk || entry.flags.charge))
  .map((entry) => ({name: entry.name, gen: entry.gen}));
const noAssist = flagged(dex.moves.all(), "noassist");
const durations = {};
for (const id of JSON.parse(process.argv[3])) durations[id] = dex.moves.get(id).condition.duration;
const thaws = dex.moves
  .all()
  .filter((entry) => entry.num > 0 && entry.thawsTarget)
  .map((entry) => ({name: entry.name, gen: entry.gen}));
const secondary = dex.moves
  .all()
  .filter((entry) => entry.num > 0 && secondariesOf(entry))
  .map((entry) => ({name: entry.name, gen: entry.gen}));
const selfEffect = dex.moves
  .all()
  .filter(
    (entry) =>
      entry.num > 0 &&
      ((secondariesOf(entry) && secondariesOf(entry).every((effect) => effect.self)) ||
        (entry.self && entry.self.chance))
  )
  .map((entry) => ({name: entry.name, gen: entry.gen}));
const bond = ["noparentalbond", "charge", "futuremove"].flatMap((flag) => flagged(dex.moves.all(), flag));
const pressure = dex.moves
  .all()
  .filter((entry) => entry.num > 0 && (entry.target === "all" || entry.flags.mustpressure))
  .map((entry) => ({name: entry.name, gen: entry.gen}));
const bounced = dex.moves
  .all()
  .filter((entry) => entry.num > 0 && entry.target === "foeSide" && entry.flags.reflectable)
  .map((entry) => ({name: entry.name, gen: entry.gen}));
const klutz = dex.items
  .all()
  .filter((entry) => entry.num > 0 && entry.ignoreKlutz)
  .map((entry) => ({name: entry.name, gen: entry.gen}));
const hiddenPower = [];
for (let index = 0; index < 64; index++) {
  const ivs = {};
  HIDDEN_POWER_STATS.forEach((stat, bit) => { ivs[stat] = (index >> bit) & 1; });
  hiddenPower.push(dex.getHiddenPower(ivs).type);
}
const abilityFlags = {};
for (const flag of JSON.parse(process.argv[2])) abilityFlags[flag] = flagged(dex.abilities.all(), flag);
const moveFlags = {};
for (const flag of JSON.parse(process.argv[4])) {
  moveFlags[flag] = flagged(dex.moves.all().filter((entry) => !entry.realMove), flag);
}
const critical = dex.moves
  .all()
  .filter((entry) => entry.num > 0 && !entry.realMove && entry.critRatio > 1)
  .map((entry) => ({name: entry.name, gen: entry.gen, critRatio: entry.critRatio}));
const kingsRock = dex.moves
  .all()
  .filter(
    (entry) =>
      entry.num > 0 &&
      !entry.realMove &&
      !entry.isZ &&
      entry.category !== "Status" &&
      !(secondariesOf(entry) || []).some((effect) => effect.volatileStatus === "flinch")
  )
  .map((entry) => ({name: entry.name, gen: entry.gen}));
const abilities = dex.abilities.all().filter((entry) => entry.num > 0).map((entry) => ({name: entry.name, num: entry.num}));
const megaStones = dex.items
  .all()
  .filter((entry) => entry.megaStone)
  .map((entry) => ({id: entry.id, species: Object.keys(entry.megaStone).map((name) => dex.species.get(name).baseSpecies)}));
process.stdout.write(JSON.stringify({species, moves, abilities, megaStones, dance, sound, defrost, contact, minimize, failMimic, failEncore, noSleepTalk, noAssist, durations, thaws, secondary, selfEffect, bond, pressure, bounced, klutz, hiddenPower, abilityFlags, moveFlags, critical, kingsRock}));
"""
ABILITY_FLAGS = (
    "noreceiver",
    "notrace",
    "failroleplay",
    "failskillswap",
    "noentrain",
    "cantsuppress",
)
DURATION_MOVES = ("disable", "taunt", "encore")
MOVE_FLAGS = (
    "protect",
    "reflectable",
    "snatch",
    "mirror",
    "powder",
    "bite",
    "punch",
    "sound",
    "pulse",
    "bullet",
    "bypasssub",
    "gravity",
    "heal",
)
HIGH_CRITICAL_RATIO = 2
LAST_GENERATION = 7
LAST_VERSION_GROUP = 18
LETS_GO = "19"
FIRST_POKEAPI_SPECIAL_ID = 10000
SPANISH = "7"
ENGLISH = "9"
STAT_ORDER = ("1", "2", "3", "6", "4", "5")
CATEGORY = {"2": 0, "3": 1, "1": 2}
ALWAYS = (None, 100)
Z_ALWAYS = (0, 100)
SPECIES_ALIASES = {"nidoran-f": "NIDORANfE", "nidoran-m": "NIDORANmA"}
MOVE_ALIASES = {
    "feint-attack": "FAINTATTACK",
    "high-jump-kick": "HIJUMPKICK",
    "smelling-salts": "SMELLINGSALT",
    "forests-curse": "FORESTCURSE",
    "chatter": "CHATTERI",
}
FORMS = {
    "venusaur-mega": ("VENUSAUR", 1),
    "charizard-mega-x": ("CHARIZARD", 1),
    "charizard-mega-y": ("CHARIZARD", 2),
    "blastoise-mega": ("BLASTOISE", 1),
    "beedrill-mega": ("BEEDRILL", 1),
    "pidgeot-mega": ("PIDGEOT", 1),
    "raticate-alola": ("RATICATE", 1),
    "raichu-alola": ("RAICHU", 1),
    "sandslash-alola": ("SANDSLASH", 1),
    "ninetales-alola": ("NINETALES", 1),
    "dugtrio-alola": ("DUGTRIO", 1),
    "persian-alola": ("PERSIAN", 1),
    "alakazam-mega": ("ALAKAZAM", 1),
    "golem-alola": ("GOLEM", 1),
    "slowbro-mega": ("SLOWBRO", 2),
    "muk-alola": ("MUK", 1),
    "gengar-mega": ("GENGAR", 1),
    "exeggutor-alola": ("EXEGGUTOR", 1),
    "marowak-alola": ("MAROWAK", 1),
    "kangaskhan-mega": ("KANGASKHAN", 1),
    "pinsir-mega": ("PINSIR", 1),
    "gyarados-mega": ("GYARADOS", 1),
    "aerodactyl-mega": ("AERODACTYL", 1),
    "ampharos-mega": ("AMPHAROS", 1),
    "steelix-mega": ("STEELIX", 1),
    "scizor-mega": ("SCIZOR", 1),
    "heracross-mega": ("HERACROSS", 1),
    "houndoom-mega": ("HOUNDOOM", 1),
    "tyranitar-mega": ("TYRANITAR", 1),
    "sceptile-mega": ("SCEPTILE", 1),
    "blaziken-mega": ("BLAZIKEN", 1),
    "swampert-mega": ("SWAMPERT", 1),
    "gardevoir-mega": ("GARDEVOIR", 1),
    "sableye-mega": ("SABLEYE", 1),
    "aggron-mega": ("AGGRON", 1),
    "medicham-mega": ("MEDICHAM", 1),
    "manectric-mega": ("MANECTRIC", 1),
    "sharpedo-mega": ("SHARPEDO", 1),
    "camerupt-mega": ("CAMERUPT", 1),
    "altaria-mega": ("ALTARIA", 1),
    "castform-sunny": ("CASTFORM", 1),
    "castform-rainy": ("CASTFORM", 2),
    "castform-snowy": ("CASTFORM", 3),
    "absol-mega": ("ABSOL", 1),
    "glalie-mega": ("GLALIE", 1),
    "salamence-mega": ("SALAMENCE", 1),
    "metagross-mega": ("METAGROSS", 1),
    "kyogre-primal": ("KYOGRE", 1),
    "groudon-primal": ("GROUDON", 1),
    "rayquaza-mega": ("RAYQUAZA", 1),
    "deoxys-attack": ("DEOXYS", 1),
    "deoxys-defense": ("DEOXYS", 2),
    "deoxys-speed": ("DEOXYS", 3),
    "wormadam-sandy": ("WORMADAM", 1),
    "wormadam-trash": ("WORMADAM", 2),
    "lopunny-mega": ("LOPUNNY", 1),
    "garchomp-mega": ("GARCHOMP", 1),
    "lucario-mega": ("LUCARIO", 1),
    "abomasnow-mega": ("ABOMASNOW", 1),
    "gallade-mega": ("GALLADE", 1),
    "rotom-heat": ("ROTOM", 1),
    "rotom-wash": ("ROTOM", 2),
    "rotom-frost": ("ROTOM", 3),
    "rotom-fan": ("ROTOM", 4),
    "rotom-mow": ("ROTOM", 5),
    "giratina-origin": ("GIRATINA", 1),
    "shaymin-sky": ("SHAYMIN", 1),
    "basculin-blue-striped": ("BASCULIN", 1),
    "tornadus-therian": ("TORNADUS", 1),
    "thundurus-therian": ("THUNDURUS", 1),
    "landorus-therian": ("LANDORUS", 1),
    "kyurem-white": ("KYUREM", 1),
    "kyurem-black": ("KYUREM", 2),
    "meloetta-pirouette": ("MELOETTA", 1),
    "greninja-ash": ("GRENINJA", 3),
    "meowstic-female": ("MEOWSTIC", 1),
    "aegislash-blade": ("AEGISLASH", 1),
    "pumpkaboo-small": ("PUMPKABOO", 0),
    "pumpkaboo-average": ("PUMPKABOO", 1),
    "pumpkaboo-large": ("PUMPKABOO", 2),
    "pumpkaboo-super": ("PUMPKABOO", 3),
    "gourgeist-small": ("GOURGEIST", 0),
    "gourgeist-average": ("GOURGEIST", 1),
    "gourgeist-large": ("GOURGEIST", 2),
    "gourgeist-super": ("GOURGEIST", 3),
    "zygarde-10": ("ZYGARDE", 1),
    "diancie-mega": ("DIANCIE", 1),
    "hoopa-unbound": ("HOOPA", 1),
    "lycanroc-midnight": ("LYCANROC", 1),
    "wishiwashi-school": ("WISHIWASHI", 1),
    "minior-red": ("MINIOR", 1),
    "minior-orange": ("MINIOR", 2),
    "minior-yellow": ("MINIOR", 3),
    "minior-green": ("MINIOR", 4),
    "minior-blue": ("MINIOR", 5),
    "minior-indigo": ("MINIOR", 6),
    "minior-violet": ("MINIOR", 7),
}
ABSENT_FORMS = frozenset(
    {
        "rattata-alola",
        "sandshrew-alola",
        "vulpix-alola",
        "diglett-alola",
        "meowth-alola",
        "geodude-alola",
        "graveler-alola",
        "grimer-alola",
        "mewtwo-mega-x",
        "mewtwo-mega-y",
        "mawile-mega",
        "banette-mega",
        "latias-mega",
        "latios-mega",
        "audino-mega",
        "darmanitan-zen",
        "floette-eternal",
        "zygarde-complete",
        "oricorio-pom-pom",
        "oricorio-pau",
        "oricorio-sensu",
        "lycanroc-dusk",
        "necrozma-dusk",
        "necrozma-dawn",
        "necrozma-ultra",
    }
)
ABILITY_FORMS = frozenset(
    {
        "greninja-battle-bond",
        "zygarde-10-power-construct",
        "zygarde-50-power-construct",
        "rockruff-own-tempo",
    }
)
ADDED_ABILITIES = frozenset(
    {
        "aroma-veil",
        "battery",
        "battle-bond",
        "beast-boost",
        "comatose",
        "dancer",
        "dazzling",
        "delta-stream",
        "desolate-land",
        "flower-veil",
        "full-metal-body",
        "grass-pelt",
        "long-reach",
        "magician",
        "power-of-alchemy",
        "primordial-sea",
        "prism-armor",
        "rks-system",
        "receiver",
        "schooling",
        "shadow-shield",
        "shields-down",
        "soul-heart",
        "stakeout",
        "sweet-veil",
        "symbiosis",
        "tangling-hair",
        "wimp-out",
    }
)
ABSENT_ABILITIES = frozenset({"power-construct"})
SPECIES_BOUND_ABILITIES = {
    "forecast": ("abilities", "forecast", "'castform'"),
    "flower-gift": ("abilities", "flowergift", "'cherrim'"),
    "zen-mode": ("abilities", "zenmode", "'darmanitan'"),
    "stance-change": ("abilities", "stancechange", "'aegislash'"),
    "shields-down": ("abilities", "shieldsdown", "'minior'"),
    "schooling": ("abilities", "schooling", "'wishiwashi'"),
    "disguise": ("abilities", "disguise", "'mimikyu'"),
    "battle-bond": ("abilities", "battlebond", "'greninjabond'"),
    "multitype": ("conditions", "arceus", "'multitype'"),
    "rks-system": ("conditions", "silvally", "'rkssystem'"),
}
OWN_SPECIES_ABILITIES = frozenset({"wonder-guard"})
HTTP_NOT_FOUND = 404
STONE_CATEGORY = "mega-stones"
STONE_ALIASES = {
    "manectite": "MANECTRITA",
    "sablenite": "SABLEYITA",
    "altarianite": "ALTARITA",
    "sharpedonite": "SHARPEDITA",
    "slowbronite": "SLOWBRITA",
    "glalitite": "GLALIEITA",
    "lopunnite": "LOPUNNYTE",
    "greninjite": "GRENINJITA",
    "raichunite-y": "RAICHUITE",
}
ABSENT_STONES = frozenset(
    {
        "mewtwonite-x",
        "mewtwonite-y",
        "mawilite",
        "banettite",
        "latiasite",
        "latiosite",
        "audinite",
        "raichunite-x",
    }
)
PACKAGE_FUNCTIONS = {"double-iron-bash": "E00", "spirit-shackle": "E01", "pollen-puff": "E02"}
SECONDARY_EFFECTS = frozenset({"status", "volatileStatus", "boosts"})
TOTEM = "-totem"
SECTION = re.compile(r"^\[(.+)\]\s*$")
NOT_ALPHANUMERIC = re.compile(r"[^A-Z0-9]")
NOT_ID = re.compile(r"[^a-z0-9]")
CLASS_BLOCK = re.compile(r"#{20,}\n((?:#.*\n)+)#{20,}\nclass PokeBattle_Move_([0-9A-F]+) ")
TARGET_VALUE = re.compile(r"^\s*(\w+)\s*=\s*0x([0-9A-Fa-f]+)", re.MULTILINE)
CLASS_NAME = re.compile(r"^class PokeBattle_Move_([0-9A-F]+)\b", re.MULTILINE)
NAME_SEPARATOR = re.compile(r"[/(),;:\n]|\by\b|\band\b")
LINE_BREAK = re.compile(r"\u00ad?\s*\n\s*")
FORMS_REGISTER = re.compile(r"MultipleForms\.register\(:(\w+)\s*,")
MEGA_HANDLER = re.compile(r'"getMegaForm"\s*=>\s*proc\s*\{(.*?)\n\s*\}', re.DOTALL)
MEGA_ITEM = re.compile(r"next\s+(\d+)\s+if\s+\(?isConst\?\(pokemon\.item,\s*PBItems,\s*:(\w+)\)")

Reporter = Callable[[str], None]


class OfficialDataError(Exception):
    pass


def parse_pbs(path: Path) -> list[tuple[str, dict[str, str]]]:
    sections: list[tuple[str, dict[str, str]]] = []
    for line in path.read_text(encoding="utf-8-sig").splitlines():
        header = SECTION.match(line)
        if header:
            sections.append((header.group(1), {}))
        elif sections and "=" in line and not line.startswith("#"):
            key, value = line.split("=", 1)
            sections[-1][1][key.strip()] = value.strip()
    return sections


def parse_rows(path: Path) -> list[list[str]]:
    text = path.read_text(encoding="utf-8-sig")
    return [row for row in csv.reader(io.StringIO(text)) if row and not row[0].startswith("#")]


@cache
def fetch_csv(name: str) -> list[dict[str, str]]:
    with urllib.request.urlopen(POKEAPI_CSV.format(name=name), timeout=60) as response:
        return list(csv.DictReader(io.StringIO(response.read().decode("utf-8"))))


def showdown_package() -> tuple[str, str, str]:
    entry = json.loads(SITE_LOCK.read_text(encoding="utf-8"))["packages"][SHOWDOWN_PACKAGE]
    return entry["version"], entry["resolved"], entry["integrity"]


@cache
def showdown_tarball() -> bytes:
    _, url, integrity = showdown_package()
    with urllib.request.urlopen(url, timeout=60) as response:
        data = response.read()
    digest = base64.b64encode(hashlib.sha512(data).digest()).decode("ascii")
    if integrity != f"sha512-{digest}":
        raise OfficialDataError(f"{url} does not match the integrity in {SITE_LOCK.name}")
    return data


@cache
def showdown_commit() -> str:
    found = SERVER_COMMIT.search(SHOWDOWN_DOCKERFILE.read_text(encoding="utf-8"))
    if found is None:
        raise OfficialDataError(f"no SERVER_COMMIT in {SHOWDOWN_DOCKERFILE}")
    return found.group(1)


def showdown_source(mod: str, name: str) -> str:
    url = SHOWDOWN_SOURCE.format(commit=showdown_commit(), mod=mod, name=name)
    with urllib.request.urlopen(url, timeout=60) as response:
        return response.read().decode("utf-8")


@cache
def showdown_data(name: str) -> tuple[str, ...]:
    sources: list[str] = []
    for mod, _ in showdown_mods():
        try:
            sources.append(showdown_source(mod, name))
        except urllib.error.HTTPError as error:
            if error.code != HTTP_NOT_FOUND:
                raise
    url = SHOWDOWN_DATA.format(commit=showdown_commit(), name=name)
    with urllib.request.urlopen(url, timeout=60) as response:
        sources.append(response.read().decode("utf-8"))
    return tuple(sources)


def showdown_entry(source: str, key: str) -> str | None:
    found = re.search(rf"^\t{key}: \{{\n(.*?)^\t\}},$", source, re.MULTILINE | re.DOTALL)
    return found.group(1) if found else None


@cache
def showdown_mods() -> tuple[tuple[str, str], ...]:
    mods: list[tuple[str, str]] = []
    mod: str | None = f"gen{LAST_GENERATION}"
    while mod is not None:
        mods.append((mod, showdown_source(mod, "moves")))
        inherit = MOD_INHERIT.search(showdown_source(mod, "scripts"))
        mod = inherit.group(1) if inherit else None
    return tuple(mods)


def read_showdown(asked: list[list[str]]) -> dict[str, Any]:
    with tempfile.TemporaryDirectory() as folder:
        with tarfile.open(fileobj=io.BytesIO(showdown_tarball()), mode="r:gz") as archive:
            archive.extractall(folder, filter="data")
        mod_files = []
        for mod, source in showdown_mods():
            mod_file = Path(folder) / f"{mod}-moves.ts"
            mod_file.write_text(source, encoding="utf-8")
            mod_files.append(str(mod_file))
        try:
            run = subprocess.run(
                [
                    "node",
                    "-e",
                    SHOWDOWN_READER,
                    str(Path(folder) / "package"),
                    json.dumps(ABILITY_FLAGS),
                    json.dumps(DURATION_MOVES),
                    json.dumps(MOVE_FLAGS),
                    json.dumps(mod_files),
                ],
                input=json.dumps(asked),
                capture_output=True,
                text=True,
                check=False,
            )
        except FileNotFoundError as error:
            raise OfficialDataError("node is needed to read @pkmn/dex") from error
    if run.returncode != 0:
        raise OfficialDataError(f"reading @pkmn/dex failed: {run.stderr.strip()}")
    return json.loads(run.stdout)


def showdown_id(name: str) -> str:
    return NOT_ID.sub("", name.lower())


def pbs_symbol(identifier: str, aliases: dict[str, str]) -> str:
    return aliases.get(identifier) or NOT_ALPHANUMERIC.sub("", identifier.upper())


def name_key(name: str) -> str:
    return re.sub(r"[\s’'\-.]", "", name).casefold()


def optional_int(value: str) -> int | None:
    return int(value) if value else None


def version_generation() -> dict[str, int]:
    return {row["id"]: int(row["generation_id"]) for row in fetch_csv("version_groups")}


def gen7_pokemon() -> dict[str, dict[str, str]]:
    generation_of = version_generation()
    species_generation = {
        row["id"]: int(row["generation_id"]) for row in fetch_csv("pokemon_species")
    }
    introduced: dict[str, int] = {}
    for row in fetch_csv("pokemon_forms"):
        group = row["introduced_in_version_group_id"]
        generation = LAST_GENERATION + 1 if group == LETS_GO else generation_of[group]
        introduced[row["pokemon_id"]] = min(introduced.get(row["pokemon_id"], 99), generation)
    return {
        row["id"]: row
        for row in fetch_csv("pokemon")
        if species_generation[row["species_id"]] <= LAST_GENERATION
        and (row["is_default"] == "1" or introduced[row["id"]] <= LAST_GENERATION)
    }


def earliest_gen7(rows: Iterable[dict[str, str]]) -> dict[str, list[dict[str, str]]]:
    by_owner: dict[str, dict[int, list[dict[str, str]]]] = defaultdict(lambda: defaultdict(list))
    for row in rows:
        generation = int(row["generation_id"])
        if generation >= LAST_GENERATION:
            by_owner[row["pokemon_id"]][generation].append(row)
    return {owner: groups[min(groups)] for owner, groups in by_owner.items()}


def official_types(type_symbol: dict[str, str]) -> dict[str, list[str]]:
    current: dict[str, list[tuple[int, str]]] = defaultdict(list)
    for row in fetch_csv("pokemon_types"):
        current[row["pokemon_id"]].append((int(row["slot"]), row["type_id"]))
    for owner, rows in earliest_gen7(fetch_csv("pokemon_types_past")).items():
        current[owner] = [(int(row["slot"]), row["type_id"]) for row in rows]
    return {
        owner: [type_symbol[type_id] for _, type_id in sorted(slots)]
        for owner, slots in current.items()
    }


def official_stats() -> dict[str, list[int]]:
    stats: dict[str, dict[str, int]] = defaultdict(dict)
    for row in fetch_csv("pokemon_stats"):
        stats[row["pokemon_id"]][row["stat_id"]] = int(row["base_stat"])
    past: dict[tuple[str, str], tuple[int, int]] = {}
    for row in fetch_csv("pokemon_stats_past"):
        generation = int(row["generation_id"])
        key = (row["pokemon_id"], row["stat_id"])
        if generation >= LAST_GENERATION and (key not in past or generation < past[key][0]):
            past[key] = (generation, int(row["base_stat"]))
    for (owner, stat), (_, value) in past.items():
        stats[owner][stat] = value
    return {owner: [values[stat] for stat in STAT_ORDER] for owner, values in stats.items()}


def official_abilities() -> dict[str, dict[int, tuple[str | None, bool]]]:
    slots: dict[str, dict[int, tuple[str | None, bool]]] = defaultdict(dict)
    for row in fetch_csv("pokemon_abilities"):
        slots[row["pokemon_id"]][int(row["slot"])] = (row["ability_id"], row["is_hidden"] == "1")
    past: dict[tuple[str, int], tuple[int, str | None, bool]] = {}
    for row in fetch_csv("pokemon_abilities_past"):
        generation = int(row["generation_id"])
        key = (row["pokemon_id"], int(row["slot"]))
        if generation >= LAST_GENERATION and (key not in past or generation < past[key][0]):
            past[key] = (generation, row["ability_id"] or None, row["is_hidden"] == "1")
    for (owner, slot), (_, ability, hidden) in past.items():
        slots[owner][slot] = (ability, hidden)
    return slots


def resolve_names(
    official: dict[str, str],
    names_table: str,
    owner_key: str,
    z_symbols: dict[str, str],
    aliases: dict[str, str],
) -> dict[str, str | None]:
    spanish: dict[str, str] = {}
    for row in fetch_csv(names_table):
        if row["local_language_id"] == SPANISH and row[owner_key] in official:
            spanish[row[owner_key]] = name_key(row["name"])
    by_name = {name_key(name): symbol for symbol, name in z_symbols.items()}
    resolved: dict[str, str | None] = {}
    for official_id, identifier in official.items():
        symbol = pbs_symbol(identifier, aliases)
        if symbol in z_symbols:
            resolved[official_id] = symbol
        else:
            resolved[official_id] = by_name.get(spanish.get(official_id, ""))
    return resolved


def species_symbols(pbs: Path) -> dict[int, str]:
    return {int(number): data["InternalName"] for number, data in parse_pbs(pbs / "pokemon.txt")}


def build_species(pbs: Path, report: Reporter, added: list[dict[str, Any]]) -> list[dict[str, Any]]:
    z_species = species_symbols(pbs)
    z_types = {data["InternalName"] for _, data in parse_pbs(pbs / "types.txt")}
    type_symbol: dict[str, str] = {}
    for row in fetch_csv("types"):
        symbol = pbs_symbol(row["identifier"], {})
        if symbol in z_types:
            type_symbol[row["id"]] = symbol
    z_abilities = {row[1]: row[2] for row in parse_rows(pbs / "abilities.txt")}
    official_ability = {row["id"]: row["identifier"] for row in fetch_csv("abilities")}
    ability_symbol = resolve_names(official_ability, "ability_names", "ability_id", z_abilities, {})
    ability_symbol.update({entry["official_id"]: entry["ability"] for entry in added})
    species_name = {row["id"]: row["identifier"] for row in fetch_csv("pokemon_species")}
    parent_of = {
        row["id"]: row["evolves_from_species_id"]
        for row in fetch_csv("pokemon_species")
        if row["evolves_from_species_id"]
    }
    form_flags = {
        row["pokemon_id"]: (row["is_battle_only"] == "1", row["is_mega"] == "1")
        for row in fetch_csv("pokemon_forms")
        if row["is_default"] == "1"
    }

    pokemon = gen7_pokemon()
    types = official_types(type_symbol)
    stats = official_stats()
    abilities = official_abilities()

    def data_of(owner: str) -> tuple[Any, ...]:
        slots = abilities[owner]
        return (
            tuple(types[owner]),
            tuple(stats[owner]),
            tuple(sorted((slot, ability or "") for slot, (ability, _) in slots.items())),
        )

    unresolved: list[str] = []
    entries: list[dict[str, Any]] = []
    paired: dict[str, tuple[str, int]] = {}
    for owner, row in pokemon.items():
        identifier = row["identifier"]
        species_id = int(row["species_id"])
        if identifier in FORMS:
            paired[owner] = FORMS[identifier]
        elif row["is_default"] == "1":
            symbol = z_species.get(species_id)
            expected = pbs_symbol(species_name[row["species_id"]], SPECIES_ALIASES)
            if symbol != expected:
                unresolved.append(f"species {identifier} (Z's #{species_id} is {symbol})")
                continue
            paired[owner] = (symbol, 0)
    used = set(paired.values())
    if len(used) != len(paired):
        raise OfficialDataError("two official forms paired with one Z species-form")

    absent = {owner for owner, row in pokemon.items() if row["identifier"] in ABSENT_FORMS}
    for owner, row in pokemon.items():
        if owner in paired or owner in absent:
            continue
        identifier = row["identifier"]
        if TOTEM in identifier or identifier in ABILITY_FORMS:
            continue
        twins = [
            other
            for other in [*paired, *absent]
            if pokemon[other]["species_id"] == row["species_id"]
            and data_of(other) == data_of(owner)
        ]
        if not twins:
            unresolved.append(f"form {identifier} (no Z form paired, not known absent)")

    taken = take_showdown_species(
        pokemon,
        paired,
        species_name,
        official_ability,
        (types, stats, abilities, form_flags),
        unresolved,
    )

    absent_abilities: dict[str, list[str]] = defaultdict(list)
    number_of = {symbol: number for number, symbol in z_species.items()}
    for owner in sorted(paired, key=lambda key: (number_of.get(paired[key][0], 0), paired[key][1])):
        symbol, form = paired[owner]
        identifier = pokemon[owner]["identifier"]
        if symbol not in z_species.values():
            unresolved.append(f"form {identifier}: Z has no species {symbol}")
            continue
        regular: list[str] = []
        hidden: list[str] = []
        for slot in sorted(abilities[owner]):
            ability, is_hidden = abilities[owner][slot]
            if ability is None:
                continue
            z_symbol = ability_symbol.get(ability)
            if z_symbol is None:
                name = official_ability[ability]
                if name not in ABSENT_ABILITIES:
                    unresolved.append(f"ability {name} of {identifier}")
                absent_abilities[identifier].append(f"{name}{' (hidden)' if is_hidden else ''}")
                continue
            (hidden if is_hidden else regular).append(z_symbol)
        if len(types[owner]) == 0 or any(t not in type_symbol.values() for t in types[owner]):
            unresolved.append(f"types of {identifier}")
        parent = parent_of.get(pokemon[owner]["species_id"])
        evolves_from = None if parent is None else z_species.get(int(parent))
        if parent is not None and evolves_from is None:
            unresolved.append(f"pre-evolution of {identifier}: Z has no species #{parent}")
        battle_only, mega = form_flags[owner]
        entries.append(
            {
                "species": symbol,
                "form": form,
                "pokemon": identifier,
                "types": types[owner],
                "stats": stats[owner],
                "abilities": regular or None,
                "hidden": hidden,
                "evolves_from": evolves_from,
                "battle_only": battle_only,
                "mega": mega,
            }
        )

    if unresolved:
        raise OfficialDataError(f"unresolved: {'; '.join(unresolved)}")
    kept = [entry["pokemon"] for entry in entries if entry["abilities"] is None]
    lost = [
        entry["pokemon"]
        for entry in entries
        if entry["pokemon"] in absent_abilities and entry["abilities"] is not None
    ]

    def left_out(names: list[str]) -> str:
        return (
            "; ".join(f"{name} ({', '.join(absent_abilities[name])})" for name in names) or "none"
        )

    report(
        f"{len(entries)} species-forms; abilities Z lacks left out of: {left_out(lost)}; "
        f"Z's own abilities kept for: {left_out(kept)}; taken from @pkmn/dex: {', '.join(taken)}"
    )
    return entries


def build_abilities(
    pbs: Path, report: Reporter, added: list[dict[str, Any]]
) -> tuple[list[str], dict[str, str]]:
    rows = parse_rows(pbs / "abilities.txt")
    z_abilities = {row[1]: row[2] for row in rows}
    number_of = {row[1]: int(row[0]) for row in rows}
    official = {
        row["id"]: row["identifier"]
        for row in fetch_csv("abilities")
        if row["is_main_series"] == "1" and int(row["generation_id"]) <= LAST_GENERATION
    }
    symbol_of = resolve_names(official, "ability_names", "ability_id", z_abilities, {})
    unresolved = [
        name
        for ability, name in official.items()
        if symbol_of[ability] is None and name not in ABSENT_ABILITIES | ADDED_ABILITIES
    ]
    if unresolved:
        raise OfficialDataError(f"unresolved: abilities {', '.join(sorted(unresolved))}")
    held = sorted(
        (symbol for symbol in symbol_of.values() if symbol is not None), key=number_of.__getitem__
    )
    if len(set(held)) != len(held):
        raise OfficialDataError("two official abilities resolve to one Z ability")
    clash = sorted(
        official[ability]
        for ability, symbol in symbol_of.items()
        if symbol is not None and official[ability] in ADDED_ABILITIES
    )
    if clash:
        raise OfficialDataError(
            f"abilities the package gives ids to are held by Z: {', '.join(clash)}"
        )
    report(
        f"{len(held)} of {len(official)} official Gen 1-7 abilities held by Z, "
        f"{len(added)} added by the package: {', '.join(entry['ability'] for entry in added)}"
    )
    identifier_of = {symbol: official[ability] for ability, symbol in symbol_of.items() if symbol}
    identifier_of.update({entry["ability"]: entry["official"] for entry in added})
    number_of_official = {name: int(ability) for ability, name in official.items()}
    showdown_abilities = read_showdown([])["abilities"]
    by_id = {showdown_id(found["name"]): found["name"] for found in showdown_abilities}
    by_num = {found["num"]: found["name"] for found in showdown_abilities}
    showdown: dict[str, str] = {}
    for symbol in [*held, *(entry["ability"] for entry in added)]:
        identifier = identifier_of[symbol]
        name = by_id.get(showdown_id(identifier)) or by_num.get(
            number_of_official.get(identifier, 0)
        )
        if name is None:
            unresolved.append(identifier)
        else:
            showdown[symbol] = showdown_id(name)
    if unresolved:
        raise OfficialDataError(f"abilities not in @pkmn/dex: {', '.join(sorted(unresolved))}")
    renamed = sorted(f"{symbol} as {id}" for symbol, id in showdown.items() if symbol.lower() != id)
    report(f"abilities Showdown names otherwise than Z: {', '.join(renamed)}")
    return [*held, *(entry["ability"] for entry in added)], showdown


def build_random_abilities(
    abilities: list[str],
    showdown_abilities: dict[str, str],
    species: list[dict[str, Any]],
    report: Reporter,
) -> dict[str, list[Any]]:
    symbol_of = {found: symbol for symbol, found in showdown_abilities.items()}
    unresolved: list[str] = []
    untested: list[str] = []
    bound: list[str] = []
    for identifier, (name, key, needle) in SPECIES_BOUND_ABILITIES.items():
        symbol = symbol_of.get(showdown_id(identifier))
        if symbol is None or symbol not in abilities:
            unresolved.append(identifier)
            continue
        entries = [showdown_entry(source, key) for source in showdown_data(name)]
        if not any(entry is not None and needle in entry.lower() for entry in entries):
            untested.append(f"{identifier} ({name} {key} without {needle})")
        bound.append(symbol)
    own = [symbol_of.get(showdown_id(identifier)) for identifier in sorted(OWN_SPECIES_ABILITIES)]
    unresolved += [
        identifier
        for identifier, symbol in zip(sorted(OWN_SPECIES_ABILITIES), own, strict=True)
        if symbol is None or symbol not in abilities
    ]
    if unresolved:
        raise OfficialDataError(f"abilities kept out of the draw not held: {', '.join(unresolved)}")
    if untested:
        raise OfficialDataError(
            f"abilities Showdown no longer ties to their species: {', '.join(untested)}"
        )
    kept = [symbol for symbol in own if symbol is not None]
    holders = [
        [entry["species"], entry["form"]]
        for entry in species
        if any(symbol in kept for symbol in [*(entry["abilities"] or []), *entry["hidden"]])
    ]
    drawn = [symbol for symbol in abilities if symbol not in bound and symbol not in kept]
    report(
        f"{len(drawn)} of {len(abilities)} abilities in the random draw; tied to their species "
        f"by Showdown: {', '.join(bound)}; kept to their own species: {', '.join(kept)}, "
        f"held by {', '.join(f'{name} form {form}' for name, form in holders)}"
    )
    return {
        "species_bound_abilities": bound,
        "own_species_abilities": kept,
        "own_species_holders": holders,
    }


def added_abilities(pbs: Path) -> tuple[list[dict[str, Any]], int]:
    first = max(int(row[0]) for row in parse_rows(pbs / "abilities.txt")) + 1
    official = {
        row["identifier"]: row["id"]
        for row in fetch_csv("abilities")
        if row["identifier"] in ADDED_ABILITIES
    }
    missing = sorted(ADDED_ABILITIES - official.keys())
    if missing:
        raise OfficialDataError(f"abilities the package adds not in PokeAPI: {', '.join(missing)}")
    names = {
        row["ability_id"]: row["name"]
        for row in fetch_csv("ability_names")
        if row["local_language_id"] == SPANISH
    }
    descriptions = flavor_texts("ability_flavor_text", "ability_id")
    ordered = sorted(official, key=lambda identifier: int(official[identifier]))
    entries: list[dict[str, Any]] = []
    unresolved: list[str] = []
    for rank, identifier in enumerate(ordered):
        if identifier in ABSENT_ABILITIES:
            continue
        ability_id = official[identifier]
        entry = {
            "ability": pbs_symbol(identifier, {}),
            "official": identifier,
            "official_id": ability_id,
            "id": first + rank,
            "name": names.get(ability_id),
            "description": descriptions.get(ability_id),
        }
        if entry["name"] is None or entry["description"] is None:
            unresolved.append(identifier)
        entries.append(entry)
    if unresolved:
        raise OfficialDataError(f"no Spanish name or text of {', '.join(unresolved)}")
    return entries, first + len(ordered)


def take_showdown_species(
    pokemon: dict[str, dict[str, str]],
    paired: dict[str, tuple[str, int]],
    species_name: dict[str, str],
    official_ability: dict[str, str],
    values: tuple[
        dict[str, list[str]],
        dict[str, list[int]],
        dict[str, dict[int, tuple[str | None, bool]]],
        dict[str, tuple[bool, bool]],
    ],
    unresolved: list[str],
) -> list[str]:
    types, stats, abilities, form_flags = values
    asked: list[list[str]] = []
    for owner in paired:
        row = pokemon[owner]
        names = [row["identifier"], SHOWDOWN_FORMS.get(row["identifier"], row["identifier"])]
        if row["is_default"] == "1":
            names.append(species_name[row["species_id"]])
        asked.append(names)
    showdown = read_showdown(asked)["species"]
    ability_of = {showdown_id(name): ability for ability, name in official_ability.items()}

    def ability_names(slots: Iterable[tuple[str | None, bool]]) -> str:
        return ", ".join(
            sorted(f"{official_ability[a]}{' (hidden)' if h else ''}" for a, h in slots if a)
        )

    taken: list[str] = []
    for owner in paired:
        row = pokemon[owner]
        identifier = row["identifier"]
        found = showdown.get(identifier)
        if found is None or found["num"] != int(row["species_id"]):
            unresolved.append(f"species-form {identifier} not in @pkmn/dex")
            continue
        own_types = [showdown_id(name).upper() for name in found["types"]]
        if own_types != types[owner]:
            taken.append(f"{identifier} types {'/'.join(types[owner])} to {'/'.join(own_types)}")
            types[owner] = own_types
        own_stats = [found["stats"][stat] for stat in SHOWDOWN_STATS]
        if own_stats != stats[owner]:
            taken.append(f"{identifier} stats {stats[owner]} to {own_stats}")
            stats[owner] = own_stats
        own_slots: dict[int, tuple[str | None, bool]] = {}
        for key, name in found["abilities"].items():
            if key not in SHOWDOWN_SLOTS:
                continue
            slot, hidden = SHOWDOWN_SLOTS[key]
            ability = ability_of.get(showdown_id(name))
            if ability is None:
                unresolved.append(f"@pkmn/dex ability {name} of {identifier}")
                continue
            own_slots[slot] = (ability, hidden)
        held = {(a, h) for a, h in abilities[owner].values() if a is not None}
        if set(own_slots.values()) != held:
            taken.append(
                f"{identifier} abilities {ability_names(held)} to "
                f"{ability_names(own_slots.values())}"
            )
            abilities[owner] = own_slots
        battle_only, mega = form_flags[owner]
        if found["battleOnly"] != battle_only:
            taken.append(f"{identifier} battle-only {battle_only} to {found['battleOnly']}")
            form_flags[owner] = (found["battleOnly"], mega)
    return taken


def official_moves() -> dict[str, dict[str, Any]]:
    moves: dict[str, dict[str, Any]] = {}
    for row in fetch_csv("moves"):
        if int(row["id"]) >= FIRST_POKEAPI_SPECIAL_ID:
            continue
        if int(row["generation_id"]) > LAST_GENERATION:
            continue
        moves[row["id"]] = {
            "identifier": row["identifier"],
            "type": row["type_id"],
            "power": optional_int(row["power"]),
            "pp": optional_int(row["pp"]),
            "accuracy": optional_int(row["accuracy"]),
            "priority": int(row["priority"]),
            "category": row["damage_class_id"],
            "effect": row["effect_id"],
            "effect_chance": optional_int(row["effect_chance"]),
        }
    changes: dict[str, list[dict[str, str]]] = defaultdict(list)
    for row in fetch_csv("move_changelog"):
        if int(row["changed_in_version_group_id"]) > LAST_VERSION_GROUP:
            changes[row["move_id"]].append(row)
    fields = {
        "type": "type_id",
        "power": "power",
        "pp": "pp",
        "accuracy": "accuracy",
        "priority": "priority",
        "effect": "effect_id",
        "effect_chance": "effect_chance",
    }
    for move_id, rows in changes.items():
        if move_id not in moves:
            continue
        for field, column in fields.items():
            for row in sorted(rows, key=lambda row: int(row["changed_in_version_group_id"])):
                if row[column]:
                    value = row[column]
                    moves[move_id][field] = value if field in ("type", "effect") else int(value)
                    break
    return moves


def normal_code(code: str) -> str:
    return f"{int(code, 16):03X}"


def class_blocks(scripts: Path) -> list[tuple[str, str]]:
    source = (scripts / MOVE_EFFECTS).read_text(encoding="utf-8", errors="replace")
    return [(normal_code(code), text) for text, code in CLASS_BLOCK.findall(source)]


def defined_classes(scripts: Path) -> set[str]:
    source = (scripts / MOVE_EFFECTS).read_text(encoding="utf-8", errors="replace")
    return {normal_code(code) for code in CLASS_NAME.findall(source)}


def named_classes(scripts: Path) -> dict[str, str]:
    english = {
        row["name"] for row in fetch_csv("move_names") if row["local_language_id"] == ENGLISH
    }
    named: dict[str, set[str]] = defaultdict(set)
    for code, text in class_blocks(scripts):
        for piece in NAME_SEPARATOR.split(text.replace("#", "")):
            name = piece.strip().rstrip(".")
            if name in english:
                named[name].add(code)
    shared = sorted(name for name, codes in named.items() if len(codes) > 1)
    if shared:
        raise OfficialDataError(f"moves named by more than one class: {', '.join(shared)}")
    return {name: next(iter(codes)) for name, codes in named.items()}


def target_names(scripts: Path) -> dict[int, str]:
    source = (scripts / TARGETS_SCRIPT).read_text(encoding="utf-8", errors="replace")
    return {int(value, 16): name for name, value in TARGET_VALUE.findall(source)}


def paired_target(showdown: str, z_target: str) -> str | None:
    if showdown in SHOWDOWN_NO_TARGETS:
        if z_target not in Z_NO_TARGETS:
            raise KeyError(showdown)
        return None
    return SHOWDOWN_TARGETS[showdown]


def flavor_texts(table: str, owner_key: str) -> dict[str, str]:
    earliest: dict[str, tuple[int, str]] = {}
    for row in fetch_csv(table):
        group = int(row["version_group_id"])
        if row["language_id"] != SPANISH or group < LAST_VERSION_GROUP:
            continue
        if row[owner_key] not in earliest or group < earliest[row[owner_key]][0]:
            earliest[row[owner_key]] = (group, LINE_BREAK.sub(" ", row["flavor_text"]).strip())
    return {owner: text for owner, (_, text) in earliest.items()}


def build_moves(
    pbs: Path, scripts: Path, report: Reporter
) -> tuple[list[dict[str, Any]], list[str]]:
    rows = parse_rows(pbs / "moves.txt")
    z_moves = {row[1]: row for row in rows}
    z_types = {data["InternalName"] for _, data in parse_pbs(pbs / "types.txt")}
    type_symbol = {
        row["id"]: pbs_symbol(row["identifier"], {})
        for row in fetch_csv("types")
        if pbs_symbol(row["identifier"], {}) in z_types
    }
    official = official_moves()
    symbol_of = resolve_names(
        {move_id: move["identifier"] for move_id, move in official.items()},
        "move_names",
        "move_id",
        {symbol: row[2] for symbol, row in z_moves.items()},
        MOVE_ALIASES,
    )
    held = {move_id: symbol for move_id, symbol in symbol_of.items() if symbol is not None}
    if len(set(held.values())) != len(held):
        raise OfficialDataError("two official moves resolve to one Z move")
    absent = sorted(official[move_id]["identifier"] for move_id in official if move_id not in held)
    report(f"official Gen 1-7 moves Z lacks, left out: {', '.join(absent)}")

    english = {
        row["move_id"]: row["name"]
        for row in fetch_csv("move_names")
        if row["local_language_id"] == ENGLISH
    }
    descriptions = flavor_texts("move_flavor_text", "move_id")
    named = named_classes(scripts)
    by_effect: dict[str, list[str]] = defaultdict(list)
    for move_id in held:
        by_effect[official[move_id]["effect"]].append(move_id)

    showdown_moves = read_showdown([])["moves"]
    showdown = {showdown_id(found["name"]): found for found in showdown_moves}
    numbered: dict[int, list[dict[str, Any]]] = defaultdict(list)
    for found in showdown_moves:
        numbered[found["num"]].append(found)
    showdown_by_num = {num: found[0] for num, found in numbered.items() if len(found) == 1}

    def showdown_move(move_id: str) -> dict[str, Any] | None:
        found = showdown.get(showdown_id(official[move_id]["identifier"])) or showdown_by_num.get(
            int(move_id)
        )
        return found if found is not None and found["num"] == int(move_id) else None

    def secondary_effects(move_id: str) -> str | None:
        found = showdown_move(move_id)
        if found is None or not found["secondaries"]:
            return None
        effects = [
            {key: value for key, value in secondary.items() if key != "chance"}
            for secondary in found["secondaries"]
        ]
        if not all(SECONDARY_EFFECTS & effect.keys() for effect in effects):
            return None
        return json.dumps(effects, sort_keys=True)

    by_secondaries: dict[str, list[str]] = defaultdict(list)
    for move_id in held:
        effects = secondary_effects(move_id)
        if effects is not None:
            by_secondaries[effects].append(move_id)

    def z_code(move_id: str) -> str:
        return normal_code(z_moves[held[move_id]][3])

    def most_common(sharing: list[str], move_id: str) -> str:
        ranked = Counter(z_code(other) for other in sharing).most_common()
        if len(ranked) > 1 and ranked[0][1] == ranked[1][1]:
            return z_code(move_id)
        return ranked[0][0]

    def function_code(move_id: str) -> str:
        package = PACKAGE_FUNCTIONS.get(official[move_id]["identifier"])
        if package is not None:
            return package
        own = named.get(english.get(move_id, ""))
        if own is not None:
            return own
        sharing = by_effect[official[move_id]["effect"]]
        named_codes = {
            named[english[other]] for other in sharing if english.get(other, "") in named
        }
        if len(named_codes) == 1:
            return next(iter(named_codes))
        effects = secondary_effects(move_id)
        if sharing == [move_id] and effects is not None:
            alike = [other for other in by_secondaries[effects] if other != move_id]
            if alike:
                return most_common(alike, move_id)
        return most_common(sharing, move_id)

    defined = set(named.values()) | defined_classes(scripts) | set(PACKAGE_FUNCTIONS.values())
    z_targets = target_names(scripts)
    retargeted: list[str] = []
    entries: list[dict[str, Any]] = []
    metronome: list[str] = []
    matched: set[str] = set()
    unresolved: list[str] = []
    restored: list[str] = []
    taken: list[str] = []
    for move_id, symbol in sorted(held.items(), key=lambda item: int(z_moves[item[1]][0])):
        move = official[move_id]
        z_row = z_moves[symbol]
        code = function_code(move_id)
        if code not in defined:
            unresolved.append(f"function {code} of {move['identifier']} has no class")
        if code != z_code(move_id):
            restored.append(f"{symbol} {z_code(move_id)} to {code}")
        if move["type"] not in type_symbol:
            unresolved.append(f"type of {move['identifier']}")
            continue
        z_chance = int(z_row[9])
        chance = move["effect_chance"]
        if chance in ALWAYS and z_chance in Z_ALWAYS:
            chance = z_chance
        entry = {
            "move": symbol,
            "official": move["identifier"],
            "function": code,
            "type": type_symbol[move["type"]],
            "category": CATEGORY[move["category"]],
            "power": move["power"],
            "accuracy": move["accuracy"] or 0,
            "pp": move["pp"],
            "effect_chance": chance or 0,
            "priority": move["priority"],
            "description": descriptions.get(move_id),
        }
        if entry["description"] is None:
            unresolved.append(f"no Spanish description of {move['identifier']}")
        found = showdown_move(move_id)
        if found is None:
            unresolved.append(f"move {move['identifier']} not in @pkmn/dex")
            continue
        matched.add(found["name"])
        entry["showdown"] = showdown_id(found["name"])
        if found["metronome"]:
            metronome.append(symbol)
        own = {
            "type": showdown_id(found["type"]).upper(),
            "category": SHOWDOWN_CATEGORY[found["category"]],
            "power": found["power"] or None,
            "accuracy": 0 if found["accuracy"] is True else found["accuracy"],
            "pp": found["pp"],
            "priority": found["priority"],
        }
        chances = {secondary.get("chance") for secondary in found["secondaries"]}
        if code in PACKAGE_FUNCTIONS.values() and chances:
            if len(chances) != 1 or None in chances:
                unresolved.append(f"@pkmn/dex chances of {move['identifier']}: {sorted(chances)}")
                continue
            own["effect_chance"] = next(iter(chances))
        if own["type"] not in type_symbol.values():
            unresolved.append(f"@pkmn/dex type of {move['identifier']}")
            continue
        for field, value in own.items():
            if value != entry[field]:
                taken.append(f"{symbol} {field} {entry[field]} to {value}")
                entry[field] = value
        z_target = z_targets[int(z_row[10], 16)]
        try:
            entry["target"] = paired_target(found["nonGhostTarget"] or found["target"], z_target)
            entry["ghost_target"] = (
                SHOWDOWN_TARGETS[found["target"]] if found["nonGhostTarget"] else None
            )
        except KeyError:
            unresolved.append(f"@pkmn/dex target of {move['identifier']} against Z's {z_target}")
            continue
        if entry["target"] not in (None, z_target):
            retargeted.append(f"{symbol} {z_target} to {entry['target']}")
        if entry["ghost_target"] is not None:
            retargeted.append(f"{symbol} for a Ghost user to {entry['ghost_target']}")
        entries.append(entry)
    if unresolved:
        raise OfficialDataError(f"unresolved: {'; '.join(unresolved)}")
    report(
        f"{len(entries)} moves; function codes restored: {', '.join(restored)}; "
        f"taken from @pkmn/dex: {', '.join(taken)}; targets from @pkmn/dex: {', '.join(retargeted)}"
    )
    uncalled = sorted(entry["move"] for entry in entries if entry["move"] not in metronome)
    lacked = sorted(
        found["name"]
        for found in showdown_moves
        if found["metronome"] and found["num"] > 0 and found["name"] not in matched
    )
    report(
        f"{len(metronome)} moves Metronome calls; {len(uncalled)} it does not: "
        f"{', '.join(uncalled)}; Z lacks: {', '.join(lacked)}"
    )
    return entries, metronome


def flagged_symbols(
    flagged: list[dict[str, Any]],
    z_symbols: set[str],
    official: set[str],
    absent: set[str],
    unresolved: list[str],
    renamed: dict[str, str],
) -> tuple[list[str], list[str]]:
    found: list[str] = []
    lacked: list[str] = []
    for entry in flagged:
        symbol = renamed.get(
            showdown_id(entry["name"]), NOT_ALPHANUMERIC.sub("", entry["name"].upper())
        )
        if entry["gen"] <= LAST_GENERATION and showdown_id(entry["name"]) in absent:
            lacked.append(entry["name"])
        elif entry["gen"] <= LAST_GENERATION and symbol not in official:
            unresolved.append(entry["name"])
        elif symbol in z_symbols:
            found.append(symbol)
        else:
            lacked.append(entry["name"])
    return sorted(found), lacked


def build_flagged(
    pbs: Path, report: Reporter, abilities: list[str], moves: list[dict[str, Any]]
) -> dict[str, Any]:
    showdown = read_showdown([])
    unresolved: list[str] = []
    z_moves = {row[1] for row in parse_rows(pbs / "moves.txt")}
    official = {move["move"] for move in moves}
    renamed = {showdown_id(move["official"]): move["move"] for move in moves}
    numbered = Counter(found["num"] for found in showdown["moves"])
    showdown_name = {
        found["num"]: found["name"] for found in showdown["moves"] if numbered[found["num"]] == 1
    }
    official_id = {move["identifier"]: int(move_id) for move_id, move in official_moves().items()}
    for move in moves:
        name = showdown_name.get(official_id[move["official"]])
        if name is not None:
            renamed.setdefault(showdown_id(name), move["move"])
    absent_moves = {showdown_id(move["identifier"]) for move in official_moves().values()} - {
        showdown_id(move["official"]) for move in moves
    }
    dance, no_dance = flagged_symbols(
        showdown["dance"], z_moves, official, absent_moves, unresolved, renamed
    )
    report(
        f"{len(dance)} dance moves for Dancer: {', '.join(dance)}; Z lacks: {', '.join(no_dance)}"
    )
    sound, no_sound = flagged_symbols(
        showdown["sound"], z_moves, official, absent_moves, unresolved, renamed
    )
    report(
        f"{len(sound)} sound moves for Liquid Voice: {', '.join(sound)}; Z lacks: {', '.join(no_sound)}"
    )
    defrost, no_defrost = flagged_symbols(
        showdown["defrost"], z_moves, official, absent_moves, unresolved, renamed
    )
    report(
        f"{len(defrost)} defrost moves that thaw their frozen user: {', '.join(defrost)}; "
        f"Z lacks: {', '.join(no_defrost)}"
    )
    contact, _ = flagged_symbols(
        showdown["contact"], z_moves, official, absent_moves, unresolved, renamed
    )
    contact = [symbol for symbol in contact if symbol in official]
    report(f"{len(contact)} official moves that make contact: {', '.join(contact)}")
    move_flags: dict[str, list[str]] = {}
    for flag in MOVE_FLAGS:
        found, _ = flagged_symbols(
            showdown["moveFlags"][flag], z_moves, official, absent_moves, unresolved, renamed
        )
        move_flags[flag] = [symbol for symbol in found if symbol in official]
        report(
            f"{len(move_flags[flag])} official moves flagged {flag}: {', '.join(move_flags[flag])}"
        )
    ratios: dict[int, list[str]] = {}
    for ratio in sorted({entry["critRatio"] for entry in showdown["critical"]}):
        found, _ = flagged_symbols(
            [entry for entry in showdown["critical"] if entry["critRatio"] == ratio],
            z_moves,
            official,
            absent_moves,
            unresolved,
            renamed,
        )
        ratios[ratio] = [symbol for symbol in found if symbol in official]
    unresolved += [
        f"{symbol} (critRatio {ratio})"
        for ratio, symbols in ratios.items()
        if ratio != HIGH_CRITICAL_RATIO
        for symbol in symbols
    ]
    high_critical = ratios.get(HIGH_CRITICAL_RATIO, [])
    report(
        f"{len(high_critical)} official moves with a high critical-hit ratio: "
        f"{', '.join(high_critical)}"
    )
    kings_rock, _ = flagged_symbols(
        showdown["kingsRock"], z_moves, official, absent_moves, unresolved, renamed
    )
    kings_rock = [symbol for symbol in kings_rock if symbol in official]
    report(
        f"{len(kings_rock)} official moves King's Rock and Razor Fang roll on: "
        f"{', '.join(kings_rock)}"
    )
    minimize, no_minimize = flagged_symbols(
        showdown["minimize"], z_moves, official, absent_moves, unresolved, renamed
    )
    report(
        f"{len(minimize)} moves that trample a Pokémon that used Minimize: {', '.join(minimize)}; "
        f"Z lacks: {', '.join(no_minimize)}"
    )
    fail_mimic, no_fail_mimic = flagged_symbols(
        showdown["failMimic"], z_moves, official, absent_moves, unresolved, renamed
    )
    report(
        f"{len(fail_mimic)} moves flagged failmimic that Mimic cannot copy: {', '.join(fail_mimic)}; "
        f"Z lacks: {', '.join(no_fail_mimic)}"
    )
    fail_encore, no_fail_encore = flagged_symbols(
        showdown["failEncore"], z_moves, official, absent_moves, unresolved, renamed
    )
    report(
        f"{len(fail_encore)} moves flagged failencore that Encore fails on: "
        f"{', '.join(fail_encore)}; Z lacks: {', '.join(no_fail_encore)}"
    )
    no_sleep_talk, lacked_sleep_talk = flagged_symbols(
        showdown["noSleepTalk"], z_moves, official, absent_moves, unresolved, renamed
    )
    report(
        f"{len(no_sleep_talk)} moves flagged nosleeptalk or charge that Sleep Talk never calls: "
        f"{', '.join(no_sleep_talk)}; Z lacks: {', '.join(lacked_sleep_talk)}"
    )
    no_assist, lacked_assist = flagged_symbols(
        showdown["noAssist"], z_moves, official, absent_moves, unresolved, renamed
    )
    report(
        f"{len(no_assist)} moves flagged noassist that Assist never calls: "
        f"{', '.join(no_assist)}; Z lacks: {', '.join(lacked_assist)}"
    )
    durations = [[name.upper(), showdown["durations"][name]] for name in DURATION_MOVES]
    report("rounds each lasts: " + ", ".join(f"{name} {rounds}" for name, rounds in durations))
    thaws, no_thaws = flagged_symbols(
        showdown["thaws"], z_moves, official, absent_moves, unresolved, renamed
    )
    report(
        f"{len(thaws)} moves that thaw their frozen target: {', '.join(thaws)}; "
        f"Z lacks: {', '.join(no_thaws)}"
    )
    sheer, no_sheer = flagged_symbols(
        showdown["secondary"], z_moves, official, absent_moves, unresolved, renamed
    )
    report(
        f"{len(sheer)} moves with secondaries for Sheer Force: {', '.join(sheer)}; "
        f"Z lacks: {', '.join(no_sheer)}"
    )
    self_effect, no_self_effect = flagged_symbols(
        showdown["selfEffect"], z_moves, official, absent_moves, unresolved, renamed
    )
    report(
        f"{len(self_effect)} moves whose secondaries are the user's own for Shield Dust: "
        f"{', '.join(self_effect)}; Z lacks: {', '.join(no_self_effect)}"
    )
    bond, no_bond = flagged_symbols(
        showdown["bond"], z_moves, official, absent_moves, unresolved, renamed
    )
    report(
        f"{len(bond)} moves flagged noparentalbond, charge or futuremove for Parental Bond: "
        f"{', '.join(bond)}; Z lacks: {', '.join(no_bond)}"
    )
    pressure, no_pressure = flagged_symbols(
        showdown["pressure"], z_moves, official, absent_moves, unresolved, renamed
    )
    report(
        f"{len(pressure)} moves on the whole field or flagged mustpressure for Pressure: "
        f"{', '.join(pressure)}; Z lacks: {', '.join(no_pressure)}"
    )
    bounced, no_bounced = flagged_symbols(
        showdown["bounced"], z_moves, official, absent_moves, unresolved, renamed
    )
    report(
        f"{len(bounced)} reflectable moves on the foe's side for Magic Bounce: "
        f"{', '.join(bounced)}; Z lacks: {', '.join(no_bounced)}"
    )
    z_items = {row[1] for row in parse_rows(pbs / "items.txt")}
    klutz, no_klutz = flagged_symbols(showdown["klutz"], z_items, z_items, set(), unresolved, {})
    report(
        f"{len(klutz)} items flagged ignoreKlutz that work under Klutz: {', '.join(klutz)}; "
        f"Z lacks: {', '.join(no_klutz)}"
    )
    z_abilities = {row[1] for row in parse_rows(pbs / "abilities.txt")} | set(abilities)
    absent = {showdown_id(name) for name in ABSENT_ABILITIES}
    flags: dict[str, list[str]] = {}
    for flag in ABILITY_FLAGS:
        flags[flag], lacked = flagged_symbols(
            showdown["abilityFlags"][flag], z_abilities, set(abilities), absent, unresolved, {}
        )
        report(
            f"{len(flags[flag])} abilities flagged {flag}: {', '.join(flags[flag])}; "
            f"Z lacks: {', '.join(lacked)}"
        )
    z_types = {data["InternalName"] for _, data in parse_pbs(pbs / "types.txt")}
    hidden_power = [showdown_id(name).upper() for name in showdown["hiddenPower"]]
    unresolved += [f"Hidden Power type {name}" for name in sorted(set(hidden_power) - z_types)]
    report(f"Hidden Power's types by the low bits of the IVs: {', '.join(hidden_power)}")
    if unresolved:
        raise OfficialDataError(f"unresolved: @pkmn/dex flagged {', '.join(unresolved)}")
    return {
        "dance_moves": dance,
        "sound_moves": sound,
        "defrost_moves": defrost,
        "contact_moves": contact,
        "move_flags": move_flags,
        "high_critical_moves": high_critical,
        "kings_rock_moves": kings_rock,
        "minimize_moves": minimize,
        "fail_mimic_moves": fail_mimic,
        "fail_encore_moves": fail_encore,
        "no_sleep_talk_moves": no_sleep_talk,
        "no_assist_moves": no_assist,
        "move_durations": durations,
        "thaws_target_moves": thaws,
        "sheer_force_moves": sheer,
        "self_effect_moves": self_effect,
        "parental_bond_excluded": bond,
        "pressure_moves": pressure,
        "side_bounced_moves": bounced,
        "klutz_items": klutz,
        "hidden_power_types": hidden_power,
        "ability_flags": flags,
    }


def mega_handlers(scripts: Path) -> dict[str, set[tuple[str, int]]]:
    givers: dict[str, set[tuple[str, int]]] = defaultdict(set)
    for name in MEGA_SCRIPTS:
        parts = FORMS_REGISTER.split((scripts / name).read_text(encoding="utf-8", errors="replace"))
        for species, body in zip(parts[1::2], parts[2::2], strict=True):
            handler = MEGA_HANDLER.search(body)
            if handler is None:
                continue
            for form, item in MEGA_ITEM.findall(handler.group(1)):
                givers[item].add((species, int(form)))
    return givers


def build_mega_stones(
    pbs: Path, scripts: Path, species: list[dict[str, Any]], report: Reporter
) -> list[dict[str, Any]]:
    categories = {row["id"]: row["identifier"] for row in fetch_csv("item_categories")}
    official = {
        row["id"]: row["identifier"]
        for row in fetch_csv("items")
        if categories.get(row["category_id"]) == STONE_CATEGORY
    }
    z_items = {row[1]: row[2] for row in parse_rows(pbs / "items.txt")}
    resolved = resolve_names(official, "item_names", "item_id", z_items, STONE_ALIASES)
    givers = mega_handlers(scripts)
    official_species = {entry["species"] for entry in species}
    showdown_stones = {
        found["id"]: {showdown_id(name) for name in found["species"]}
        for found in read_showdown([])["megaStones"]
    }
    unresolved: list[str] = []
    lacked: list[str] = []
    stones: list[dict[str, Any]] = []
    for item_id, identifier in official.items():
        symbol = resolved[item_id]
        if identifier in ABSENT_STONES:
            if symbol is not None:
                unresolved.append(f"stone {identifier} is known absent but Z holds {symbol}")
            continue
        if symbol is None:
            unresolved.append(f"stone {identifier} (no Z item, not known absent)")
            continue
        if symbol not in givers:
            unresolved.append(f"stone {identifier}: Z's {symbol} gives no Mega form")
            continue
        showdown: str | None = showdown_id(identifier)
        if showdown not in showdown_stones:
            lacked.append(symbol)
            showdown = None
        for name, form in sorted(givers[symbol]):
            if name not in official_species:
                continue
            if showdown is not None and showdown_id(name) not in showdown_stones[showdown]:
                unresolved.append(
                    f"stone {identifier}: @pkmn/dex gives {showdown} to another species"
                )
                continue
            stones.append({"stone": symbol, "species": name, "form": form, "showdown": showdown})
    if unresolved:
        raise OfficialDataError(f"unresolved: {'; '.join(unresolved)}")
    stones.sort(key=lambda entry: (entry["species"], entry["form"]))
    held = {entry["species"] for entry in stones}
    report(f"{len(stones)} official Mega Stones Z holds for {len(held)} Gen 1-7 species")
    if lacked:
        report(f"Mega Stones @pkmn/dex lacks, with no Showdown id: {', '.join(sorted(lacked))}")
    return stones


def build_legendaries(pbs: Path, report: Reporter) -> list[str]:
    z_species = set(species_symbols(pbs).values())
    found: list[str] = []
    absent: list[str] = []
    for row in sorted(fetch_csv("pokemon_species"), key=lambda row: int(row["id"])):
        if row["is_legendary"] != "1" and row["is_mythical"] != "1":
            continue
        symbol = pbs_symbol(row["identifier"], SPECIES_ALIASES)
        (found if symbol in z_species else absent).append(symbol)
    report(f"{len(found)} legendary and mythical species Z holds, of every generation")
    if absent:
        report(f"legendary and mythical species Z lacks: {', '.join(absent)}")
    return found


def data_text(data: dict[str, Any]) -> str:
    def rows(name: str) -> str:
        return ",\n".join(f"  {json.dumps(row, ensure_ascii=False)}" for row in data[name])

    return (
        f'{{\n "pokeapi": {json.dumps(data["pokeapi"])},\n'
        f' "pkmn_dex": {json.dumps(data["pkmn_dex"])},\n'
        f' "showdown_server": {json.dumps(data["showdown_server"])},\n'
        f' "species": [\n{rows("species")}\n ],\n'
        f' "abilities": {json.dumps(data["abilities"])},\n'
        f' "showdown_abilities": {json.dumps(data["showdown_abilities"])},\n'
        f' "species_bound_abilities": {json.dumps(data["species_bound_abilities"])},\n'
        f' "own_species_abilities": {json.dumps(data["own_species_abilities"])},\n'
        f' "own_species_holders": {json.dumps(data["own_species_holders"])},\n'
        f' "ability_max_value": {data["ability_max_value"]},\n'
        f' "added_abilities": [\n{rows("added_abilities")}\n ],\n'
        f' "moves": [\n{rows("moves")}\n ],\n'
        f' "metronome_moves": {json.dumps(data["metronome_moves"])},\n'
        f' "dance_moves": {json.dumps(data["dance_moves"])},\n'
        f' "sound_moves": {json.dumps(data["sound_moves"])},\n'
        f' "defrost_moves": {json.dumps(data["defrost_moves"])},\n'
        f' "contact_moves": {json.dumps(data["contact_moves"])},\n'
        f' "move_flags": {json.dumps(data["move_flags"])},\n'
        f' "high_critical_moves": {json.dumps(data["high_critical_moves"])},\n'
        f' "kings_rock_moves": {json.dumps(data["kings_rock_moves"])},\n'
        f' "minimize_moves": {json.dumps(data["minimize_moves"])},\n'
        f' "fail_mimic_moves": {json.dumps(data["fail_mimic_moves"])},\n'
        f' "fail_encore_moves": {json.dumps(data["fail_encore_moves"])},\n'
        f' "no_sleep_talk_moves": {json.dumps(data["no_sleep_talk_moves"])},\n'
        f' "no_assist_moves": {json.dumps(data["no_assist_moves"])},\n'
        f' "move_durations": {json.dumps(data["move_durations"])},\n'
        f' "thaws_target_moves": {json.dumps(data["thaws_target_moves"])},\n'
        f' "sheer_force_moves": {json.dumps(data["sheer_force_moves"])},\n'
        f' "self_effect_moves": {json.dumps(data["self_effect_moves"])},\n'
        f' "parental_bond_excluded": {json.dumps(data["parental_bond_excluded"])},\n'
        f' "pressure_moves": {json.dumps(data["pressure_moves"])},\n'
        f' "side_bounced_moves": {json.dumps(data["side_bounced_moves"])},\n'
        f' "klutz_items": {json.dumps(data["klutz_items"])},\n'
        f' "hidden_power_types": {json.dumps(data["hidden_power_types"])},\n'
        f' "ability_flags": {json.dumps(data["ability_flags"])},\n'
        f' "mega_stones": [\n{rows("mega_stones")}\n ],\n'
        f' "legendaries": {json.dumps(data["legendaries"])}\n}}\n'
    )


def build(report: Reporter) -> dict[str, Any]:
    added, max_value = added_abilities(DEFAULT_PBS)
    species = build_species(DEFAULT_PBS, report, added)
    abilities, showdown_abilities = build_abilities(DEFAULT_PBS, report, added)
    moves, metronome = build_moves(DEFAULT_PBS, DEFAULT_SCRIPTS, report)
    flagged = build_flagged(DEFAULT_PBS, report, abilities, moves)
    data = {
        "pokeapi": POKEAPI_COMMIT,
        "pkmn_dex": showdown_package()[0],
        "showdown_server": showdown_commit(),
        "species": species,
        "abilities": abilities,
        "showdown_abilities": showdown_abilities,
        **build_random_abilities(abilities, showdown_abilities, species, report),
        "ability_max_value": max_value,
        "added_abilities": [{k: v for k, v in e.items() if k != "official_id"} for e in added],
        "moves": moves,
        "metronome_moves": metronome,
        **flagged,
        "mega_stones": build_mega_stones(DEFAULT_PBS, DEFAULT_SCRIPTS, species, report),
        "legendaries": build_legendaries(DEFAULT_PBS, report),
    }
    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    DATA_FILE.write_text(data_text(data), encoding="utf-8")
    report(f"written to {DATA_FILE}")
    return data


def main() -> None:
    try:
        build(print)
    except OfficialDataError as error:
        sys.exit(f"official data build failed: {error}")


if __name__ == "__main__":
    main()
