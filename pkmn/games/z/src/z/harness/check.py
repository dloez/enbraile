import hashlib
import hmac
import json
import math
import os
import re
import sqlite3
import time
import urllib.error
import urllib.parse
import urllib.request
from collections.abc import Callable, Iterable
from dataclasses import dataclass, field
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from z.harness.investigate import Session
from z.harness.launch import START_SAVE_DIR
from z.harness.lock import read_lock
from z.install.deploy import game_dir, read_stamp
from z.install.windows import to_unc, window_title
from z.package.sources import (
    PLAYER_FILE,
    SETTINGS_FILE,
    VERSION,
    default_settings,
    default_settings_bytes,
    official_data,
)
from z.package.sprites import (
    BATTLERS,
    CORE_FORMS,
    MINIOR,
    back_name,
    front_name,
    shipped_back,
    shipped_front,
)

PACKAGE_VERSION = VERSION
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
SYSTEM_FONT_SIZE = 29
MOVE_TEXT_LINE = "package move descriptions fitted to their box"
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

RANDOM_LINE = "package random pools held to the rules"
RANDOM_BUILT = 30
RANDOM_ABILITY_DRAWS = 1000
RANDOM_MOVE_DRAWS = 300
RANDOM_POOL_DRAWS = 5000
RANDOM_TAKEN_DRAWS = 300
RANDOM_TAKEN = 5
RETURNED_ABILITIES = ("PLUS", "MINUS", "HARVEST", "HONEYGATHER", "CONTRARY")
Z_OWN_ABILITY = "FORMAILUSORIA"
PLANTED_SPECIES = "PIDGEY"
SHEDINJA_FROM = ("NINCADA", 20)
SHEDINJA_LEVEL = 30
RANDOM_REFRESH_TYPES = ("WATER", "FAIRY", "STEEL", "ROCK", "POISON")
RANDOM_ITEM_DRAWS = 3000
RANDOM_HELD_DRAWS = 1000
RANDOM_BALL_DRAWS = 500
METRONOME_DRAWS = 3000
OHKO_SPECIES_BATCH = 120
OHKO_TRAINERS_BATCH = 60
OHKO_COPYING_TRAINER = "Doppelganger"
OHKO_FORM = ("ROTOM", 6)
OHKO_FORM_MOVE = "GUILLOTINE"
OHKO_FORM_CASES = (
    (("HYDROPUMP", "TACKLE"), ["TACKLE"]),
    (("HYDROPUMP",), ["THUNDERSHOCK"]),
    (("TACKLE", "EMBER", "SPLASH", "SURF"), ["TACKLE", "EMBER", "SPLASH", "SURF"]),
)
OHKO_FORM_NEXT = (1, "OVERHEAT")
BANNED_ITEMS = (
    "SHINYZADOR",
    "HPUP",
    "PROTEIN",
    "IRON",
    "CALCIUM",
    "ZINC",
    "CARBOS",
    "SUPERHPUP",
    "SUPERPROTEIN",
    "SUPERIRON",
    "SUPERCALCIUM",
    "SUPERZINC",
    "SUPERCARBOS",
    "HEALTHWING",
    "MUSCLEWING",
    "RESISTWING",
    "GENIUSWING",
    "CLEVERWING",
    "SWIFTWING",
    "POKESENCIA",
    "POKESENCIAREFINADA",
    "POMEGBERRY",
    "KELPSYBERRY",
    "QUALOTBERRY",
    "HONDEWBERRY",
    "GREPABERRY",
    "TAMATOBERRY",
    "MACHOBRACE",
    "POWERWEIGHT",
    "POWERBRACER",
    "POWERBELT",
    "POWERLENS",
    "POWERBAND",
    "POWERANKLET",
    "SCapsula",
    "ACapsula",
    "DCapsula",
    "AECapsula",
    "DECapsula",
    "VCapsula",
    "CHAPADORADA",
    "FIRESTONEIMBUIDA",
    "WATERSTONEIMBUIDA",
    "LEAFSTONEIMBUIDA",
    "THUNDERSTONEIMBUIDA",
    "MOONSTONEIMBUIDA",
    "SUNSTONEIMBUIDA",
    "DAWNSTONEIMBUIDA",
    "SHINYSTONEIMBUIDA",
    "DUSKSTONEIMBUIDA",
)
MINTS = (
    "HASTYMINT",
    "MILDMINT",
    "IMPISHMINT",
    "JOLLYMINT",
    "RASHMINT",
    "GENTLEMINT",
    "BRAVEMINT",
    "CAREFULMINT",
    "ADAMANTMINT",
    "LAXMINT",
    "SASSYMINT",
    "LONELYMINT",
    "NAIVEMINT",
    "QUIETMINT",
    "TIMIDMINT",
    "MODESTMINT",
    "BOLDMINT",
    "NAUGHTYMINT",
    "RELAXEDMINT",
    "CALMMINT",
    "SERIOUSMINT",
)
DEX_BUILT = 12
DEX_FORMS = (("RAICHU", 1), ("VULPIX", 1), ("MEOWTH", 1), ("ROTOM", 1))

EVOLUTION_FORM_FIELDS = ("type1", "type2", "getBaseStats", "getAbilityList")
EVOLUTION_FORM_SOURCES = (("BURMY", 1), ("BURMY", 2), ("PONYTA", 1), ("SLOWPOKE", 1))
EVOLUTION_CONTROL_STEP = 12
EVOLUTION_LINE = "package evolutions held to the official data"
EVIOLITE_STAGES = {"EVIOLITE": 1, "SUPEREVIOLITE": 2}

NESTS_LINE = "package nests fought under the draw"
NEST_FIGHT_LINE = re.compile(
    r"package nest fight on map (\d+) event (\d+): (\w+) form (\d+) at level \d+, drawn at (\d+) badges"
)
NEST_PRIZE_LINE = re.compile(r"package nest prize (\w+) drawn as (\w+)")
NEST_PLACES = (
    (27, 30),
    (28, 8),
    (44, 5),
    (52, 15),
    (56, 19),
    (96, 11),
    (99, 21),
    (110, 21),
    (118, 15),
    (137, 13),
    (141, 33),
    (222, 19),
    (234, 26),
    (242, 24),
    (247, 23),
    (288, 10),
    (292, 32),
    (299, 29),
    (316, 23),
    (335, 12),
    (350, 3),
    (359, 3),
    (361, 8),
    (368, 13),
    (373, 17),
)
STORY_PLACES = (
    (24, 13),
    (286, 5),
    (316, 44),
    (328, 17),
    (383, 1),
    (429, 30),
    (429, 32),
    (429, 33),
    (430, 21),
    (430, 22),
    (430, 23),
    (431, 2),
    (437, 1),
    (474, 31),
    (474, 40),
    (474, 49),
)
STORY_FIGHTS = 17
NEST_SWITCHES = (215, 482, 661, 855)
NEST_TEST_LEVEL = 17
NEST_TEST_FORM = ("ROTOM", 1)
NEST_STORY_SPECIES = "FURFROU"
NEST_HANDLER_SPECIES = ("URSARING", "FURFROU")
NEST_FIGHT_SWITCH = 482
NEST_PRIZE_DRAWS = 20
NEST_ITEM = re.compile(r"PBItems::(\w+)|:(\w+)")
STONES_LINE = "package placed stones ready"
STONE_ROLLED_LINE = re.compile(r"package placed stone (\w+) rolled as (\w+)")
STONE_POCKET = 6
PLACED_STONES = (
    (130, 11, "PIDGEOTITA"),
    (163, 49, "FLORGESITA"),
    (223, 5, "CENTISKORCHITA"),
    (225, 42, "COALOSSALITA"),
    (236, 14, "MACHAMPITA"),
    (237, 15, "MANECTRITA"),
    (238, 13, "GLALIEITA"),
    (242, 10, "AMPHAROSITA"),
    (243, 7, "LAPRASITA"),
    (256, 4, "ABOMASNOWITA"),
    (263, 48, "ALAKAZAMITA"),
    (263, 49, "GENGARITA"),
    (269, 15, "BEEDRILLITA"),
    (270, 30, "CAMERUPTITA"),
    (283, 10, "KANGASKHANITA"),
    (284, 10, "HOUNDOOMITA"),
    (290, 8, "GYARADOSITA"),
    (290, 9, "BUTTERFREEITA"),
    (292, 2, "TOXTRICITITA"),
    (299, 22, "SLOWBRITA"),
    (303, 24, "AGGRONITA"),
    (303, 25, "STEELIXITA"),
    (315, 38, "KINGLERITA"),
    (318, 14, "SABLEYITA"),
    (318, 16, "DREDNAWITA"),
    (326, 3, "AERODACTYLITA"),
    (339, 24, "LOPUNNYTE"),
    (354, 3, "FLAPPLETUNITA"),
    (359, 9, "ABSOLITA"),
    (366, 5, "HERACROSSITA"),
    (372, 11, "PINSIRITA"),
    (374, 21, "SHARPEDITA"),
    (376, 1, "CORVIKNIGHTITA"),
    (380, 26, "COPPERAJITA"),
    (388, 14, "SCIZORITA"),
    (389, 37, "ORBEETLEITA"),
    (424, 10, "LUCARITA"),
    (424, 11, "LUCARIONITEZ"),
    (451, 3, "ZYGARDITA"),
    (465, 17, "MAGEARNITE"),
    (468, 26, "GRENINJITAASH"),
    (487, 21, "CHESNAUGHTITA"),
    (487, 21, "DELPHOXITA"),
    (487, 21, "GRENINJITA"),
    (491, 1, "GRIMMSNARLITA"),
)
GIFT_STONE_BALLS = (
    (50, 2, "GALLADITA"),
    (233, 34, "GARDEVOIRITA"),
    (297, 23, "GARBODORITA"),
    (313, 13, "HATTERENITA"),
    (313, 13, "MEDICHAMITA"),
    (313, 15, "ALCREMITA"),
    (356, 30, "DELPHOXITAZ"),
    (405, 29, "DARKRANITE"),
    (405, 29, "HEATRANITE"),
    (405, 29, "ZERAORITE"),
    (406, 3, "SANDACONDITA"),
    (419, 8, "ENTEITA"),
    (431, 2, "CHESNAUGHTITAZ"),
    (444, 7, "GRENINJITAZ"),
    (478, 3, "FLOETTITA"),
    (487, 7, "VOLCARONITA"),
)
STONE_UNPLACED = ("GALLADITA", "POTION")
ABILITIES_LINE = "package abilities added"
ABILITY_FLINCH_USES = 500
ABILITY_FLINCH_BATCH = 100
ABILITY_FORCED_USES = 20
ABILITY_FLINCH_MARGIN = 0.05
ABILITY_WEATHERS = ("PRIMORDIALSEA", "DESOLATELAND")
ABILITY_DOUBLE_HIT = "DOUBLEKICK"
ABILITY_FLINCH_MOVE = "DOUBLEIRONBASH"
ABILITY_DAMAGE_MARGIN = 0.05
ABILITY_BATTERY = (5325, 4096)
ABILITY_BATTERY_CHAIN = 6144
ABILITY_FLAG_CONTROL = "INTIMIDATE"
ABILITY_FLAG_CASES = (
    ("TRACE", "notrace"),
    ("ROLEPLAY_TARGET", "failroleplay"),
    ("ROLEPLAY_USER", "cantsuppress"),
    ("ENTRAINMENT_USER", "noentrain"),
    ("ENTRAINMENT_TARGET", "cantsuppress"),
    ("SKILLSWAP_USER", "failskillswap"),
    ("SKILLSWAP_TARGET", "failskillswap"),
    ("SIMPLEBEAM", "cantsuppress"),
    ("WORRYSEED", "cantsuppress"),
    ("GASTROACID", "cantsuppress"),
    ("MUMMY", "cantsuppress"),
)
ABILITY_STAKEOUT = 2
ABILITY_GRASS_PELT = 1.5
ABILITY_PRISM_ARMOR = 0.75
ABILITY_SHADOW_SHIELD = 0.5
ABILITY_NORMALIZE = (4915, 4096)
ABILITY_AURA = (5448, 3072)
ABILITY_TECHNICIAN = 6144
ABILITY_RIVALRY = (5120, 3072)
ABILITY_HIT_BOOST = 5325
ABILITY_PARENTAL_BOND = 0.25
ABILITY_BOND_SECOND = 1024
ABILITY_BOND_STAB = 6144
ABILITY_BOND_CASE = ("HEADBUTT", 80, 91, 80)
ABILITY_FLUFFY = (2, 0.5)
DAMAGE_STEP_STAT = 100
DAMAGE_STEP_CASES = (
    ("spread", "ROCKSLIDE", 110, "SNORLAX", None, ("modify", 3072)),
    ("sun_fire", "FIREPUNCH", 112, "SNORLAX", "SUNNYDAY", ("modify", 6144)),
    ("sun_water", "WATERFALL", 112, "SNORLAX", "SUNNYDAY", ("modify", 2048)),
    ("rain_fire", "FIREPUNCH", 112, "SNORLAX", "RAINDANCE", ("modify", 2048)),
    ("rain_water", "WATERFALL", 112, "SNORLAX", "RAINDANCE", ("modify", 6144)),
    ("critical", "STORMTHROW", 112, "SQUIRTLE", None, ("critical", 0)),
    ("stab", "HEADBUTT", 112, "SNORLAX", None, ("modify", 6144)),
    ("resisted", "FIREPUNCH", 112, "SQUIRTLE", None, ("resisted", 1)),
    ("resisted_twice", "FIREPUNCH", 112, "CORSOLA", None, ("resisted", 2)),
    ("burn", "WATERFALL", 112, "SNORLAX", "BURN", ("modify", 2048)),
)
DAMAGE_STEP_BOND = ("HEADBUTT", 80, 80, 80)
OFFICIAL_NO_CONTACT = ("SPIRITSHACKLE", "RAZORWIND", "FINALGAMBIT")
ABILITY_DEFENSE_BOOST = 1.5
ABILITY_WATER_BUBBLE = 0.5
ABILITY_AFTERMATH_DIVISOR = 4
ABILITY_CURSED_BODY_ROUNDS = [3, 2, 1, 0]
ABILITY_EFFECT_SPORE = (
    ("0", "sleep"),
    ("10", "sleep"),
    ("11", "paralysis"),
    ("20", "paralysis"),
    ("21", "poison"),
    ("29", "poison"),
    ("30", None),
    ("99", None),
)
ABILITY_WEAK_ARMOR = [-1, 2]
ABILITY_LIFE_ORB_DIVISOR = 10
ABILITY_SHEER_FORCE_AFTER = (
    ("TACKLE", True),
    ("BODYSLAM", False),
    ("RAPIDSPIN", True),
    ("SMACKDOWN", True),
)
ABILITY_PICKPOCKET = (
    ("_TACKLE", True),
    ("_EMBER", False),
    ("_BODYSLAM", True),
    ("SHEERFORCE_BODYSLAM", False),
    ("SHEERFORCE_TACKLE", True),
)
ABILITY_BERSERK = (
    ("half", 1),
    ("below", 1),
    ("above", 0),
    ("short", 0),
    ("sheer", 0),
    ("sheer_plain", 1),
)
ABILITY_ROLLS = (
    ("KINGSROCK_9", 9, None, "KINGSROCK", None, "TACKLE", 1, 0),
    ("KINGSROCK_10", 10, None, "KINGSROCK", None, "TACKLE", 0, 0),
    ("RAZORFANG_9", 9, None, "RAZORFANG", None, "TACKLE", 1, 0),
    ("RAZORFANG_10", 10, None, "RAZORFANG", None, "TACKLE", 0, 0),
    ("STENCH_9", 9, "STENCH", None, None, "TACKLE", 1, 0),
    ("STENCH_10", 10, "STENCH", None, None, "TACKLE", 0, 0),
    ("SERENEGRACE_KINGSROCK_19", 19, "SERENEGRACE", "KINGSROCK", None, "TACKLE", 1, 0),
    ("SERENEGRACE_KINGSROCK_20", 20, "SERENEGRACE", "KINGSROCK", None, "TACKLE", 0, 0),
    ("NONE_0", 0, None, None, None, "TACKLE", 0, 0),
    ("SHIELDDUST_KINGSROCK_0", 0, None, "KINGSROCK", "SHIELDDUST", "TACKLE", 0, 0),
    ("SHIELDDUST_BREAKER_KINGSROCK_0", 0, "MOLDBREAKER", "KINGSROCK", "SHIELDDUST", "TACKLE", 1, 0),
    ("EMBER_0", 0, None, None, None, "EMBER", 0, 1),
    ("SHIELDDUST_EMBER_0", 0, None, None, "SHIELDDUST", "EMBER", 0, 0),
    ("SHIELDDUST_BREAKER_EMBER_0", 0, "MOLDBREAKER", None, "SHIELDDUST", "EMBER", 0, 1),
    ("SERENEGRACE_NUZZLE_0", 0, "SERENEGRACE", None, None, "NUZZLE", 0, 1),
    ("SERENEGRACE_SHIELDDUST_NUZZLE_0", 0, "SERENEGRACE", None, "SHIELDDUST", "NUZZLE", 0, 0),
    ("KINGSROCK_FLAMECHARGE_0", 0, None, "KINGSROCK", None, "FLAMECHARGE", 1, 1),
    ("SHIELDDUST_KINGSROCK_FLAMECHARGE_0", 0, None, "KINGSROCK", "SHIELDDUST", "FLAMECHARGE", 0, 1),
    ("SECRETPOWER_29", 29, None, None, None, "SECRETPOWER", 0, 1),
    ("SECRETPOWER_30", 30, None, None, None, "SECRETPOWER", 0, 0),
    ("SERENEGRACE_SECRETPOWER_59", 59, "SERENEGRACE", None, None, "SECRETPOWER", 0, 1),
    ("SERENEGRACE_SECRETPOWER_60", 60, "SERENEGRACE", None, None, "SECRETPOWER", 0, 0),
    ("SERENEGRACE_EMBER_19", 19, "SERENEGRACE", None, None, "EMBER", 0, 1),
    ("SERENEGRACE_EMBER_20", 20, "SERENEGRACE", None, None, "EMBER", 0, 0),
)
ABILITY_DOWNLOAD = (
    ("stages", False),
    ("stages", True),
    ("second", False),
    ("second", True),
    ("alone", False),
    ("alone", True),
    ("wonder", False),
    ("plain", False),
)
ABILITY_DOWNLOAD_DIFFERS = ("stages", "second", "alone")
ABILITY_STAGE_BASE = 2
ABILITY_IMPOSTER = (
    ("fly", False),
    ("fly", True),
    ("carried", False),
    ("carried", True),
    ("substitute", False),
    ("plain", False),
    ("plain", True),
    ("unfocused", False),
    ("unfocused", True),
)
ABILITY_IMPOSTER_BLOCKED = ("substitute",)
ABILITY_IMPOSTER_Z_BLOCKED = ("fly", "carried", "substitute")
ABILITY_IMPOSTER_FOCUS = 2
ABILITY_IMPOSTER_ADDED = "GRASS"
ABILITY_FORECAST_BASE = ("SANDSTORM", 0)
ABILITY_FORECAST_OTHERS = ("RAINDANCE", "HAIL", "SUNNYDAY")
ABILITY_PRESSURE = (
    ("HAZE", -1, (1, 3), 3),
    ("HAZE", -1, (2,), 1),
    ("IMPRISON", -1, (1, 3), 3),
    ("SWORDSDANCE", -1, (1,), 1),
    ("TACKLE", 1, (1,), 2),
)
ABILITY_SIDE_ORDER = (
    ("foe 1 faster", (200, 20), False, False, 1),
    ("foe 3 faster", (20, 200), False, False, 3),
    ("equal Speed", (100, 100), False, False, 3),
    ("foe 1 faster under Trick Room", (200, 20), True, False, 3),
    ("foe 3 at 1000 under Trick Room, foe 1 at 900", (900, 1000), True, False, 1),
    ("foe 1 faster, foe 3 first in the round's order", (200, 20), False, True, 1),
)
ABILITY_PROTEAN = (
    ("GRENINJA", "WATERGUN", None, ("WATER", "WATER", None), ("WATER", "DARK", None)),
    ("GRENINJA", "TACKLE", None, ("NORMAL", "NORMAL", None), ("WATER", "DARK", None)),
    ("SNORLAX", "TACKLE", "GRASS", ("NORMAL", "NORMAL", None), ("NORMAL", "NORMAL", "GRASS")),
    ("SNORLAX", "TACKLE", None, ("NORMAL", "NORMAL", None), ("NORMAL", "NORMAL", None)),
)
ABILITY_ASLEEP_DOUBLE = 2
ABILITY_DREAM_HP = 300
ABILITY_BAD_DREAMS_DIVISOR = 8
ABILITY_ABSORB_HEAL_DIVISOR = 4
ABILITY_WONDER_SKIN_ACCURACY = 50
ABILITY_TANGLED_FEET = (2048, 4096)
ABILITY_STAGE_BASE = 3
ABILITY_CRITICAL_ODDS = (16, 24)
ABILITY_CRITICAL_ROLLS = 48
ABILITY_CRITICAL_STAGE = (2, 2)
PARALYSIS_SPEED_CUT = (50, 100)
CONFUSION_ODDS = (33, 100)
THAW_SIDES = 5
MOVE_FANGS = ("THUNDERFANG", "FIREFANG", "ICEFANG")
MOVE_FANG_STATUSES = ("PARALYSIS", "BURN", "FROZEN")
MOVE_ROLL_ODDS = 100
MOVE_Z_FANG_SIDES = 10
MOVE_MINIMIZE_CONTROLS = ("TACKLE", "PHANTOMFORCE")
MOVE_MINIMIZE_FACTOR = 2
MOVE_THAW_CONTROLS = ("SURF", "WATERGUN")
MOVE_WEATHERS = ("none", "RAINDANCE", "SUNNYDAY")
MOVE_CHARGING = ("FLY", "BOUNCE")
MOVE_OHKO = ("FISSURE", "GUILLOTINE", "HORNDRILL", "SHEERCOLD")
MOVE_SHEER_COLD_ACCURACY = 20
MOVE_CORRODED = ("steel", "poison")
MOVE_V_CREATE_DROPS = [0, -1, 0, -1, -1]
MOVE_EARTHQUAKE_FACTORS = {"grassy": 0.5, "dig": 2, "dig_grassy": 2, "grassy_technician": 0.5}
MOVE_GUST_DOUBLING = 2
MOVE_GUST_POWER_FACTORS = {"bounce": 2, "technician": 1.5}
MOVE_GUST_DAMAGE_DOUBLED = {"fly": "plain", "technician_fly": "technician"}
MOVE_SEMI_DOUBLING = 2
MOVE_SEMI_DOUBLINGS = (
    ("EARTHQUAKE", "ARCANINE", "DIG"),
    ("MAGNITUDE", "ARCANINE", "DIG"),
    ("SURF", "ARCANINE", "DIVE"),
    ("WHIRLPOOL", "ARCANINE", "DIVE"),
    ("GUST", "VENUSAUR", "FLY"),
    ("TWISTER", "DRAGONITE", "FLY"),
    ("BODYSLAM", "SNORLAX", "minimize"),
)
MOVE_SEMI_HELD = {
    "belt": ("EXPERTBELT", "FILTER", (("target", 3072), ("attacker", 4915))),
    "orb": ("LIFEORB", "FRIENDGUARD", (("partner", 3072), ("attacker", 5324))),
}
MOVE_FINAL_ITEM_STEPS = {
    "LIFEORB": (5324, 1.3),
    "EXPERTBELT": (4915, 1.2),
    "SNIPER": (6144, 1.5),
    "FILTER": (3072, 0.75),
}
MOVE_METRONOME_MODIFIERS = (4096, 4915, 5734, 6553, 7372, 8192)
MOVE_METRONOME_STEP = 0.2
MOVE_METRONOME_COUNTS = range(7)
MOVE_FINAL_ITEM_CASES = (
    ("Life Orb alone", "BODYSLAM", ("LIFEORB", None, None)),
    ("Expert Belt alone", "STORMTHROW", ("EXPERTBELT", None, None)),
    ("Expert Belt after Sniper and Filter", "STORMTHROW", ("EXPERTBELT", "SNIPER", "FILTER")),
)
MOVE_SEMI_NOT_SUPER = ("BODYSLAM",)
MOVE_SEMI_SPEEDS = {
    "faster": (50, 100, False),
    "slower": (100, 50, False),
    "tie": (80, 80, False),
    "trick_room": (50, 100, True),
}
MOVE_SEMI_PARTNER_SPEED = 1
MOVE_TRICK_ROOM_SPEED = 10000
MOVE_TERRAIN_HALF = 2048
MOVE_WEAKENED_CASES = (
    ("BULLDOZE", "GrassyTerrain", "DIG"),
    ("DRAGONCLAW", "MistyTerrain", "BOUNCE"),
    ("DRAGONCLAW", "MistyTerrain", "DIG"),
)
MOVE_POWER_MODIFIERS = {
    "MAGNET": 4915,
    "CHARGE": 8192,
    "ElectricTerrain": 6144,
    "PsychicTerrain": 6144,
    "MudSportField": 1352,
    "WaterSportField": 1352,
}
MOVE_POWER_CASES = (
    ("spark_electric_terrain", "SPARK", None, ("ElectricTerrain",)),
    ("psybeam_psychic_terrain", "PSYBEAM", None, ("PsychicTerrain",)),
    ("thunder_punch_charge_mud_sport", "THUNDERPUNCH", None, ("CHARGE", "MudSportField")),
    ("fire_punch_water_sport", "FIREPUNCH", None, ("WaterSportField",)),
    (
        "power_85_magnet_electric_terrain_mud_sport",
        "THUNDERPUNCH",
        85,
        ("MAGNET", "ElectricTerrain", "MudSportField"),
    ),
    ("power_1_mud_sport", "THUNDERPUNCH", 1, ("MudSportField",)),
)
MOVE_POWER_ITEM_STEPS = {
    "IRONFIST": (4915, 1.2),
    "RECKLESS": (4915, 1.2),
    "SANDFORCE": (5325, 1.3),
    "AERILATE": (4915, 1.2),
    "PIELELECTRICA": (4915, 1.2),
    "COLEOPTERO": (None, 1.2),
    "STRONGJAW": (6144, 1.5),
    "HEATPROOF": (2048, 0.5),
    "CADUCO": (None, 1.5),
    "SUPEREVIOLITE": (6144, 1.5),
    "FIREGEM": (5325, 1.3),
    "CHARCOAL": (4915, 1.2),
    "MAGNET": (4915, 1.2),
    "FLAMEPLATE": (4915, 1.25),
    "TABLANEUTRA": (None, 1.25),
    "ROCKINCENSE": (4915, 1.2),
    "ROSEINCENSE": (4915, 1.2),
    "SEAINCENSE": (4915, 1.2),
    "WAVEINCENSE": (4915, 1.2),
    "ODDINCENSE": (4915, 1.2),
    "MUSCLEBAND": (4505, 1.1),
    "WISEGLASSES": (4505, 1.1),
    "LUSTROUSORB": (4915, 1.2),
    "ADAMANTORB": (4915, 1.2),
    "GRISEOUSORB": (4915, 1.2),
}
MOVE_POWER_ITEM_CASES = (
    ("Muscle Band alone", "SNORLAX", "BODYSLAM", (None, "MUSCLEBAND"), None, None, ("MUSCLEBAND",)),
    ("Wise Glasses alone", "SNORLAX", "SWIFT", (None, "WISEGLASSES"), None, None, ("WISEGLASSES",)),
    (
        "Muscle Band after Iron Fist",
        "SNORLAX",
        "MEGAPUNCH",
        ("IRONFIST", "MUSCLEBAND"),
        None,
        None,
        ("IRONFIST", "MUSCLEBAND"),
    ),
    (
        "Flame Plate alone",
        "SNORLAX",
        "FLAMETHROWER",
        (None, "FLAMEPLATE"),
        None,
        None,
        ("FLAMEPLATE",),
    ),
    (
        "Tabla Neutra alone",
        "SNORLAX",
        "BODYSLAM",
        (None, "TABLANEUTRA"),
        None,
        None,
        ("TABLANEUTRA",),
    ),
    (
        "Charcoal after Iron Fist and Heatproof",
        "SNORLAX",
        "FIREPUNCH",
        ("IRONFIST", "CHARCOAL"),
        "HEATPROOF",
        None,
        ("IRONFIST", "HEATPROOF", "CHARCOAL"),
    ),
    (
        "Fire Gem after Strong Jaw",
        "SNORLAX",
        "FIREFANG",
        ("STRONGJAW", "FIREGEM"),
        None,
        None,
        ("STRONGJAW", "FIREGEM"),
    ),
    (
        "Sand Force after Super Eviolite",
        "GEODUDE",
        "ROCKTHROW",
        ("SANDFORCE", "SUPEREVIOLITE"),
        None,
        "SANDSTORM",
        ("SUPEREVIOLITE", "SANDFORCE"),
    ),
    ("Reckless alone", "SNORLAX", "DOUBLEEDGE", ("RECKLESS", None), None, None, ("RECKLESS",)),
    ("Aerilate alone", "SNORLAX", "BODYSLAM", ("AERILATE", None), None, None, ("AERILATE",)),
    (
        "Galvanize after Magnet",
        "SNORLAX",
        "BODYSLAM",
        ("PIELELECTRICA", "MAGNET"),
        None,
        None,
        ("PIELELECTRICA", "MAGNET"),
    ),
    ("Coleoptero alone", "SNORLAX", "BODYSLAM", ("COLEOPTERO", None), None, None, ("COLEOPTERO",)),
    (
        "Rock Incense after Reckless and Caduco",
        "SNORLAX",
        "HEADSMASH",
        ("RECKLESS", "ROCKINCENSE"),
        "CADUCO",
        None,
        ("RECKLESS", "CADUCO", "ROCKINCENSE"),
    ),
    (
        "Rose Incense after Reckless and Caduco",
        "SNORLAX",
        "WOODHAMMER",
        ("RECKLESS", "ROSEINCENSE"),
        "CADUCO",
        None,
        ("RECKLESS", "CADUCO", "ROSEINCENSE"),
    ),
    (
        "Sea Incense after Iron Fist and Caduco",
        "SNORLAX",
        "PUNOJET",
        ("IRONFIST", "SEAINCENSE"),
        "CADUCO",
        None,
        ("IRONFIST", "CADUCO", "SEAINCENSE"),
    ),
    (
        "Wave Incense after Iron Fist and Caduco",
        "SNORLAX",
        "PUNOJET",
        ("IRONFIST", "WAVEINCENSE"),
        "CADUCO",
        None,
        ("IRONFIST", "CADUCO", "WAVEINCENSE"),
    ),
    ("Odd Incense alone", "SNORLAX", "PSYCHIC", (None, "ODDINCENSE"), None, None, ("ODDINCENSE",)),
    (
        "Lustrous Orb after Iron Fist and Caduco",
        "PALKIA",
        "PUNOJET",
        ("IRONFIST", "LUSTROUSORB"),
        "CADUCO",
        None,
        ("IRONFIST", "CADUCO", "LUSTROUSORB"),
    ),
    (
        "Adamant Orb after Iron Fist and Caduco",
        "DIALGA",
        "METEORMASH",
        ("IRONFIST", "ADAMANTORB"),
        "CADUCO",
        None,
        ("IRONFIST", "CADUCO", "ADAMANTORB"),
    ),
    (
        "Griseous Orb after Iron Fist and Caduco",
        "GIRATINA",
        "SHADOWPUNCH",
        ("IRONFIST", "GRISEOUSORB"),
        "CADUCO",
        None,
        ("IRONFIST", "CADUCO", "GRISEOUSORB"),
    ),
)
MOVE_POWER_STATS = (50, 22)
MOVE_POWER_SPAN = 4
ABILITY_STAT_POWER = 50
ABILITY_STAT_OTHER = {"attack": 20, "defense": 2000}
ABILITY_STAT_MODIFIERS = {
    "GUTS": 6144,
    "HUSTLE": 6144,
    "SANDSTORM": 6144,
    "STAKEOUT": 8192,
    "GRASSPELT": 6144,
}
ABILITY_STAT_CASES = (
    ("guts", "WINGATTACK", 1, "attack", 81, "ATTACK", 0, ("GUTS",)),
    ("hustle", "WINGATTACK", 1, "attack", 81, "ATTACK", 0, ("HUSTLE",)),
    ("sandstorm_rock", "PSYCHIC", 3, "defense", 81, "SPDEF", 0, ("SANDSTORM",)),
    ("stakeout_stage", "WINGATTACK", 1, "attack", 81, "ATTACK", 1, ("STAKEOUT",)),
    ("grass_pelt_stage", "WINGATTACK", 1, "defense", 81, "DEFENSE", 1, ("GRASSPELT",)),
)
ABILITY_STAT_LEVEL = 50
ABILITY_STAT_HELD_CASES = (
    ("thick_fat_fire", "FLAMETHROWER", 50, None, "THICKFAT", "attack", 81, 81, 2048),
    ("thick_fat_ice", "ICEBEAM", 50, None, "THICKFAT", "attack", 81, 81, 2048),
    ("thick_fat_breaker", "FLAMETHROWER", 50, "MOLDBREAKER", "THICKFAT", "attack", 81, 81, 4096),
    ("water_bubble_fire", "FLAMETHROWER", 50, None, "WATERBUBBLE", "attack", 81, 81, 2048),
    (
        "water_bubble_breaker",
        "FLAMETHROWER",
        50,
        "MOLDBREAKER",
        "WATERBUBBLE",
        "attack",
        81,
        81,
        4096,
    ),
    ("water_bubble_water", "WATERPULSE", 50, "WATERBUBBLE", None, "attack", 81, 81, 8192),
    ("steelworker", "IRONHEAD", 50, "STEELWORKER", None, "attack", 81, 81, 6144),
    ("fur_coat", "WINGATTACK", 45, None, "FURCOAT", "defense", 80, 190, 8192),
    ("fur_coat_psyshock", "PSYSHOCK", 45, None, "FURCOAT", "defense", 80, 190, 8192),
    ("fur_coat_breaker", "WINGATTACK", 45, "MOLDBREAKER", "FURCOAT", "defense", 80, 190, 4096),
)
MOVE_DEFOG_SIDE = (
    "Reflect",
    "Light Screen",
    "Aurora Veil",
    "Mist",
    "Safeguard",
    "Spikes",
    "Toxic Spikes",
    "Stealth Rock",
    "Sticky Web",
)
MOVE_DEFOG_HAZARDS = 4
MOVE_CURED = {
    "HEAL_BELL": {
        "plain": [True, True, True, False, 0],
        "ally_soundproof": [True, False, True, True, 0],
        "user_soundproof": [False, True, True, True, 0],
        "ally_soundproof_mold_breaker": [True, True, True, False, 0],
        "ally_substitute": [True, True, True, False, 0],
    },
    "AROMATHERAPY": {
        "plain": [True, True, True, False, 0],
        "ally_sap_sipper": [True, False, True, True, 0],
        "user_sap_sipper": [True, True, True, False, 0],
        "ally_sap_sipper_mold_breaker": [True, True, True, False, 0],
        "ally_substitute": [True, False, True, False, 0],
        "ally_substitute_infiltrator": [True, True, True, False, 0],
        "ally_substitute_mold_breaker": [True, True, True, False, 0],
    },
}
MOVE_FUSION_FACTORS = {
    "bolt_after_flare": ("bolt", 2),
    "flare_after_bolt": ("flare", 2),
    "bolt_after_flare_then_asleep": ("bolt", 2),
    "bolt_after_bolt": ("bolt", 1),
    "bolt_after_blue_flare": ("bolt", 1),
    "flare_after_bolt_strike": ("flare", 1),
    "bolt_after_flare_then_tackle": ("bolt", 1),
    "bolt_after_absorbed_flare": ("bolt", 1),
    "bolt_after_flare_round": ("bolt", 1),
}
MOVE_SHELL_SMASH = {
    "plain": [[2, -1, 2, -1, 2], False, 0],
    "raised": [[6, -1, 6, -1, 6], False, 3],
    "capped": [[6, -6, 6, -6, 6], False, 5],
}
MOVE_COPIED = {
    "psych_up_focused": [2, 2, ["NORMAL", "NORMAL", None], False],
    "psych_up_unfocused": [0, 2, ["NORMAL", "NORMAL", None], False],
    "transform_focused": [2, 2, ["GHOST", "POISON", "GRASS"], False],
    "transform_unfocused": [0, 2, ["GHOST", "POISON", "GRASS"], False],
}
MOVE_MIMIC_CONTROLS = ("METRONOME", "EMBER")
MOVE_TYPE_LOCK = {"arceus": [False, True], "silvally": [False, True], "multitype": [True, False]}
MOVE_CONVERSION = {
    "ember_first": [["FIRE", "FIRE", None], False],
    "tackle_first": [["NORMAL", "NORMAL", None], True],
    "conversion_first": [["NORMAL", "NORMAL", None], True],
}
MOVE_CAMOUFLAGE = {
    "normal": [["NORMAL", "NORMAL", None], True],
    "normal_flying": [["NORMAL", "NORMAL", None], False],
    "normal_added": [["NORMAL", "NORMAL", None], False],
    "cave": [["ROCK", "ROCK", None], False],
}
MOVE_REFLECT_TYPE = {
    "same_types": [["NORMAL", "NORMAL", None], False],
    "added": [["GHOST", "POISON", "GRASS"], False],
    "typeless": [["NORMAL", "NORMAL", None], True],
    "typeless_added": [["NORMAL", "NORMAL", "GRASS"], False],
}
MOVE_ROUND_RAISED = {
    "partner": [2],
    "foe": [1],
    "both": [1],
    "ghost": [2],
    "moved": [],
}
MOVE_PAYBACK_DOUBLED = {
    "waiting": False,
    "moved": True,
    "item": True,
    "switched_in": False,
    "replaced": False,
}
MOVE_WEATHER_BALL_WEATHERS = ("none", "RAINDANCE", "SUNNYDAY", "SANDSTORM", "STRONGWINDS")
MOVE_WEATHER_BALL_DOUBLED = ("RAINDANCE", "SUNNYDAY", "SANDSTORM")
MOVE_SOLAR_WEAKENED = ("RAINDANCE", "SANDSTORM")
MOVE_SOLAR = ("SOLARBEAM", "SOLARBLADE")
MOVE_SPEEDS = (
    (100, 100),
    (100, 101),
    (100, 400),
    (199, 100),
    (200, 100),
    (300, 100),
    (400, 100),
    (900, 100),
)
MOVE_ELECTRO_BALL_POWERS = (40, 60, 80, 120, 150)
MOVE_GYRO_BALL = (25, 150)
MOVE_CRUSH_GRIP = ("CRUSHGRIP", "WRINGOUT")
MOVE_CRUSH_GRIP_POWER = 120
MOVE_CRUSH_GRIP_TOTALS = range(200, 240)
MOVE_FURY_CUTTER_USES = 5
MOVE_PURSUIT_DOUBLING = 2
MOVE_PURSUIT_CASES = ("double", "uturn", "destiny", "knocked", "disabled")
MOVE_RAGE_CASES = ("substitute", "hit", "behind", "ally", "missed", "other", "struggle")
MOVE_FURY_CUTTER = (4, 160)
MOVE_PRESENT_ROLLS = 10
MOVE_PRESENT = ((2, None), (6, 40), (9, 80), (10, 120))
MOVE_MAGNITUDE_POWER = 110
MOVE_HIDDEN_POWER_ATTACK = (400, 100)
MOVE_HIDDEN_POWER_IV = 30
MOVE_STALL = (3, 729)
MOVE_STALL_ROLLED = ("PROTECT", "DETECT", "ENDURE", "KINGSSHIELD", "SPIKYSHIELD", "BANEFULBUNKER")
MOVE_STALL_CASES = {
    "protect": [("PROTECT", 1, "pass")] * 7,
    "detect_failed": [("DETECT", 1, "pass"), ("DETECT", 1, "fail"), ("DETECT", 1, "pass")],
    "round_between": [("PROTECT", 1, "pass"), ("PROTECT", 2, "pass"), ("PROTECT", 1, "pass")],
    "shared": [
        ("PROTECT", 1, "pass"),
        ("DETECT", 1, "pass"),
        ("QUICKGUARD", 1, "pass"),
        ("WIDEGUARD", 1, "pass"),
        ("ENDURE", 1, "pass"),
        ("ENDURE", 1, "fail"),
    ],
    "shields": [
        ("KINGSSHIELD", 1, "pass"),
        ("SPIKYSHIELD", 1, "pass"),
        ("BANEFULBUNKER", 1, "pass"),
        ("ENDURE", 1, "pass"),
        ("QUICKGUARD", 1, "pass"),
        ("KINGSSHIELD", 1, "fail"),
    ],
    "shield_failed": [
        ("SPIKYSHIELD", 1, "pass"),
        ("BANEFULBUNKER", 1, "fail"),
        ("KINGSSHIELD", 1, "pass"),
    ],
}
MOVE_BREAK_CASES = (
    ("feint", "FEINT", None, True, True),
    ("feint_unguarded", "FEINT", None, False, True),
    ("feint_ghost", "FEINT", "GHOST", True, False),
    ("shadow_force", "SHADOWFORCE", "PSYCHIC", True, True),
    ("shadow_force_normal", "SHADOWFORCE", None, True, False),
    ("phantom_force", "PHANTOMFORCE", "PSYCHIC", True, True),
    ("phantom_force_normal", "PHANTOMFORCE", None, True, False),
)
MOVE_BREAK_CHARGING = ("SHADOWFORCE", "PHANTOMFORCE")
MOVE_KINGS_SHIELD_DROP = 2
MOVE_SPIKY_SHIELD_SHARE = 8
MOVE_SHIELD_CASES = (
    ("kings_shield", "KingsShield", "TACKLE", "SNORLAX", False, False),
    ("kings_shield_substitute", "KingsShield", "TACKLE", "SNORLAX", False, True),
    ("kings_shield_ranged", "KingsShield", "WATERGUN", "SNORLAX", False, False),
    ("spiky_shield", "SpikyShield", "TACKLE", "SNORLAX", False, False),
    ("spiky_shield_magic_guard", "SpikyShield", "TACKLE", "SNORLAX", True, False),
)
MOVE_BOND_MOVES = (
    "DESTINYBOND",
    "DESTINYBOND",
    "DESTINYBOND",
    "TACKLE",
    "DESTINYBOND",
    "DESTINYBOND",
)
MOVE_LOCKS = ("DISABLE", "TAUNT", "ENCORE")
MOVE_LOCK_CASES = (
    ("waiting", 1, True, False),
    ("moved", 1, True, True),
    ("switching", 1, False, False),
    ("new", 0, False, False),
    ("new_waiting", 0, True, False),
)
MOVE_ENCORE_CONTROLS = ("TACKLE", "SPLASH")
MOVE_SLEEP_TALK_CONTROLS = ("TACKLE", "SNORE")
MOVE_SLEEP_TALK_RESTRICTED = ("TACKLE", "SLEEPTALK", "EMBER", "SPLASH")
MOVE_CALLED_PAST = {
    "sleep_talk_disabled": ("sleep_talk", "disabled", "TACKLE", True, None),
    "sleep_talk_imprisoned": ("sleep_talk", "imprisoned", "TACKLE", True, None),
    "sleep_talk_tormented": ("sleep_talk", "tormented", "TACKLE", True, None),
    "egg_taunted": ("egg", "taunted", "AGILITY", True, None),
    "future_disabled": ("future", "disabled", "FUTURESIGHT", True, None),
    "future_imprisoned": ("future", "imprisoned", "FUTURESIGHT", True, None),
    "sleep_talk_gravity": ("sleep_talk", "gravity", "JUMPKICK", False, "debido a la gravedad"),
    "sleep_talk_heal_block": ("sleep_talk", "heal_block", "RECOVER", False, "debido a Anticura"),
    "chosen_disabled": ("chosen", "disabled", "TACKLE", False, "está desactivado"),
    "chosen_imprisoned": ("chosen", "imprisoned", "TACKLE", False, "porque está sellado"),
    "chosen_tormented": ("chosen", "tormented", "TACKLE", False, "debido al Tormento"),
    "chosen_taunted": ("chosen", "taunted", "AGILITY", False, "debido a la Mofa"),
    "chosen_me_first_taunted": ("chosen", "taunted_foe_chose", "MEFIRST", True, None),
    "chosen_torment_landed": ("chosen", "torment_landed", "TACKLE", True, None),
    "chosen_torment_last_round": (
        "chosen",
        "torment_last_round",
        "TACKLE",
        False,
        "debido al Tormento",
    ),
    "locked_outrage_tormented": ("chosen", "locked", "OUTRAGE", True, None),
    "locked_rollout_tormented": ("chosen", "locked", "ROLLOUT", True, None),
    "locked_uproar_tormented": ("chosen", "locked", "UPROAR", True, None),
    "locked_bide_tormented": ("chosen", "locked", "BIDE", True, None),
}
MOVE_TAUNT_CHOOSABLE = ("MEFIRST", "AGILITY", "TACKLE")
MOVE_TAUNT_MESSAGE = "por la mofa"
MOVE_TAUNT_TURNS = 3
MOVE_ASSIST_CONTROLS = (
    "RAZORWIND",
    "SOLARBEAM",
    "SOLARBLADE",
    "FREEZESHOCK",
    "ICEBURN",
    "SKYATTACK",
    "SKULLBASH",
    "METALBURST",
    "TACKLE",
)
MOVE_ASSIST_PARTY = ("TACKLE", "PROTECT", "RAZORWIND", "METALBURST")
MOVE_ASSIST_OWN = "EMBER"
MOVE_LOCK_ON = ("LOCKON", "MINDREADER")
MOVE_LOCK_ON_USES = 3
MOVE_LOCK_LIFETIME = {
    "unlocked": (False, False),
    "locked": (True, True),
    "target_switched": (False, True),
    "target_back": (True, True),
    "baton_passed": (False, False),
    "both_partners": (True, True),
}
MOVE_HELPING_HAND_USES = 3
MOVE_HELPING_HAND_BOOST = 1.5
MOVE_IDENTIFY = ("FORESIGHT", "ODORSLEUTH", "MIRACLEEYE")
MOVE_IDENTIFIED = (None, "Foresight", "MiracleEye")
MOVE_SCREENED = ("HEALBLOCK", "EMBARGO", "TELEKINESIS", "QUASH")
MOVE_FLAG_ROUNDS = 5
MOVE_FLAG_MESSAGES = {"gravity": "debido a la gravedad", "heal": "debido a Anticura"}
MOVE_ROUND_HEALS = (("AQUARING", "AquaRing"), ("INGRAIN", "Ingrain"))
MOVE_ROUND_HEAL_SHARE = 16
MOVE_THROUGH_SUBSTITUTE = ("BESTOW",)
MOVE_SUBSTITUTE_CASES = (
    ("with no substitute", False, False),
    ("behind a substitute", True, False),
    ("behind a substitute, used by an Infiltrator holder", True, True),
)
MOVE_GIFT_BERRY = "CHERIBERRY"
MOVE_GIFT_CASES = (
    ("plain", False, False, False),
    ("with a foe holding Unnerve", True, False, False),
    ("at a protected target", False, True, False),
    ("by a Klutz holder", False, False, True),
)
MOVE_KNOCK_OFF_CASES = (
    ("holding nothing", None, False),
    ("holding Leftovers", "LEFTOVERS", False),
    ("holding Leftovers with Sticky Hold", "LEFTOVERS", True),
)
MOVE_KNOCK_OFF_BOOST = (3, 2)
MOVE_STEAL_EAT = ("BUGBITE", "PLUCK")
MOVE_STEAL_EAT_BERRY = "SITRUSBERRY"
MOVE_STEAL_EAT_CASES = (
    ("plain", False, False),
    ("with Klutz", True, False),
    ("under Embargo", False, True),
)
MOVE_SITRUS_SHARE = 4
MOVE_INCINERATE_BERRY = "CHERIBERRY"
MOVE_INCINERATE_CASES = (
    ("plain", False, False),
    ("with Sticky Hold", True, False),
    ("with Sticky Hold, by a Mold Breaker holder", True, True),
)
MOVE_RECYCLE_ITEMS = ("CHERIBERRY", "LEFTOVERS")
MOVE_MULTI_HIT = "BULLETSEED"
MOVE_MULTI_HIT_ODDS = ((2, 35), (3, 35), (4, 15), (5, 15))
MOVE_MULTI_HIT_MAX = 5
MOVE_TRIPLE_KICK_HITS = 3
MOVE_TRIPLE_KICK_CASES = (
    ("plain", False, False),
    ("by a Skill Link holder", True, False),
    ("by a Loaded Dice holder", False, True),
    ("by a Skill Link holder with Loaded Dice", True, True),
)
MOVE_SECRET_POWER_ENVIRONMENT = "MovingWater"
MOVE_SECRET_POWER_STAGE = -6
MOVE_SECRET_POWER_CASES = (
    ("with no terrain", None, None, None),
    ("under Electric Terrain", "ElectricTerrain", None, None),
    ("under Electric Terrain at a Limber holder", "ElectricTerrain", "LIMBER", None),
    ("under Grassy Terrain", "GrassyTerrain", None, None),
    ("under Grassy Terrain at an Insomnia holder", "GrassyTerrain", "INSOMNIA", None),
    ("under Misty Terrain", "MistyTerrain", None, None),
    ("under Misty Terrain at a target at -6 Special Attack", "MistyTerrain", None, "SPATK"),
    ("under Psychic Terrain", "PsychicTerrain", None, None),
    ("under Psychic Terrain at a target at -6 Speed", "PsychicTerrain", None, "SPEED"),
)
MOVE_SECRET_POWER_EFFECTS = {
    None: ("stage", "ATTACK"),
    "ElectricTerrain": ("status", "PARALYSIS"),
    "GrassyTerrain": ("status", "SLEEP"),
    "MistyTerrain": ("stage", "SPATK"),
    "PsychicTerrain": ("stage", "SPEED"),
}
MOVE_SECRET_POWER_STAGES = ("ATTACK", "SPATK", "SPEED")
MOVE_RECOIL = ("BRAVEBIRD", "WOODHAMMER", "DOUBLEEDGE", "VOLTTACKLE", "FLAREBLITZ")
MOVE_RECOIL_SHARE = (33, 100)
MOVE_RECOIL_DAMAGES = range(1, 401)
MOVE_HEAL_TOTALS = range(100, 124)
MOVE_WEATHER_HEALS = ("SYNTHESIS", "MOONLIGHT", "MORNINGSUN")
MOVE_WEATHER_HEAL_WEATHERS = (
    None,
    "SUNNYDAY",
    "HARSHSUN",
    "RAINDANCE",
    "HEAVYRAIN",
    "SANDSTORM",
    "HAIL",
    "STRONGWINDS",
)
MOVE_WEATHER_HEAL_FACTORS = {
    "SUNNYDAY": 2732,
    "HARSHSUN": 2732,
    "RAINDANCE": 1024,
    "HEAVYRAIN": 1024,
    "SANDSTORM": 1024,
    "HAIL": 1024,
}
MOVE_WEATHER_HEAL_DEFAULT = 2048
MOVE_WEATHER_HEAL_HOLDERS = (
    ("HARSHSUN", "DESOLATELAND"),
    ("HEAVYRAIN", "PRIMORDIALSEA"),
    ("STRONGWINDS", "DELTASTREAM"),
)
MOVE_MEGA_LAUNCHER_HEAL = 3072
MOVE_MODIFIER_BASE = 4096
MOVE_GRAVITY_ACCURACY = 6840
MOVE_GRAVITY_MOVES = (
    "ZAPCANNON",
    "SING",
    "FOCUSBLAST",
    "SLEEPPOWDER",
    "HYDROPUMP",
    "FIREBLAST",
    "ROCKSLIDE",
)
MOVE_GRAVITY_CASES = (
    ("without Gravity", False, 0, False),
    ("under Gravity", True, 0, False),
    ("under Gravity at +1 evasion", True, 1, False),
    ("under Gravity at +2 evasion", True, 2, False),
    ("under Gravity at -1 evasion", True, -1, False),
    ("under Gravity at +1 evasion with Foresight", True, 1, True),
)
MOVE_GRASSY_TWO_TURNS = (None, "DIG", "DIVE", "FLY", "BOUNCE", "SHADOWFORCE")
MOVE_GRASSY_SHARE = 16
MOVE_MISTY_CASES = (
    ("with no terrain", False, None, False, None),
    ("under Misty Terrain", True, None, False, None),
    ("under Misty Terrain at a Levitate holder", True, "LEVITATE", False, None),
    (
        "under Misty Terrain at a Levitate holder by a Mold Breaker holder",
        True,
        "LEVITATE",
        True,
        None,
    ),
    ("under Misty Terrain at a Pokémon in Dig", True, None, False, "DIG"),
)
MOVE_MISTY_TEXT = "Campo de Niebla"
MOVE_PSYCHIC_CASES = (
    ("at a foe", 1, None),
    ("at an ally", 2, None),
    ("at a foe in Dig", 1, "DIG"),
)
MOVE_PSYCHIC_TEXT = "Campo Psíquico"
MOVE_PLEDGES = ("GRASSPLEDGE", "FIREPLEDGE", "WATERPLEDGE")
MOVE_PLEDGE_POWER = 150
MOVE_PLEDGE_TURNS = 4
MOVE_PLEDGE_COMBINED = (
    (frozenset(("GRASSPLEDGE", "FIREPLEDGE")), "FIRE", "SeaOfFire", 1),
    (frozenset(("FIREPLEDGE", "WATERPLEDGE")), "WATER", "Rainbow", 0),
    (frozenset(("GRASSPLEDGE", "WATERPLEDGE")), "GRASS", "Swamp", 1),
)
MOVE_PLEDGE_CASES = (
    ("combined", None),
    ("at a protected target", "protect"),
    ("at a target at +6 evasion", "evasion"),
    ("with the first user fainted before the second", "fainted"),
    ("with the effect already up", "up"),
)
MOVE_PLEDGE_UP = 2
MOVE_PLEDGE_WAITING = "está esperando"
MOVE_SEA_OF_FIRE_CASES = (
    ("with no weather", None, None, False),
    ("in rain", "RAINDANCE", None, False),
    ("in heavy rain", "HEAVYRAIN", None, False),
    ("at a Magic Guard holder", None, "MAGICGUARD", False),
    ("at a Fire-type", None, None, True),
)
MOVE_SEA_OF_FIRE_SHARE = 8
MOVE_SEA_OF_FIRE_PRIMAL = ("HEAVYRAIN", "PRIMORDIALSEA")
MOVE_SWAMP_SPEED = 102
MOVE_SWAMP_MODIFIER = 1024
MOVE_SWAMP_CASES = (
    ("plain", False, False),
    ("in a swamp", True, False),
    ("paralysed", False, True),
    ("paralysed in a swamp", True, True),
)
MOVE_PARALYSIS_CUT = (50, 100)
MOVE_RAINBOW_MOVES = (("EMBER", False), ("BITE", True), ("SECRETPOWER", False))
MOVE_RAINBOW_FANG = "THUNDERFANG"
MOVE_RAINBOW_FACTOR = 2
MOVE_VEIL_TURNS = 5
MOVE_VEIL_CLAY_TURNS = 8
MOVE_VEIL_UP = 2
MOVE_VEIL_SCREEN = 3
MOVE_VEIL_MODIFIERS = {"double": 2732, "single": 2048}
MOVE_VEIL_BASE = 4096
MOVE_VEIL_USE_CASES = (
    ("in hail", "HAIL", None, None),
    ("in hail holding Light Clay", "HAIL", "LIGHTCLAY", None),
    ("with no weather", None, None, None),
    ("in rain", "RAINDANCE", None, None),
    ("in hail with the veil up", "HAIL", None, "veil"),
    ("in hail with Reflect up", "HAIL", None, "reflect"),
    ("in hail with a Cloud Nine foe", "HAIL", None, "cloudnine"),
)
MOVE_VEIL_CRITICAL = "STORMTHROW"
MOVE_VEIL_DAMAGE_CASES = (
    ("a physical move", "BODYSLAM", 0, 1, None, True),
    ("a special move", "PSYCHIC", 0, 1, None, True),
    ("a physical move in a single battle", "BODYSLAM", 0, 1, "single", True),
    ("a special move in a single battle", "PSYCHIC", 0, 1, "single", True),
    ("a physical move under Reflect", "BODYSLAM", 0, 1, "reflect", False),
    ("a special move under Light Screen", "PSYCHIC", 0, 1, "lightscreen", False),
    ("a physical move under Light Screen", "BODYSLAM", 0, 1, "lightscreen", True),
    ("a special move under Reflect", "PSYCHIC", 0, 1, "reflect", True),
    ("a critical hit", MOVE_VEIL_CRITICAL, 0, 1, None, False),
    ("an Infiltrator user", "BODYSLAM", 0, 1, "infiltrator", False),
    ("Brick Break", "BRICKBREAK", 0, 1, None, False),
    ("the target's ally", "BODYSLAM", 2, 0, None, True),
    ("the target itself", "BODYSLAM", 0, 0, None, False),
)
MOVE_VEIL_ROUNDS = (1, 2)
MOVE_VEIL_BREAKERS = ("brick-break", "psychic-fangs")
MOVE_SCREEN_DAMAGE_CASES = (
    ("a physical move under Reflect", "BODYSLAM", 0, 1, "reflect", None, True),
    ("a special move under Light Screen", "PSYCHIC", 0, 1, "lightscreen", None, True),
    ("Reflect in a single battle", "BODYSLAM", 0, 1, "reflect", "single", True),
    ("Light Screen in a single battle", "PSYCHIC", 0, 1, "lightscreen", "single", True),
    ("a physical move under Light Screen", "BODYSLAM", 0, 1, "lightscreen", None, False),
    ("a special move under Reflect", "PSYCHIC", 0, 1, "reflect", None, False),
    ("a critical hit under Reflect", MOVE_VEIL_CRITICAL, 0, 1, "reflect", None, False),
    ("an Infiltrator user under Reflect", "BODYSLAM", 0, 1, "reflect", "infiltrator", False),
    ("Brick Break under Reflect", "BRICKBREAK", 0, 1, "reflect", None, False),
    ("the target's ally under Reflect", "BODYSLAM", 2, 0, "reflect", None, True),
    ("Reflect with the veil up", "BODYSLAM", 0, 1, "reflect", "veil", False),
)
MOVE_FINAL_TIE_CASES = (
    ("Aurora Veil in a single battle", "BODYSLAM", "veil", "single"),
    ("Aurora Veil in a double battle", "BODYSLAM", "veil", "double"),
    ("Reflect in a single battle", "BODYSLAM", "reflect", "single"),
    ("Light Screen in a double battle", "PSYCHIC", "lightscreen", "double"),
)
MOVE_FINAL_TIE_DAMAGE = range(100, 2000)
MOVE_FINAL_TIE_TOP_STAT = 4000
MOVE_FINAL_TIE_GUARD_STAT = 100
MOVE_SCREEN_BREAKS = {"brick-break": "GHOST", "psychic-fangs": "DARK"}
MOVE_SCREEN_BREAK_SETUPS = ("hit", "miss", "immune", "ally", "protect", "fly")
MOVE_SCREEN_KEPT = ("protect", "fly")
MOVE_SOURCE_STATS = ("ATTACK", "SPATK", "SPEED")
MOVE_SOURCE_DROPS = {
    "STRENGTHSAP": ("ATTACK",),
    "TEARFULLOOK": ("ATTACK", "SPATK"),
    "TOXICTHREAD": ("SPEED",),
}
MOVE_SOURCE_SETUPS = (
    "plain",
    "SUBSTITUTE",
    "MIST",
    "CLEARBODY",
    "WHITESMOKE",
    "HYPERCUTTER",
    "FLOWERVEIL",
    "DEFIANT",
    "COMPETITIVE",
)
MOVE_SOURCE_BLOCKS = {
    "MIST": MOVE_SOURCE_STATS,
    "CLEARBODY": MOVE_SOURCE_STATS,
    "WHITESMOKE": MOVE_SOURCE_STATS,
    "FLOWERVEIL": MOVE_SOURCE_STATS,
    "HYPERCUTTER": ("ATTACK",),
}
MOVE_SOURCE_RAISERS = {"DEFIANT": "ATTACK", "COMPETITIVE": "SPATK"}
MOVE_SOURCE_RAISE = 2
MOVE_SOURCE_FLOOR = -6
MOVE_SOURCE_EXTRA = (
    ("STRENGTHSAP", "plain", MOVE_SOURCE_FLOOR),
    ("STRENGTHSAP", "plain", -2),
    ("STRENGTHSAP", "plain", 2),
    ("TOXICTHREAD", "STEEL", 0),
    ("TOXICTHREAD", "CORROSION", 0),
)
MOVE_SOURCE_UNPOISONED = ("SUBSTITUTE", "STEEL")
MOVE_VENOM_CASES = (
    ("poisoned", "healthy"),
    ("toxic", "poisoned"),
    ("healthy", "healthy"),
)
MOVE_DIAMOND_STORM_RAISE = 2
MOVE_FELL_STINGER_RAISE = 3
MOVE_PARTING_SETUPS = (
    "plain",
    "SUBSTITUTE",
    "MIST",
    "CLEARBODY",
    "SOUNDPROOF",
    "SOUNDPROOF_MOLDBREAKER",
    "floor",
)
MOVE_PARTING_BLOCKED = ("MIST", "CLEARBODY", "SOUNDPROOF", "floor")
MOVE_GROUND_MOVES = ("smack-down", "thousand-arrows")
MOVE_GROUND_SETUPS = (
    "plain",
    "FLYING",
    "LEVITATE",
    "FLY",
    "BOUNCE",
    "MAGNETRISE",
    "TELEKINESIS",
    "FLYING_IRONBALL",
    "FLYING_INGRAIN",
    "FLYING_GRAVITY",
    "FLYING_ROOST",
    "FLYING_SUBSTITUTE",
)
MOVE_GROUND_GROUNDED = (
    "FLYING",
    "LEVITATE",
    "FLY",
    "BOUNCE",
    "MAGNETRISE",
    "TELEKINESIS",
)
MOVE_GROUND_CHARGING = ("FLY", "BOUNCE")
MOVE_ARROWS_TYPES = (
    ("FLYING", "ELECTRIC"),
    ("FLYING", "STEEL"),
    ("FLYING", "FLYING"),
    ("ELECTRIC", "ELECTRIC"),
)
MOVE_ARROWS_STATES = (
    "airborne",
    "LEVITATE",
    "SMACKDOWN",
    "GRAVITY",
    "IRONBALL",
    "RINGTARGET",
    "ROOST",
    "RINGTARGET_MAGNETRISE",
    "RINGTARGET_TELEKINESIS",
    "RINGTARGET_LEVITATE",
    "RINGTARGET_LEVITATE_MOLDBREAKER",
)
MOVE_ARROWS_NEUTRAL = (
    "airborne",
    "LEVITATE",
    "IRONBALL",
    "RINGTARGET_MAGNETRISE",
    "RINGTARGET_TELEKINESIS",
    "RINGTARGET_LEVITATE",
)
MOVE_PRESS_TYPES = (
    ("NORMAL", "NORMAL"),
    ("GRASS", "GRASS"),
    ("STEEL", "STEEL"),
    ("ELECTRIC", "FLYING"),
    ("GHOST", "GHOST"),
    ("ROCK", "STEEL"),
    ("BUG", "FIGHTING"),
)
MOVE_PRESS_DAMAGE_TYPES = ("NORMAL", "GRASS", "STEEL")
MOVE_TYPE_NEUTRAL = 8
MOVE_TYPE_SINGLE = 2
MOVE_TELEKINESIS_CASES = (
    ("DIGLETT", "diglett"),
    ("DUGTRIO", "dugtrio-alola"),
    ("SANDYGAST", "sandygast"),
    ("PALOSSAND", "palossand"),
    ("GENGAR", "gengar-mega"),
    ("GENGAR", "gengar"),
    ("SNORLAX", "snorlax"),
)
MOVE_TELEKINESIS_IMMUNE = ("DIGLETT", "DUGTRIO", "SANDYGAST", "PALOSSAND")
MOVE_TELEKINESIS_MEGA = ("GENGAR", "gengar-mega")
MOVE_TELEKINESIS_STONE = "GENGARITA"
MOVE_REDIRECT_MOVES = ("RAGEPOWDER", "FOLLOWME")
MOVE_REDIRECT_SETUPS = ("plain", "GRASS", "OVERCOAT")
MOVE_DRAIN_FRACTIONS = {"0DD": (1, 2), "0DE": (1, 2), "14F": (3, 4)}
MOVE_DRAIN_HPS = (6, 7)
MOVE_DRAIN_SUBSTITUTE = 3
MOVE_DRAIN_USER_HP = 1
MOVE_DRAIN_FAINTED_HP = 3
MOVE_BIG_ROOT_HEAL = 5324
MOVE_SPIT_UP_SETUPS = ("plain", "GHOST", "PROTECT")
MOVE_SPIT_UP_HITS = ("plain",)
MOVE_STOCKPILE_LAYERS = 2
MOVE_SWALLOW_HEALS = ((1, 4), (1, 2), (1, 1))
MOVE_SWALLOW_TOTALS = range(400, 404)
MOVE_FUTURE_MOVES = ("future-sight", "doom-desire")
MOVE_SUCKER_CASES = (
    ("attack", "tackle"),
    ("me-first", "me-first"),
    ("status", "growl"),
    ("moved", "tackle"),
    ("recharging", "tackle"),
)
MOVE_SUCKER_HITS = ("attack", "me-first")
MOVE_ORDER_MOVES = ("after-you", "quash")
MOVE_QUASH_SPEEDS = (400, 200, 300, 100)
MOVE_QUASH_USES = ((0, 3), (2, 1))
MOVE_TYPE_ADD_CASES = (
    ("trick-or-treat", "ARCEUS", "MULTITYPE", False),
    ("forests-curse", "ARCEUS", "MULTITYPE", False),
    ("forests-curse", "SNORLAX", None, True),
    ("trick-or-treat", "SNORLAX", None, False),
)
MOVE_PROTECT_CASES = ("bestow", "block", "mean-look", "roar", "whirlwind", "memento", "struggle")
MOVE_REFLECT_CASES = ("confide", "trick-or-treat")
MOVE_SNATCH_CASES = ("aqua-ring", "misty-terrain", "trick-or-treat")
MOVE_MIRROR_CASES = (
    "chatter",
    "feather-dance",
    "feint",
    "trick-or-treat",
    "venom-drench",
    "eerie-impulse",
    "noble-roar",
    "strength-sap",
    "belch",
)
MOVE_POWDER_SETUPS = ("plain", "GRASS", "OVERCOAT")
MOVE_POWDER_CASES = (
    ("cotton-spore", "plain"),
    ("cotton-spore", "GRASS"),
    ("cotton-spore", "OVERCOAT"),
    ("telekinesis", "GRASS"),
    ("telekinesis", "OVERCOAT"),
    ("leech-seed", "OVERCOAT"),
    ("leech-seed", "GRASS"),
)
MOVE_SEED_IMMUNE = ("leech-seed", "GRASS")
MOVE_POWER_FLAGS = (
    ("bite", "isBitingMove?"),
    ("punch", "isPunchingMove?"),
    ("sound", "isSoundBased?"),
    ("pulse", "isPulseMove?"),
    ("bullet", "isBombMove?"),
)
MOVE_BOOST_CASES = (
    ("bug-bite", "STRONGJAW", "bite"),
    ("crunch", "STRONGJAW", "bite"),
    ("flash-cannon", "MEGALAUNCHER", "pulse"),
    ("origin-pulse", "MEGALAUNCHER", "pulse"),
    ("dark-pulse", "MEGALAUNCHER", "pulse"),
)
MOVE_BOOST = 1.5
MOVE_BULLET_CASES = ("barrage", "pollen-puff", "energy-ball", "body-slam")
MOVE_CRITICAL_CASES = ("twineedle", "drill-peck", "spirit-shackle", "slash")
MOVE_CRITICAL_ODDS = (24, 8)
MOVE_KINGS_ROCK_CASES = (
    ("tackle", "KINGSROCK"),
    ("flamethrower", "KINGSROCK"),
    ("dark-pulse", "KINGSROCK"),
    ("thunder-fang", "KINGSROCK"),
    ("waterfall", "KINGSROCK"),
    ("noble-roar", "KINGSROCK"),
    ("struggle", "KINGSROCK"),
    ("flamethrower", "RAZORFANG"),
    ("dark-pulse", "RAZORFANG"),
)
MOVE_KINGS_ROCK_ODDS = 100
MOVE_TARGET_CASES = (
    ("cotton-spore", 1, "plain", (1, 3)),
    ("venom-drench", 1, "poisoned", (1, 3)),
    ("venom-drench", 1, "protect", (3,)),
    ("razor-wind", 1, "plain", (1, 3)),
    ("razor-wind", 1, "powerherb", (1, 3)),
    ("razor-wind", 1, "wideguard", ()),
    ("thousand-arrows", 1, "plain", (1, 3)),
    ("thousand-arrows", 1, "wideguard", ()),
    ("curse", 1, "ghost", (0, 1)),
    ("curse", 3, "ghost", (0, 3)),
    ("curse", -1, "ghost", (0, 3)),
    ("curse", 1, "followme", (0, 3)),
    ("curse", 3, "plain", (0,)),
    ("nature-power", 1, "plain", (1,)),
    ("nature-power", 3, "plain", (3,)),
)
MOVE_TARGET_CHARGE = ("torbellino", "Hierba")
SLEEP_TURNS = (2, 5)
REST_SLEEP = 3
EARLY_BIRD_STEP = 2
BURN_HPS = (300, 47, 20)
BURN_DIVISOR = 16
HEATPROOF_DIVISOR = 2
SHED_SKIN_ODDS = (33, 100)
ROUND_LOSS_HPS = (300, 47, 15)
WEATHER_HEAL_TEXT = "ha restaurado algunos PS"
HAIL_DIVISOR = 16
POISON_DIVISOR = 8
ALQUIMIAVIL_DIVISOR = 6
TOXIC_DIVISOR = 16
ALQUIMIAVIL_TOXIC_DIVISOR = 8
TOXIC_ROUNDS = (1, 2, 3, 16)
TOXIC_CAP = 15
NUZLOCKE_LINE = "package nuzlocke ready"
NUZLOCKE_DEATH_LINE = re.compile(r"package death (\d+): (\w+)")
NUZLOCKE_REVIVES = ("REVIVE", "MAXREVIVE", "REVIVALHERB", "SACREDASH", "Cenizas")
NUZLOCKE_FIELD_REVIVES = ("REVIVE", "MAXREVIVE", "REVIVALHERB", "Cenizas")
NUZLOCKE_BATTLE_REVIVES = ("REVIVE", "MAXREVIVE", "REVIVALHERB")
NUZLOCKE_NO_EFFECT = "No tendrá ningún efecto."
NUZLOCKE_WIPED_OUT = "Todos tus Pokémon han caído. Un admin revisará tu caso."
NUZLOCKE_TOTAL_WIPE_LINE = "party and PC wiped: battles held back"
NUZLOCKE_HELD_LINE = "battle held back, every Pokémon fallen"
NUZLOCKE_LIVING_LINE = "a Pokémon lives again: battles allowed"
NUZLOCKE_RANDOM_DRAWS = 2000
NUZLOCKE_HELD_DRAWS = 500
NUZLOCKE_BALL_DRAWS = 20
NUZLOCKE_PICKUPS = 2000
CONTRARY_MESSAGE = "activado!"
CONTRARY_FAILED = "¡Pero falló!"
WONDER_GUARD_MESSAGE = "evitó el daño usando Superguarda"
WONDER_GUARD_FUTURE = (("future-sight", "FIGHTING"), ("doom-desire", "ROCK"))
NUZLOCKE_PRISON_MAPS = (221, 254)
NUZLOCKE_MART = ("POKEBALL", "REVIVE", "MAXREVIVE", "REVIVALHERB", "SACREDASH", "Cenizas")
CAPTURES_LINE = "package captures ready"
CAPTURES_MINE = "PIKACHU"
CAPTURES_PLAIN = "RATTATA"
CAPTURES_OWNED = "ZUBAT"
CAPTURES_LEGENDARY = "ARTICUNO"
CAPTURES_GIFT = "EEVEE"
CAPTURES_ENDED = (
    "¡Tu aventura ha terminado! Tras los créditos ya no puedes atrapar más Pokémon:"
    " en la copa lucharán los que ya tienes."
)
CAPTURES_REFUSED = (
    "¡La regla de una captura por mapa te impide atrapar un Pokémon en un mapa en el que ya "
    "tuviste un encuentro!"
)
CAPTURES_ITEM_CHOICE = 3
CAPTURES_QUICK_BALL = 4
WILD_CALL = re.compile(r"(?:PBSpecies::|(?<=[(,])\s*:)([A-Z][A-Z0-9_]*)")
NICKNAMES_LINE = "package nicknames forced"
NICKNAMES_SPECIES = "PIKACHU"
NICKNAMES_REQUIRED = (
    "Cada Pokémon necesita un mote: no puede quedarse en blanco ni llamarse como su especie."
)
AUTOSAVE_LINE = "package autosave ready"
AUTOSAVE_SAVED_LINE = re.compile(r"package autosave (\d+|failed) into (.+) after (.+)$")
AUTOSAVE_WAIT_SECONDS = 10.0
AUTOSAVE_QUIET_SECONDS = 2.0
AUTOSAVE_POLL_SECONDS = 0.25
DAY_CARE_LINE = "package day care gives no eggs"
DAY_CARE_SPECIES = "BIDOOF"
DAY_CARE_ROLL_STEPS = 256
DAY_CARE_ROLLS = 40
LEVEL_CAPS_LINE = "package level caps ready"
LEVEL_CAPS_MENU = "Nivel Máx.: {}"
LEVEL_CAPS_MOST = 100
LEVEL_CAPS_SPECIES = "BIDOOF"
LEVEL_CAPS_EVOLVES = ("CATERPIE", "METAPOD")
LEVEL_CAPS_NO_EVOLUTION = "TAUROS"
LEVEL_CAPS_TOO_YOUNG = "BULBASAUR"
LEVEL_CAPS_FRIENDLY = ("CHANSEY", "BLISSEY")
LEVEL_CAPS_HIGH = 70
LEVEL_CAPS_CANDY_LINE = re.compile(r"package rare candy (?:at|refused at) the cap \d+: .*$")
LEVEL_CAPS_FOE = ("CHANSEY", 60)
LEVEL_CAPS_TRAINER = "LIDER12"
LEVEL_CAPS_CANDIES = 5
LEVEL_CAPS_ROOM = 3
LEVEL_CAPS_LAST = "Has usado el último Caramelo Raro."
LEVEL_CAPS_NO_EFFECT = "No tendrá ningún efecto."
STRONG_LINE = "package strong party ready"
STRONG_SENT_LINE = re.compile(
    r"package (\w+) sent to box (-?\d+) as the party's strong one over the limit \((.+)\)$"
)
STRONG_NICKNAME = "Fuerte"
STRONG_LEAVE = "¿Salir de la Caja?"
STRONG_MORE_CHANGES = "¿Hacer más cambios?"
STRONG_SENT = (
    '{1} fue enviado al Rancho, a la caja "{2}": tu equipo no puede llevar más de {3} Pokémon '
    "con un total de estadísticas base de {4} a {5}."
)
STRONG_BANNED_SENT = (
    '{1} fue enviado al Rancho, a la caja "{2}": ningún Pokémon con un total de estadísticas base '
    "de más de {3} puede ir en tu equipo."
)
STRONG_BANNED_REFUSED = "{1} no puede ir en tu equipo: su total de estadísticas base pasa de {2}."
STRONG_BANNED_ALONE = (
    "{1} no puede ir en tu equipo, porque su total de estadísticas base pasa de {2}. "
    "Saca del PC otro Pokémon que siga en pie para continuar."
)
STRONG_BANNED_FULL = (
    "{1} no puede ir en tu equipo, porque su total de estadísticas base pasa de {2}, y el Rancho "
    "está lleno. Libera un hueco en una caja para continuar."
)
STRONG_EXIT_REFUSED = (
    "Tu equipo no puede llevar más de {1} Pokémon con un total de estadísticas base de {2} a {3}. "
    "Deja alguno en el Rancho antes de salir."
)
STRONG_WITHDRAW_REFUSED = (
    "Tu equipo ya lleva {1} Pokémon con un total de estadísticas base de {2} a {3}: "
    "no puedes sacar otro."
)
STRONG_OVER = (
    "Tu equipo lleva más de {1} Pokémon con un total de estadísticas base de {2} a {3}. "
    "Deja alguno en el Rancho para continuar."
)

SHOPS_LINE = "package shops ready"
SHOPS_SAMPLE = (
    "POTION",
    "FULLRESTORE",
    "XATTACK",
    "PROTEIN",
    "SUPERHPUP",
    "ADAMANTMINT",
    "VENUSAURITE",
    "POKEBALL",
    "REVIVE",
    "HEALTHWING",
)
SHOPS_KIND_MEMBERS = {
    "mart healing": (
        "POTION",
        "FULLRESTORE",
        "ANTIDOTE",
        "FULLHEAL",
        "ETHER",
        "VENDAJE",
        "LEMONADE",
    ),
    "mart battleItems": ("XATTACK", "GUARDSPEC", "DIREHIT"),
    "mart vitamins": (
        "HPUP",
        "CARBOS",
        "SUPERHPUP",
        "SUPERCARBOS",
        "HEALTHWING",
        "POWERWEIGHT",
        "POMEGBERRY",
        "SHINYZADOR",
    ),
    "mart mints": ("ADAMANTMINT", "SERIOUSMINT"),
    "mart megaStones": ("VENUSAURITE", "RILLABOOMITA", "DIANCITA", "ABOMASNOWITA", "HEATRANITE"),
    "crafting shinyPotion": ("SHINYZADOR",),
    "crafting ivEvItems": (
        "SUPERHPUP",
        "SCapsula",
        "CHAPADORADA",
        "FIRESTONEIMBUIDA",
        "HEALTHWING",
    ),
    "crafting outsideRules": ("EMBRIONM",),
}
SHOPS_KIND_OUTSIDE = {
    "mart healing": ("PPUP", "RARECANDY", "HPUP", "TRUFA", "SACREDASH"),
    "mart vitamins": ("ADAMANTMINT", "PPUP"),
    "mart megaStones": ("GRASSMAIL",),
}
SHOPS_STONES = 119
SHOPS_EMPTIED = (
    (275, 1, 0),
    (26, 11, 0),
    (26, 7, 0),
    (155, 2, 0),
    (130, 8, 0),
    (270, 29, 0),
    (304, 5, 0),
    (304, 6, 0),
    (150, 12, 0),
    (405, 7, 0),
    (133, 5, 0),
    (26, 4, 0),
    (155, 3, 0),
    (25, 42, 0),
    (24, 38, 0),
    (156, 4, 0),
)
SHOPS_CENTER = (10, 5, 0)
SHOPS_RECIPES = 49
SHOPS_CRAFTING_REMOVED = (
    "SUPERHPUP",
    "SUPERPROTEIN",
    "SUPERIRON",
    "SUPERCALCIUM",
    "SUPERZINC",
    "SUPERCARBOS",
    "SCapsula",
    "ACapsula",
    "DCapsula",
    "AECapsula",
    "DECapsula",
    "VCapsula",
    "FIRESTONEIMBUIDA",
    "WATERSTONEIMBUIDA",
    "LEAFSTONEIMBUIDA",
    "THUNDERSTONEIMBUIDA",
    "MOONSTONEIMBUIDA",
    "SUNSTONEIMBUIDA",
    "DAWNSTONEIMBUIDA",
    "SHINYSTONEIMBUIDA",
    "DUSKSTONEIMBUIDA",
    "SHINYZADOR",
    "EMBRIONM",
)
SHOPS_PRIZES = ((405, 25), (405, 26), (405, 28), (405, 29), (429, 25), (429, 26))
SHOPS_PRIZE_CHOICES = (
    ["Nada"],
    ["Nada"],
    ["Máster Ball, 5 PB", "Nada"],
    ["Nada"],
    ["Nada"],
    ["Nada"],
)
SHOPS_TILE = (264, 6)
SHOPS_LEAGUE = (486, 5)
REWARDS_LINE = "package gym rewards ready"
REWARDS_STONE_SPECIES = "GENGAR"
REWARDS_MINT = 3
REWARDS_MENU_START = "¡Has superado el gimnasio"
REWARDS_TM = ("TM24", "THUNDERBOLT", "MT24 (Rayo)")
REWARDS_TM_ROLLED = "SPLASH"
LEAGUE_FIGHTS = (
    ("ALTOMANDOF1", "Tornasola"),
    ("ALTOMANDOF2", "Aure"),
    ("ALTOMANDOF3", "Primula"),
    ("ALTOMANDOF4", "Malvo"),
    ("MALVOFINAL", "del linaje Rojo"),
    ("ALCAFINAL1", "Alca"),
    ("ALCAFINAL2", "el Arma Definitiva"),
    ("ALCAFINAL3", "Alca"),
)
LEAGUE_BLOCK_TEXTS = (
    "¡Has superado los cinco primeros combates de El Arma Definitiva! Aquí tienes tus recompensas.",
    "¡Has superado El Arma Definitiva! Aquí tienes tus recompensas.",
)
LEAGUE_HELD_START = "No tienes sitio para todas las recompensas de El Arma Definitiva."
LEAGUE_EGG_TEXT = "Recompensa del combate {} de El Arma Definitiva."
LEAGUE_BADGES = 12
LEAGUE_MINT = 3
LEAGUE_RECORD = "league-record.json"
LEAGUE_CHANGED = (
    [{"item": "RARECANDY", "count": 3}],
    [{"draw": "mint"}],
    [{"item": "NOSUCHITEM", "count": 1}, {"draw": "megaStone"}],
    [],
    [{"draw": "tm"}, {"draw": "egg"}],
    [{"draw": "egg"}],
    [],
    [{"item": "TINYMUSHROOM", "count": 1}],
)
SHOPS_LEAGUE_CHOICES = (
    "Curar Pokémon",
    "Acceder al Rancho",
    "Recordar Movs",
    "Comprar megapiedra",
    "Nada",
)
SHOPS_LEAGUE_CANCEL = 2
SHOPS_LEAGUE_SCRIPT = "ZShops.buy_league_stone"
SHOPS_STONE_INDEX = 0
SHOPS_NO_MONEY = "No tienes el dinero suficiente."
SHOPS_BOUGHT = "¡Aquí tienes!\r\n¡Gracias!"
SHOPS_GIFT_KINDS = ("shinyPotion", "ivEvItems")
SHOPS_GIFTS = (
    "CHAPADORADA",
    "SHINYZADOR",
    "CARBOS",
    "FIRESTONEIMBUIDA",
    "ADAMANTMINT",
    "GRENINJITA",
    "POTION",
)
SHINIES_LINE = "package shinies ready"
SHINIES_SPECIES = "RATTATA"
SHINIES_EGG_SPECIES = "PICHU"
SHINIES_TRAINER = "LIDER1"
SHINIES_FORCED_SPECIES = "URSARING"
SHINIES_POTION_SWITCH = 457
SHINIES_URSARING_SWITCH = 482
SHINIES_RELEASE_REFUSED = "No puedes soltar un Pokémon shiny."
SHINIES_RELEASE_QUESTION = "¿Soltar a este Pokémon?"
MEGAS_PLAYER = ("AGGRON", "AGGRONITA")
MEGAS_FOE = ("GENGAR", "GENGARITA")
MEGAS_LEVEL = 50
MEGAS_SWITCH = 34
COMPETITIVE_ITEMS = (
    "BUGGEM",
    "DARKGEM",
    "DRAGONGEM",
    "ELECTRICGEM",
    "FIGHTINGGEM",
    "FIREGEM",
    "FLYINGGEM",
    "GHOSTGEM",
    "GRASSGEM",
    "GROUNDGEM",
    "ICEGEM",
    "NORMALGEM",
    "POISONGEM",
    "PSYCHICGEM",
    "ROCKGEM",
    "STEELGEM",
    "WATERGEM",
    "AIRBALLOON",
    "ASSAULTVEST",
    "BIGROOT",
    "BRIGHTPOWDER",
    "CHOICEBAND",
    "CHOICESCARF",
    "CHOICESPECS",
    "CORAZAASALTO",
    "EJECTBUTTON",
    "EVIOLITE",
    "EXPERTBELT",
    "FLAMEORB",
    "FOCUSSASH",
    "KINGSROCK",
    "LEFTOVERS",
    "LIFEORB",
    "MENTALHERB",
    "MUSCLEBAND",
    "POWERHERB",
    "QUICKCLAW",
    "RAZORCLAW",
    "RAZORFANG",
    "REDCARD",
    "ROCKYHELMET",
    "SCOPELENS",
    "TOXICORB",
    "WEAKNESSPOLICY",
    "WHITEHERB",
    "WIDELENS",
    "WISEGLASSES",
    "ZOOMLENS",
    "FULLINCENSE",
    "LAXINCENSE",
    "LUCKINCENSE",
    "ODDINCENSE",
    "PUREINCENSE",
    "ROCKINCENSE",
    "ROSEINCENSE",
    "SEAINCENSE",
    "WAVEINCENSE",
    "BABIRIBERRY",
    "CHARTIBERRY",
    "CHILANBERRY",
    "CHOPLEBERRY",
    "COBABERRY",
    "COLBURBERRY",
    "HABANBERRY",
    "KASIBBERRY",
    "OCCABERRY",
    "PASSHOBERRY",
    "PAYAPABERRY",
    "RINDOBERRY",
    "SHUCABERRY",
    "TANGABERRY",
    "WACANBERRY",
    "YACHEBERRY",
)
COMPETITIVE_SOLD = ("FOCUSSASH", "LEFTOVERS", "POKEBALL", "SUPERREPEL")
COMPETITIVE_WANTED = 3
COMPETITIVE_FULL_AFTER = 2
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
        "random-pools",
        "random-items",
        "advanced-dex",
        "abilities",
        "items",
        "placed-stones",
        "nuzlocke",
        "captures",
        "nicknames",
        "autosave",
        "strong-party",
        "level-caps",
        "day-care",
        "shops",
        "competitive",
        "megas",
        "gym-rewards",
        "league-rewards",
        "shinies",
        "sprites",
    )
}
SYNC_LINE = "package sync ready"
SYNC_SITE = os.environ.get("Z_SYNC_SITE", "http://localhost:5173")
SYNC_DB = Path(
    os.environ.get("Z_SYNC_DB", Path(__file__).resolve().parents[5] / "site" / "data" / "pkmn.db")
)
SYNC_OFFLINE_SITE = "http://127.0.0.1:9"
SYNC_SERIES = 3
SYNC_KEY_ID = "seed-key-red-id"
SYNC_KEY = "seed-key-red"
SYNC_PLAYER = "Red"
SYNC_NICKNAMES = ("Sincro", "Atrasado")
SYNC_TRAINER = ("CRISANTO2", "Crisanto", 1)
SYNC_PARTY_ROOM = 4
SYNC_WAIT_SECONDS = 30.0
SYNC_HMAC_VECTOR = (
    "Jefe",
    "what do ya want for nothing?",
    "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843",
)
SYNC_FULL_PC = 30 * 30
SYNC_ITEMS = (("LEFTOVERS", "leftovers"), ("TM01", None), ("TM02", None), ("TM03", None))
SYNC_BAG_STONE = "GENGARITA"
SYNC_STONE_POCKET = 6
SHOWDOWN_ID = re.compile(r"^[a-z0-9]+$")
SYNC_MOST_BYTES = 4 * 1024 * 1024
SITE_SETTINGS_DEATHS_STEP = 7
SITE_SETTINGS_LOW_WINDOW = (0, 400)
SITE_SETTINGS_HIGH_WINDOW = (480, 600)
SITE_SETTINGS_HOLD_SECONDS = 2.0
SITE_SETTINGS_FETCH_SECONDS = 90.0
SITE_SETTINGS_FORGED = 999
SITE_SETTINGS_SAVE = "settings check"
UPDATE_PATH = f"/api/series/{SYNC_SERIES}/sync/release"
UPDATE_RELEASE_FILE = "z_release.json"
UPDATE_MKXP_FILE = "mkxp.json"
UPDATE_WAIT_SECONDS = 180.0
UPDATE_S3 = os.environ.get("Z_SYNC_S3", "http://localhost:9000")
UPDATE_S3_BUCKET = os.environ.get("Z_SYNC_S3_BUCKET", "pkmn-site")
UPDATE_S3_REGION = "us-east-1"
UPDATE_S3_KEYS = ("minioadmin", "minioadmin")
UPDATE_EXTRA_FOLDER = "z_check"
UPDATE_EXTRA = f"{UPDATE_EXTRA_FOLDER}/bytes.bin"
UPDATE_EXTRA_BYTES = bytes(range(256)) * 16 + b"\r\n\x00\x1a"
UPDATE_UNSAFE_PATHS = (
    PLAYER_FILE,
    "Game.rxdata",
    "../z_settings.json",
    "Graphics/./x.png",
    "/z_settings.json",
    "C:/z_settings.json",
    "Graphics\\x.png",
    "Graphics//x.png",
)
REVIVE_NICKNAME = "Revivo"
REVIVE_ADMIN = "admin"
REVIVE_NOTICE = "Un admin ha revivido a Revivo."
REVIVE_HOLD_SECONDS = 2.0
REVIVE_WAIT_SECONDS = 90.0
BATTLE_MARK_LINE = "package battle mark ready"
BATTLE_MARK_WRITTEN = "package battle mark battle-"
BATTLE_MARK_FOUND = "found at the load"
BATTLE_MARK_MS = re.compile(r" written in (\d+) ms: ")
BATTLE_MARK_MOST_MS = 100
BATTLE_MARK_KIND = "unfinished"
BATTLE_MARK_RECORD = "battle-mark-record.json"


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


LOAD_TRAINER_SOURCE = """
load_trainer = lambda do |type, name, party|
  kernel = class << Kernel; self; end
  kernel.send(:alias_method, :z_check_load_message, :pbMessage)
  kernel.send(:define_method, :pbMessage) do |message, *rest|
    ($z_check_loading ||= []).push([getConstantName(PBTrainers, type), name, party, message.to_s])
    0
  end
  begin
    pbLoadTrainer(type, name, party)
  ensure
    kernel.send(:alias_method, :pbMessage, :z_check_load_message)
  end
end
"""

OWN_ASIDE_SOURCE = """
own_slots = lambda do
  found = []
  $PokemonStorage.maxBoxes.times do |box|
    $PokemonStorage.maxPokemon(box).times { |slot| found.push([box, slot, $PokemonStorage[box, slot]]) if $PokemonStorage[box, slot] }
  end
  found
end
own_bag = lambda { $PokemonBag.pockets.map { |pocket| pocket.is_a?(Array) ? pocket.map { |slot| slot.dup } : pocket } }
empty_pc = lambda { own_slots.call.each { |box, slot, _mon| $PokemonStorage[box, slot] = nil } }
own_before = [own_slots.call, own_bag.call, $PokemonGlobal.daycare, $PokemonStorage.currentBox]
put_aside = lambda do
  empty_pc.call
  $PokemonBag.pockets.each { |pocket| pocket.clear if pocket.is_a?(Array) }
  $PokemonGlobal.daycare = [[nil, 0], [nil, 0]]
end
put_back = lambda do
  empty_pc.call
  own_before[0].each { |box, slot, mon| $PokemonStorage[box, slot] = mon }
  $PokemonBag.pockets.each_with_index { |pocket, index| pocket.replace(own_before[1][index]) if pocket.is_a?(Array) }
  $PokemonGlobal.daycare = own_before[2]
  $PokemonStorage.currentBox = own_before[3]
end
own_kept = lambda { [own_slots.call, own_bag.call, $PokemonGlobal.daycare, $PokemonStorage.currentBox] == own_before }
"""

LEADER_LEVELS = (15, 24, 34, 41, 46, 54, 67, 72, 78, 82, 90, 90)


def eval_json(session: Session, source: str) -> Any:
    answer = session.eval(f'ZJSON.encode(begin\n{source}\nend).unpack("H*")[0]')
    return json.loads(bytes.fromhex(answer.value.inspect.strip('"')).decode("utf-8"))


def bridge_log(session: Session) -> list[str]:
    path = session.session_dir / BRIDGE_LOG
    if not path.is_file():
        return []
    return path.read_text(encoding="utf-8", errors="replace").splitlines()


def see_load_messages(session: Session, result: CheckResult) -> None:
    shown = eval_json(session, "said = $z_check_loading || []\n$z_check_loading = nil\nsaid.uniq")
    for kind, name, party, message in shown:
        result.see(f"loading {kind} {name} {party}, the game's own message: {message!r}")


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


CONTINUED_SOURCE = """
path = {path}
objects = []
File.open(path, "rb") { |io| objects << Marshal.load(io) until io.eof? } if File.exist?(path)
trainer = objects.find { |o| o.is_a?(PokeBattle_Trainer) }
global = objects.find { |o| o.is_a?(PokemonGlobalMetadata) }
variables = objects.find { |o| o.is_a?(Game_Variables) }
same = trainer && global && global.z_draw_seed && [global.z_draw_seed, trainer.id] == [$PokemonGlobal.z_draw_seed, $Trainer.id]
[same ? {starters}.map { |id| variables[id] } : nil, ZDraw.starters]
"""


def continued_starters(session: Session) -> tuple[list[int] | None, list[int]]:
    name = eval_json(session, "File.basename(ZAutosave.save_file)")
    path = to_unc(session.session_dir / START_SAVE_DIR / name)
    source = CONTINUED_SOURCE.replace("{path}", json.dumps(path)).replace(
        "{starters}", repr(list(STARTER_VARIABLES))
    )
    saved, drawn = eval_json(session, source)
    return saved, drawn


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
    saved, from_seed = continued_starters(session)
    if saved is None:
        result.expect(
            len(drawn) == 1 and f"starters {starters}" in drawn[0],
            f"starters {starters}, drawn once at the carriage ({len(drawn)} log lines)",
        )
    else:
        result.see("this session continued the save it started with, of the same seed and trainer")
        result.expect(
            not drawn and starters == saved == from_seed,
            f"starters {starters}, as in that save {saved} and as the seed draws them "
            f"{from_seed}, not drawn again ({len(drawn)} log lines)",
        )
    result.expect(modes["mark"] == PACKAGE_VERSION, f"save mark {modes['mark']}")
    wanted_lines = 1 if saved is None else 0
    for marker in (NEW_GAME_LINE, CARRIAGE_LINE):
        count = len(log_lines(session, marker))
        result.expect(count == wanted_lines, f"{count} '{marker}' log lines")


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

DRAW_TRAINERS_SOURCE = f"""{LOAD_TRAINER_SOURCE}
data = load_data("Data/trainers.dat")
sample = []
data.each_with_index {{ |trainer, index| sample.push(trainer) if index % {DRAW_TRAINER_STEP} == 0 }}
data.select {{ |trainer| trainer[3].any? {{ |poke| ZDraw.mega_stone?(poke[TPITEM]) }} }}[0, {DRAW_MEGA_TRAINERS}].each {{ |trainer| sample.push(trainer) }}
read = lambda do |trainer|
  loaded = load_trainer.call(trainer[0], trainer[1], trainer[4])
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

DRAW_TRAINERS_RELOAD_SOURCE = f"""{LOAD_TRAINER_SOURCE}
%s.map do |name, trainer_name, party|
  loaded = load_trainer.call(getConst(PBTrainers, name), trainer_name, party)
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
egg_gifts = (0...{DRAW_GIFTS}).map {{ ZDraw.egg_gift {{ PokeBattle_Pokemon.new(original, 1) }} }}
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
 other_table,
 egg_gifts.map {{ |poke| [getConstantName(PBSpecies, poke.species), poke.form, $Trainer.owned[poke.species] == true] }}]
"""


def draw_window(windows: list[dict[str, int]], badges: int) -> tuple[int, int]:
    rows = sorted(windows, key=lambda row: row["badges"])
    row = next((r for r in reversed(rows) if r["badges"] <= badges), rows[0])
    return row["min"], row["max"]


def expected_pools(badges: int, catchable: bool) -> set[tuple[str, int]]:
    windows = default_settings()["settings"]["windows"]
    return expected_forms(*draw_window(windows, badges), catchable)


def expected_forms(low: int, high: int, catchable: bool) -> set[tuple[str, int]]:
    data = official_data()["species"]
    cap = default_settings()["settings"]["catchMax"]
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
    see_load_messages(session, result)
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
    map_id, original, originals, table, made, gifts, pure, other, egg_gifts = eval_json(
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
    egg_low, egg_high = expected_egg_range(badges)
    egg_pool = expected_forms(egg_low, egg_high, True)
    result.expect(
        all((name, form) in egg_pool and not owned for name, form, owned in egg_gifts),
        f"{len(egg_gifts)} gift eggs in the {len(egg_pool)} catchable species-forms of "
        f"{egg_low}–{egg_high}, none owned, {len({row[0] for row in egg_gifts})} species",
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
    see_load_messages(session, result)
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
        drawn = []
        bitmap.instance_variable_set(:@z_drawn, drawn)
        begin
          super
        ensure
          bitmap.instance_variable_set(:@z_drawn, nil)
        end
        colour = [base.red, base.green, base.blue]
        shown = drawn.select { |d| d[5] == colour }
        whole = shown.map { |d| d[2] }.join == text &&
                shown.all? { |d| d[0] >= y && d[0] + d[1] <= y + lines * 32 && d[1] >= d[4] }
        @z_seen.push(["textex", text, whole, shown.map { |d| d[3] }.max, shown.map { |d| d[1] }.min])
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
      def draw_text(*args)
        if @z_drawn && args.length >= 5
          text = args[4].to_s
          @z_drawn.push([args[1], args[3], text, font.size, text_size(text).height,
                         [font.color.red, font.color.green, font.color.blue]])
        end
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

  def self.fitted(seen)
    seen.select { |e| e[0] == "textex" }.map { |e| [e[2], e[3], e[4]] }.last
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
    box = nil
    begin
      $Trainer.owned[id] = false
      box = PokemonDataBox.new(battler, false, viewport)
      ZScreenCheck.watch(box.bitmap, seen)
      seen.clear
      box.refresh
      shown.push(ZScreenCheck.blts(seen, {BATTLE_BOX_TYPES_Y}, {TYPE_ROW}))
    ensure
      $Trainer.owned[id] = owned
      box.dispose if box
    end
    info = nil
    if form == 0
      advanced.instance_variable_set(:@species, id)
      advanced.instance_variable_set(:@infoPages, 3)
      lines = advanced.respond_to?(:z_random_get_info) ? advanced.z_random_get_info : advanced.getInfo
      info = [advanced.instance_variable_get(:@type1), advanced.instance_variable_get(:@type2),
              lines[2][1]]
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
  ZScreenCheck.watch(relearner.instance_variable_get(:@sprites)["overlay"].bitmap, seen)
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
    cut = [ZScreenCheck.fitted(seen)]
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
    cut.push(ZScreenCheck.fitted(seen))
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
    screens = ("summary", "relearner", "PC", "Pokédex", "battle data box")
    wrong: list[str] = []
    read = 0
    advanced = 0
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
            type1, type2, stats_line = info
            if shown_types([type1, type2]) != wanted:
                mismatch(result, wrong, f"{label} Advanced Pokédex types {[type1, type2]}")
            stats = entry["stats"]
            wanted_stats = [*(stats[index] for index in STATS_SHOWN), sum(stats)]
            if [int(n) for n in re.findall(r"\d+", stats_line)] != wanted_stats:
                mismatch(result, wrong, f"{label} Advanced Pokédex {stats_line!r}, data {stats}")
    result.expect(
        not wrong and read == len(entries),
        f"{read} species-forms on the summary, relearner, PC, Pokédex entry and battle data box, "
        f"and {advanced} "
        f"base forms' types and base stats on the Advanced Pokédex, against the data file, "
        f"{len(wrong)} differ",
    )


def check_screen_moves(session: Session, result: CheckResult, data: dict[str, Any]) -> None:
    moves = {entry["move"]: entry for entry in data["moves"]}
    type_id = constant_ids(session, "PBTypes", {entry["type"] for entry in moves.values()})
    wrong: list[str] = []
    cut_names: list[str] = []
    fitted: dict[str, int] = {}
    read = 0
    for batch in batches(list(moves), SCREEN_MOVES_BATCH):
        for name, listed, detail, relearned, fought, shown in eval_json(
            session, screen_moves_source(batch)
        ):
            read += 1
            if not all(box and box[0] for box in shown):
                cut_names.append(name)
            small = [box[2] for box in shown if box and box[1] and box[1] < SYSTEM_FONT_SIZE]
            if small:
                fitted[name] = min(small)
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
    steps = sorted(set(fitted.values()))
    result.see(
        f"{len(fitted)} descriptions too long for the five lines drawn in the small font, "
        f"at lines of {', '.join(map(str, steps))} pixels"
    )
    result.expect(
        not cut_names,
        f"{len(cut_names)} descriptions cut on the summary or the relearner"
        + (f": {', '.join(cut_names)}" if cut_names else ""),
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
    count = len(log_lines(session, MOVE_TEXT_LINE))
    result.expect(count == 1, f"{count} '{MOVE_TEXT_LINE}' log lines")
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


def eviolite_reach_source(pairs: list[tuple[str, int]]) -> str:
    return (
        f"{evolution_pairs(pairs)}.map do |name, form|\n"
        "  id = getConst(PBSpecies, name)\n"
        "  evos = pbGetEvolvedFormData(id)\n"
        "  [ZEvolution.evolves?(id, form, 1), ZEvolution.evolves?(id, form, 2), evos.length > 0,\n"
        "   evos.any? { |e| pbGetEvolvedFormData(e[2]).length > 0 }]\n"
        "end"
    )


def eviolite_battle_source(cases: list[tuple[str, str]]) -> str:
    rows = ", ".join(f"[:{name}, :{item}]" for name, item in cases)
    return (
        BATTLE_SOURCE
        + """
options = PokeBattle_Move::NOCRITICAL | PokeBattle_Move::NOWEIGHTING | PokeBattle_Move::IGNOREPKMNTYPES
hit = lambda do |made, user, target|
  PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, :TACKLE))).pbCalcDamage(made.battlers[user], made.battlers[target], options)
end
read = lambda do |made, item|
  made.battlers[1].item = item
  [hit.call(made, 0, 1), hit.call(made, 1, 0), made.battlers[1].pbSpeed]
end
"""
        + f"[{rows}].map do |name, item_name|\n"
        + """  made = steady.call([:SNORLAX, name, :SNORLAX, :SNORLAX], [50, 50, 50, 50])
  item = getConst(PBItems, item_name)
  plain = read.call(made, 0)
  held = read.call(made, item)
  holder = made.battlers[1]
  def holder.hasWorkingItem(item, ignorefainted = false)
    z_evolution_has_working_item(item, ignorefainted)
  end
  [plain, held, read.call(made, item)]
end"""
    )


def eviolite_boosts(item: str, plain: list[int], held: list[int]) -> bool:
    taken, dealt, speed = plain
    held_taken, held_dealt, held_speed = held
    if item == "EVIOLITE":
        return held_taken < taken and held_dealt == dealt and held_speed == speed
    return held_taken < taken and held_dealt > dealt and held_speed > speed


def check_eviolites(
    session: Session,
    result: CheckResult,
    official: set[tuple[str, int]],
    species_rows: dict[str, list[list[Any]]],
    allowed: Callable[[str, int], bool],
) -> None:
    def evolves(name: str, form: int, stages: int) -> bool:
        if stages == 0:
            return True
        return any(
            allowed(target, form) and evolves(target, form, stages - 1)
            for _, _, target in species_rows.get(name, [])
        )

    pairs = sorted(official)
    answers = eval_json(session, eviolite_reach_source(pairs))
    wrong: list[str] = []
    cases: dict[tuple[str, bool], str] = {}
    dropped = dict.fromkeys(EVIOLITE_STAGES, 0)
    for (name, form), (one, two, game_one, game_two) in zip(pairs, answers, strict=True):
        for item, package, game in (("EVIOLITE", one, game_one), ("SUPEREVIOLITE", two, game_two)):
            wanted = evolves(name, form, EVIOLITE_STAGES[item])
            if package != wanted:
                mismatch(result, wrong, f"{item} on {name} form {form}: {package}, data {wanted}")
            dropped[item] += game and not package
            if form == 0 and (package or game):
                cases.setdefault((item, package), name)
    result.expect(
        not wrong,
        f"{len(pairs)} species-forms asked whether Eviolite and Super Eviolite boost them, "
        f"{len(wrong)} answer other than the allowed evolutions; boosts the game's data gives "
        f"that the package drops: Eviolite {dropped['EVIOLITE']}, "
        f"Super Eviolite {dropped['SUPEREVIOLITE']}",
    )
    chosen = sorted(cases.items())
    result.expect(
        len(chosen) == 2 * len(EVIOLITE_STAGES),
        "holders for each item, boosted and not: "
        + ", ".join(
            f"{item} {'kept' if kept else 'dropped'} {name}" for (item, kept), name in chosen
        ),
    )
    read = eval_json(session, eviolite_battle_source([(name, item) for (item, _), name in chosen]))
    for ((item, kept), name), (plain, held, game) in zip(chosen, read, strict=True):
        boosted = eviolite_boosts(item, plain, held)
        result.expect(
            boosted == kept and (kept or (held == plain and eviolite_boosts(item, plain, game))),
            f"{name} holding {item}, Tackle taken, Tackle dealt and Speed: {plain} without it, "
            f"{held} with it, {game} with the game's own item test",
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
    check_eviolites(
        session, result, official, {name: rows for name, _, _, rows, _ in read}, allowed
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


RANDOM_STAND_IN_SOURCE = """
stand_in = lambda do |id|
  mon = PokeBattle_Pokemon.allocate
  mon.instance_variable_set(:@species, id)
  mon.instance_variable_set(:@form, 0)
  mon.forceForm(0)
  mon.instance_variable_set(:@personalID, 0)
  mon
end
"""


def random_pools_source() -> str:
    types = ", ".join(f":{name}" for name in RANDOM_REFRESH_TYPES)
    return f"""{RANDOM_STAND_IN_SOURCE}
pidgey = getConst(PBSpecies, :PIDGEY)
{RANDOM_BUILT}.times {{ PokeBattle_Pokemon.new(pidgey, 30).ability }}
stored_abilities = []
(($PokemonGlobal.random_abs_pokemon) || {{}}).each_value do |forms|
  forms.each_value {{ |list| list.each {{ |ability, _| stored_abilities.push(ability) }} }}
end
stored_moves = []
(($PokemonGlobal.random_moves) || {{}}).each_value do |forms|
  forms.each_value {{ |list| list.each {{ |_, move| stored_moves.push(move) }} }}
end
mon = stand_in.call(pidgey)
drawn = Array.new({RANDOM_ABILITY_DRAWS}) {{ mon.generate_random_ability }}
game_drawn = Array.new({RANDOM_ABILITY_DRAWS}) {{ mon.z_random_generate_random_ability }}
level_moves = []
{RANDOM_MOVE_DRAWS}.times do
  level_moves.push(mon.send(:find_valid_move, true, 70, false, []))
  level_moves.push(mon.send(:find_valid_move, false, 0, false, []))
  level_moves.push(mon.send(:find_valid_move, false, 0, false, [], [{types}]))
end
tm_moves = []
{RANDOM_MOVE_DRAWS}.times do
  tm_moves.push(mon.send(:find_valid_move, true, 70, true))
  tm_moves.push(mon.send(:find_valid_move, false, 0, true))
end
refused = []
game_refused = []
(1..PBMoves.maxValue).each do |move|
  refused.push(move) if mon.send(:invalid_move?, false, move)
  game_refused.push(move) if mon.send(:z_random_invalid_move?, false, move)
end
[($PokemonGlobal.random_abs_pokemon || {{}}).size, ($PokemonGlobal.random_moves || {{}}).size,
 stored_abilities, stored_moves, (($PokemonGlobal.tm_moves) || {{}}).values, drawn, game_drawn,
 level_moves, tm_moves, PBMoves.maxValue, refused, game_refused]
"""


def check_random_pools(session: Session, result: CheckResult) -> None:
    count = len(log_lines(session, RANDOM_LINE))
    result.expect(count == 1, f"{count} '{RANDOM_LINE}' log lines")
    if eval_json(session, "ZPackage.applied? && random_enabled?") is not True:
        raise CheckError("no game set up by the package with its randomizer on is loaded")
    data = official_data()
    ability_ids = constant_ids(session, "PBAbilities", set(data["abilities"]))
    move_ids = constant_ids(session, "PBMoves", {entry["move"] for entry in data["moves"]})
    abilities = {value for value in ability_ids.values() if value is not None}
    moves = {value for value in move_ids.values() if value is not None}
    result.expect(
        len(abilities) == len(data["abilities"]) and len(moves) == len(data["moves"]),
        f"{len(abilities)} official abilities and {len(moves)} official moves resolved in game",
    )
    (
        ability_species,
        move_species,
        stored_abilities,
        stored_moves,
        tm_moves,
        drawn,
        game_drawn,
        level_moves,
        machine_moves,
        max_move,
        refused,
        game_refused,
    ) = eval_json(session, random_pools_source())

    def outside(values: list[int], allowed: set[int]) -> list[int]:
        return sorted({value for value in values if value not in allowed})

    for label, values, allowed, required in (
        (
            f"abilities kept in the save for {ability_species} species",
            stored_abilities,
            abilities,
            True,
        ),
        (f"level-up moves kept in the save for {move_species} species", stored_moves, moves, True),
        ("TMs' moves kept in the save", tm_moves, moves, False),
        (f"{len(drawn)} random abilities drawn", drawn, abilities, True),
        (f"{len(level_moves)} random level-up moves drawn", level_moves, moves, True),
        (f"{len(machine_moves)} random TM moves drawn", machine_moves, moves, True),
    ):
        wrong = outside(values, allowed)
        result.expect(
            (bool(values) or not required) and not wrong,
            f"{label}: {len(values)}, {len(set(values))} distinct, {len(wrong)} not official"
            + (f": {wrong[:SHOWN_MISMATCHES]}" if wrong else ""),
        )
    game_outside = outside(game_drawn, abilities)
    result.expect(
        bool(game_outside),
        f"Z's own ability draw, unfiltered: {len(game_outside)} abilities not official "
        f"in {len(game_drawn)} draws",
    )
    refused_set = set(refused)
    game_refused_set = set(game_refused)
    unofficial = set(range(1, max_move + 1)) - moves
    let_in = sorted(unofficial - refused_set)
    changed = sorted(move for move in moves if (move in refused_set) != (move in game_refused_set))
    ohko = {value for value in constant_ids(session, "PBMoves", set(MOVE_OHKO)).values() if value}
    result.expect(
        len(ohko) == len(MOVE_OHKO) and set(changed) == ohko and ohko <= refused_set,
        f"{len(changed)} official moves judged differently by the package's move check, "
        f"the {len(MOVE_OHKO)} one-hit KO moves, which it refuses and Z's allows",
    )
    result.expect(
        not let_in,
        f"move ids 1-{max_move}: {len(unofficial)} not official, {len(unofficial - game_refused_set)} "
        f"of them allowed by Z's own move check, {len(let_in)} by the package's",
    )
    drawn_ohko = sorted(ohko & {*level_moves, *machine_moves})
    result.expect(
        not drawn_ohko,
        f"{len(level_moves)} level-up and {len(machine_moves)} TM moves drawn: "
        f"one-hit KO moves among them {drawn_ohko}",
    )
    check_random_ohko(session, result, moves, ohko)
    check_random_abilities(session, result, data)
    check_random_metronome(session, result, data, moves)


OHKO_KEPT_SOURCE = """
global = $PokemonGlobal
kept = [global.random_moves, global.refreshed_moves, global.random_abs_pokemon, global.z_draw_trainers]
global.random_moves = {}
global.refreshed_moves = {}
global.random_abs_pokemon = {}
global.z_draw_trainers = {}
begin
%s
ensure
  global.random_moves, global.refreshed_moves, global.random_abs_pokemon, global.z_draw_trainers = kept
end
"""


def ohko_species_source(first: int, last: int) -> str:
    return RANDOM_STAND_IN_SOURCE + OHKO_KEPT_SOURCE % (
        f"  ({first}..{last}).map {{ |id| stand_in.call(id).getMoveList.map {{ |_, move| move }} }}"
    )


def ohko_trainers_source(first: int) -> str:
    return (
        OHKO_KEPT_SOURCE
        % f"""{LOAD_TRAINER_SOURCE}
  slots = [TPMOVE1, TPMOVE2, TPMOVE3, TPMOVE4]
  read = lambda do |trainer|
    load_trainer.call(trainer[0], trainer[1], trainer[4])[2].map {{ |poke| poke.moves.map {{ |move| move.id }} }}
  end
  (load_data("Data/trainers.dat")[{first}, {OHKO_TRAINERS_BATCH}] || []).map do |trainer|
    [[getConstantName(PBTrainers, trainer[0]), trainer[1], trainer[4]],
     trainer[3].map {{ |poke| slots.map {{ |slot| poke[slot] }} }},
     trainer[3].map {{ |poke| ZDraw.mega_stone?(poke[TPITEM]) }},
     read.call(trainer), read.call(trainer)]
  end"""
    )


def ohko_form_source() -> str:
    cases = ", ".join(ruby_list(list(held)) for held, _ in OHKO_FORM_CASES)
    return f"""
species = getConst(PBSpecies, :{OHKO_FORM[0]})
seen = Marshal.load(Marshal.dump([$Trainer.seen, $Trainer.formseen, $Trainer.formlastseen]))
kernel = class << Kernel; self; end
kernel.send(:alias_method, :z_check_message, :pbMessage)
kernel.send(:define_method, :pbMessage) {{ |*args| 0 }}
names = lambda {{ |mon| mon.moves.select {{ |move| move.id > 0 }}.map {{ |move| getConstantName(PBMoves, move.id) }} }}
build = lambda do |held|
  mon = ZDraw.forcing([species, 0]) {{ PokeBattle_Pokemon.new(species, 50, $Trainer) }}
  (0...4).each {{ |index| mon.moves[index] = PBMove.new(held[index] ? getConst(PBMoves, held[index]) : 0) }}
  mon
end
begin
  [{cases}].map do |held|
    mon = build.call(held)
    mon.form = {OHKO_FORM[1]}
    taken = [mon.species == species, mon.form, names.call(mon)]
    mon.form = {OHKO_FORM_NEXT[0]} if held.size < 4
    own = build.call(held)
    own.z_random_set_form({OHKO_FORM[1]}) if held.size < 4
    [taken, names.call(mon), names.call(own)]
  end
ensure
  kernel.send(:alias_method, :pbMessage, :z_check_message)
  $Trainer.seen, $Trainer.formseen, $Trainer.formlastseen = seen
end
"""


def check_random_ohko(
    session: Session, result: CheckResult, moves: set[int], ohko: set[int]
) -> None:
    last = eval_json(session, "PBSpecies.maxValue")
    lists: list[list[int]] = []
    for batch in batches(list(range(1, last + 1)), OHKO_SPECIES_BATCH):
        lists.extend(eval_json(session, ohko_species_source(batch[0], batch[-1])))
    listed = [move for drawn in lists for move in drawn]
    result.expect(
        len(lists) == last and all(lists) and not set(listed) & ohko and set(listed) <= moves,
        f"a new level-up list drawn for each of {len(lists)} species: {len(listed)} moves, "
        f"{len(set(listed))} distinct, one-hit KO moves among them {sorted(set(listed) & ohko)}",
    )
    machines = eval_json(session, "ZRewards.machines.values")
    result.expect(
        bool(machines) and not set(machines) & ohko,
        f"{len(machines)} TMs' own moves, one-hit KO moves among them {sorted(set(machines) & ohko)}",
    )
    trainers: list[Any] = []
    while found := eval_json(session, ohko_trainers_source(len(trainers))):
        trainers.extend(found)
    see_load_messages(session, result)
    loadable = {
        tuple(entry[0]): entry
        for entry in reversed(trainers)
        if entry[0][0] != OHKO_COPYING_TRAINER
    }
    holders = 0
    wrong: list[str] = []
    for key, own, megas, first, again in loadable.values():
        if first != again or any(set(held) & ohko for held in first):
            mismatch(result, wrong, f"{key}: {first}, then {again}")
        for set_moves, mega, held in zip(own, megas, first, strict=True):
            if mega or not set(set_moves) & ohko:
                continue
            holders += 1
            result.see(f"{key}: set moves {set_moves}, played with {held}")
            stays = [move for move in set_moves if move and move not in ohko]
            known = [move for move in held if move]
            if [move for move in known if move in stays] != stays or len(known) != len(set(known)):
                mismatch(result, wrong, f"{key}: set moves {set_moves}, played with {held}")
    result.expect(
        bool(loadable) and holders > 0 and not wrong,
        f"{len(loadable)} trainers loaded twice, alike and with no one-hit KO move; "
        f"{holders} of their Pokémon have one among their own moves in the game's data",
    )
    for (held, wanted), (taken, after, own) in zip(
        OHKO_FORM_CASES, eval_json(session, ohko_form_source()), strict=True
    ):
        turned = len(held) < 4
        result.expect(
            taken == [True, OHKO_FORM[1], wanted]
            and (not turned or (OHKO_FORM_NEXT[1] in after and OHKO_FORM_MOVE in own)),
            f"{OHKO_FORM[0]} with {', '.join(held)} in form {OHKO_FORM[1]}: {', '.join(taken[2])}"
            + (
                f"; then form {OHKO_FORM_NEXT[0]}: {', '.join(after)}; Z's own: {', '.join(own)}"
                if turned
                else ""
            ),
        )


def random_abilities_source(planted: list[str], holder: str) -> str:
    return f"""{RANDOM_STAND_IN_SOURCE}
form_stand_in = lambda do |id, form|
  mon = PokeBattle_Pokemon.allocate
  mon.instance_variable_set(:@species, id)
  mon.instance_variable_set(:@form, form)
  mon.forceForm(form)
  mon.instance_variable_set(:@personalID, 0)
  mon
end
lists = ($PokemonGlobal.random_abs_pokemon ||= {{}})
lists.keys.each do |species|
  lists[species].keys.each {{ |form| form_stand_in.call(species, form).getAbilityList }}
end
stored = []
lists.each do |species, forms|
  forms.each {{ |form, list| stored.push([species, form, list.map {{ |ability, _| ability }}]) }}
end
pool = ZRandom.ability_pool.map {{ |ability| ability }}
planted_species = getConst(PBSpecies, :{PLANTED_SPECIES})
mon = stand_in.call(planted_species)
drawn = Array.new({RANDOM_POOL_DRAWS}) {{ mon.generate_random_ability }}
taken = pool[0, {RANDOM_TAKEN}]
taken_drawn = Array.new({RANDOM_TAKEN_DRAWS}) {{ mon.generate_random_ability(taken.map {{ |ability| ability }}) }}
planted = {ruby_list(planted)}.map {{ |name| getConst(PBAbilities, name) }}
saved = lists[planted_species] ? Marshal.load(Marshal.dump(lists[planted_species])) : nil
lists[planted_species] = {{0 => (0...planted.size).map {{ |slot| [planted[slot], slot] }}}}
first = mon.getAbilityList.map {{ |ability, slot| [ability, slot] }}
second = mon.getAbilityList.map {{ |ability, slot| [ability, slot] }}
if saved then lists[planted_species] = saved else lists.delete(planted_species) end
shedinja = getConst(PBSpecies, :{holder})
saved = lists[shedinja] ? Marshal.load(Marshal.dump(lists[shedinja])) : nil
lists[shedinja] = {{0 => [[getConst(PBAbilities, :PLUS), 0]]}}
paused = $PokemonGlobal.pause_random_species
pause_random_species
begin
  made = PokeBattle_Pokemon.new(shedinja, {SHEDINJA_LEVEL})
  before = PokeBattle_Pokemon.new(getConst(PBSpecies, :{SHEDINJA_FROM[0]}), {SHEDINJA_FROM[1]})
ensure
  paused ? pause_random_species : resume_random_species
end
evolved = before.clone
evolved.species = shedinja
evolved.calcStats
dex = ZRandom.dex_abilities(shedinja)
kept = lists[shedinja][0].map {{ |ability, slot| [ability, slot] }}
if saved then lists[shedinja] = saved else lists.delete(shedinja) end
[pool, getConst(PBAbilities, :{Z_OWN_ABILITY}), stored, drawn, taken, taken_drawn, planted, first, second,
 [made.species, made.ability, made.totalhp], [before.species, evolved.species, evolved.ability, evolved.totalhp],
 dex, kept, shedinja]
"""


def check_random_abilities(session: Session, result: CheckResult, data: dict[str, Any]) -> None:
    bound = data["species_bound_abilities"]
    own = data["own_species_abilities"]
    holders = data["own_species_holders"]
    result.expect(
        len(holders) == 1 and holders[0][1] == 0,
        f"species kept to their own abilities: {holders}",
    )
    holder = next(
        entry for entry in data["species"] if [entry["species"], entry["form"]] == holders[0]
    )
    names = set(data["abilities"]) | {Z_OWN_ABILITY, *RETURNED_ABILITIES}
    ids = constant_ids(session, "PBAbilities", names)
    left_out = {ids[name] for name in [*bound, *own]}
    expected = {ids[name] for name in data["abilities"]} - left_out
    returned = {ids[name] for name in RETURNED_ABILITIES}
    (
        pool,
        z_own,
        stored,
        drawn,
        taken,
        taken_drawn,
        planted,
        first,
        second,
        made,
        evolved,
        dex,
        kept,
        holder_id,
    ) = eval_json(
        session, random_abilities_source([*bound, *own, *RETURNED_ABILITIES], holder["species"])
    )
    pool_set = set(pool)
    result.expect(
        pool_set == expected
        and len(pool) == len(pool_set)
        and returned <= pool_set
        and z_own not in pool_set
        and not left_out & pool_set,
        f"ability pool in game: {len(pool)}, equal to the data file's {len(data['abilities'])} "
        f"abilities less {len(bound)} tied to their species and {len(own)} kept to their own: "
        f"{pool_set == expected}; {', '.join(RETURNED_ABILITIES)} in it: {returned <= pool_set}; "
        f"{Z_OWN_ABILITY} out: {z_own not in pool_set}",
    )
    outside = sorted(set(drawn) - pool_set)
    missed = sorted(name for name in RETURNED_ABILITIES if ids[name] not in drawn)
    result.expect(
        not outside and not missed,
        f"{len(drawn)} random abilities drawn: {len(set(drawn))} distinct, {len(outside)} outside "
        f"the pool, {len(RETURNED_ABILITIES) - len(missed)} of {', '.join(RETURNED_ABILITIES)} drawn"
        + (f"; missed: {', '.join(missed)}" if missed else ""),
    )
    repeated = sorted(set(taken_drawn) & set(taken))
    result.expect(
        not repeated and set(taken_drawn) <= pool_set,
        f"{len(taken_drawn)} drawn beside {len(taken)} taken abilities: {len(repeated)} repeated",
    )
    holder_ids = {ids[name] for name in [*holder["abilities"], *holder["hidden"]]}
    wrong_stored = [
        f"{species} form {form}: {abilities}"
        for species, form, abilities in stored
        if not (
            set(abilities) == holder_ids
            if [species, form] == [holder_id, holders[0][1]]
            else set(abilities) <= pool_set
        )
    ]
    result.expect(
        bool(stored) and not wrong_stored,
        f"abilities kept in the save, read through getAbilityList: {len(stored)} species-forms, "
        f"{len(wrong_stored)} with an ability outside the pool"
        + (f": {wrong_stored[:SHOWN_MISMATCHES]}" if wrong_stored else ""),
    )
    kept_slots = len(bound) + len(own)
    redrawn = [ability for ability, _ in first[:kept_slots]]
    unchanged = [ability for ability, _ in first[kept_slots:]] == planted[kept_slots:]
    result.expect(
        first == second
        and set(redrawn) <= pool_set
        and unchanged
        and len({ability for ability, _ in first}) == len(first)
        and [slot for _, slot in first] == list(range(len(planted))),
        f"a stored list of {len(planted)} planted: the {kept_slots} out of the draw drawn again "
        f"from the pool: {set(redrawn) <= pool_set}; {', '.join(RETURNED_ABILITIES)} kept: "
        f"{unchanged}; the same on a second read: {first == second}",
    )
    own_ids = [ids[name] for name in [*holder["abilities"], *holder["hidden"]]]
    result.expect(
        made[0] == holder_id and [made[1]] == own_ids and made[2] == 1,
        f"{holder['species']} built at level {SHEDINJA_LEVEL} over a stored random list: "
        f"ability {made[1]}, {made[2]} HP",
    )
    result.expect(
        evolved[1] == holder_id and [evolved[2]] == own_ids and evolved[3] == 1,
        f"{SHEDINJA_FROM[0]} at level {SHEDINJA_FROM[1]} made {holder['species']} as the "
        f"evolution scene makes it: ability {evolved[2]}, {evolved[3]} HP",
    )
    result.expect(
        dex
        == [[ids[name] for name in holder["abilities"]], [ids[name] for name in holder["hidden"]]]
        and kept
        == [
            [ability, slot]
            for slot, ability in enumerate(ids[name] for name in holder["abilities"])
        ],
        f"{holder['species']}'s Advanced Pokédex abilities {dex} and stored list {kept}",
    )


def metronome_source() -> str:
    return (
        BATTLE_SOURCE
        + f"""
made = battle.call([:SNORLAX, :SNORLAX, :SNORLAX, :SNORLAX], [50, 50, 50, 50])
user = made.battlers[0]
def user.pbUseMoveSimple(move, *args)
  $z_check_called.push(move)
end
metronome = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, :METRONOME)))
$z_check_called = []
answers = Array.new({METRONOME_DRAWS}) {{ metronome.pbEffect(user, made.battlers[1]) }}
drawn = $z_check_called
$z_check_called = []
Array.new({METRONOME_DRAWS}) {{ metronome.z_random_metronome_effect(user, made.battlers[1]) }}
[ZRandom.metronome, answers.uniq, drawn, $z_check_called]
"""
    )


def check_random_metronome(
    session: Session, result: CheckResult, data: dict[str, Any], moves: set[int]
) -> None:
    names = data["metronome_moves"]
    official = {entry["move"] for entry in data["moves"]}
    ids = constant_ids(session, "PBMoves", set(names))
    wanted = {value for value in ids.values() if value is not None}
    pool, answers, drawn, game_drawn = eval_json(session, metronome_source())
    result.expect(
        len(names) == len(set(names))
        and set(names) <= official
        and len(wanted) == len(names)
        and sorted(pool) == sorted(wanted)
        and set(pool) <= moves,
        f"Metronome's pool: {len(pool)} moves, the data file's {len(names)} of its "
        f"{len(official)} official moves, {len(set(pool) - moves)} not official",
    )
    outside = sorted(set(drawn) - set(pool))
    result.expect(
        answers == [0] and len(drawn) == METRONOME_DRAWS and not outside,
        f"{len(drawn)} Metronome uses: {len(set(drawn))} distinct moves called, "
        f"{len(outside)} outside the pool, answers {answers}",
    )
    game_outside = sorted(set(game_drawn) - set(pool))
    game_unofficial = sorted(set(game_drawn) - moves)
    result.expect(
        bool(game_outside),
        f"Z's own Metronome, unfiltered: {len(game_drawn)} calls, {len(game_outside)} distinct "
        f"moves outside the pool, {len(game_unofficial)} of them not official",
    )


def random_items_source() -> str:
    return f"""
banned = {ruby_list(list(BANNED_ITEMS))}.map {{ |name| getConst(PBItems, name) }}
mints = {ruby_list(list(MINTS))}.map {{ |name| getConst(PBItems, name) }}
drawn = Array.new({RANDOM_ITEM_DRAWS}) {{ RandomizedChallenge.random_item }}
held = Array.new({RANDOM_HELD_DRAWS}) {{ RandomizedChallenge.held_item }}
balls = Array.new({RANDOM_BALL_DRAWS}) {{ RandomizedChallenge.determine_random_item(getConst(PBItems, :POTION)) }}
banned.each {{ |item| balls.push(RandomizedChallenge.determine_random_item(item)) if item }}
[banned, mints,
 banned.map {{ |item| item && RandomizedChallenge.z_random_unrandomizable_item?(item) }},
 banned.map {{ |item| item && RandomizedChallenge.excluded_item?(item) }},
 banned.map {{ |item| item && RandomizedChallenge.z_random_excluded_item?(item) }},
 mints.map {{ |item| item && RandomizedChallenge.excluded_item?(item) }},
 drawn, held, balls]
"""


def check_random_items(session: Session, result: CheckResult) -> None:
    if eval_json(session, "ZPackage.applied? && random_items_enabled?") is not True:
        raise CheckError("no game set up by the package with random items on is loaded")
    banned, mints, game_kept, excluded, game_excluded, mints_excluded, drawn, held, balls = (
        eval_json(session, random_items_source())
    )
    missing = [name for name, item in zip(BANNED_ITEMS, banned, strict=True) if item is None]
    missing += [name for name, item in zip(MINTS, mints, strict=True) if item is None]
    result.expect(not missing, f"{len(BANNED_ITEMS)} banned items and {len(MINTS)} mints in game")
    let_in = [name for name, out in zip(BANNED_ITEMS, excluded, strict=True) if out is not True]
    game_let_in = [name for name, out in zip(BANNED_ITEMS, game_excluded, strict=True) if not out]
    result.expect(
        not let_in,
        f"{len(BANNED_ITEMS)} Poción Brillante, vitamins and IV and EV items kept out of the random "
        f"item pool, {len(game_let_in)} of them let in by Z's own list"
        + (f"; let in: {', '.join(let_in)}" if let_in else ""),
    )
    result.see(
        f"Z itself never swaps an item ball holding "
        f"{', '.join(n for n, kept in zip(BANNED_ITEMS, game_kept, strict=True) if kept)}"
    )
    kept_out = [name for name, out in zip(MINTS, mints_excluded, strict=True) if out]
    result.expect(not kept_out, f"{len(MINTS)} mints left in the random item pool")
    banned_ids = {item for item in banned if item is not None}
    for label, values in (
        ("random items", drawn),
        ("random held items", held),
        (f"item balls' replacements, of a Poción and of each of the {len(BANNED_ITEMS)}", balls),
    ):
        wrong = sorted({value for value in values if value in banned_ids})
        result.expect(
            not wrong,
            f"{len(values)} {label}, {len(set(values))} distinct, {len(wrong)} banned"
            + (f": {wrong}" if wrong else ""),
        )


def advanced_dex_source() -> str:
    pairs = ", ".join(f"[{json.dumps(name)}, {form}]" for name, form in DEX_FORMS)
    return f"""{RANDOM_STAND_IN_SOURCE}
scene = AdvancedPokedexScene.new
pidgey = getConst(PBSpecies, :PIDGEY)
read = lambda do |id, form|
  owned = $Trainer.owned[id]
  last = $Trainer.formlastseen[id]
  begin
    $Trainer.owned[id] = true
    $Trainer.formlastseen[id] = [0, form]
    scene.pbStartScene(id)
    info = scene.instance_variable_get(:@infoArray)
    shown = [info[2][3], info[2][4], info[2][5], scene.instance_variable_get(:@levelMovesArray)]
    scene.pbEndScene
  ensure
    $Trainer.owned[id] = owned
    $Trainer.formlastseen[id] = last
  end
  base = stand_in.call(id)
  base.instance_variable_set(:@form, form)
  base.forceForm(form)
  shown.push(base.getAbilityList.map {{ |ability, index| [PBAbilities.getName(ability), index] }})
  shown.push(base.getMoveList.map {{ |at, move| [at, PBMoves.getName(move)] }})
  shown
end
rows = Array.new({DEX_BUILT}) do
  mon = PokeBattle_Pokemon.new(pidgey, 20)
  [getConstantName(PBSpecies, mon.species), mon.form, PBAbilities.getName(mon.ability),
   mon.moves.select {{ |move| move.id > 0 }}.map {{ |move| PBMoves.getName(move.id) }}] +
    read.call(mon.species, mon.form)
end
[{pairs}].each do |name, form|
  rows.push([name, form, nil, []] + read.call(getConst(PBSpecies, name), form))
end
rows
"""


def check_advanced_dex(session: Session, result: CheckResult) -> None:
    if eval_json(session, "ZPackage.applied? && random_enabled?") is not True:
        raise CheckError("no game set up by the package with its randomizer on is loaded")
    entries = {
        entry["species"]: entry for entry in official_data()["species"] if entry["form"] == 0
    }
    official_names = dict(
        eval_json(
            session,
            f"{ruby_list(sorted({a for e in entries.values() for a in e['abilities'] or []}))}"
            ".map { |name| [name, PBAbilities.getName(getConst(PBAbilities, name))] }",
        )
    )
    rows = eval_json(session, advanced_dex_source())
    same_as_official = 0
    for species, form, ability, known, *shown, level, abilities, moves in rows:
        regular = [name for name, index in abilities if index < 2]
        hidden = [name for name, index in abilities if index >= 2]
        wanted = [
            f"HABILIDADES: {', '.join(regular)}",
            f"HABILIDAD OCULTA: {', '.join(hidden)}" if hidden else None,
            None,
        ]
        wanted_level = [f"{at:02d} {name}" for at, name in moves]
        listed = [name for line in shown if line for name in line.split(": ", 1)[1].split(", ")]
        result.expect(
            shown == wanted and level == wanted_level,
            f"{species} form {form}: Advanced Pokédex {' / '.join(line for line in shown if line)}, "
            f"{len(level)} level-up moves, as the save's random lists",
        )
        if ability is not None:
            result.expect(
                ability in listed, f"{species} form {form}: its ability {ability} is listed"
            )
        missing = [name for name in known if name not in {n for _, n in moves}]
        result.expect(not missing, f"{species} form {form}: its moves {known} are in the list")
        entry = entries.get(species)
        if form == 0 and entry and regular == [official_names[a] for a in entry["abilities"] or []]:
            same_as_official += 1
    result.see(
        f"{same_as_official} of {len(rows)} species list their official regular abilities "
        f"(the run's are random)"
    )


def nest_places_source() -> str:
    places = ", ".join(f"[{m}, {e}]" for m, e in (*NEST_PLACES, *STORY_PLACES))
    return f"""
[{places}].map do |map, event|
  data = load_data(sprintf("Data/Map%03d.rxdata", map))
  found = []
  scripts = []
  (data.events[event] ? data.events[event].pages : []).each do |page|
    off = false
    page.list.each do |command|
      params = command.parameters
      off = true if command.code == 121 && params[0] <= 409 && 409 <= params[1] && params[2] == 1
      script = command.code == 111 && params[0] == 12 ? params[1] : ([355, 655].include?(command.code) ? params[0] : nil)
      next unless script.is_a?(String)
      found.push(off) if script.include?("pbBossFight")
      scripts.push(script) if script.include?("pbItemBall") || script.include?("pbReceiveItem")
    end
  end
  [map, event, found, scripts]
end
"""


def nest_entries_source() -> str:
    places = ", ".join(f"[{m}, {e}]" for m, e in NEST_PLACES)
    return f"""
name = lambda {{ |species| getConstantName(PBSpecies, species) }}
badges = ZDraw.badges
drawn = [{places}].map do |map, event|
  first = ZDraw.nest_entry(map, event)
  again = ZDraw.nest_entry(map, event)
  by_badges = (0..12).map {{ |count| e = ZDraw.nest_entry(map, event, count); [name.call(e[0]), e[1], e[2]] }}
  [map, event, [name.call(first[0]), first[1], first[2]], first == again, by_badges]
end
kept = ($PokemonGlobal.z_draw_nests || {{}}).keys.sort.map do |key|
  entry = $PokemonGlobal.z_draw_nests[key]
  pure = ZDraw.nest_entry(key[0], key[1], entry[2])
  [key, [name.call(entry[0]), entry[1], entry[2]], pure == entry]
end
[badges, drawn, kept, {list(NEST_SWITCHES)!r}.map {{ |id| $game_switches[id] ? true : false }}, pbMapInterpreterRunning?,
 Kernel.respond_to?(:z_nests_receive_item), PokeBattle_Pokemon.method_defined?(:z_nests_set_form)]
"""


NEST_FIGHT_SOURCE = """
map = $game_map.map_id
key = [map, 0]
before = ($PokemonGlobal.z_draw_nests ||= {})[key]
switch = $game_switches[409]
handlers = $game_switches[%d]
$z_check_seen = []
$z_check_messages = []
$z_check_learned = []
PokeBattle_Battle.class_eval do
  alias_method :z_check_start_battle, :pbStartBattle
  def pbStartBattle(*args)
    @party2.each { |poke| $z_check_seen.push([getConstantName(PBSpecies, poke.species), poke.form, poke.level, poke.isShiny? ? true : false, poke.status, poke.iv]) }
    1
  end
end
Object.class_eval do
  alias_method :z_check_battle_animation, :pbBattleAnimation
  def pbBattleAnimation(*args)
    yield
  end
  alias_method :z_check_scene_standby, :pbSceneStandby
  def pbSceneStandby(*args)
    yield
  end
  alias_method :z_check_learn_move, :pbLearnMove
  def pbLearnMove(*args)
    $z_check_learned.push(args[1])
    false
  end
end
class << Kernel
  alias_method :z_check_message, :pbMessage
  def pbMessage(*args)
    $z_check_messages.push(args[0].to_s)
    0
  end
end
results = []
begin
  $game_switches[%d] = true
  %s.each do |forced, random_on|
    $PokemonGlobal.z_draw_nests.delete(key)
    $PokemonGlobal.z_draw_nests[key] = forced if forced
    $game_switches[409] = random_on
    $z_check_seen = []
    won = pbBossFight(:%s, %d)
    kept = $PokemonGlobal.z_draw_nests[key]
    results.push([won, $z_check_seen, kept && [getConstantName(PBSpecies, kept[0]), kept[1], kept[2]]])
  end
  hooked = [$z_check_messages.dup, $z_check_learned.dup]
  pause_random_species
  control = PokeBattle_Pokemon.new(getConst(PBSpecies, :%s), %d)
  resume_random_species
  control.z_nests_set_form(%d)
  hooked.push($z_check_learned.size + $z_check_messages.size - hooked[0].size - hooked[1].size)
  pause_random_species
  bear = PokeBattle_Pokemon.new(getConst(PBSpecies, :%s), %d)
  resume_random_species
  Events.onWildPokemonCreate.trigger(nil, bear)
  hooked.push(bear.isShiny? ? true : false)
ensure
  $game_switches[409] = switch
  $game_switches[%d] = handlers
  before ? $PokemonGlobal.z_draw_nests[key] = before : $PokemonGlobal.z_draw_nests.delete(key)
  PokeBattle_Battle.class_eval { alias_method :pbStartBattle, :z_check_start_battle }
  Object.class_eval do
    alias_method :pbBattleAnimation, :z_check_battle_animation
    alias_method :pbSceneStandby, :z_check_scene_standby
    alias_method :pbLearnMove, :z_check_learn_move
  end
  class << Kernel
    alias_method :pbMessage, :z_check_message
  end
end
[map, results] + hooked
"""


def nest_items(scripts: list[str]) -> list[str]:
    names = []
    for script in scripts:
        for found in NEST_ITEM.findall(script):
            name = found[0] or found[1]
            if name not in names:
                names.append(name)
    return names


def check_nests(session: Session, result: CheckResult) -> None:
    if eval_json(session, "ZDraw.on? && !semi_random_mode?") is not True:
        raise CheckError("no game set up by the package with the randomizer on is loaded")
    if eval_json(session, "$Trainer.pokemonCount") == 0:
        raise CheckError("the party is empty; Z skips a boss fight with no Pokémon")
    places = eval_json(session, nest_places_source())
    nests = {(m, e): (found, scripts) for m, e, found, scripts in places[: len(NEST_PLACES)]}
    story = places[len(NEST_PLACES) :]
    open_nests = [place for place, (found, _) in nests.items() if found == [False]]
    result.expect(
        len(open_nests) == len(NEST_PLACES),
        f"{len(open_nests)} of {len(NEST_PLACES)} nests call pbBossFight once with the randomizer on",
    )
    story_fights = [off for _, _, found, _ in story for off in found]
    result.expect(
        len(story_fights) == STORY_FIGHTS and all(story_fights),
        f"{len(story_fights)} story pbBossFight calls in {len(story)} events, "
        f"{sum(story_fights)} with the randomizer switched off first",
    )
    badges, drawn, kept, switches, running, receive_hooked, form_hooked = eval_json(
        session, nest_entries_source()
    )
    result.expect(receive_hooked and form_hooked, "pbReceiveItem and form= hooked")
    pools = {count: expected_pools(count, True) for count in range(13)}
    outside = [
        f"{m}/{e} at {row[2]}: {row[0]} {row[1]}"
        for m, e, _, _, rows in drawn
        for row in rows
        if (row[0], row[1]) not in pools[row[2]]
    ]
    for line in outside[:SHOWN_MISMATCHES]:
        result.see(f"outside: {line}")
    result.expect(
        not outside and all(same for _, _, _, same, _ in drawn),
        f"{len(drawn)} nests drawn twice alike at {badges} badges, and at 0-12 badges, "
        f"{len({tuple(first[:2]) for _, _, first, _, _ in drawn})} species-forms now, every one catchable",
    )
    for key, entry, _ in kept:
        result.see(
            f"kept: map {key[0]} event {key[1]}: {entry[0]} form {entry[1]} at {entry[2]} badges"
        )
    result.expect(
        all(same and (entry[0], entry[1]) in pools[entry[2]] for _, entry, same in kept),
        f"{len(kept)} nests kept in the save, each its seed's draw and catchable at its badges",
    )
    result.expect(
        not running and not any(switches),
        f"switches {', '.join(map(str, NEST_SWITCHES))} off with no event running"
        f"{' after ' + str(len(kept)) + ' nest fights' if kept else ''}: {switches}",
    )
    rotom = list(NEST_TEST_FORM)
    runs = [
        (None, True),
        ([rotom[0], rotom[1], badges], True),
        *(([name, 0, badges], True) for name in NEST_HANDLER_SPECIES),
        (None, False),
    ]
    runs_source = (
        "["
        + ", ".join(
            f"[{'nil' if f is None else f'[getConst(PBSpecies, :{f[0]}), {f[1]}, {f[2]}]'}, {'true' if on else 'false'}]"
            for f, on in runs
        )
        + "]"
    )
    map_id, results, messages, learned, control, bear_shiny = eval_json(
        session,
        NEST_FIGHT_SOURCE
        % (
            NEST_FIGHT_SWITCH,
            NEST_FIGHT_SWITCH,
            runs_source,
            NEST_STORY_SPECIES,
            NEST_TEST_LEVEL,
            rotom[0],
            NEST_TEST_LEVEL,
            rotom[1],
            NEST_HANDLER_SPECIES[0],
            NEST_TEST_LEVEL,
            NEST_FIGHT_SWITCH,
        ),
    )
    drawn_run, forced_run, *handler_runs, story_run = results
    expected = eval_json(
        session,
        f"e = ZDraw.nest_entry({map_id}, 0); [getConstantName(PBSpecies, e[0]), e[1], e[2]]",
    )
    won, seen, kept_entry = drawn_run
    result.expect(
        won is True
        and len(seen) == 1
        and seen[0][:3] == [expected[0], expected[1], NEST_TEST_LEVEL]
        and kept_entry == expected
        and (expected[0], expected[1]) in pools[badges],
        f"a nest fight on map {map_id} starts against its draw {expected[0]} form {expected[1]} "
        f"at level {NEST_TEST_LEVEL}, catchable, kept: {seen}",
    )
    won, seen, _ = forced_run
    result.expect(
        won is True and len(seen) == 1 and seen[0][:3] == [rotom[0], rotom[1], NEST_TEST_LEVEL],
        f"a nest drawn as {rotom[0]} form {rotom[1]} fights in that form: {[row[:3] for row in seen]}",
    )
    result.expect(
        not messages and not learned,
        f"no message or move learned while a nest's form is set: {messages[:3]} {learned[:3]}; "
        f"Z's own form= on a {rotom[0]} asked {control} times",
    )
    result.expect(control > 0, f"Z's own form= on a {rotom[0]} teaches its form's move")
    plain = []
    for name, (won, seen, _) in zip(NEST_HANDLER_SPECIES, handler_runs, strict=True):
        plain.append(
            won is True
            and len(seen) == 1
            and seen[0][0] == name
            and seen[0][3] is False
            and seen[0][4] == 0
        )
    result.expect(
        all(plain),
        f"with S{NEST_FIGHT_SWITCH} on, as in a nest, a nest drawn as {' or '.join(NEST_HANDLER_SPECIES)} "
        f"gets none of the story fights' handlers (Ursaring's shiny, Furfrou's status): "
        f"{[run[1][0][:5] for run in handler_runs if run[1]]}",
    )
    result.expect(
        bear_shiny is True,
        f"Z's own handlers with S{NEST_FIGHT_SWITCH} on make an {NEST_HANDLER_SPECIES[0]} shiny",
    )
    won, seen, kept_entry = story_run
    result.expect(
        won is True
        and [row[0] for row in seen] == [NEST_STORY_SPECIES]
        and seen[0][4] != 0
        and kept_entry is None,
        f"with the randomizer off, as for a story fight, {NEST_STORY_SPECIES} is fought as called "
        f"with its story handler's status, and nothing is drawn: {[row[:5] for row in seen]}",
    )
    originals = sorted({name for place in NEST_PLACES for name in nest_items(nests[place][1])})
    banned_ids = eval_json(
        session,
        f"{ruby_list(list(BANNED_ITEMS))}.map {{ |name| getConst(PBItems, name) }}.compact",
    )
    draws = eval_json(
        session,
        f"{ruby_list(originals)}.map {{ |name| item = getConst(PBItems, name); "
        f"[name, item && RandomizedChallenge.unrandomizable_item?(item), "
        f"item ? Array.new({NEST_PRIZE_DRAWS}) {{ RandomizedChallenge.determine_random_item(item) }} : nil] }}",
    )
    missing = [name for name, _, values in draws if values is None]
    kept_items = [name for name, unrandomizable, _ in draws if unrandomizable]
    wrong = sorted(
        {name for name, _, values in draws for value in values or [] if value in banned_ids}
    )
    result.expect(
        not missing and not wrong,
        f"{len(originals)} items the nests give, {NEST_PRIZE_DRAWS} replacements each, none banned"
        + (f"; missing {missing}" if missing else "")
        + (f"; banned from {wrong}" if wrong else ""),
    )
    result.see(f"kept as they are, as in any item ball: {', '.join(kept_items) or 'none'}")
    banned_names = set(BANNED_ITEMS)
    fights = [
        m.groups()
        for line in bridge_log(session)
        if (m := NEST_FIGHT_LINE.search(line)) and m.group(2) != "0"
    ]
    prizes = [m.groups() for line in bridge_log(session) if (m := NEST_PRIZE_LINE.search(line))]
    result.expect(
        all((name, int(form)) in pools[int(count)] for _, _, name, form, count in fights),
        f"{len(fights)} nest fights in game logged this session, each catchable at its badges",
    )
    result.expect(
        not any(new in banned_names for _, new in prizes),
        f"{len(prizes)} nest prizes drawn this session, none banned: "
        + ", ".join(f"{old} as {new}" for old, new in prizes),
    )
    count = len(log_lines(session, NESTS_LINE))
    result.expect(count == 1, f"{count} '{NESTS_LINE}' log lines")


BATTLE_SOURCE = """
$z_check_log = []
$z_check_flinches = 0
$z_check_hits = 0
scene = PokeBattle_DebugSceneNoGraphics.new
def scene.pbDisplayMessage(msg, brief = false)
  $z_check_log.push(msg.to_s)
end
def scene.pbDisplayPausedMessage(msg)
  $z_check_log.push(msg.to_s)
end
[:pbHPChanged, :pbDamageAnimation, :pbAnimation, :pbCommonAnimation, :pbFainted, :pbRefresh,
 :pbResetMoveIndex, :pbChangePokemon, :pbDrawField].each do |quiet|
  scene.instance_eval { (class << self; self; end).send(:define_method, quiet) { |*args| nil } }
end
paused = $PokemonGlobal.pause_random_species
make = lambda do |species, level|
  pause_random_species
  begin
    PokeBattle_Pokemon.new(getConst(PBSpecies, species), level)
  ensure
    paused ? pause_random_species : resume_random_species
  end
end
battle = lambda do |species, levels|
  parties = [[], []]
  species.each_with_index { |name, index| parties[index % 2].push(make.call(name, levels[index])) }
  made = PokeBattle_Battle.new(scene, parties[0], parties[1], PokeBattle_Trainer.new("A", 1), PokeBattle_Trainer.new("B", 1))
  made.doublebattle = true
  made.internalbattle = false
  scene.pbStartBattle(made)
  4.times do |index|
    battler = made.battlers[index]
    battler.pbInitialize(parties[index % 2][index / 2], index / 2, false)
    battler.ability = 0
    battler.item = 0
  end
  $z_check_log = []
  made
end
steady = lambda do |species, levels|
  made = battle.call(species, levels)
  def made.pbRandom(x)
    x - 1
  end
  made.battlers.each { |battler| battler.turncount = 1 }
  made
end
damage = lambda do |made, user, move, target|
  PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move))).pbCalcDamage(made.battlers[user], made.battlers[target])
end
"""

ABILITIES_PRELUDE = (
    BATTLE_SOURCE
    + """
ability = lambda { |name| getConst(PBAbilities, name) }
item = lambda { |name| getConst(PBItems, name) }
use = lambda { |made, user, move, target| made.battlers[user].pbUseMoveSimple(getConst(PBMoves, move), -1, target) }
snorlax = [:SNORLAX, :SNORLAX, :SNORLAX, :SNORLAX]
level = [50, 50, 50, 50]
results = {}
fresh = lambda do |made|
  made.battlers.each do |battler|
    battler.hp = battler.totalhp
    battler.status = 0
    battler.statusCount = 0
    [PBStats::ATTACK, PBStats::DEFENSE, PBStats::SPEED, PBStats::SPATK, PBStats::SPDEF].each { |stat| battler.stages[stat] = 0 }
  end
  $z_check_log = []
end
lost = lambda { |made, index| made.battlers[index].totalhp - made.battlers[index].hp }
strong = [100, 50, 100, 50]
stage_names = [:ATTACK, :DEFENSE, :SPATK, :SPDEF, :SPEED]
stages = lambda { |battler| stage_names.map { |name| battler.stages[getConst(PBStats, name)] } }
knock = lambda do |made, user, target|
  made.battlers[target].hp = 1
  use.call(made, user, :TACKLE, target)
  made.battlers[target].isFainted?
end
cast = lambda do |made, user, move, target|
  chosen = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move)))
  chosen.pp = -1
  made.battlers[user].pbUseMove([1, -1, chosen, target], false)
end
bash = lambda do |move, uses, roll, stench|
  made = battle.call([:SNORLAX, :BLISSEY, :SNORLAX, :SNORLAX], [50, 100, 50, 50])
  made.battlers[0].ability = ability.call(:STENCH) if stench
  target = made.battlers[1]
  def target.pbFlinch(attacker)
    $z_check_flinches += 1
    super
  end
  def made.pbJudgeCheckpoint(attacker, move = 0)
    $z_check_hits += 1
  end
  if roll
    made.instance_variable_set(:@z_check_roll, roll)
    def made.pbRandom(x)
      @z_check_roll == :low ? 0 : x - 1
    end
  end
  $z_check_flinches = 0
  $z_check_hits = 0
  uses.times do
    target.hp = target.totalhp
    target.effects[PBEffects::Flinch] = false
    use.call(made, 0, move, 1)
  end
  data = PBMoveData.new(getConst(PBMoves, move))
  kings_rock = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move))).canKingsRock?
  [format("%03X", data.function), data.addlEffect, uses, $z_check_hits, $z_check_flinches, kings_rock]
end
"""
)

ABILITIES_ROLLED_SOURCE = "bash.call(:DOUBLEIRONBASH, {uses}, nil, false)"

ABILITIES_PARTS = [
    """
[[:PRIMORDIALSEA, :EMBER, :HEAVYRAIN], [:DESOLATELAND, :WATERGUN, :HARSHSUN]].each do |name, move, weather|
  results[name.to_s] = [true, false].map do |held|
    made = battle.call(snorlax, level)
    made.battlers[1].ability = held ? ability.call(name) : 0
    made.battlers[1].pbAbilitiesOnSwitchIn(true)
    set = made.weather
    hp = made.battlers[1].hp
    use.call(made, 0, move, 1)
    after = made.weather
    made.battlers[1].ability = 0
    made.pbPrimordialWeather
    [set == getConst(PBWeather, weather), hp - made.battlers[1].hp, after == set, made.weather, $z_check_log.dup]
  end
end
results["z_own_weather"] = [:PRIMORDIALSEA, :DESOLATELAND, :DELTASTREAM].map do |name|
  made = battle.call(snorlax, level)
  made.battlers[1].ability = ability.call(name)
  made.battlers[1].pbAbilitiesOnSwitchIn(true)
  set = made.weather
  made.z_abilities_primordial_weather
  [name.to_s, set, made.weather]
end
results["DELTASTREAM"] = [true, false].map do |held|
  made = battle.call([:SNORLAX, :SNORLAX, :SNORLAX, :PIDGEY], level)
  made.battlers[1].ability = held ? ability.call(:DELTASTREAM) : 0
  made.battlers[1].pbAbilitiesOnSwitchIn(true)
  set = made.weather
  move = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, :ROCKTHROW)))
  modifier = move.pbTypeModifier(move.type, made.battlers[0], made.battlers[3])
  made.battlers[1].ability = 0
  made.pbPrimordialWeather
  [set == getConst(PBWeather, :STRONGWINDS), modifier, made.weather]
end
results["AROMAVEIL"] = [true, false].map do |held|
  made = battle.call(snorlax, level)
  made.battlers[0].ability = held ? ability.call(:AROMAVEIL) : 0
  use.call(made, 1, :TAUNT, 2)
  [made.battlers[2].effects[PBEffects::Taunt], $z_check_log.dup]
end
results["FLOWERVEIL"] = [true, false].map do |held|
  made = battle.call([:SNORLAX, :SNORLAX, :BULBASAUR, :SNORLAX], level)
  made.battlers[0].ability = held ? ability.call(:FLOWERVEIL) : 0
  use.call(made, 1, :THUNDERWAVE, 2)
  use.call(made, 1, :GROWL, -1)
  [made.battlers[2].status, made.battlers[2].stages[PBStats::ATTACK], made.battlers[0].stages[PBStats::ATTACK], $z_check_log.dup]
end
results["SWEETVEIL"] = [true, false].map do |held|
  made = battle.call([:SNORLAX, :SNORLAX, :MACHOP, :SNORLAX], level)
  made.battlers[0].ability = held ? ability.call(:SWEETVEIL) : 0
  use.call(made, 1, :SPORE, 2)
  [made.battlers[2].status, $z_check_log.dup]
end
results["MAGICIAN"] = [true, false].map do |held|
  made = battle.call(snorlax, level)
  made.battlers[0].ability = held ? ability.call(:MAGICIAN) : 0
  made.battlers[1].item = item.call(:LEFTOVERS)
  use.call(made, 0, :TACKLE, 1)
  [made.battlers[0].item == item.call(:LEFTOVERS), made.battlers[1].item, $z_check_log.dup]
end
results["SYMBIOSIS"] = [true, false].map do |held|
  made = battle.call(snorlax, level)
  made.battlers[2].ability = held ? ability.call(:SYMBIOSIS) : 0
  made.battlers[2].item = item.call(:LEFTOVERS)
  made.battlers[0].item = item.call(:SITRUSBERRY)
  made.battlers[0].pbConsumeItem
  [made.battlers[0].item == item.call(:LEFTOVERS), made.battlers[2].item, $z_check_log.dup]
end
made = steady.call(snorlax, strong)
results["BATTERY"] = [true, false].map do |held|
  made.battlers.each { |battler| battler.ability = 0 }
  made.battlers[2].ability = held ? ability.call(:BATTERY) : 0
  psychic = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, :PSYCHIC)))
  psychic.pbCalcDamage(made.battlers[0], made.battlers[1])
  [damage.call(made, 0, :PSYCHIC, 1), damage.call(made, 0, :BODYSLAM, 1), damage.call(made, 2, :PSYCHIC, 1),
   psychic.pbBaseDamageMultiplier({chain}, made.battlers[0], made.battlers[1])]
end
made = steady.call(snorlax, strong)
results["STAKEOUT"] = [true, false].map do |held|
  made.battlers.each { |battler| battler.ability = 0 }
  made.battlers[0].ability = held ? ability.call(:STAKEOUT) : 0
  made.battlers[1].turncount = 0
  read = [damage.call(made, 0, :BODYSLAM, 1), damage.call(made, 0, :PSYCHIC, 1)]
  made.battlers[1].turncount = 1
  read.push(damage.call(made, 0, :BODYSLAM, 1))
end
made = steady.call(snorlax, strong)
results["GRASSPELT"] = [true, false].map do |held|
  made.battlers.each { |battler| battler.ability = 0 }
  made.battlers[1].ability = held ? ability.call(:GRASSPELT) : 0
  made.field.effects[PBEffects::GrassyTerrain] = 5
  read = [damage.call(made, 0, :BODYSLAM, 1), damage.call(made, 0, :PSYCHIC, 1)]
  made.battlers[0].ability = ability.call(:MOLDBREAKER)
  read.push(damage.call(made, 0, :BODYSLAM, 1))
  made.battlers[0].ability = 0
  made.field.effects[PBEffects::GrassyTerrain] = 0
  read.push(damage.call(made, 0, :BODYSLAM, 1))
end
made = steady.call(snorlax, strong)
results["PRISMARMOR"] = [true, false].map do |held|
  made.battlers.each { |battler| battler.ability = 0 }
  made.battlers[1].ability = held ? ability.call(:PRISMARMOR) : 0
  read = [damage.call(made, 0, :KARATECHOP, 1), damage.call(made, 0, :BODYSLAM, 1)]
  made.battlers[0].ability = ability.call(:MOLDBREAKER)
  read.push(damage.call(made, 0, :KARATECHOP, 1))
end
made = steady.call(snorlax, strong)
results["SHADOWSHIELD"] = [true, false].map do |held|
  made.battlers.each { |battler| battler.ability = 0 }
  made.battlers[1].ability = held ? ability.call(:SHADOWSHIELD) : 0
  read = [damage.call(made, 0, :BODYSLAM, 1)]
  made.battlers[1].hp -= 1
  read.push(damage.call(made, 0, :BODYSLAM, 1))
  made.battlers[1].hp += 1
  made.battlers[0].ability = ability.call(:MOLDBREAKER)
  read.push(damage.call(made, 0, :BODYSLAM, 1))
end
typed = lambda do |made, name|
  move = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, name)))
  type = move.pbType(move.type, made.battlers[0], made.battlers[1])
  dealt = move.pbCalcDamage(made.battlers[0], made.battlers[1])
  [getConstantName(PBTypes, type), dealt, dealt > 0 ? move.pbBaseDamageMultiplier({base}, made.battlers[0], made.battlers[1]) : 0]
end
made = steady.call(snorlax, strong)
results["NORMALIZE"] = [true, false].map do |held|
  made.battlers.each { |battler| battler.ability = 0 }
  made.battlers[0].ability = held ? ability.call(:NORMALIZE) : 0
  read = {}
  [:BODYSLAM, :PSYCHIC, :WEATHERBALL].each { |name| read[name.to_s] = typed.call(made, name) }
  made.battlers[0].effects[PBEffects::Electrify] = true
  read["electrify"] = typed.call(made, :BODYSLAM)
  made.battlers[0].effects[PBEffects::Electrify] = false
  read
end
made = steady.call(snorlax, strong)
results["LIQUIDVOICE"] = [true, false].map do |held|
  made.battlers.each { |battler| battler.ability = 0 }
  made.battlers[0].ability = held ? ability.call(:LIQUIDVOICE) : 0
  read = {"sound" => ZOfficialData::SOUND_MOVES.include?("HYPERVOICE")}
  [:HYPERVOICE, :BUGBUZZ, :GROWL, :BODYSLAM, :SURF].each { |name| read[name.to_s] = typed.call(made, name) }
  made.battlers[0].effects[PBEffects::Electrify] = true
  read["electrify"] = typed.call(made, :HYPERVOICE)
  made.battlers[0].effects[PBEffects::Electrify] = false
  read
end
boosted = lambda do |made, user, move, target|
  move = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move))) if move.is_a?(Symbol)
  dealt = move.pbCalcDamage(made.battlers[user], made.battlers[target])
  [dealt, move.pbBaseDamageMultiplier({base}, made.battlers[user], made.battlers[target])]
end
made = steady.call(snorlax, strong)
results["TECHNICIAN"] = [true, false].map do |held|
  made.battlers.each { |battler| battler.ability = 0 }
  made.battlers[0].ability = held ? ability.call(:TECHNICIAN) : 0
  read = {}
  [:TACKLE, :BODYSLAM, :BITE].each { |name| read[name.to_s] = boosted.call(made, 0, name, 1) }
  read["STRUGGLE"] = boosted.call(made, 0, PokeBattle_Struggle.new(made, nil), 1)
  made.battlers[1].ability = ability.call(:DARKAURA)
  read["aura"] = boosted.call(made, 0, :BITE, 1)
  made.battlers[3].ability = ability.call(:AURABREAK)
  read["break"] = boosted.call(made, 0, :BITE, 1)
  read
end
made = steady.call(snorlax, strong)
results["ANALYTIC"] = [true, false].map do |held|
  made.battlers.each { |battler| battler.ability = 0; battler.lastRoundMoved = nil }
  made.battlers[0].ability = held ? ability.call(:ANALYTIC) : 0
  4.times { |index| made.choices[index][0] = 1 }
  read = {"waiting" => boosted.call(made, 0, :BODYSLAM, 1)}
  made.battlers[1].lastRoundMoved = made.turncount
  read["target"] = boosted.call(made, 0, :BODYSLAM, 1)
  [2, 3].each { |index| made.battlers[index].lastRoundMoved = made.turncount }
  read["last"] = boosted.call(made, 0, :BODYSLAM, 1)
  made.battlers.each { |battler| battler.lastRoundMoved = nil }
  [1, 2, 3].each { |index| made.choices[index][0] = 0 }
  read["chose"] = boosted.call(made, 0, :BODYSLAM, 1)
  made.choices.each { |choice| choice[0] = 0 }
  read
end
made = steady.call(snorlax, strong)
results["RIVALRY"] = [true, false].map do |held|
  made.battlers.each { |battler| battler.ability = 0 }
  made.battlers[0].ability = held ? ability.call(:RIVALRY) : 0
  made.battlers[0].gender = 0
  read = {}
  [["same", 0], ["other", 1], ["none", 2]].each do |key, gender|
    made.battlers[1].gender = gender
    read[key] = boosted.call(made, 0, :BODYSLAM, 1)
  end
  made.battlers[1].gender = 0
  read["confused"] = PokeBattle_Confusion.new(made, nil).pbCalcDamage(made.battlers[0], made.battlers[0])
  read
end
made = steady.call(snorlax, strong)
results["SHEERFORCE"] = [true, false].map do |held|
  made.battlers.each { |battler| battler.ability = 0 }
  made.battlers[0].ability = held ? ability.call(:SHEERFORCE) : 0
  read = {}
  [:BODYSLAM, :CHATTERI, :DRACOMETEOR, :RAPIDSPIN, :TACKLE].each do |name|
    effect = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, name))).addlEffect
    read[name.to_s] = boosted.call(made, 0, name, 1) + [effect, ZOfficialData::SHEER_FORCE_MOVES.include?(name.to_s)]
  end
  read
end
made = steady.call(snorlax, strong)
results["TOUGHCLAWS"] = [true, false].map do |held|
  made.battlers.each { |battler| battler.ability = 0 }
  made.battlers[0].ability = held ? ability.call(:TOUGHCLAWS) : 0
  read = {}
  [:BODYSLAM, :PSYCHIC, :SPIRITSHACKLE, :RAZORWIND, :FINALGAMBIT].each { |name| read[name.to_s] = boosted.call(made, 0, name, 1) }
  read
end
contacting = ZOfficialData::MOVES.map { |row| row[0] }.select do |name|
  PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, name))).isContactMove?
end
results["CONTACT"] = {"moves" => contacting, "struggle" => PokeBattle_Struggle.new(made, nil).isContactMove?}
made = steady.call(snorlax, strong)
results["AURAS"] = [true, false].map do |held|
  made.battlers.each { |battler| battler.ability = 0 }
  made.battlers[1].ability = held ? ability.call(:DARKAURA) : 0
  made.battlers[3].ability = held ? ability.call(:FAIRYAURA) : 0
  read = {}
  [:BITE, :MOONBLAST, :BODYSLAM].each { |name| read[name.to_s] = boosted.call(made, 0, name, 1) }
  made.battlers[2].ability = ability.call(:AURABREAK)
  read["break"] = boosted.call(made, 0, :BITE, 1)
  made.battlers[2].ability = 0
  made.battlers[0].ability = ability.call(:MOLDBREAKER)
  read["breaker"] = boosted.call(made, 0, :BITE, 1)
  read
end
made = steady.call(snorlax, strong)
results["PARENTALBOND"] = [true, false].map do |held|
  made.battlers.each { |battler| battler.ability = 0; battler.effects[PBEffects::ParentalBond] = 0 }
  made.battlers[0].ability = held ? ability.call(:PARENTALBOND) : 0
  made.weather = PBWeather::SUNNYDAY
  read = {}
  [:TACKLE, :SELFDESTRUCT, :ROLLOUT, :ICEBALL, :FUTURESIGHT, :DOOMDESIRE, :SOLARBEAM].each do |name|
    move = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, name)))
    hits = move.pbNumHits(made.battlers[0])
    read[name.to_s] = [hits, made.battlers[0].effects[PBEffects::ParentalBond],
                       ZOfficialData::PARENTAL_BOND_EXCLUDED.include?(name.to_s)]
    made.battlers[0].effects[PBEffects::ParentalBond] = 0
  end
  made.weather = 0
  move = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, :BODYSLAM)))
  made.battlers[0].effects[PBEffects::ParentalBond] = 2
  first = move.pbCalcDamage(made.battlers[0], made.battlers[1])
  made.battlers[0].effects[PBEffects::ParentalBond] = 1
  second = move.pbCalcDamage(made.battlers[0], made.battlers[1])
  read["second"] = [first, second, move.pbModifyDamage({base}, made.battlers[0], made.battlers[1])]
  made.battlers[0].effects[PBEffects::ParentalBond] = 0
  read
end
made = steady.call(snorlax, strong)
results["FLUFFY"] = [true, false].map do |held|
  made.battlers.each { |battler| battler.ability = 0 }
  made.battlers[1].ability = held ? ability.call(:FLUFFY) : 0
  read = {}
  [:FIREPUNCH, :FLAMETHROWER, :BODYSLAM].each do |name|
    move = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, name)))
    read[name.to_s] = [damage.call(made, 0, name, 1), move.isContactMove?]
  end
  made.battlers[0].ability = ability.call(:MOLDBREAKER)
  read["breaker"] = [damage.call(made, 0, :FLAMETHROWER, 1), damage.call(made, 0, :BODYSLAM, 1)]
  read
end
made = steady.call(snorlax, strong)
results["MARVELSCALE"] = [true, false].map do |held|
  made.battlers.each { |battler| battler.ability = 0; battler.status = 0 }
  made.battlers[1].ability = held ? ability.call(:MARVELSCALE) : 0
  read = {"healthy" => damage.call(made, 0, :PSYSHOCK, 1)}
  made.battlers[1].status = PBStatuses::POISON
  [:BODYSLAM, :PSYSHOCK, :PSYSTRIKE, :SECRETSWORD, :PSYCHIC].each { |name| read[name.to_s] = damage.call(made, 0, name, 1) }
  made.battlers[0].ability = ability.call(:MOLDBREAKER)
  read["breaker"] = damage.call(made, 0, :PSYSHOCK, 1)
  made.battlers[1].status = 0
  read
end
made = steady.call([:SNORLAX, :SNORLAX, :CHERRIM, :CHERRIM], strong)
results["FLOWERGIFT"] = [true, false].map do |held|
  made.battlers.each { |battler| battler.ability = 0 }
  made.weather = PBWeather::SUNNYDAY
  made.battlers[2].ability = held ? ability.call(:FLOWERGIFT) : 0
  made.battlers[3].ability = held ? ability.call(:FLOWERGIFT) : 0
  read = {}
  [:BODYSLAM, :PSYCHIC, :PSYSHOCK].each { |name| read[name.to_s] = damage.call(made, 0, name, 1) }
  made.battlers[0].ability = ability.call(:MOLDBREAKER)
  read["breaker"] = damage.call(made, 0, :BODYSLAM, 1)
  made.battlers[0].ability = held ? ability.call(:FLOWERGIFT) : 0
  made.battlers[2].ability = 0
  made.battlers[3].ability = 0
  read["snorlax"] = damage.call(made, 0, :BODYSLAM, 1)
  made.weather = 0
  read
end
made = steady.call(snorlax, strong)
results["WATERBUBBLE"] = [true, false].map do |held|
  made.battlers.each { |battler| battler.ability = 0 }
  made.battlers[1].ability = held ? ability.call(:WATERBUBBLE) : 0
  read = {"FLAMETHROWER" => damage.call(made, 0, :FLAMETHROWER, 1)}
  made.battlers[0].ability = ability.call(:MOLDBREAKER)
  read["breaker"] = damage.call(made, 0, :FLAMETHROWER, 1)
  read
end
results
""",
    """
results["FULLMETALBODY"] = [true, false].map do |held|
  made = steady.call(snorlax, level)
  holder = made.battlers[0]
  holder.ability = held ? ability.call(:FULLMETALBODY) : 0
  read = []
  fresh.call(made)
  use.call(made, 1, :GROWL, -1)
  read.push(holder.stages[PBStats::ATTACK])
  fresh.call(made)
  made.battlers[1].ability = ability.call(:MOLDBREAKER)
  use.call(made, 1, :GROWL, -1)
  read.push(holder.stages[PBStats::ATTACK])
  fresh.call(made)
  made.battlers[1].ability = ability.call(:INTIMIDATE)
  holder.pbReduceAttackStatIntimidate(made.battlers[1])
  read.push(holder.stages[PBStats::ATTACK])
  made.battlers[1].ability = 0
  fresh.call(made)
  use.call(made, 1, :TICKLE, 0)
  read.push(holder.stages[PBStats::ATTACK], holder.stages[PBStats::DEFENSE])
  fresh.call(made)
  use.call(made, 0, :SUPERPOWER, 1)
  read.push(holder.stages[PBStats::ATTACK])
  read.push($z_check_log.dup)
end
results["TANGLINGHAIR"] = [true, false].map do |held|
  made = steady.call(snorlax, level)
  made.battlers[1].ability = held ? ability.call(:TANGLINGHAIR) : 0
  fresh.call(made)
  use.call(made, 0, :TACKLE, 1)
  contact = made.battlers[0].stages[PBStats::SPEED]
  log = $z_check_log.dup
  fresh.call(made)
  use.call(made, 0, :WATERGUN, 1)
  [contact, made.battlers[0].stages[PBStats::SPEED], log]
end
results["LONGREACH"] = [true, false].map do |held|
  made = steady.call(snorlax, level)
  made.battlers[0].ability = held ? ability.call(:LONGREACH) : 0
  made.battlers[1].ability = ability.call(:GOOEY)
  fresh.call(made)
  use.call(made, 0, :TACKLE, 1)
  move = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, :TACKLE)))
  [made.battlers[0].stages[PBStats::SPEED], lost.call(made, 1), move.isContactMove?, $z_check_log.dup]
end
results["DAZZLING"] = [true, false].map do |held|
  made = steady.call(snorlax, level)
  made.battlers[0].ability = held ? ability.call(:DAZZLING) : 0
  read = []
  [[1, :QUICKATTACK, 0], [1, :QUICKATTACK, 2], [1, :TACKLE, 0], [2, :QUICKATTACK, 0]].each do |user, move, target|
    fresh.call(made)
    use.call(made, user, move, target)
    read.push(lost.call(made, target))
  end
  fresh.call(made)
  made.battlers[1].ability = ability.call(:MOLDBREAKER)
  use.call(made, 1, :QUICKATTACK, 0)
  read.push(lost.call(made, 0))
  fresh.call(made)
  made.battlers[1].ability = 0
  use.call(made, 1, :QUICKATTACK, 0)
  read.push($z_check_log.dup)
end
results["COMATOSE"] = [true, false].map do |held|
  made = steady.call([:MACHOP, :SNORLAX, :SNORLAX, :SNORLAX], [100, 100, 50, 50])
  holder = made.battlers[0]
  holder.ability = held ? ability.call(:COMATOSE) : 0
  read = {}
  $z_check_log = []
  holder.pbAbilitiesOnSwitchIn(true)
  read["announced"] = $z_check_log.dup
  read["name"] = PBAbilities.getName(ability.call(:COMATOSE))
  [:THUNDERWAVE, :SPORE, :TOXIC].each do |move|
    fresh.call(made)
    use.call(made, 1, move, 0)
    read[move.to_s] = holder.status
  end
  fresh.call(made)
  holder.hp = holder.totalhp / 2
  use.call(made, 0, :REST, -1)
  read["REST"] = [holder.status, holder.hp == holder.totalhp]
  fresh.call(made)
  use.call(made, 0, :SNORE, 1)
  read["SNORE"] = lost.call(made, 1)
  fresh.call(made)
  holder.moves[0] = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, :SLEEPTALK)))
  (1..3).each { |slot| holder.moves[slot] = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, :TACKLE))) }
  use.call(made, 0, :SLEEPTALK, -1)
  read["SLEEPTALK"] = lost.call(made, 1) + lost.call(made, 3)
  fresh.call(made)
  use.call(made, 1, :DREAMEATER, 0)
  read["DREAMEATER"] = lost.call(made, 0)
  fresh.call(made)
  [:HEX, :WAKEUPSLAP].each do |move|
    read[move.to_s] = [damage.call(made, 1, move, 0)]
    holder.ability = 0
    read[move.to_s].push(damage.call(made, 1, move, 0))
    holder.ability = held ? ability.call(:COMATOSE) : 0
  end
  use.call(made, 3, :WAKEUPSLAP, 0)
  read["woken"] = [holder.status, holder.hasWorkingAbility(:COMATOSE)]
  fresh.call(made)
  use.call(made, 0, :TACKLE, 1)
  read["moves"] = lost.call(made, 1)
  read["log"] = $z_check_log.dup
  read
end
dream_round = lambda do |state, setup|
  made = steady.call([:MACHOP, :SNORLAX, :SNORLAX, :SNORLAX], [100, 100, 50, 50])
  holder = made.battlers[0]
  holder.instance_variable_set(:@totalhp, {dream_hp})
  holder.hp = holder.totalhp
  holder.ability = state == :comatose ? ability.call(:COMATOSE) : 0
  if state == :asleep
    holder.status = PBStatuses::SLEEP
    holder.statusCount = 3
  end
  $z_check_log = []
  before = setup.call(made, holder)
  made.pbEndOfRoundPhase
  [before, lost.call(made, 0), holder.effects[PBEffects::Nightmare], holder.status, holder.item,
   holder.hasWorkingAbility(:COMATOSE), $z_check_log.dup]
end
dream_setups = [
  lambda do |made, holder|
    use.call(made, 1, :NIGHTMARE, 0)
    holder.effects[PBEffects::Nightmare]
  end,
  lambda do |made, holder|
    made.battlers[1].ability = ability.call(:BADDREAMS)
    nil
  end,
  lambda do |made, holder|
    def made.pbRandom(x)
      0
    end
    made.battlers[1].effects[PBEffects::Uproar] = 3
    made.battlers[2].ability = ability.call(:HEALER)
    holder.item = item.call(:CHESTOBERRY)
    nil
  end
]
results["DREAMS"] = [:comatose, :asleep, :awake].map do |state|
  dream_setups.map { |setup| dream_round.call(state, setup) }
end
results["chesto"] = item.call(:CHESTOBERRY)
results["GIVEN"] = [:INTIMIDATE, :BLAZE].map do |name|
  given = ability.call(name)
  attack = PBStats::ATTACK
  made = steady.call(snorlax, level)
  made.battlers[1].ability = given
  $z_check_log = []
  use.call(made, 0, :ROLEPLAY, 1)
  role_play = [made.battlers[0].ability == given, made.battlers[1].stages[attack], made.battlers[3].stages[attack]]
  log = $z_check_log.dup
  made = steady.call(snorlax, level)
  made.battlers[0].ability = given
  $z_check_log = []
  use.call(made, 0, :ENTRAINMENT, 1)
  entrainment = [made.battlers[1].ability == given, made.battlers[0].stages[attack], made.battlers[2].stages[attack]]
  [name.to_s, role_play, entrainment, log + $z_check_log]
end
results
""",
    """
results["BEASTBOOST"] = [true, false].map do |held|
  read = []
  [[:SPDEF, :SPDEF], [:ATTACK, :SPEED]].each do |high, tie|
    made = steady.call(snorlax, level)
    user = made.battlers[0]
    user.ability = held ? ability.call(:BEASTBOOST) : 0
    user.attack = user.defense = user.spatk = user.spdef = user.speed = 100
    user.send("#{high.to_s.downcase}=", 300)
    user.send("#{tie.to_s.downcase}=", 300)
    read.push([knock.call(made, 0, 1), stages.call(user)])
  end
  made = steady.call(snorlax, level)
  made.battlers[0].ability = held ? ability.call(:BEASTBOOST) : 0
  use.call(made, 0, :TACKLE, 1)
  read.push([made.battlers[1].isFainted?, stages.call(made.battlers[0])])
  read.push($z_check_log.dup)
end
results["SOULHEART"] = [true, false].map do |held|
  made = steady.call(snorlax, level)
  holder = made.battlers[2]
  holder.ability = held ? ability.call(:SOULHEART) : 0
  read = [knock.call(made, 0, 1), holder.stages[PBStats::SPATK]]
  made.battlers[0].hp = 0
  made.battlers[0].pbFaint
  read.push(holder.stages[PBStats::SPATK], made.battlers[3].stages[PBStats::SPATK], $z_check_log.dup)
end
results["RECEIVER"] = [:RECEIVER, :POWEROFALCHEMY, nil].map do |name|
  read = []
  [:INTIMIDATE, :WONDERGUARD].each do |copied|
    made = steady.call(snorlax, level)
    holder = made.battlers[2]
    holder.ability = name ? ability.call(name) : 0
    made.battlers[0].ability = ability.call(copied)
    made.battlers[1].ability = ability.call(:LEVITATE)
    made.battlers[0].hp = 0
    made.battlers[0].pbFaint
    made.battlers[1].hp = 0
    made.battlers[1].pbFaint
    read.push([holder.ability == 0 ? nil : getConstantName(PBAbilities, holder.ability),
               made.battlers[3].stages[PBStats::ATTACK]])
  end
  read.push($z_check_log.dup)
end
results
""",
    """
partner = ability.call(:BLAZE)
flag_ops = [
  ["TRACE", :TRACE, :held, nil, lambda { |made, held| made.battlers[0].ability != ability.call(:TRACE) }],
  ["ROLEPLAY_TARGET", :BLAZE, :held, :ROLEPLAY, lambda { |made, held| made.battlers[0].ability == held }],
  ["ROLEPLAY_USER", :held, :BLAZE, :ROLEPLAY, lambda { |made, held| made.battlers[0].ability == partner }],
  ["ENTRAINMENT_USER", :held, :BLAZE, :ENTRAINMENT, lambda { |made, held| made.battlers[1].ability == held }],
  ["ENTRAINMENT_TARGET", :BLAZE, :held, :ENTRAINMENT, lambda { |made, held| made.battlers[1].ability == partner }],
  ["SKILLSWAP_USER", :held, :BLAZE, :SKILLSWAP, lambda { |made, held| made.battlers[0].ability == partner }],
  ["SKILLSWAP_TARGET", :BLAZE, :held, :SKILLSWAP, lambda { |made, held| made.battlers[1].ability == partner }],
  ["SIMPLEBEAM", :BLAZE, :held, :SIMPLEBEAM, lambda { |made, held| made.battlers[1].ability == ability.call(:SIMPLE) }],
  ["WORRYSEED", :BLAZE, :held, :WORRYSEED, lambda { |made, held| made.battlers[1].ability == ability.call(:INSOMNIA) }],
  ["GASTROACID", :BLAZE, :held, :GASTROACID, lambda { |made, held| made.battlers[1].effects[PBEffects::GastroAcid] }],
  ["MUMMY", :held, :MUMMY, :TACKLE, lambda { |made, held| made.battlers[0].ability == ability.call(:MUMMY) }]
]
results["flag_ops"] = flag_ops.map { |row| row[0] }
results["FLAGS"] = {flagged}.map do |name|
  held = ability.call(name)
  [name.to_s] + flag_ops.map do |label, user_ability, target_ability, move, reader|
    made = steady.call(snorlax, level)
    made.battlers[0].ability = user_ability == :held ? held : ability.call(user_ability)
    made.battlers[1].ability = target_ability == :held ? held : ability.call(target_ability)
    if move
      use.call(made, 0, move, 1)
    else
      made.battlers[0].pbAbilitiesOnSwitchIn(true)
    end
    reader.call(made, held) ? true : false
  end
end
results
""",
    """
results["DANCER"] = [true, false].map do |held|
  read = {}
  made = steady.call(snorlax, level)
  made.battlers[2].ability = held ? ability.call(:DANCER) : 0
  made.battlers[3].ability = held ? ability.call(:DANCER) : 0
  cast.call(made, 1, :SWORDSDANCE, -1)
  read["SWORDSDANCE"] = made.battlers.map { |battler| battler.stages[PBStats::ATTACK] }
  fresh.call(made)
  cast.call(made, 1, :FEATHERDANCE, 0)
  read["FEATHERDANCE"] = made.battlers.map { |battler| battler.stages[PBStats::ATTACK] }
  fresh.call(made)
  made.battlers[1].stages[PBStats::ATTACK] = 6
  cast.call(made, 1, :SWORDSDANCE, -1)
  read["failed"] = made.battlers.map { |battler| battler.stages[PBStats::ATTACK] }
  fresh.call(made)
  made.battlers[2].effects[PBEffects::Outrage] = 2
  made.battlers[2].currentMove = getConst(PBMoves, :THRASH)
  made.battlers[3].effects[PBEffects::Encore] = 3
  made.battlers[3].effects[PBEffects::EncoreIndex] = 0
  made.battlers[3].effects[PBEffects::EncoreMove] = made.battlers[3].moves[0].id
  cast.call(made, 1, :SWORDSDANCE, -1)
  read["locked"] = made.battlers.map { |battler| battler.stages[PBStats::ATTACK] } +
                   [made.battlers[2].effects[PBEffects::Outrage], made.battlers[3].effects[PBEffects::Encore]]
  made.battlers[2].effects[PBEffects::Outrage] = 0
  made.battlers[3].effects[PBEffects::Encore] = 0
  fresh.call(made)
  made.battlers[3].ability = 0
  cast.call(made, 1, :PETALDANCE, 0)
  read["PETALDANCE"] = [lost.call(made, 0) + lost.call(made, 2), lost.call(made, 1) + lost.call(made, 3),
                        made.battlers[1].effects[PBEffects::Outrage], made.battlers[2].effects[PBEffects::Outrage]]
  read["log"] = $z_check_log.dup
  read
end
wimp = lambda do |held, wild, start, act|
  parties = [[], []]
  (wild ? 5 : 6).times { |index| parties[index % 2].push(make.call(:SNORLAX, 50)) }
  made = PokeBattle_Battle.new(scene, parties[0], parties[1], PokeBattle_Trainer.new("A", 1),
                               wild ? nil : PokeBattle_Trainer.new("B", 1))
  made.doublebattle = true
  made.internalbattle = false
  scene.pbStartBattle(made)
  4.times do |index|
    battler = made.battlers[index]
    battler.pbInitialize(parties[index % 2][index / 2], index / 2, false)
    battler.ability = 0
    battler.item = 0
  end
  def made.pbRandom(x)
    x - 1
  end
  holder = made.battlers[1]
  holder.ability = held ? ability.call(held) : 0
  holder.hp = (holder.totalhp * start).floor
  $z_check_log = []
  hit = act.call(made, holder, parties[1]) || parties[1][0]
  [holder.pokemonIndex, hit.hp * 2 <= hit.totalhp, made.decision, $z_check_log.dup]
end
hit_by = lambda do |attacker_ability, move|
  lambda do |made, holder, party|
    made.battlers[0].ability = attacker_ability ? ability.call(attacker_ability) : 0
    use.call(made, 0, move, 1)
    nil
  end
end
own_move = lambda do |held_item, move|
  lambda do |made, holder, party|
    holder.item = held_item ? item.call(held_item) : 0
    use.call(made, 1, move, 0)
    nil
  end
end
round_end = lambda do |setup|
  lambda do |made, holder, party|
    setup.call(made, holder)
    made.pbEndOfRoundPhase
    nil
  end
end
sandstorm = round_end.call(lambda do |made, holder|
  made.weather = PBWeather::SANDSTORM
  made.weatherduration = 5
end)
poisoned = round_end.call(lambda do |made, holder|
  holder.status = PBStatuses::POISON
  holder.statusCount = 0
end)
rocks = lambda do |made, holder, party|
  entering = party[2]
  wimp_id = holder.ability
  (class << entering; self; end).send(:define_method, :ability) { wimp_id }
  entering.hp = (entering.totalhp * holder.hp / holder.totalhp.to_f).floor
  holder.hp = holder.totalhp
  holder.pbOwnSide.effects[PBEffects::StealthRock] = true
  made.pbRecallAndReplace(1, 2, 2)
  made.battlers[1].pbAbilitiesOnSwitchIn(true)
  entering
end
results["WIMPOUT"] = [:WIMPOUT, nil].map do |held|
  [wimp.call(held, false, 0.55, hit_by.call(nil, :TACKLE)), wimp.call(held, false, 0.45, hit_by.call(nil, :TACKLE)),
   wimp.call(held, false, 1.0, hit_by.call(nil, :TACKLE)), wimp.call(held, false, 0.52, hit_by.call(nil, :EMBER)),
   wimp.call(held, false, 0.52, hit_by.call(:SHEERFORCE, :EMBER)),
   wimp.call(held, true, 0.55, hit_by.call(nil, :TACKLE)),
   wimp.call(held, false, 0.55, own_move.call(nil, :DOUBLEEDGE)),
   wimp.call(held, false, 0.55, own_move.call(:LIFEORB, :TACKLE)),
   wimp.call(held, false, 0.55, own_move.call(nil, :TACKLE)),
   wimp.call(held, false, 0.55, sandstorm), wimp.call(held, false, 0.55, poisoned),
   wimp.call(held, false, 0.45, poisoned), wimp.call(held, true, 0.55, poisoned),
   wimp.call(held, false, 0.55, rocks)]
end
bug_hit = lambda do |foe_item|
  lambda do |made, holder, party|
    made.battlers[0].item = foe_item ? item.call(foe_item) : 0
    use.call(made, 1, :XSCISSOR, 0)
    nil
  end
end
results["EMERGENCYEXIT"] = [:EMERGENCYEXIT, nil].map do |held|
  [wimp.call(held, false, 0.55, hit_by.call(nil, :TACKLE)), wimp.call(held, false, 1.0, hit_by.call(nil, :TACKLE)),
   wimp.call(held, true, 0.55, hit_by.call(nil, :TACKLE)),
   wimp.call(held, false, 0.55, own_move.call(nil, :DOUBLEEDGE)),
   wimp.call(held, false, 1.0, bug_hit.call(nil)), wimp.call(held, false, 0.55, bug_hit.call(:ROCKYHELMET)),
   wimp.call(held, false, 0.55, poisoned), wimp.call(held, false, 0.55, rocks)]
end
results
""",
    """
rolled = lambda do |roll|
  made = battle.call(snorlax, level)
  made.instance_variable_set(:@z_check_roll, roll)
  def made.pbRandom(x)
    @z_check_roll.nil? ? x - 1 : @z_check_roll % x
  end
  made
end
deal = lambda do |made, move, damage|
  chosen = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move)))
  made.battlers[0].pbEffectsOnDealingDamage(chosen, made.battlers[0], made.battlers[1], damage)
  chosen
end
results["AFTERMATH"] = [true, false].map do |held|
  read = {}
  [["plain", nil, nil], ["breaker", :MOLDBREAKER, nil], ["breaker_damp", :MOLDBREAKER, :DAMP],
   ["damp", nil, :DAMP], ["guard", :MAGICGUARD, nil]].each do |label, own, field|
    made = rolled.call(nil)
    made.battlers[0].ability = own ? ability.call(own) : 0
    made.battlers[2].ability = field ? ability.call(field) : 0
    made.battlers[1].ability = held ? ability.call(:AFTERMATH) : 0
    made.battlers[1].hp = 0
    deal.call(made, :TACKLE, 10)
    read[label] = [lost.call(made, 0), made.battlers[0].totalhp, $z_check_log.dup]
  end
  read
end
results["CURSEDBODY"] = [true, false].map do |held|
  made = rolled.call(0)
  made.battlers[1].ability = held ? ability.call(:CURSEDBODY) : 0
  chosen = deal.call(made, :TACKLE, 10)
  user = made.battlers[0]
  read = [user.effects[PBEffects::Disable], user.effects[PBEffects::DisableMove] == chosen.id, $z_check_log.dup]
  made.instance_variable_set(:@z_check_roll, nil)
  rounds = []
  4.times do
    made.pbEndOfRoundPhase
    rounds.push(user.effects[PBEffects::Disable])
  end
  read.push(rounds)
end
results["EFFECTSPORE"] = [true, false].map do |held|
  read = {}
  spore = lambda do |roll, own, move|
    made = rolled.call(roll)
    made.battlers[1].ability = held ? ability.call(:EFFECTSPORE) : 0
    made.battlers[0].ability = own ? ability.call(own) : 0
    deal.call(made, move, 10)
    made.battlers[0].status
  end
  [0, 10, 11, 20, 21, 29, 30, 99].each { |roll| read[roll.to_s] = spore.call(roll, nil, :TACKLE) }
  read["OVERCOAT"] = spore.call(0, :OVERCOAT, :TACKLE)
  read["EMBER"] = spore.call(0, nil, :EMBER)
  read
end
results["INNARDSOUT"] = [true, false].map do |held|
  read = {}
  [["plain", nil], ["guard", :MAGICGUARD]].each do |label, own|
    made = steady.call(snorlax, strong)
    made.battlers[0].ability = own ? ability.call(own) : 0
    made.battlers[1].ability = held ? ability.call(:INNARDSOUT) : 0
    made.battlers[1].hp = 20
    use.call(made, 0, :TACKLE, 1)
    name = made.battlers[1].ability == 0 ? nil : getConstantName(PBAbilities, made.battlers[1].ability)
    read[label] = [made.battlers[1].isFainted?, lost.call(made, 0), name, $z_check_log.dup]
  end
  read
end
results["POISONTOUCH"] = [true, false].map do |held|
  read = {}
  [["plain", nil], ["SHIELDDUST", :SHIELDDUST]].each do |label, own|
    made = rolled.call(0)
    made.battlers[0].ability = held ? ability.call(:POISONTOUCH) : 0
    made.battlers[1].ability = own ? ability.call(own) : 0
    deal.call(made, :TACKLE, 10)
    read[label] = made.battlers[1].status
  end
  read
end
results["WEAKARMOR"] = [true, false].map do |held|
  read = {}
  [:TACKLE, :EMBER].each do |move|
    made = rolled.call(nil)
    made.battlers[1].ability = held ? ability.call(:WEAKARMOR) : 0
    deal.call(made, move, 10)
    holder = made.battlers[1]
    read[move.to_s] = [holder.stages[PBStats::DEFENSE], holder.stages[PBStats::SPEED]]
  end
  read
end
results
""",
    """
item_name = lambda { |id| id == 0 ? nil : getConstantName(PBItems, id) }
after = lambda do |own, held, own_item, held_item, move, user_level, holder_hp|
  made = steady.call(snorlax, [user_level, 50, 50, 50])
  user = made.battlers[0]
  holder = made.battlers[1]
  user.ability = own ? ability.call(own) : 0
  holder.ability = held ? ability.call(held) : 0
  user.item = own_item ? item.call(own_item) : 0
  holder.item = held_item ? item.call(held_item) : 0
  holder.hp = holder_hp.call(holder) if holder_hp
  use.call(made, 0, move, 1)
  [lost.call(made, 0), item_name.call(user.item), item_name.call(holder.item), holder.stages[PBStats::SPATK],
   $z_check_log.dup, user.totalhp]
end
results["SHEERFORCE_AFTER"] = [true, false].map do |held|
  read = {}
  [:TACKLE, :BODYSLAM, :RAPIDSPIN, :SMACKDOWN].each do |move|
    lost_hp, _, _, _, log, total = after.call(held ? :SHEERFORCE : nil, nil, :LIFEORB, nil, move, 50, nil)
    read[move.to_s] = [lost_hp, total, PBMoveData.new(getConst(PBMoves, move)).addlEffect, log]
  end
  read
end
results["PICKPOCKET"] = [true, false].map do |held|
  read = {}
  [[nil, :TACKLE], [nil, :EMBER], [nil, :BODYSLAM], [:SHEERFORCE, :BODYSLAM], [:SHEERFORCE, :TACKLE]].each do |own, move|
    _, own_item, held_item, _, _ = after.call(own, held ? :PICKPOCKET : nil, :LEFTOVERS, nil, move, 50, nil)
    read["#{own}_#{move}"] = [own_item, held_item]
  end
  read
end
results["BERSERK"] = [true, false].map do |held|
  read = {}
  [["half", nil, :TACKLE, 0, 10], ["below", nil, :TACKLE, -1, 10], ["above", nil, :TACKLE, 1, 10],
   ["short", nil, :TACKLE, -20, 10], ["sheer", :SHEERFORCE, :BODYSLAM, -1, 10],
   ["sheer_plain", :SHEERFORCE, :TACKLE, -1, 10]].each do |label, own, move, offset, dealt|
    made = battle.call(snorlax, level)
    made.battlers[0].ability = own ? ability.call(own) : 0
    holder = made.battlers[1]
    holder.ability = held ? ability.call(:BERSERK) : 0
    holder.hp = holder.totalhp / 2 + offset
    chosen = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move)))
    made.battlers[0].pbEffectsOnDealingDamage(chosen, made.battlers[0], holder, dealt)
    read[label] = [holder.stages[PBStats::SPATK], holder.hp, holder.totalhp]
  end
  name = PBAbilities.getName(ability.call(:BERSERK))
  above_half = lambda { |holder| holder.totalhp / 2 + 1 }
  _, _, _, stage, log = after.call(nil, held ? :BERSERK : nil, nil, nil, :DOUBLEKICK, 20, above_half)
  boost = log.index { |line| line.include?(name) }
  hits = log.index { |line| line.index("¡Golpeó") == 0 }
  read["DOUBLEKICK"] = [stage, boost, hits, log]
  read
end
results["MAGICIAN_GEM"] = [true, false].map do |held|
  read = {}
  [["plain", nil], ["gem", :NORMALGEM]].each do |label, own_item|
    _, own_after, held_after, _, log = after.call(held ? :MAGICIAN : nil, nil, own_item, :LEFTOVERS, :TACKLE, 50, nil)
    read[label] = [own_after, held_after, log]
  end
  read
end
results
""",
    """
results["DOUBLEIRONBASH"] = [bash.call(:DOUBLEIRONBASH, {forced}, :low, false),
                             bash.call(:DOUBLEIRONBASH, {forced}, :high, false),
                             bash.call(:DOUBLEKICK, {forced}, :low, false)]
results["STENCH"] = [bash.call(:DOUBLEIRONBASH, {forced}, :low, true), bash.call(:DOUBLEKICK, {forced}, :low, true)]
results
""",
    """
form_read = lambda do |battler|
  [battler.form, battler.pokemon.form, battler.attack,
   battler.ability == 0 ? nil : getConstantName(PBAbilities, battler.ability)]
end
form_case = lambda do |species, level_value, name, form|
  made = steady.call([species, :SNORLAX, :SNORLAX, :SNORLAX], [level_value, 50, 50, 50])
  holder = made.battlers[0]
  holder.form = form
  holder.pbUpdate(false)
  holder.ability = name ? ability.call(name) : 0
  [made, holder]
end
round = lambda do |made, holder, fraction|
  holder.hp = (holder.totalhp * fraction).floor
  made.pbEndOfRoundPhase
  form_read.call(holder)
end
results["SCHOOLING"] = [[:WISHIWASHI, 50, :SCHOOLING], [:WISHIWASHI, 50, nil], [:WISHIWASHI, 19, :SCHOOLING],
                        [:SNORLAX, 50, :SCHOOLING]].map do |species, level_value, name|
  made, holder = form_case.call(species, level_value, name, 0)
  read = [form_read.call(holder)]
  holder.pbAbilitiesOnSwitchIn(true)
  read.push(form_read.call(holder))
  read.push(round.call(made, holder, 0.25))
  read.push(round.call(made, holder, 0.3))
  holder.pbResetForm
  read.push([holder.form, holder.pokemon.form])
  read.push($z_check_log.dup)
end
status_after = lambda do |made, holder, move|
  holder.status = 0
  use.call(made, 1, move, 0)
  holder.status
end
results["SHIELDSDOWN"] = [[:MINIOR, :SHIELDSDOWN, 3], [:MINIOR, nil, 3], [:SNORLAX, :SHIELDSDOWN, 0],
                          [:MINIOR, :SHIELDSDOWN, 0]].map do |species, name, form|
  made, holder = form_case.call(species, 50, name, form)
  read = [form_read.call(holder)]
  holder.pbAbilitiesOnSwitchIn(true)
  read.push(form_read.call(holder))
  read.push([:THUNDERWAVE, :SPORE, :TOXIC].map { |move| status_after.call(made, holder, move) })
  read.push(round.call(made, holder, 0.5))
  read.push(status_after.call(made, holder, :THUNDERWAVE))
  holder.status = 0
  read.push(round.call(made, holder, 0.51))
  holder.pbResetForm
  read.push([holder.form, holder.pokemon.form, 1 + holder.pokemon.personalID % 7])
  read.push($z_check_log.dup)
end
shuriken = lambda do |made, user|
  $z_check_hits = 0
  made.battlers[1].hp = made.battlers[1].totalhp
  use.call(made, user, :WATERSHURIKEN, 1)
  move = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, :WATERSHURIKEN)))
  [$z_check_hits, move.pbBaseDamage(move.basedamage, made.battlers[user], made.battlers[1])]
end
results["BATTLEBOND"] = [[:GRENINJA, :BATTLEBOND, true], [:GRENINJA, nil, true], [:SNORLAX, :BATTLEBOND, true],
                         [:GRENINJA, :BATTLEBOND, false]].map do |species, name, foes_left|
  made, holder = form_case.call(species, 50, name, 0)
  def made.pbJudgeCheckpoint(attacker, move = 0)
    $z_check_hits += 1
  end
  read = [form_read.call(holder), shuriken.call(made, 0)]
  made.battlers[3].hp = 0 unless foes_left
  read.push(knock.call(made, 0, 1))
  read.push(form_read.call(holder))
  read.push(shuriken.call(made, 0))
  holder.pbResetForm
  read.push(form_read.call(holder))
  holder.pbInitialize(holder.pokemon, 0, false)
  read.push(form_read.call(holder), shuriken.call(made, 0))
  holder.pokemon.makeUnmega
  read.push(holder.pokemon.form)
  read.push($z_check_log.dup)
end
results["RKSSYSTEM"] = [true, false].map do |held|
  made, holder = form_case.call(:SILVALLY, 50, held ? :RKSSYSTEM : nil, 0)
  holder.pbAbilitiesOnSwitchIn(true)
  [holder.form, getConstantName(PBTypes, holder.type1), getConstantName(PBTypes, holder.type2)]
end
results["ABSORBING"] = [true, false].map do |held|
  read = {}
  made = steady.call([:SNORLAX, :RHYHORN, :SNORLAX, :SNORLAX], level)
  holder = made.battlers[1]
  holder.ability = held ? ability.call(:LIGHTNINGROD) : 0
  fresh.call(made)
  cast.call(made, 0, :THUNDERSHOCK, 1)
  read["ground"] = [holder.stages[PBStats::SPATK], lost.call(made, 1), $z_check_log.dup]
  made = steady.call(snorlax, level)
  holder = made.battlers[1]
  holder.ability = held ? ability.call(:WATERABSORB) : 0
  [["healblock", :WATERGUN, 5], ["heals", :WATERGUN, 0], ["roll", :HYDROPUMP, 0]].each do |key, move, block|
    fresh.call(made)
    holder.hp = holder.totalhp / 2
    holder.effects[PBEffects::HealBlock] = block
    cast.call(made, 0, move, 1)
    read[key] = [holder.totalhp / 2, holder.hp, holder.totalhp, $z_check_log.dup]
  end
  made = steady.call(snorlax, level)
  holder = made.battlers[1]
  holder.ability = held ? ability.call(:STORMDRAIN) : 0
  [["drain", 0, :HYDROPUMP], ["breaker_roll", ability.call(:MOLDBREAKER), :HYDROPUMP],
   ["breaker", ability.call(:MOLDBREAKER), :WATERGUN]].each do |key, user_ability, move|
    fresh.call(made)
    made.battlers[0].ability = user_ability
    cast.call(made, 0, move, 1)
    read[key] = [holder.stages[PBStats::SPATK], lost.call(made, 1), $z_check_log.dup]
  end
  holder.ability = 0
  fresh.call(made)
  cast.call(made, 0, :WATERGUN, 1)
  read["bare"] = [holder.stages[PBStats::SPATK], lost.call(made, 1), $z_check_log.dup]
  read
end
results["ACCURACY"] = [true, false].map do |held|
  read = {}
  made = battle.call(snorlax, level)
  def made.pbRandom(x)
    $z_check_roll
  end
  rolled = lambda do |user, move, target, own|
    chosen = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move)))
    attacker = made.battlers[user]
    opponent = made.battlers[target]
    hits = (0...100).select do |roll|
      $z_check_roll = roll
      own ? chosen.z_abilities_accuracy_check(attacker, opponent) : chosen.pbAccuracyCheck(attacker, opponent)
    end
    [chosen.accuracy, hits.size]
  end
  evasion = lambda { |stage| made.battlers[1].stages[PBStats::EVASION] = stage }
  made.battlers[0].ability = held ? ability.call(:KEENEYE) : 0
  [["lowered", -6, 0, false], ["raised", 6, 0, false], ["z_lowered", -6, 0, true],
   ["gravity_raised", 6, 5, false], ["gravity", 0, 5, false]].each do |key, stage, gravity, own|
    evasion.call(stage)
    made.field.effects[PBEffects::Gravity] = gravity
    read["KEENEYE_#{key}"] = rolled.call(0, :ZAPCANNON, 1, own)
    read["KEENEYE_#{key}_stage"] = made.battlers[1].stages[PBStats::EVASION]
  end
  evasion.call(0)
  made.field.effects[PBEffects::Gravity] = 0
  made.battlers[0].ability = 0
  made.battlers[1].ability = held ? ability.call(:TANGLEDFEET) : 0
  [["confused", 3, 0, false], ["z_confused", 3, 0, true], ["breaker", 3, ability.call(:MOLDBREAKER), false],
   ["calm", 0, 0, false]].each do |key, confusion, user_ability, own|
    made.battlers[1].effects[PBEffects::Confusion] = confusion
    made.battlers[0].ability = user_ability
    read["TANGLEDFEET_#{key}"] = rolled.call(0, :ZAPCANNON, 1, own)
  end
  made.battlers[1].effects[PBEffects::Confusion] = 0
  made.battlers[0].ability = 0
  made.battlers[1].ability = held ? ability.call(:WONDERSKIN) : 0
  [["foe", 0, :HYPNOSIS, 0, 0, false], ["ally", 3, :HYPNOSIS, 0, 0, false], ["z_ally", 3, :HYPNOSIS, 0, 0, true],
   ["raised", 0, :HYPNOSIS, 1, 0, false], ["z_raised", 0, :HYPNOSIS, 1, 0, true],
   ["breaker", 0, :HYPNOSIS, 0, ability.call(:MOLDBREAKER), false],
   ["damaging", 0, :HYDROPUMP, 0, 0, false]].each do |key, user, move, stage, user_ability, own|
    made.battlers[user].stages[PBStats::ACCURACY] = stage
    made.battlers[user].ability = user_ability
    read["WONDERSKIN_#{key}"] = rolled.call(user, move, 1, own)
    made.battlers[user].stages[PBStats::ACCURACY] = 0
    made.battlers[user].ability = 0
  end
  read
end
results["CRITICAL"] = begin
  read = {}
  made = battle.call(snorlax, level)
  def made.rand(x)
    $z_check_odds.push(x)
    $z_check_roll % x
  end
  attacker = made.battlers[0]
  opponent = made.battlers[1]
  critical = lambda do |own|
    chosen = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, :TACKLE)))
    $z_check_odds = []
    hits = (0...{critical_rolls}).select do |roll|
      $z_check_roll = roll
      own ? chosen.z_abilities_critical(attacker, opponent) : chosen.pbIsCritical?(attacker, opponent)
    end
    [hits.size, $z_check_odds.uniq]
  end
  read["stage0"] = critical.call(false)
  read["z_stage0"] = critical.call(true)
  attacker.effects[PBEffects::FocusEnergy] = {critical_stage}
  read["stage2"] = critical.call(false)
  attacker.effects[PBEffects::FocusEnergy] = 0
  opponent.pbOwnSide.effects[PBEffects::LuckyChant] = 5
  read["chant"] = critical.call(false)
  attacker.ability = ability.call(:MERCILESS)
  opponent.status = PBStatuses::POISON
  read["MERCILESS_chant"] = critical.call(false)
  read["MERCILESS_z_chant"] = critical.call(true)
  opponent.pbOwnSide.effects[PBEffects::LuckyChant] = 0
  read["MERCILESS"] = critical.call(false)
  opponent.status = 0
  read["MERCILESS_healthy"] = critical.call(false)
  attacker.ability = 0
  read
end
results["registered"] = ZOfficialData::ADDED_ABILITIES.map do |name, id, text, description|
  [name, getConst(PBAbilities, name), PBAbilities.getName(id), pbGetMessage(MessageTypes::AbilityDescs, id)]
end
results["max_value"] = PBAbilities.maxValue
results["unnamed"] = ((ZOfficialData::ADDED_ABILITIES.map { |row| row[1] }.min)..PBAbilities.maxValue).select { |id| PBAbilities.getName(id).to_s == "" }
results["statuses"] = [PBStatuses::SLEEP, PBStatuses::PARALYSIS, PBStatuses::POISON]
results["items"] = [item.call(:LEFTOVERS)]
results
""",
    """
results["ROLLS"] = {roll_cases}.map do |label, roll, own, own_item, held, move|
  made = battle.call(snorlax, level)
  made.instance_variable_set(:@z_check_roll, roll)
  def made.rand(x)
    x == 100 ? @z_check_roll : x - 1
  end
  user = made.battlers[0]
  target = made.battlers[1]
  user.ability = own ? ability.call(own) : 0
  user.item = own_item ? item.call(own_item) : 0
  target.ability = held ? ability.call(held) : 0
  def target.pbFlinch(attacker)
    $z_check_flinches += 1
    super
  end
  chosen = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move)))
  chosen.pp = -1
  def chosen.pbAdditionalEffect(attacker, opponent)
    $z_check_added += 1
    super
  end
  $z_check_flinches = 0
  $z_check_added = 0
  user.pbUseMove([1, -1, chosen, 1], false)
  [label, $z_check_flinches, $z_check_added, user.stages[PBStats::SPEED], lost.call(made, 1) > 0,
   chosen.addlEffect, chosen.canKingsRock?, ZOfficialData::SELF_EFFECT_MOVES.include?(move.to_s)]
end
results["DISGUISE"] = [true, false].map do |held|
  made = steady.call([:SNORLAX, :MIMIKYU, :SNORLAX, :SNORLAX], level)
  holder = made.battlers[1]
  holder.ability = held ? ability.call(:DISGUISE) : 0
  use.call(made, 0, :EMBER, 1)
  [holder.form, lost.call(made, 1), holder.totalhp, $z_check_log.dup]
end
results
""",
    """
switched = lambda do |made, index, own|
  own ? made.battlers[index].z_abilities_switch_in(true) : made.battlers[index].pbAbilitiesOnSwitchIn(true)
end
results["DOWNLOAD"] = {download_cases}.map do |label, own|
  made = battle.call(snorlax, level)
  holder = made.battlers[0]
  first = made.battlers[1]
  second = made.battlers[3]
  case label
  when "stages"
    [first, second].each do |foe|
      foe.stages[PBStats::DEFENSE] = 6
      foe.stages[PBStats::SPDEF] = -6
    end
  when "second"
    second.defense = first.spdef
    second.spdef = 1
  when "alone"
    first.hp = 0
    second.hp = 0
  when "wonder"
    made.field.effects[PBEffects::WonderRoom] = 5
    [first, second].each { |foe| foe.stages[PBStats::SPDEF] = 6 }
  end
  foes = [first, second].map do |foe|
    [foe.instance_variable_get(:@defense), foe.instance_variable_get(:@spdef), foe.stages[PBStats::DEFENSE],
     foe.stages[PBStats::SPDEF], foe.isFainted?]
  end
  holder.ability = ability.call(:DOWNLOAD)
  switched.call(made, 0, own)
  [label, own, foes, made.field.effects[PBEffects::WonderRoom] > 0,
   [holder.stages[PBStats::ATTACK], holder.stages[PBStats::SPATK]], $z_check_log.dup]
end
results["ILLUMINATE"] = [false, true].map do |own|
  made = battle.call(snorlax, level)
  made.battlers[0].ability = ability.call(:ILLUMINATE)
  switched.call(made, 0, own)
  [own, [1, 3].map { |index| made.battlers[index].stages[PBStats::ACCURACY] }, $z_check_log.dup]
end
results["IMPOSTER"] = {imposter_cases}.map do |label, own|
  made = battle.call([:DITTO, :SNORLAX, :SNORLAX, :SNORLAX], level)
  holder = made.battlers[0]
  choice = holder.pbOppositeOpposing
  case label
  when "fly"
    choice.effects[PBEffects::TwoTurnAttack] = getConst(PBMoves, :FLY)
  when "carried"
    choice.effects[PBEffects::SkyDrop] = true
  when "substitute"
    choice.effects[PBEffects::Substitute] = 1
  end
  focused = label == "unfocused" ? holder : choice
  focused.effects[PBEffects::FocusEnergy] = {imposter_focus}
  choice.effects[PBEffects::Type3] = getConst(PBTypes, :{imposter_added})
  before = [choice.effects[PBEffects::TwoTurnAttack], choice.effects[PBEffects::SkyDrop]]
  own_focus = holder.effects[PBEffects::FocusEnergy]
  copied = [choice.effects[PBEffects::FocusEnergy], choice.effects[PBEffects::Type3]]
  holder.ability = ability.call(:IMPOSTER)
  switched.call(made, 0, own)
  [label, own, holder.effects[PBEffects::Transform], holder.ability == choice.ability,
   before == [choice.effects[PBEffects::TwoTurnAttack], choice.effects[PBEffects::SkyDrop]], $z_check_log.dup,
   own_focus, copied, [holder.effects[PBEffects::FocusEnergy], holder.effects[PBEffects::Type3]]]
end
results["WEATHER"] = ZAbilities::WEATHER_SETTERS.map do |name, weather|
  set = getConst(PBWeather, weather)
  other = ZAbilities::WEATHER_SETTERS.map { |row| getConst(PBWeather, row[1]) }.find { |id| id != set }
  [[set, false], [set, true], [other, false]].map do |before, own|
    made = battle.call(snorlax, level)
    made.weather = before
    made.weatherduration = 1
    made.battlers[1].ability = ability.call(name)
    switched.call(made, 1, own)
    [name.to_s, before == set, own, made.weather == set, made.weatherduration, $z_check_log.dup]
  end
end
results["FORECAST"] = {forecast_cases}.map do |weather, form, own|
  made = battle.call([:SNORLAX, :CASTFORM, :SNORLAX, :SNORLAX], level)
  holder = made.battlers[1]
  holder.ability = ability.call(:FORECAST)
  holder.form = form
  made.weather = getConst(PBWeather, weather)
  $z_check_log = []
  own ? holder.z_abilities_check_form : holder.pbCheckForm
  [weather, form, own, holder.form, getConstantName(PBTypes, holder.type1), made.weather == getConst(PBWeather, weather)]
end
results
""",
    """
move_of = lambda { |made, name| PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, name))) }
z_checked = lambda do |made, user, move, target|
  made.battlers[user].z_abilities_success_check(move_of.call(made, move), made.battlers[user], made.battlers[target], [], false)
end
results["QUEENLYMAJESTY"] = [true, false].map do |held|
  made = steady.call(snorlax, level)
  made.battlers[0].ability = held ? ability.call(:QUEENLYMAJESTY) : 0
  read = []
  [[1, :QUICKATTACK, 0], [1, :QUICKATTACK, 2], [1, :TACKLE, 0], [2, :QUICKATTACK, 0]].each do |user, move, target|
    fresh.call(made)
    use.call(made, user, move, target)
    read.push(lost.call(made, target))
  end
  fresh.call(made)
  made.battlers[1].ability = ability.call(:MOLDBREAKER)
  use.call(made, 1, :QUICKATTACK, 0)
  read.push(lost.call(made, 0))
  made.battlers[1].ability = 0
  read.push([z_checked.call(made, 1, :QUICKATTACK, 0), z_checked.call(made, 1, :QUICKATTACK, 2),
             z_checked.call(made, 2, :QUICKATTACK, 0)])
  fresh.call(made)
  use.call(made, 1, :QUICKATTACK, 0)
  read.push($z_check_log.dup)
end
results["PRANKSTER"] = [true, false].map do |held|
  read = {}
  made = steady.call([:SNORLAX, :UMBREON, :UMBREON, :SNORLAX], level)
  holder = made.battlers[0]
  holder.ability = held ? ability.call(:PRANKSTER) : 0
  [["foe", 1], ["ally", 2], ["other", 3]].each do |label, target|
    fresh.call(made)
    use.call(made, 0, :THUNDERWAVE, target)
    read[label] = made.battlers[target].status
    read["log"] = $z_check_log.dup if label == "foe"
  end
  fresh.call(made)
  use.call(made, 0, :TACKLE, 1)
  read["tackle"] = lost.call(made, 1)
  fresh.call(made)
  use.call(made, 0, :SPIKES, -1)
  read["spikes"] = made.battlers[1].pbOwnSide.effects[PBEffects::Spikes]
  fresh.call(made)
  holder.effects[PBEffects::MagicCoat] = true
  use.call(made, 1, :THUNDERWAVE, 0)
  holder.effects[PBEffects::MagicCoat] = false
  read["coat"] = [made.battlers[1].status, holder.status]
  called = steady.call([:SNORLAX, :UMBREON, :SNORLAX, :UMBREON], level)
  sleeper = called.battlers[0]
  sleeper.ability = held ? ability.call(:PRANKSTER) : 0
  fresh.call(called)
  sleeper.status = PBStatuses::SLEEP
  sleeper.statusCount = 5
  sleeper.moves[0] = move_of.call(called, :SLEEPTALK)
  (1..3).each { |slot| sleeper.moves[slot] = move_of.call(called, :TACKLE) }
  use.call(called, 0, :SLEEPTALK, -1)
  read["called"] = lost.call(called, 1) + lost.call(called, 3)
  read
end
order = lambda do |made, own|
  made.choices[0] = [1, 0, move_of.call(made, :PECK), 1]
  (1..3).each { |index| made.choices[index] = [1, 0, move_of.call(made, :TACKLE), index == 2 ? 1 : 0] }
  made.instance_variable_set(:@usepriority, false)
  ordered = own ? made.z_abilities_priority : made.pbPriority
  ordered.map { |battler| battler.index }
end
results["GALEWINGS"] = [true, false].map do |held|
  read = {}
  made = steady.call(snorlax, [50, 100, 100, 100])
  holder = made.battlers[0]
  holder.ability = held ? ability.call(:GALEWINGS) : 0
  fresh.call(made)
  read["order_full"] = order.call(made, false)
  holder.hp = holder.totalhp - 1
  read["order_short"] = order.call(made, false)
  read["order_short_own"] = order.call(made, true)
  made.choices[0] = [1, 0, move_of.call(made, :TACKLE), 1]
  fresh.call(made)
  made.instance_variable_set(:@usepriority, false)
  read["order_tackle"] = made.pbPriority.map { |battler| battler.index }
  made.instance_variable_set(:@usepriority, false)
  [["majesty", :QUEENLYMAJESTY, false], ["guard", nil, true]].each do |label, foe_ability, guard|
    [["full", 0, nil], ["short", 1, nil], ["ordered_full", 1, 0], ["ordered_short", 0, 1]].each do |when_, short, ordered|
      fresh_made = steady.call(snorlax, [50, 100, 100, 100])
      user = fresh_made.battlers[0]
      user.ability = holder.ability
      fresh_made.battlers[1].ability = foe_ability ? ability.call(foe_ability) : 0
      fresh_made.battlers[1].pbOwnSide.effects[PBEffects::QuickGuard] = guard
      fresh.call(fresh_made)
      unless ordered.nil?
        user.hp = user.totalhp - ordered
        order.call(fresh_made, false)
        user.hp = user.totalhp
      end
      user.hp = user.totalhp - short
      before = fresh_made.battlers[1].hp
      use.call(fresh_made, 0, :PECK, 1)
      read[label + "_" + when_] = before - fresh_made.battlers[1].hp
      read[label + "_" + when_ + "_log"] = $z_check_log.dup
    end
  end
  guard_made = steady.call(snorlax, [50, 100, 100, 100])
  guard_made.battlers[0].ability = holder.ability
  guard_made.battlers[1].pbOwnSide.effects[PBEffects::QuickGuard] = true
  guard_made.battlers[0].hp = guard_made.battlers[0].totalhp - 1
  read["guard_short_own"] = z_checked.call(guard_made, 0, :PECK, 1)
  read
end
called_cases = [
  ["majesty_prankster_tackle", :PRANKSTER, :SLEEPTALK, :TACKLE, :QUEENLYMAJESTY, false, false, true],
  ["majesty_plain_tackle", nil, :SLEEPTALK, :TACKLE, :QUEENLYMAJESTY, false, false, false],
  ["majesty_plain_quick", nil, :SLEEPTALK, :QUICKATTACK, :QUEENLYMAJESTY, false, false, false],
  ["majesty_gale_peck", :GALEWINGS, :SLEEPTALK, :PECK, :QUEENLYMAJESTY, false, false, false],
  ["majesty_triage_drain", :TRIAGE, :SLEEPTALK, :DRAINPUNCH, :QUEENLYMAJESTY, false, false, false],
  ["dazzling_prankster_tackle", :PRANKSTER, :SLEEPTALK, :TACKLE, :DAZZLING, false, false, true],
  ["dazzling_plain_quick", nil, :SLEEPTALK, :QUICKATTACK, :DAZZLING, false, false, false],
  ["guard_prankster_tackle", :PRANKSTER, :SLEEPTALK, :TACKLE, nil, true, false, true],
  ["guard_plain_quick", nil, :SLEEPTALK, :QUICKATTACK, nil, true, false, false],
  ["guard_gale_peck", :GALEWINGS, :SLEEPTALK, :PECK, nil, true, false, false],
  ["guard_triage_drain", :TRIAGE, :SLEEPTALK, :DRAINPUNCH, nil, true, false, false],
  ["terrain_prankster_tackle", :PRANKSTER, :SLEEPTALK, :TACKLE, nil, false, true, true],
  ["terrain_plain_quick", nil, :SLEEPTALK, :QUICKATTACK, nil, false, true, false],
  ["terrain_gale_peck", :GALEWINGS, :SLEEPTALK, :PECK, nil, false, true, false],
  ["terrain_triage_drain", :TRIAGE, :SLEEPTALK, :DRAINPUNCH, nil, false, true, false],
  ["mirror_majesty_plain_quick", nil, :MIRRORMOVE, :QUICKATTACK, :QUEENLYMAJESTY, false, false, false],
  ["mirror_guard_plain_quick", nil, :MIRRORMOVE, :QUICKATTACK, nil, true, false, false],
]
results["CALLED_PRIORITY"] = called_cases.map do |label, own, caller_move, move, foe_ability, guard, terrain, stopped|
  made = steady.call(snorlax, level)
  user = made.battlers[0]
  user.ability = own ? ability.call(own) : 0
  [1, 3].each { |index| made.battlers[index].ability = foe_ability ? ability.call(foe_ability) : 0 }
  made.battlers[1].pbOwnSide.effects[PBEffects::QuickGuard] = guard
  made.field.effects[PBEffects::PsychicTerrain] = terrain ? 5 : 0
  fresh.call(made)
  if caller_move == :SLEEPTALK
    user.status = PBStatuses::SLEEP
    user.statusCount = 5
    user.moves[0] = move_of.call(made, :SLEEPTALK)
    (1..3).each { |slot| user.moves[slot] = move_of.call(made, move) }
    use.call(made, 0, :SLEEPTALK, -1)
  else
    made.battlers[1].lastMoveUsed = getConst(PBMoves, move)
    use.call(made, 0, caller_move, 1)
  end
  [label, stopped, lost.call(made, 1) + lost.call(made, 3), $z_check_log.dup]
end
bounced_cases = []
[[:TAUNT, 1], [:GROWL, 1]].each do |move, target|
  [:guard, :terrain, :DAZZLING, :QUEENLYMAJESTY].each do |blocker|
    bounced_cases.push([move, target, blocker, :PRANKSTER, :MAGICBOUNCE, false])
    bounced_cases.push([move, target, blocker, nil, :MAGICBOUNCE, false])
    bounced_cases.push([move, target, blocker, :PRANKSTER, nil, true])
    bounced_cases.push([move, target, blocker, nil, :PRANKSTER, true])
  end
end
results["BOUNCED_PRIORITY"] = bounced_cases.map do |move, target, blocker, own, bouncer, coat|
  made = steady.call(snorlax, level)
  sender = made.battlers[0]
  sender.ability = own ? ability.call(own) : 0
  [1, 3].each { |index| made.battlers[index].ability = bouncer ? ability.call(bouncer) : 0 }
  [1, 3].each { |index| made.battlers[index].effects[PBEffects::MagicCoat] = coat }
  made.battlers[2].ability = blocker.is_a?(Symbol) && ![:guard, :terrain].include?(blocker) ? ability.call(blocker) : 0
  sender.pbOwnSide.effects[PBEffects::QuickGuard] = blocker == :guard
  made.field.effects[PBEffects::PsychicTerrain] = blocker == :terrain ? 5 : 0
  fresh.call(made)
  use.call(made, 0, move, target)
  sent = [sender.effects[PBEffects::Taunt], sender.stages[PBStats::ATTACK], made.battlers[2].stages[PBStats::ATTACK]]
  [move.to_s, blocker.to_s, own.to_s, bouncer.to_s, coat, own == :PRANKSTER, sent, $z_check_log.dup]
end
results
""",
    """
move_of = lambda { |made, name| PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, name))) }
spend = lambda do |made, user, move, target|
  battler = made.battlers[user]
  battler.moves[0] = move_of.call(made, move)
  before = battler.moves[0].pp
  battler.pbUseMove([1, 0, battler.moves[0], target], false)
  before - battler.moves[0].pp
end
results["DRAWING"] = [[:LIGHTNINGROD, :THUNDERSHOCK], [:STORMDRAIN, :WATERGUN]].map do |drawer, move|
  [false, true].map do |breaker|
    made = steady.call(snorlax, level)
    made.battlers[0].ability = breaker ? ability.call(:MOLDBREAKER) : 0
    made.battlers[3].ability = ability.call(drawer)
    fresh.call(made)
    use.call(made, 0, move, 1)
    [lost.call(made, 1), lost.call(made, 3), made.battlers[3].stages[PBStats::SPATK], $z_check_log.dup]
  end
end
results["MAGICBOUNCE"] = ZOfficialData::SIDE_BOUNCED_MOVES.map do |move|
  cases = [[0, 0], [:MAGICBOUNCE, 0], [:MAGICBOUNCE, :MOLDBREAKER], [:MAGICCOAT, 0], [:MAGICCOAT, :MOLDBREAKER]]
  read = cases.map do |held, breaker|
    made = steady.call(snorlax, level)
    made.battlers[1].ability = held == 0 || held == :MAGICCOAT ? 0 : ability.call(held)
    made.battlers[1].effects[PBEffects::MagicCoat] = held == :MAGICCOAT
    made.battlers[0].ability = breaker == 0 ? 0 : ability.call(breaker)
    fresh.call(made)
    sides = [0, 1].map { |battler| made.battlers[battler].pbOwnSide.effects.dup }
    use.call(made, 0, move.to_sym, -1)
    changed = [0, 1].map { |battler| made.battlers[battler].pbOwnSide.effects != sides[battler] }
    [changed, $z_check_log.dup]
  end
  [move, read]
end
results["MAGICCOAT_SIDE_ORDER"] = {side_order_cases}.map do |label, speeds, trick_room, ordered|
  made = steady.call([:SNORLAX, :SNORLAX, :SNORLAX, :BLISSEY], level)
  made.battlers[1].ability = ability.call(:MAGICBOUNCE)
  made.battlers[3].ability = 0
  made.battlers[3].effects[PBEffects::MagicCoat] = true
  made.battlers[1].speed, made.battlers[3].speed = speeds
  made.field.effects[PBEffects::TrickRoom] = trick_room ? 5 : 0
  fresh.call(made)
  if ordered
    made.instance_variable_set(:@priority, [3, 1, 0, 2].map { |index| made.battlers[index] })
    made.instance_variable_set(:@usepriority, true)
  end
  use.call(made, 0, :SPIKES, -1)
  named = [1, 3].select do |index|
    $z_check_log.any? { |line| line.include?("¡#{made.battlers[index].pbThis} ha devuelto") }
  end
  [label, named, made.battlers[0].pbOwnSide.effects[PBEffects::Spikes], $z_check_log.dup]
end
pressure = lambda do |move, target, holders|
  made = steady.call(snorlax, level)
  holders.each { |index| made.battlers[index].ability = ability.call(:PRESSURE) }
  fresh.call(made)
  spend.call(made, 0, move, target)
end
results["PRESSURE"] = ZOfficialData::PRESSURE_MOVES.map do |move|
  [move, pressure.call(move.to_sym, -1, [1]), pressure.call(move.to_sym, -1, [])]
end
results["PRESSURE_CASES"] = {pressure_cases}.map { |move, target, holders| pressure.call(move, target, holders) }
results["PROTEAN"] = {protean_cases}.map do |species, move, third|
  made = steady.call([species, :SNORLAX, :SNORLAX, :SNORLAX], level)
  holder = made.battlers[0]
  read = [true, false].map do |held|
    holder.pbInitialize(holder.pokemon, 0, false)
    holder.ability = held ? ability.call(:PROTEAN) : 0
    holder.effects[PBEffects::Type3] = third ? getConst(PBTypes, third) : -1
    fresh.call(made)
    use.call(made, 0, move, 1)
    types = [holder.type1, holder.type2].map { |type| getConstantName(PBTypes, type) }
    types.push(holder.effects[PBEffects::Type3] >= 0 ? getConstantName(PBTypes, holder.effects[PBEffects::Type3]) : nil)
    [types, $z_check_log.dup]
  end
  read
end
protean_types = lambda do |battler|
  types = [battler.type1, battler.type2].map { |type| getConstantName(PBTypes, type) }
  types.push(battler.effects[PBEffects::Type3] >= 0 ? getConstantName(PBTypes, battler.effects[PBEffects::Type3]) : nil)
end
results["PROTEAN_PLEDGE"] = {protean_pledge_cases}.map do |move, other|
  [move, [other, :TACKLE].map do |partnered|
    made = steady.call([:GRENINJA, :SNORLAX, :SNORLAX, :SNORLAX], level)
    holder, partner = made.battlers[0], made.battlers[2]
    holder.ability = ability.call(:PROTEAN)
    opening = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move)))
    closing = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, partnered)))
    opening.pp = -1
    closing.pp = -1
    made.choices[0] = [1, 0, opening, 1]
    made.choices[2] = [1, 0, closing, 1]
    fresh.call(made)
    before = protean_types.call(holder)
    holder.pbUseMove([1, -1, opening, 1], false)
    [partnered.to_s, before, protean_types.call(holder), partner.effects[PBEffects::FirstPledge], $z_check_log.dup]
  end]
end
results
""",
    """
speed_battle = battle.call(snorlax, level)
speed_of = lambda do |held, name, embargo|
  holder = speed_battle.battlers[0]
  holder.ability = held ? ability.call(held) : 0
  holder.item = name ? item.call(name) : 0
  holder.effects[PBEffects::Embargo] = embargo ? 5 : 0
  holder.pbSpeed
end
room_speed = lambda do |name|
  speed_battle.field.effects[PBEffects::MagicRoom] = 5
  speed = speed_of.call(nil, name, false)
  speed_battle.field.effects[PBEffects::MagicRoom] = 0
  speed
end
results["KLUTZ"] = {
  "items" => ZOfficialData::KLUTZ_ITEMS,
  "plain" => [speed_of.call(nil, nil, false), speed_of.call(:KLUTZ, nil, false)],
  "held" => ZOfficialData::KLUTZ_ITEMS.map do |name|
    [speed_of.call(:KLUTZ, name.to_sym, false), speed_of.call(nil, name.to_sym, false),
     speed_of.call(:KLUTZ, name.to_sym, true)]
  end,
  "ironball" => [speed_of.call(:KLUTZ, :IRONBALL, false), speed_of.call(nil, :IRONBALL, false),
                 speed_of.call(nil, :IRONBALL, true), room_speed.call(:IRONBALL)]
}
status_speed = lambda do |held, status|
  holder = speed_battle.battlers[0]
  holder.status = getConst(PBStatuses, status)
  speed = speed_of.call(held, nil, false)
  holder.status = 0
  holder.ability = 0
  speed
end
results["PARALYSIS"] = {
  "plain" => speed_of.call(nil, nil, false),
  "paralysed" => status_speed.call(nil, :PARALYSIS),
  "QUICKFEET" => [status_speed.call(:QUICKFEET, :PARALYSIS), status_speed.call(:QUICKFEET, :BURN)]
}
confusion_battle = battle.call(snorlax, level)
def confusion_battle.rand(x)
  $z_check_odds.push(x)
  $z_check_roll % x
end
confused = confusion_battle.battlers[0]
$z_check_odds = []
hurt = (0...{confusion_rolls}).select do |roll|
  $z_check_roll = roll
  fresh.call(confusion_battle)
  confused.effects[PBEffects::Confusion] = 3
  cast.call(confusion_battle, 0, :SPLASH, -1)
  confused.hp < confused.totalhp
end
results["CONFUSION"] = [hurt, $z_check_odds.uniq]
uproar = lambda do |held, read|
  made = steady.call(snorlax, level)
  sleeper = made.battlers[1]
  sleeper.ability = held ? ability.call(held) : 0
  sleeper.status = PBStatuses::SLEEP
  sleeper.statusCount = 3
  made.battlers[0].effects[PBEffects::Uproar] = 3
  $z_check_log = []
  read == :turn ? sleeper.pbBeginTurn(nil) : made.pbEndOfRoundPhase
  [sleeper.status, $z_check_log.dup]
end
results["UPROAR"] = [:SOUNDPROOF, nil].map do |held|
  made = steady.call(snorlax, level)
  made.battlers[1].ability = held ? ability.call(held) : 0
  fresh.call(made)
  use.call(made, 0, :GROWL, 1)
  [uproar.call(held, :turn), uproar.call(held, :round), made.battlers[1].stages[PBStats::ATTACK]]
end
burned = lambda do |held|
  made = steady.call(snorlax, level)
  holder = made.battlers[1]
  holder.ability = held ? ability.call(held) : 0
  holder.status = PBStatuses::BURN
  holder.statusCount = 0
  $z_check_log = []
  [made, holder]
end
raised = lambda do |block|
  begin
    block.call
    nil
  rescue StandardError => error
    error.class.to_s
  end
end
results["WATERBUBBLE_CURE"] = [:WATERBUBBLE, nil].map do |held|
  read = {}
  made, holder = burned.call(held)
  holder.pbAbilityCureCheck
  read["cure_check"] = [holder.status, $z_check_log.dup]
  made, holder = burned.call(held)
  use.call(made, 1, :TACKLE, 0)
  read["own_tackle"] = [holder.status, lost.call(made, 0), $z_check_log.dup]
  after_hit = lambda do |own|
    made, holder = burned.call(held)
    turneffects = []
    turneffects[PBEffects::TotalDamage] = 10
    tackle = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, :TACKLE)))
    error = raised.call(lambda do
      if own
        holder.z_abilities_after_hit(holder, made.battlers[0], tackle, turneffects)
      else
        holder.pbEffectsAfterHit(holder, made.battlers[0], tackle, turneffects)
      end
    end)
    [error, holder.status]
  end
  read["after_hit"] = after_hit.call(false)
  read["z_after_hit"] = after_hit.call(true)
  [nil, :MOLDBREAKER].each do |breaker|
    made = battle.call(snorlax, level)
    def made.pbRandom(x)
      0
    end
    made.battlers[0].ability = breaker ? ability.call(breaker) : 0
    made.battlers[1].ability = held ? ability.call(held) : 0
    $z_check_log = []
    use.call(made, 0, :EMBER, 1)
    read[breaker ? "breaker_ember" : "ember"] = [made.battlers[1].status, lost.call(made, 1), $z_check_log.dup]
  end
  read
end
results["burn"] = PBStatuses::BURN
results["sleep"] = PBStatuses::SLEEP
results
""",
    """
asleep = lambda do |held, roll, rest|
  made = battle.call(snorlax, level)
  made.instance_variable_set(:@z_check_roll, roll)
  def made.pbRandom(x)
    @z_check_roll % x
  end
  sleeper = made.battlers[0]
  sleeper.ability = held ? ability.call(held) : 0
  if rest
    sleeper.hp = sleeper.totalhp / 2
    cast.call(made, 0, :REST, -1)
  else
    sleeper.pbSleep
  end
  count = sleeper.statusCount
  tries = 0
  while sleeper.status == PBStatuses::SLEEP && tries < {sleep_tries}
    tries += 1
    cast.call(made, 0, :SPLASH, -1)
  end
  [count, tries]
end
results["EARLYBIRD"] = [:EARLYBIRD, nil].map do |held|
  [(0...{sleep_rolls}).map { |roll| asleep.call(held, roll, false) }, asleep.call(held, 0, true)]
end
veil = lambda do |holder|
  setup = lambda do
    made = steady.call([:SNORLAX, :CHIKORITA, :SNORLAX, :CHIKORITA], level)
    made.battlers[holder].ability = ability.call(:FLOWERVEIL) if holder
    made
  end
  read = {}
  made = setup.call
  target = made.battlers[1]
  target.hp = target.totalhp / 2
  cast.call(made, 1, :REST, -1)
  read["rest"] = target.status
  [:TOXICORB, :FLAMEORB].each do |name|
    made = setup.call
    made.battlers[1].item = item.call(name)
    made.pbEndOfRoundPhase
    read[name.to_s] = made.battlers[1].status
  end
  made = setup.call
  target = made.battlers[1]
  [["foe", 0], ["ally", 3]].each do |key, index|
    read[key] = [:pbCanSleep?, :pbCanPoison?, :pbCanBurn?].map { |check| target.send(check, made.battlers[index], false) }
  end
  read
end
results["FLOWERVEIL_OWN"] = [1, 3, nil].map { |holder| veil.call(holder) }
results["INFILTRATOR"] = [:INFILTRATOR, nil].map do |held|
  [3, 0].map do |index|
    [true, false].map do |guarded|
      made = steady.call(snorlax, level)
      attacker = made.battlers[index]
      attacker.ability = held ? ability.call(held) : 0
      target = made.battlers[1]
      target.pbOwnSide.effects[PBEffects::Safeguard] = guarded ? 5 : 0
      target.pbOwnSide.effects[PBEffects::Mist] = guarded ? 5 : 0
      [:pbCanSleep?, :pbCanPoison?, :pbCanBurn?, :pbCanParalyze?, :pbCanFreeze?, :pbCanConfuse?].map do |check|
        target.send(check, attacker, false)
      end.push(target.pbCanReduceStatStage?(PBStats::ATTACK, attacker, false))
    end
  end.push([3, 0].map do |index|
    made = steady.call(snorlax, level)
    attacker = made.battlers[index]
    attacker.ability = held ? ability.call(held) : 0
    target = made.battlers[1]
    target.effects[PBEffects::Substitute] = 1
    spore = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, :SPORE)))
    target.pbCanSleep?(attacker, false, spore)
  end)
end
results["SOUNDPROOF_SLEEP"] = [:SOUNDPROOF, nil].map do |held|
  made = steady.call(snorlax, level)
  holder = made.battlers[1]
  holder.ability = held ? ability.call(held) : 0
  read = [holder.pbCanSleep?(made.battlers[0], false)]
  made.battlers[0].effects[PBEffects::Uproar] = 3
  read.push(holder.pbCanSleep?(made.battlers[0], false), holder.pbCanSleepYawn?)
  holder.hp = holder.totalhp / 2
  cast.call(made, 1, :REST, -1)
  read.push(holder.status)
end
synced = lambda do |name, guard|
  made = steady.call(snorlax, level)
  holder = made.battlers[1]
  holder.ability = ability.call(:SYNCHRONIZE)
  foe = made.battlers[0]
  foe.pbOwnSide.effects[PBEffects::Safeguard] = 5 if guard == :SAFEGUARD
  made.field.effects[PBEffects::MistyTerrain] = 5 if guard == :MISTYTERRAIN
  foe.ability = ability.call(:WATERBUBBLE) if guard == :WATERBUBBLE
  $z_check_log = []
  holder.pbPoison(foe) if name == :POISON
  holder.pbBurn(foe) if name == :BURN
  holder.pbParalyze(foe) if name == :PARALYSIS
  [holder.status, foe.status, $z_check_log.dup]
end
results["SYNCHRONIZE"] = [nil, :SAFEGUARD, :MISTYTERRAIN, :WATERBUBBLE].map do |guard|
  [:POISON, :BURN, :PARALYSIS].map { |name| synced.call(name, guard) }
end
results["status_ids"] = {"SLEEP" => PBStatuses::SLEEP, "POISON" => PBStatuses::POISON,
                       "BURN" => PBStatuses::BURN, "PARALYSIS" => PBStatuses::PARALYSIS,
                       "FROZEN" => PBStatuses::FROZEN}
results
""",
    """
rolled = lambda do |species, levels|
  made = battle.call(species, levels)
  def made.rand(x)
    $z_check_odds.push(x)
    $z_check_roll % x
  end
  $z_check_roll = 0
  made
end
$z_check_odds = []
results["WEATHER_HEALS"] = [[:RAINDISH, :RAINDANCE], [:DRYSKIN, :RAINDANCE], [:ICEBODY, :HAIL]].map do |name, weather|
  [0, 5].map do |blocked|
    made = battle.call(snorlax, level)
    holder = made.battlers[1]
    holder.ability = ability.call(name)
    holder.hp = holder.totalhp / 2
    holder.effects[PBEffects::HealBlock] = blocked
    made.weather = getConst(PBWeather, weather)
    made.weatherduration = 5
    $z_check_log = []
    made.pbEndOfRoundPhase
    [holder.hp - holder.totalhp / 2, $z_check_log.dup]
  end
end
results["HEATPROOF"] = [:HEATPROOF, nil].map do |held|
  {burn_hps}.map do |total|
    made = battle.call(snorlax, level)
    holder = made.battlers[1]
    holder.ability = held ? ability.call(held) : 0
    holder.instance_variable_set(:@totalhp, total)
    holder.hp = total
    holder.status = PBStatuses::BURN
    made.pbEndOfRoundPhase
    total - holder.hp
  end
end
results["LIQUIDOOZE"] = [[nil, nil], [nil, :BIGROOT], [:MAGICGUARD, nil], [:MAGICGUARD, :BIGROOT]].map do |guard, held|
  made = battle.call(snorlax, level)
  holder = made.battlers[1]
  holder.ability = ability.call(:LIQUIDOOZE)
  recipient = made.battlers[0]
  recipient.ability = guard ? ability.call(guard) : 0
  recipient.item = held ? item.call(held) : 0
  holder.effects[PBEffects::LeechSeed] = 0
  $z_check_log = []
  made.pbEndOfRoundPhase
  [lost.call(made, 1), lost.call(made, 0), $z_check_log.dup]
end
results["MULTITYPE"] = [[:ARCEUS, nil], [:ARCEUS, :MULTITYPE], [:SNORLAX, :MULTITYPE], [:SNORLAX, nil]].map do |species, held|
  made = steady.call([species, :SNORLAX, :SNORLAX, :SNORLAX], level)
  holder = made.battlers[0]
  holder.ability = held ? ability.call(held) : 0
  plate = item.call(:FLAMEPLATE)
  read = [made.pbIsUnlosableItem(holder, plate), made.pbIsUnlosableItem(holder, item.call(:LEFTOVERS))]
  made.battlers[1].item = plate
  use.call(made, 0, :THIEF, 1)
  read.push(holder.item == plate)
  holder.item = 0
  made.battlers[1].item = plate
  made.battlers[1].hp = made.battlers[1].totalhp
  use.call(made, 0, :KNOCKOFF, 1)
  read.push(made.battlers[1].item == plate)
end
picked = lambda do |owners, earlier, roll|
  made = rolled.call(snorlax, level)
  $z_check_roll = roll
  holder = made.battlers[0]
  owners.each_with_index do |index, order|
    made.battlers[index].item = item.call([:ORANBERRY, :SITRUSBERRY][order])
    made.battlers[index].pbConsumeItem
  end
  made.pbEndOfRoundPhase if earlier
  holder.ability = ability.call(:PICKUP)
  $z_check_log = []
  made.pbEndOfRoundPhase
  [holder.item, $z_check_log.dup]
end
results["PICKUP"] = {
  "round" => picked.call([1], false, 0),
  "earlier" => picked.call([1], true, 0),
  "rolls" => [0, 1].map { |roll| picked.call([1, 2], false, roll) },
  "items" => [item.call(:ORANBERRY), item.call(:SITRUSBERRY)]
}
$z_check_odds = []
shed = rolled.call(snorlax, level)
shedder = shed.battlers[1]
shedder.ability = ability.call(:SHEDSKIN)
results["SHEDSKIN"] = [(0...{shed_rolls}).select do |roll|
  $z_check_roll = roll
  shedder.hp = shedder.totalhp
  shedder.status = PBStatuses::POISON
  shedder.statusCount = 0
  shed.pbEndOfRoundPhase
  shedder.status == 0
end, $z_check_odds.uniq]
tries = lambda do |setup, steps|
  made = battle.call(snorlax, level)
  holder = made.battlers[0]
  holder.ability = ability.call(:TRUANT)
  setup.call(holder)
  steps.map do |step|
    $z_check_log = []
    case step
    when :round then made.pbEndOfRoundPhase
    when :called then use.call(made, 0, :SPLASH, -1)
    when :recharge
      holder.effects[PBEffects::HyperBeam] = 2
      holder.currentMove = getConst(PBMoves, :HYPERBEAM)
    when :recharged then holder.effects[PBEffects::HyperBeam] = 0
    when :doze
      holder.status = PBStatuses::SLEEP
      holder.statusCount = 1
    else cast.call(made, 0, :SPLASH, -1)
    end
    [step.to_s, $z_check_log.any? { |line| line.include?("vagueando") }, holder.effects[PBEffects::Truant],
     holder.status, holder.statusCount]
  end
end
awake = lambda { |holder| nil }
asleep = lambda do |holder|
  holder.status = PBStatuses::SLEEP
  holder.statusCount = 3
end
results["TRUANT"] = {
  "awake" => tries.call(awake, [:try, :try, :round, :round, :try, :try, :try]),
  "asleep" => tries.call(asleep, [:try, :round, :try, :round, :try, :try, :try]),
  "recharge" => tries.call(awake, [:try, :recharge, :try, :recharged, :try, :try]),
  "called" => tries.call(awake, [:try, :called, :called, :try, :try]),
  "woken" => tries.call(awake, [:try, :doze, :try, :try])
}
frozen = lambda do |move, roll, setup|
  made = battle.call(snorlax, level)
  def made.rand(x)
    $z_check_odds.push(x)
    $z_check_roll % x
  end
  holder = made.battlers[0]
  setup.call(holder) if setup
  holder.status = PBStatuses::FROZEN
  $z_check_roll = roll
  $z_check_log = []
  cast.call(made, 0, move, 1)
  [holder.status, $z_check_log.any? { |line| line.include?("está congelado") },
   $z_check_log.any? { |line| line.include?("se descongeló") }, $z_check_log.any? { |line| line.include?("ha usado") },
   holder.effects[PBEffects::Truant], $z_check_log.any? { |line| line.include?("vagueando") }]
end
fire = lambda do |holder|
  holder.type1 = getConst(PBTypes, :FIRE)
  holder.type2 = getConst(PBTypes, :FIRE)
end
loafing = lambda do |holder|
  holder.ability = ability.call(:TRUANT)
  holder.effects[PBEffects::Truant] = true
end
$z_check_odds = []
rolls = (0...{thaw_sides}).map { |roll| frozen.call(:SPLASH, roll, nil) }
odds = $z_check_odds.uniq
$z_check_odds = []
defrosted = ZOfficialData::DEFROST_MOVES.reject { |name| name == "BURNUP" }.map { |name| [name, frozen.call(name.to_sym, {thaw_sides} - 1, nil)] }
defrost_odds = $z_check_odds.uniq
round = battle.call(snorlax, level)
round.battlers[0].status = PBStatuses::FROZEN
round.pbEndOfRoundPhase
halved = steady.call(snorlax, level)
plain_damage = damage.call(halved, 0, :PSYCHIC, 1)
halved.battlers[0].status = PBStatuses::FROZEN
frozen_damage = damage.call(halved, 0, :PSYCHIC, 1)
thawing = ZOfficialData::MOVES.map { |row| row[0] }.select do |name|
  PokeBattle_Move.pbFromPBMove(halved, PBMove.new(getConst(PBMoves, name))).canThawUser?
end
results["FREEZE"] = {
  "rolls" => rolls,
  "odds" => odds,
  "defrost" => defrosted,
  "defrost_odds" => defrost_odds,
  "burnup" => [frozen.call(:BURNUP, {thaw_sides} - 1, nil), frozen.call(:BURNUP, {thaw_sides} - 1, fire)],
  "round" => [round.battlers[0].status, round.battlers[0].hp, round.battlers[0].totalhp],
  "damage" => [frozen_damage, plain_damage],
  "truant" => [frozen.call(:SPLASH, {thaw_sides} - 1, loafing), frozen.call(:SPLASH, 0, loafing)],
  "thawing" => thawing
}
results
""",
    """
round_lost = lambda do |setup, weather, duration|
  made = battle.call(snorlax, level)
  holder = made.battlers[1]
  setup.call(made, holder)
  made.weather = weather ? getConst(PBWeather, weather) : 0
  made.weatherduration = duration
  $z_check_log = []
  made.pbEndOfRoundPhase
  [holder.totalhp - holder.hp, holder.isFainted?, $z_check_log.count { |line| line.include?("granizo golpea") },
   made.weather, lost.call(made, 3)]
end
sized = lambda do |total|
  lambda do |made, holder|
    holder.instance_variable_set(:@totalhp, total)
    holder.hp = total
  end
end
plain = lambda { |made, holder| nil }
typed = lambda do |type|
  lambda do |made, holder|
    holder.type1 = getConst(PBTypes, type)
    holder.type2 = getConst(PBTypes, type)
  end
end
gifted = lambda { |name| lambda { |made, holder| holder.ability = ability.call(name) } }
charging = lambda { |move| lambda { |made, holder| holder.effects[PBEffects::TwoTurnAttack] = getConst(PBMoves, move) } }
sheltered = [["ICE", typed.call(:ICE)], ["ICEBODY", gifted.call(:ICEBODY)], ["SNOWCLOAK", gifted.call(:SNOWCLOAK)],
             ["OVERCOAT", gifted.call(:OVERCOAT)], ["MAGICGUARD", gifted.call(:MAGICGUARD)],
             ["PODERGELIDO", gifted.call(:PODERGELIDO)],
             ["DIG", charging.call(:DIG)], ["DIVE", charging.call(:DIVE)],
             ["CLOUDNINE", lambda { |made, holder| made.battlers[0].ability = ability.call(:CLOUDNINE) }]]
falling = lambda do |made, holder|
  holder.hp = 1
  made.battlers[3].status = PBStatuses::POISON
  made.battlers[3].type1 = getConst(PBTypes, :ICE)
  made.battlers[3].type2 = getConst(PBTypes, :ICE)
end
results["HAIL"] = {
  "sizes" => {round_hps}.map { |total| round_lost.call(sized.call(total), :HAIL, 5) },
  "sheltered" => sheltered.map { |label, setup| [label, round_lost.call(setup, :HAIL, 5)] },
  "exposed" => [["FLY", round_lost.call(charging.call(:FLY), :HAIL, 5)]],
  "last" => round_lost.call(plain, :HAIL, 1),
  "falling" => round_lost.call(falling, :HAIL, 5),
  "hail_id" => getConst(PBWeather, :HAIL)
}
made = steady.call(snorlax, strong)
target = made.battlers[1]
target.type1 = getConst(PBTypes, :ICE)
target.type2 = getConst(PBTypes, :ICE)
calm = damage.call(made, 0, :BODYSLAM, 1)
made.weather = getConst(PBWeather, :HAIL)
hailed = damage.call(made, 0, :BODYSLAM, 1)
def target.pbHasType?(type)
  z_abilities_has_type(type)
end
own = damage.call(made, 0, :BODYSLAM, 1)
results["HAIL_DEFENSE"] = [calm, hailed, own]
poisoned = lambda do |total, foe, toxic, half|
  lambda do |made, holder|
    sized.call(total).call(made, holder)
    holder.hp = total / 2 if half
    holder.status = PBStatuses::POISON
    holder.statusCount = toxic ? 1 : 0
    holder.effects[PBEffects::Toxic] = toxic - 1 if toxic
    made.battlers[0].ability = ability.call(foe) if foe
  end
end
toxic_lost = lambda do |foe|
  {round_hps}.map do |total|
    {toxic_rounds}.map { |count| round_lost.call(poisoned.call(total, foe, count, false), nil, 0)[0] }
  end
end
results["POISON"] = {
  "plain" => {round_hps}.map { |total| round_lost.call(poisoned.call(total, nil, false, false), nil, 0)[0] },
  "alquimia" => {round_hps}.map { |total| round_lost.call(poisoned.call(total, :ALQUIMIAVIL, false, false), nil, 0)[0] },
  "toxic" => toxic_lost.call(nil),
  "alquimia_toxic" => toxic_lost.call(:ALQUIMIAVIL),
  "guard" => round_lost.call(lambda do |made, holder|
    poisoned.call(300, nil, false, false).call(made, holder)
    holder.ability = ability.call(:MAGICGUARD)
  end, nil, 0)[0],
  "heal" => round_lost.call(lambda do |made, holder|
    poisoned.call(300, nil, false, true).call(made, holder)
    holder.ability = ability.call(:POISONHEAL)
  end, nil, 0)[0]
}
results
""",
    """
results["move_status_ids"] = {"PARALYSIS" => PBStatuses::PARALYSIS, "BURN" => PBStatuses::BURN,
                              "FROZEN" => PBStatuses::FROZEN}
$z_check_odds = []
rolled = lambda do |rolls|
  made = battle.call(snorlax, level)
  made.instance_variable_set(:@z_check_rolls, rolls)
  def made.rand(x)
    $z_check_odds.push(x)
    return x - 1 unless x == {hundred}
    @z_check_rolls.empty? ? x - 1 : @z_check_rolls.shift
  end
  made
end
user_gift = lambda { |name| lambda { |made| made.battlers[0].ability = ability.call(name) } }
target_gift = lambda { |name| lambda { |made| made.battlers[1].ability = ability.call(name) } }
fang = lambda do |move, rolls, setup|
  made = rolled.call(rolls)
  setup.call(made) if setup
  $z_check_odds = []
  use.call(made, 0, move, 1)
  target = made.battlers[1]
  [target.status, target.effects[PBEffects::Flinch], $z_check_odds.uniq.sort]
end
results["FANGS"] = {fangs}.map do |move|
  chance = PBMoveData.new(getConst(PBMoves, move)).addlEffect
  doubled = chance * 2
  [move.to_s, chance, {
    "both" => fang.call(move, [chance - 1, chance - 1], nil),
    "status" => fang.call(move, [chance - 1, chance], nil),
    "flinch" => fang.call(move, [chance, chance - 1], nil),
    "neither" => fang.call(move, [chance, chance], nil),
    "serene_both" => fang.call(move, [doubled - 1, doubled - 1], user_gift.call(:SERENEGRACE)),
    "serene_neither" => fang.call(move, [doubled, doubled], user_gift.call(:SERENEGRACE)),
    "shield_dust" => fang.call(move, [0, 0], target_gift.call(:SHIELDDUST)),
    "sheer_force" => fang.call(move, [0, 0], user_gift.call(:SHEERFORCE))
  }]
end
shackle = lambda do |setup|
  made = rolled.call([])
  made.battlers[1].type1 = getConst(PBTypes, :PSYCHIC)
  made.battlers[1].type2 = getConst(PBTypes, :PSYCHIC)
  setup.call(made) if setup
  $z_check_log = []
  use.call(made, 0, :{spirit_shackle}, 1)
  target = made.battlers[1]
  [target.effects[PBEffects::MeanLook], target.hp < target.totalhp || target.effects[PBEffects::Substitute] > 0,
   $z_check_log.any? { |line| line.include?("no pudo escapar") }]
end
results["SPIRIT_SHACKLE"] = {
  "data" => [format("%03X", PBMoveData.new(getConst(PBMoves, :{spirit_shackle})).function),
             PBMoveData.new(getConst(PBMoves, :{spirit_shackle})).addlEffect],
  "plain" => shackle.call(nil),
  "sheer_force" => shackle.call(user_gift.call(:SHEERFORCE)),
  "shield_dust" => shackle.call(target_gift.call(:SHIELDDUST)),
  "ghost" => shackle.call(lambda do |made|
    made.battlers[1].type1 = getConst(PBTypes, :GHOST)
    made.battlers[1].type2 = getConst(PBTypes, :GHOST)
  end),
  "substitute" => shackle.call(lambda { |made| made.battlers[1].effects[PBEffects::Substitute] = made.battlers[1].totalhp }),
  "trapped" => shackle.call(lambda { |made| made.battlers[1].effects[PBEffects::MeanLook] = 3 })
}
puff = lambda do |target, low, setup|
  made = rolled.call([0])
  holder = made.battlers[target]
  holder.hp = low ? 1 : holder.totalhp
  setup.call(made) if setup
  $z_check_log = []
  cast.call(made, 0, :{pollen_puff}, target)
  [holder.hp, holder.totalhp, $z_check_log.any? { |line| line.include?("No afecta") },
   $z_check_log.any? { |line| line.include?("Anticura") }, $z_check_log.any? { |line| line.include?("ha usado") }]
end
user_blocked = lambda { |made| made.battlers[0].effects[PBEffects::HealBlock] = 5 }
results["POLLEN_PUFF"] = {
  "data" => format("%03X", PBMoveData.new(getConst(PBMoves, :{pollen_puff})).function),
  "ally" => puff.call(2, true, nil),
  "ally_full" => puff.call(2, false, nil),
  "ally_blocked" => puff.call(2, true, lambda { |made| made.battlers[2].effects[PBEffects::HealBlock] = 5 }),
  "user_blocked" => puff.call(2, true, user_blocked),
  "foe" => puff.call(1, false, nil),
  "foe_user_blocked" => puff.call(1, false, user_blocked)
}
weathered = lambda do |move, weather|
  made = battle.call(snorlax, level)
  made.weather = getConst(PBWeather, weather) if weather
  chosen = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move)))
  chosen.pbModifyBaseAccuracy(chosen.accuracy, made.battlers[0], made.battlers[1])
end
flying = lambda do |move, charging|
  made = rolled.call([0, 0])
  target = made.battlers[1]
  target.effects[PBEffects::TwoTurnAttack] = getConst(PBMoves, charging)
  cast.call(made, 0, move, 1)
  target.hp < target.totalhp
end
results["NUZZLE"] = [:NUZZLE, :THUNDER].map do |move|
  [move.to_s, format("%03X", PBMoveData.new(getConst(PBMoves, move)).function),
   [nil, :RAINDANCE, :SUNNYDAY].map { |weather| weathered.call(move, weather) },
   [:FLY, :BOUNCE].map { |charging| flying.call(move, charging) }]
end
results["MINIMIZE"] = {minimize_cases}.map do |move|
  made = steady.call(snorlax, strong)
  made.battlers[1].type1 = made.battlers[1].type2 = getConst(PBTypes, :PSYCHIC)
  plain = damage.call(made, 0, move, 1)
  chosen = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move)))
  chosen.instance_variable_set(:@basedamage, chosen.basedamage * 2)
  doubled = chosen.pbCalcDamage(made.battlers[0], made.battlers[1])
  made.battlers[1].effects[PBEffects::Minimize] = true
  minimized = damage.call(made, 0, move, 1)
  chosen = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move)))
  made.battlers[0].stages[PBStats::ACCURACY] = -6
  [move.to_s, plain, minimized, chosen.tramplesMinimize?(1), chosen.tramplesMinimize?(2),
   chosen.pbAccuracyCheck(made.battlers[0], made.battlers[1]), doubled]
end
probe = steady.call(snorlax, level)
results["TRAMPLING"] = ZOfficialData::MOVES.map { |row| row[0] }.select do |name|
  chosen = PokeBattle_Move.pbFromPBMove(probe, PBMove.new(getConst(PBMoves, name)))
  chosen.tramplesMinimize?(1) && chosen.tramplesMinimize?(2)
end
results["THAW"] = ZOfficialData::THAWS_TARGET_MOVES.map { |name| name }.push({thaw_controls}).map do |name|
  made = steady.call(snorlax, level)
  target = made.battlers[1]
  target.status = PBStatuses::FROZEN
  use.call(made, 0, name.to_sym, 1)
  [name, target.status, target.hp < target.totalhp]
end
results
""",
    """
results["move_poison_id"] = PBStatuses::POISON
fixed = lambda do |species, levels, roll|
  made = battle.call(species, levels)
  made.instance_variable_set(:@z_check_roll, roll)
  def made.pbRandom(x)
    [@z_check_roll, x - 1].min
  end
  made
end
typed = lambda { |battler, type| battler.type1 = battler.type2 = getConst(PBTypes, type) }
void = lambda do |user, setup|
  made = fixed.call([user, :SNORLAX, :SNORLAX, :SNORLAX], level, 0)
  setup.call(made) if setup
  $z_check_log = []
  use.call(made, 0, :DARKVOID, 1)
  asleep = made.battlers.map { |battler| battler.status == PBStatuses::SLEEP }
  [asleep[1], asleep[0], $z_check_log.include?("¡Pero falló!"), asleep[2], asleep[3]]
end
results["DARK_VOID"] = {
  "snorlax" => void.call(:SNORLAX, nil),
  "darkrai" => void.call(:DARKRAI, nil),
  "mega_darkrai" => void.call(:DARKRAI, lambda { |made| made.battlers[0].form = 1 }),
  "bounced" => void.call(:DARKRAI, lambda { |made| made.battlers[1].ability = ability.call(:MAGICBOUNCE) })
}
spread_bounced = ZOfficialData::MOVES.map { |row| getConst(PBMoves, row[0].to_sym) }.select do |id|
  data = PBMoveData.new(id)
  data.target == PBTargets::AllOpposing && (data.flags & 0x04) != 0
end
bounce = lambda do |move, setup|
  made = steady.call([:DARKRAI, :SNORLAX, :SNORLAX, :SNORLAX], level)
  setup.call(made)
  $z_check_pairs = []
  user = made.battlers[0]
  def user.pbProcessMoveAgainstTarget(thismove, mover, target, *rest)
    $z_check_pairs.push([mover.index, target.index])
    super
  end
  cast.call(made, 0, getConstantName(PBMoves, move).to_sym, 1)
  [$z_check_pairs.dup, $z_check_log.select { |line| line.include?("ha devuelto") }.size,
   made.battlers.map { |battler| battler.lastMoveUsed == move }]
end
holding = lambda do |pairs|
  lambda do |made|
    pairs.each { |index, held| made.battlers[index].ability = ability.call(held) }
  end
end
bounce_cases = {
  "none" => holding.call([]),
  "first" => holding.call([[1, :MAGICBOUNCE]]),
  "second" => holding.call([[3, :MAGICBOUNCE]]),
  "both" => holding.call([[1, :MAGICBOUNCE], [3, :MAGICBOUNCE]]),
  "coat" => lambda { |made| made.battlers[1].effects[PBEffects::MagicCoat] = true },
  "breaker" => holding.call([[0, :MOLDBREAKER], [1, :MAGICBOUNCE]]),
  "breaker_coat" => lambda { |made|
    made.battlers[0].ability = ability.call(:MOLDBREAKER)
    made.battlers[1].effects[PBEffects::MagicCoat] = true
  },
  "sender_ally" => holding.call([[1, :MAGICBOUNCE], [2, :MAGICBOUNCE]]),
  "sender_ally_coat" => lambda { |made|
    made.battlers[1].ability = ability.call(:MAGICBOUNCE)
    made.battlers[2].effects[PBEffects::MagicCoat] = true
  },
  "fainted_foe" => lambda { |made|
    made.battlers[1].hp = 0
    made.battlers[3].ability = ability.call(:MAGICBOUNCE)
  },
  "fainted_ally" => lambda { |made|
    made.battlers[2].hp = 0
    made.battlers[1].ability = ability.call(:MAGICBOUNCE)
  },
  "soundproof" => holding.call([[1, :MAGICBOUNCE], [2, :SOUNDPROOF]]),
  "coat_second" => lambda { |made|
    made.battlers[1].ability = ability.call(:MAGICBOUNCE)
    made.battlers[3].effects[PBEffects::MagicCoat] = true
  }
}
results["SPREAD_BOUNCE"] = spread_bounced.map do |move|
  chosen = PokeBattle_Move.pbFromPBMove(steady.call(snorlax, level), PBMove.new(move))
  [getConstantName(PBMoves, move), chosen.isSoundBased?,
   bounce_cases.keys.sort.map { |name| [name, bounce.call(move, bounce_cases[name])] }]
end
relic = lambda do |setup|
  made = steady.call([:MELOETTA, :SNORLAX, :SNORLAX, :SNORLAX], level)
  first, second = made.battlers[1], made.battlers[3]
  [:defense, :spdef, :speed].each { |stat| second.send("#{stat}=", first.send(stat)) }
  second.instance_variable_set(:@totalhp, first.totalhp)
  second.hp = first.totalhp
  setup.call(made) if setup
  $z_check_log = []
  use.call(made, 0, :RELICSONG, 1)
  changes = $z_check_log.select { |line| line.include?("se ha transformado") }.size
  [made.battlers[0].form, changes, lost.call(made, 1), lost.call(made, 3)]
end
results["RELIC_SONG"] = {
  "both" => relic.call(nil),
  "one" => relic.call(lambda { |made| made.battlers[3].hp = 0 }),
  "sheer_force" => relic.call(lambda { |made| made.battlers[0].ability = ability.call(:SHEERFORCE) })
}
corrode = lambda do |move, corrosion, setup|
  made = fixed.call(snorlax, level, 0)
  made.battlers[0].ability = ability.call(:CORROSION) if corrosion
  target = made.battlers[1]
  setup.call(made, target)
  use.call(made, 0, move, 1)
  target.status == PBStatuses::POISON
end
steel = lambda { |made, target| typed.call(target, :STEEL) }
corrosion_cases = {
  "steel" => steel,
  "poison" => lambda { |made, target| typed.call(target, :POISON) },
  "safeguard" => lambda { |made, target| target.pbOwnSide.effects[PBEffects::Safeguard] = 5 },
  "misty" => lambda { |made, target| made.field.effects[PBEffects::MistyTerrain] = 5 },
  "immunity" => lambda { |made, target| target.ability = ability.call(:IMMUNITY) },
  "comatose" => lambda { |made, target| target.ability = ability.call(:COMATOSE) },
  "substitute" => lambda { |made, target| target.effects[PBEffects::Substitute] = target.totalhp }
}
results["CORROSION"] = [:TOXIC, :POISONPOWDER, :TWINEEDLE].map do |move|
  cases = {}
  corrosion_cases.each { |name, setup| cases[name] = corrode.call(move, true, setup) }
  cases["steel_without"] = corrode.call(move, false, steel)
  [move.to_s, format("%03X", PBMoveData.new(getConst(PBMoves, move)).function), cases]
end
made = fixed.call(snorlax, level, 0)
$z_check_log = []
use.call(made, 0, :VCREATE, 1)
results["V_CREATE"] = [lost.call(made, 2), lost.call(made, 1), stages.call(made.battlers[0])]
ohko = lambda do |move, roll, setup|
  made = fixed.call(snorlax, level, roll)
  setup.call(made) if setup
  $z_check_log = []
  chosen = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move)))
  [chosen.pbAccuracyCheck(made.battlers[0], made.battlers[1]), $z_check_log.size]
end
user_ice = lambda { |made| typed.call(made.battlers[0], :ICE) }
guarded = lambda { |index| lambda { |made| made.battlers[index].ability = ability.call(:NOGUARD) } }
results["OHKO"] = {ohko_moves}.map do |move|
  accuracy = PBMoveData.new(getConst(PBMoves, move)).accuracy
  cold = move == :SHEERCOLD
  low = cold ? {sheer_cold_accuracy} : accuracy
  cases = {
    "below" => ohko.call(move, low - 1, nil),
    "at" => ohko.call(move, low, nil),
    "ice_below" => ohko.call(move, accuracy - 1, user_ice),
    "ice_at" => ohko.call(move, accuracy, user_ice),
    "no_guard_user" => ohko.call(move, 99, guarded.call(0)),
    "no_guard_target" => ohko.call(move, 99, guarded.call(1)),
    "no_guard_higher" => ohko.call(move, 0, lambda { |made| guarded.call(0).call(made); made.battlers[1].level = 51 }),
    "no_guard_sturdy" => ohko.call(move, 0, lambda do |made|
      guarded.call(0).call(made)
      made.battlers[1].ability = ability.call(:STURDY)
    end),
    "ice_target" => ohko.call(move, 0, lambda { |made| typed.call(made.battlers[1], :ICE) }),
    "ice_target_no_guard" => ohko.call(move, 0, lambda do |made|
      guarded.call(0).call(made)
      typed.call(made.battlers[1], :ICE)
    end)
  }
  [move.to_s, accuracy, cases]
end
quaking = steady.call(snorlax, strong)
quake = lambda do |grassy, dig, technician|
  quaking.battlers[0].ability = technician ? ability.call(:TECHNICIAN) : 0
  quaking.field.effects[PBEffects::GrassyTerrain] = grassy ? 5 : 0
  quaking.battlers[1].effects[PBEffects::TwoTurnAttack] = dig ? getConst(PBMoves, :DIG) : 0
  damage.call(quaking, 0, :EARTHQUAKE, 1)
end
results["EARTHQUAKE"] = {
  "plain" => quake.call(false, false, false),
  "grassy" => quake.call(true, false, false),
  "dig" => quake.call(false, true, false),
  "dig_grassy" => quake.call(true, true, false),
  "grassy_technician" => quake.call(true, false, true)
}
gusting = steady.call(snorlax, level)
gusting.battlers[1].spdef = gusting.battlers[0].spatk
gust = lambda do |move, flight, technician|
  gusting.battlers[0].ability = technician ? ability.call(:TECHNICIAN) : 0
  gusting.battlers[1].effects[PBEffects::TwoTurnAttack] = flight ? getConst(PBMoves, flight) : 0
  damage.call(gusting, 0, move, 1)
end
results["GUST"] = [:GUST, :TWISTER].map do |move|
  [move.to_s, {
    "plain" => gust.call(move, nil, false),
    "fly" => gust.call(move, :FLY, false),
    "bounce" => gust.call(move, :BOUNCE, false),
    "technician" => gust.call(move, nil, true),
    "technician_fly" => gust.call(move, :FLY, true),
    "technician_bounce" => gust.call(move, :BOUNCE, true)
  }]
end
results
""",
    """
results["SEMI_DOUBLING"] = {semi_doubling_cases}.map do |move, species, state, held, speeds|
  made = steady.call([:SNORLAX, species.to_sym, :SNORLAX, :SNORLAX], level)
  user = made.battlers[0]
  target = made.battlers[1]
  user.item = item.call(held[0].to_sym)
  (held[1] == "FILTER" ? target : target.pbPartner).ability = ability.call(held[1].to_sym)
  user.speed = speeds[0]
  target.speed = speeds[1]
  made.battlers[2].speed = {semi_partner_speed}
  target.pbPartner.speed = {semi_partner_speed}
  made.field.effects[PBEffects::TrickRoom] = 5 if speeds[2]
  final = lambda do
    chosen = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move.to_sym)))
    chosen.pbOnStartUse(user)
    chosen.pbCalcDamage(user, target)
    chosen.instance_variable_get(:@z_final_modifier)
  end
  plain = final.call
  if state == "minimize"
    target.effects[PBEffects::Minimize] = true
  else
    target.effects[PBEffects::TwoTurnAttack] = getConst(PBMoves, state.to_sym)
  end
  [move, state, held[0], speeds, plain, final.call, [user.pbSpeed, target.pbSpeed, target.pbPartner.pbSpeed]]
end
results["FINAL_ITEMS"] = {final_item_cases}.map do |name, move, held, count|
  made = steady.call(snorlax, level)
  user = made.battlers[0]
  target = made.battlers[1]
  user.item = item.call(held[0].to_sym)
  user.ability = held[1] ? ability.call(held[1].to_sym) : 0
  target.ability = held[2] ? ability.call(held[2].to_sym) : 0
  user.effects[PBEffects::Metronome] = count
  chosen = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move.to_sym)))
  chosen.pbOnStartUse(user)
  chosen.pbCalcDamage(user, target)
  [name, held, count, chosen.instance_variable_get(:@z_final_modifier)]
end
weakening = steady.call(snorlax, strong)
weakening.battlers[0].attack = {power_attack}
weakening.battlers[0].spatk = {power_attack}
weakening.battlers[1].defense = {power_defense}
weakening.battlers[1].spdef = {power_defense}
weaken = lambda do |move, field, charging, power|
  weakening.field.effects[PBEffects.const_get(field)] = 5 if field
  weakening.battlers[1].effects[PBEffects::TwoTurnAttack] = charging ? getConst(PBMoves, charging) : 0
  chosen = PokeBattle_Move.pbFromPBMove(weakening, PBMove.new(getConst(PBMoves, move)))
  chosen.instance_variable_set(:@basedamage, power) if power
  dealt = chosen.pbCalcDamage(weakening.battlers[0], weakening.battlers[1])
  weakening.field.effects[PBEffects.const_get(field)] = 0 if field
  dealt
end
results["TERRAIN_WEAKENED"] = {weakened_cases}.map do |move, field, charging|
  base = PokeBattle_Move.pbFromPBMove(weakening, PBMove.new(getConst(PBMoves, move))).basedamage
  [move.to_s, base, {
    "plain" => weaken.call(move, nil, nil, nil),
    "terrain" => weaken.call(move, field, nil, nil),
    "charging" => weaken.call(move, nil, charging, nil),
    "charging_terrain" => weaken.call(move, field, charging, nil)
  }, (1..base).map { |power| weaken.call(move, nil, nil, power) }]
end
results
""",
    """
powering = steady.call(snorlax, level)
power_user = powering.battlers[0]
power_foe = powering.battlers[1]
power_user.attack = {power_attack}
power_user.spatk = {power_attack}
power_foe.defense = {power_defense}
power_foe.spdef = {power_defense}
power_held = ["MAGNET", "CHARGE"]
power_move = lambda do |move, power|
  made = PokeBattle_Move.pbFromPBMove(powering, PBMove.new(getConst(PBMoves, move.to_sym)))
  made.instance_variable_set(:@basedamage, power) if power
  made
end
power_fields = lambda do |setup|
  setup.reject { |effect| power_held.include?(effect) }.map { |effect| powering.field.effects[PBEffects.const_get(effect)] }
end
results["POWER_ROUNDING"] = {power_cases}.map do |name, move, power, setup|
  chosen = power_move.call(move, power)
  base = chosen.basedamage
  setup.each do |effect|
    case effect
    when "MAGNET" then power_user.item = item.call(:MAGNET)
    when "CHARGE" then power_user.effects[PBEffects::Charge] = 2
    else powering.field.effects[PBEffects.const_get(effect)] = 5
    end
  end
  before = [power_user.effects[PBEffects::Charge], power_fields.call(setup)]
  dealt = chosen.pbCalcDamage(power_user, power_foe)
  restored = [power_user.effects[PBEffects::Charge], power_fields.call(setup)] == before
  power_user.item = 0
  power_user.effects[PBEffects::Charge] = 0
  setup.each { |effect| powering.field.effects[PBEffects.const_get(effect)] = 0 unless power_held.include?(effect) }
  plain = (0..base * {power_span}).map { |points| points == 0 ? nil : power_move.call(move, points).pbCalcDamage(power_user, power_foe) }
  [name, base, dealt, restored, plain]
end
results
""",
    """
results["POWER_ITEMS"] = {power_item_cases}.map do |name, species, move, (own, held_item, foe, weather)|
  made = steady.call([species.to_sym, :SNORLAX, :SNORLAX, :SNORLAX], level)
  user = made.battlers[0]
  target = made.battlers[1]
  user.ability = own ? ability.call(own.to_sym) : 0
  user.item = held_item ? item.call(held_item.to_sym) : 0
  if foe == "CADUCO"
    target.status = getConst(PBStatuses, :CADUCO)
    target.hp = target.totalhp / 2
  else
    target.ability = foe ? ability.call(foe.to_sym) : 0
  end
  made.weather = weather ? getConst(PBWeather, weather.to_sym) : 0
  chosen = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move.to_sym)))
  chosen.extend(ZAbilities::MoveDamage)
  def chosen.pbBaseDamageMultiplier(damagemult, attacker, opponent)
    @z_check_chain = damagemult
    super
  end
  chosen.pbCalcDamage(user, target)
  [name, chosen.instance_variable_get(:@z_check_chain)]
end
results
""",
    """
statting = steady.call([:SNORLAX, :SNORLAX, :SNORLAX, :GEODUDE], level)
stat_user = statting.battlers[0]
stat_reset = lambda do
  statting.battlers.each do |battler|
    battler.ability = 0
    battler.status = 0
    battler.turncount = 1
    stage_names.each { |name| battler.stages[getConst(PBStats, name)] = 0 }
  end
  statting.weather = 0
  statting.field.effects[PBEffects::GrassyTerrain] = 0
end
stat_dealt = lambda do |move, target, varied, value, other|
  attack, defense = varied == "attack" ? [value, other] : [other, value]
  stat_user.attack = attack
  stat_user.spatk = attack
  statting.battlers[target].defense = defense
  statting.battlers[target].spdef = defense
  chosen = PokeBattle_Move.pbFromPBMove(statting, PBMove.new(getConst(PBMoves, move.to_sym)))
  chosen.instance_variable_set(:@basedamage, {stat_power})
  chosen.pbCalcDamage(stat_user, statting.battlers[target])
end
results["STAT_ROUNDING"] = {stat_cases}.map do |name, move, target, varied, stat, staged, stage, setup, other, wanted|
  stat_reset.call
  foe = statting.battlers[target]
  setup.each do |effect|
    case effect
    when "GUTS"
      stat_user.ability = ability.call(:GUTS)
      stat_user.status = PBStatuses::POISON
    when "HUSTLE" then stat_user.ability = ability.call(:HUSTLE)
    when "STAKEOUT"
      stat_user.ability = ability.call(:STAKEOUT)
      foe.turncount = 0
    when "GRASSPELT"
      foe.ability = ability.call(:GRASSPELT)
      statting.field.effects[PBEffects::GrassyTerrain] = 5
    when "SANDSTORM" then statting.weather = PBWeather::SANDSTORM
    end
  end
  (varied == "attack" ? stat_user : foe).stages[getConst(PBStats, staged.to_sym)] = stage
  dealt = stat_dealt.call(move, target, varied, stat, other)
  stat_reset.call
  plain = [wanted - 1, wanted, wanted + 1].map { |value| stat_dealt.call(move, target, varied, value, other) }
  [name, dealt, plain]
end
held_dealt = lambda do |move, power, varied, value, other|
  attack, defense = varied == "attack" ? [value, other] : [other, value]
  foe = statting.battlers[1]
  stat_user.attack = attack
  stat_user.spatk = attack
  foe.defense = defense
  foe.spdef = defense
  chosen = PokeBattle_Move.pbFromPBMove(statting, PBMove.new(getConst(PBMoves, move.to_sym)))
  chosen.instance_variable_set(:@basedamage, power)
  chosen.pbCalcDamage(stat_user, foe)
end
results["STAT_ABILITIES"] = {stat_held_cases}.map do |name, move, power, own, held, varied, stat, other, wanted|
  stat_reset.call
  stat_user.ability = ability.call(own.to_sym) if own
  statting.battlers[1].ability = ability.call(held.to_sym) if held
  dealt = held_dealt.call(move, power, varied, stat, other)
  stat_reset.call
  [name, dealt, held_dealt.call(move, power, varied, wanted, other)]
end
stat_reset.call
stat_user.ability = ability.call(:PARENTALBOND)
stat_user.effects[PBEffects::ParentalBond] = 1
results["STAT_BOND"] = held_dealt.call({bond_case})
stat_user.effects[PBEffects::ParentalBond] = 0
results["STAT_CONFUSION"] = [:FURCOAT, nil].map do |held|
  stat_reset.call
  stat_user.ability = ability.call(held) if held
  PokeBattle_Confusion.new(statting, nil).pbCalcDamage(stat_user, stat_user)
end
results["DAMAGE_STEPS"] = {damage_step_cases}.map do |name, move, power, foe_species, setup, attack, defense|
  made = steady.call([:SNORLAX, foe_species.to_sym, :SNORLAX, foe_species.to_sym], level)
  user = made.battlers[0]
  foe = made.battlers[1]
  user.attack = attack
  user.spatk = attack
  foe.defense = defense
  foe.spdef = defense
  case setup
  when "SUNNYDAY", "RAINDANCE"
    made.weather = getConst(PBWeather, setup.to_sym)
    made.weatherduration = 5
  when "BURN" then user.status = PBStatuses::BURN
  when "PARENTALBOND"
    user.ability = ability.call(:PARENTALBOND)
    user.effects[PBEffects::ParentalBond] = 1
  end
  chosen = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move.to_sym)))
  chosen.instance_variable_set(:@basedamage, power)
  [name, chosen.pbCalcDamage(user, foe), foe.damagestate.critical, foe.damagestate.typemod]
end
stat_reset.call
results
""",
    """
fixed = lambda do |species, levels, roll|
  made = battle.call(species, levels)
  made.instance_variable_set(:@z_check_roll, roll)
  def made.pbRandom(x)
    [@z_check_roll, x - 1].min
  end
  made
end
flying = ZOfficialData::MOVES.map { |row| getConst(PBMoves, row[0].to_sym) }.select do |id|
  id && ZAbilities::SEMI_INVULNERABLE.include?(PBMoveData.new(id).function)
end
charging = lambda { |id| lambda { |made, held| held.effects[PBEffects::TwoTurnAttack] = id } }
held_stops = {
  "none" => lambda { |made, held| nil },
  "protect" => lambda { |made, held| held.effects[PBEffects::Protect] = true },
  "spiky" => lambda { |made, held| held.effects[PBEffects::SpikyShield] = true },
  "baneful" => lambda { |made, held| held.effects[PBEffects::BanefulBunker] = true },
  "crafty" => lambda { |made, held| held.pbOwnSide.effects[PBEffects::CraftyShield] = true },
  "quick" => lambda { |made, held|
    held.pbOwnSide.effects[PBEffects::QuickGuard] = true
    made.battlers[0].ability = ability.call(:PRANKSTER)
  },
  "psychic" => lambda { |made, held|
    made.field.effects[PBEffects::PsychicTerrain] = 5
    made.battlers[0].ability = ability.call(:PRANKSTER)
  },
  "wide" => lambda { |made, held| held.pbOwnSide.effects[PBEffects::WideGuard] = true },
  "noguard" => lambda { |made, held|
    held.effects[PBEffects::TwoTurnAttack] = getConst(PBMoves, :FLY)
    made.battlers[0].ability = ability.call(:NOGUARD)
  }
}
flying.each { |id| held_stops[getConstantName(PBMoves, id)] = charging.call(id) }
held_setup = lambda do |made, coat, stop|
  holder = made.battlers[1]
  if coat
    holder.effects[PBEffects::MagicCoat] = true
  else
    holder.ability = ability.call(:MAGICBOUNCE)
  end
  held_stops[stop].call(made, holder)
  fresh.call(made)
end
results["BOUNCE_HELD"] = held_stops.keys.sort.map do |stop|
  read = [false, true].map do |coat|
    made = steady.call(snorlax, level)
    held_setup.call(made, coat, stop)
    use.call(made, 0, :TAUNT, 1)
    single = [made.battlers[0].effects[PBEffects::Taunt] > 0, made.battlers[1].effects[PBEffects::Taunt] > 0,
              $z_check_log.select { |line| line.include?("ha devuelto") }.size, $z_check_log.dup]
    spread = [false, true].map do |free|
      made = steady.call(snorlax, level)
      made.battlers[3].ability = ability.call(:MAGICBOUNCE) if free
      held_setup.call(made, coat, stop)
      use.call(made, 0, :GROWL, 1)
      [made.battlers.map { |battler| battler.stages[PBStats::ATTACK] },
       $z_check_log.select { |line| line.include?("ha devuelto") }.size, $z_check_log.dup]
    end
    [single, spread]
  end
  [stop, read]
end
results["SIDE_BOUNCE_HELD"] = [:MAGICBOUNCE, :MAGICCOAT].product(ZOfficialData::SIDE_BOUNCED_MOVES).map do |sender, move|
  read = [[:FLY, true, 0], [nil, true, 0], [:FLY, false, 0], [:FLY, false, 1], [nil, false, 0]].map do |held, alone, roll|
    made = fixed.call(snorlax, level, roll)
    made.battlers[1].ability = sender == :MAGICBOUNCE ? ability.call(:MAGICBOUNCE) : 0
    made.battlers[1].effects[PBEffects::MagicCoat] = sender == :MAGICCOAT
    made.battlers[1].effects[PBEffects::TwoTurnAttack] = held ? getConst(PBMoves, held) : 0
    made.battlers[3].hp = 0 if alone
    $z_check_log = []
    sides = [0, 1].map { |battler| made.battlers[battler].pbOwnSide.effects.dup }
    use.call(made, 0, move.to_sym, -1)
    changed = [0, 1].map { |battler| made.battlers[battler].pbOwnSide.effects != sides[battler] }
    [changed, $z_check_log.select { |line| line.include?("ha devuelto") }.size]
  end
  [sender, move, read]
end
results
""",
    """
side_names = [:Reflect, :LightScreen, :Mist, :Safeguard, :Spikes, :ToxicSpikes, :StealthRock, :StickyWeb]
side_read = lambda do |side|
  read = side_names.map { |name| value = side.effects[PBEffects.const_get(name)]; value == true || (value.is_a?(Integer) && value > 0) }
  read.insert(2, side.z_aurora_veil > 0)
  read
end
fog = lambda do |target, mist|
  made = battle.call(snorlax, level)
  screens = mist ? [:Reflect, :LightScreen, :Mist, :Safeguard] : [:Reflect, :LightScreen, :Safeguard]
  [made.battlers[0].pbOwnSide, made.battlers[1].pbOwnSide].each do |side|
    screens.each { |name| side.effects[PBEffects.const_get(name)] = 5 }
    side.z_aurora_veil = 5
    [:Spikes, :ToxicSpikes].each { |name| side.effects[PBEffects.const_get(name)] = 1 }
    [:StealthRock, :StickyWeb].each { |name| side.effects[PBEffects.const_get(name)] = true }
  end
  made.field.effects[PBEffects::GrassyTerrain] = 5
  use.call(made, 0, :DEFOG, target)
  [side_read.call(made.battlers[0].pbOwnSide), side_read.call(made.battlers[1].pbOwnSide),
   made.field.effects[PBEffects::GrassyTerrain], made.battlers[target].stages[PBStats::EVASION]]
end
results["DEFOG"] = {"foe" => fog.call(1, true), "ally" => fog.call(2, true), "foe_without_mist" => fog.call(1, false)}
cure = lambda do |move, setup|
  made = battle.call(snorlax, level)
  benched = make.call(:SNORLAX, 50)
  benched.status = PBStatuses::BURN
  made.pbParty(0).push(benched)
  made.battlers[0].status = PBStatuses::POISON
  made.battlers[2].status = PBStatuses::PARALYSIS
  setup.call(made) if setup
  $z_check_log = []
  use.call(made, 0, move, -1)
  [made.battlers[0].status == 0, made.battlers[2].status == 0, benched.status == 0,
   $z_check_log.any? { |line| line.include?("No afecta a") }, made.battlers[2].stages[PBStats::ATTACK]]
end
holds = lambda { |index, name| lambda { |made| made.battlers[index].ability = ability.call(name) } }
both = lambda { |first, second| lambda { |made| first.call(made); second.call(made) } }
screened = lambda { |made| made.battlers[2].effects[PBEffects::Substitute] = made.battlers[2].totalhp / 4 }
results["HEAL_BELL"] = {
  "plain" => cure.call(:HEALBELL, nil),
  "ally_soundproof" => cure.call(:HEALBELL, holds.call(2, :SOUNDPROOF)),
  "user_soundproof" => cure.call(:HEALBELL, holds.call(0, :SOUNDPROOF)),
  "ally_soundproof_mold_breaker" => cure.call(:HEALBELL, both.call(holds.call(2, :SOUNDPROOF), holds.call(0, :MOLDBREAKER))),
  "ally_substitute" => cure.call(:HEALBELL, screened)
}
results["AROMATHERAPY"] = {
  "plain" => cure.call(:AROMATHERAPY, nil),
  "ally_sap_sipper" => cure.call(:AROMATHERAPY, holds.call(2, :SAPSIPPER)),
  "user_sap_sipper" => cure.call(:AROMATHERAPY, holds.call(0, :SAPSIPPER)),
  "ally_sap_sipper_mold_breaker" => cure.call(:AROMATHERAPY, both.call(holds.call(2, :SAPSIPPER), holds.call(0, :MOLDBREAKER))),
  "ally_substitute" => cure.call(:AROMATHERAPY, screened),
  "ally_substitute_infiltrator" => cure.call(:AROMATHERAPY, both.call(screened, holds.call(0, :INFILTRATOR))),
  "ally_substitute_mold_breaker" => cure.call(:AROMATHERAPY, both.call(screened, holds.call(0, :MOLDBREAKER)))
}
fusing = steady.call(snorlax, strong)
fuse = lambda do |move, steps|
  fresh.call(fusing)
  fusing.z_official_last_successful = nil
  fusing.battlers[3].ability = 0
  steps.each { |step| step.call(fusing) }
  [damage.call(fusing, 2, move, 1), fusing.z_official_last_successful]
end
used = lambda { |user, move, target| lambda { |made| use.call(made, user, move, target) } }
results["FUSION"] = {
  "bolt" => fuse.call(:FUSIONBOLT, []),
  "flare" => fuse.call(:FUSIONFLARE, []),
  "bolt_after_flare" => fuse.call(:FUSIONBOLT, [used.call(0, :FUSIONFLARE, 1)]),
  "flare_after_bolt" => fuse.call(:FUSIONFLARE, [used.call(0, :FUSIONBOLT, 1)]),
  "bolt_after_bolt" => fuse.call(:FUSIONBOLT, [used.call(0, :FUSIONBOLT, 1)]),
  "bolt_after_blue_flare" => fuse.call(:FUSIONBOLT, [used.call(0, :BLUEFLARE, 1)]),
  "flare_after_bolt_strike" => fuse.call(:FUSIONFLARE, [used.call(0, :BOLTSTRIKE, 1)]),
  "bolt_after_flare_then_tackle" => fuse.call(:FUSIONBOLT, [used.call(0, :FUSIONFLARE, 1), used.call(3, :TACKLE, 0)]),
  "bolt_after_flare_then_asleep" => fuse.call(:FUSIONBOLT, [used.call(0, :FUSIONFLARE, 1), lambda do |made|
    made.battlers[3].status = PBStatuses::SLEEP
    made.battlers[3].statusCount = 3
    cast.call(made, 3, :TACKLE, 0)
  end]),
  "bolt_after_absorbed_flare" => fuse.call(:FUSIONBOLT, [lambda { |made| made.battlers[3].ability = ability.call(:FLASHFIRE) },
                                                         used.call(0, :FUSIONFLARE, 3)]),
  "bolt_after_flare_round" => fuse.call(:FUSIONBOLT, [used.call(0, :FUSIONFLARE, 1), lambda { |made| made.pbEndOfRoundPhase }])
}
results["DOUBLED"] = [[:VENOSHOCK, :POISON], [:SMELLINGSALT, :PARALYSIS], [:WAKEUPSLAP, :SLEEP], [:HEX, :BURN]].map do |move, status|
  made = battle.call(snorlax, level)
  chosen = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move)))
  user, target = made.battlers[0], made.battlers[1]
  power = lambda do |statused, substitute|
    target.status = statused ? getConst(PBStatuses, status) : 0
    target.effects[PBEffects::Substitute] = substitute ? target.totalhp / 4 : 0
    [chosen.pbBaseDamage(chosen.basedamage, user, target), target.effects[PBEffects::Substitute] > 0 == substitute]
  end
  [move.to_s, format("%03X", chosen.function), power.call(false, false), power.call(true, false), power.call(true, true),
   power.call(false, true)]
end
results
""",
    """
failed = lambda { $z_check_log.any? { |line| line.include?("Pero falló") } }
type_name = lambda { |type| type < 0 ? nil : getConstantName(PBTypes, type) }
typing = lambda { |battler| [type_name.call(battler.type1), type_name.call(battler.type2), type_name.call(battler.effects[PBEffects::Type3])] }
learn = lambda { |made, battler, slot, move| battler.moves[slot] = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move))) }
smash = lambda do |raised, lowered|
  made = battle.call(snorlax, level)
  user = made.battlers[0]
  [:ATTACK, :SPATK, :SPEED].each { |name| user.stages[getConst(PBStats, name)] = raised }
  [:DEFENSE, :SPDEF].each { |name| user.stages[getConst(PBStats, name)] = lowered }
  $z_check_log = []
  use.call(made, 0, :SHELLSMASH, -1)
  [stages.call(user), failed.call, $z_check_log.select { |line| line.include?(" más!") }.size]
end
results["SHELL_SMASH"] = {"plain" => smash.call(0, 0), "raised" => smash.call(6, 0), "capped" => smash.call(6, -6)}
drum = lambda do |species|
  made = battle.call([species, :SNORLAX, :SNORLAX, :SNORLAX], level)
  user = made.battlers[0]
  $z_check_log = []
  use.call(made, 0, :BELLYDRUM, -1)
  [user.totalhp, user.hp, user.stages[PBStats::ATTACK], user.isFainted?, failed.call]
end
results["BELLY_DRUM"] = {"shedinja" => drum.call(:SHEDINJA), "snorlax" => drum.call(:SNORLAX)}
copy = lambda do |move, target_focus, user_focus|
  made = battle.call([:SNORLAX, :GENGAR, :SNORLAX, :SNORLAX], level)
  user, target = made.battlers[0], made.battlers[1]
  target.effects[PBEffects::FocusEnergy] = target_focus
  user.effects[PBEffects::FocusEnergy] = user_focus
  target.effects[PBEffects::Type3] = getConst(PBTypes, :GRASS)
  target.stages[PBStats::ATTACK] = 2
  $z_check_log = []
  use.call(made, 0, move, 1)
  [user.effects[PBEffects::FocusEnergy], user.stages[PBStats::ATTACK], typing.call(user), failed.call]
end
results["COPIED"] = {
  "psych_up_focused" => copy.call(:PSYCHUP, 2, 0),
  "psych_up_unfocused" => copy.call(:PSYCHUP, 0, 2),
  "transform_focused" => copy.call(:TRANSFORM, 2, 0),
  "transform_unfocused" => copy.call(:TRANSFORM, 0, 2)
}
results["MIMIC"] = {mimic_moves}.map do |move|
  made = battle.call(snorlax, level)
  user, target = made.battlers[0], made.battlers[1]
  [:MIMIC, :SPLASH, :SPLASH, :SPLASH].each_with_index { |name, slot| learn.call(made, user, slot, name) }
  target.lastMoveUsed = getConst(PBMoves, move)
  $z_check_log = []
  use.call(made, 0, :MIMIC, 1)
  [move.to_s, getConstantName(PBMoves, user.moves[0].id), failed.call]
end
lock = lambda do |move, species, multitype|
  soak = move == :SOAK
  made = battle.call(soak ? [:SNORLAX, species, :SNORLAX, :SNORLAX] : [species, :GENGAR, :SNORLAX, :SNORLAX], level)
  changed = made.battlers[soak ? 1 : 0]
  changed.ability = ability.call(:MULTITYPE) if multitype
  learn.call(made, made.battlers[0], 0, :EMBER)
  made.battlers[1].lastMoveUsed = getConst(PBMoves, :TACKLE)
  made.battlers[1].lastMoveUsedType = getConst(PBTypes, :NORMAL)
  made.field.effects[PBEffects::ElectricTerrain] = 5
  before = typing.call(changed)
  $z_check_log = []
  use.call(made, 0, move, 1)
  [typing.call(changed) != before, failed.call]
end
results["TYPE_LOCK"] = [:CONVERSION, :CONVERSION2, :CAMOUFLAGE, :SOAK, :REFLECTTYPE].map do |move|
  [move.to_s, {"arceus" => lock.call(move, :ARCEUS, false), "silvally" => lock.call(move, :SILVALLY, false),
               "multitype" => lock.call(move, :SNORLAX, true)}]
end
convert = lambda do |first, second|
  made = battle.call(snorlax, level)
  user = made.battlers[0]
  learn.call(made, user, 0, first)
  learn.call(made, user, 1, second)
  $z_check_log = []
  use.call(made, 0, :CONVERSION, -1)
  [typing.call(user), failed.call]
end
results["CONVERSION"] = {
  "ember_first" => convert.call(:EMBER, :TACKLE),
  "tackle_first" => convert.call(:TACKLE, :EMBER),
  "conversion_first" => convert.call(:CONVERSION, :EMBER)
}
camouflage = lambda do |setup|
  made = battle.call(snorlax, level)
  user = made.battlers[0]
  setup.call(made, user)
  $z_check_log = []
  use.call(made, 0, :CAMOUFLAGE, -1)
  [typing.call(user), failed.call]
end
results["CAMOUFLAGE"] = {
  "normal" => camouflage.call(lambda { |made, user| nil }),
  "normal_flying" => camouflage.call(lambda { |made, user| user.type2 = getConst(PBTypes, :FLYING) }),
  "normal_added" => camouflage.call(lambda { |made, user| user.effects[PBEffects::Type3] = getConst(PBTypes, :GHOST) }),
  "cave" => camouflage.call(lambda { |made, user| made.environment = PBEnvironment::Cave })
}
reflect = lambda do |setup|
  made = battle.call(snorlax, level)
  user, target = made.battlers[0], made.battlers[1]
  setup.call(target)
  $z_check_log = []
  use.call(made, 0, :REFLECTTYPE, 1)
  [typing.call(user), failed.call]
end
typeless = lambda { |target| target.type1 = target.type2 = getConst(PBTypes, :QMARKS) }
results["REFLECT_TYPE"] = {
  "same_types" => reflect.call(lambda { |target| nil }),
  "added" => reflect.call(lambda do |target|
    target.type1 = getConst(PBTypes, :GHOST)
    target.type2 = getConst(PBTypes, :POISON)
    target.effects[PBEffects::Type3] = getConst(PBTypes, :GRASS)
  end),
  "typeless" => reflect.call(typeless),
  "typeless_added" => reflect.call(lambda { |target| typeless.call(target); target.effects[PBEffects::Type3] = getConst(PBTypes, :GRASS) })
}
results
""",
    """
made_move = lambda { |made, move| PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move))) }
power = lambda do |made, move, user, target|
  chosen = made_move.call(made, move)
  chosen.pbBaseDamage(chosen.basedamage, made.battlers[user], made.battlers[target])
end
chose = lambda { |made, index, move| made.choices[index] = [1, 0, made_move.call(made, move), 1] }
rounding = lambda do
  made = battle.call(snorlax, level)
  [400, 300, 200, 100].each_with_index { |speed, index| made.battlers[index].speed = speed }
  4.times { |index| chose.call(made, index, :TACKLE) }
  made
end
raised = lambda { |made| (0...4).select { |index| made.battlers[index].effects[PBEffects::MoveNext] } }
round = lambda do |rounds, setup|
  made = rounding.call
  rounds.each { |index| chose.call(made, index, :ROUND) }
  setup.call(made) if setup
  chose.call(made, 0, :ROUND)
  use.call(made, 0, :ROUND, 1)
  [raised.call(made), (0...4).map { |index| power.call(made, :ROUND, index, 1) }]
end
ghost = lambda { |made| made.battlers[1].type1 = made.battlers[1].type2 = getConst(PBTypes, :GHOST) }
results["ROUND"] = {
  "base" => PBMoveData.new(getConst(PBMoves, :ROUND)).basedamage,
  "partner" => round.call([2], nil),
  "foe" => round.call([1], nil),
  "both" => round.call([1, 2], nil),
  "ghost" => round.call([2], ghost),
  "moved" => round.call([2], lambda { |made| made.battlers[2].lastRoundMoved = made.turncount })
}
made = rounding.call
[0, 2, 3].each { |index| chose.call(made, index, :ROUND) }
use.call(made, 0, :ROUND, 1)
use.call(made, 2, :ROUND, 1)
results["ROUND_CHAIN"] = [raised.call(made), [2, 3].map { |index| power.call(made, :ROUND, index, 1) }]
payback = lambda do |turncount, choice, moved|
  made = battle.call(snorlax, level)
  target = made.battlers[1]
  target.turncount = turncount
  made.choices[1] = choice == 1 ? [1, 0, made_move.call(made, :TACKLE), 0] : [choice, 0, nil, -1]
  target.lastRoundMoved = made.turncount if moved
  power.call(made, :PAYBACK, 0, 1)
end
results["PAYBACK"] = {
  "base" => PBMoveData.new(getConst(PBMoves, :PAYBACK)).basedamage,
  "waiting" => payback.call(1, 1, false),
  "moved" => payback.call(1, 1, true),
  "item" => payback.call(1, 3, false),
  "switched_in" => payback.call(0, 2, false),
  "replaced" => payback.call(0, 1, false)
}
results["WEATHER_BALL"] = {weather_ball_weathers}.map do |weather|
  made = battle.call(snorlax, level)
  made.weather = weather == "none" ? 0 : getConst(PBWeather, weather.to_sym)
  user, target = made.battlers[0], made.battlers[1]
  solar = {solar_moves}.map do |move|
    made_move.call(made, move).pbBaseDamageMultiplier(ZAbilities::MODIFIER_BASE, user, target)
  end
  [weather, made.pbWeather, PBMoveData.new(getConst(PBMoves, :WEATHERBALL)).basedamage, power.call(made, :WEATHERBALL, 0, 1), solar]
end
results["SPEED_POWER"] = {move_speeds}.map do |pair|
  made = battle.call(snorlax, level)
  made.battlers[0].speed, made.battlers[1].speed = pair
  [made.battlers[0].pbSpeed, made.battlers[1].pbSpeed, power.call(made, :ELECTROBALL, 0, 1), power.call(made, :GYROBALL, 0, 1)]
end
made = battle.call(snorlax, level)
target = made.battlers[1]
results["CRUSH_GRIP"] = {crush_grip_moves}.map do |move|
  totals = {crush_grip_totals}.map do |total|
    target.instance_variable_set(:@totalhp, total)
    powers = (1..total).map do |hp|
      target.hp = hp
      power.call(made, move, 0, 1)
    end
    [total, powers]
  end
  [move.to_s, totals]
end
made = battle.call(snorlax, level)
def made.pbRandom(x)
  0
end
cutter = []
{fury_cutter_uses}.times do
  made.battlers[1].hp = made.battlers[1].totalhp
  use.call(made, 0, :FURYCUTTER, 1)
  cutter.push([made.battlers[0].effects[PBEffects::FuryCutter], power.call(made, :FURYCUTTER, 0, 1)])
end
results["FURY_CUTTER"] = [PBMoveData.new(getConst(PBMoves, :FURYCUTTER)).basedamage, cutter]
results["PRESENT"] = (0...{present_rolls}).map do |roll|
  made = battle.call(snorlax, level)
  made.instance_variable_set(:@z_check_roll, roll)
  def made.pbRandom(x)
    [@z_check_roll, x - 1].min
  end
  user, target = made.battlers[0], made.battlers[1]
  target.hp = target.totalhp / 2
  before = target.hp
  chosen = made_move.call(made, :PRESENT)
  chosen.pbEffect(user, target)
  [chosen.pbBaseDamage(0, user, target), target.hp > before]
end
shaking = steady.call(snorlax, strong)
shake = lambda do |grassy, dig, technician|
  shaking.battlers[0].ability = technician ? ability.call(:TECHNICIAN) : 0
  shaking.field.effects[PBEffects::GrassyTerrain] = grassy ? 5 : 0
  shaking.battlers[1].effects[PBEffects::TwoTurnAttack] = dig ? getConst(PBMoves, :DIG) : 0
  chosen = made_move.call(shaking, :MAGNITUDE)
  chosen.instance_variable_set(:@calcbasedmg, {magnitude_power})
  chosen.pbCalcDamage(shaking.battlers[0], shaking.battlers[1])
end
results["MAGNITUDE"] = {
  "plain" => shake.call(false, false, false),
  "grassy" => shake.call(true, false, false),
  "dig" => shake.call(false, true, false),
  "dig_grassy" => shake.call(true, true, false),
  "grassy_technician" => shake.call(true, false, true)
}
hiding = battle.call(snorlax, level)
hider, hidden = hiding.battlers[0], hiding.battlers[1]
hider.attack, hider.spatk = {hidden_power_attack}
hidden_stats = [:HP, :ATTACK, :DEFENSE, :SPEED, :SPATK, :SPDEF].map { |name| getConst(PBStats, name) }
results["HIDDEN_POWER"] = (0...(1 << hidden_stats.length)).map do |index|
  ivs = Array.new(hidden_stats.length, 0)
  hidden_stats.each_with_index { |stat, bit| ivs[stat] = {hidden_power_iv} + ((index >> bit) & 1) }
  ivs.each_with_index { |value, stat| hider.iv[stat] = value }
  chosen = made_move.call(hiding, :HIDDENPOWER)
  type = chosen.pbModifyType(chosen.type, hider, hidden)
  power = chosen.pbBaseDamage(chosen.basedamage, hider, hidden)
  shown = pbHiddenPower(ivs)
  [getConstantName(PBTypes, type), power, chosen.instance_variable_get(:@category),
   getConstantName(PBTypes, shown[0]), shown[1]]
end
results
""",
    """
stall = lambda do |steps|
  made = battle.call(snorlax, level)
  made.instance_variable_set(:@z_check_rolls, [])
  def made.pbRandom(x)
    @z_check_rolls.push(x) if caller[0].to_s.include?("stall_fails?")
    @z_check_draw == "fail" ? x - 1 : 0
  end
  made.choices[1] = [1, 0, PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, :TACKLE))), 0]
  user = made.battlers[0]
  steps.map do |move, gap, draw|
    made.instance_variable_set(:@turncount, made.turncount + gap)
    made.instance_variable_set(:@z_check_draw, draw)
    made.sides.each { |side| side.effects[PBEffects::QuickGuard] = side.effects[PBEffects::WideGuard] = false }
    [:Protect, :KingsShield, :SpikyShield, :BanefulBunker].each { |name| user.effects[PBEffects.const_get(name)] = false }
    rolls = made.instance_variable_get(:@z_check_rolls)
    rolls.clear
    $z_check_log = []
    use.call(made, 0, move.to_sym, -1)
    [move, rolls.dup, user.effects[PBEffects::ProtectRate], $z_check_log.include?("¡Pero falló!")]
  end
end
results["STALL"] = {stall_cases}.map { |name, steps| [name, stall.call(steps)] }
protections = [:Protect, :KingsShield, :SpikyShield, :BanefulBunker].map { |name| PBEffects.const_get(name) }
side_protections = [:CraftyShield, :MatBlock, :QuickGuard, :WideGuard].map { |name| PBEffects.const_get(name) }
breaking = lambda do |move, typed, guarded|
  made = battle.call(snorlax, level)
  def made.pbRandom(x)
    0
  end
  target, ally = made.battlers[1], made.battlers[3]
  target.type1 = target.type2 = getConst(PBTypes, typed) if typed
  if guarded
    protections.each { |effect| target.effects[effect] = true }
    side_protections.each { |effect| target.pbOwnSide.effects[effect] = true }
  end
  ally.effects[PBEffects::Protect] = true
  target.effects[PBEffects::ProtectRate] = 9
  target.z_official_stalled = made.turncount
  read = lambda do
    [protections.map { |effect| target.effects[effect] }, side_protections.map { |effect| target.pbOwnSide.effects[effect] },
     ally.effects[PBEffects::Protect], target.effects[PBEffects::ProtectRate], ZOfficial.stall_count(made, target),
     target.effects[PBEffects::ProtectNegation], target.hp < target.totalhp]
  end
  charged = nil
  if {break_charging}.include?(move)
    use.call(made, 0, move, 1)
    charged = read.call
  end
  use.call(made, 0, move, 1)
  [charged, read.call]
end
results["BREAK_PROTECT"] = {break_cases}.map do |name, move, typed, guarded|
  [name, breaking.call(move.to_sym, typed && typed.to_sym, guarded)]
end
shielded = lambda do |shield, move, species, guarded, screened|
  made = battle.call([species, :SNORLAX, :SNORLAX, :SNORLAX], level)
  attacker, target = made.battlers[0], made.battlers[1]
  attacker.ability = ability.call(:MAGICGUARD) if guarded
  attacker.effects[PBEffects::Substitute] = attacker.totalhp / 4 if screened
  target.effects[PBEffects.const_get(shield)] = true
  $z_check_log = []
  use.call(made, 0, move, 1)
  [attacker.stages[PBStats::ATTACK], attacker.totalhp - attacker.hp, attacker.totalhp, target.hp < target.totalhp,
   $z_check_log.any? { |line| line.include?("ha sido dañado") }]
end
results["SHIELD_CONTACT"] = {shield_cases}.map do |name, shield, move, species, guarded, screened|
  [name, shielded.call(shield, move.to_sym, species.to_sym, guarded, screened)]
end
made = battle.call(snorlax, level)
bonder = made.battlers[0]
results["DESTINY_BOND"] = {bond_moves}.map do |move|
  $z_check_log = []
  use.call(made, 0, move.to_sym, move == "TACKLE" ? 1 : -1)
  [move, bonder.effects[PBEffects::DestinyBond], $z_check_log.include?("¡Pero falló!")]
end
results
""",
    """
failed = lambda { $z_check_log.any? { |line| line.include?("Pero falló") } }
learn = lambda { |made, battler, slot, move| battler.moves[slot] = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move))) }
locking = lambda do |move, active, chose, moved|
  made = battle.call(snorlax, level)
  target = made.battlers[1]
  learn.call(made, target, 0, :TACKLE)
  target.lastMoveUsed = getConst(PBMoves, :TACKLE)
  target.turncount = active
  made.choices[1] = chose ? [1, 0, target.moves[0], 0] : [2, 0, nil, -1]
  target.lastRoundMoved = moved ? made.turncount : -1
  use.call(made, 0, move, 1)
  target.effects[{:DISABLE => PBEffects::Disable, :TAUNT => PBEffects::Taunt, :ENCORE => PBEffects::Encore}[move]]
end
results["MOVE_LOCKS"] = {lock_moves}.map do |move|
  [move, {lock_cases}.map { |name, active, chose, moved| [name, locking.call(move.to_sym, active, chose, moved)] }]
end
results["ENCORE"] = {encore_moves}.map do |move|
  made = battle.call(snorlax, level)
  target = made.battlers[1]
  learn.call(made, target, 0, move.to_sym)
  target.lastMoveUsed = getConst(PBMoves, move.to_sym)
  $z_check_log = []
  use.call(made, 0, :ENCORE, 1)
  [move, target.effects[PBEffects::Encore] > 0, failed.call]
end
calling = lambda do |made, user, move|
  user.instance_variable_set(:@z_check_called, [])
  def user.pbUseMoveSimple(moveid, index = -1, target = -1)
    @z_check_called.push([getConstantName(PBMoves, moveid), index])
  end
  made.instance_variable_set(:@z_check_rolls, [])
  def made.pbRandom(x)
    @z_check_rolls.push(x)
    x - 1
  end
  $z_check_log = []
  PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move))).pbEffect(user, made.battlers[1])
  [user.instance_variable_get(:@z_check_called), made.instance_variable_get(:@z_check_rolls), failed.call]
end
asleep = lambda do |user|
  user.status = PBStatuses::SLEEP
  user.statusCount = 2
end
results["SLEEP_TALK"] = {sleep_talk_moves}.map do |move|
  made = battle.call(snorlax, level)
  user = made.battlers[0]
  [move.to_sym, :SLEEPTALK, :SLEEPTALK, :SLEEPTALK].each_with_index { |name, slot| learn.call(made, user, slot, name) }
  asleep.call(user)
  [move, calling.call(made, user, :SLEEPTALK)]
end
made = battle.call(snorlax, level)
user = made.battlers[0]
{sleep_talk_restricted}.each_with_index { |name, slot| learn.call(made, user, slot, name.to_sym) }
user.effects[PBEffects::Disable] = 3
user.effects[PBEffects::DisableMove] = user.moves[0].id
user.moves[2].pp = 0
asleep.call(user)
results["SLEEP_TALK_RESTRICTED"] = calling.call(made, user, :SLEEPTALK)
made = battle.call(snorlax, level)
results["SLEEP_TALK_AWAKE"] = calling.call(made, made.battlers[0], :SLEEPTALK)
past_setups = {
  "disabled" => lambda do |made, user, move|
    user.effects[PBEffects::Disable] = 5
    user.effects[PBEffects::DisableMove] = getConst(PBMoves, move)
  end,
  "imprisoned" => lambda do |made, user, move|
    learn.call(made, made.battlers[1], 0, move)
    made.battlers[1].effects[PBEffects::Imprison] = true
  end,
  "tormented" => lambda do |made, user, move|
    user.effects[PBEffects::Torment] = true
    user.lastMoveUsed = getConst(PBMoves, move)
  end,
  "taunted" => lambda { |made, user, move| user.effects[PBEffects::Taunt] = 3 },
  "taunted_foe_chose" => lambda do |made, user, move|
    user.effects[PBEffects::Taunt] = 3
    made.choices[1] = [1, 0, PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, :TACKLE))), 0]
  end,
  "torment_landed" => lambda do |made, user, move|
    user.lastMoveUsed = getConst(PBMoves, move)
    use.call(made, 1, :TORMENT, 0)
  end,
  "torment_last_round" => lambda do |made, user, move|
    user.lastMoveUsed = getConst(PBMoves, move)
    use.call(made, 1, :TORMENT, 0)
    made.pbEndOfRoundPhase
    made.instance_variable_set(:@turncount, made.turncount + 1)
  end,
  "locked" => lambda do |made, user, move|
    user.stages[PBStats::ACCURACY] = 6
    cast.call(made, 0, move, 1)
    use.call(made, 1, :TORMENT, 0)
    made.pbEndOfRoundPhase
    made.instance_variable_set(:@turncount, made.turncount + 1)
    [1, 3].each { |index| made.battlers[index].hp = made.battlers[index].totalhp }
  end,
  "gravity" => lambda { |made, user, move| made.field.effects[PBEffects::Gravity] = 5 },
  "heal_block" => lambda { |made, user, move| user.effects[PBEffects::HealBlock] = 5 }
}
past_through = lambda do |made, user, move|
  case move
  when :AGILITY then user.stages[PBStats::SPEED] > 0
  when :RECOVER then user.hp > user.totalhp / 2
  when :BIDE then user.effects[PBEffects::Bide] == 1
  else lost.call(made, 1) + lost.call(made, 3) > 0
  end
end
past = lambda do |way, setup, move|
  made = steady.call(snorlax, level)
  user = made.battlers[0]
  user.hp = user.totalhp / 2 if move == :RECOVER
  case way
  when "sleep_talk"
    learn.call(made, user, 0, :SLEEPTALK)
    (1..3).each { |slot| learn.call(made, user, slot, move) }
    past_setups[setup].call(made, user, move)
    asleep.call(user)
    $z_check_log = []
    use.call(made, 0, :SLEEPTALK, -1)
  when "egg"
    past_setups[setup].call(made, user, move)
    PokeBattle_Move_306.send(:define_method, :rand) { |n| 0 }
    begin
      $z_check_log = []
      use.call(made, 0, :TRUCOHUEVO, 1)
    ensure
      PokeBattle_Move_306.send(:remove_method, :rand)
    end
  when "future"
    use.call(made, 0, move, 1)
    past_setups[setup].call(made, user, move)
    $z_check_log = []
    rounds = 0
    while made.battlers[1].effects[PBEffects::FutureSight] > 0 && rounds < 5
      made.pbEndOfRoundPhase
      rounds += 1
    end
  when "chosen"
    past_setups[setup].call(made, user, move)
    $z_check_log = []
    cast.call(made, 0, move, move == :AGILITY ? -1 : 1)
  end
  [past_through.call(made, user, move), $z_check_log.dup]
end
results["CALLED_PAST"] = {called_past_cases}.map do |label, way, setup, move|
  [label, past.call(way, setup, move.to_sym)]
end
made = battle.call(snorlax, level)
user = made.battlers[0]
{taunt_choosable}.each_with_index { |name, slot| learn.call(made, user, slot, name.to_sym) }
user.effects[PBEffects::Taunt] = {taunt_turns}
results["TAUNT_CHOOSABLE"] = {taunt_choosable}.zip((0...4).to_a).map do |name, slot|
  $z_check_log = []
  choosable = made.pbCanChooseMove?(0, slot, true)
  move = user.moves[slot]
  [name, choosable, move.basedamage, move.function == ZOfficial::ME_FIRST, $z_check_log.dup, user.effects[PBEffects::Taunt]]
end
assisting = lambda do |moves|
  made = battle.call(snorlax, level)
  user = made.battlers[0]
  own, partner = made.pbParty(0)[0], made.pbParty(0)[1]
  4.times do |slot|
    own.moves[slot] = PBMove.new(slot == 0 ? getConst(PBMoves, :{assist_own}) : 0)
    partner.moves[slot] = PBMove.new(slot < moves.length ? getConst(PBMoves, moves[slot].to_sym) : 0)
  end
  calling.call(made, user, :ASSIST)
end
results["ASSIST"] = {assist_moves}.map { |move| [move, assisting.call([move])] }
results["ASSIST_PARTY"] = assisting.call({assist_party})
results
""",
    """
failed = lambda { $z_check_log.any? { |line| line.include?("Pero falló") } }
results["LOCK_ON"] = {lock_on_moves}.map do |move|
  made = battle.call(snorlax, level)
  user, target = made.battlers[0], made.battlers[1]
  uses = (1..{lock_on_uses}).map do
    $z_check_log = []
    use.call(made, 0, move.to_sym, 1)
    used = [failed.call, target.effects[PBEffects::LockOn], target.effects[PBEffects::LockOnPos]]
    made.pbEndOfRoundPhase
    used
  end
  made = battle.call(snorlax, level)
  made.battlers[1].effects[PBEffects::LockOn] = 1
  made.battlers[1].effects[PBEffects::LockOnPos] = 2
  $z_check_log = []
  use.call(made, 0, move.to_sym, 1)
  [move, uses, [failed.call, made.battlers[1].effects[PBEffects::LockOnPos]]]
end
lock_party = [:SNORLAX] * 6
lock_level = [50] * 6
strikes = lambda do |made, user, target|
  aimed = made.battlers[target]
  aimed.effects[PBEffects::TwoTurnAttack] = getConst(PBMoves, :FLY)
  before = aimed.hp
  use.call(made, user, :TACKLE, target)
  aimed.effects[PBEffects::TwoTurnAttack] = 0
  aimed.hp < before
end
results["LOCK_LIFETIME"] = {lock_on_moves}.map do |move|
  [move, {lock_lifetime}.map do |name|
    made = battle.call(lock_party, lock_level)
    use.call(made, 0, move.to_sym, 1) unless name == "unlocked"
    case name
    when "target_switched"
      made.battlers[1].pbInitialize(made.pbParty(1)[2], 2, false)
    when "target_back"
      made.battlers[1].pbInitialize(made.pbParty(1)[2], 2, false)
      made.battlers[1].pbInitialize(made.pbParty(1)[0], 0, false)
    when "baton_passed"
      made.battlers[0].pbInitialize(made.pbParty(0)[2], 2, true)
    when "both_partners"
      use.call(made, 2, move.to_sym, 1)
    end
    struck = strikes.call(made, 0, 1)
    struck &&= strikes.call(made, 2, 1) if name == "both_partners"
    $z_check_log = []
    use.call(made, 0, move.to_sym, 1)
    [name, struck, failed.call]
  end]
end
results["IDENTIFY"] = {identify_moves}.map do |move|
  [move, {identified}.map do |held|
    made = battle.call(snorlax, level)
    target = made.battlers[1]
    target.effects[PBEffects.const_get(held)] = true if held
    $z_check_log = []
    use.call(made, 0, move.to_sym, 1)
    [held, failed.call, target.effects[PBEffects::Foresight], target.effects[PBEffects::MiracleEye]]
  end]
end
results["HELPING_HAND"] = {lock_cases}.map do |name, active, chose, moved|
  made = battle.call(snorlax, level)
  partner = made.battlers[2]
  partner.turncount = active
  made.choices[2] = chose ? [1, 0, partner.moves[0], 0] : [2, 0, nil, -1]
  partner.lastRoundMoved = moved ? made.turncount : -1
  $z_check_log = []
  use.call(made, 0, :HELPINGHAND, 2)
  [name, ZOfficial.helps(partner) > 0, failed.call]
end
results["HELPING_HAND_STACK"] = (0..{helping_hand_uses}).map do |uses|
  made = steady.call(snorlax, level)
  partner = made.battlers[2]
  made.choices[2] = [1, 0, partner.moves[0], 0]
  partner.lastRoundMoved = -1
  failures = (1..uses).map do
    $z_check_log = []
    use.call(made, 0, :HELPINGHAND, 2)
    failed.call
  end
  count = ZOfficial.helps(partner)
  helped = damage.call(made, 2, :TACKLE, 1)
  partner.effects[PBEffects::HelpingHand] = false
  power = PBMoveData.new(getConst(PBMoves, :TACKLE)).basedamage
  modifier = (ZAbilities::MODIFIER_BASE * {helping_hand_boost}**uses).to_i
  plain = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, :TACKLE)))
  plain.instance_variable_set(:@basedamage, (power * modifier + ZAbilities::MODIFIER_BASE / 2 - 1) / ZAbilities::MODIFIER_BASE)
  [uses, failures, count, helped, plain.pbCalcDamage(partner, made.battlers[1])]
end
results["SUBSTITUTE"] = ({screened} + {through}).map do |move|
  [move, {substitute_cases}.map do |name, substituted, infiltrating|
    made = battle.call(snorlax, level)
    user, target = made.battlers[0], made.battlers[1]
    user.ability = ability.call(:INFILTRATOR) if infiltrating
    user.item = item.call(:LEFTOVERS)
    target.effects[PBEffects::Substitute] = target.totalhp / 4 if substituted
    made.choices[1] = [1, 0, PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, :TACKLE))), 0]
    $z_check_log = []
    use.call(made, 0, move.to_sym, 1)
    landed = case move
             when "HEALBLOCK" then target.effects[PBEffects::HealBlock] > 0
             when "EMBARGO" then target.effects[PBEffects::Embargo] > 0
             when "TELEKINESIS" then target.effects[PBEffects::Telekinesis] > 0
             when "QUASH" then target.effects[PBEffects::Quash]
             else target.item == item.call(:LEFTOVERS) && user.item == 0
             end
    [name, landed, failed.call, target.effects[PBEffects::Substitute]]
  end]
end
results
""",
    """
failed = lambda { $z_check_log.any? { |line| line.include?("Pero falló") } }
held = lambda { |name| name ? item.call(name.to_sym) : 0 }
gift = item.call(:{gift_berry})
results["NATURAL_GIFT"] = {gift_cases}.map do |name, unnerve, protect, klutz|
  made = battle.call(snorlax, level)
  user, target = made.battlers[0], made.battlers[1]
  user.item = gift
  target.ability = ability.call(:UNNERVE) if unnerve
  user.ability = ability.call(:KLUTZ) if klutz
  target.effects[PBEffects::Protect] = true if protect
  $z_check_log = []
  use.call(made, 0, :NATURALGIFT, 1)
  [name, failed.call, user.item == gift, user.pokemon.itemRecycle == gift, target.totalhp - target.hp]
end
results["KNOCK_OFF"] = {knock_off_cases}.map do |name, holding, sticky|
  made = battle.call(snorlax, level)
  user, target = made.battlers[0], made.battlers[1]
  target.item = held.call(holding)
  target.ability = ability.call(:STICKYHOLD) if sticky
  knock_off = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, :KNOCKOFF)))
  [name, ZAbilities::MODIFIER_BASE, knock_off.pbModifyDamage(ZAbilities::MODIFIER_BASE, user, target)]
end
results["STEAL_EAT"] = {steal_eat_moves}.map do |move|
  [move, {steal_eat_cases}.map do |name, klutz, embargo|
    made = battle.call(snorlax, level)
    user, target = made.battlers[0], made.battlers[1]
    user.ability = ability.call(:KLUTZ) if klutz
    user.effects[PBEffects::Embargo] = 5 if embargo
    user.hp = user.totalhp / 2
    target.item = item.call(:{steal_eat_berry})
    $z_check_log = []
    use.call(made, 0, move.to_sym, 1)
    [name, target.item == 0, user.hp - user.totalhp / 2, user.totalhp]
  end]
end
results["INCINERATE"] = {incinerate_cases}.map do |name, sticky, mold|
  made = battle.call(snorlax, level)
  user, target = made.battlers[0], made.battlers[1]
  target.item = item.call(:{incinerate_berry})
  target.ability = ability.call(:STICKYHOLD) if sticky
  user.ability = ability.call(:MOLDBREAKER) if mold
  $z_check_log = []
  use.call(made, 0, :INCINERATE, 1)
  [name, target.item == 0, target.totalhp - target.hp]
end
recycled, holding = {recycle_items}.map { |name| item.call(name.to_sym) }
results["RECYCLE"] = [false, true].map do |holds|
  made = battle.call(snorlax, level)
  user = made.battlers[0]
  user.pokemon.itemRecycle = recycled
  user.item = holding if holds
  $z_check_log = []
  use.call(made, 0, :RECYCLE, -1)
  [holds, failed.call, user.item == (holds ? holding : recycled), user.pokemon.itemRecycle == recycled]
end
results
""",
    """
made_move = lambda { |made, move| PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move))) }
results["MULTI_HIT"] = [false, true].map do |skill|
  made = battle.call(snorlax, level)
  made.instance_variable_set(:@z_check_rolls, [])
  made.instance_variable_set(:@z_check_roll, 0)
  def made.pbRandom(x)
    @z_check_rolls.push(x)
    [@z_check_roll, x - 1].min
  end
  user = made.battlers[0]
  user.ability = ability.call(:SKILLLINK) if skill
  chosen = made_move.call(made, :{multi_hit})
  hits = []
  roll = 0
  loop do
    made.instance_variable_set(:@z_check_roll, roll)
    hits.push(chosen.pbNumHits(user))
    roll += 1
    break if roll >= made.instance_variable_get(:@z_check_rolls).max
  end
  [skill, made.instance_variable_get(:@z_check_rolls).uniq, hits]
end
results["TRIPLE_KICK"] = {triple_kick_cases}.map do |name, skill, dice|
  made = battle.call(snorlax, level)
  def made.pbRandom(x)
    0
  end
  user, target = made.battlers[0], made.battlers[1]
  user.ability = ability.call(:SKILLLINK) if skill
  user.item = item.call(:LOADEDDICE) if dice
  chosen = made_move.call(made, :TRIPLEKICK)
  chosen.pp = -1
  $z_check_hits = 0
  def chosen.pbAccuracyCheck(attacker, opponent)
    $z_check_hits += 1
    super
  end
  chosen.instance_variable_set(:@z_check_calcs, 0)
  def chosen.pbCalcDamage(attacker, opponent, *args)
    @z_check_calcs += 1
    super
  end
  user.pbUseMove([1, -1, chosen, 1], false)
  [name, $z_check_hits, chosen.instance_variable_get(:@z_check_calcs)]
end
results["SECRET_POWER"] = {secret_power_cases}.map do |name, terrain, held, floored|
  made = battle.call(snorlax, level)
  made.environment = PBEnvironment::{secret_power_environment}
  made.field.effects[PBEffects.const_get(terrain.to_sym)] = 5 if terrain
  user, target = made.battlers[0], made.battlers[1]
  target.ability = ability.call(held.to_sym) if held
  target.stages[getConst(PBStats, floored.to_sym)] = {secret_power_stage} if floored
  made_move.call(made, :SECRETPOWER).pbAdditionalEffect(user, target)
  status = target.status == 0 ? nil : getConstantName(PBStatuses, target.status)
  [name, status, {secret_power_stages}.map { |stat| target.stages[getConst(PBStats, stat.to_sym)] }]
end
results["RECOIL"] = {recoil_moves}.map do |move|
  made = battle.call(snorlax, level)
  user, target = made.battlers[0], made.battlers[1]
  chosen = made_move.call(made, move.to_sym)
  losses = {recoil_damages}.map do |dealt|
    user.hp = user.totalhp
    turneffects = []
    turneffects[PBEffects::TotalDamage] = dealt
    chosen.pbEffectAfterHit(user, target, turneffects)
    user.totalhp - user.hp
  end
  user.hp = user.totalhp
  use.call(made, 0, move.to_sym, 1)
  live = [target.totalhp - target.hp, user.totalhp - user.hp]
  user.hp = user.totalhp
  user.ability = ability.call(:ROCKHEAD)
  turneffects = []
  turneffects[PBEffects::TotalDamage] = {recoil_damages}.last
  chosen.pbEffectAfterHit(user, target, turneffects)
  [move, user.totalhp, losses, live, user.totalhp - user.hp]
end
results
""",
    """
made = battle.call(snorlax, level)
wisher = made.battlers[0]
results["WISH"] = {heal_totals}.map do |total|
  wisher.instance_variable_set(:@totalhp, total)
  wisher.hp = 1
  wisher.effects[PBEffects::Wish] = 0
  use.call(made, 0, :WISH, -1)
  [total, wisher.effects[PBEffects::WishAmount]]
end
results["WEATHER_HEAL"] = {weather_heals}.map do |move|
  [move, {weather_heal_weathers}.map do |weather|
    made = battle.call(snorlax, level)
    made.weather = weather ? getConst(PBWeather, weather.to_sym) : 0
    holder = {weather_heal_holders}.find { |name, _| name == weather }
    made.battlers[1].ability = ability.call(holder[1].to_sym) if holder
    user = made.battlers[0]
    [weather, {heal_totals}.map do |total|
      user.instance_variable_set(:@totalhp, total)
      user.hp = 1
      use.call(made, 0, move.to_sym, -1)
      [total, user.hp - 1]
    end, made.weather == (weather ? getConst(PBWeather, weather.to_sym) : 0)]
  end]
end
results["HEAL_PULSE"] = [false, true].map do |launcher|
  made = battle.call(snorlax, level)
  user, target = made.battlers[0], made.battlers[1]
  user.ability = ability.call(:MEGALAUNCHER) if launcher
  [launcher, {heal_totals}.map do |total|
    target.instance_variable_set(:@totalhp, total)
    target.hp = 1
    use.call(made, 0, :HEALPULSE, 1)
    [total, target.hp - 1]
  end]
end
results
""",
    """
made_move = lambda { |made, move| PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move))) }
results["GRAVITY"] = {gravity_moves}.map do |move|
  [move, {gravity_cases}.map do |name, gravity, evasion, foresight|
    made = battle.call(snorlax, level)
    made.field.effects[PBEffects::Gravity] = 5 if gravity
    user, target = made.battlers[0], made.battlers[1]
    target.stages[PBStats::EVASION] = evasion.to_i
    target.effects[PBEffects::Foresight] = foresight
    chosen = made_move.call(made, move.to_sym)
    made.instance_variable_set(:@z_check_roll, 0)
    def made.pbRandom(x)
      @z_check_roll
    end
    hits = (0...{hundred}).select do |roll|
      made.instance_variable_set(:@z_check_roll, roll)
      chosen.pbAccuracyCheck(user, target)
    end
    [name, chosen.accuracy, hits.size, made.field.effects[PBEffects::Gravity]]
  end]
end
results["GRASSY_HEAL"] = {grassy_two_turns}.map do |move|
  made = battle.call(snorlax, level)
  made.field.effects[PBEffects::GrassyTerrain] = 5
  healed, control = made.battlers[0], made.battlers[1]
  healed.effects[PBEffects::TwoTurnAttack] = getConst(PBMoves, move.to_sym) if move
  made.battlers.each { |battler| battler.hp = battler.totalhp / 2 }
  made.pbEndOfRoundPhase
  [move, healed.totalhp, healed.hp - healed.totalhp / 2, control.totalhp, control.hp - control.totalhp / 2]
end
results["MISTY"] = {misty_cases}.map do |name, terrain, held, breaker, move|
  made = battle.call(snorlax, level)
  made.field.effects[PBEffects::MistyTerrain] = 5 if terrain
  user, target = made.battlers[0], made.battlers[1]
  target.ability = ability.call(held.to_sym) if held
  user.ability = ability.call(:MOLDBREAKER) if breaker
  target.effects[PBEffects::TwoTurnAttack] = getConst(PBMoves, move.to_sym) if move
  can = target.pbCanConfuse?(user, false, made_move.call(made, :CONFUSERAY))
  [name, can, target.pbCanConfuseSelf?(false), target.effects[PBEffects::Confusion]]
end
made = battle.call(snorlax, level)
made.field.effects[PBEffects::MistyTerrain] = 5
use.call(made, 0, :CONFUSERAY, 1)
results["MISTY_USED"] = [made.battlers[1].effects[PBEffects::Confusion], $z_check_log.dup]
results["PSYCHIC_TERRAIN"] = {psychic_cases}.map do |name, index, move|
  made = battle.call(snorlax, level)
  made.field.effects[PBEffects::PsychicTerrain] = 5
  target = made.battlers[index.to_i]
  target.effects[PBEffects::TwoTurnAttack] = getConst(PBMoves, move.to_sym) if move
  use.call(made, 0, :QUICKATTACK, index.to_i)
  [name, lost.call(made, index.to_i), $z_check_log.dup]
end
results
""",
    """
made_move = lambda { |made, move| PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move))) }
pledge_texts = ZOfficial::PLEDGE_SIDES.values.map { |row| row[3, 2] }.flatten
pledge_effects = [:SeaOfFire, :Rainbow, :Swamp]
pledge_sides = lambda do |made|
  (0...2).map { |side| pledge_effects.map { |name| [name.to_s, made.sides[side].effects[PBEffects.const_get(name)]] } }
end
pledge_round = lambda do |first, second, typed, setup|
  made = steady.call(snorlax, level)
  user, partner, target = made.battlers[0], made.battlers[2], made.battlers[1]
  opening = made_move.call(made, first.to_sym)
  closing = made_move.call(made, second.to_sym)
  opening.pp = -1
  closing.pp = -1
  made.choices[0] = [1, 0, opening, 1]
  made.choices[2] = [1, 0, closing, 1]
  target.effects[PBEffects::Protect] = true if setup == "protect"
  target.stages[PBStats::EVASION] = 6 if setup == "evasion"
  made.sides[0].effects[PBEffects::Rainbow] = {pledge_up} if setup == "up"
  made.sides[1].effects[PBEffects::SeaOfFire] = {pledge_up} if setup == "up"
  made.sides[1].effects[PBEffects::Swamp] = {pledge_up} if setup == "up"
  before = pledge_sides.call(made)
  user.pbUseMove([1, -1, opening, 1], false)
  first_read = [lost.call(made, 1), partner.effects[PBEffects::MoveNext], partner.effects[PBEffects::FirstPledge],
                $z_check_log.dup]
  target.effects[PBEffects::Protect] = false
  target.stages[PBStats::EVASION] = 0
  target.hp = target.totalhp
  user.hp = 0 if setup == "fainted"
  $z_check_log = []
  partner.pbUseMove([1, -1, closing, 1], false)
  closed = [lost.call(made, 1), closing.pbBaseDamage(closing.basedamage, partner, target),
            getConstantName(PBTypes, closing.pbType(closing.type, partner, target)), partner.effects[PBEffects::FirstPledge],
            $z_check_log.any? { |line| pledge_texts.include?(line) }]
  after = pledge_sides.call(made)
  stab = typed ? [closing.pbCalcDamage(partner, target)] : []
  if typed
    partner.type1 = partner.type2 = getConst(PBTypes, typed.to_sym)
    stab.push(closing.pbCalcDamage(partner, target))
  end
  [first_read, closed, before, after, format("%03X", opening.function), stab]
end
results["PLEDGES"] = {pledges}.map do |first|
  [first, {pledges}.map do |second|
    [second, {pledge_cases}.map do |name, setup|
      [name, pledge_round.call(first, second, {pledge_typed}[[first, second].sort.join(",")], setup)]
    end]
  end]
end
results["PLEDGE_ALONE"] = {pledges}.map do |move|
  [move, pledge_round.call("TACKLE", move, {pledge_own}[move], nil)]
end
results["SEA_OF_FIRE"] = {sea_cases}.map do |name, weather, held, fire|
  made = battle.call(snorlax, level)
  made.sides[1].effects[PBEffects::SeaOfFire] = {pledge_turns}
  if weather
    made.weather = getConst(PBWeather, weather.to_sym)
    made.weatherduration = 5
  end
  made.battlers[1].ability = ability.call(held.to_sym) if held
  made.battlers[1].type1 = made.battlers[1].type2 = getConst(PBTypes, :FIRE) if fire
  made.battlers[2].ability = ability.call(:{primal_holder}) if weather == "{primal_weather}"
  raised = nil
  begin
    made.pbEndOfRoundPhase
  rescue StandardError => error
    raised = error.class.name + ": " + error.message
  end
  [name, (0...4).map { |index| [made.battlers[index].totalhp, lost.call(made, index)] },
   made.sides[1].effects[PBEffects::SeaOfFire], made.weather == (weather ? getConst(PBWeather, weather.to_sym) : 0), raised]
end
results["SWAMP"] = {swamp_cases}.map do |name, swamp, paralysed|
  made = battle.call(snorlax, level)
  speeder = made.battlers[1]
  speeder.speed = {swamp_speed}
  speeder.status = PBStatuses::PARALYSIS if paralysed
  made.sides[1].effects[PBEffects::Swamp] = {pledge_turns} if swamp
  [name, speeder.pbSpeed, made.sides[1].effects[PBEffects::Swamp]]
end
$z_check_added = 0
added_at = lambda do |move, roll, rainbow, serene|
  made = battle.call(snorlax, level)
  made.instance_variable_set(:@z_check_roll, roll)
  def made.rand(x)
    x == {hundred} ? @z_check_roll : x - 1
  end
  user = made.battlers[0]
  user.ability = serene ? ability.call(:SERENEGRACE) : 0
  made.sides[0].effects[PBEffects::Rainbow] = {pledge_turns} if rainbow
  chosen = made_move.call(made, move.to_sym)
  chosen.pp = -1
  def chosen.pbAdditionalEffect(attacker, opponent)
    $z_check_added += 1
  end
  $z_check_added = 0
  user.pbUseMove([1, -1, chosen, 1], false)
  [$z_check_added, chosen.addlEffect]
end
results["RAINBOW"] = {rainbow_cases}.map do |move, rainbow, serene, roll|
  [move, rainbow, serene, roll, added_at.call(move, roll.to_i, rainbow, serene)]
end
rainbow_fang = lambda do |rolls, serene|
  made = battle.call(snorlax, level)
  made.instance_variable_set(:@z_check_rolls, rolls.dup)
  def made.rand(x)
    return x - 1 unless x == {hundred}
    @z_check_rolls.empty? ? x - 1 : @z_check_rolls.shift
  end
  made.battlers[0].ability = serene ? ability.call(:SERENEGRACE) : 0
  made.sides[0].effects[PBEffects::Rainbow] = {pledge_turns}
  use.call(made, 0, :{rainbow_fang}, 1)
  target = made.battlers[1]
  [target.status, target.effects[PBEffects::Flinch]]
end
results["RAINBOW_FANG"] = [PBStatuses::PARALYSIS, {rainbow_fang_cases}.map do |serene, status_roll, flinch_roll|
  [serene, status_roll, flinch_roll, rainbow_fang.call([status_roll, flinch_roll], serene)]
end]
results
""",
    """
veil_sides = lambda { |made| made.sides.map { |side| [side.z_aurora_veil, side.effects[PBEffects::Reflect], side.effects[PBEffects::LightScreen]] } }
results["AURORA_VEIL_USE"] = {veil_use_cases}.map do |name, weather, held, setup|
  made = battle.call(snorlax, level)
  if weather
    made.weather = getConst(PBWeather, weather.to_sym)
    made.weatherduration = 5
  end
  made.battlers[0].item = item.call(held.to_sym) if held
  made.sides[0].z_aurora_veil = {veil_up} if setup == "veil"
  made.sides[0].effects[PBEffects::Reflect] = {veil_screen} if setup == "reflect"
  made.battlers[1].ability = ability.call(:CLOUDNINE) if setup == "cloudnine"
  use.call(made, 0, :AURORAVEIL, -1)
  [name, veil_sides.call(made), $z_check_log.include?("¡Pero falló!"), $z_check_log.dup]
end
results["AURORA_VEIL_DAMAGE"] = {veil_damage_cases}.map do |name, move, user, target, setup, reduced|
  made = steady.call(snorlax, strong)
  made.doublebattle = false if setup == "single"
  side = made.battlers[target].pbOwnSide
  side.effects[PBEffects::Reflect] = {veil_screen} if setup == "reflect"
  side.effects[PBEffects::LightScreen] = {veil_screen} if setup == "lightscreen"
  made.battlers[user].ability = ability.call(:INFILTRATOR) if setup == "infiltrator"
  plain = damage.call(made, user, move.to_sym, target)
  side.z_aurora_veil = {veil_turns}
  veiled = damage.call(made, user, move.to_sym, target)
  [name, plain, veiled, side.z_aurora_veil, made.battlers[target].damagestate.critical]
end
results["AURORA_VEIL_ROUND"] = {veil_rounds}.map do |turns|
  made = battle.call(snorlax, level)
  made.sides.each { |side| side.z_aurora_veil = turns }
  made.pbEndOfRoundPhase
  [turns, made.sides.map { |side| side.z_aurora_veil }, ZOfficial::VEIL_END_TEXTS.map { |text| $z_check_log.include?(text) }]
end
results["AURORA_VEIL_BREAK"] = {veil_breakers}.map do |move|
  made = steady.call(snorlax, strong)
  made.sides.each { |side| side.z_aurora_veil = {veil_turns} }
  use.call(made, 0, move.to_sym, 1)
  [move, made.sides.map { |side| side.z_aurora_veil }, lost.call(made, 1) > 0,
   $z_check_log.include?(ZOfficial::VEIL_BREAK_TEXTS[0])]
end
results["SCREEN_DAMAGE"] = {screen_damage_cases}.map do |name, move, user, target, screen, setup, reduced|
  made = steady.call(snorlax, strong)
  made.doublebattle = false if setup == "single"
  made.battlers[user].ability = ability.call(:INFILTRATOR) if setup == "infiltrator"
  side = made.battlers[target].pbOwnSide
  side.z_aurora_veil = {veil_turns} if setup == "veil"
  plain = damage.call(made, user, move.to_sym, target)
  side.effects[screen == "reflect" ? PBEffects::Reflect : PBEffects::LightScreen] = {veil_screen}
  screened = damage.call(made, user, move.to_sym, target)
  [name, plain, screened, made.battlers[target].damagestate.critical]
end
results["FINAL_TIE"] = {final_tie_cases}.map do |name, move, screen, battle_kind, ties|
  made = steady.call(snorlax, strong)
  made.doublebattle = battle_kind == "double"
  user = made.battlers[0]
  made.battlers[1].defense = {final_tie_guard}
  made.battlers[1].spdef = {final_tie_guard}
  side = made.battlers[1].pbOwnSide
  at = lambda do |stat|
    user.attack = stat
    user.spatk = stat
    damage.call(made, 0, move.to_sym, 1)
  end
  plain = nil
  ties.each do |tie|
    low = 1
    high = {final_tie_top}
    while low < high
      middle = (low + high) / 2
      if at.call(middle) >= tie
        high = middle
      else
        low = middle + 1
      end
    end
    plain = at.call(low)
    break if plain == tie
  end
  case screen
  when "veil" then side.z_aurora_veil = {veil_turns}
  when "reflect" then side.effects[PBEffects::Reflect] = {veil_screen}
  else side.effects[PBEffects::LightScreen] = {veil_screen}
  end
  [name, plain, damage.call(made, 0, move.to_sym, 1), made.battlers[1].damagestate.calcdamage]
end
confused = lambda { |made| PokeBattle_Confusion.new(made, nil).pbCalcDamage(made.battlers[0], made.battlers[0]) }
confusion_battle = steady.call(snorlax, strong)
confusion_plain = confused.call(confusion_battle)
confusion_battle.sides[0].effects[PBEffects::Reflect] = {veil_screen}
results["SCREEN_CONFUSION"] = [confusion_plain, confused.call(confusion_battle)]
break_texts = ZOfficial::SCREEN_BREAK_TEXTS.flatten + ZOfficial::VEIL_BREAK_TEXTS
broken = lambda do |made, move, target|
  chosen = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move.to_sym)))
  chosen.pp = -1
  made.battlers[0].pbUseMove([1, -1, chosen, target], false)
  lost.call(made, target)
end
results["SCREEN_BREAK"] = {screen_breaks}.map do |move, immune, setup|
  target = setup == "ally" ? 2 : 1
  made = steady.call(snorlax, level)
  foe = made.battlers[target]
  side = foe.pbOwnSide
  side.effects[PBEffects::Reflect] = {veil_screen}
  side.effects[PBEffects::LightScreen] = {veil_screen}
  side.z_aurora_veil = {veil_turns}
  case setup
  when "miss" then made.battlers[0].stages[PBStats::ACCURACY] = -6
  when "immune" then foe.type1 = foe.type2 = getConst(PBTypes, immune.to_sym)
  when "protect" then foe.effects[PBEffects::Protect] = true
  when "fly" then foe.effects[PBEffects::TwoTurnAttack] = getConst(PBMoves, :FLY)
  end
  hit = broken.call(made, move, target)
  said = break_texts.map { |text| $z_check_log.index(text) }
  left = [side.effects[PBEffects::Reflect], side.effects[PBEffects::LightScreen], side.z_aurora_veil]
  log = $z_check_log.dup
  foe.hp = foe.totalhp
  plain = broken.call(made, move, target)
  [move, setup, left, hit, plain, said, log]
end
results
""",
    """
stat_stages = lambda { |battler| [:ATTACK, :SPATK, :SPEED].map { |name| battler.stages[getConst(PBStats, name)] } }
results["STAT_SOURCE"] = {source_cases}.map do |move, setup, start|
  made = steady.call(snorlax, level)
  user, target = made.battlers[0], made.battlers[1]
  user.hp = 1
  target.stages[PBStats::ATTACK] = start.to_i
  case setup
  when "plain" then nil
  when "SUBSTITUTE" then target.effects[PBEffects::Substitute] = target.totalhp / 4
  when "MIST" then target.pbOwnSide.effects[PBEffects::Mist] = 5
  when "STEEL" then target.type1 = target.type2 = getConst(PBTypes, :STEEL)
  when "CORROSION"
    target.type1 = target.type2 = getConst(PBTypes, :STEEL)
    user.ability = ability.call(:CORROSION)
  when "FLOWERVEIL"
    target.type1 = target.type2 = getConst(PBTypes, :GRASS)
    target.ability = ability.call(:FLOWERVEIL)
  else target.ability = ability.call(setup.to_sym)
  end
  attack = target.attack
  $z_check_log = []
  use.call(made, 0, move.to_sym, 1)
  [move, setup, start.to_i, stat_stages.call(target), target.status == PBStatuses::POISON, user.hp - 1, attack,
   user.totalhp - 1, $z_check_log.include?("¡Pero falló!")]
end
results["VENOM_DRENCH"] = {venom_cases}.map do |first, second|
  made = steady.call(snorlax, level)
  foes = [made.battlers[1], made.battlers[3]]
  foes.zip([first, second]).each do |foe, state|
    foe.status = state == "healthy" ? 0 : PBStatuses::POISON
    foe.statusCount = state == "toxic" ? 1 : 0
  end
  $z_check_log = []
  use.call(made, 0, :VENOMDRENCH, 1)
  [first, second, foes.map { |foe| stat_stages.call(foe) }, $z_check_log.include?("¡Pero falló!")]
end
storm_chance = PBMoveData.new(getConst(PBMoves, :DIAMONDSTORM)).addlEffect
results["DIAMOND_STORM"] = [[storm_chance - 1, storm_chance], [storm_chance, storm_chance - 1]].map do |rolls|
  made = battle.call(snorlax, level)
  made.instance_variable_set(:@z_check_rolls, rolls.dup)
  made.instance_variable_set(:@z_check_drawn, 0)
  def made.rand(x)
    return x - 1 unless x == {hundred}
    @z_check_drawn += 1
    @z_check_rolls.empty? ? x - 1 : @z_check_rolls.shift
  end
  made.battlers[0].ability = ability.call(:NOGUARD)
  use.call(made, 0, :DIAMONDSTORM, 1)
  [storm_chance, rolls, made.instance_variable_get(:@z_check_drawn), made.battlers[0].stages[PBStats::DEFENSE],
   [1, 3].map { |index| made.battlers[index].hp < made.battlers[index].totalhp }]
end
results["FELL_STINGER"] = [true, false].map do |knocked|
  made = steady.call(snorlax, level)
  made.battlers[1].hp = 1 if knocked
  use.call(made, 0, :FELLSTINGER, 1)
  [knocked, made.battlers[1].isFainted?, made.battlers[0].stages[PBStats::ATTACK]]
end
results["RAPID_SPIN"] = ["foe", "substitute", "disguise"].map do |setup|
  disguise = setup == "disguise"
  spin = steady.call(disguise ? [:SNORLAX, :MIMIKYU, :SNORLAX, :SNORLAX] : snorlax, level)
  spinner, foe = spin.battlers[0], spin.battlers[1]
  spinner.pbOwnSide.effects[PBEffects::Spikes] = 3
  spinner.effects[PBEffects::LeechSeed] = 1
  foe.effects[PBEffects::Substitute] = foe.totalhp / 4 if setup == "substitute"
  if disguise
    foe.ability = ability.call(:DISGUISE)
    foe.type1 = foe.type2 = getConst(PBTypes, :NORMAL)
  end
  use.call(spin, 0, :RAPIDSPIN, 1)
  [setup, spinner.stages[PBStats::SPEED], spinner.pbOwnSide.effects[PBEffects::Spikes],
   spinner.effects[PBEffects::LeechSeed], lost.call(spin, 1),
   setup == "substitute" && foe.effects[PBEffects::Substitute] < foe.totalhp / 4, foe.form]
end
bide = steady.call(snorlax, level)
4.times { |index| bide.choices[index] = [0, 0, nil, -1] }
bider = bide.battlers[0]
cast.call(bide, 0, :BIDE, 1)
use.call(bide, 1, :TACKLE, 0)
after_hit = [bider.effects[PBEffects::BideTarget], bider.effects[PBEffects::BideDamage]]
bider.effects[PBEffects::Substitute] = bider.totalhp / 4
use.call(bide, 3, :TACKLE, 0)
after_substitute = [bider.effects[PBEffects::BideTarget], bider.effects[PBEffects::BideDamage],
                    bider.effects[PBEffects::Substitute] < bider.totalhp / 4]
2.times { cast.call(bide, 0, :BIDE, 1) }
results["BIDE"] = [after_hit, after_substitute, lost.call(bide, 0), lost.call(bide, 1), lost.call(bide, 3)]
results["PARTING_SHOT"] = {parting_cases}.map do |setup|
  made = steady.call(snorlax, level)
  def made.pbCanChooseNonActive?(index)
    true
  end
  user, target = made.battlers[0], made.battlers[1]
  case setup
  when "plain" then nil
  when "SUBSTITUTE" then target.effects[PBEffects::Substitute] = target.totalhp / 4
  when "MIST" then target.pbOwnSide.effects[PBEffects::Mist] = 5
  when "floor" then target.stages[PBStats::ATTACK] = target.stages[PBStats::SPATK] = -6
  when "SOUNDPROOF_MOLDBREAKER"
    target.ability = ability.call(:SOUNDPROOF)
    user.ability = ability.call(:MOLDBREAKER)
  else target.ability = ability.call(setup.to_sym)
  end
  $z_check_log = []
  ret = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, :PARTINGSHOT))).pbEffect(user, target)
  [setup, stat_stages.call(target)[0, 2], user.effects[PBEffects::Uturn], ret]
end
results
""",
    """
made_move = lambda { |made, move| PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move))) }
type_id = lambda { |name| getConst(PBTypes, name.to_sym) }
typed_as = lambda { |battler, types| battler.type1, battler.type2 = type_id.call(types[0]), type_id.call(types[1]) }
results["TYPE_CHART"] = {chart_types}.map do |name|
  [name, [:GROUND, :FIGHTING, :FLYING].map { |attack| PBTypes.getEffectiveness(getConst(PBTypes, attack), type_id.call(name)) }]
end
results["GROUND_POWER"] = {ground_moves}.map do |move|
  made = steady.call(snorlax, strong)
  user, target = made.battlers[0], made.battlers[1]
  chosen = made_move.call(made, move.to_sym)
  plain = damage.call(made, 0, move.to_sym, 1)
  target.effects[PBEffects::TwoTurnAttack] = getConst(PBMoves, :FLY)
  flying = damage.call(made, 0, move.to_sym, 1)
  [move, plain, flying, chosen.pbBaseDamage(chosen.basedamage, user, target), chosen.basedamage,
   chosen.z_official_smack_down_power(chosen.basedamage, user, target)]
end
results["GROUNDING"] = {ground_moves}.map do |move|
  [move, {ground_setups}.map do |setup|
    made = steady.call(snorlax, level)
    target = made.battlers[1]
    typed_as.call(target, ["FLYING", "FLYING"]) if setup.index("FLYING") == 0
    case setup
    when "LEVITATE" then target.ability = ability.call(:LEVITATE)
    when "FLY", "BOUNCE" then target.effects[PBEffects::TwoTurnAttack] = getConst(PBMoves, setup.to_sym)
    when "MAGNETRISE" then target.effects[PBEffects::MagnetRise] = 5
    when "TELEKINESIS" then target.effects[PBEffects::Telekinesis] = 3
    when "FLYING_IRONBALL" then target.item = item.call(:IRONBALL)
    when "FLYING_INGRAIN" then target.effects[PBEffects::Ingrain] = true
    when "FLYING_GRAVITY" then made.field.effects[PBEffects::Gravity] = 5
    when "FLYING_ROOST" then target.effects[PBEffects::Roost] = true
    when "FLYING_SUBSTITUTE" then target.effects[PBEffects::Substitute] = target.totalhp / 4
    end
    $z_check_log = []
    use.call(made, 0, move.to_sym, 1)
    hit = target.hp < target.totalhp || setup == "FLYING_SUBSTITUTE"
    [setup, target.effects[PBEffects::SmackDown], target.effects[PBEffects::TwoTurnAttack],
     target.effects[PBEffects::MagnetRise], target.effects[PBEffects::Telekinesis], hit,
     $z_check_log.count { |line| line == _INTL(ZOfficial::SMACK_DOWN_TEXT, target.pbThis) }]
  end]
end
risen = steady.call(snorlax, level)
use.call(risen, 0, :SMACKDOWN, 1)
use.call(risen, 1, :MAGNETRISE, -1)
results["SMACK_DOWN_RISE"] = [risen.battlers[1].effects[PBEffects::SmackDown], risen.battlers[1].effects[PBEffects::MagnetRise]]
results["ARROWS_TYPE"] = {arrows_types}.map do |types|
  [types, {arrows_states}.map do |state|
    made = steady.call(snorlax, level)
    user, target = made.battlers[0], made.battlers[1]
    typed_as.call(target, types)
    case state
    when "LEVITATE" then target.ability = ability.call(:LEVITATE)
    when "SMACKDOWN" then target.effects[PBEffects::SmackDown] = true
    when "GRAVITY" then made.field.effects[PBEffects::Gravity] = 5
    when "IRONBALL" then target.item = item.call(:IRONBALL)
    when "ROOST" then target.effects[PBEffects::Roost] = true
    end
    target.item = item.call(:RINGTARGET) if state.index("RINGTARGET") == 0
    target.effects[PBEffects::MagnetRise] = 5 if state == "RINGTARGET_MAGNETRISE"
    target.effects[PBEffects::Telekinesis] = 3 if state == "RINGTARGET_TELEKINESIS"
    target.ability = ability.call(:LEVITATE) if state.index("RINGTARGET_LEVITATE") == 0
    user.ability = ability.call(:MOLDBREAKER) if state == "RINGTARGET_LEVITATE_MOLDBREAKER"
    chosen = made_move.call(made, :{thousand_arrows})
    [state, chosen.pbTypeModifier(chosen.type, user, target)]
  end]
end
results["PRESS_TYPE"] = {press_types}.map do |types|
  made = steady.call(snorlax, level)
  typed_as.call(made.battlers[1], types)
  chosen = made_move.call(made, :FLYINGPRESS)
  [types, chosen.pbTypeModifier(chosen.type, made.battlers[0], made.battlers[1]),
   chosen.pbModifyDamage(4096, made.battlers[0], made.battlers[1]),
   chosen.z_official_flying_press_damage(4096, made.battlers[0], made.battlers[1])]
end
pressing = steady.call(snorlax, strong)
results["PRESS_DAMAGE"] = {press_damage_types}.map do |name|
  typed_as.call(pressing.battlers[1], [name, name])
  pressing.battlers[0].item = 0
  plain = damage.call(pressing, 0, :FLYINGPRESS, 1)
  pressing.battlers[0].item = item.call(:EXPERTBELT)
  [name, plain, damage.call(pressing, 0, :FLYINGPRESS, 1)]
end
results["PRESS_GRAVITY"] = [false, true].map do |gravity|
  made = steady.call(snorlax, level)
  made.field.effects[PBEffects::Gravity] = 5 if gravity
  typed_as.call(made.battlers[1], ["GRASS", "GRASS"])
  $z_check_log = []
  use.call(made, 0, :FLYINGPRESS, 1)
  [gravity, lost.call(made, 1), $z_check_log.any? { |line| line.include?("gravedad") },
   $z_check_log.include?("¡Es super efectivo!")]
end
results["TELEKINESIS"] = {telekinesis_cases}.map do |species, pokemon, form|
  made = steady.call([:SNORLAX, species.to_sym, :SNORLAX, :SNORLAX], level)
  target = made.battlers[1]
  target.pokemon.item = item.call(:{telekinesis_stone}) if species == "{telekinesis_mega}"
  target.pokemon.form = form.to_i
  target.form = form.to_i
  $z_check_log = []
  use.call(made, 0, :TELEKINESIS, 1)
  [species, pokemon, target.pokemon.form, target.effects[PBEffects::Telekinesis],
   $z_check_log.include?(_INTL("No afecta a {1}...", target.pbThis(true)))]
end
mega = steady.call([:SNORLAX, :{telekinesis_mega}, :SNORLAX, :SNORLAX], level)
mega.battlers[1].pokemon.item = item.call(:{telekinesis_stone})
mega.battlers[1].item = item.call(:{telekinesis_stone})
mega.battlers[1].effects[PBEffects::Telekinesis] = 3
mega.pbMegaEvolve(1)
results["TELEKINESIS_MEGA"] = [mega.battlers[1].pokemon.form, mega.battlers[1].effects[PBEffects::Telekinesis]]
results["REDIRECT"] = {redirect_moves}.map do |move|
  [move, {redirect_setups}.map do |setup|
    made = steady.call(snorlax, level)
    user = made.battlers[0]
    case setup
    when "GRASS" then typed_as.call(user, ["GRASS", "GRASS"])
    when "OVERCOAT" then user.ability = ability.call(:OVERCOAT)
    end
    use.call(made, 1, move.to_sym, -1)
    use.call(made, 0, :TACKLE, 3)
    [setup, lost.call(made, 1), lost.call(made, 3), made.battlers[1].effects[PBEffects::FollowMe]]
  end]
end
drain_hit = lambda do |move, hp, substitute, ooze, setup|
  made = steady.call(snorlax, ooze ? level : strong)
  user, target = made.battlers[0], made.battlers[1]
  chosen = made_move.call(made, move.to_sym)
  if chosen.function == 0xDE
    target.status = PBStatuses::SLEEP
    target.statusCount = 3
  end
  target.ability = ability.call(:LIQUIDOOZE) if ooze
  user.ability = ability.call(:MAGICGUARD) if setup == "MAGICGUARD"
  user.item = item.call(:BIGROOT) if setup == "BIGROOT"
  target.effects[PBEffects::Substitute] = substitute if substitute
  target.hp = hp if hp
  user.hp = ooze ? user.totalhp : {drain_user_hp}
  before = user.hp
  held = target.hp
  $z_check_log = []
  chosen.pbEffect(user, target)
  dealt = substitute ? substitute - target.effects[PBEffects::Substitute] : held - target.hp
  [move, format("%03X", chosen.function), hp, substitute, ooze, setup, dealt, user.hp - before,
   $z_check_log.any? { |line| line.include?("Lodo") || line.include?("lodo") }]
end
results["DRAIN"] = {drain_moves}.map do |move|
  cases = {drain_hps}.map { |hp| drain_hit.call(move, hp, nil, false, nil) }
  cases.push(drain_hit.call(move, nil, {drain_substitute}, false, nil))
  cases.push(drain_hit.call(move, nil, nil, true, nil))
  cases += {drain_hps}.map { |hp| drain_hit.call(move, hp, nil, false, "BIGROOT") }
  cases.push(drain_hit.call(move, nil, nil, true, "BIGROOT"))
  cases.push(drain_hit.call(move, nil, nil, true, "MAGICGUARD"))
  cases.push(drain_hit.call(move, {drain_fainted_hp}, nil, true, nil))
end
results
""",
    """
made_move = lambda { |made, move| PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move))) }
both_stages = lambda { |battler| [battler.stages[PBStats::DEFENSE], battler.stages[PBStats::SPDEF]] }
stockpiled = lambda do |layers, raised|
  made = steady.call(snorlax, level)
  user = made.battlers[0]
  [PBStats::DEFENSE, PBStats::SPDEF].each { |stat| user.stages[stat] = 6 } unless raised
  layers.times { use.call(made, 0, :{stockpile}, -1) }
  made
end
ended = lambda { |user| $z_check_log.count { |line| line == _INTL(ZOfficial::STOCKPILE_END_TEXT, user.pbThis) } }
results["SPIT_UP"] = {spit_up_setups}.map do |setup|
  made = stockpiled.call({stockpile_layers}, true)
  user, target = made.battlers[0], made.battlers[1]
  case setup
  when "GHOST" then target.type1 = target.type2 = getConst(PBTypes, :GHOST)
  when "PROTECT" then target.effects[PBEffects::Protect] = true
  end
  layers = user.effects[PBEffects::Stockpile]
  raised = both_stages.call(user)
  $z_check_log = []
  use.call(made, 0, :{spit_up}, 1)
  [setup, layers, raised, lost.call(made, 1), user.effects[PBEffects::Stockpile], both_stages.call(user), ended.call(user)]
end
results["SWALLOW"] = (1..{swallow_layers}).map do |layers|
  {swallow_totals}.map do |total|
    made = stockpiled.call(layers, true)
    user = made.battlers[0]
    user.instance_variable_set(:@totalhp, total)
    user.hp = 1
    $z_check_log = []
    use.call(made, 0, :{swallow}, -1)
    [layers, total, user.hp - 1, user.effects[PBEffects::Stockpile], both_stages.call(user), ended.call(user)]
  end
end
results["SWALLOW_FULL"] = [true, false].map do |raised|
  made = stockpiled.call(1, raised)
  user = made.battlers[0]
  before = both_stages.call(user)
  $z_check_log = []
  use.call(made, 0, :{swallow}, -1)
  [raised, before, user.hp == user.totalhp, user.effects[PBEffects::Stockpile], both_stages.call(user), ended.call(user)]
end
results["FUTURE"] = {future_moves}.map do |move|
  [move, [false, true].map do |fainted|
    made = steady.call(snorlax, level)
    use.call(made, 0, move.to_sym, 1)
    target = made.battlers[1]
    if fainted
      made.battlers[0].hp = 0
      made.battlers[0].pokemon.hp = 0
    end
    $z_check_log = []
    rounds = 0
    while target.effects[PBEffects::FutureSight] > 0 && rounds < 5
      made.pbEndOfRoundPhase
      rounds += 1
    end
    [fainted, rounds, lost.call(made, 1), $z_check_log.include?(_INTL(ZOfficial::FAILED_TEXT))]
  end]
end
results["SUCKER_PUNCH"] = {sucker_cases}.map do |label, move|
  made = steady.call(snorlax, level)
  target = made.battlers[1]
  made.choices[1] = [1, 0, made_move.call(made, move.to_sym), 0]
  target.lastRoundMoved = made.turncount if label == "moved"
  target.effects[PBEffects::HyperBeam] = 1 if label == "recharging"
  use.call(made, 0, :{sucker_punch}, 1)
  [label, lost.call(made, 1)]
end
results["ORDER_SINGLE"] = {order_moves}.map do |move|
  [move, [true, false].map do |double|
    made = steady.call(snorlax, level)
    made.doublebattle = double
    made.choices[1] = [1, 0, made_move.call(made, :TACKLE), 0]
    use.call(made, 0, move.to_sym, 1)
    [double, made.battlers[1].effects[PBEffects::MoveNext], made.battlers[1].effects[PBEffects::Quash]]
  end]
end
quashing = steady.call(snorlax, level)
{quash_speeds}.each_with_index { |speed, index| quashing.battlers[index].speed = speed.to_i }
$z_check_order = []
quashing.battlers.each do |battler|
  def battler.pbProcessTurn(choice)
    $z_check_order.push(@index)
    super
  end
end
4.times { |index| quashing.choices[index] = [1, 0, made_move.call(quashing, :GROWL), 0] }
{quash_uses}.each { |user, target| quashing.choices[user.to_i] = [1, 0, made_move.call(quashing, :{quash}), target.to_i] }
quashing.pbAttackPhase
results["QUASH_ORDER"] = [$z_check_order, (0...4).map { |index| quashing.battlers[index].effects[PBEffects::Quash] }]
results["LAST_RESORT"] = [true, false].map do |knows|
  made = steady.call(snorlax, level)
  user = made.battlers[0]
  user.moves[0] = made_move.call(made, knows ? :{last_resort} : :TACKLE)
  user.moves.each { |move| user.movesUsed.push(move.id) if move && move.id > 0 }
  use.call(made, 0, :{last_resort}, 1)
  [knows, lost.call(made, 1)]
end
results["TYPE_ADD"] = {type_add_cases}.map do |move, species, held, seeded|
  made = steady.call([:SNORLAX, species.to_sym, :SNORLAX, :SNORLAX], level)
  target = made.battlers[1]
  target.ability = ability.call(held.to_sym) if held
  target.effects[PBEffects::LeechSeed] = 0 if seeded
  use.call(made, 0, move.to_sym, 1)
  [move, species, held, seeded, target.effects[PBEffects::Type3], PBMoveData.new(getConst(PBMoves, move.to_sym)).type]
end
results
""",
    """
made_move = lambda { |made, move| PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move))) }
ghost = lambda { |battler| battler.effects[PBEffects::Type3] == getConst(PBTypes, :GHOST) }
readers = [["protect", lambda { |move| move.canProtectAgainst? }],
           ["reflectable", lambda { |move| move.canMagicCoat? }],
           ["snatch", lambda { |move| move.canSnatch? }],
           ["mirror", lambda { |move| move.canMirrorMove? }],
           ["powder", lambda { |move| move.isPowderMove? }],
           ["gravity", lambda { |move| move.unusableInGravity? }],
           ["heal", lambda { |move| move.isHealingMove? }]]
probe = steady.call(snorlax, level)
names = ZOfficialData::MOVES.map { |row| row[0] }
results["MOVE_FLAGS"] = readers.map do |flag, reader|
  [flag, names.select { |name| reader.call(made_move.call(probe, name)) },
   reader.call(PokeBattle_Struggle.new(probe, nil))]
end
results["MIRROR_DATA"] = names.select { |name| (PBMoveData.new(getConst(PBMoves, name)).flags & 0x10) != 0 }
results["PROTECT_FLAG"] = {protect_cases}.map do |move|
  made = steady.call(snorlax, level)
  target = made.battlers[1]
  target.effects[PBEffects::Protect] = true
  $z_check_log = []
  use.call(made, 0, move.to_sym, 1)
  [move, $z_check_log.include?(_INTL("¡{1} se está protegiendo!", target.pbThis))]
end
results["REFLECT_FLAG"] = {reflect_cases}.map do |move|
  made = steady.call(snorlax, level)
  user, target = made.battlers[0], made.battlers[1]
  target.effects[PBEffects::MagicCoat] = true
  use.call(made, 0, move.to_sym, 1)
  [move, [user, target].map { |battler| [battler.stages[PBStats::SPATK], ghost.call(battler)] }]
end
results["SNATCH_FLAG"] = {snatch_cases}.map do |move|
  made = steady.call(snorlax, level)
  user, snatcher = made.battlers[0], made.battlers[1]
  snatcher.effects[PBEffects::Snatch] = true
  target = PBMoveData.new(getConst(PBMoves, move.to_sym)).target == PBTargets::SingleNonUser ? 1 : -1
  use.call(made, 0, move.to_sym, target)
  [move, snatcher.effects[PBEffects::Snatch],
   [user, snatcher].map { |battler| [battler.effects[PBEffects::AquaRing], ghost.call(battler)] },
   made.field.effects[PBEffects::MistyTerrain]]
end
results["MIRROR_FLAG"] = {mirror_cases}.map do |move|
  made = steady.call(snorlax, level)
  made.battlers[1].lastMoveUsed = getConst(PBMoves, move.to_sym)
  $z_check_log = []
  use.call(made, 0, :MIRRORMOVE, 1)
  [move, $z_check_log.include?(_INTL("¡El Movimiento Espejo falló!"))]
end
results["POWDER_FLAG"] = {powder_cases}.map do |move, setup|
  made = steady.call(snorlax, level)
  def made.pbRandom(x)
    0
  end
  target = made.battlers[1]
  case setup
  when "GRASS" then target.type1 = target.type2 = getConst(PBTypes, :GRASS)
  when "OVERCOAT" then target.ability = ability.call(:OVERCOAT)
  end
  $z_check_log = []
  use.call(made, 0, move.to_sym, 1)
  [move, setup, target.stages[PBStats::SPEED], target.effects[PBEffects::Telekinesis], target.effects[PBEffects::LeechSeed],
   $z_check_log.include?(_INTL("No ha afectado a\\r\\n{1}...", target.pbThis(true)))]
end
results
""",
    """
made_move = lambda { |made, move| PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move))) }
probe = steady.call(snorlax, level)
names = ZOfficialData::MOVES.map { |row| row[0] }
results["POWER_FLAGS"] = ({power_flags} + [["critical", "hasHighCriticalRate?"]]).map do |flag, reader|
  [flag, names.select { |name| made_move.call(probe, name).send(reader) }, PokeBattle_Struggle.new(probe, nil).send(reader)]
end
results["POWER_BOOST"] = {boost_cases}.map do |move, held, _|
  made = steady.call(snorlax, strong)
  [move, held, [nil, held].map do |name|
    made.battlers[0].ability = name ? ability.call(name.to_sym) : 0
    made_move.call(made, move.to_sym).pbCalcDamage(made.battlers[0], made.battlers[1])
  end]
end
results["BULLETPROOF"] = {bullet_cases}.map do |move|
  made = steady.call(snorlax, level)
  def made.pbRandom(x)
    0
  end
  target = made.battlers[1]
  target.ability = ability.call(:BULLETPROOF)
  $z_check_log = []
  use.call(made, 0, move.to_sym, 1)
  shown = _INTL("¡{2} de {1} hizo ineficaz {3}!", target.pbThis, PBAbilities.getName(target.ability),
                PBMoves.getName(getConst(PBMoves, move.to_sym)))
  [move, $z_check_log.include?(shown), target.totalhp - target.hp]
end
results["CRITICAL_STAGE"] = {critical_cases}.map do |move|
  made = battle.call(snorlax, level)
  def made.rand(x)
    $z_check_odds.push(x)
    x - 1
  end
  $z_check_odds = []
  made_move.call(made, move.to_sym).pbIsCritical?(made.battlers[0], made.battlers[1])
  [move, $z_check_odds.uniq]
end
results
""",
    """
probe = steady.call(snorlax, level)
names = ZOfficialData::MOVES.map { |row| row[0] }
flagged = names.select { |name| PokeBattle_Move.pbFromPBMove(probe, PBMove.new(getConst(PBMoves, name))).canKingsRock? }
results["KINGS_ROCK_FLAG"] = [flagged, PokeBattle_Struggle.new(probe, nil).canKingsRock?]
results["KINGS_ROCK_ROLL"] = {kings_rock_cases}.map do |move, held|
  [move, held, [nil, held].map do |name|
    made = battle.call([:SNORLAX, :BLISSEY, :SNORLAX, :SNORLAX], [50, 100, 50, 50])
    def made.rand(x)
      $z_check_odds.push(x)
      0
    end
    made.battlers[0].item = name ? item.call(name.to_sym) : 0
    chosen = if move == "STRUGGLE"
               PokeBattle_Struggle.new(made, nil)
             else
               PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move.to_sym)))
             end
    chosen.pp = -1
    $z_check_odds = []
    made.battlers[0].pbUseMove([1, -1, chosen, 1], false)
    [$z_check_odds.count({kings_rock_odds}), made.battlers[1].totalhp - made.battlers[1].hp]
  end]
end
results
""",
    """
probe = steady.call(snorlax, level)
results["TARGETS_DATA"] = ZOfficialData::MOVES.map { |row| [row[0], PBMoveData.new(getConst(PBMoves, row[0])).target] }
results["TARGETS_NAMES"] = PBTargets.constants.map { |name| [name.to_s, PBTargets.const_get(name)] }
curse = PokeBattle_Move.pbFromPBMove(probe, PBMove.new(getConst(PBMoves, :CURSE)))
plain_target = probe.battlers[0].pbTarget(curse)
probe.battlers[0].type1 = probe.battlers[0].type2 = getConst(PBTypes, :GHOST)
results["TARGETS_CURSE"] = [probe.battlers[0].pbTarget(curse), plain_target]
results["TARGETS_HIT"] = {target_cases}.map do |move, chosen, setup|
  made = steady.call(snorlax, level)
  user = made.battlers[0]
  user.type1 = user.type2 = getConst(PBTypes, :GHOST) if ["ghost", "followme"].include?(setup)
  made.battlers[3].effects[PBEffects::FollowMe] = 1 if setup == "followme"
  user.item = item.call(:POWERHERB) if setup == "powerherb"
  [1, 3].each { |index| made.battlers[index].status = PBStatuses::POISON } if ["poisoned", "protect"].include?(setup)
  made.battlers[1].effects[PBEffects::Protect] = true if setup == "protect"
  made.battlers[1].pbOwnSide.effects[PBEffects::WideGuard] = true if setup == "wideguard"
  uses = move == "RAZORWIND" && setup != "powerherb" ? 2 : 1
  uses.times { use.call(made, 0, move.to_sym, chosen.to_i) }
  charges = {charge_texts}.map { |text| $z_check_log.count { |line| line.include?(text) } }
  [move, chosen, setup, (0...4).map { |index| [lost.call(made, index), stages.call(made.battlers[index]), made.battlers[index].effects[PBEffects::Curse]] }, charges]
end
results
""",
    """
pursuit_move = lambda { |made, move| PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move))) }
pursuit_battle = lambda do
  parties = [[], []]
  6.times { |index| parties[index % 2].push(make.call(:SNORLAX, 50)) }
  made = PokeBattle_Battle.new(scene, parties[0], parties[1], PokeBattle_Trainer.new("A", 1),
                               PokeBattle_Trainer.new("B", 1))
  made.doublebattle = true
  made.internalbattle = false
  scene.pbStartBattle(made)
  4.times do |index|
    battler = made.battlers[index]
    battler.pbInitialize(parties[index % 2][index / 2], index / 2, false)
    battler.ability = 0
    battler.item = 0
    battler.turncount = 1
    made.choices[index] = [0, 0, nil, -1]
  end
  def made.pbRandom(x)
    x - 1
  end
  $z_check_log = []
  [made, parties[1]]
end
pursuit_reference = lambda do |made, user, target|
  chosen = pursuit_move.call(made, :PURSUIT)
  chosen.instance_variable_set(:@basedamage, chosen.basedamage * {pursuit_doubling})
  chosen.pbCalcDamage(made.battlers[user], target)
end
pursue_with = lambda do |made, user, target|
  made.battlers[user].moves[0] = pursuit_move.call(made, :PURSUIT)
  made.choices[user] = [1, 0, made.battlers[user].moves[0], target]
end
results["PURSUIT"] = {pursuit_cases}.map do |label|
  made, foes = pursuit_battle.call
  switcher = made.battlers[1]
  out = switcher.pokemon
  reserve = foes[2]
  switcher.stages[PBStats::EVASION] = 6
  pursuers = label == "double" ? [0, 2] : [0]
  references = pursuers.map { |user| pursuit_reference.call(made, user, switcher) }
  if label == "uturn"
    switcher.moves[0] = pursuit_move.call(made, :UTURN)
    made.choices[1] = [1, 0, switcher.moves[0], 0]
    switcher.speed = made.battlers[0].speed * 2
    pursue_with.call(made, 0, 1)
  else
    made.choices[1] = [2, 2, nil, -1]
    pursuers.each { |user| pursue_with.call(made, user, 3) }
  end
  switcher.effects[PBEffects::DestinyBond] = true if label == "destiny"
  switcher.hp = 1 if label == "destiny" || label == "knocked"
  if label == "disabled"
    made.battlers[0].effects[PBEffects::Disable] = 4
    made.battlers[0].effects[PBEffects::DisableMove] = made.battlers[0].moves[0].id
  end
  made.pbAttackPhase
  read = {"label" => label, "lost" => out.totalhp - out.hp, "references" => references, "fainted" => out.hp == 0,
          "entered" => made.battlers[1].pokemon.equal?(reserve), "reserve_full" => reserve.hp == reserve.totalhp,
          "moved" => pursuers.map { |user| made.battlers[user].hasMovedThisRound? },
          "flagged" => pursuers.map { |user| made.battlers[user].effects[PBEffects::Pursuit] },
          "user_fainted" => made.battlers[0].isFainted?, "log" => $z_check_log.dup}
  if label == "knocked"
    made.pbEndOfRoundPhase
    read["refilled"] = made.battlers[1].pokemon.equal?(reserve) && !made.battlers[1].isFainted?
  end
  read
end
results
""",
    """
results["RAGE"] = {rage_cases}.map do |label|
  made = steady.call(snorlax, level)
  holder = made.battlers[0]
  4.times { |index| made.choices[index] = [0, 0, nil, -1] }
  holder.effects[PBEffects::Rage] = label != "substitute"
  read = {"label" => label}
  case label
  when "substitute"
    made.battlers[1].effects[PBEffects::Substitute] = made.battlers[1].totalhp / 4
    cast.call(made, 0, :RAGE, 1)
    read["foe_lost"] = lost.call(made, 1)
    read["substitute_hit"] = made.battlers[1].effects[PBEffects::Substitute] < made.battlers[1].totalhp / 4
  when "hit", "behind"
    holder.effects[PBEffects::Substitute] = holder.totalhp / 4 if label == "behind"
    cast.call(made, 1, :TACKLE, 0)
  when "ally"
    cast.call(made, 2, :TACKLE, 0)
  when "missed"
    made.battlers[1].stages[PBStats::EVASION] = 6
    cast.call(made, 0, :RAGE, 1)
    read["foe_lost"] = lost.call(made, 1)
    read["after_miss"] = holder.effects[PBEffects::Rage]
    cast.call(made, 1, :TACKLE, 0)
  when "other"
    made.battlers[1].speed = holder.speed * 2
    holder.moves[0] = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, :TACKLE)))
    made.battlers[1].moves[0] = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, :TACKLE)))
    made.choices[0] = [1, 0, holder.moves[0], 1]
    made.choices[1] = [1, 0, made.battlers[1].moves[0], 0]
    made.pbAttackPhase
    read["moved"] = [holder.hasMovedThisRound?, made.battlers[1].hasMovedThisRound?]
  when "struggle"
    made.choices[0] = [1, -1, made.struggle, 1]
    holder.pbProcessTurn(made.choices[0])
    read["foe_lost"] = lost.call(made, 1)
  end
  read["held"] = holder.effects[PBEffects::Rage]
  read["attack"] = holder.stages[PBStats::ATTACK]
  read["holder_lost"] = lost.call(made, 0)
  read
end
results
""",
    """
learn = lambda { |made, battler, slot, move| battler.moves[slot] = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move))) }
names = ZOfficialData::MOVES.map { |row| row[0] }
choosing = lambda do |setup|
  made = battle.call(snorlax, level)
  user = made.battlers[0]
  made.field.effects[PBEffects::Gravity] = {flag_rounds} if setup == "gravity"
  user.effects[PBEffects::HealBlock] = {flag_rounds} if setup == "heal"
  names.map do |name|
    learn.call(made, user, 0, name.to_sym)
    $z_check_log = []
    next nil if made.pbCanChooseMove?(0, 0, true)
    [name, $z_check_log.dup, made.pbCanChooseMove?(0, 0, false, true)]
  end.compact
end
results["FLAG_CHOOSABLE"] = [nil, "gravity", "heal"].map { |setup| [setup, choosing.call(setup)] }
results["ROUND_HEAL_BLOCK"] = {round_heal_moves}.map do |move, effect|
  [move, [false, true].map do |blocked|
    made = battle.call(snorlax, level)
    user = made.battlers[0]
    user.effects[PBEffects::HealBlock] = {flag_rounds} if blocked
    $z_check_log = []
    use.call(made, 0, move.to_sym, -1)
    set = user.effects[getConst(PBEffects, effect.to_sym)]
    stopped = $z_check_log.any? { |line| line.include?("{heal_block_message}") }
    user.hp = user.totalhp / 2
    made.pbEndOfRoundPhase
    [blocked, set, stopped, user.totalhp, user.hp - user.totalhp / 2]
  end]
end
results
""",
    """
contrary = lambda do |stage, step|
  made = battle.call(snorlax, level)
  holder = made.battlers[0]
  holder.ability = ability.call(:CONTRARY)
  holder.stages[PBStats::ATTACK] = stage
  $z_check_log = []
  begin
    step.call(made, holder)
  rescue Exception => error
    next [error.class.to_s, error.message, $z_check_log.dup]
  end
  [holder.stages[PBStats::ATTACK], holder.hp == holder.totalhp, $z_check_log.dup]
end
attack = PBStats::ATTACK
results["CONTRARY"] = {
  "cause" => contrary.call(0, lambda { |made, holder| holder.pbIncreaseStatWithCause(attack, 1, holder, "Baya") }),
  "raise" => contrary.call(0, lambda { |made, holder| holder.pbIncreaseStat(attack, 2, holder, true) }),
  "drop" => contrary.call(0, lambda { |made, holder| holder.pbReduceStat(attack, 1, made.battlers[1], true) }),
  "lowest" => contrary.call(-6, lambda do |made, holder|
    $z_check_log.push(holder.pbCanIncreaseStatStage?(attack, holder, false).to_s)
  end),
  "drum_lowest" => contrary.call(-6, lambda { |made, holder| use.call(made, 0, :BELLYDRUM, -1) }),
  "drum_highest" => contrary.call(6, lambda { |made, holder| use.call(made, 0, :BELLYDRUM, -1) }),
  "veiled" => contrary.call(0, lambda do |made, holder|
    holder.type1 = getConst(PBTypes, :GRASS)
    holder.type2 = getConst(PBTypes, :GRASS)
    holder.pbPartner.ability = ability.call(:FLOWERVEIL)
    $z_check_log.push(holder.pbCanIncreaseStatStage?(attack, made.battlers[1], false).to_s)
  end)
}
harvested = lambda do |initial|
  made = battle.call(snorlax, level)
  def made.pbRandom(x)
    0
  end
  holder = made.battlers[0]
  holder.ability = ability.call(:HARVEST)
  holder.pokemon.itemInitial = initial
  holder.item = item.call(:ORANBERRY)
  holder.pbConsumeItem
  $z_check_log = []
  made.pbEndOfRoundPhase
  [holder.item, holder.pokemon.itemInitial, $z_check_log.dup]
end
results["HARVEST"] = [[0, item.call(:ORANBERRY)].map { |initial| harvested.call(initial) }, item.call(:ORANBERRY)]
results
""",
    """
guarded = lambda do |move, types, breaker|
  made = steady.call([:SNORLAX, :SHEDINJA, :SNORLAX, :SNORLAX], level)
  target = made.battlers[1]
  made.battlers[0].ability = ability.call(:MOLDBREAKER) if breaker
  target.ability = ability.call(:WONDERGUARD)
  if types
    target.type1 = getConst(PBTypes, types.to_sym)
    target.type2 = getConst(PBTypes, types.to_sym)
  end
  $z_check_log = []
  use.call(made, 0, move.to_sym, 1)
  rounds = 0
  while target.effects[PBEffects::FutureSight] > 0 && rounds < 5
    made.pbEndOfRoundPhase
    rounds += 1
  end
  [lost.call(made, 1), $z_check_log.dup]
end
results["WONDERGUARD"] = {
  "super" => guarded.call("EMBER", nil, false),
  "neutral" => guarded.call("WATERGUN", nil, false),
  "breaker" => guarded.call("WATERGUN", nil, true),
  "future" => {wonder_future_cases}.map do |move, types|
    [move, guarded.call(move, nil, false), guarded.call(move, nil, true), guarded.call(move, types, false)]
  end
}
results
""",
]


def flag_cases(cases: Iterable[tuple[Any, ...]]) -> str:
    def literal(value: Any) -> str:
        if value is None:
            return "nil"
        if isinstance(value, bool):
            return str(value).lower()
        return f'"{value}"'

    return "[" + ", ".join("[" + ", ".join(literal(v) for v in case) + "]" for case in cases) + "]"


def ruby_range(values: range) -> str:
    return f"({values.start}...{values.stop}).to_a"


def ruby_names(names: Iterable[str]) -> str:
    return "[" + ", ".join(f'"{name}"' for name in names) + "]"


def lock_cases() -> str:
    return (
        "["
        + ", ".join(
            f'["{name}", {active}, {"true" if chose else "false"}, {"true" if moved else "false"}]'
            for name, active, chose, moved in MOVE_LOCK_CASES
        )
        + "]"
    )


def encore_cases() -> list[str]:
    return [*official_data()["fail_encore_moves"], *MOVE_ENCORE_CONTROLS]


def sleep_talk_cases() -> list[str]:
    return [*official_data()["no_sleep_talk_moves"], *MOVE_SLEEP_TALK_CONTROLS]


def substitute_cases() -> str:
    return (
        "["
        + ", ".join(
            f'["{name}", {"true" if substituted else "false"}, {"true" if infiltrating else "false"}]'
            for name, substituted, infiltrating in MOVE_SUBSTITUTE_CASES
        )
        + "]"
    )


def called_past_cases() -> str:
    rows = [
        f'["{label}", "{way}", "{setup}", "{move}"]'
        for label, (way, setup, move, _, _) in MOVE_CALLED_PAST.items()
    ]
    return "[" + ", ".join(rows) + "]"


def assist_cases() -> list[str]:
    return [*official_data()["no_assist_moves"], *MOVE_ASSIST_CONTROLS]


def check_ability_registry(result: CheckResult, read: dict[str, Any]) -> None:
    data = official_data()
    added = data["added_abilities"]
    wanted = [[a["ability"], a["id"], a["name"], a["description"]] for a in added]
    result.expect(
        read["registered"] == wanted,
        f"{len(read['registered'])} abilities added in game with the data file's ids, names and texts: "
        + ", ".join(f"{name} {number}" for name, number, *_ in read["registered"]),
    )
    ids = {a["id"] for a in added}
    free = [n for n in range(min(ids), data["ability_max_value"] + 1) if n not in ids]
    result.expect(
        read["max_value"] == data["ability_max_value"] and read["unnamed"] == free,
        f"PBAbilities.maxValue {read['max_value']}, data {data['ability_max_value']}; "
        f"{len(read['unnamed'])} ids from {min(ids)} on with no name",
    )


def check_ability_effects(result: CheckResult, read: dict[str, Any]) -> None:
    sleep, paralysis, _ = read["statuses"]
    (leftovers,) = read["items"]
    for name in ABILITY_WEATHERS:
        (set_, damage, kept, after, log), (control_set, control_damage, *_) = read[name]
        result.expect(
            set_ and damage == 0 and kept and after == 0 and not control_set and control_damage > 0,
            f"{name} held by the foe's first Pokémon: weather set {set_}, the move it blocks dealt "
            f"{damage} (without it {control_damage}), weather kept after the move {kept}, "
            f"ended when it left ({after}): {' / '.join(log)}",
        )
    own = read["z_own_weather"]
    result.expect(
        all(set_ != 0 and after == 0 for _, set_, after in own),
        "Z's own pbPrimordialWeather ends the weather of a holder that is not battler 0: "
        + ", ".join(f"{name} {set_} to {after}" for name, set_, after in own),
    )
    (winds, windy, after), (calm, still, _) = read["DELTASTREAM"]
    result.expect(
        winds and not calm and windy * 2 == still and after == 0,
        f"DELTASTREAM: winds set {winds}, Rock Throw on Pidgey's modifier {windy} "
        f"(without it {still}), ended when it left ({after})",
    )
    (taunt, log), (control_taunt, _) = read["AROMAVEIL"]
    result.expect(
        taunt == 0 and control_taunt > 0,
        f"AROMAVEIL: the ally's Taunt turns {taunt} (without it {control_taunt}): {' / '.join(log)}",
    )
    (status, ally, own_stage, log), (control_status, control_ally, *_) = read["FLOWERVEIL"]
    result.expect(
        status == 0
        and ally == 0
        and own_stage == -1
        and control_status == paralysis
        and control_ally == -1,
        f"FLOWERVEIL: the Grass ally's status {status} and Attack stage {ally} "
        f"(without it {control_status} and {control_ally}), its non-Grass holder's {own_stage}: "
        f"{' / '.join(log)}",
    )
    (asleep, log), (control_asleep, _) = read["SWEETVEIL"]
    result.expect(
        asleep == 0 and control_asleep == sleep,
        f"SWEETVEIL: the ally's status after Spore {asleep} (without it {control_asleep}): {' / '.join(log)}",
    )
    for name in ("MAGICIAN", "SYMBIOSIS"):
        (taken, left, log), (control_taken, control_left, _) = read[name]
        result.expect(
            taken and left == 0 and not control_taken and control_left == leftovers,
            f"{name}: Leftovers passed {taken}, its holder keeps {left} "
            f"(without it {control_taken}, {control_left}): {' / '.join(log)}",
        )


def scaled(value: int, base: int, factor: float) -> bool:
    return base > 0 and abs(value / base - factor) <= ABILITY_DAMAGE_MARGIN


def check_ability_damage(result: CheckResult, read: dict[str, Any]) -> None:
    (special, physical, own, chained), (plain, plain_physical, plain_own, unchained) = read[
        "BATTERY"
    ]
    boost, base = ABILITY_BATTERY
    wanted = (ABILITY_BATTERY_CHAIN * boost * 2 + base) // (2 * base)
    result.expect(
        scaled(special, plain, boost / base)
        and physical == plain_physical
        and own == plain_own
        and chained == wanted
        and unchained == ABILITY_BATTERY_CHAIN,
        f"BATTERY on the ally: Psychic {special} (without it {plain}), Body Slam {physical} "
        f"({plain_physical}), the holder's own Psychic {own} ({plain_own}); a power multiplier of "
        f"{ABILITY_BATTERY_CHAIN} becomes {chained} (wanted {wanted}, {boost}/{base}; without it {unchained})",
    )
    (switched, switched_special, stayed), (plain, plain_special, plain_stayed) = read["STAKEOUT"]
    result.expect(
        scaled(switched, stayed, ABILITY_STAKEOUT)
        and scaled(switched_special, plain_special, ABILITY_STAKEOUT)
        and plain == plain_stayed
        and stayed == plain_stayed,
        f"STAKEOUT: Body Slam on a foe switched in this round {switched}, Psychic {switched_special}, "
        f"on one that was not {stayed} (without it {plain}, {plain_special}, {plain_stayed})",
    )
    held, plain_read = read["GRASSPELT"]
    terrain, special, breaker, bare = held
    plain, plain_special, plain_breaker, plain_bare = plain_read
    result.expect(
        scaled(plain, terrain, ABILITY_GRASS_PELT)
        and special == plain_special
        and breaker == plain_breaker
        and bare == plain_bare,
        f"GRASSPELT under Grassy Terrain: Body Slam {terrain} (without it {plain}), Psychic {special} "
        f"({plain_special}), from Mold Breaker {breaker} ({plain_breaker}), with no terrain {bare} ({plain_bare})",
    )
    (strong, neutral, breaker), (plain, plain_neutral, plain_breaker) = read["PRISMARMOR"]
    result.expect(
        scaled(strong, plain, ABILITY_PRISM_ARMOR)
        and neutral == plain_neutral
        and scaled(breaker, plain_breaker, ABILITY_PRISM_ARMOR),
        f"PRISMARMOR: super-effective Karate Chop {strong} (without it {plain}), Body Slam {neutral} "
        f"({plain_neutral}), Karate Chop from Mold Breaker {breaker} ({plain_breaker})",
    )
    (full, hurt, breaker), (plain, plain_hurt, plain_breaker) = read["SHADOWSHIELD"]
    result.expect(
        scaled(full, plain, ABILITY_SHADOW_SHIELD)
        and hurt == plain_hurt
        and scaled(breaker, plain_breaker, ABILITY_SHADOW_SHIELD),
        f"SHADOWSHIELD: Body Slam at full HP {full} (without it {plain}), one HP short {hurt} "
        f"({plain_hurt}), from Mold Breaker {breaker} ({plain_breaker})",
    )
    check_ability_type_changes(result, read)
    check_ability_power(result, read)
    check_ability_auras(result, read)
    check_ability_weighed(result, read)


def check_ability_power(result: CheckResult, read: dict[str, Any]) -> None:
    base = ABILITY_NORMALIZE[1]
    boost = ABILITY_TECHNICIAN
    aura, cut = ABILITY_AURA
    held, plain = read["TECHNICIAN"]
    result.expect(
        [held[k][1] for k in ("TACKLE", "STRUGGLE", "BODYSLAM", "BITE", "aura", "break")]
        == [boost, boost, base, boost, aura, round(cut * boost / base)]
        and [plain[k][1] for k in ("TACKLE", "STRUGGLE", "BODYSLAM", "BITE", "aura", "break")]
        == [base, base, base, base, aura, cut]
        and all(
            scaled(held[k][0], plain[k][0], boost / base)
            for k in ("TACKLE", "STRUGGLE", "BITE", "break")
        )
        and held["aura"][0] == plain["aura"][0]
        and held["BODYSLAM"][0] == plain["BODYSLAM"][0],
        f"TECHNICIAN ({boost}/{base}): damage and power multiplier of Tackle {held['TACKLE']} (without it "
        f"{plain['TACKLE']}), Struggle {held['STRUGGLE']} ({plain['STRUGGLE']}), Body Slam {held['BODYSLAM']} "
        f"({plain['BODYSLAM']}), Bite {held['BITE']} ({plain['BITE']}), Bite under Dark Aura {held['aura']} "
        f"({plain['aura']}), and with Aura Break too {held['break']} ({plain['break']})",
    )
    held, plain = read["ANALYTIC"]
    keys = ("waiting", "target", "last", "chose")
    result.expect(
        [held[k][1] for k in keys] == [base, base, ABILITY_HIT_BOOST, ABILITY_HIT_BOOST]
        and all(plain[k][1] == base for k in keys)
        and held["target"][0] == plain["target"][0]
        and scaled(held["last"][0], plain["last"][0], ABILITY_HIT_BOOST / base),
        f"ANALYTIC ({ABILITY_HIT_BOOST}/{base}): damage and power multiplier of Body Slam with every other "
        f"Pokémon still to move {held['waiting']} (without it {plain['waiting']}), with only the target moved "
        f"{held['target']} ({plain['target']}), with every other one moved {held['last']} ({plain['last']}), "
        f"with no other one choosing a move {held['chose']} ({plain['chose']})",
    )
    same, other = ABILITY_RIVALRY
    held, plain = read["RIVALRY"]
    result.expect(
        [held[k][1] for k in ("same", "other", "none")] == [same, other, base]
        and all(plain[k][1] == base for k in ("same", "other", "none"))
        and scaled(held["same"][0], plain["same"][0], same / base)
        and scaled(held["other"][0], plain["other"][0], other / base)
        and held["none"][0] == plain["none"][0]
        and held["confused"] == plain["confused"],
        f"RIVALRY ({same} and {other}/{base}): damage and power multiplier of Body Slam on the same gender "
        f"{held['same']} (without it {plain['same']}), the other {held['other']} ({plain['other']}), a "
        f"genderless target {held['none']} ({plain['none']}); its confusion damage {held['confused']} "
        f"({plain['confused']})",
    )
    held, plain = read["SHEERFORCE"]
    names = ("BODYSLAM", "CHATTERI", "DRACOMETEOR", "RAPIDSPIN", "TACKLE")
    result.expect(
        [held[k][1] for k in names] == [ABILITY_HIT_BOOST, ABILITY_HIT_BOOST, base, base, base]
        and all(plain[k][1] == base for k in names)
        and [held[k][3] for k in names] == [True, True, False, False, False]
        and held["DRACOMETEOR"][2] > 0
        and scaled(held["BODYSLAM"][0], plain["BODYSLAM"][0], ABILITY_HIT_BOOST / base)
        and held["DRACOMETEOR"][0] == plain["DRACOMETEOR"][0],
        f"SHEERFORCE ({ABILITY_HIT_BOOST}/{base}): damage, power multiplier, effect chance and whether "
        f"sheer_force_moves lists it, of Body Slam {held['BODYSLAM']} (without it {plain['BODYSLAM']}), "
        f"Chatter {held['CHATTERI']} ({plain['CHATTERI']}), Draco Meteor {held['DRACOMETEOR']} "
        f"({plain['DRACOMETEOR']}), Rapid Spin {held['RAPIDSPIN']} ({plain['RAPIDSPIN']}), "
        f"Tackle {held['TACKLE']} ({plain['TACKLE']})",
    )
    held, plain = read["TOUGHCLAWS"]
    result.expect(
        held["BODYSLAM"][1] == ABILITY_HIT_BOOST
        and held["PSYCHIC"][1] == base
        and all(plain[k][1] == base for k in ("BODYSLAM", "PSYCHIC"))
        and scaled(held["BODYSLAM"][0], plain["BODYSLAM"][0], ABILITY_HIT_BOOST / base)
        and held["PSYCHIC"][0] == plain["PSYCHIC"][0]
        and all(held[k] == plain[k] for k in OFFICIAL_NO_CONTACT)
        and all(held[k][1] == base for k in OFFICIAL_NO_CONTACT),
        f"TOUGHCLAWS ({ABILITY_HIT_BOOST}/{base}): damage and power multiplier of Body Slam {held['BODYSLAM']} "
        f"(without it {plain['BODYSLAM']}), Psychic {held['PSYCHIC']} ({plain['PSYCHIC']}), "
        + ", ".join(f"{k} {held[k]} ({plain[k]})" for k in OFFICIAL_NO_CONTACT),
    )
    official = {move["move"] for move in official_data()["moves"]}
    contact = sorted(read["CONTACT"]["moves"])
    wanted = sorted(set(official_data()["contact_moves"]) & official)
    struggle = read["CONTACT"]["struggle"]
    result.expect(
        contact == wanted and not set(OFFICIAL_NO_CONTACT) & set(contact) and struggle,
        f"contact: {len(contact)} official moves make contact in game, {len(wanted)} in @pkmn/dex; "
        f"differ: {sorted(set(contact) ^ set(wanted))}; Z's Struggle class makes contact {struggle}",
    )


def check_ability_auras(result: CheckResult, read: dict[str, Any]) -> None:
    base = ABILITY_NORMALIZE[1]
    aura, cut = ABILITY_AURA
    held, plain = read["AURAS"]
    keys = ("BITE", "MOONBLAST", "BODYSLAM", "break", "breaker")
    result.expect(
        [held[k][1] for k in keys] == [aura, aura, base, cut, base]
        and all(plain[k][1] == base for k in keys)
        and scaled(held["BITE"][0], plain["BITE"][0], aura / base)
        and scaled(held["MOONBLAST"][0], plain["MOONBLAST"][0], aura / base)
        and scaled(held["break"][0], plain["break"][0], cut / base)
        and held["breaker"][0] == plain["breaker"][0]
        and held["BODYSLAM"][0] == plain["BODYSLAM"][0],
        f"DARKAURA and FAIRYAURA ({aura}/{base}, {cut}/{base} with AURABREAK): damage and power multiplier "
        f"of Bite {held['BITE']} (without them {plain['BITE']}), Moonblast {held['MOONBLAST']} "
        f"({plain['MOONBLAST']}), Body Slam {held['BODYSLAM']} ({plain['BODYSLAM']}), Bite with Aura Break "
        f"{held['break']} ({plain['break']}), Bite from Mold Breaker {held['breaker']} ({plain['breaker']})",
    )


def check_ability_weighed(result: CheckResult, read: dict[str, Any]) -> None:
    bond = ABILITY_PARENTAL_BOND
    held, plain = read["PARENTALBOND"]
    excluded = ("SELFDESTRUCT", "ROLLOUT", "ICEBALL", "FUTURESIGHT", "DOOMDESIRE", "SOLARBEAM")
    first, second, cut = held["second"]
    result.expect(
        held["TACKLE"] == [2, 3, False]
        and all(held[k] == [1, 0, True] for k in excluded)
        and all(plain[k][:2] == [1, 0] for k in ("TACKLE", *excluded))
        and scaled(second, first, bond)
        and cut == ABILITY_NORMALIZE[1],
        f"PARENTALBOND: hits, the bond counter and whether parental_bond_excluded lists it, of Tackle "
        f"{held['TACKLE']} (without it {plain['TACKLE']}), "
        + ", ".join(f"{k} {held[k]} ({plain[k]})" for k in excluded)
        + f"; Body Slam's first hit {first}, second {second} (wanted ×{bond}), the package's own final "
        f"multiplier on the second {cut}/{ABILITY_NORMALIZE[1]} (wanted none, the bond acting on the base damage)",
    )
    fire, contact = ABILITY_FLUFFY
    held, plain = read["FLUFFY"]
    result.expect(
        held["FIREPUNCH"] == plain["FIREPUNCH"]
        and held["FIREPUNCH"][1]
        and not held["FLAMETHROWER"][1]
        and held["BODYSLAM"][1]
        and scaled(held["FLAMETHROWER"][0], plain["FLAMETHROWER"][0], fire)
        and scaled(held["BODYSLAM"][0], plain["BODYSLAM"][0], contact)
        and held["breaker"] == plain["breaker"],
        f"FLUFFY (×{fire} Fire, ×{contact} contact): damage and contact of Fire Punch {held['FIREPUNCH']} "
        f"(without it {plain['FIREPUNCH']}), Flamethrower {held['FLAMETHROWER']} ({plain['FLAMETHROWER']}), "
        f"Body Slam {held['BODYSLAM']} ({plain['BODYSLAM']}); Flamethrower and Body Slam from Mold Breaker "
        f"{held['breaker']} ({plain['breaker']})",
    )
    boost = ABILITY_DEFENSE_BOOST
    held, plain = read["MARVELSCALE"]
    defended = ("BODYSLAM", "PSYSHOCK", "PSYSTRIKE", "SECRETSWORD")
    result.expect(
        all(scaled(held[k], plain[k], 1 / boost) for k in defended)
        and all(held[k] == plain[k] for k in ("healthy", "PSYCHIC", "breaker")),
        f"MARVELSCALE (×{boost} Defense) on a poisoned holder: "
        + ", ".join(f"{k} {held[k]} (without it {plain[k]})" for k in (*defended, "PSYCHIC"))
        + f"; Psyshock on a healthy holder {held['healthy']} ({plain['healthy']}), from Mold Breaker "
        f"{held['breaker']} ({plain['breaker']})",
    )
    held, plain = read["FLOWERGIFT"]
    result.expect(
        scaled(held["BODYSLAM"], plain["BODYSLAM"], boost)
        and scaled(held["PSYCHIC"], plain["PSYCHIC"], 1 / boost)
        and all(held[k] == plain[k] for k in ("PSYSHOCK", "breaker", "snorlax")),
        f"FLOWERGIFT (×{boost}) in sun, held by both Cherrim: the ally's Body Slam {held['BODYSLAM']} (without "
        f"it {plain['BODYSLAM']}), Psychic on the other's ally {held['PSYCHIC']} ({plain['PSYCHIC']}), Psyshock "
        f"{held['PSYSHOCK']} ({plain['PSYSHOCK']}), the ally's Body Slam from Mold Breaker {held['breaker']} "
        f"({plain['breaker']}); a Snorlax holder's own Body Slam {held['snorlax']} ({plain['snorlax']})",
    )
    held, plain = read["WATERBUBBLE"]
    result.expect(
        scaled(held["FLAMETHROWER"], plain["FLAMETHROWER"], ABILITY_WATER_BUBBLE)
        and held["breaker"] == plain["breaker"],
        f"WATERBUBBLE (×{ABILITY_WATER_BUBBLE} Fire): Flamethrower {held['FLAMETHROWER']} (without it "
        f"{plain['FLAMETHROWER']}), from Mold Breaker {held['breaker']} ({plain['breaker']})",
    )


def check_ability_type_changes(result: CheckResult, read: dict[str, Any]) -> None:
    boost, base = ABILITY_NORMALIZE
    held, plain = read["NORMALIZE"]
    result.expect(
        [held[k][0] for k in ("BODYSLAM", "PSYCHIC", "WEATHERBALL", "electrify")]
        == ["NORMAL", "NORMAL", "NORMAL", "ELECTRIC"]
        and [held[k][2] for k in ("BODYSLAM", "PSYCHIC", "WEATHERBALL", "electrify")]
        == [boost, boost, base, boost]
        and all(plain[k][2] == base for k in ("BODYSLAM", "PSYCHIC", "WEATHERBALL", "electrify"))
        and scaled(held["BODYSLAM"][1], plain["BODYSLAM"][1], boost / base)
        and scaled(held["electrify"][1], plain["electrify"][1], boost / base)
        and held["WEATHERBALL"][1] == plain["WEATHERBALL"][1],
        f"NORMALIZE ({boost}/{base}): type, damage and power multiplier of Body Slam {held['BODYSLAM']} "
        f"(without it {plain['BODYSLAM']}), Psychic {held['PSYCHIC']} ({plain['PSYCHIC']}), Weather Ball "
        f"{held['WEATHERBALL']} ({plain['WEATHERBALL']}), Body Slam under Electrify {held['electrify']} "
        f"({plain['electrify']})",
    )
    held, plain = read["LIQUIDVOICE"]
    names = ("HYPERVOICE", "BUGBUZZ", "GROWL", "BODYSLAM", "SURF", "electrify")
    result.expect(
        held["sound"]
        and [held[k][0] for k in names]
        == ["WATER", "WATER", "WATER", "NORMAL", "WATER", "ELECTRIC"]
        and [plain[k][0] for k in names]
        == ["NORMAL", "BUG", "NORMAL", "NORMAL", "WATER", "ELECTRIC"]
        and held["HYPERVOICE"][1] == held["SURF"][1] > 0
        and held["BODYSLAM"][1] == plain["BODYSLAM"][1],
        f"LIQUIDVOICE: type and damage of Hyper Voice {held['HYPERVOICE'][:2]} (without it "
        f"{plain['HYPERVOICE'][:2]}), Surf {held['SURF'][:2]}, Bug Buzz {held['BUGBUZZ'][0]} "
        f"({plain['BUGBUZZ'][0]}), Growl {held['GROWL'][0]} ({plain['GROWL'][0]}), Body Slam "
        f"{held['BODYSLAM'][:2]} ({plain['BODYSLAM'][:2]}), Hyper Voice under Electrify "
        f"{held['electrify'][0]} ({plain['electrify'][0]})",
    )


def check_ability_battle(result: CheckResult, read: dict[str, Any]) -> None:
    sleep, paralysis, poison = read["statuses"]
    held, plain = read["FULLMETALBODY"]
    result.expect(
        held[:6] == [0, 0, 0, 0, 0, -1] and plain[:6] == [-1, -1, -1, -1, -1, -1],
        f"FULLMETALBODY: Attack after Growl {held[0]}, Growl from Mold Breaker {held[1]}, Intimidate {held[2]}, "
        f"Attack and Defense after Tickle {held[3]} and {held[4]}, its own Superpower {held[5]} "
        f"(without it {plain[:6]}): {' / '.join(held[6])}",
    )
    (contact, other, log), (plain_contact, plain_other, _) = read["TANGLINGHAIR"]
    result.expect(
        contact == -1 and other == 0 and plain_contact == 0 and plain_other == 0,
        f"TANGLINGHAIR: the attacker's Speed after Tackle {contact}, after Water Gun {other} "
        f"(without it {plain_contact}, {plain_other}): {' / '.join(log)}",
    )
    (speed, hit, contact, log), (plain_speed, plain_hit, plain_contact, _) = read["LONGREACH"]
    result.expect(
        speed == 0 and hit > 0 and plain_speed == -1 and contact and plain_contact,
        f"LONGREACH: its Speed after Tackle on Gooey {speed}, damage {hit} (without it {plain_speed}, "
        f"{plain_hit}); Tackle still a contact move outside its use {contact}: {' / '.join(log)}",
    )
    held, plain = read["DAZZLING"]
    result.expect(
        held[0] == 0
        and held[1] == 0
        and all(lost > 0 for lost in held[2:5])
        and all(lost > 0 for lost in plain[:5]),
        f"DAZZLING: the foe's Quick Attack on the holder {held[0]}, on its ally {held[1]}, Tackle {held[2]}, "
        f"the ally's Quick Attack {held[3]}, Mold Breaker's Quick Attack {held[4]} "
        f"(without it {plain[:5]}): {' / '.join(held[5])}",
    )
    held, plain = read["COMATOSE"]
    statuses = [held[name] for name in ("THUNDERWAVE", "SPORE", "TOXIC")]
    plain_statuses = [plain[name] for name in ("THUNDERWAVE", "SPORE", "TOXIC")]
    result.expect(
        statuses == [0, 0, 0]
        and plain_statuses == [paralysis, sleep, poison]
        and held["REST"] == [0, False]
        and plain["REST"] == [sleep, True],
        f"COMATOSE: status after Thunder Wave, Spore and Toxic {statuses} (without it {plain_statuses}); "
        f"Rest leaves status and full HP {held['REST']} ({plain['REST']})",
    )
    result.expect(
        all(held[name] > 0 for name in ("SNORE", "SLEEPTALK", "DREAMEATER", "moves"))
        and all(plain[name] == 0 for name in ("SNORE", "SLEEPTALK", "DREAMEATER"))
        and scaled(*held["HEX"], ABILITY_ASLEEP_DOUBLE)
        and scaled(*held["WAKEUPSLAP"], ABILITY_ASLEEP_DOUBLE)
        and plain["HEX"][0] == plain["HEX"][1]
        and plain["WAKEUPSLAP"][0] == plain["WAKEUPSLAP"][1]
        and held["woken"] == [0, True],
        f"COMATOSE counted as asleep: Snore dealt {held['SNORE']}, Sleep Talk {held['SLEEPTALK']}, "
        f"Dream Eater {held['DREAMEATER']} (without it {plain['SNORE']}, {plain['SLEEPTALK']}, "
        f"{plain['DREAMEATER']}); Hex with and without it {held['HEX']}, Wake-Up Slap {held['WAKEUPSLAP']} "
        f"(a Pokémon without it {plain['HEX']}, {plain['WAKEUPSLAP']}), after it status and ability {held['woken']}; "
        f"its own Tackle dealt {held['moves']}: {' / '.join(held['log'])}",
    )
    announced = [line for line in held["announced"] if held["name"] in line]
    unannounced = [line for line in plain["announced"] if held["name"] in line]
    result.expect(
        len(announced) == 1 and not unannounced,
        f"COMATOSE announced on switch-in: {' / '.join(held['announced'])} "
        f"(without it {' / '.join(plain['announced']) or 'nothing'})",
    )


def check_ability_absorbing(result: CheckResult, read: dict[str, Any]) -> None:
    held, plain = read["ABSORBING"]
    result.expect(
        held["ground"][:2] == [1, 0] and plain["ground"][:2] == [0, 0],
        f"LIGHTNINGROD on a Ground type: its Special Attack stage and HP lost after Thunder Shock "
        f"{held['ground'][:2]} (without it {plain['ground'][:2]}): {' / '.join(held['ground'][2])}",
    )
    blocked, healed, rolled = held["healblock"], held["heals"], held["roll"]
    plain_blocked, plain_healed, plain_rolled = plain["healblock"], plain["heals"], plain["roll"]
    heal = healed[2] // ABILITY_ABSORB_HEAL_DIVISOR
    result.expect(
        blocked[1] == blocked[0]
        and healed[1] == healed[0] + heal
        and rolled[1] == rolled[0] + heal
        and plain_blocked[1] < plain_blocked[0]
        and plain_healed[1] < plain_healed[0]
        and plain_rolled[1] == plain_rolled[0],
        f"WATERABSORB from {blocked[0]} of {blocked[2]} HP: Water Gun under Heal Block leaves {blocked[1]}, "
        f"Water Gun heals to {healed[1]}, Hydro Pump on a missing roll heals to {rolled[1]} (without it "
        f"{plain_blocked[1]}, {plain_healed[1]}, {plain_rolled[1]}): {' / '.join(blocked[3])}",
    )
    drain, breaker_roll, breaker = held["drain"], held["breaker_roll"], held["breaker"]
    result.expect(
        drain[:2] == [1, 0]
        and breaker_roll[:2] == [0, 0]
        and breaker[0] == 0
        and breaker[1] == held["bare"][1] > 0
        and plain["drain"][:2] == [0, 0]
        and plain["breaker_roll"][:2] == [0, 0],
        f"STORMDRAIN: its Special Attack stage and HP lost after Hydro Pump on a missing roll {drain[:2]}, "
        f"from Mold Breaker {breaker_roll[:2]}, Water Gun from Mold Breaker {breaker[:2]}, once the holder "
        f"loses it {held['bare'][:2]} (a holder without it "
        f"{plain['drain'][:2]}, {plain['breaker_roll'][:2]}, {plain['breaker'][:2]}): {' / '.join(drain[2])}",
    )


def check_ability_accuracy(result: CheckResult, read: dict[str, Any]) -> None:
    held, plain = read["ACCURACY"]
    accuracy = held["KEENEYE_lowered"][0]
    keen = {
        key: held[f"KEENEYE_{key}"][1]
        for key in ("lowered", "raised", "z_lowered", "gravity_raised", "gravity")
    }
    bare = {
        key: plain[f"KEENEYE_{key}"][1]
        for key in ("lowered", "raised", "gravity_raised", "gravity")
    }
    result.expect(
        keen["lowered"] == keen["raised"] == accuracy
        and keen["gravity_raised"] == keen["gravity"] > accuracy
        and keen["z_lowered"] > accuracy
        and bare["lowered"] > accuracy > bare["raised"]
        and bare["gravity_raised"] < bare["gravity"]
        and held["KEENEYE_lowered_stage"] == -6
        and held["KEENEYE_gravity_raised_stage"] == 6,
        f"KEENEYE: Zap Cannon ({accuracy}) hits in 100 rolls at evasion -6, +6, +6 under Gravity and 0 under "
        f"Gravity {keen['lowered']}, {keen['raised']}, {keen['gravity_raised']}, {keen['gravity']}, Z's own at -6 "
        f"{keen['z_lowered']} (without it {bare['lowered']}, {bare['raised']}, {bare['gravity_raised']}, "
        f"{bare['gravity']}), the evasion stage kept {held['KEENEYE_lowered_stage']}",
    )
    accuracy = held["TANGLEDFEET_confused"][0]
    numerator, denominator = ABILITY_TANGLED_FEET
    halved = (accuracy * numerator + denominator // 2 - 1) // denominator
    tangled = {
        key: held[f"TANGLEDFEET_{key}"][1] for key in ("confused", "z_confused", "breaker", "calm")
    }
    result.expect(
        tangled["confused"] == halved
        and tangled["z_confused"] > halved
        and tangled["breaker"] == tangled["calm"] == accuracy
        and plain["TANGLEDFEET_confused"][1] == accuracy,
        f"TANGLEDFEET: Zap Cannon ({accuracy}) hits in 100 rolls at a confused holder {tangled['confused']} "
        f"(expected {halved}), Z's own {tangled['z_confused']}, from Mold Breaker {tangled['breaker']}, "
        f"at a holder not confused {tangled['calm']} (a confused Pokémon without it "
        f"{plain['TANGLEDFEET_confused'][1]})",
    )
    accuracy = held["WONDERSKIN_foe"][0]
    damaging = held["WONDERSKIN_damaging"][0]
    raised = -(-ABILITY_WONDER_SKIN_ACCURACY * (ABILITY_STAGE_BASE + 1) // ABILITY_STAGE_BASE)
    skin = {
        key: held[f"WONDERSKIN_{key}"][1]
        for key in ("foe", "ally", "z_ally", "raised", "z_raised", "breaker", "damaging")
    }
    result.expect(
        skin["foe"] == skin["ally"] == ABILITY_WONDER_SKIN_ACCURACY
        and skin["z_ally"] == accuracy
        and skin["raised"] == raised
        and skin["z_raised"] < raised
        and skin["breaker"] == accuracy
        and skin["damaging"] == damaging
        and plain["WONDERSKIN_foe"][1] == plain["WONDERSKIN_ally"][1] == accuracy,
        f"WONDERSKIN: Hypnosis ({accuracy}) hits in 100 rolls from a foe {skin['foe']}, from the ally "
        f"{skin['ally']} (Z's own {skin['z_ally']}), from a foe at accuracy +1 {skin['raised']} (expected {raised}, "
        f"Z's own {skin['z_raised']}), from Mold Breaker {skin['breaker']}, Hydro Pump ({damaging}) "
        f"{skin['damaging']} (without it {plain['WONDERSKIN_foe'][1]}, {plain['WONDERSKIN_ally'][1]})",
    )


def check_ability_critical(result: CheckResult, read: dict[str, Any]) -> None:
    critical = read["CRITICAL"]
    rolls = ABILITY_CRITICAL_ROLLS
    z_odds, odds = ABILITY_CRITICAL_ODDS
    stage, stage_odds = ABILITY_CRITICAL_STAGE
    result.expect(
        critical["stage0"] == [rolls // odds, [odds]]
        and critical["z_stage0"] == [rolls // z_odds, [z_odds]]
        and critical["stage2"] == [rolls // stage_odds, [stage_odds]],
        f"critical hits: Tackle in {rolls} rolls at stage 0 {critical['stage0']} (expected 1 in {odds}), "
        f"Z's own {critical['z_stage0']} (1 in {z_odds}), at stage {stage} {critical['stage2']} "
        f"(1 in {stage_odds}), as [hits, odds rolled]",
    )
    result.expect(
        critical["chant"] == critical["MERCILESS_chant"] == [0, []]
        and critical["MERCILESS_z_chant"] == critical["MERCILESS"] == [rolls, []]
        and critical["MERCILESS_healthy"] == critical["stage0"],
        f"MERCILESS: Tackle in {rolls} rolls at a poisoned target under Lucky Chant {critical['MERCILESS_chant']} "
        f"(Z's own {critical['MERCILESS_z_chant']}), without Lucky Chant {critical['MERCILESS']}, at a healthy "
        f"target {critical['MERCILESS_healthy']}; Lucky Chant without it {critical['chant']}, as [hits, odds rolled]",
    )


def check_ability_dreams(result: CheckResult, read: dict[str, Any]) -> None:
    held, asleep, awake = read["DREAMS"]
    labels = ("Nightmare", "Bad Dreams")
    for index, label in enumerate(labels):
        row, slept, woke = held[index], asleep[index], awake[index]
        result.expect(
            row[1] == slept[1] and row[1] > 0 and woke[1] == 0 and row[3] == 0 and row[5] is True,
            f"COMATOSE asleep to {label}: HP lost in the round {row[1]} (asleep {slept[1]}, awake {woke[1]}), "
            f"after it status {row[3]} and Comatose {row[5]}: {' / '.join(row[6])}",
        )
    bad_dreams = ABILITY_DREAM_HP // ABILITY_BAD_DREAMS_DIVISOR
    result.expect(
        asleep[1][1] == bad_dreams,
        f"BADDREAMS takes an eighth of a sleeper's {ABILITY_DREAM_HP} HP: lost {asleep[1][1]}, "
        f"expected {bad_dreams}: {' / '.join(asleep[1][6])}",
    )
    nightmare = [row[0] for row in (held[0], asleep[0], awake[0])]
    kept = [row[2] for row in (held[0], asleep[0], awake[0])]
    result.expect(
        nightmare == [True, True, False] and kept == [True, True, False],
        f"COMATOSE: Nightmare taken (holder, asleep, awake) {nightmare}, still on after the round {kept}",
    )
    calm, slept_calm, woke_calm = held[2], asleep[2], awake[2]
    result.expect(
        calm[4] == read["chesto"]
        and woke_calm[4] == read["chesto"]
        and calm[6] == woke_calm[6]
        and slept_calm[6] != woke_calm[6]
        and calm[1] == 0,
        f"COMATOSE beside Uproar, a Healer ally and its Chesto Berry: Chesto kept {calm[4] == read['chesto']}, "
        f"messages as an awake Pokémon's {calm[6] == woke_calm[6]}: {' / '.join(calm[6])} "
        f"(asleep: {' / '.join(slept_calm[6])})",
    )
    (name, role_play, entrainment, log), (_, plain_role_play, plain_entrainment, _) = read["GIVEN"]
    result.expect(
        role_play == [True, -1, -1]
        and entrainment == [True, -1, -1]
        and plain_role_play == [True, 0, 0]
        and plain_entrainment == [True, 0, 0],
        f"{name} taken by Role Play: taken, the foes' Attack {role_play[1:]}; given by Entrainment: given, "
        f"the foes' Attack {entrainment[1:]} (Blaze {plain_role_play[1:]}, {plain_entrainment[1:]}): "
        f"{' / '.join(log)}",
    )


def check_ability_knockout(result: CheckResult, read: dict[str, Any]) -> None:
    held, plain = read["BEASTBOOST"]
    unboosted = [0, 0, 0, 0, 0]
    result.expect(
        held[:3] == [[True, [0, 0, 0, 1, 0]], [True, [1, 0, 0, 0, 0]], [False, unboosted]]
        and all(stages == unboosted for _, stages in plain[:3]),
        f"BEASTBOOST: stages after a knockout with Special Defense highest {held[0][1]}, "
        f"with Attack and Speed tied highest {held[1][1]}, after a hit that knocks nothing out {held[2][1]} "
        f"(without it {[stages for _, stages in plain[:3]]}): {' / '.join(held[3])}",
    )
    held, plain = read["SOULHEART"]
    result.expect(
        held[:4] == [True, 1, 2, 0] and plain[:4] == [True, 0, 0, 0],
        f"SOULHEART on the ally: Special Attack after a foe fainted {held[1]}, after its ally fainted too "
        f"{held[2]}, the foe's {held[3]} (without it {plain[1]}, {plain[2]}): {' / '.join(held[4])}",
    )
    receiver, alchemy, plain = read["RECEIVER"]
    for name, rows in (("RECEIVER", receiver), ("POWEROFALCHEMY", alchemy)):
        result.expect(
            rows[0] == ["INTIMIDATE", -1] and rows[1] == [name, 0],
            f"{name}: after its ally with Intimidate fainted and then a foe with Levitate it holds "
            f"{rows[0][0]}, the other foe's Attack {rows[0][1]}; after an ally with Wonder Guard {rows[1][0]} "
            f"({rows[1][1]}): {' / '.join(rows[2])}",
        )
    result.expect(
        plain[:2] == [[None, 0], [None, 0]],
        f"without either: the ally holds {plain[0][0]} and {plain[1][0]}",
    )
    held, plain = read["DANCER"]
    result.expect(
        held["SWORDSDANCE"] == [0, 2, 2, 2]
        and held["FEATHERDANCE"] == [-4, -2, 0, 0]
        and held["failed"] == [0, 6, 0, 0]
        and held["locked"] == [0, 2, 2, 2, 2, 3]
        and held["PETALDANCE"][0] > 0
        and held["PETALDANCE"][1] > 0
        and held["PETALDANCE"][2] > 0
        and held["PETALDANCE"][3] == 0
        and plain["SWORDSDANCE"] == [0, 2, 0, 0]
        and plain["FEATHERDANCE"] == [-2, 0, 0, 0]
        and plain["PETALDANCE"][1] == 0,
        f"DANCER on the foe's ally and the holder's: Attack stages after the foe's Swords Dance "
        f"{held['SWORDSDANCE']}, its Feather Dance on battler 0 {held['FEATHERDANCE']}, a Swords Dance that "
        f"fails at +6 {held['failed']}, with one dancer locked into Thrash and the other Encored, "
        f"stages and the lock and Encore after {held['locked']} (without it {plain['SWORDSDANCE']}, {plain['FEATHERDANCE']}); "
        f"Petal Dance: damage to the holders' side and to the foe's {held['PETALDANCE'][:2]}, the foe's and the "
        f"dancer's lock {held['PETALDANCE'][2:]} (without it {plain['PETALDANCE']}): {' / '.join(held['log'])}",
    )
    held, plain = read["WIMPOUT"]
    labels = (
        "from above half",
        "from below half",
        "from full HP",
        "from Ember",
        "from Sheer Force's Ember",
        "wild, from above half",
        "after its own Double-Edge's recoil",
        "after its own Tackle's Life Orb",
        "after its own Tackle, nothing lost",
        "after a round of sandstorm",
        "after a round of poison",
        "after a round of poison from below half",
        "wild, after a round of poison",
        "switched in onto Stealth Rock",
    )
    wanted = [
        (2, True, 0),
        (0, True, 0),
        (0, False, 0),
        (2, True, 0),
        (0, True, 0),
        (0, True, 3),
        (2, True, 0),
        (2, True, 0),
        (0, False, 0),
        (2, True, 0),
        (2, True, 0),
        (0, True, 0),
        (0, True, 3),
        (0, True, 0),
    ]
    unmoved = [
        (0, True, 0),
        (0, True, 0),
        (0, False, 0),
        (0, True, 0),
        (0, True, 0),
        (0, True, 0),
        (0, True, 0),
        (0, True, 0),
        (0, False, 0),
        (0, True, 0),
        (0, True, 0),
        (0, True, 0),
        (0, True, 0),
        (2, True, 0),
    ]
    for label, row, plain_row, want, plain_want in zip(
        labels, held, plain, wanted, unmoved, strict=True
    ):
        result.expect(
            tuple(row[:3]) == want and tuple(plain_row[:3]) == plain_want,
            f"WIMPOUT {label}: party slot, at or below half, decision {row[:3]} "
            f"(without it {plain_row[:3]}): {' / '.join(row[3])}",
        )
    held, plain = read["EMERGENCYEXIT"]
    labels = (
        "from above half",
        "from full HP",
        "wild, from above half",
        "after its own Double-Edge's recoil",
        "after its own X-Scissor from full HP",
        "after its own X-Scissor into Rocky Helmet",
        "after a round of poison",
        "switched in onto Stealth Rock",
    )
    wanted = [
        (2, True, 0),
        (0, False, 0),
        (0, True, 3),
        (2, True, 0),
        (0, False, 0),
        (2, True, 0),
        (2, True, 0),
        (0, True, 0),
    ]
    unmoved = [
        (0, True, 0),
        (0, False, 0),
        (0, True, 0),
        (0, True, 0),
        (0, False, 0),
        (0, True, 0),
        (0, True, 0),
        (2, True, 0),
    ]
    for label, row, plain_row, want, plain_want in zip(
        labels, held, plain, wanted, unmoved, strict=True
    ):
        result.expect(
            tuple(row[:3]) == want and tuple(plain_row[:3]) == plain_want,
            f"EMERGENCYEXIT {label}: party slot, at or below half, decision {row[:3]} "
            f"(without it {plain_row[:3]}): {' / '.join(row[3])}",
        )


def check_ability_contact(result: CheckResult, read: dict[str, Any]) -> None:
    sleep, paralysis, poison = read["statuses"]
    held, plain = read["AFTERMATH"]
    hurt = ("plain", "breaker", "breaker_damp")
    spared = ("damp", "guard")
    result.expect(
        all(held[k][0] == held[k][1] // ABILITY_AFTERMATH_DIVISOR for k in hurt)
        and all(held[k][0] == 0 for k in spared)
        and all(plain[k][0] == 0 for k in (*hurt, *spared)),
        f"AFTERMATH (1/{ABILITY_AFTERMATH_DIVISOR} of the attacker's maximum HP) on a knocked-out holder: HP "
        "the contact attacker lost of its maximum, "
        + ", ".join(
            f"{k} {held[k][0]}/{held[k][1]} (without it {plain[k][0]})" for k in (*hurt, *spared)
        )
        + f": {' / '.join(held['breaker_damp'][2])}",
    )
    (turns, same, log, rounds), (plain_turns, plain_same, _, plain_rounds) = read["CURSEDBODY"]
    result.expect(
        turns == ABILITY_CURSED_BODY_ROUNDS[0] + 1
        and same
        and rounds == ABILITY_CURSED_BODY_ROUNDS
        and plain_turns == 0
        and not plain_same
        and plain_rounds == [0, 0, 0, 0],
        f"CURSEDBODY: Disable counter {turns} on the attacker's Tackle {same}, after each of four rounds "
        f"{rounds} (without it {plain_turns}, {plain_same}, {plain_rounds}): {' / '.join(log)}",
    )
    statuses = {"sleep": sleep, "paralysis": paralysis, "poison": poison, None: 0}
    held, plain = read["EFFECTSPORE"]
    result.expect(
        all(held[roll] == statuses[status] for roll, status in ABILITY_EFFECT_SPORE)
        and held["OVERCOAT"] == 0
        and held["EMBER"] == 0
        and all(value == 0 for value in plain.values()),
        "EFFECTSPORE: the contact attacker's status for each roll of 100, "
        + ", ".join(
            f"{roll} {held[roll]} (wanted {statuses[status]})"
            for roll, status in ABILITY_EFFECT_SPORE
        )
        + f"; an Overcoat attacker at 0 {held['OVERCOAT']}, Ember at 0 {held['EMBER']} "
        f"(without it {sorted(set(plain.values()))})",
    )
    held, plain = read["INNARDSOUT"]
    result.expect(
        held["plain"][0]
        and held["guard"][0]
        and held["plain"][1] > 0
        and held["guard"][1] == 0
        and held["guard"][2] == "INNARDSOUT"
        and plain["plain"][1] == 0
        and plain["guard"][1] == 0,
        f"INNARDSOUT on a holder Tackle knocks out: HP the attacker lost {held['plain'][1]}, with Magic Guard "
        f"{held['guard'][1]} (without it {plain['plain'][1]}, {plain['guard'][1]}), the holder's ability read "
        f"after {held['guard'][2]}: {' / '.join(held['plain'][3])} | {' / '.join(held['guard'][3])}",
    )
    held, plain = read["POISONTOUCH"]
    result.expect(
        held["plain"] == poison and held["SHIELDDUST"] == 0 and plain["plain"] == 0,
        f"POISONTOUCH: the target's status after a contact hit {held['plain']}, a Shield Dust target's "
        f"{held['SHIELDDUST']} (without it {plain['plain']}, {plain['SHIELDDUST']})",
    )
    held, plain = read["WEAKARMOR"]
    result.expect(
        held["TACKLE"] == ABILITY_WEAK_ARMOR
        and held["EMBER"] == [0, 0]
        and plain["TACKLE"] == [0, 0]
        and plain["EMBER"] == [0, 0],
        f"WEAKARMOR: the holder's Defense and Speed stages after Tackle {held['TACKLE']}, Ember {held['EMBER']} "
        f"(without it {plain['TACKLE']}, {plain['EMBER']})",
    )


def check_ability_after(result: CheckResult, read: dict[str, Any]) -> None:
    held, plain = read["SHEERFORCE_AFTER"]
    result.expect(
        all(
            held[move][0] == (held[move][1] // ABILITY_LIFE_ORB_DIVISOR if hurt else 0)
            for move, hurt in ABILITY_SHEER_FORCE_AFTER
        )
        and all(
            plain[move][0] == plain[move][1] // ABILITY_LIFE_ORB_DIVISOR
            for move, _ in ABILITY_SHEER_FORCE_AFTER
        ),
        f"SHEERFORCE: Life Orb's loss (1/{ABILITY_LIFE_ORB_DIVISOR} of the user's maximum HP) after each move, "
        + ", ".join(
            f"{move} (effect chance {held[move][2]}) {held[move][0]}/{held[move][1]} "
            f"(without it {plain[move][0]}/{plain[move][1]})"
            for move, _ in ABILITY_SHEER_FORCE_AFTER
        ),
    )
    held, plain = read["PICKPOCKET"]
    result.expect(
        all(
            held[case] == ([None, "LEFTOVERS"] if stolen else ["LEFTOVERS", None])
            for case, stolen in ABILITY_PICKPOCKET
        )
        and all(plain[case] == ["LEFTOVERS", None] for case, _ in ABILITY_PICKPOCKET),
        "PICKPOCKET: the attacker's and the holder's items after each move, "
        + ", ".join(
            f"{case.strip('_')} {held[case]} (without it {plain[case]})"
            for case, _ in ABILITY_PICKPOCKET
        ),
    )
    held, plain = read["BERSERK"]
    stage, boost, hits, log = held["DOUBLEKICK"]
    result.expect(
        all(held[label][0] == wanted for label, wanted in ABILITY_BERSERK)
        and all(plain[label][0] == 0 for label, _ in ABILITY_BERSERK)
        and stage == 1
        and boost is not None
        and hits is not None
        and boost > hits
        and plain["DOUBLEKICK"][0] == 0,
        "BERSERK: the holder's Special Attack stage after a hit of 10 that leaves it at "
        + ", ".join(
            f"{label} {held[label][1]}/{held[label][2]} {held[label][0]} (without it {plain[label][0]})"
            for label, _ in ABILITY_BERSERK
        )
        + f"; Double Kick from above half {stage}, raised at message {boost} after the hits' {hits} "
        f"(without it {plain['DOUBLEKICK'][0]}): {' / '.join(log)}",
    )
    held, plain = read["MAGICIAN_GEM"]
    result.expect(
        held["plain"][:2] == ["LEFTOVERS", None]
        and held["gem"][:2] == [None, "LEFTOVERS"]
        and plain["plain"][:2] == [None, "LEFTOVERS"]
        and plain["gem"][:2] == [None, "LEFTOVERS"],
        f"MAGICIAN: the user's and the target's items after Tackle {held['plain'][:2]}, after a Normal Gem's "
        f"Tackle {held['gem'][:2]} (without it {plain['plain'][:2]}, {plain['gem'][:2]}): "
        f"{' / '.join(held['gem'][2])}",
    )


def check_ability_forms(result: CheckResult, read: dict[str, Any]) -> None:
    sleep, paralysis, poison = read["statuses"]
    held, plain, young, other = read["SCHOOLING"]
    start, entered, low, high, reset, log = held
    result.expect(
        start[:2] == [0, 0]
        and entered[:2] == [1, 1]
        and entered[2] > start[2]
        and entered[3] == "SCHOOLING"
        and low[:2] == [0, 0]
        and low[3] == "SCHOOLING"
        and high[:2] == [1, 1]
        and reset == [0, 0],
        f"SCHOOLING on a level-50 Wishiwashi: form, its Pokémon's form, Attack and ability at the start "
        f"{start}, after its switch-in {entered}, after a round at a quarter of its HP {low}, at 30% {high}, "
        f"after its form is reset {reset}: {' / '.join(log)}",
    )
    for label, rows in (
        ("a Wishiwashi without it", plain),
        ("a level-19 Wishiwashi", young),
        ("a Snorlax with it", other),
    ):
        forms = [row[0] for row in rows[:4]] + [rows[4][0]]
        result.expect(forms == [0] * 5, f"SCHOOLING, {label}: forms {forms}")
    held, plain, other, meteor = read["SHIELDSDOWN"]
    start, entered, statuses, low, low_status, high, reset, log = held
    result.expect(
        start[:2] == [3, 3]
        and entered[:2] == [0, 0]
        and entered[2] < start[2]
        and entered[3] == "SHIELDSDOWN"
        and statuses == [0, 0, 0]
        and low[:2] == [3, 3]
        and low[3] == "SHIELDSDOWN"
        and low_status == paralysis
        and high[:2] == [0, 0]
        and reset[:2] == [3, 3],
        f"SHIELDSDOWN on a Minior in form 3: form, its Pokémon's form, Attack and ability at the start "
        f"{start}, after its switch-in {entered}, status after Thunder Wave, Spore and Toxic {statuses}, "
        f"after a round at half its HP {low}, then Thunder Wave {low_status}, after a round at 51% {high}, "
        f"after its form is reset {reset[:2]}: {' / '.join(log)}",
    )
    for label, rows, form in (("a Minior without it", plain, 3), ("a Snorlax with it", other, 0)):
        forms = [rows[0][0], rows[1][0], rows[3][0], rows[5][0], rows[6][0]]
        result.expect(
            forms == [form] * 5 and rows[2] == [paralysis, sleep, poison] and rows[4] == paralysis,
            f"SHIELDSDOWN, {label}: forms {forms}, status after Thunder Wave, Spore and Toxic {rows[2]}, "
            f"after Thunder Wave at half HP {rows[4]}",
        )
    core = meteor[6][2]
    result.expect(
        meteor[1][0] == 0
        and meteor[2] == [0, 0, 0]
        and meteor[3][:2] == [core, core]
        and meteor[6][:2] == [core, core]
        and 1 <= core <= 7,
        f"SHIELDSDOWN on a Minior in form 0: form after its switch-in {meteor[1][0]}, statuses {meteor[2]}, "
        f"form at half HP {meteor[3][:2]} and after its reset {meteor[6][:2]}, its personality's core {core}",
    )
    held, plain, other, last = read["BATTLEBOND"]
    start, before, knocked, ash, after, reset, back, again, unmega, log = held
    result.expect(
        knocked
        and ash[:2] == [3, 3]
        and ash[2] > start[2]
        and ash[3] == "BATTLEBOND"
        and before == [5, 15]
        and after == [3, 20]
        and reset[0] == 3
        and reset[3] == "BATTLEBOND"
        and back[0] == 3
        and back[3] == "BATTLEBOND"
        and again == [3, 20]
        and unmega == 0,
        f"BATTLEBOND on Greninja: Water Shuriken's hits and power before {before}, a knockout {knocked}, "
        f"then form, its Pokémon's form, Attack and ability {ash} (from {start}), Water Shuriken {after}, "
        f"after a reset {reset}, sent in again {back} with Water Shuriken {again}, "
        f"form after Z's un-Mega {unmega}: {' / '.join(log)}",
    )
    for label, rows in (
        ("a Greninja without it", plain),
        ("a Snorlax with it", other),
        ("Greninja knocking out the foe's last Pokémon", last),
    ):
        result.expect(
            rows[2]
            and rows[3][0] == 0
            and rows[1] == [5, 15]
            and rows[4] == [5, 15]
            and rows[7] == [5, 15],
            f"BATTLEBOND, {label}: a knockout {rows[2]}, form {rows[3][0]}, Water Shuriken before and "
            f"after {rows[1]}, {rows[4]}",
        )
    held, plain = read["RKSSYSTEM"]
    result.expect(
        held == [0, "NORMAL", "NORMAL"] and plain == held,
        f"RKSSYSTEM on Silvally, with no Memory in the game: form and types {held} (without it {plain})",
    )


def flag_tested() -> list[str]:
    data = official_data()
    flagged = {name for names in data["ability_flags"].values() for name in names}
    return [*sorted(flagged & set(data["abilities"])), ABILITY_FLAG_CONTROL]


def check_ability_flags(result: CheckResult, read: dict[str, Any]) -> None:
    flags = official_data()["ability_flags"]
    ops = read["flag_ops"]
    result.expect(
        ops == [op for op, _ in ABILITY_FLAG_CASES], f"ability flag cases read: {', '.join(ops)}"
    )
    rows = {row[0]: row[1:] for row in read["FLAGS"]}
    for index, (op, flag) in enumerate(ABILITY_FLAG_CASES):
        took = sorted(name for name, row in rows.items() if row[index])
        refused = sorted(name for name, row in rows.items() if not row[index])
        wanted = sorted(name for name in rows if name in flags[flag])
        result.expect(
            refused == wanted and ABILITY_FLAG_CONTROL in took,
            f"{op} refused for the abilities flagged {flag}: {', '.join(refused) or 'none'} "
            f"(wanted {', '.join(wanted) or 'none'}); worked for {', '.join(took)}",
        )


def roll_cases() -> str:
    def symbol(name: str | None) -> str:
        return f":{name}" if name else "nil"

    rows = [
        f'["{label}", {roll}, {symbol(own)}, {symbol(own_item)}, {symbol(held)}, :{move}]'
        for label, roll, own, own_item, held, move, *_ in ABILITY_ROLLS
    ]
    return "[" + ", ".join(rows) + "]"


def ruby_cases(cases: tuple[tuple[str, bool], ...]) -> str:
    return "[" + ", ".join(f'["{label}", {str(own).lower()}]' for label, own in cases) + "]"


def pressure_cases() -> str:
    rows = [
        f"[:{move}, {target}, [{', '.join(str(index) for index in holders)}]]"
        for move, target, holders, _ in ABILITY_PRESSURE
    ]
    return "[" + ", ".join(rows) + "]"


def side_order_cases() -> str:
    rows = [
        f'["{label}", [{bounce}, {coat}], {str(trick_room).lower()}, {str(ordered).lower()}]'
        for label, (bounce, coat), trick_room, ordered, _ in ABILITY_SIDE_ORDER
    ]
    return "[" + ", ".join(rows) + "]"


def protean_cases() -> str:
    rows = [
        f"[:{species}, :{move}, {f':{third}' if third else 'nil'}]"
        for species, move, third, _, _ in ABILITY_PROTEAN
    ]
    return "[" + ", ".join(rows) + "]"


def protean_pledge_cases() -> str:
    rows = [
        f"[:{move}, :{MOVE_PLEDGES[(index + 1) % len(MOVE_PLEDGES)]}]"
        for index, move in enumerate(MOVE_PLEDGES)
    ]
    return "[" + ", ".join(rows) + "]"


def forecast_cases() -> str:
    weather, base = ABILITY_FORECAST_BASE
    rows = [(weather, base, False), (weather, base + 1, False), (weather, base, True)]
    rows += [(other, base, own) for other in ABILITY_FORECAST_OTHERS for own in (False, True)]
    return "[" + ", ".join(f"[:{w}, {form}, {str(own).lower()}]" for w, form, own in rows) + "]"


def staged(stored: int, boost: int) -> int:
    if boost >= 0:
        return stored * (ABILITY_STAGE_BASE + boost) // ABILITY_STAGE_BASE
    return stored * ABILITY_STAGE_BASE // (ABILITY_STAGE_BASE - boost)


def download_wanted(foes: list[list[Any]], wonder: bool) -> list[int]:
    alive = [foe for foe in foes if not foe[4]]
    defense = sum(staged(d, sd if wonder else dd) for d, _, dd, sd, _ in alive)
    spdef = sum(staged(s, dd if wonder else sd) for _, s, dd, sd, _ in alive)
    if defense and defense >= spdef:
        return [0, 1]
    return [1, 0] if spdef else [0, 0]


def download_z(foes: list[list[Any]]) -> list[int]:
    alive = [foe for foe in foes if not foe[4]]
    defense = sum(foe[0] for foe in alive)
    spdef = foes[0][1] * len(alive)
    return [1, 0] if spdef > defense else [0, 1]


def check_ability_switch_in(result: CheckResult, read: dict[str, Any]) -> None:
    rows = {(row[0], row[1]): row[2:] for row in read["DOWNLOAD"]}
    for (label, own), (foes, wonder, stages, log) in rows.items():
        wanted = download_z(foes) if own else download_wanted(foes, wonder)
        result.expect(
            stages == wanted,
            f"DOWNLOAD, {label}{' (Z own)' if own else ''}: foes' Defense, Special Defense, their stages and "
            f"fainted {foes}, Wonder Room {wonder}: Attack and Special Attack stages {stages} (wanted {wanted}): "
            f"{' / '.join(log)}",
        )
    for label in ABILITY_DOWNLOAD_DIFFERS:
        package, z_own = rows[(label, False)][2], rows[(label, True)][2]
        result.expect(
            package != z_own, f"DOWNLOAD, {label}: the package's {package} differs from Z's {z_own}"
        )
    (_, package, log), (_, z_own, z_log) = read["ILLUMINATE"]
    result.expect(
        package == [0, 0] and z_own != package,
        f"ILLUMINATE: foes' accuracy stages after its switch-in {package} (Z's own {z_own}): "
        f"{' / '.join(log)} | {' / '.join(z_log)}",
    )
    imposter = read["IMPOSTER"]
    for label, own, transformed, copied, kept, log, own_focus, foe_effects, effects in imposter:
        wanted = label not in (ABILITY_IMPOSTER_Z_BLOCKED if own else ABILITY_IMPOSTER_BLOCKED)
        result.expect(
            transformed == wanted and copied == wanted and kept,
            f"IMPOSTER, {label}{' (Z own)' if own else ''}: transformed {transformed} (wanted {wanted}), "
            f"ability copied {copied}, the foe's two-turn move and Sky Drop kept {kept}: {' / '.join(log)}",
        )
        effects_wanted = foe_effects if wanted and not own else [own_focus, -1]
        result.expect(
            effects == effects_wanted,
            f"IMPOSTER, {label}{' (Z own)' if own else ''}: Focus Energy and added type {effects} "
            f"(wanted {effects_wanted}; its own Focus Energy {own_focus}, the foe's and its added type {foe_effects})",
        )
    for own_weather, z_weather, other_weather in read["WEATHER"]:
        name, _, _, held, kept, log = own_weather
        z_held, z_rounds = z_weather[3:5]
        set_held, rounds, set_log = other_weather[3:]
        result.expect(
            held
            and kept == 1
            and not log
            and z_held
            and z_rounds != kept
            and set_held
            and bool(set_log)
            and rounds == z_rounds,
            f"{name} in its own weather with 1 round left: weather kept {held}, rounds {kept}, messages {log} "
            f"(Z's own: rounds {z_rounds}); from another weather: set {set_held}, rounds {rounds}: "
            f"{' / '.join(set_log)}",
        )
    forecast = {(row[0], row[1], row[2]): row[3:] for row in read["FORECAST"]}
    weather, base = ABILITY_FORECAST_BASE
    for start in (base, base + 1):
        form, type1, kept = forecast[(weather, start, False)]
        result.expect(
            form == base and kept,
            f"FORECAST in {weather} from form {start}: form {form} ({type1}), weather kept {kept}",
        )
    z_form, z_type, _ = forecast[(weather, base, True)]
    result.expect(z_form != base, f"FORECAST in {weather}, Z's own: form {z_form} ({z_type})")
    for other in ABILITY_FORECAST_OTHERS:
        package, z_own = forecast[(other, base, False)], forecast[(other, base, True)]
        result.expect(
            package == z_own and package[0] != base,
            f"FORECAST in {other}: form and type {package[:2]} (Z's own {z_own[:2]})",
        )


def check_ability_priority(result: CheckResult, read: dict[str, Any]) -> None:
    held, plain = read["QUEENLYMAJESTY"]
    z_held, z_plain = held[5], plain[5]
    result.expect(
        held[0] == 0
        and held[1] == 0
        and all(lost > 0 for lost in held[2:5])
        and all(lost > 0 for lost in plain[:5])
        and z_held == [False, True, False]
        and all(z_plain),
        f"QUEENLYMAJESTY: the foe's Quick Attack on the holder {held[0]}, on its ally {held[1]}, Tackle {held[2]}, "
        f"the ally's Quick Attack {held[3]}, Mold Breaker's Quick Attack {held[4]} (without it {plain[:5]}); "
        f"Z's own lets through the foe's on the holder, on its ally and the ally's {z_held} "
        f"(without it {z_plain}): {' / '.join(held[6])}",
    )
    _, paralysis, _ = read["statuses"]
    held, plain = read["PRANKSTER"]
    result.expect(
        held["foe"] == 0
        and held["ally"] == paralysis
        and held["other"] == paralysis
        and all(plain[label] == paralysis for label in ("foe", "ally", "other")),
        f"PRANKSTER: Thunder Wave's status on a Dark-type foe {held['foe']}, a Dark-type ally {held['ally']}, "
        f"a foe of another type {held['other']} (without it {[plain[k] for k in ('foe', 'ally', 'other')]}): "
        f"{' / '.join(held['log'])}",
    )
    result.expect(
        held["tackle"] > 0 and plain["tackle"] > 0 and held["spikes"] == plain["spikes"] > 0,
        f"PRANKSTER: Tackle on a Dark-type foe dealt {held['tackle']} (without it {plain['tackle']}); "
        f"Spikes laid {held['spikes']} (without it {plain['spikes']})",
    )
    result.expect(
        held["coat"] == [0, 0] and plain["coat"] == [paralysis, 0],
        f"PRANKSTER: a Dark-type foe's Thunder Wave reflected by the holder's Magic Coat leaves the foe and the "
        f"holder with status {held['coat']} (without it {plain['coat']})",
    )
    result.expect(
        held["called"] == 0 and plain["called"] > 0,
        f"PRANKSTER: the Tackle Sleep Talk calls on Dark-type foes dealt {held['called']} "
        f"(without it {plain['called']})",
    )
    held, plain = read["GALEWINGS"]
    result.expect(
        held["order_full"][0] == 0
        and held["order_short"][-1] == 0
        and held["order_short_own"][0] == 0
        and held["order_tackle"][-1] == 0
        and all(
            plain[key][-1] == 0
            for key in ("order_full", "order_short", "order_short_own", "order_tackle")
        ),
        f"GALEWINGS, the slowest holder's place in the round with Peck: at full HP {held['order_full']}, "
        f"one HP short {held['order_short']}, one HP short by Z's own {held['order_short_own']}; with Tackle "
        f"{held['order_tackle']} (without it {[plain[k] for k in ('order_full', 'order_short', 'order_tackle')]})",
    )
    for label in ("majesty", "guard"):
        blocked = {
            when: held[f"{label}_{when}"]
            for when in ("full", "short", "ordered_full", "ordered_short")
        }
        unblocked = {when: plain[f"{label}_{when}"] for when in blocked}
        result.expect(
            blocked["full"] == 0
            and blocked["ordered_full"] == 0
            and blocked["short"] > 0
            and blocked["ordered_short"] > 0
            and all(lost > 0 for lost in unblocked.values()),
            f"GALEWINGS, Peck into {'Queenly Majesty' if label == 'majesty' else 'Quick Guard'}: damage at full HP "
            f"{blocked['full']}, one HP short {blocked['short']}, one HP short after the round was ordered at full "
            f"{blocked['ordered_full']}, at full after it was ordered one HP short {blocked['ordered_short']} "
            f"(without it {list(unblocked.values())}): {' / '.join(held[f'{label}_full_log'])}",
        )
    result.expect(
        held["guard_short_own"] is False and plain["guard_short_own"] is True,
        f"GALEWINGS: Z's own success check stops Peck one HP short at Quick Guard {not held['guard_short_own']} "
        f"(without it {not plain['guard_short_own']})",
    )
    for label, stopped, dealt, log in read["CALLED_PRIORITY"]:
        result.expect(
            (dealt == 0) == stopped,
            f"CALLED_PRIORITY {label}: the called move dealt {dealt}, "
            f"{'stopped' if stopped else 'let through'} by its caller's priority: {' / '.join(log)}",
        )
    for move, blocker, own, bouncer, coat, stopped, sent, log in read["BOUNCED_PRIORITY"]:
        taunt, attack, partner = sent
        landed = taunt > 0 if move == "TAUNT" else attack < 0 and partner < 0
        quiet = taunt == 0 if move == "TAUNT" else attack == 0 and partner == 0
        result.expect(
            quiet if stopped else landed,
            f"BOUNCED_PRIORITY {move} from a {own or 'plain'} sender, sent back by "
            f"{'Magic Coat on a ' + (bouncer or 'plain') + ' foe' if coat else bouncer}, against {blocker} "
            f"(Quick Guard on the sender's side, Psychic Terrain, or an ability on the sender's ally): the sender's Taunt, Attack stage and its ally's {sent}, "
            f"{'stopped' if stopped else 'let through'} by the sender's priority: {' / '.join(log)}",
        )


def check_ability_aiming(result: CheckResult, read: dict[str, Any]) -> None:
    for drawer, (plain, breaker) in zip(
        ("LIGHTNINGROD", "STORMDRAIN"), read["DRAWING"], strict=True
    ):
        result.expect(
            plain[0] == 0
            and plain[1] == 0
            and plain[2] == 1
            and breaker[0] > 0
            and breaker[1] == 0
            and breaker[2] == 0,
            f"{drawer}: the foe's HP lost, the holder's HP lost and Special Attack stage after a single-target "
            f"move drawn {plain[:3]}, from a Mold Breaker user {breaker[:3]}: {' / '.join(breaker[3])}",
        )
    for move, (plain, held, breaker, coat, coat_breaker) in read["MAGICBOUNCE"]:
        result.expect(
            plain[0] == [False, True] and held[0] == [True, False] and breaker[0] == [False, True],
            f"MAGICBOUNCE: {move} changed the user's and the foe's side {held[0]} (without it {plain[0]}, "
            f"from a Mold Breaker user {breaker[0]}): {' / '.join(held[1])}",
        )
        result.expect(
            coat[0] == [True, False] and coat_breaker[0] == [True, False],
            f"MAGICCOAT: {move} changed the user's and the foe's side {coat[0]} (from a Mold Breaker user "
            f"{coat_breaker[0]}): {' / '.join(coat[1])}",
        )
    for (label, *_, wanted), (_, named, spikes, log) in zip(
        ABILITY_SIDE_ORDER, read["MAGICCOAT_SIDE_ORDER"], strict=True
    ):
        result.expect(
            named == [wanted] and spikes == 1,
            f"MAGICCOAT: Spikes at a Magic Bounce foe 1 beside a Magic Coat foe 3, {label}, sent back "
            f"by {named}, the user's Spikes {spikes} (expected [{wanted}], 1): {' / '.join(log)}",
        )
    for move, held, plain in read["PRESSURE"]:
        result.expect(
            held == 2 and plain == 1,
            f"PRESSURE: {move} spent {held} PP against one foe with Pressure (without it {plain})",
        )
    for (move, target, holders, wanted), spent in zip(
        ABILITY_PRESSURE, read["PRESSURE_CASES"], strict=True
    ):
        result.expect(
            spent == wanted,
            f"PRESSURE: {move} at {target} with Pressure on {list(holders)} spent {spent} PP, "
            f"Showdown's {wanted}",
        )
    for (species, move, third, wanted, unheld), (held, plain) in zip(
        ABILITY_PROTEAN, read["PROTEAN"], strict=True
    ):
        result.expect(
            tuple(held[0]) == wanted and tuple(plain[0]) == unheld,
            f"PROTEAN: {species} with {third or 'no'} third type after {move} is {held[0]} "
            f"(without it {plain[0]}): {' / '.join(held[1])}",
        )
    types = pledge_types()
    for move, (waited, alone) in read["PROTEAN_PLEDGE"]:
        other, before, after, first, log = waited
        result.expect(
            after == before and first != 0,
            f"PROTEAN_PLEDGE: a Protean Greninja's {move} waiting for {other} left it {after}, "
            f"FirstPledge {first} (expected {before} as before, FirstPledge set): {' / '.join(log)}",
        )
        partnered, _, after, first, log = alone
        wanted = [types[move], types[move], None]
        result.expect(
            after == wanted and first == 0,
            f"PROTEAN_PLEDGE: a Protean Greninja's {move} beside {partnered} left it {after}, "
            f"FirstPledge {first} (expected {wanted}, FirstPledge 0): {' / '.join(log)}",
        )


def check_ability_klutz(result: CheckResult, read: dict[str, Any]) -> None:
    klutz = read["KLUTZ"]
    plain, klutz_plain = klutz["plain"]
    wanted = official_data()["klutz_items"]
    result.expect(
        klutz["items"] == wanted and plain == klutz_plain,
        f"KLUTZ: the items it leaves working in game {klutz['items']}, the data file's {wanted}; "
        f"Speed with no item {plain}, with Klutz {klutz_plain}",
    )
    for name, (held, unheld, embargoed) in zip(klutz["items"], klutz["held"], strict=True):
        result.expect(
            held == unheld < plain and embargoed == plain,
            f"KLUTZ: Speed holding {name} with Klutz {held}, without it {unheld}, under Embargo with "
            f"Klutz {embargoed} (no item {plain})",
        )
    held, unheld, embargoed, roomed = klutz["ironball"]
    result.expect(
        held == embargoed == roomed == plain and unheld < plain,
        f"KLUTZ: Speed holding Iron Ball with Klutz {held}, without it {unheld}, under Embargo "
        f"{embargoed}, under Magic Room {roomed} (no item {plain})",
    )


def check_ability_statuses(result: CheckResult, read: dict[str, Any]) -> None:
    paralysis = read["PARALYSIS"]
    plain = paralysis["plain"]
    cut, base = PARALYSIS_SPEED_CUT
    wanted = max(plain * cut // base, 1)
    quick, quick_burned = paralysis["QUICKFEET"]
    result.expect(
        paralysis["paralysed"] == wanted and quick == quick_burned > plain,
        f"paralysis: Speed {paralysis['paralysed']} (expected {wanted}, {cut}/{base} of {plain}); "
        f"paralysed with Quick Feet {quick}, burned with it {quick_burned}",
    )
    hurt, odds = read["CONFUSION"]
    chance, rolls = CONFUSION_ODDS
    result.expect(
        hurt == list(range(chance)) and rolls in odds,
        f"confusion: hit itself at rolls {hurt[:3]}...{hurt[-3:]} ({len(hurt)} of {rolls}, expected below "
        f"{chance}); odds rolled {odds}",
    )


def check_ability_early_bird(result: CheckResult, read: dict[str, Any]) -> None:
    sleep = read["status_ids"]["SLEEP"]
    counts = list(range(*SLEEP_TURNS))
    for held, label, step in ((0, "with Early Bird", EARLY_BIRD_STEP), (1, "without it", 1)):
        rolled, rested = read["EARLYBIRD"][held]
        wanted = [(count + step - 1) // step for count in counts]
        result.expect(
            [count for count, _ in rolled] == counts and [tries for _, tries in rolled] == wanted,
            f"EARLYBIRD: {label}, the sleep counters {[count for count, _ in rolled]} (expected {counts}) "
            f"woke on tries {[tries for _, tries in rolled]} (expected {wanted})",
        )
        rest_wanted = (REST_SLEEP + step - 1) // step
        result.expect(
            rested == [REST_SLEEP, rest_wanted],
            f"EARLYBIRD: {label}, Rest's counter {rested[0]} woke on try {rested[1]} "
            f"(expected {REST_SLEEP}, try {rest_wanted}; asleep {sleep})",
        )


def check_ability_flower_veil_own(result: CheckResult, read: dict[str, Any]) -> None:
    statuses = read["status_ids"]
    wanted = {
        "rest": statuses["SLEEP"],
        "TOXICORB": statuses["POISON"],
        "FLAMEORB": statuses["BURN"],
    }
    for holder, cases in zip(
        ("the Grass Pokémon", "its ally", "neither"), read["FLOWERVEIL_OWN"], strict=True
    ):
        own = {key: cases[key] for key in wanted}
        blocked = holder != "neither"
        result.expect(
            own == wanted
            and all(can is not blocked for can in cases["foe"])
            and all(can is not blocked for can in cases["ally"]),
            f"FLOWERVEIL: held by {holder}, the Grass Pokémon's own Rest, Toxic Orb and Flame Orb leave it "
            f"{own} (expected {wanted}); sleep, poison and burn from a foe {cases['foe']}, from its ally "
            f"{cases['ally']}",
        )


def check_ability_infiltrator(result: CheckResult, read: dict[str, Any]) -> None:
    labels = ("sleep", "poison", "burn", "paralysis", "freeze", "confusion", "Attack drop")
    for held, ally_cases, foe_cases, (ally_sub, foe_sub) in (
        ("with Infiltrator", *read["INFILTRATOR"][0]),
        ("without it", *read["INFILTRATOR"][1]),
    ):
        passes = held == "with Infiltrator"
        result.expect(
            ally_sub is passes and foe_sub is passes,
            f"INFILTRATOR: {held}, Spore put to sleep behind a Substitute from its ally {ally_sub}, "
            f"from a foe {foe_sub} (expected {passes})",
        )
        for attacker, (guarded, open_side), passes in (
            ("its ally", ally_cases, False),
            ("a foe", foe_cases, held == "with Infiltrator"),
        ):
            result.expect(
                all(can is passes for can in guarded) and all(open_side),
                f"INFILTRATOR: {held}, {attacker} gives "
                + ", ".join(f"{label} {can}" for label, can in zip(labels, guarded, strict=True))
                + f" past Safeguard and Mist (expected {passes}); without them {open_side}",
            )


def check_ability_soundproof_sleep(result: CheckResult, read: dict[str, Any]) -> None:
    for label, (calm, uproar, yawn, rested) in zip(
        ("with Soundproof", "without it"), read["SOUNDPROOF_SLEEP"], strict=True
    ):
        result.expect(
            calm and not uproar and not yawn and rested == 0,
            f"SOUNDPROOF: {label}, put to sleep with no uproar {calm}, in an uproar {uproar}, by Yawn "
            f"{yawn}, and its status after its own Rest {rested}",
        )


def check_ability_synchronize(result: CheckResult, read: dict[str, Any]) -> None:
    statuses = read["status_ids"]
    names = ("POISON", "BURN", "PARALYSIS")
    for guard, cases in zip(
        (None, "SAFEGUARD", "MISTYTERRAIN", "WATERBUBBLE"), read["SYNCHRONIZE"], strict=True
    ):
        for name, (held, passed, log) in zip(names, cases, strict=True):
            status = statuses[name]
            wanted = status if guard is None or (guard == "WATERBUBBLE" and name != "BURN") else 0
            result.expect(
                held == status and passed == wanted,
                f"SYNCHRONIZE: {name.lower()} passed back to a foe under {guard or 'nothing'} leaves it "
                f"{passed} (expected {wanted}): {' / '.join(log)}",
            )


def check_ability_weather_heals(result: CheckResult, read: dict[str, Any]) -> None:
    for name, (open_heal, blocked) in zip(
        ("RAINDISH", "DRYSKIN", "ICEBODY"), read["WEATHER_HEALS"], strict=True
    ):
        healed = [line for line in blocked[1] if WEATHER_HEAL_TEXT in line]
        result.expect(
            open_heal[0] > 0 and blocked[0] == 0 and not healed,
            f"{name}: healed {open_heal[0]} in its weather, under Heal Block {blocked[0]} (expected 0, "
            f"no heal message): {' / '.join(blocked[1])}",
        )


def check_ability_heatproof(result: CheckResult, read: dict[str, Any]) -> None:
    burn = [max(hp // BURN_DIVISOR, 1) for hp in BURN_HPS]
    halved = [max(loss // HEATPROOF_DIVISOR, 1) for loss in burn]
    held, plain = read["HEATPROOF"]
    result.expect(
        held == halved and plain == burn,
        f"HEATPROOF: a burn on {list(BURN_HPS)} HP takes {held} (expected {halved}); without it {plain} "
        f"(expected {burn})",
    )


def check_ability_liquid_ooze(result: CheckResult, read: dict[str, Any]) -> None:
    for (guard, held), (drained, hurt, log) in zip(
        (
            ("nothing", "no item"),
            ("nothing", "Big Root"),
            ("Magic Guard", "no item"),
            ("Magic Guard", "Big Root"),
        ),
        read["LIQUIDOOZE"],
        strict=True,
    ):
        guarded = guard == "Magic Guard"
        wanted = 0 if guarded else drained
        said = any("Lodo" in line for line in log)
        result.expect(
            drained > 0 and hurt == wanted and said is not guarded,
            f"LIQUIDOOZE: a Leech Seed user with {guard} and {held} lost {hurt} of the {drained} drained "
            f"(expected {wanted}), the ooze message shown {said}: {' / '.join(log)}",
        )


def check_ability_multitype(result: CheckResult, read: dict[str, Any]) -> None:
    for label, arceus, (plate, leftovers, stolen, kept) in zip(
        (
            "Arceus without Multitype",
            "Arceus with Multitype",
            "Snorlax with Multitype",
            "Snorlax without it",
        ),
        (True, True, False, False),
        read["MULTITYPE"],
        strict=True,
    ):
        result.expect(
            plate is arceus and leftovers is False and stolen is not arceus and kept is False,
            f"MULTITYPE: {label} keeps a plate {plate} (expected {arceus}), Leftovers {leftovers}, takes a "
            f"plate with Thief {stolen} (expected {not arceus}), and a foe's plate stays after its Knock Off {kept}",
        )


def check_ability_pickup(result: CheckResult, read: dict[str, Any]) -> None:
    picked = read["PICKUP"]
    oran, sitrus = picked["items"]
    rolls = [row[0] for row in picked["rolls"]]
    result.expect(
        picked["round"][0] == oran and picked["earlier"][0] == 0 and rolls == [oran, sitrus],
        f"PICKUP: picks up an item used this round {picked['round'][0]} (expected {oran}), one used a round "
        f"earlier {picked['earlier'][0]} (expected 0), and of two used this round, on rolls 0 and 1, {rolls} "
        f"(expected {[oran, sitrus]}): {' / '.join(picked['round'][1])}",
    )


def check_ability_contrary(result: CheckResult, read: dict[str, Any]) -> None:
    cases = read["CONTRARY"]
    wanted = {
        "cause": (-1, True),
        "raise": (-2, True),
        "drop": (1, True),
        "lowest": (-6, True),
        "drum_lowest": (-6, False),
        "drum_highest": (6, True),
        "veiled": (0, True),
    }
    for case, (stage, full) in wanted.items():
        held, whole, log = cases[case]
        shown = [line for line in log if CONTRARY_MESSAGE in line]
        result.expect(
            (held, whole) == (stage, full) and not shown,
            f"CONTRARY {case}: Attack stage {held}, HP {'full' if whole else 'cut'} "
            f"(expected {stage}, {'full' if full else 'cut'}), no '{CONTRARY_MESSAGE}' message: "
            f"{' / '.join(str(line) for line in log)}",
        )
    veiled = cases["veiled"][2][-1]
    result.expect(
        veiled == "false",
        f"CONTRARY: a foe's raise on a Grass-type holder whose partner has Flower Veil can be made {veiled} "
        "(expected false, as Flower Veil stops the drop Contrary makes of it)",
    )
    can = cases["lowest"][2][-1]
    result.expect(
        can == "false", f"CONTRARY: a raise at Attack -6 can be made {can} (expected false)"
    )
    failed = [case for case in ("drum_lowest", "drum_highest") if CONTRARY_FAILED in cases[case][2]]
    result.expect(
        failed == ["drum_highest"],
        f"CONTRARY: Belly Drum fails at {failed} (expected only at +6, as Showdown tests atk >= 6 first)",
    )


def check_ability_harvest(result: CheckResult, read: dict[str, Any]) -> None:
    (empty, held), berry = read["HARVEST"]
    result.expect(
        empty[0] == berry and empty[1] == 0 and held[0] == berry and held[1] == berry,
        f"HARVEST: a berry eaten and harvested is held again ({empty[0]}, {held[0]}, expected {berry}), "
        f"and the item kept after the battle is what it began with: {empty[1]} with none (expected 0), "
        f"{held[1]} with the berry (expected {berry}): {' / '.join(empty[2])}",
    )


def check_ability_wonder_guard(result: CheckResult, read: dict[str, Any]) -> None:
    cases = read["WONDERGUARD"]
    rows = [
        ("a super-effective Ember", cases["super"], False),
        ("a neutral Water Gun", cases["neutral"], True),
        ("a Mold Breaker user's neutral Water Gun", cases["breaker"], False),
    ]
    for move, neutral, breaker, effective in cases["future"]:
        rows += [
            (f"a neutral delayed {move}", neutral, True),
            (f"a Mold Breaker user's neutral delayed {move}", breaker, True),
            (f"a super-effective delayed {move}", effective, False),
        ]
    for label, (lost, log), stopped in rows:
        shown = any(WONDER_GUARD_MESSAGE in line for line in log)
        result.expect(
            (lost == 0 and shown) if stopped else (lost > 0 and not shown),
            f"WONDERGUARD: {label} takes {lost} HP from a Wonder Guard holder, its message "
            f"{'shown' if shown else 'not shown'} (expected {'stopped' if stopped else 'a hit'}): "
            f"{' / '.join(log)}",
        )


def check_ability_shed_skin(result: CheckResult, read: dict[str, Any]) -> None:
    cured, odds = read["SHEDSKIN"]
    chance, sides = SHED_SKIN_ODDS
    result.expect(
        cured == list(range(chance)) and sides in odds,
        f"SHEDSKIN: cured on {len(cured)} of {sides} rolls (expected the first {chance}), rolled out of {odds}",
    )


def check_ability_truant(result: CheckResult, read: dict[str, Any]) -> None:
    sleep = read["status_ids"]["SLEEP"]
    wanted = {
        "awake": [False, True, None, None, False, True, False],
        "asleep": [False, None, False, None, False, True, False],
        "recharge": [False, None, False, None, False, True],
        "called": [False, False, False, True, False],
        "woken": [False, None, True, False],
    }
    for case, loafs in wanted.items():
        rows = read["TRUANT"][case]
        seen = [row[1] if loafs[index] is not None else None for index, row in enumerate(rows)]
        result.expect(
            seen == loafs,
            f"TRUANT: {case}, loafed on {' / '.join(f'{row[0]} {row[1]}' for row in rows)} "
            f"(expected {loafs}, None for steps that are not tries)",
        )
    asleep = read["TRUANT"]["asleep"]
    counts = [asleep[0][4], asleep[2][4]]
    result.expect(
        asleep[0][3] == sleep and counts == [2, 1] and asleep[4][3] == 0,
        f"TRUANT: asleep, the sleep counter after its first two tries {counts} (expected [2, 1]), "
        f"status after the third {asleep[4][3]} (asleep {sleep})",
    )


def check_freeze(result: CheckResult, read: dict[str, Any]) -> None:
    frozen = read["status_ids"]["FROZEN"]
    freeze = read["FREEZE"]
    stuck = [frozen, True, False, False]
    thawed = [0, False, True, True]
    rows = [row[:4] for row in freeze["rolls"]]
    result.expect(
        rows == [thawed] + [stuck] * (THAW_SIDES - 1) and THAW_SIDES in freeze["odds"],
        f"freeze: status, frozen message, thaw message and use on each of {THAW_SIDES} rolls {rows} "
        f"(expected a thaw on the first alone); rolled out of {freeze['odds']}",
    )
    defrost = official_data()["defrost_moves"]
    used = {name: row[:4] for name, row in freeze["defrost"]}
    result.expect(
        all(row == thawed for row in used.values()) and len(used) == len(defrost) - 1,
        f"freeze: the defrost moves thaw their user and are used on a roll that stays frozen: {used}",
    )
    result.expect(
        THAW_SIDES not in freeze["defrost_odds"],
        f"freeze: no thaw roll for a defrost move (rolled out of {freeze['defrost_odds']})",
    )
    plain, fire = (row[:4] for row in freeze["burnup"])
    result.expect(
        plain == stuck and fire == thawed,
        f"freeze: Burn Up stuck for a user that is not Fire-type {plain}, thawing a Fire-type one {fire}",
    )
    status, hp, total = freeze["round"]
    result.expect(
        status == frozen and hp == total,
        f"freeze: after the end of a round status {status} (frozen {frozen}), HP {hp} of {total}",
    )
    frozen_damage, plain_damage = freeze["damage"]
    result.expect(
        frozen_damage == plain_damage,
        f"freeze: a frozen user's Psychic deals {frozen_damage}, an unfrozen one's {plain_damage}",
    )
    held, thaw = freeze["truant"]
    result.expect(
        held[:2] == [frozen, True]
        and held[4:] == [True, False]
        and thaw[:4] == thawed[:3] + [False]
        and thaw[4:] == [False, True],
        f"freeze: a frozen Truant holder due to loaf: stuck {held} (status, frozen message, thaw "
        f"message, use, Truant flag, loafed), thawed {thaw}",
    )
    official = {move["move"] for move in official_data()["moves"]}
    thawing = sorted(freeze["thawing"])
    result.expect(
        thawing == sorted(set(defrost) & official),
        f"freeze: the official moves that thaw their user {thawing} (expected @pkmn/dex's defrost moves)",
    )


def check_hail(result: CheckResult, read: dict[str, Any]) -> None:
    hail = read["HAIL"]
    hail_id = hail["hail_id"]
    wanted = [max(hp // HAIL_DIVISOR, 1) for hp in ROUND_LOSS_HPS]
    sizes = hail["sizes"]
    result.expect(
        [row[0] for row in sizes] == wanted and all(row[2] == 4 for row in sizes),
        f"hail: a round takes {[row[0] for row in sizes]} from {list(ROUND_LOSS_HPS)} HP (expected {wanted}), "
        f"with {[row[2] for row in sizes]} hail messages (expected 4 each)",
    )
    for label, (loss, _, said, weather, _) in hail["sheltered"]:
        spared = 3 if label != "CLOUDNINE" else 0
        result.expect(
            loss == 0 and said == spared and weather == hail_id,
            f"hail: {label} takes {loss} (expected 0), with {said} hail messages (expected {spared})",
        )
    for label, (loss, *_) in hail["exposed"]:
        result.expect(loss > 0, f"hail: {label} takes {loss} (expected a loss)")
    loss, _, said, weather, _ = hail["last"]
    result.expect(
        loss == 0 and said == 0 and weather == 0,
        f"hail on its last round: takes {loss}, {said} hail messages, weather {weather} after (expected 0, 0, 0)",
    )
    _, fainted, _, _, poisoned = hail["falling"]
    result.expect(
        fainted and poisoned > 0,
        f"hail on a holder at 1 HP: fainted {fainted}, and its poisoned Ice-type ally then loses {poisoned} "
        f"(expected true and a loss)",
    )
    calm, hailed, own = read["HAIL_DEFENSE"]
    result.expect(
        hailed == calm and own < calm,
        f"hail: Body Slam on an Ice-type deals {hailed} in hail, {calm} without (expected equal), "
        f"{own} by Z's own type test in hail (expected less)",
    )


def check_poison(result: CheckResult, read: dict[str, Any]) -> None:
    poison = read["POISON"]
    rows = (
        ("plain", POISON_DIVISOR, "poison"),
        ("alquimia", ALQUIMIAVIL_DIVISOR, "poison beside an ALQUIMIAVIL foe"),
    )
    for key, divisor, label in rows:
        wanted = [max(hp // divisor, 1) for hp in ROUND_LOSS_HPS]
        result.expect(
            poison[key] == wanted,
            f"{label}: a round takes {poison[key]} from {list(ROUND_LOSS_HPS)} HP (expected {wanted})",
        )
    stages = [min(round_, TOXIC_CAP) for round_ in TOXIC_ROUNDS]
    toxic_rows = (
        ("toxic", lambda hp, stage: max(hp // TOXIC_DIVISOR, 1) * stage, "bad poison"),
        (
            "alquimia_toxic",
            lambda hp, stage: max(hp * stage // ALQUIMIAVIL_TOXIC_DIVISOR, 1),
            "bad poison beside an ALQUIMIAVIL foe",
        ),
    )
    for key, loss, label in toxic_rows:
        for hp, lost in zip(ROUND_LOSS_HPS, poison[key], strict=True):
            wanted = [min(loss(hp, stage), hp) for stage in stages]
            result.expect(
                lost == wanted,
                f"{label} at {hp} HP: rounds {list(TOXIC_ROUNDS)} take {lost} (expected {wanted})",
            )
    heal = ROUND_LOSS_HPS[0] // 2 - ROUND_LOSS_HPS[0] // POISON_DIVISOR
    result.expect(
        poison["guard"] == 0 and poison["heal"] == heal,
        f"poison: MAGICGUARD takes {poison['guard']} (expected 0), POISONHEAL at half HP is left "
        f"{poison['heal']} short (expected {heal})",
    )


def check_ability_uproar(result: CheckResult, read: dict[str, Any]) -> None:
    sleep = read["sleep"]
    held, plain = read["UPROAR"]
    for index, label in enumerate(("as its turn begins", "at the end of the round")):
        status, log = held[index]
        result.expect(
            status == 0 and plain[index][0] == 0,
            f"SOUNDPROOF: a sleeping holder beside an Uproar {label} is left with status {status} "
            f"(asleep {sleep}; without it {plain[index][0]}): {' / '.join(log)}",
        )
    result.expect(
        held[2] == 0 and plain[2] == -1,
        f"SOUNDPROOF: the holder's Attack stage after a foe's Growl {held[2]} (without it {plain[2]})",
    )


def check_ability_water_bubble(result: CheckResult, read: dict[str, Any]) -> None:
    burn = read["burn"]
    held, plain = read["WATERBUBBLE_CURE"]
    cases = (
        ("cure_check", "after a cure check"),
        ("own_tackle", "after its own Tackle"),
        ("breaker_ember", "after a Mold Breaker foe's Ember on every lowest roll"),
        ("ember", "after a foe's Ember on every lowest roll"),
    )
    for key, label in cases:
        result.expect(
            held[key][0] == 0 and plain[key][0] == burn,
            f"WATERBUBBLE: the holder's status {label} {held[key][0]} (without it {plain[key][0]}, "
            f"burned {burn}): {' / '.join(held[key][-1])}",
        )
    result.expect(
        held["own_tackle"][1] > 0,
        f"WATERBUBBLE: a burned holder's Tackle dealt {held['own_tackle'][1]}",
    )
    cured = held["cure_check"][1]
    result.expect(
        len(cured) == 1
        and cured[0] in held["breaker_ember"][-1]
        and cured[0] not in held["ember"][-1],
        f"WATERBUBBLE: the cure's message {cured} shown after a Mold Breaker foe's Ember burned the "
        f"holder, and not after a foe's Ember without it",
    )
    result.expect(
        held["after_hit"][0] is None and held["z_after_hit"][0] is not None,
        f"WATERBUBBLE: what follows a burned holder's hit raised {held['after_hit'][0]}, "
        f"Z's own {held['z_after_hit'][0]}",
    )


def check_ability_rolls(result: CheckResult, read: dict[str, Any]) -> None:
    rolls = {row[0]: row[1:] for row in read["ROLLS"]}
    for label, roll, _, _, _, move, flinches, added in ABILITY_ROLLS:
        got_flinches, got_added, speed, hit, chance, kings_rock, self_effect = rolls[label]
        result.expect(
            hit and got_flinches == flinches and got_added == added,
            f"{label}: {move} (effect chance {chance}, King's Rock {kings_rock}, self effect {self_effect}) "
            f"at roll {roll}: flinched {got_flinches} (wanted {flinches}), added effect {got_added} "
            f"(wanted {added}), user's Speed stage {speed}",
        )
    (form, lost, total, log), (plain_form, plain_lost, _, _) = read["DISGUISE"]
    result.expect(
        form == 1 and lost == 0 and plain_form == 0 and plain_lost > 0,
        f"DISGUISE: Ember on a Mimikyu leaves it in form {form} having lost {lost}/{total} "
        f"(without it form {plain_form}, lost {plain_lost}): {' / '.join(log)}",
    )


def check_ability_flinch(result: CheckResult, read: dict[str, Any]) -> None:
    move = next(m for m in official_data()["moves"] if m["move"] == ABILITY_FLINCH_MOVE)
    chance = move["effect_chance"]
    real = read["rolled"]
    low, high, control = read[ABILITY_FLINCH_MOVE]
    function, effect, uses, hits, flinches, _ = real
    rate = flinches / hits if hits else 0
    result.expect(
        function == move["function"]
        and effect == chance
        and hits == 2 * uses
        and abs(rate - chance / 100) <= ABILITY_FLINCH_MARGIN,
        f"{ABILITY_FLINCH_MOVE} function {function}, effect chance {effect}: {uses} uses hit {hits} times "
        f"and flinched {flinches} ({rate:.1%} a hit, data {chance}%)",
    )
    result.expect(
        not real[5] and control[5],
        f"King's Rock adds a flinch to {ABILITY_FLINCH_MOVE} {real[5]}, "
        f"to {ABILITY_DOUBLE_HIT} {control[5]}",
    )
    result.expect(
        low[3] == 2 * low[2] and low[4] == low[3] and high[4] == 0,
        f"{ABILITY_FLINCH_MOVE} with every roll lowest: {low[4]} flinches in {low[3]} hits; "
        f"highest: {high[4]} in {high[3]}",
    )
    result.expect(
        control[3] == 2 * control[2] and control[4] == 0,
        f"{ABILITY_DOUBLE_HIT} ({control[0]}) with every roll lowest: {control[4]} flinches in {control[3]} hits",
    )
    bash, kick = read["STENCH"]
    result.expect(
        bash[3] == 2 * bash[2]
        and bash[4] == bash[3]
        and kick[3] == 2 * kick[2]
        and kick[4] == kick[3],
        f"STENCH with every roll lowest: {ABILITY_FLINCH_MOVE} flinched {bash[4]} times in {bash[3]} hits, "
        f"its own chance alone; {ABILITY_DOUBLE_HIT} {kick[4]} in {kick[3]}",
    )


STONES_SCAN_SOURCE = """
found = []
load_data("Data/MapInfos.rxdata").keys.sort.each do |map|
  data = load_data(sprintf("Data/Map%03d.rxdata", map))
  data.events.keys.sort.each do |event|
    data.events[event].pages.each do |page|
      page.list.each do |command|
        params = command.parameters
        script = command.code == 111 && params[0] == 12 ? params[1] : ([355, 655].include?(command.code) ? params[0] : nil)
        next unless script.is_a?(String)
        script.scan(/pbItemBall\\(\\s*(?:PBItems::|:)(\\w+)/) do |match|
          id = getConst(PBItems, match[0].to_sym)
          found.push([map, event, match[0], id ? pbGetPocket(id) : nil, id ? pbIsMail?(id) : nil])
        end
      end
    end
  end
end
found
"""

STONES_STATE_SOURCE = """
name = lambda { |item| item ? getConstantName(PBItems, item) : nil }
table = lambda { |rolled| rolled.keys.sort.map { |key| [name.call(key), name.call(rolled[key])] } }
seed = $PokemonGlobal.z_draw_seed
stored = $PokemonGlobal.z_placed_stones
forms = ZOfficialData::MEGA_STONES.map do |stone, species, _form|
  pause_random_species
  poke = PokeBattle_Pokemon.new(getConst(PBSpecies, species.to_sym), 50)
  resume_random_species
  poke.setItem(getConst(PBItems, stone.to_sym))
  [stone, species, MultipleForms.call("getMegaForm", poke)]
end
[seed, ZStones.placed.map { |item| name.call(item) }, ZStones.pool.map { |item| name.call(item) },
 stored.is_a?(Hash) ? table.call(stored) : nil, table.call(ZStones.roll(seed)), table.call(ZStones.roll(seed)),
 table.call(ZStones.roll(seed + 1)), forms]
"""

STONES_BALL_SOURCE = """
given = []
kernel = class << Kernel; self; end
kernel.send(:alias_method, :z_check_stones_item_ball, :z_stones_item_ball)
kernel.send(:define_method, :z_stones_item_ball) { |item, *rest| given.push(item); true }
begin
  items = ZStones.placed.dup
  %s.each { |item| items.push(getConst(PBItems, item.to_sym)) }
  items.each { |item| Kernel.pbItemBall(item) }
ensure
  kernel.send(:alias_method, :z_stones_item_ball, :z_check_stones_item_ball)
end
given.map { |item| item.is_a?(Integer) ? getConstantName(PBItems, item) : item.to_s }
"""


def expected_stone_pool() -> set[str]:
    data = official_data()
    cap = default_settings()["settings"]["catchMax"]
    plain = [e for e in data["species"] if not e["battle_only"] and not e["mega"]]
    best: dict[str, int] = {}
    for entry in plain:
        best[entry["species"]] = max(best.get(entry["species"], 0), sum(entry["stats"]))
    parents = {e["species"]: e["evolves_from"] for e in data["species"] if e["evolves_from"]}

    def descendants(name: str) -> list[str]:
        found = [child for child, parent in parents.items() if parent == name]
        return [*found, *(more for child in found for more in descendants(child))]

    catchable = set()
    for entry in plain:
        total = sum(entry["stats"])
        last = max([total, *(best[name] for name in descendants(entry["species"]))])
        if total <= cap and last <= cap:
            catchable.add(entry["species"])
    return {e["stone"] for e in data["mega_stones"] if e["species"] in catchable}


def check_stone_roll(
    result: CheckResult, label: str, rows: list[list[str]], placed: set[str], pool: set[str]
) -> dict[str, str]:
    rolled = {original: stone for original, stone in rows}
    stones = list(rolled.values())
    result.expect(
        set(rolled) == placed
        and all(stone is not None for stone in stones)
        and len(set(stones)) == len(stones)
        and set(stones) <= pool,
        f"{label}: {len(rolled)} placed stones rolled, {len(set(stones))} distinct, all in the pool",
    )
    return rolled


def check_placed_stones(session: Session, result: CheckResult) -> None:
    count = len(log_lines(session, STONES_LINE))
    result.expect(count == 1, f"{count} '{STONES_LINE}' log lines")
    if (
        eval_json(session, "ZPackage.applied? && $PokemonGlobal.z_draw_seed.is_a?(Integer)")
        is not True
    ):
        raise CheckError("no game set up by the package is loaded")
    placed = {stone for _, _, stone in PLACED_STONES}
    result.expect(
        len(placed) == len(PLACED_STONES),
        f"{len(PLACED_STONES)} placed stones, {len(placed)} distinct",
    )
    found = eval_json(session, STONES_SCAN_SOURCE)
    balls = {
        (m, e, item) for m, e, item, pocket, mail in found if pocket == STONE_POCKET and not mail
    }
    expected = {*PLACED_STONES, *GIFT_STONE_BALLS}
    result.expect(
        balls == expected,
        f"{len(balls)} pbItemBall calls of a Mega Stone in the maps' events, the check's "
        f"{len(PLACED_STONES)} placed and {len(GIFT_STONE_BALLS)} gifts: "
        f"extra {sorted(balls - expected)}, missing {sorted(expected - balls)}",
    )
    shared = sorted({stone for _, _, stone in GIFT_STONE_BALLS} & placed)
    result.expect(not shared, f"no gift through pbItemBall names a placed stone: {shared}")
    seed, package_placed, pool, stored, rolled, again, other, forms = eval_json(
        session, STONES_STATE_SOURCE
    )
    result.expect(
        sorted(package_placed) == sorted(placed), "the package's placed stones are the check's"
    )
    wanted = expected_stone_pool()
    result.expect(
        set(pool) == wanted,
        f"pool of {len(pool)} stones equals the data's catchable {len(wanted)}: "
        f"extra {sorted(set(pool) - wanted)}, missing {sorted(wanted - set(pool))}",
    )
    stone_forms = {(e["stone"], e["species"]): e["form"] for e in official_data()["mega_stones"]}
    wrong_forms = [
        f"{stone} on {species}: {form}"
        for stone, species, form in forms
        if form != stone_forms[(stone, species)]
    ]
    result.expect(
        not wrong_forms,
        f"{len(forms)} pool stones give their species the data's Mega form; wrong: {wrong_forms}",
    )
    first = check_stone_roll(result, f"seed {seed}", rolled, placed, set(pool))
    second = check_stone_roll(result, f"seed {seed + 1}", other, placed, set(pool))
    result.expect(rolled == again, f"seed {seed} rolls the same twice")
    differing = sum(1 for original in placed if first.get(original) != second.get(original))
    result.expect(differing > 0, f"seeds {seed} and {seed + 1} differ at {differing} placed stones")
    roll_on = default_settings()["settings"]["rollPlacedStones"] is True
    if roll_on:
        result.expect(stored == rolled, f"the save keeps seed {seed}'s roll from its new game")
    else:
        result.expect(stored is None, "the save keeps no roll while rollPlacedStones is off")
    given = eval_json(session, STONES_BALL_SOURCE % ruby_list(list(STONE_UNPLACED)))
    order = [*package_placed, *STONE_UNPLACED]
    table = first if roll_on else {}
    wanted_given = [table.get(item, item) for item in order]
    result.expect(
        given == wanted_given,
        f"{len(given)} item balls through the hooked pbItemBall: each placed stone given as its roll, "
        f"{', '.join(STONE_UNPLACED)} as they are",
    )
    mismatched = [
        line
        for line in log_lines(session, "package placed stone ")
        if (m := STONE_ROLLED_LINE.search(line)) and first.get(m.group(1)) != m.group(2)
    ]
    result.expect(not mismatched, f"every 'rolled as' log line names the seed's roll: {mismatched}")


def official_symbol(identifier: str) -> str:
    return next(move["move"] for move in official_data()["moves"] if move["official"] == identifier)


def minimize_cases() -> list[str]:
    return [*official_data()["minimize_moves"], *MOVE_MINIMIZE_CONTROLS]


def mimic_cases() -> list[str]:
    return [*official_data()["fail_mimic_moves"], *MOVE_MIMIC_CONTROLS]


def check_move_fangs(result: CheckResult, read: dict[str, Any]) -> None:
    statuses = read["move_status_ids"]
    chances = {move["move"]: move["effect_chance"] for move in official_data()["moves"]}
    for (name, chance, cases), status_name in zip(read["FANGS"], MOVE_FANG_STATUSES, strict=True):
        status = statuses[status_name]
        wanted = {
            "both": [status, True],
            "status": [status, False],
            "flinch": [0, True],
            "neither": [0, False],
            "serene_both": [status, True],
            "serene_neither": [0, False],
            "shield_dust": [0, False],
            "sheer_force": [0, False],
        }
        got = {key: row[:2] for key, row in cases.items()}
        odds = sorted({odd for row in cases.values() for odd in row[2]})
        result.expect(
            chance == chances[name] and got == wanted,
            f"{name}: effect chance {chance} (data {chances[name]}); status and flinch for each roll {got} "
            f"(expected {wanted})",
        )
        result.expect(
            MOVE_ROLL_ODDS in odds and MOVE_Z_FANG_SIDES not in odds,
            f"{name}: rolled out of {odds} (expected each effect out of {MOVE_ROLL_ODDS}, "
            f"none out of {MOVE_Z_FANG_SIDES})",
        )


def check_move_spirit_shackle(result: CheckResult, read: dict[str, Any]) -> None:
    shackle = read["SPIRIT_SHACKLE"]
    wanted = {
        "plain": [0, True, True],
        "sheer_force": [-1, True, False],
        "shield_dust": [-1, True, False],
        "ghost": [-1, True, False],
        "substitute": [-1, True, False],
        "trapped": [3, True, False],
    }
    got = {key: shackle[key] for key in wanted}
    result.expect(
        shackle["data"] == ["E01", MOVE_ROLL_ODDS] and got == wanted,
        f"Spirit Shackle: class and chance {shackle['data']}; trapper, hit and message {got} "
        f"(expected {wanted})",
    )


def check_move_pollen_puff(result: CheckResult, read: dict[str, Any]) -> None:
    puff = read["POLLEN_PUFF"]
    wanted = {
        "ally": lambda total: [1 + total // 2, total, False, False, True],
        "ally_full": lambda total: [total, total, True, False, True],
        "ally_blocked": lambda total: [1, total, True, False, True],
        "user_blocked": lambda total: [1, total, False, True, True],
    }
    wanted = {key: row(puff[key][1]) for key, row in wanted.items()}
    got = {key: puff[key] for key in wanted}
    foe, foe_total = puff["foe"][:2]
    blocked_foe, _ = puff["foe_user_blocked"][:2]
    result.expect(
        puff["data"] == "E02" and got == wanted,
        f"Pollen Puff: class {puff['data']}; on an ally HP, total, no-effect, Heal Block and use messages {got} "
        f"(expected {wanted})",
    )
    result.expect(
        foe < foe_total and blocked_foe < foe_total,
        f"Pollen Puff: a foe at {foe_total} HP left at {foe}, and at {blocked_foe} by a user under Heal Block",
    )


def check_move_nuzzle(result: CheckResult, read: dict[str, Any]) -> None:
    rows = {name: rest for name, *rest in read["NUZZLE"]}
    code, accuracies, hits = rows["NUZZLE"]
    thunder_code, thunder_accuracies, thunder_hits = rows["THUNDER"]
    result.expect(
        code == "007" and len(set(accuracies)) == 1 and not any(hits),
        f"Nuzzle: class {code}; accuracy in {', '.join(MOVE_WEATHERS)} {accuracies}; hits a target in "
        f"{', '.join(MOVE_CHARGING)} {hits} (expected Thunder Shock's class, one accuracy, no hit)",
    )
    result.expect(
        thunder_code == "008"
        and len(set(thunder_accuracies)) == len(MOVE_WEATHERS)
        and all(thunder_hits),
        f"Thunder, unchanged: class {thunder_code}, accuracy {thunder_accuracies}, hits {thunder_hits}",
    )


def check_move_minimize(result: CheckResult, read: dict[str, Any]) -> None:
    telling = []
    for name, plain, minimized, accuracy, doubled, hit, power_doubled in read["MINIMIZE"]:
        trampling = name not in MOVE_MINIMIZE_CONTROLS
        factor = MOVE_MINIMIZE_FACTOR if trampling else 1
        if trampling and power_doubled not in (plain, plain * factor):
            telling.append(name)
        result.expect(
            minimized == plain * factor
            and accuracy is trampling
            and doubled is trampling
            and hit is trampling,
            f"Minimize against {name}: damage {plain} then {minimized} (expected x{factor} to the damage, "
            f"{plain * factor}; doubling the power gives {power_doubled}), tramples {accuracy} and {doubled}, "
            f"hits at -6 accuracy {hit}",
        )
    result.expect(
        bool(telling),
        f"Minimize: trampling moves whose doubled power deals other than double damage {telling} "
        f"(expected at least one, so the step is told apart)",
    )
    official = {move["move"] for move in official_data()["moves"]}
    wanted = sorted(set(official_data()["minimize_moves"]) & official)
    got = sorted(read["TRAMPLING"])
    result.expect(
        got == wanted,
        f"Minimize: the official moves that trample it {got} (expected @pkmn/dex's minimize moves "
        f"alone)",
    )


def check_move_thaw(result: CheckResult, read: dict[str, Any]) -> None:
    frozen = read["move_status_ids"]["FROZEN"]
    thawing = set(official_data()["thaws_target_moves"])
    got = {name: [status, hit] for name, status, hit in read["THAW"]}
    wanted = {name: [0 if name in thawing else frozen, True] for name in got}
    result.expect(
        got == wanted and thawing <= set(got),
        f"thaw: a frozen target's status and hit after each move {got} (expected {wanted})",
    )


def check_move_dark_void(result: CheckResult, read: dict[str, Any]) -> None:
    void = read["DARK_VOID"]
    wanted = {
        "snorlax": [False, False, True, False, False],
        "darkrai": [True, False, False, False, True],
        "mega_darkrai": [True, False, False, False, True],
        "bounced": [False, True, False, True, True],
    }
    result.expect(
        void == wanted,
        f"Dark Void: the first foe asleep, user asleep, '¡Pero falló!', user's ally asleep and second foe asleep "
        f"for each user {void} (expected {wanted})",
    )


def check_ability_spread_bounce(result: CheckResult, read: dict[str, Any]) -> None:
    data = official_data()
    reflectable = set(data["move_flags"]["reflectable"])
    wanted_moves = [
        move["move"]
        for move in data["moves"]
        if move["move"] in reflectable and move["target"] == "AllOpposing"
    ]
    got = {move: (sound, dict(cases)) for move, sound, cases in read["SPREAD_BOUNCE"]}
    result.expect(
        sorted(got) == sorted(wanted_moves),
        f"spread bounce: the reflectable moves aimed at both foes {sorted(got)} (expected {sorted(wanted_moves)})",
    )
    plain = [[0, 1], [0, 3]]
    first = [[1, 0], [1, 2], [0, 3]]
    for move, (sound, cases) in got.items():
        wanted = {
            "none": (plain, 0),
            "first": (first, 1),
            "second": ([[3, 0], [3, 2], [0, 1]], 1),
            "both": ([[1, 0], [1, 2], [3, 0], [3, 2]], 2),
            "coat": (first, 1),
            "breaker": (plain, 0),
            "breaker_coat": (first, 1),
            "sender_ally": (first, 1),
            "sender_ally_coat": (first, 1),
            "fainted_foe": ([[3, 0], [3, 2]], 1),
            "fainted_ally": ([[1, 0], [0, 3]], 1),
            "soundproof": ([[1, 0], [0, 3]] if sound else first, 1),
            "coat_second": ([[3, 0], [3, 2], [1, 0], [1, 2]], 2),
        }
        read_cases = {name: (pairs, bounces) for name, (pairs, bounces, _) in cases.items()}
        last = {name: used for name, (_, _, used) in cases.items()}
        result.expect(
            read_cases == wanted
            and all(used == [True, False, False, False] for used in last.values()),
            f"spread bounce: {move}'s (user, target) hits and bounce messages for each case {read_cases} "
            f"(expected {wanted}), the move recorded as last used by battlers {last}",
        )


ABILITY_BOUNCE_HELD_SHOWN = {
    "protect": "se está protegiendo",
    "spiky": "se está protegiendo",
    "baneful": "se está protegiendo",
    "crafty": "Truco Defensa ha protegido",
    "quick": "protegido por Anticipo",
    "psychic": "Campo Psíquico protegió",
    "wide": "protegido por Vastaguardia",
}
ABILITY_BOUNCE_HELD_SIDE = ("crafty", "quick", "psychic", "wide")
ABILITY_BOUNCE_HELD_SPREAD_ONLY = ("wide",)
ABILITY_BOUNCE_MISSED = "ha evitado el ataque"


def check_ability_bounce_held(result: CheckResult, read: dict[str, Any]) -> None:
    for stop, cases in read["BOUNCE_HELD"]:
        for coat, (single, spread) in zip((False, True), cases, strict=True):
            holder = "Magic Coat" if coat else "Magic Bounce"
            sent_taunt, held_taunt, sent_back, log = single
            if stop == "none" or stop in ABILITY_BOUNCE_HELD_SPREAD_ONLY:
                wanted_single = (True, False, 1)
            elif stop == "noguard":
                wanted_single = (False, True, 0)
            else:
                wanted_single = (False, False, 0)
            shown = ABILITY_BOUNCE_HELD_SHOWN.get(stop, ABILITY_BOUNCE_MISSED)
            stopped = stop not in ("none", "noguard")
            result.expect(
                (sent_taunt, held_taunt, sent_back) == wanted_single
                and (
                    not stopped
                    or stop in ABILITY_BOUNCE_HELD_SPREAD_ONLY
                    or any(shown in line for line in log)
                ),
                f"bounce held: Taunt at a {holder} foe ({stop}): sender taunted, foe taunted, sent back "
                f"{(sent_taunt, held_taunt, sent_back)} (expected {wanted_single}, '{shown}' shown when "
                f"stopped): {' / '.join(log)}",
            )
            for free, (stages, spread_back, spread_log) in zip((False, True), spread, strict=True):
                side = stop in ABILITY_BOUNCE_HELD_SIDE
                hit = -1 if stop == "noguard" else 0
                if stop == "none":
                    wanted = ([-2, 0, -2, 0], 2) if free else ([-1, 0, -1, -1], 1)
                elif free and not side:
                    wanted = ([-1, hit, -1, 0], 1)
                else:
                    wanted = ([0, hit, 0, 0 if side else -1], 0)
                result.expect(
                    (stages, spread_back) == wanted
                    and (not stopped or any(shown in line for line in spread_log)),
                    f"bounce held: Growl at a {holder} foe ({stop}) beside a "
                    f"{'Magic Bounce' if free else 'plain'} foe: Attack stages {stages}, sent back {spread_back} "
                    f"(expected {wanted}, '{shown}' shown when stopped): {' / '.join(spread_log)}",
                )
    labels = [
        "alone, flying",
        "alone, grounded",
        "beside a foe, flying, aimed at it",
        "beside a foe, flying, aimed at the other",
        "beside a foe, grounded",
    ]
    wanted_side = [
        ([False, True], 0),
        ([True, False], 1),
        ([False, True], 0),
        ([True, False], 1),
        ([True, False], 1),
    ]
    for sender, move, cases in read["SIDE_BOUNCE_HELD"]:
        got = [(changed, sent_back) for changed, sent_back in cases]
        result.expect(
            got == wanted_side,
            f"bounce held: {move} from a {sender} foe's opponent, the user's and the foe's side changed and "
            f"sent back for {labels}: {got} (expected {wanted_side})",
        )


def check_move_relic_song(result: CheckResult, read: dict[str, Any]) -> None:
    relic = read["RELIC_SONG"]
    both_form, both_changes, first, second = relic["both"]
    one_form, one_changes, *_ = relic["one"]
    sheer_form, sheer_changes, *_ = relic["sheer_force"]
    result.expect(
        [both_form, both_changes, one_form, one_changes, sheer_form, sheer_changes]
        == [1, 1, 1, 1, 0, 0]
        and first == second > 0,
        f"Relic Song: Meloetta's form and form changes after hitting both foes {both_form}, {both_changes} "
        f"(damage {first} and {second}), one foe {one_form}, {one_changes}, with Sheer Force {sheer_form}, "
        f"{sheer_changes} (expected one change after both hits, equal damage, none with Sheer Force)",
    )


def check_move_corrosion(result: CheckResult, read: dict[str, Any]) -> None:
    for name, code, cases in read["CORROSION"]:
        wanted = {key: key in MOVE_CORRODED for key in cases}
        result.expect(
            cases == wanted,
            f"Corrosion with {name} ({code}): target poisoned {cases} (expected {wanted})",
        )


def check_move_v_create(result: CheckResult, read: dict[str, Any]) -> None:
    ally, target, drops = read["V_CREATE"]
    result.expect(
        ally == 0 and target > 0 and drops == MOVE_V_CREATE_DROPS,
        f"V-create: ally lost {ally} HP, target {target}, user's Attack, Defense, Sp. Atk, Sp. Def, Speed "
        f"stages {drops} (expected 0, some, {MOVE_V_CREATE_DROPS})",
    )


def check_move_ohko(result: CheckResult, read: dict[str, Any]) -> None:
    for name, accuracy, cases in read["OHKO"]:
        cold = name == "SHEERCOLD"
        hits = {key: row[0] for key, row in cases.items()}
        wanted = {
            "below": True,
            "at": False,
            "ice_below": True,
            "ice_at": False,
            "no_guard_user": True,
            "no_guard_target": True,
            "no_guard_higher": False,
            "no_guard_sturdy": False,
            "ice_target": not cold,
            "ice_target_no_guard": not cold,
        }
        low = MOVE_SHEER_COLD_ACCURACY if cold else accuracy
        result.expect(
            hits == wanted,
            f"{name} at accuracy {accuracy} ({low} for a user that is not Ice-type): hits {hits} "
            f"(expected {wanted})",
        )


def check_move_earthquake(result: CheckResult, read: dict[str, Any]) -> None:
    quake = read["EARTHQUAKE"]
    plain = quake["plain"]
    for key, factor in MOVE_EARTHQUAKE_FACTORS.items():
        wanted = plain * factor
        result.expect(
            abs(quake[key] - wanted) <= wanted * ABILITY_DAMAGE_MARGIN,
            f"Earthquake {key}: damage {quake[key]} against {plain} plain (expected x{factor})",
        )


def weakened_cases() -> str:
    rows = [
        f'[:{move}, "{terrain}", :{charging}]' for move, terrain, charging in MOVE_WEAKENED_CASES
    ]
    return "[" + ", ".join(rows) + "]"


def check_move_terrain_weakened(result: CheckResult, read: dict[str, Any]) -> None:
    for (move, terrain, charging), (name, base, dealt, by_power) in zip(
        MOVE_WEAKENED_CASES, read["TERRAIN_WEAKENED"], strict=True
    ):
        halved = modified(base, MOVE_TERRAIN_HALF)
        wanted = by_power[halved - 1]
        final = modified(dealt["plain"], MOVE_TERRAIN_HALF)
        result.expect(
            name == move and dealt["terrain"] == wanted and wanted != final,
            f"{name} under {terrain}: damage {dealt['terrain']} against {dealt['plain']} plain (expected {wanted}, "
            f"the damage at power {halved}, the halved base power; halving the damage would give {final})",
        )
        result.expect(
            dealt["charging_terrain"] == dealt["charging"],
            f"{name} under {terrain} at a target in {charging}: damage {dealt['charging_terrain']} against "
            f"{dealt['charging']} without the terrain (expected no halving at a semi-invulnerable target)",
        )


def check_move_gust(result: CheckResult, read: dict[str, Any]) -> None:
    for move, gust in read["GUST"]:
        plain = gust["plain"]
        for key, factor in MOVE_GUST_POWER_FACTORS.items():
            wanted = plain * factor
            result.expect(
                abs(gust[key] - wanted) <= wanted * ABILITY_DAMAGE_MARGIN,
                f"{move} {key}: damage {gust[key]} against {plain} plain (expected x{factor})",
            )
        for key, base in MOVE_GUST_DAMAGE_DOUBLED.items():
            wanted = gust[base] * MOVE_GUST_DOUBLING
            result.expect(
                gust[key] == wanted,
                f"{move} {key}: damage {gust[key]} against {gust[base]} {base} "
                f"(expected x{MOVE_GUST_DOUBLING} to the damage, {wanted})",
            )
        wanted = gust["bounce"] * ABILITY_TECHNICIAN / MOVE_MODIFIER_BASE
        result.expect(
            abs(gust["technician_bounce"] - wanted) <= wanted * ABILITY_DAMAGE_MARGIN,
            f"{move} technician_bounce: damage {gust['technician_bounce']} against {gust['bounce']} "
            f"bounce (expected Technician's x{ABILITY_TECHNICIAN}/{MOVE_MODIFIER_BASE} on the undoubled power)",
        )


def chained(modifier: int, other: int) -> int:
    return (modifier * other + MOVE_MODIFIER_BASE // 2) // MOVE_MODIFIER_BASE


def power_cases() -> str:
    rows = []
    for name, move, power, setup in MOVE_POWER_CASES:
        held = "nil" if power is None else str(power)
        rows.append(f'["{name}", "{move}", {held}, {ruby_names(setup)}]')
    return "[" + ", ".join(rows) + "]"


def stat_wanted(stat: int, stage: int, setup: Iterable[str]) -> tuple[int, int]:
    staged = stat * (2 + stage) // 2 if stage >= 0 else stat * 2 // (2 - stage)
    chain = MOVE_MODIFIER_BASE
    for effect in setup:
        chain = chained(chain, ABILITY_STAT_MODIFIERS[effect])
    return modified(staged, chain), chain


def stat_cases() -> str:
    rows = []
    for name, move, target, varied, stat, staged, stage, setup in ABILITY_STAT_CASES:
        wanted, _ = stat_wanted(stat, stage, setup)
        rows.append(
            f'["{name}", "{move}", {target}, "{varied}", {stat}, "{staged}", {stage}, '
            f"{ruby_names(setup)}, {ABILITY_STAT_OTHER[varied]}, {wanted}]"
        )
    return "[" + ", ".join(rows) + "]"


def stat_held_cases() -> str:
    rows = []
    for name, move, power, own, held, varied, stat, other, modifier in ABILITY_STAT_HELD_CASES:
        names = ", ".join("nil" if part is None else f'"{part}"' for part in (own, held))
        rows.append(
            f'["{name}", "{move}", {power}, {names}, "{varied}", {stat}, {other}, {modified(stat, modifier)}]'
        )
    return "[" + ", ".join(rows) + "]"


def bond_case() -> str:
    move, power, attack, defense = ABILITY_BOND_CASE
    return f'"{move}", {power}, "attack", {attack}, {defense}'


def damage_step_cases() -> str:
    stat = DAMAGE_STEP_STAT
    rows = [
        f'["{name}", "{move}", {power}, "{foe}", {"nil" if setup is None else f'"{setup}"'}, {stat}, {stat}]'
        for name, move, power, foe, setup, _ in DAMAGE_STEP_CASES
    ]
    move, power, attack, defense = DAMAGE_STEP_BOND
    rows.append(
        f'["parental_bond_second", "{move}", {power}, "SNORLAX", "PARENTALBOND", {attack}, {defense}]'
    )
    return "[" + ", ".join(rows) + "]"


def damage_stepped(damage: int, step: tuple[str, int]) -> tuple[int, int]:
    kind, value = step
    if kind == "modify":
        return modified(damage, value), (
            damage * value + MOVE_MODIFIER_BASE // 2
        ) // MOVE_MODIFIER_BASE
    if kind == "critical":
        return damage * 3 // 2, (damage * 3 + 1) // 2
    wanted = damage
    for _ in range(value):
        wanted //= 2
    return wanted, (damage * 2 + 2**value) // 2 ** (value + 1)


def check_damage_steps(result: CheckResult, read: dict[str, Any]) -> None:
    dealt = {
        name: (damage, critical, typemod)
        for name, damage, critical, typemod in read["DAMAGE_STEPS"]
    }
    for name, move, power, foe, setup, step in DAMAGE_STEP_CASES:
        base = stat_damage(power, DAMAGE_STEP_STAT, DAMAGE_STEP_STAT)
        wanted, rounded_up = damage_stepped(base, step)
        damage, critical, typemod = dealt[name]
        result.expect(
            damage == wanted != rounded_up and critical == (step[0] == "critical"),
            f"DAMAGE {name}: power-{power} {move} from a Snorlax at {foe}, Attack and Defense {DAMAGE_STEP_STAT}, "
            f"under {setup or 'nothing'}, damage {base} before the step ({step[0]} {step[1]}), dealt {damage} "
            f"(critical {critical}, typemod {typemod}); expected {wanted} as Showdown's Gen 7 modifyDamage rounds "
            f"it, where rounding half up gives {rounded_up}",
        )
    move, power, attack, defense = DAMAGE_STEP_BOND
    base = stat_damage(power, attack, defense)
    second = modified(base, ABILITY_BOND_SECOND)
    wanted, rounded_up = damage_stepped(second, ("modify", ABILITY_BOND_STAB))
    damage = dealt["parental_bond_second"][0]
    result.expect(
        damage == wanted != rounded_up,
        f"DAMAGE parental_bond_second: power-{power} {move} with STAB at Attack {attack} against Defense {defense}, "
        f"base damage {base}, Parental Bond's second hit dealt {damage}; expected "
        f"×{ABILITY_BOND_SECOND}/{MOVE_MODIFIER_BASE} on the base damage, {second}, then STAB rounded half down, "
        f"{wanted} (STAB rounded half up gives {rounded_up})",
    )


def stat_damage(power: int, attack: int, defense: int) -> int:
    return (2 * ABILITY_STAT_LEVEL // 5 + 2) * power * attack // defense // 50 + 2


def check_ability_stat_held(result: CheckResult, read: dict[str, Any]) -> None:
    for name, dealt, plain in read["STAT_ABILITIES"]:
        case = next(case for case in ABILITY_STAT_HELD_CASES if case[0] == name)
        _, move, power, own, held, varied, stat, other, modifier = case
        wanted = modified(stat, modifier)
        attack, defense = (wanted, other) if varied == "attack" else (other, wanted)
        expected = stat_damage(power, attack, defense)
        result.expect(
            dealt == plain == expected,
            f"STAT {name}: power-{power} {move}, its {varied} side's stat {stat} and the other side's {other}, the user holding {own}, "
            f"the target {held}, dealt {dealt}; expected {varied} x{modifier}/{MOVE_MODIFIER_BASE}, {wanted}, "
            f"dealing {expected} (the game, without either ability, dealt {plain} at {wanted})",
        )

    move, power, attack, defense = ABILITY_BOND_CASE
    base = stat_damage(power, attack, defense)
    wanted = modified(modified(base, ABILITY_BOND_SECOND), ABILITY_BOND_STAB)
    rounded_up = (base * ABILITY_BOND_STAB + MOVE_MODIFIER_BASE // 2) // MOVE_MODIFIER_BASE
    final = modified(rounded_up, ABILITY_BOND_SECOND)
    result.expect(
        read["STAT_BOND"] == wanted != final,
        f"STAT parental_bond_second: power-{power} {move} with STAB at Attack {attack} against Defense {defense}, "
        f"base damage {base}, Parental Bond's second hit dealt {read['STAT_BOND']}; expected "
        f"×{ABILITY_BOND_SECOND}/{MOVE_MODIFIER_BASE} on the base damage, then STAB, {wanted} "
        f"(the bond in the final multiplier after STAB rounded half up gives {final})",
    )

    held, plain = read["STAT_CONFUSION"]
    result.expect(
        held == plain,
        f"STAT fur_coat_confusion: a Fur Coat holder's confusion hit on itself dealt {held}, without it {plain} "
        "(expected the same: confusion damage reads no ability)",
    )


def check_ability_stat_rounding(result: CheckResult, read: dict[str, Any]) -> None:
    for name, dealt, plain in read["STAT_ROUNDING"]:
        case = next(case for case in ABILITY_STAT_CASES if case[0] == name)
        _, move, _, varied, stat, staged, stage, setup = case
        wanted, chain = stat_wanted(stat, stage, setup)
        telling = plain[0] != plain[1] and plain[2] != plain[1]
        result.expect(
            dealt == plain[1] and telling,
            f"STAT {name}: {move} with {varied} {stat}, {staged} stage {stage}, under {'/'.join(setup)} "
            f"(x{chain}/{MOVE_MODIFIER_BASE}) dealt {dealt}, expected {varied} {wanted} after the stage, "
            f"rounded half down, dealing {plain[1]}; at {wanted - 1} and {wanted + 1} {plain[0]} and "
            f"{plain[2]}, told apart {telling}",
        )


def power_item_cases() -> str:
    rows = []
    for name, species, move, held, foe, weather, _ in MOVE_POWER_ITEM_CASES:
        parts = ", ".join("nil" if part is None else f'"{part}"' for part in (*held, foe, weather))
        rows.append(f'["{name}", "{species}", "{move}", [{parts}]]')
    return "[" + ", ".join(rows) + "]"


def power_item_wanted(steps: Iterable[str]) -> tuple[int, int]:
    chain = MOVE_MODIFIER_BASE
    decimal = MOVE_MODIFIER_BASE
    for step in steps:
        numerator, factor = MOVE_POWER_ITEM_STEPS[step]
        chain = ruby_round(chain * factor) if numerator is None else chained(chain, numerator)
        decimal = ruby_round(decimal * factor)
    return chain, decimal


def check_move_power_items(result: CheckResult, read: dict[str, Any]) -> None:
    for name, chain in read["POWER_ITEMS"]:
        steps = next(case[6] for case in MOVE_POWER_ITEM_CASES if case[0] == name)
        wanted, decimal = power_item_wanted(steps)
        result.expect(
            chain == wanted,
            f"POWER ITEMS {name}: base power multiplier {chain} through {'/'.join(steps)}, expected {wanted} "
            f"from Showdown's chainModify numerators, Z's own steps keeping their decimals ({decimal} from Z's decimals"
            f"{', told apart' if decimal != wanted else ', the same'})",
        )


def check_move_power_rounding(result: CheckResult, read: dict[str, Any]) -> None:
    for name, base, dealt, restored, plain in read["POWER_ROUNDING"]:
        setup = next(case[3] for case in MOVE_POWER_CASES if case[0] == name)
        chain = MOVE_MODIFIER_BASE
        for effect in setup:
            chain = chained(chain, MOVE_POWER_MODIFIERS[effect])
        wanted = modified(base, chain)
        if wanted == 0:
            expected = 0
            telling = True
        else:
            expected = plain[wanted]
            telling = plain[wanted - 1] != expected and plain[wanted + 1] != expected
        result.expect(
            dealt == expected and telling and restored,
            f"POWER {name}: power {base} under {'/'.join(setup)} (chain {chain}) dealt {dealt}, "
            f"expected power {wanted} half down, dealing {expected}; neighbours told apart {telling}, "
            f"effects back after the calculation {restored}",
        )


def semi_doubling_cases() -> str:
    rows = []
    for move, species, state in MOVE_SEMI_DOUBLINGS:
        for held, (item, ability, _) in MOVE_SEMI_HELD.items():
            if held == "belt" and move in MOVE_SEMI_NOT_SUPER:
                continue
            for user, target, trick in MOVE_SEMI_SPEEDS.values():
                rows.append(
                    f'["{move}", "{species}", "{state}", ["{item}", "{ability}"], '
                    f"[{user}, {target}, {'true' if trick else 'false'}]]"
                )
    return "[" + ", ".join(rows) + "]"


def ruby_round(value: float) -> int:
    return math.floor(value + 0.5)


def chained_steps(steps: list[int], start: int) -> int:
    chain = start
    for numerator in steps:
        chain = chained(chain, numerator)
    return chain


def decimal_steps(steps: list[float], start: int) -> int:
    chain = start
    for factor in steps:
        chain = ruby_round(chain * factor)
    return chain


def final_item_cases() -> str:
    rows = [
        f'["{name}", "{move}", [{", ".join("nil" if part is None else f'"{part}"' for part in held)}], 0]'
        for name, move, held in MOVE_FINAL_ITEM_CASES
    ]
    rows.extend(
        f'["Metronome at count {count}", "BODYSLAM", ["METRONOME", nil, nil], {count}]'
        for count in MOVE_METRONOME_COUNTS
    )
    return "[" + ", ".join(rows) + "]"


def final_item_wanted(held: list[Any], count: int) -> tuple[int, int]:
    item, attacker, target = held
    names = [name for name in (attacker, target) if name is not None]
    showdown = [MOVE_FINAL_ITEM_STEPS[name][0] for name in names]
    decimals = [MOVE_FINAL_ITEM_STEPS[name][1] for name in names]
    if item == "METRONOME":
        most = len(MOVE_METRONOME_MODIFIERS) - 1
        showdown.append(MOVE_METRONOME_MODIFIERS[min(count, most)])
        decimals.append(1 + MOVE_METRONOME_STEP * min(count, most))
    else:
        showdown.append(MOVE_FINAL_ITEM_STEPS[item][0])
        decimals.append(MOVE_FINAL_ITEM_STEPS[item][1])
    return (
        chained_steps(showdown, MOVE_MODIFIER_BASE),
        decimal_steps(decimals, MOVE_MODIFIER_BASE),
    )


def check_move_final_items(result: CheckResult, read: dict[str, Any]) -> None:
    for name, held, count, modifier in read["FINAL_ITEMS"]:
        wanted, decimal = final_item_wanted(held, count)
        result.expect(
            modifier == wanted,
            f"FINAL {name}: final multiplier {modifier}, expected {wanted} from Showdown's "
            f"chainModify numerators ({decimal} from Z's decimals"
            f"{', told apart' if decimal != wanted else ', the same'})",
        )


def check_move_semi_doubling(result: CheckResult, read: dict[str, Any]) -> None:
    held_by_item = {item: steps for item, _, steps in MOVE_SEMI_HELD.values()}
    for move, state, item, speeds, plain, doubled, read_speeds in read["SEMI_DOUBLING"]:
        steps = held_by_item[item]
        user, target, trick = speeds
        handler = {
            "attacker": user,
            "target": target,
            "partner": MOVE_SEMI_PARTNER_SPEED,
        }
        if trick:
            handler = {holder: MOVE_TRICK_ROOM_SPEED - speed for holder, speed in handler.items()}
        first = [numerator for holder, numerator in steps if handler[holder] > handler["target"]]
        rest = [numerator for holder, numerator in steps if handler[holder] <= handler["target"]]
        z_order = chained_steps([numerator for _, numerator in steps], MOVE_MODIFIER_BASE)
        wanted = chained_steps(rest, chained_steps(first, MOVE_MODIFIER_BASE) * MOVE_SEMI_DOUBLING)
        result.expect(
            plain == z_order and doubled == wanted,
            f"{move} against {state}, {item}, attacker {user} and target {target}"
            f"{' under Trick Room' if trick else ''} (Speed read {read_speeds}): final multiplier "
            f"{plain} without the doubling, {doubled} with it (expected {z_order} in Z's order, and "
            f"{wanted} with the x{MOVE_SEMI_DOUBLING} after {len(first)} faster-held step(s); "
            f"{z_order * MOVE_SEMI_DOUBLING} with it last)",
        )


def check_move_pursuit(result: CheckResult, read: dict[str, Any]) -> None:
    cases = {case["label"]: case for case in read["PURSUIT"]}
    double = cases["double"]
    result.expect(
        double["lost"] == sum(double["references"])
        and double["entered"]
        and double["reserve_full"]
        and double["moved"] == [True, True]
        and double["flagged"] == [False, False],
        f"PURSUIT double: two foes' Pursuit, aimed at the other slot, at a Snorlax switching out at evasion +6, "
        f"took {double['lost']} HP (expected each ×{MOVE_PURSUIT_DOUBLING} and sure to hit, "
        f"{' + '.join(str(n) for n in double['references'])}), the Pokémon sent in {double['entered']} "
        f"at full HP {double['reserve_full']}, both pursuers moved {double['moved']}, "
        f"left to skip a later turn {double['flagged']}",
    )
    uturn = cases["uturn"]
    result.expect(
        uturn["lost"] == uturn["references"][0]
        and uturn["entered"]
        and uturn["reserve_full"]
        and uturn["moved"] == [True],
        f"PURSUIT uturn: a foe's Pursuit at a faster Snorlax's U-turn, at evasion +6, took {uturn['lost']} HP "
        f"from the U-turn user (expected ×{MOVE_PURSUIT_DOUBLING} and sure to hit, {uturn['references'][0]}), "
        f"the Pokémon sent in {uturn['entered']} at full HP {uturn['reserve_full']}, the pursuer moved "
        f"{uturn['moved']}",
    )
    destiny = cases["destiny"]
    result.expect(
        destiny["fainted"] and not destiny["user_fainted"] and not destiny["entered"],
        f"PURSUIT destiny: a Destiny Bond holder at 1 HP pursued as it switches out fainted {destiny['fainted']}, "
        f"the pursuer fainted {destiny['user_fainted']} (expected not, Destiny Bond taken off first), "
        f"the Pokémon chosen sent in {destiny['entered']} (expected not)",
    )
    knocked = cases["knocked"]
    result.expect(
        knocked["fainted"] and not knocked["entered"] and knocked.get("refilled") is True,
        f"PURSUIT knocked: a Snorlax at 1 HP pursued as it switches out fainted {knocked['fainted']}, "
        f"the Pokémon chosen sent in during the round {knocked['entered']} (expected not, the switch cancelled), "
        f"its place filled at the end of the round {knocked.get('refilled')}",
    )

    disabled = cases["disabled"]
    result.expect(
        disabled["lost"] == 0 and disabled["entered"] and disabled["moved"] == [True],
        f"PURSUIT disabled: a foe whose Pursuit is disabled, at a Snorlax switching out, took {disabled['lost']} "
        f"HP from it (expected 0, Disable stopping it as Showdown's onBeforeMove does), the Pokémon sent in "
        f"{disabled['entered']}, the pursuer's move spent {disabled['moved']}",
    )


def check_move_rage(result: CheckResult, read: dict[str, Any]) -> None:
    cases = {case["label"]: case for case in read["RAGE"]}
    substitute = cases["substitute"]
    result.expect(
        substitute["held"] and substitute["foe_lost"] == 0 and substitute["substitute_hit"],
        f"RAGE substitute: a Rage that hits a foe's substitute, taking {substitute['foe_lost']} HP from the foe "
        f"and its substitute hit {substitute['substitute_hit']}, started Rage {substitute['held']} "
        f"(expected so, Showdown's self volatile applied on a substitute's hit)",
    )
    hit = cases["hit"]
    result.expect(
        hit["held"] and hit["attack"] == 1 and hit["holder_lost"] > 0,
        f"RAGE hit: a foe's Tackle at a Rage holder took {hit['holder_lost']} HP and left its Attack stage "
        f"at {hit['attack']} (expected +1), Rage kept {hit['held']}",
    )
    behind = cases["behind"]
    result.expect(
        behind["held"] and behind["attack"] == 0 and behind["holder_lost"] == 0,
        f"RAGE behind: a foe's Tackle at a Rage holder's substitute took {behind['holder_lost']} HP from the holder "
        f"and left its Attack stage at {behind['attack']} (expected 0, the rage condition's onHit not run "
        f"through a substitute), Rage kept {behind['held']}",
    )
    ally = cases["ally"]
    result.expect(
        ally["held"] and ally["attack"] == 1 and ally["holder_lost"] > 0,
        f"RAGE ally: an ally's Tackle at a Rage holder took {ally['holder_lost']} HP and left its Attack stage "
        f"at {ally['attack']} (expected +1, any other Pokémon's damaging move raising it)",
    )
    missed = cases["missed"]
    result.expect(
        not missed["after_miss"]
        and not missed["held"]
        and missed["foe_lost"] == 0
        and missed["attack"] == 0
        and missed["holder_lost"] > 0,
        f"RAGE missed: a Rage holder's Rage that missed a foe at evasion +6 (foe lost {missed['foe_lost']} HP) "
        f"left Rage on {missed['after_miss']} (expected off, taken off as it tried to move), and a foe's Tackle "
        f"after left its Attack stage at {missed['attack']} (expected 0)",
    )
    other = cases["other"]
    result.expect(
        other["moved"] == [True, True] and other["attack"] == 1 and not other["held"],
        f"RAGE other: a Rage holder that chose Tackle, hit first by a faster foe's Tackle, had its Attack stage "
        f"at {other['attack']} (expected +1, Rage kept until it tries to move), Rage still on after its own "
        f"move {other['held']} (expected off), both moved {other['moved']}",
    )
    struggle = cases["struggle"]
    result.expect(
        not struggle["held"] and struggle["foe_lost"] > 0,
        f"RAGE struggle: a Rage holder's Struggle, its turn's move, took {struggle['foe_lost']} HP from a foe and "
        f"left Rage on {struggle['held']} (expected off, Struggle run through runMove as any chosen move)",
    )


def check_move_defog(result: CheckResult, read: dict[str, Any]) -> None:
    defog = read["DEFOG"]
    kept = [True] * len(MOVE_DEFOG_SIDE)
    hazards_cleared = [True] * (len(MOVE_DEFOG_SIDE) - MOVE_DEFOG_HAZARDS) + [
        False
    ] * MOVE_DEFOG_HAZARDS
    cleared = [False] * len(MOVE_DEFOG_SIDE)
    no_mist = list(hazards_cleared)
    no_mist[MOVE_DEFOG_SIDE.index("Mist")] = False
    wanted = {
        "foe": [hazards_cleared, cleared, 5, 0],
        "ally": [cleared, kept, 5, 0],
        "foe_without_mist": [no_mist, cleared, 5, -1],
    }
    result.expect(
        defog == wanted,
        f"Defog at a foe and at an ally, Mist stopping the evasion drop, and at a foe with no Mist: "
        f"the user's side, the foe's side ({', '.join(MOVE_DEFOG_SIDE)}), "
        f"Grassy Terrain's rounds and the target's evasion stage {defog} (expected {wanted})",
    )


def check_move_cures(result: CheckResult, read: dict[str, Any]) -> None:
    for name, wanted in MOVE_CURED.items():
        cured = read[name]
        result.expect(
            cured == wanted,
            f"{name}: user, ally and benched Pokémon cured, 'No afecta a' shown and the ally's Attack stage "
            f"{cured} (expected {wanted})",
        )


def check_move_fusion(result: CheckResult, read: dict[str, Any]) -> None:
    fusion = read["FUSION"]
    for key, (base, factor) in MOVE_FUSION_FACTORS.items():
        plain = fusion[base][0]
        wanted = plain * factor
        result.expect(
            abs(fusion[key][0] - wanted) <= wanted * ABILITY_DAMAGE_MARGIN,
            f"Fusion {key}: damage {fusion[key][0]} against {plain} plain, last successful move "
            f"{fusion[key][1]} (expected x{factor})",
        )


def check_move_doubled(result: CheckResult, read: dict[str, Any]) -> None:
    for name, code, plain, statused, behind, substitute in read["DOUBLED"]:
        powers = [plain[0], statused[0], behind[0], substitute[0]]
        wanted = [plain[0], plain[0] * 2, plain[0] * 2, plain[0]]
        kept = all(row[1] for row in (plain, statused, behind, substitute))
        result.expect(
            powers == wanted and kept,
            f"{name} ({code}): power with no status, the status, the status behind a substitute and a "
            f"substitute alone {powers}, substitute kept {kept} (expected {wanted}, True)",
        )


def check_move_shell_smash(result: CheckResult, read: dict[str, Any]) -> None:
    smash = read["SHELL_SMASH"]
    result.expect(
        smash == MOVE_SHELL_SMASH,
        f"Shell Smash from no stages, from +6 Attack, Special Attack and Speed, and with all five capped: "
        f"stages (Attack, Defense, Special Attack, Special Defense, Speed), 'Pero falló' shown and stat "
        f"messages {smash} "
        f"(expected {MOVE_SHELL_SMASH})",
    )


def check_move_belly_drum(result: CheckResult, read: dict[str, Any]) -> None:
    drum = read["BELLY_DRUM"]
    total = drum["snorlax"][0]
    wanted = {
        "shedinja": [1, 1, 0, False, True],
        "snorlax": [total, total - total // 2, 6, False, False],
    }
    result.expect(
        drum == wanted,
        f"Belly Drum by a Shedinja and a Snorlax: maximum HP, HP, Attack stage, fainted and 'Pero falló' "
        f"shown {drum} (expected {wanted})",
    )


def check_move_copied(result: CheckResult, read: dict[str, Any]) -> None:
    copied = read["COPIED"]
    result.expect(
        copied == MOVE_COPIED,
        f"Psych Up and Transform at a Gengar with Grass added and +2 Attack, with and without Focus "
        f"Energy each side: the user's Focus Energy, Attack stage, types and 'Pero falló' shown "
        f"{copied} (expected {MOVE_COPIED})",
    )


def check_move_mimic(result: CheckResult, read: dict[str, Any]) -> None:
    failing = set(official_data()["fail_mimic_moves"])
    for name, slot, failed in read["MIMIC"]:
        wanted = ("MIMIC", True) if name in failing else (name, False)
        result.expect(
            (slot, failed) == wanted,
            f"Mimic after {name}: its slot holds {slot}, 'Pero falló' shown {failed} (expected {wanted})",
        )


def check_move_type_changes(result: CheckResult, read: dict[str, Any]) -> None:
    for name, cases in read["TYPE_LOCK"]:
        result.expect(
            cases == MOVE_TYPE_LOCK,
            f"{name} on an Arceus and a Silvally without Multitype and a Snorlax with it: types changed and "
            f"'Pero falló' shown {cases} (expected {MOVE_TYPE_LOCK})",
        )
    for key, wanted, label in (
        ("CONVERSION", MOVE_CONVERSION, "Conversion with its moves in each order"),
        ("CAMOUFLAGE", MOVE_CAMOUFLAGE, "Camouflage on no terrain"),
        ("REFLECT_TYPE", MOVE_REFLECT_TYPE, "Reflect Type at each target"),
    ):
        result.expect(
            read[key] == wanted,
            f"{label}: the user's types and 'Pero falló' shown {read[key]} (expected {wanted})",
        )


def check_move_round(result: CheckResult, read: dict[str, Any]) -> None:
    rounds = read["ROUND"]
    base = rounds["base"]
    for key, wanted in MOVE_ROUND_RAISED.items():
        moved_up, powers = rounds[key]
        wanted_powers = [base * 2 if index in wanted else base for index in range(4)]
        result.expect(
            moved_up == wanted and powers == wanted_powers,
            f"Round {key}: moved up {moved_up}, powers {powers} (expected {wanted}, {wanted_powers})",
        )
    moved_up, powers = read["ROUND_CHAIN"]
    result.expect(
        moved_up == [2, 3] and powers == [base * 2, base * 2],
        f"Round used by the user and then its partner: moved up {moved_up}, the partner's and the last "
        f"foe's powers {powers} (expected [2, 3], both {base * 2})",
    )


def check_move_payback(result: CheckResult, read: dict[str, Any]) -> None:
    payback = read["PAYBACK"]
    base = payback["base"]
    for key, doubled in MOVE_PAYBACK_DOUBLED.items():
        wanted = base * 2 if doubled else base
        result.expect(
            payback[key] == wanted, f"Payback {key}: power {payback[key]} (expected {wanted})"
        )


def check_move_weather_ball(result: CheckResult, read: dict[str, Any]) -> None:
    for weather, active, base, power, solar in read["WEATHER_BALL"]:
        wanted = base * 2 if weather in MOVE_WEATHER_BALL_DOUBLED else base
        half = ABILITY_NORMALIZE[1] // 2 if weather in MOVE_SOLAR_WEAKENED else ABILITY_NORMALIZE[1]
        result.expect(
            (active == 0) == (weather == "none")
            and power == wanted
            and solar == [half] * len(MOVE_SOLAR),
            f"Weather Ball and {', '.join(MOVE_SOLAR)} in {weather} (weather {active}): power {power}, "
            f"multipliers {solar} (expected {wanted}, {half})",
        )


def electro_ball_power(user: int, target: int) -> int:
    ratio = user // target if target else 0
    return MOVE_ELECTRO_BALL_POWERS[min(ratio, len(MOVE_ELECTRO_BALL_POWERS) - 1)]


def gyro_ball_power(user: int, target: int) -> int:
    ratio, cap = MOVE_GYRO_BALL
    return min(ratio * target // user + 1, cap) if user else 1


def check_move_speed_powers(result: CheckResult, read: dict[str, Any]) -> None:
    for user, target, electro, gyro in read["SPEED_POWER"]:
        wanted = [electro_ball_power(user, target), gyro_ball_power(user, target)]
        result.expect(
            [electro, gyro] == wanted,
            f"Electro Ball and Gyro Ball at Speed {user} against {target}: {[electro, gyro]} "
            f"(expected {wanted})",
        )


def crush_grip_power(hp: int, total: int) -> int:
    base = ABILITY_NORMALIZE[1]
    share = hp * base // total
    return (MOVE_CRUSH_GRIP_POWER * 100 * share + base // 2 - 1) // base // 100 or 1


def check_move_crush_grip(result: CheckResult, read: dict[str, Any]) -> None:
    for name, totals in read["CRUSH_GRIP"]:
        wrong = [
            (hp, total)
            for total, powers in totals
            for hp, power in enumerate(powers, start=1)
            if power != crush_grip_power(hp, total)
        ]
        differs = sum(
            1
            for total, _ in totals
            for hp in range(1, total + 1)
            if crush_grip_power(hp, total) != max(MOVE_CRUSH_GRIP_POWER * hp // total, 1)
        )
        result.expect(
            not wrong
            and differs > 0
            and [total for total, _ in totals] == list(MOVE_CRUSH_GRIP_TOTALS),
            f"{name} at every HP of maximum HPs {MOVE_CRUSH_GRIP_TOTALS.start} to "
            f"{MOVE_CRUSH_GRIP_TOTALS.stop - 1}: {len(wrong)} powers off Showdown's "
            f"(HP and maximum {wrong[:5]}), {differs} where Showdown's rounding differs from rounding down",
        )


def check_move_fury_cutter(result: CheckResult, read: dict[str, Any]) -> None:
    base, uses = read["FURY_CUTTER"]
    multiplier, cap = MOVE_FURY_CUTTER
    wanted = [min(base * min(2**use, multiplier), cap) for use in range(len(uses))]
    powers = [power for _, power in uses]
    result.expect(
        powers == wanted and base << (uses[-1][0] - 1) > cap,
        f"Fury Cutter hit after hit: counts and powers {uses} (expected powers {wanted})",
    )


def check_move_present(result: CheckResult, read: dict[str, Any]) -> None:
    wanted: dict[Any, int] = {}
    low = 0
    for high, power in MOVE_PRESENT:
        wanted[power] = high - low
        low = high
    got: dict[Any, int] = {}
    for power, healed in read["PRESENT"]:
        key = None if healed else power
        got[key] = got.get(key, 0) + 1
    result.expect(
        got == wanted,
        f"Present over its {MOVE_PRESENT_ROLLS} rolls: powers and heals (None) {got} (expected {wanted})",
    )


def check_move_magnitude(result: CheckResult, read: dict[str, Any]) -> None:
    shake = read["MAGNITUDE"]
    plain = shake["plain"]
    for key, factor in MOVE_EARTHQUAKE_FACTORS.items():
        wanted = plain * factor
        result.expect(
            abs(shake[key] - wanted) <= wanted * ABILITY_DAMAGE_MARGIN,
            f"Magnitude {MOVE_MAGNITUDE_POWER} {key}: damage {shake[key]} against {plain} plain "
            f"(expected x{factor})",
        )


def check_move_hidden_power(result: CheckResult, read: dict[str, Any]) -> None:
    data = official_data()
    (move,) = [m for m in data["moves"] if m["move"] == "HIDDENPOWER"]
    types = data["hidden_power_types"]
    got = read["HIDDEN_POWER"]
    wrong = [
        index
        for index, (played, power, category, shown, shown_power) in enumerate(got)
        if played != types[index]
        or shown != types[index]
        or power != move["power"]
        or shown_power != move["power"]
        or category != move["category"]
    ]
    played = sorted({entry[0] for entry in got})
    result.expect(
        len(got) == len(types) and not wrong,
        f"Hidden Power at the {len(got)} patterns of the IVs' low bits, with Attack "
        f"{MOVE_HIDDEN_POWER_ATTACK[0]} over Special Attack {MOVE_HIDDEN_POWER_ATTACK[1]}: "
        f"{len(wrong)} off @pkmn/dex's type, power {move['power']} or category "
        f"{move['category']}, in battle or as the screens show it (patterns {wrong[:5]}); "
        f"{len(played)} types played: {', '.join(played)}",
    )


def stall_cases() -> str:
    cases = (
        f'["{name}", ['
        + ", ".join(f'["{move}", {gap}, "{draw}"]' for move, gap, draw in steps)
        + "]]"
        for name, steps in MOVE_STALL_CASES.items()
    )
    return "[" + ", ".join(cases) + "]"


def break_cases() -> str:
    def ruby(value: str | bool | None) -> str:
        if value is None:
            return "nil"
        if isinstance(value, bool):
            return "true" if value else "false"
        return f'"{value}"'

    return (
        "["
        + ", ".join("[" + ", ".join(ruby(v) for v in case[:4]) + "]" for case in MOVE_BREAK_CASES)
        + "]"
    )


def shield_cases() -> str:
    def ruby(value: str | bool) -> str:
        if isinstance(value, bool):
            return "true" if value else "false"
        return f'"{value}"'

    return (
        "["
        + ", ".join("[" + ", ".join(ruby(v) for v in case) + "]" for case in MOVE_SHIELD_CASES)
        + "]"
    )


def stall_wanted(steps: list[tuple[str, int, str]], start: int) -> list[list[Any]]:
    factor, cap = MOVE_STALL
    count, last, turn = start, 0 if start > 1 else None, 0
    wanted = []
    for move, gap, draw in steps:
        turn += gap
        alive = count if count > 1 and last is not None and turn - last < 2 else 1
        rolls = [alive] if move in MOVE_STALL_ROLLED and alive > 1 else []
        if rolls and draw == "fail":
            count, last = 1, None
        else:
            count, last = (factor if alive == 1 else min(alive * factor, cap)), turn
        wanted.append([move, rolls, count, bool(rolls) and draw == "fail"])
    return wanted


def check_move_stall(result: CheckResult, read: dict[str, Any]) -> None:
    got = dict(read["STALL"])
    for name, steps in MOVE_STALL_CASES.items():
        played = got[name]
        wanted = stall_wanted(steps, 1)
        result.expect(
            played == wanted,
            f"stall odds, {name}: move, draws asked, count after and 'Pero falló' shown per round "
            f"{played} (expected {wanted})",
        )


def check_move_break_protect(result: CheckResult, read: dict[str, Any]) -> None:
    guards = [True] * 4
    cleared = [False] * 4
    for name, move, typed, guarded, hits in MOVE_BREAK_CASES:
        charged, after = dict(read["BREAK_PROTECT"])[name]
        breaks = guarded and hits
        wanted_after = [
            cleared if breaks else (guards if guarded else cleared),
            cleared if breaks else (guards if guarded else cleared),
            True,
            1 if breaks else 9,
            1 if breaks else 9,
            False,
            hits,
        ]
        wanted_charged = (
            None if move not in MOVE_BREAK_CHARGING else [guards, guards, True, 9, 9, False, False]
        )
        result.expect(
            after == wanted_after and charged == wanted_charged,
            f"{move} at a {'guarded' if guarded else 'bare'} {typed or 'NORMAL'}-type target: "
            f"its Protect, King's Shield, Spiky Shield and Baneful Bunker, its side's Crafty Shield, "
            f"Mat Block, Quick Guard and Wide Guard, the ally's Protect, the target's count and live "
            f"count, ProtectNegation and hit {after}, after the charging turn {charged} "
            f"(expected {wanted_after}, {wanted_charged})",
        )


def check_move_shields(result: CheckResult, read: dict[str, Any]) -> None:
    got = dict(read["SHIELD_CONTACT"])
    for name, shield, move, species, guarded, screened in MOVE_SHIELD_CASES:
        drop, lost, total, hit, hurt = got[name]
        contact = move == "TACKLE"
        kings = shield == "KingsShield"
        spiky = shield == "SpikyShield" and contact and not guarded
        wanted_drop = -MOVE_KINGS_SHIELD_DROP if kings and contact else 0
        wanted_lost = max(total // MOVE_SPIKY_SHIELD_SHARE, 1) if spiky else 0
        result.expect(
            [drop, lost, hit, hurt] == [wanted_drop, wanted_lost, False, spiky],
            f"{shield} against {move} from a {species}"
            f"{' with Magic Guard' if guarded else ''}{' behind a substitute' if screened else ''}: "
            f"Attack stage, HP lost of {total}, target hit and 'ha sido dañado' shown "
            f"{[drop, lost, hit, hurt]} (expected {[wanted_drop, wanted_lost, False, spiky]})",
        )


def check_move_destiny_bond(result: CheckResult, read: dict[str, Any]) -> None:
    got = read["DESTINY_BOND"]
    wanted = []
    bonded = False
    for move in MOVE_BOND_MOVES:
        failed = move == "DESTINYBOND" and bonded
        bonded = move == "DESTINYBOND" and not failed
        wanted.append([move, bonded, failed])
    result.expect(
        got == wanted,
        f"Destiny Bond in a row: move, bond after and 'Pero falló' shown {got} (expected {wanted})",
    )


def lock_rounds(move: str, active: int, waiting: bool) -> int:
    rounds = dict(official_data()["move_durations"])[move]
    if move == "DISABLE":
        return rounds - 1 if waiting else rounds
    if move == "TAUNT":
        return rounds + 1 if active > 0 and not waiting else rounds
    return rounds if waiting else rounds + 1


def check_move_locks(result: CheckResult, read: dict[str, Any]) -> None:
    got = {move: dict(cases) for move, cases in read["MOVE_LOCKS"]}
    for move in MOVE_LOCKS:
        for name, active, chose, moved in MOVE_LOCK_CASES:
            wanted = lock_rounds(move, active, chose and not moved)
            result.expect(
                got[move][name] == wanted,
                f"{move} on a target in for {active} rounds that chose "
                f"{'a move' if chose else 'to switch'}{' and used it' if moved else ''}: "
                f"lasts {got[move][name]} rounds (expected {wanted})",
            )


def check_move_encore(result: CheckResult, read: dict[str, Any]) -> None:
    failing = set(official_data()["fail_encore_moves"])
    for name, held, failed in read["ENCORE"]:
        wanted = [name not in failing, name in failing]
        result.expect(
            [held, failed] == wanted,
            f"Encore after {name}: held {held}, 'Pero falló' shown {failed} (expected {wanted})",
        )


def called_wanted(moves: Iterable[str], excluded: set[str], index: bool) -> list[Any]:
    slots = [(slot, name) for slot, name in enumerate(moves) if name not in excluded]
    if not slots:
        return [[], [], True]
    slot, name = slots[-1]
    return [[[name, slot if index else -1]], [len(slots)], False]


def check_move_sleep_talk(result: CheckResult, read: dict[str, Any]) -> None:
    excluded = set(official_data()["no_sleep_talk_moves"])
    for name, got in read["SLEEP_TALK"]:
        wanted = called_wanted([name, *["SLEEPTALK"] * 3], excluded, True)
        result.expect(
            got == wanted,
            f"Sleep Talk beside {name}: moves called, draws asked and 'Pero falló' shown {got} "
            f"(expected {wanted})",
        )
    got = read["SLEEP_TALK_RESTRICTED"]
    wanted = called_wanted(MOVE_SLEEP_TALK_RESTRICTED, excluded, True)
    result.expect(
        got == wanted,
        f"Sleep Talk with {', '.join(MOVE_SLEEP_TALK_RESTRICTED)}, the first disabled and the third "
        f"out of PP: moves called, draws asked and 'Pero falló' shown {got} (expected {wanted})",
    )
    got = read["SLEEP_TALK_AWAKE"]
    result.expect(
        got == [[], [], True],
        f"Sleep Talk awake: moves called, draws asked and 'Pero falló' shown {got} "
        f"(expected {[[], [], True]})",
    )


def check_move_called_past(result: CheckResult, read: dict[str, Any]) -> None:
    for label, (through, log) in read["CALLED_PAST"]:
        _, _, move, wanted, message = MOVE_CALLED_PAST[label]
        said = message is None or any(message in line for line in log)
        result.expect(
            through == wanted and said,
            f"CALLED_PAST {label}: {move} {'went through' if through else 'stopped'} "
            f"(expected {'through' if wanted else 'stopped'}"
            f"{'' if message is None else f', saying {message!r}'}): {' / '.join(log)}",
        )


def check_move_taunt_choosable(result: CheckResult, read: dict[str, Any]) -> None:
    for name, choosable, power, me_first, log, taunt in read["TAUNT_CHOOSABLE"]:
        wanted = power > 0 or me_first
        said = wanted or any(MOVE_TAUNT_MESSAGE in line for line in log)
        result.expect(
            choosable == wanted and said and taunt == MOVE_TAUNT_TURNS,
            f"TAUNT_CHOOSABLE {name} (power {power}, Me First {me_first}): choosable {choosable} "
            f"(expected {wanted}{'' if wanted else f', saying {MOVE_TAUNT_MESSAGE!r}'}), "
            f"Taunt {taunt} after: {' / '.join(log)}",
        )


def check_move_assist(result: CheckResult, read: dict[str, Any]) -> None:
    excluded = set(official_data()["no_assist_moves"])
    for name, got in read["ASSIST"]:
        wanted = called_wanted([name], excluded, False)
        result.expect(
            got == wanted,
            f"Assist with a partner knowing {name} and the user {MOVE_ASSIST_OWN}: moves called, "
            f"draws asked and 'Pero falló' shown {got} (expected {wanted})",
        )
    got = read["ASSIST_PARTY"]
    wanted = called_wanted(MOVE_ASSIST_PARTY, excluded, False)
    result.expect(
        got == wanted,
        f"Assist with a partner knowing {', '.join(MOVE_ASSIST_PARTY)}: moves called, draws asked "
        f"and 'Pero falló' shown {got} (expected {wanted})",
    )


def check_move_lock_on(result: CheckResult, read: dict[str, Any]) -> None:
    for move, uses, other in read["LOCK_ON"]:
        locked = False
        for number, (failed, rounds, position) in enumerate(uses, 1):
            wanted = [True, 1, 0] if locked else [False, 2, 0]
            result.expect(
                [failed, rounds, position] == wanted,
                f"{move} use {number} in a row: 'Pero falló' shown, lock rounds and holder "
                f"{[failed, rounds, position]} (expected {wanted})",
            )
            locked = not locked
        result.expect(
            other == [False, 0],
            f"{move} on a target the partner has locked on: 'Pero falló' shown and holder {other} "
            f"(expected {[False, 0]})",
        )


def check_move_lock_lifetime(result: CheckResult, read: dict[str, Any]) -> None:
    for move, cases in read["LOCK_LIFETIME"]:
        for name, struck, failed in cases:
            wanted = list(MOVE_LOCK_LIFETIME[name])
            result.expect(
                [struck, failed] == wanted,
                f"{move}, {name}: Tackle hit the target in the air and the user's next {move} showed "
                f"'Pero falló' {[struck, failed]} (expected {wanted})",
            )


def check_move_identify(result: CheckResult, read: dict[str, Any]) -> None:
    for move, cases in read["IDENTIFY"]:
        for held, failed, foresight, miracle_eye in cases:
            sets = "MiracleEye" if move == "MIRACLEEYE" else "Foresight"
            wanted = [
                held is not None,
                held == "Foresight" or (held is None and sets == "Foresight"),
                held == "MiracleEye" or (held is None and sets == "MiracleEye"),
            ]
            got = [failed, foresight, miracle_eye]
            result.expect(
                got == wanted,
                f"{move} on a target under {held or 'neither'}: 'Pero falló' shown, Foresight and "
                f"Miracle Eye {got} (expected {wanted})",
            )


def check_move_helping_hand(result: CheckResult, read: dict[str, Any]) -> None:
    cases = {name: (active, chose, moved) for name, active, chose, moved in MOVE_LOCK_CASES}
    for name, helped, failed in read["HELPING_HAND"]:
        active, chose, moved = cases[name]
        works = active == 0 or (chose and not moved)
        result.expect(
            [helped, failed] == [works, not works],
            f"Helping Hand on a partner in for {active} rounds that chose "
            f"{'a move' if chose else 'to switch'}{' and used it' if moved else ''}: helped {helped}, "
            f"'Pero falló' shown {failed} (expected {[works, not works]})",
        )


def check_move_helping_hand_stack(result: CheckResult, read: dict[str, Any]) -> None:
    for uses, failures, count, helped, plain in read["HELPING_HAND_STACK"]:
        wanted = [[False] * uses, uses, plain]
        result.expect(
            [failures, count, helped] == wanted,
            f"Helping Hand used {uses} times on one partner: 'Pero falló' shown, helps held and the "
            f"partner's Tackle {[failures, count, helped]} (expected {wanted}, the Tackle's damage at "
            f"{MOVE_HELPING_HAND_BOOST}^{uses} of its power)",
        )


def check_move_substitute(result: CheckResult, read: dict[str, Any]) -> None:
    cases = {
        name: (substituted, infiltrating)
        for name, substituted, infiltrating in MOVE_SUBSTITUTE_CASES
    }
    for move, got in read["SUBSTITUTE"]:
        for name, landed, failed, substitute in got:
            substituted, infiltrating = cases[name]
            works = not substituted or infiltrating or move in MOVE_THROUGH_SUBSTITUTE
            result.expect(
                [landed, failed, substitute > 0] == [works, not works, substituted],
                f"{move} at a target {name}: landed {landed}, 'Pero falló' shown {failed}, substitute "
                f"{substitute} (expected {[works, not works, substituted]})",
            )


def check_move_natural_gift(result: CheckResult, read: dict[str, Any]) -> None:
    cases = {name: klutz for name, _, _, klutz in MOVE_GIFT_CASES}
    protected = {name for name, _, protect, _ in MOVE_GIFT_CASES if protect}
    for name, failed, kept, recyclable, lost in read["NATURAL_GIFT"]:
        klutz = cases[name]
        wanted = [klutz, klutz, not klutz, not klutz and name not in protected]
        got = [failed, kept, recyclable, lost > 0]
        result.expect(
            got == wanted,
            f"Natural Gift {name}: 'Pero falló' shown, berry kept, berry recyclable and damage dealt "
            f"{got} (expected {wanted})",
        )


def check_move_knock_off(result: CheckResult, read: dict[str, Any]) -> None:
    holdings = {name: holding for name, holding, _ in MOVE_KNOCK_OFF_CASES}
    for name, base, multiplier in read["KNOCK_OFF"]:
        wanted = (
            base * MOVE_KNOCK_OFF_BOOST[0] // MOVE_KNOCK_OFF_BOOST[1] if holdings[name] else base
        )
        result.expect(
            multiplier == wanted,
            f"Knock Off at a target {name}: multiplier {multiplier} (expected {wanted})",
        )


def check_move_steal_eat(result: CheckResult, read: dict[str, Any]) -> None:
    for move, cases in read["STEAL_EAT"]:
        for name, taken, healed, total in cases:
            wanted = [True, total // MOVE_SITRUS_SHARE]
            result.expect(
                [taken, healed] == wanted,
                f"{move} {name} at a target holding {MOVE_STEAL_EAT_BERRY}: berry taken and HP "
                f"healed {[taken, healed]} (expected {wanted})",
            )


def check_move_incinerate(result: CheckResult, read: dict[str, Any]) -> None:
    cases = {name: (sticky, mold) for name, sticky, mold in MOVE_INCINERATE_CASES}
    for name, burned, lost in read["INCINERATE"]:
        sticky, mold = cases[name]
        wanted = [not sticky or mold, True]
        result.expect(
            [burned, lost > 0] == wanted,
            f"Incinerate at a target holding {MOVE_INCINERATE_BERRY} {name}: berry burned and damage "
            f"dealt {[burned, lost > 0]} (expected {wanted})",
        )


def check_move_recycle(result: CheckResult, read: dict[str, Any]) -> None:
    for holds, failed, item, kept in read["RECYCLE"]:
        wanted = [holds, True, holds]
        result.expect(
            [failed, item, kept] == wanted,
            f"Recycle by a user {'holding ' + MOVE_RECYCLE_ITEMS[1] if holds else 'holding nothing'}: "
            f"'Pero falló' shown, held item as expected and {MOVE_RECYCLE_ITEMS[0]} still to recycle "
            f"{[failed, item, kept]} (expected {wanted})",
        )


def modified(value: int, modifier: int) -> int:
    return (value * modifier + MOVE_MODIFIER_BASE // 2 - 1) // MOVE_MODIFIER_BASE


def check_move_multi_hit(result: CheckResult, read: dict[str, Any]) -> None:
    draws = sum(share for _, share in MOVE_MULTI_HIT_ODDS) // math.gcd(
        *(share for _, share in MOVE_MULTI_HIT_ODDS)
    )
    for skill, rolls, hits in read["MULTI_HIT"]:
        if skill:
            wanted = [MOVE_MULTI_HIT_MAX] * len(hits)
            result.expect(
                hits == wanted,
                f"{MOVE_MULTI_HIT} by a Skill Link holder over its rolls: hits {hits} (expected {wanted})",
            )
            continue
        counts = {count: hits.count(count) for count in sorted(set(hits))}
        wanted_counts = {
            count: share * draws // sum(s for _, s in MOVE_MULTI_HIT_ODDS)
            for count, share in MOVE_MULTI_HIT_ODDS
        }
        result.expect(
            rolls == [draws] and counts == wanted_counts,
            f"{MOVE_MULTI_HIT} over its {len(hits)} rolls: drawn among {rolls} and hits {counts} "
            f"(expected among [{draws}] and {wanted_counts})",
        )


def check_move_triple_kick(result: CheckResult, read: dict[str, Any]) -> None:
    skills = {name: skill for name, skill, _ in MOVE_TRIPLE_KICK_CASES}
    for name, accuracy, hits in read["TRIPLE_KICK"]:
        wanted = [1 if skills[name] else MOVE_TRIPLE_KICK_HITS, MOVE_TRIPLE_KICK_HITS]
        result.expect(
            [accuracy, hits] == wanted,
            f"Triple Kick {name}: accuracy rolls and hits {[accuracy, hits]} (expected {wanted})",
        )


def check_move_secret_power(result: CheckResult, read: dict[str, Any]) -> None:
    cases = {
        name: (terrain, held, floored) for name, terrain, held, floored in MOVE_SECRET_POWER_CASES
    }
    for name, status, stages in read["SECRET_POWER"]:
        terrain, held, floored = cases[name]
        kind, value = MOVE_SECRET_POWER_EFFECTS[terrain]
        blocked = held is not None or floored is not None
        wanted_status = value if kind == "status" and not blocked else None
        wanted_stages = [
            MOVE_SECRET_POWER_STAGE
            if stat == floored
            else -1
            if kind == "stage" and stat == value and not blocked
            else 0
            for stat in MOVE_SECRET_POWER_STAGES
        ]
        result.expect(
            [status, stages] == [wanted_status, wanted_stages],
            f"Secret Power in {MOVE_SECRET_POWER_ENVIRONMENT} {name}: status and "
            f"{'/'.join(MOVE_SECRET_POWER_STAGES)} stages {[status, stages]} "
            f"(expected {[wanted_status, wanted_stages]})",
        )


def check_move_recoil(result: CheckResult, read: dict[str, Any]) -> None:
    share, whole = MOVE_RECOIL_SHARE

    def recoil(dealt: int, total: int) -> int:
        return min(total, max(1, (dealt * share + whole // 2) // whole))

    for move, total, losses, live, rock_head in read["RECOIL"]:
        wrong = [
            (dealt, loss, recoil(dealt, total))
            for dealt, loss in zip(MOVE_RECOIL_DAMAGES, losses, strict=True)
            if loss != recoil(dealt, total)
        ]
        result.expect(
            not wrong,
            f"{move} recoil over {len(losses)} damages: {len(wrong)} wrong (damage, taken, expected) "
            f"{wrong[:5]}",
        )
        dealt, taken = live
        result.expect(
            dealt > 0 and taken == recoil(dealt, total),
            f"{move} used: dealt {dealt}, took {taken} (expected {recoil(dealt, total)})",
        )
        result.expect(
            rock_head == 0, f"{move} by a Rock Head holder: took {rock_head} (expected 0)"
        )


def check_move_heals(result: CheckResult, read: dict[str, Any]) -> None:
    wrong = [(total, amount) for total, amount in read["WISH"] if amount != total // 2]
    result.expect(
        not wrong,
        f"Wish over totals {MOVE_HEAL_TOTALS}: (total, amount) {wrong} (expected half, rounded down)",
    )
    for move, weathers in read["WEATHER_HEAL"]:
        for weather, heals, kept in weathers:
            factor = MOVE_WEATHER_HEAL_FACTORS.get(weather, MOVE_WEATHER_HEAL_DEFAULT)
            wrong = [
                (total, healed) for total, healed in heals if healed != modified(total, factor)
            ]
            result.expect(
                kept and not wrong,
                f"{move} under {weather or 'no weather'} over totals {MOVE_HEAL_TOTALS}: weather kept "
                f"{kept}, (total, healed) {wrong} (expected weather kept and "
                f"x{factor}/{MOVE_MODIFIER_BASE}, rounded half down)",
            )
    for launcher, heals in read["HEAL_PULSE"]:
        wrong = [
            (total, healed)
            for total, healed in heals
            if healed
            != (modified(total, MOVE_MEGA_LAUNCHER_HEAL) if launcher else (total + 1) // 2)
        ]
        result.expect(
            not wrong,
            f"Heal Pulse {'by a Mega Launcher holder' if launcher else 'plain'} over totals "
            f"{MOVE_HEAL_TOTALS}: (total, healed) {wrong}",
        )


def z_evasion(stage: int) -> float:
    return (stage + 3) * 100.0 / 3 if stage >= 0 else 300.0 / (3 - stage)


def check_move_gravity(result: CheckResult, read: dict[str, Any]) -> None:
    cases = {name: (gravity, evasion, seen) for name, gravity, evasion, seen in MOVE_GRAVITY_CASES}
    for move, reads in read["GRAVITY"]:
        for name, accuracy, hits, left in reads:
            gravity, evasion, seen = cases[name]
            base = modified(accuracy, MOVE_GRAVITY_ACCURACY) if gravity else accuracy
            threshold = base * z_evasion(0) / z_evasion(0 if seen else evasion)
            wanted = sum(1 for roll in range(MOVE_ROLL_ODDS) if roll < threshold)
            result.expect(
                hits == wanted and (left > 0) == gravity,
                f"{move} (accuracy {accuracy}) {name}: hits {hits} of {MOVE_ROLL_ODDS} rolls, "
                f"Gravity left {left} (expected {wanted}, Gravity {'kept' if gravity else 'none'})",
            )


def check_move_terrains(result: CheckResult, read: dict[str, Any]) -> None:
    for move, total, healed, control_total, control in read["GRASSY_HEAL"]:
        wanted = 0 if move else total // MOVE_GRASSY_SHARE
        result.expect(
            healed == wanted and control == control_total // MOVE_GRASSY_SHARE,
            f"Grassy Terrain at the end of the round, {'in ' + move if move else 'grounded'}: "
            f"healed {healed}, a grounded foe {control} (expected {wanted} and "
            f"{control_total // MOVE_GRASSY_SHARE})",
        )
    cases = {name: case for name, *case in MOVE_MISTY_CASES}
    for name, can, can_self, confusion in read["MISTY"]:
        terrain, held, breaker, move = cases[name]
        guarded = terrain and move is None and (held is None or breaker)
        guarded_self = terrain and move is None and held is None
        result.expect(
            [can, can_self, confusion] == [not guarded, not guarded_self, 0],
            f"Confusion {name}: by a move {can}, by itself {can_self}, confusion {confusion} "
            f"(expected {not guarded}, {not guarded_self}, 0)",
        )
    confusion, log = read["MISTY_USED"]
    result.expect(
        confusion == 0 and any(MOVE_MISTY_TEXT in line for line in log),
        f"Confuse Ray under Misty Terrain: confusion {confusion}, log {log} "
        f"(expected 0 and a {MOVE_MISTY_TEXT} message)",
    )
    for name, lost, log in read["PSYCHIC_TERRAIN"]:
        index, move = next((i, m) for n, i, m in MOVE_PSYCHIC_CASES if n == name)
        blocked = index == 1 and move is None
        said = any(MOVE_PSYCHIC_TEXT in line for line in log)
        result.expect(
            said == blocked and (lost == 0) == (blocked or move is not None),
            f"Quick Attack under Psychic Terrain {name}: lost {lost}, terrain message {said} "
            f"(expected {'blocked' if blocked else 'not blocked'}{', missed' if move else ''})",
        )


def pledge_combination(first: str, second: str) -> tuple[str, str, int] | None:
    pair = frozenset((first, second))
    return next(
        (
            (typed, effect, side)
            for pledges, typed, effect, side in MOVE_PLEDGE_COMBINED
            if pledges == pair
        ),
        None,
    )


def pledge_typed() -> str:
    rows = [
        f'"{",".join(sorted(pair))}" => "{typed}"' for pair, typed, _, _ in MOVE_PLEDGE_COMBINED
    ]
    return "{" + ", ".join(rows) + "}"


def pledge_types() -> dict[str, str]:
    return {
        move["move"]: move["type"]
        for move in official_data()["moves"]
        if move["move"] in MOVE_PLEDGES
    }


def pledge_own() -> str:
    return "{" + ", ".join(f'"{move}" => "{typed}"' for move, typed in pledge_types().items()) + "}"


def rainbow_doubles(move: str, flinch: bool, rainbow: bool, serene: bool) -> bool:
    return rainbow and move != "SECRETPOWER" and not (flinch and serene)


def rainbow_threshold(chance: int, move: str, flinch: bool, rainbow: bool, serene: bool) -> int:
    factor = MOVE_RAINBOW_FACTOR if serene else 1
    if rainbow_doubles(move, flinch, rainbow, serene):
        factor *= MOVE_RAINBOW_FACTOR
    return chance * factor


def move_chances() -> dict[str, int]:
    return {move["move"]: move["effect_chance"] for move in official_data()["moves"]}


def rainbow_cases() -> str:
    chances = move_chances()
    rows = []
    for move, flinch in MOVE_RAINBOW_MOVES:
        for rainbow in (False, True):
            for serene in (False, True):
                threshold = rainbow_threshold(chances[move], move, flinch, rainbow, serene)
                rows += [
                    f'["{move}", {str(rainbow).lower()}, {str(serene).lower()}, {roll}]'
                    for roll in (threshold - 1, threshold)
                ]
    return "[" + ", ".join(rows) + "]"


def rainbow_fang_cases() -> str:
    chance = move_chances()[MOVE_RAINBOW_FANG]
    rows = []
    for serene in (False, True):
        status = rainbow_threshold(chance, MOVE_RAINBOW_FANG, False, True, serene)
        flinch = rainbow_threshold(chance, MOVE_RAINBOW_FANG, True, True, serene)
        rows += [
            f"[{str(serene).lower()}, {status - 1}, {flinch - 1}]",
            f"[{str(serene).lower()}, {status}, {flinch}]",
        ]
    return "[" + ", ".join(rows) + "]"


def check_move_pledges(result: CheckResult, read: dict[str, Any]) -> None:
    powers = {move["move"]: move["power"] for move in official_data()["moves"]}
    types = pledge_types()
    for first, seconds in read["PLEDGES"]:
        for second, cases in seconds:
            combined = pledge_combination(first, second) if first != second else None
            for name, (waited, closed, before, after, code, stab) in cases:
                setup = next(case for label, case in MOVE_PLEDGE_CASES if label == name)
                first_lost, move_next, first_pledge, first_log = waited
                lost, power, typed, left_pledge, said = closed
                if combined is None:
                    hit = setup not in ("protect", "evasion")
                    result.expect(
                        [first_lost > 0, move_next, first_pledge] == [hit, False, 0]
                        and power == powers[second]
                        and typed == types[second]
                        and said is False
                        and after == before,
                        f"{first} then {second} {name}: the first lost {first_lost}, MoveNext {move_next}, "
                        f"FirstPledge {first_pledge}; the second power {power}, type {typed}, start text "
                        f"{said}, sides {before} then {after} (expected no combination)",
                    )
                    continue
                combined_type, effect, side = combined
                wanted = [
                    [
                        [
                            label,
                            MOVE_PLEDGE_TURNS
                            if label == effect and index == side and value == 0
                            else value,
                        ]
                        for label, value in row
                    ]
                    for index, row in enumerate(before)
                ]
                fresh = next(value for label, value in before[side] if label == effect) == 0
                waits = any(MOVE_PLEDGE_WAITING in line for line in first_log)
                result.expect(
                    first_lost == 0
                    and move_next is True
                    and first_pledge == int(code, 16)
                    and waits,
                    f"{first} then {second} {name}: the first lost {first_lost}, MoveNext {move_next}, "
                    f"FirstPledge {first_pledge}, waiting text {waits} (expected 0, true, {int(code, 16)} "
                    "and the waiting text)",
                )
                result.expect(
                    lost > 0
                    and power == MOVE_PLEDGE_POWER
                    and typed == combined_type
                    and left_pledge == 0
                    and len(stab) == 2
                    and stab[0] == stab[1]
                    and said == fresh
                    and after == wanted,
                    f"{first} then {second} {name}: the second lost {lost}, power {power}, type {typed}, "
                    f"damage as Normal and as {combined_type} {stab}, FirstPledge left {left_pledge}, "
                    f"start text {said}, sides {before} then {after} (expected power {MOVE_PLEDGE_POWER}, "
                    f"{combined_type}, STAB forced, {effect} on side {side} set to {MOVE_PLEDGE_TURNS} only "
                    "when it was not up)",
                )
    for move, (waited, closed, before, after, _, stab) in read["PLEDGE_ALONE"]:
        lost, power, typed, _, said = closed
        result.expect(
            waited[1] is False
            and lost > 0
            and power == powers[move]
            and typed == types[move]
            and len(stab) == 2
            and stab[0] < stab[1]
            and said is False
            and after == before,
            f"{move} after a partner's Tackle: power {power}, type {typed}, damage as Normal and as "
            f"{types[move]} {stab}, start text {said} (expected {powers[move]}, its own type, "
            "STAB only for its type, no side effect)",
        )
    cases = {name: case for name, *case in MOVE_SEA_OF_FIRE_CASES}
    for name, battlers, left, kept, raised in read["SEA_OF_FIRE"]:
        _, held, fire = cases[name]
        spared = held is not None or fire
        wanted = [
            0,
            0 if spared else battlers[1][0] // MOVE_SEA_OF_FIRE_SHARE,
            0,
            battlers[3][0] // MOVE_SEA_OF_FIRE_SHARE,
        ]
        got = [lost for _, lost in battlers]
        result.expect(
            raised is None and got == wanted and left == MOVE_PLEDGE_TURNS - 1 and kept is True,
            f"the sea of fire {name}: lost {got}, left {left}, weather kept {kept}, raised {raised} "
            f"(expected {wanted}, {MOVE_PLEDGE_TURNS - 1}, kept, nothing raised)",
        )
    swamps = {name: (swamp, paralysed) for name, swamp, paralysed in MOVE_SWAMP_CASES}
    for name, speed, left in read["SWAMP"]:
        swamp, paralysed = swamps[name]
        wanted = MOVE_SWAMP_SPEED
        if swamp:
            wanted = max(modified(wanted, MOVE_SWAMP_MODIFIER), 1)
        if paralysed:
            wanted = max(wanted * MOVE_PARALYSIS_CUT[0] // MOVE_PARALYSIS_CUT[1], 1)
        result.expect(
            speed == wanted and left == (MOVE_PLEDGE_TURNS if swamp else 0),
            f"Speed {MOVE_SWAMP_SPEED} {name}: {speed}, swamp left {left} (expected {wanted})",
        )
    chances = move_chances()
    flinches = dict(MOVE_RAINBOW_MOVES)
    for move, rainbow, serene, roll, (added, chance) in read["RAINBOW"]:
        threshold = rainbow_threshold(chances[move], move, flinches[move], rainbow, serene)
        wanted = 1 if int(roll) < threshold else 0
        result.expect(
            added == wanted and chance == chances[move],
            f"{move} (chance {chance}){' under a rainbow' if rainbow else ''}"
            f"{' with Serene Grace' if serene else ''} at roll {roll}: added effect {added} (expected {wanted})",
        )
    paralysis, fangs = read["RAINBOW_FANG"]
    for serene, status_roll, flinch_roll, (status, flinched) in fangs:
        chance = chances[MOVE_RAINBOW_FANG]
        status_at = rainbow_threshold(chance, MOVE_RAINBOW_FANG, False, True, serene)
        flinch_at = rainbow_threshold(chance, MOVE_RAINBOW_FANG, True, True, serene)
        wanted = [paralysis if status_roll < status_at else 0, flinch_roll < flinch_at]
        result.expect(
            [status, flinched] == wanted,
            f"{MOVE_RAINBOW_FANG} under a rainbow{' with Serene Grace' if serene else ''} at rolls "
            f"{status_roll} and {flinch_roll}: status {status}, flinch {flinched} (expected {wanted})",
        )


def veil_damage_cases() -> str:
    rows = []
    for name, move, user, target, setup, reduced in MOVE_VEIL_DAMAGE_CASES:
        held = "nil" if setup is None else f'"{setup}"'
        rows.append(f'["{name}", "{move}", {user}, {target}, {held}, {str(reduced).lower()}]')
    return "[" + ", ".join(rows) + "]"


def screen_damage_cases() -> str:
    rows = []
    for name, move, user, target, screen, setup, reduced in MOVE_SCREEN_DAMAGE_CASES:
        held = "nil" if setup is None else f'"{setup}"'
        rows.append(
            f'["{name}", "{move}", {user}, {target}, "{screen}", {held}, {str(reduced).lower()}]'
        )
    return "[" + ", ".join(rows) + "]"


def screen_breaks() -> str:
    rows = [
        f'["{official_symbol(move)}", "{immune}", "{setup}"]'
        for move, immune in MOVE_SCREEN_BREAKS.items()
        for setup in MOVE_SCREEN_BREAK_SETUPS
    ]
    return "[" + ", ".join(rows) + "]"


def final_ties(modifier: int) -> list[int]:
    return [
        plain
        for plain in MOVE_FINAL_TIE_DAMAGE
        if plain * modifier % MOVE_VEIL_BASE == MOVE_VEIL_BASE // 2
    ]


def final_tie_cases() -> str:
    rows = []
    for name, move, screen, kind in MOVE_FINAL_TIE_CASES:
        ties = ", ".join(str(plain) for plain in final_ties(MOVE_VEIL_MODIFIERS[kind]))
        rows.append(f'["{name}", "{move}", "{screen}", "{kind}", [{ties}]]')
    return "[" + ", ".join(rows) + "]"


def source_cases() -> str:
    cases = [
        (move, setup, str(0))
        for move in MOVE_SOURCE_DROPS
        for setup in MOVE_SOURCE_SETUPS
        if not (move == "TOXICTHREAD" and setup == "FLOWERVEIL")
    ]
    cases += [(move, setup, str(start)) for move, setup, start in MOVE_SOURCE_EXTRA]
    return flag_cases(cases)


def staged_stat(stat: int, stage: int) -> int:
    return stat * (2 + max(stage, 0)) // (2 + max(-stage, 0))


def source_wanted(
    move: str, setup: str, start: int, attack: int, room: int
) -> tuple[list[int], bool, int, bool]:
    stages = {stat: 0 for stat in MOVE_SOURCE_STATS}
    stages["ATTACK"] = start
    floored = move == "STRENGTHSAP" and start <= MOVE_SOURCE_FLOOR
    if setup == "SUBSTITUTE" or floored:
        return [stages[stat] for stat in MOVE_SOURCE_STATS], False, 0, floored
    blocked = MOVE_SOURCE_BLOCKS.get(setup, ())
    lowered = [
        stat
        for stat in MOVE_SOURCE_DROPS[move]
        if stat not in blocked and stages[stat] > MOVE_SOURCE_FLOOR
    ]
    for stat in lowered:
        stages[stat] -= 1
    raiser = MOVE_SOURCE_RAISERS.get(setup)
    if raiser is not None:
        stages[raiser] = min(stages[raiser] + MOVE_SOURCE_RAISE * len(lowered), -MOVE_SOURCE_FLOOR)
    poisoned = move == "TOXICTHREAD" and setup not in MOVE_SOURCE_UNPOISONED
    healed = min(staged_stat(attack, start), room) if move == "STRENGTHSAP" else 0
    return [stages[stat] for stat in MOVE_SOURCE_STATS], poisoned, healed, False


def check_move_stat_source(result: CheckResult, read: dict[str, Any]) -> None:
    for move, setup, start, stages, poisoned, healed, attack, room, failed in read["STAT_SOURCE"]:
        wanted_stages, wanted_poisoned, wanted_healed, wanted_failed = source_wanted(
            move, setup, start, attack, room
        )
        got = [stages, poisoned, healed]
        wanted = [wanted_stages, wanted_poisoned, wanted_healed]
        result.expect(
            got == wanted and (failed or not wanted_failed),
            f"{move} against a {setup} target at Attack {start}: Attack, Sp. Atk and Speed stages, "
            f"poisoned and HP healed of {room} (Attack {attack}) {got}, 'Pero falló' {failed} "
            f"(expected {wanted}{', Pero falló' if wanted_failed else ''})",
        )
    for first, second, foes, failed in read["VENOM_DRENCH"]:
        wanted = [[0 if state == "healthy" else -1] * 3 for state in (first, second)]
        wanted_failed = "healthy" in (first, second)
        result.expect(
            foes == wanted and failed == wanted_failed,
            f"Venom Drench on a {first} and a {second} foe: their Attack, Sp. Atk and Speed stages {foes}, "
            f"'Pero falló' {failed} (expected {wanted}, {wanted_failed})",
        )
    for chance, rolls, drawn, defense, hit in read["DIAMOND_STORM"]:
        wanted = MOVE_DIAMOND_STORM_RAISE if rolls[0] < chance else 0
        result.expect(
            defense == wanted and drawn == len(rolls) and hit == [True, True],
            f"Diamond Storm at {chance}% with rolls {rolls} for its two targets: user's Defense stage "
            f"{defense}, rolls drawn {drawn}, targets hit {hit} (expected {wanted} from the first roll alone, "
            f"{len(rolls)}, [True, True])",
        )
    for knocked, fainted, stage in read["FELL_STINGER"]:
        wanted = MOVE_FELL_STINGER_RAISE if knocked else 0
        result.expect(
            fainted == knocked and stage == wanted,
            f"Fell Stinger {'knocking out' if knocked else 'not knocking out'} its target: fainted {fainted}, "
            f"user's Attack stage {stage} (expected {knocked}, {wanted})",
        )
    for setup, speed, spikes, seed, foe_lost, substitute_hit, form in read["RAPID_SPIN"]:
        got = [speed, spikes, seed, foe_lost > 0, substitute_hit, form]
        wanted = [0, 0, -1, setup == "foe", setup == "substitute", 1 if setup == "disguise" else 0]
        result.expect(
            got == wanted,
            f"Rapid Spin on a {setup}: user's Speed stage, own Spikes, Leech Seed, foe's HP taken, substitute "
            f"hit and foe's form {got} (expected {wanted}, cleared on a substitute's hit as Showdown's "
            f"onAfterSubDamage and on a Disguise's, whose 0 still runs onAfterHit)",
        )
    after_hit, after_substitute, bider_lost, first_lost, second_lost = read["BIDE"]
    result.expect(
        after_hit[0] == 1
        and after_hit[1] == bider_lost
        and after_substitute[:2] == after_hit
        and after_substitute[2]
        and first_lost == 2 * bider_lost
        and second_lost == 0,
        f"Bide: target and stored damage {after_hit} after a foe's Tackle (expected [1, {bider_lost}]), "
        f"{after_substitute[:2]} after the other foe's Tackle on its substitute (substitute hit "
        f"{after_substitute[2]}; expected unchanged, only damage to the HP recording its source), and the "
        f"release took {first_lost} HP from the first foe and {second_lost} from the second "
        f"(expected {2 * bider_lost} and 0)",
    )
    for setup, stages, switching, ret in read["PARTING_SHOT"]:
        blocked = setup in MOVE_PARTING_BLOCKED
        floor = [MOVE_SOURCE_FLOOR] * 2 if setup == "floor" else [0, 0]
        wanted = [floor if blocked else [-1, -1], not blocked, -1 if blocked else 0]
        got = [stages, switching, ret]
        result.expect(
            got == wanted,
            f"Parting Shot against a {setup} target: Attack and Sp. Atk stages, user switching and result "
            f"{got} (expected {wanted})",
        )


def ground_chart_types() -> list[str]:
    names = {name for case in (*MOVE_ARROWS_TYPES, *MOVE_PRESS_TYPES) for name in case}
    return sorted(names)


def official_form(pokemon: str) -> int:
    return next(
        entry["form"] for entry in official_data()["species"] if entry["pokemon"] == pokemon
    )


def telekinesis_cases() -> str:
    return flag_cases(
        (species, pokemon, official_form(pokemon)) for species, pokemon in MOVE_TELEKINESIS_CASES
    )


def drain_moves() -> list[str]:
    return [
        move["move"]
        for move in official_data()["moves"]
        if move["function"] in MOVE_DRAIN_FRACTIONS
    ]


def combined_type_mod(chart: dict[str, list[int]], attack: int, types: Iterable[str]) -> int:
    mods = [chart[name][attack] for name in dict.fromkeys(types)]
    mods += [MOVE_TYPE_SINGLE] * (3 - len(mods))
    return mods[0] * mods[1] * mods[2]


def half_up(value: int, numerator: int, denominator: int) -> int:
    return (2 * value * numerator + denominator) // (2 * denominator)


def ceiled(value: int, numerator: int, denominator: int) -> int:
    return -(-value * numerator // denominator)


def check_move_stockpile(result: CheckResult, read: dict[str, Any]) -> None:
    for setup, layers, raised, dealt, left, stages, ended in read["SPIT_UP"]:
        hits = setup in MOVE_SPIT_UP_HITS
        result.expect(
            layers == MOVE_STOCKPILE_LAYERS
            and raised == [layers, layers]
            and (dealt > 0) == hits
            and left == 0
            and stages == [0, 0]
            and ended == 1,
            f"Spit Up from {layers} stockpiles raising Defense and Special Defense to {raised}, at a {setup} "
            f"target: damage {dealt}, stockpiles left {left}, stages {stages}, end messages {ended} "
            f"(expected {'some' if hits else 'no'} damage, 0, [0, 0], 1)",
        )
    for layers, total, healed, left, stages, ended in (
        case for cases in read["SWALLOW"] for case in cases
    ):
        numerator, denominator = MOVE_SWALLOW_HEALS[layers - 1]
        wanted = min((total * numerator * 4096 // denominator + 2047) // 4096, total - 1)
        result.expect(
            healed == wanted and left == 0 and stages == [0, 0] and ended == 1,
            f"Swallow from {layers} stockpiles at 1 of {total} HP: healed {healed}, stockpiles left {left}, "
            f"stages {stages}, end messages {ended} (expected {wanted}, rounded half down; Z's own amount "
            f"{total * numerator // denominator}; 0, [0, 0], 1)",
        )
    for raised, before, full, left, stages, ended in read["SWALLOW_FULL"]:
        wanted = [0, 0] if raised else before
        result.expect(
            full and left == 0 and stages == wanted and ended == 1,
            f"Swallow at full HP from 1 stockpile {'raising' if raised else 'not raising'} the stages {before}: "
            f"full {full}, stockpiles left {left}, stages {stages}, end messages {ended} "
            f"(expected full, 0, {wanted}, 1)",
        )


def check_move_waiting(result: CheckResult, read: dict[str, Any]) -> None:
    for move, cases in read["FUTURE"]:
        for fainted, rounds, dealt, failed in cases:
            result.expect(
                dealt > 0 and not failed,
                f"{move} from a user {'fainted' if fainted else 'still in'} when it lands after {rounds} rounds: "
                f"damage {dealt}, '¡Pero falló!' {failed} (expected some damage, no failure)",
            )
    for label, dealt in read["SUCKER_PUNCH"]:
        hits = label in MOVE_SUCKER_HITS
        result.expect(
            (dealt > 0) == hits,
            f"Sucker Punch against a target {label}: damage {dealt} (expected {'some' if hits else 'none'})",
        )
    for move, cases in read["ORDER_SINGLE"]:
        for double, move_next, quashed in cases:
            moved = move_next if move == official_symbol("after-you") else quashed
            result.expect(
                bool(moved) == double,
                f"{move} in a {'double' if double else 'single'} battle: MoveNext {move_next}, Quash {quashed} "
                f"(expected {'set' if double else 'failed'})",
            )
    order, quashed = read["QUASH_ORDER"]
    targets = [target for _, target in MOVE_QUASH_USES]
    free = sorted(
        (index for index in range(4) if index not in targets),
        key=lambda index: -MOVE_QUASH_SPEEDS[index],
    )
    wanted = [*free, *targets]
    result.expect(
        order == wanted and quashed == [index in targets for index in range(4)],
        f"Quash on {targets} in that order, speeds {list(MOVE_QUASH_SPEEDS)}: moved {order}, quashed {quashed} "
        f"(expected {wanted}, the quashed in the order they were quashed)",
    )
    for knows, dealt in read["LAST_RESORT"]:
        result.expect(
            (dealt > 0) == knows,
            f"Last Resort from a user {'knowing' if knows else 'not knowing'} it, every other move used: "
            f"damage {dealt} (expected {'some' if knows else 'none'})",
        )
    for move, species, held, seeded, added, wanted in read["TYPE_ADD"]:
        result.expect(
            added == wanted,
            f"{move} on {species}{f' with {held}' if held else ''}{' under Leech Seed' if seeded else ''}: "
            f"added type {added} (expected {wanted})",
        )


def check_move_flag_choosable(result: CheckResult, read: dict[str, Any]) -> None:
    wanted = official_data()["move_flags"]
    refused = {setup: {row[0]: row for row in rows} for setup, rows in read["FLAG_CHOOSABLE"]}
    plain = set(refused[None])
    for flag, message in MOVE_FLAG_MESSAGES.items():
        listed = set(wanted[flag])
        added = set(refused[flag]) - plain
        silent = sorted(
            name
            for name in listed & set(refused[flag])
            if not any(message in line for line in refused[flag][name][1])
        )
        drawn_refused = sorted(
            name for name in listed & set(refused[flag]) if not refused[flag][name][2]
        )
        result.expect(
            added == listed and not listed & plain and not silent and not drawn_refused,
            f"under {flag}: {len(added)} official moves refused at the choice that are choosable "
            f"without it, {len(listed)} in `{flag}`; differ: {sorted(added ^ listed)}; listed and "
            f"refused without it too: {sorted(listed & plain)}; refused without {message!r}: "
            f"{silent}; refused for Sleep Talk's draw: {drawn_refused}",
        )


def check_move_round_heal_block(result: CheckResult, read: dict[str, Any]) -> None:
    for move, rows in read["ROUND_HEAL_BLOCK"]:
        for blocked, set_up, stopped, total, healed in rows:
            wanted = 0 if blocked else total // MOVE_ROUND_HEAL_SHARE
            result.expect(
                set_up and not stopped and healed == wanted,
                f"{move} used {'under' if blocked else 'without'} Heal Block: set up {set_up}, Heal "
                f"Block's message {stopped}; healed {healed} at the end of the round "
                f"(expected set up, no message, {wanted})",
            )


def check_move_flags(result: CheckResult, read: dict[str, Any]) -> None:
    wanted = official_data()["move_flags"]
    struggle = official_symbol("struggle")
    for flag, moves, struggle_class in read["MOVE_FLAGS"]:
        result.expect(
            sorted(moves) == sorted(wanted[flag]) and struggle_class == (struggle in wanted[flag]),
            f"{flag}: {len(moves)} official moves flagged in game, {len(wanted[flag])} in @pkmn/dex; "
            f"differ: {sorted(set(moves) ^ set(wanted[flag]))}; Z's Struggle class flagged {struggle_class} "
            f"(expected {struggle in wanted[flag]})",
        )
    mirror = sorted(read["MIRROR_DATA"])
    result.expect(
        mirror == sorted(wanted["mirror"]),
        f"mirror in the move data Mirror Move reads: {len(mirror)} official moves, "
        f"{len(wanted['mirror'])} in @pkmn/dex; differ: {sorted(set(mirror) ^ set(wanted['mirror']))}",
    )
    for move, protected in read["PROTECT_FLAG"]:
        stopped = move in wanted["protect"]
        result.expect(
            protected == stopped,
            f"{move} at a target under Protect: stopped {protected} (expected {stopped})",
        )
    for move, ((user_spatk, user_ghost), (target_spatk, target_ghost)) in read["REFLECT_FLAG"]:
        reflected = move in wanted["reflectable"]
        landed_user = user_spatk < 0 or user_ghost
        landed_target = target_spatk < 0 or target_ghost
        result.expect(
            landed_user == reflected and landed_target != reflected,
            f"{move} at a target under Magic Coat: on the user {landed_user} (Special Attack {user_spatk}, "
            f"Ghost {user_ghost}), on the target {landed_target} (Special Attack {target_spatk}, Ghost "
            f"{target_ghost}) (expected {'reflected' if reflected else 'not reflected'})",
        )
    for move, snatch_left, sides, misty in read["SNATCH_FLAG"]:
        taken = move in wanted["snatch"]
        (user_ring, user_ghost), (snatcher_ring, snatcher_ghost) = sides
        if move == official_symbol("aqua-ring"):
            landed = snatcher_ring and not user_ring if taken else user_ring and not snatcher_ring
        elif move == official_symbol("trick-or-treat"):
            landed = (
                user_ghost and not snatcher_ghost if taken else snatcher_ghost and not user_ghost
            )
        else:
            landed = misty > 0
        result.expect(
            snatch_left != taken and landed,
            f"{move} beside a foe under Snatch: Snatch still on {snatch_left}, Aqua Ring on the user "
            f"{user_ring} and the foe {snatcher_ring}, Ghost added to the user {user_ghost} and the foe "
            f"{snatcher_ghost}, Misty Terrain {misty} (expected {'taken' if taken else 'not taken'})",
        )
    for move, failed in read["MIRROR_FLAG"]:
        copied = move in wanted["mirror"]
        result.expect(
            failed != copied,
            f"Mirror Move after {move}: failed {failed} (expected {'copied' if copied else 'failed'})",
        )
    immune = (official_symbol(MOVE_SEED_IMMUNE[0]), MOVE_SEED_IMMUNE[1])
    for move, setup, speed, kinesis, seed, message in read["POWDER_FLAG"]:
        stopped = move in wanted["powder"] and setup != MOVE_POWDER_SETUPS[0]
        landed = speed < 0 or kinesis > 0 or seed >= 0
        result.expect(
            message == stopped and landed == (not stopped and (move, setup) != immune),
            f"{move} at a {setup} target: powder immunity shown {message}, landed {landed} (Speed {speed}, "
            f"Telekinesis {kinesis}, Leech Seed {seed}) (expected {'stopped' if stopped else 'not stopped'})",
        )


def check_move_power_flags(result: CheckResult, read: dict[str, Any]) -> None:
    data = official_data()
    wanted = {flag: data["move_flags"][flag] for flag, _ in MOVE_POWER_FLAGS}
    wanted["critical"] = data["high_critical_moves"]
    struggle = official_symbol("struggle")
    for flag, moves, struggle_class in read["POWER_FLAGS"]:
        result.expect(
            sorted(moves) == sorted(wanted[flag]) and struggle_class == (struggle in wanted[flag]),
            f"{flag}: {len(moves)} official moves flagged in game, {len(wanted[flag])} in @pkmn/dex; "
            f"differ: {sorted(set(moves) ^ set(wanted[flag]))}; Z's Struggle class flagged {struggle_class} "
            f"(expected {struggle in wanted[flag]})",
        )
    flags = {official_symbol(move): flag for move, _, flag in MOVE_BOOST_CASES}
    for move, held, (plain, boosted) in read["POWER_BOOST"]:
        raised = move in wanted[flags[move]]
        result.expect(
            scaled(boosted, plain, MOVE_BOOST) if raised else boosted == plain,
            f"{move} from a {held} user: damage {boosted}, without it {plain} "
            f"(expected {'×' + str(MOVE_BOOST) if raised else 'the same'})",
        )
    for move, shown, lost in read["BULLETPROOF"]:
        stopped = move in wanted["bullet"]
        result.expect(
            shown == stopped and (lost == 0) == stopped,
            f"{move} at a Bulletproof target: stopped {shown}, HP lost {lost} "
            f"(expected {'stopped' if stopped else 'not stopped'})",
        )
    for move, odds in read["CRITICAL_STAGE"]:
        high = move in wanted["critical"]
        expected = [MOVE_CRITICAL_ODDS[1 if high else 0]]
        result.expect(
            odds == expected,
            f"{move}: critical hit rolled 1 in {odds} (expected {expected}, stage {int(high)})",
        )


def check_move_kings_rock(result: CheckResult, read: dict[str, Any]) -> None:
    wanted = official_data()["kings_rock_moves"]
    moves, struggle_class = read["KINGS_ROCK_FLAG"]
    struggle = official_symbol("struggle")
    result.expect(
        sorted(moves) == sorted(wanted) and struggle_class == (struggle in wanted),
        f"King's Rock: {len(moves)} official moves roll it in game, {len(wanted)} by @pkmn/dex; "
        f"differ: {sorted(set(moves) ^ set(wanted))}; Z's Struggle class rolls it {struggle_class} "
        f"(expected {struggle in wanted})",
    )
    for move, held, ((plain, _), (rolled, lost)) in read["KINGS_ROCK_ROLL"]:
        extra = int(move in wanted)
        result.expect(
            rolled - plain == extra,
            f"{move} from a {held} holder: {rolled} rolls of {MOVE_KINGS_ROCK_ODDS}, without it {plain}, "
            f"HP lost {lost} (expected {extra} more)",
        )


def check_move_targets(result: CheckResult, read: dict[str, Any]) -> None:
    names = dict(read["TARGETS_NAMES"])
    no_targets = {
        names[name] for name in ("NoTarget", "User", "UserSide", "BothSides", "OpposingSide")
    }
    entries = {move["move"]: move for move in official_data()["moves"]}
    wrong = [
        f"{move} {target}"
        for move, target in read["TARGETS_DATA"]
        if (
            target not in no_targets
            if entries[move]["target"] is None
            else target != names[entries[move]["target"]]
        )
    ]
    result.expect(
        not wrong,
        f"targets: {len(read['TARGETS_DATA'])} official moves' data read, against @pkmn/dex's "
        f"paired target; differ: {wrong}",
    )
    ghost, plain = read["TARGETS_CURSE"]
    wanted = names[entries[official_symbol("curse")]["ghost_target"]]
    result.expect(
        ghost == wanted and plain in no_targets,
        f"Curse's target for a Ghost user {ghost}, for another {plain} (expected {wanted} and none)",
    )
    expected = {
        (official_symbol(move), chosen, setup): affected
        for move, chosen, setup, affected in MOVE_TARGET_CASES
    }
    for move, chosen, setup, battlers, charges in read["TARGETS_HIT"]:
        affected = tuple(
            index
            for index, (lost, stages, cursed) in enumerate(battlers)
            if lost > 0 or any(stages) or cursed
        )
        wanted = expected[(move, int(chosen), setup)]
        charged = list(charges) == (
            [1, int(setup == "powerherb")] if move == official_symbol("razor-wind") else [0, 0]
        )
        result.expect(
            affected == wanted and charged,
            f"{move} at battler {chosen} ({setup}) in a double battle: touched {list(affected)}, "
            f"{battlers}, charge and Power Herb messages {charges} (expected {list(wanted)})",
        )


def check_move_ground(result: CheckResult, read: dict[str, Any]) -> None:
    chart = dict(read["TYPE_CHART"])
    ground, fighting, flying = 0, 1, 2
    for move, plain, in_flight, power, base, own in read["GROUND_POWER"]:
        result.expect(
            plain == in_flight and power == base and own == 2 * base,
            f"{move} against a target in Fly: damage {in_flight} against {plain} out of it, power {power} of "
            f"{base} (expected equal, {base}; Z's own power {own})",
        )
    for move, cases in read["GROUNDING"]:
        for setup, smacked, charging, magnet, kinesis, hit, shown in cases:
            grounded = setup in MOVE_GROUND_GROUNDED
            got = [bool(smacked), charging == 0, magnet, kinesis, hit, shown]
            wanted = [grounded, True, 0, 0, True, 1 if grounded else 0]
            result.expect(
                got == wanted,
                f"{move} against a {setup} target: grounded, not charging, Magnet Rise, Telekinesis, hit and "
                f"messages {got} (expected {wanted})",
            )
    smacked, magnet = read["SMACK_DOWN_RISE"]
    result.expect(
        not smacked and magnet > 0,
        f"Magnet Rise after Smack Down on a Normal-type target: grounded {smacked}, Magnet Rise {magnet} "
        f"(expected False, above 0)",
    )
    for types, states in read["ARROWS_TYPE"]:
        for state, typemod in states:
            neutral = "FLYING" in types and state in MOVE_ARROWS_NEUTRAL
            listed = [name for name in types if not (name == "FLYING" and state == "ROOST")] or [
                "NORMAL"
            ]
            lifted = {
                name: [MOVE_TYPE_SINGLE if name == "FLYING" else chart[name][ground]]
                for name in listed
            }
            wanted = MOVE_TYPE_NEUTRAL if neutral else combined_type_mod(lifted, 0, listed)
            result.expect(
                typemod == wanted,
                f"Thousand Arrows against a {'/'.join(types)} target ({state}): type modifier {typemod} "
                f"(expected {wanted})",
            )
    for types, typemod, damagemult, own in read["PRESS_TYPE"]:
        wanted = (
            combined_type_mod(chart, fighting, types)
            * combined_type_mod(chart, flying, types)
            // MOVE_TYPE_NEUTRAL
        )
        result.expect(
            typemod == wanted and damagemult == 4096,
            f"Flying Press against a {'/'.join(types)} target: type modifier {typemod}, final multiplier "
            f"{damagemult} of 4096 (expected {wanted}, 4096; Z's own multiplier {own})",
        )
    pressed = {name: (plain, belted) for name, plain, belted in read["PRESS_DAMAGE"]}
    normal, grass, steel = (pressed[name] for name in MOVE_PRESS_DAMAGE_TYPES)
    result.expect(
        grass[0] == normal[0] and grass[1] > grass[0] and steel[1] == steel[0],
        f"Flying Press damage and with Expert Belt against Normal {normal}, Grass {grass} and Steel {steel} "
        f"targets (expected Grass's as Normal's, the belt raising Grass's and not Steel's)",
    )
    for gravity, dealt, blocked, super_effective in read["PRESS_GRAVITY"]:
        result.expect(
            (dealt == 0) == gravity and blocked == gravity and super_effective != gravity,
            f"Flying Press on a Grass-type target {'under' if gravity else 'without'} Gravity: damage {dealt}, "
            f"Gravity message {blocked}, super-effective message {super_effective}",
        )
    for species, pokemon, form, kinesis, immune_text in read["TELEKINESIS"]:
        immune = species in MOVE_TELEKINESIS_IMMUNE or (species, pokemon) == MOVE_TELEKINESIS_MEGA
        result.expect(
            (kinesis == 0) == immune and immune_text == immune,
            f"Telekinesis on {pokemon} (form {form}): Telekinesis {kinesis}, 'No afecta' {immune_text} "
            f"(expected {'immune' if immune else 'lifted'})",
        )
    form, kinesis = read["TELEKINESIS_MEGA"]
    mega_form = official_form(MOVE_TELEKINESIS_MEGA[1])
    result.expect(
        form == mega_form and kinesis == 0,
        f"Gengar Mega Evolving under Telekinesis: form {form}, Telekinesis {kinesis} (expected {mega_form}, 0)",
    )
    for move, cases in read["REDIRECT"]:
        for setup, drawn, aimed, count in cases:
            draws = move == "FOLLOWME" or setup == "plain"
            got = [drawn > 0, aimed > 0, count > 0]
            result.expect(
                got == [draws, not draws, True],
                f"{move} on a foe, then a {setup} user's Tackle at the other foe: drawn, hit where aimed, "
                f"centre of attention kept {got} (expected {[draws, not draws, True]})",
            )
    for cases in read["DRAIN"]:
        for move, function, hp, substitute, ooze, setup, dealt, healed, oozed in cases:
            numerator, denominator = MOVE_DRAIN_FRACTIONS[function]
            rounder = ceiled if substitute else half_up
            amount = rounder(dealt, numerator, denominator)
            guarded = ooze and setup == "MAGICGUARD"
            if ooze:
                wanted = 0 if guarded else -amount
            else:
                wanted = modified(amount, MOVE_BIG_ROOT_HEAL) if setup == "BIGROOT" else amount
            pinned = substitute or hp
            result.expect(
                healed == wanted
                and (pinned is None or dealt == pinned)
                and oozed == (ooze and not guarded),
                f"{move} dealing {dealt}{f' of {pinned}' if pinned else ''}"
                f"{' to a substitute' if substitute else ''}{' into Liquid Ooze' if ooze else ''}"
                f"{f' with {setup}' if setup else ''}: user's HP change {healed} (expected {wanted}), "
                f"the ooze message shown {oozed} (expected {ooze and not guarded})",
            )


def check_move_aurora_veil(result: CheckResult, read: dict[str, Any]) -> None:
    for name, sides, failed, log in read["AURORA_VEIL_USE"]:
        _, weather, held, setup = next(case for case in MOVE_VEIL_USE_CASES if case[0] == name)
        works = weather == "HAIL" and setup not in ("veil", "cloudnine")
        veil = MOVE_VEIL_UP if setup == "veil" else 0
        if works:
            veil = MOVE_VEIL_CLAY_TURNS if held == "LIGHTCLAY" else MOVE_VEIL_TURNS
        reflect = MOVE_VEIL_SCREEN if setup == "reflect" else 0
        wanted = [[veil, reflect, 0], [0, 0, 0]]
        result.expect(
            sides == wanted and failed != works,
            f"Aurora Veil {name}: each side's veil, Reflect and Light Screen {sides}, "
            f"failed {failed} (expected {wanted}, failed {not works}); log {log}",
        )
    for name, plain, veiled, turns, critical in read["AURORA_VEIL_DAMAGE"]:
        _, move, _, _, setup, reduced = next(
            case for case in MOVE_VEIL_DAMAGE_CASES if case[0] == name
        )
        modifier = MOVE_VEIL_MODIFIERS["single" if setup == "single" else "double"]
        wanted = modified(plain, modifier) if reduced else plain
        result.expect(
            veiled == wanted
            and turns == MOVE_VEIL_TURNS
            and critical == (move == MOVE_VEIL_CRITICAL),
            f"Aurora Veil against {name}: {plain} without it, {veiled} with it "
            f"(expected {wanted}{f', x{modifier}/{MOVE_VEIL_BASE}' if reduced else ', unweakened'}), "
            f"veil left {turns}, critical {critical}",
        )
    for turns, left, said in read["AURORA_VEIL_ROUND"]:
        ended = turns == 1
        result.expect(
            left == [turns - 1, turns - 1] and said == [ended, ended],
            f"Aurora Veil at {turns} turns at the end of the round: {left} left, end messages {said} "
            f"(expected {[turns - 1] * 2}, {[ended] * 2})",
        )
    for move, left, hit, said in read["AURORA_VEIL_BREAK"]:
        result.expect(
            left == [MOVE_VEIL_TURNS, 0] and hit and said,
            f"{move} at a veiled foe: veils left {left}, hit {hit}, break message {said} "
            f"(expected {[MOVE_VEIL_TURNS, 0]}, True, True)",
        )


def check_move_screens(result: CheckResult, read: dict[str, Any]) -> None:
    for name, plain, screened, critical in read["SCREEN_DAMAGE"]:
        _, move, _, _, _, setup, reduced = next(
            case for case in MOVE_SCREEN_DAMAGE_CASES if case[0] == name
        )
        modifier = MOVE_VEIL_MODIFIERS["single" if setup == "single" else "double"]
        wanted = modified(plain, modifier) if reduced else plain
        result.expect(
            screened == wanted and critical == (move == MOVE_VEIL_CRITICAL),
            f"{name}: {plain} without the screen, {screened} with it "
            f"(expected {wanted}{f', x{modifier}/{MOVE_VEIL_BASE}' if reduced else ', unweakened'}), "
            f"critical {critical}",
        )
    for name, plain, weakened, recorded in read["FINAL_TIE"]:
        kind = next(case[3] for case in MOVE_FINAL_TIE_CASES if case[0] == name)
        modifier = MOVE_VEIL_MODIFIERS[kind]
        half_up = (plain * modifier + MOVE_VEIL_BASE // 2) // MOVE_VEIL_BASE
        wanted = modified(plain, modifier)
        result.expect(
            plain in final_ties(modifier) and weakened == wanted and recorded == wanted,
            f"{name} at a damage on a half: {plain} without it, {weakened} with it, {recorded} recorded "
            f"(expected one of the damages where x{modifier}/{MOVE_VEIL_BASE} ends in a half, and "
            f"{wanted} rounded half down where half up gives {half_up})",
        )
    plain, screened = read["SCREEN_CONFUSION"]
    result.expect(
        screened == plain,
        f"a confused Pokémon hitting itself under Reflect: {plain} without it, {screened} with it "
        f"(expected {plain}, unweakened)",
    )
    for move, setup, left, hit, plain, said, log in read["SCREEN_BREAK"]:
        kept = setup in MOVE_SCREEN_KEPT
        wanted_left = [MOVE_VEIL_SCREEN, MOVE_VEIL_SCREEN, MOVE_VEIL_TURNS] if kept else [0, 0, 0]
        wanted_hit = plain if setup in ("hit", "ally") else 0
        own = 1 if setup == "ally" else 0
        shown = [said[own], said[2 + own], said[4 + own]]
        others = [said[1 - own], said[3 - own], said[5 - own]]
        if kept:
            texts_right = shown == [None] * 3
        else:
            texts_right = None not in shown and shown == sorted(shown)
        result.expect(
            left == wanted_left and hit == wanted_hit and texts_right and others == [None] * 3,
            f"{move} {setup}: Reflect, Light Screen and the veil left {left} (expected {wanted_left}), "
            f"{hit} lost (expected {wanted_hit}), break texts at {said}; log {log}",
        )


ABILITIES_POINTS_SOURCE = """
points_before = $game_variables[POKEBATTLE_POINTS_VARIABLE]
begin
%s
ensure
  $game_variables[POKEBATTLE_POINTS_VARIABLE] = points_before
end
"""


def check_abilities(session: Session, result: CheckResult) -> None:
    count = len(log_lines(session, ABILITIES_LINE))
    result.expect(count == 1, f"{count} '{ABILITIES_LINE}' log lines")
    if eval_json(session, "!!$PokemonGlobal") is not True:
        raise CheckError("no game is loaded")
    flagged = "[" + ", ".join(f":{name}" for name in flag_tested()) + "]"
    read: dict[str, Any] = {}
    for part in ABILITIES_PARTS:
        source = (
            (ABILITIES_PRELUDE + part)
            .replace("{forced}", str(ABILITY_FORCED_USES))
            .replace("{chain}", str(ABILITY_BATTERY_CHAIN))
            .replace("{base}", str(ABILITY_NORMALIZE[1]))
            .replace("{flagged}", flagged)
            .replace("{dream_hp}", str(ABILITY_DREAM_HP))
            .replace("{critical_rolls}", str(ABILITY_CRITICAL_ROLLS))
            .replace("{critical_stage}", str(ABILITY_CRITICAL_STAGE[0]))
            .replace("{confusion_rolls}", str(CONFUSION_ODDS[1]))
            .replace("{sleep_rolls}", str(SLEEP_TURNS[1] - SLEEP_TURNS[0]))
            .replace("{sleep_tries}", str(SLEEP_TURNS[1]))
            .replace("{burn_hps}", "[" + ", ".join(str(hp) for hp in BURN_HPS) + "]")
            .replace("{shed_rolls}", str(SHED_SKIN_ODDS[1]))
            .replace("{thaw_sides}", str(THAW_SIDES))
            .replace("{hundred}", str(MOVE_ROLL_ODDS))
            .replace("{fangs}", "[" + ", ".join(f":{name}" for name in MOVE_FANGS) + "]")
            .replace("{spirit_shackle}", official_symbol("spirit-shackle"))
            .replace("{pollen_puff}", official_symbol("pollen-puff"))
            .replace(
                "{minimize_cases}", "[" + ", ".join(f":{name}" for name in minimize_cases()) + "]"
            )
            .replace("{mimic_moves}", "[" + ", ".join(f":{name}" for name in mimic_cases()) + "]")
            .replace("{thaw_controls}", ", ".join(f'"{name}"' for name in MOVE_THAW_CONTROLS))
            .replace("{ohko_moves}", "[" + ", ".join(f":{name}" for name in MOVE_OHKO) + "]")
            .replace(
                "{weather_ball_weathers}",
                "[" + ", ".join(f'"{name}"' for name in MOVE_WEATHER_BALL_WEATHERS) + "]",
            )
            .replace("{solar_moves}", "[" + ", ".join(f":{name}" for name in MOVE_SOLAR) + "]")
            .replace("{move_speeds}", "[" + ", ".join(f"[{a}, {b}]" for a, b in MOVE_SPEEDS) + "]")
            .replace(
                "{crush_grip_moves}", "[" + ", ".join(f":{name}" for name in MOVE_CRUSH_GRIP) + "]"
            )
            .replace(
                "{crush_grip_totals}",
                f"({MOVE_CRUSH_GRIP_TOTALS.start}...{MOVE_CRUSH_GRIP_TOTALS.stop})",
            )
            .replace("{fury_cutter_uses}", str(MOVE_FURY_CUTTER_USES))
            .replace("{pursuit_doubling}", str(MOVE_PURSUIT_DOUBLING))
            .replace("{rage_cases}", "[" + ", ".join(f'"{name}"' for name in MOVE_RAGE_CASES) + "]")
            .replace(
                "{pursuit_cases}", "[" + ", ".join(f'"{name}"' for name in MOVE_PURSUIT_CASES) + "]"
            )
            .replace("{present_rolls}", str(MOVE_PRESENT_ROLLS))
            .replace("{magnitude_power}", str(MOVE_MAGNITUDE_POWER))
            .replace("{hidden_power_attack}", ", ".join(str(n) for n in MOVE_HIDDEN_POWER_ATTACK))
            .replace("{hidden_power_iv}", str(MOVE_HIDDEN_POWER_IV))
            .replace("{stall_cases}", stall_cases())
            .replace("{break_cases}", break_cases())
            .replace(
                "{break_charging}",
                "[" + ", ".join(f":{name}" for name in MOVE_BREAK_CHARGING) + "]",
            )
            .replace("{shield_cases}", shield_cases())
            .replace("{bond_moves}", "[" + ", ".join(f'"{name}"' for name in MOVE_BOND_MOVES) + "]")
            .replace("{lock_moves}", ruby_names(MOVE_LOCKS))
            .replace("{lock_cases}", lock_cases())
            .replace("{encore_moves}", ruby_names(encore_cases()))
            .replace("{sleep_talk_moves}", ruby_names(sleep_talk_cases()))
            .replace("{sleep_talk_restricted}", ruby_names(MOVE_SLEEP_TALK_RESTRICTED))
            .replace("{called_past_cases}", called_past_cases())
            .replace("{taunt_choosable}", ruby_names(MOVE_TAUNT_CHOOSABLE))
            .replace("{flag_rounds}", str(MOVE_FLAG_ROUNDS))
            .replace(
                "{round_heal_moves}",
                "["
                + ", ".join(f'["{move}", "{effect}"]' for move, effect in MOVE_ROUND_HEALS)
                + "]",
            )
            .replace("{heal_block_message}", MOVE_FLAG_MESSAGES["heal"])
            .replace("{taunt_turns}", str(MOVE_TAUNT_TURNS))
            .replace("{assist_own}", MOVE_ASSIST_OWN)
            .replace("{assist_moves}", ruby_names(assist_cases()))
            .replace("{assist_party}", ruby_names(MOVE_ASSIST_PARTY))
            .replace("{lock_on_moves}", ruby_names(MOVE_LOCK_ON))
            .replace("{lock_on_uses}", str(MOVE_LOCK_ON_USES))
            .replace("{lock_lifetime}", ruby_names(tuple(MOVE_LOCK_LIFETIME)))
            .replace("{helping_hand_uses}", str(MOVE_HELPING_HAND_USES))
            .replace("{helping_hand_boost}", str(MOVE_HELPING_HAND_BOOST))
            .replace("{identify_moves}", ruby_names(MOVE_IDENTIFY))
            .replace(
                "{identified}",
                "["
                + ", ".join("nil" if held is None else f'"{held}"' for held in MOVE_IDENTIFIED)
                + "]",
            )
            .replace("{screened}", ruby_names(MOVE_SCREENED))
            .replace("{through}", ruby_names(MOVE_THROUGH_SUBSTITUTE))
            .replace("{substitute_cases}", substitute_cases())
            .replace("{gift_berry}", MOVE_GIFT_BERRY)
            .replace("{gift_cases}", flag_cases(MOVE_GIFT_CASES))
            .replace("{knock_off_cases}", flag_cases(MOVE_KNOCK_OFF_CASES))
            .replace("{steal_eat_moves}", ruby_names(MOVE_STEAL_EAT))
            .replace("{steal_eat_cases}", flag_cases(MOVE_STEAL_EAT_CASES))
            .replace("{steal_eat_berry}", MOVE_STEAL_EAT_BERRY)
            .replace("{incinerate_cases}", flag_cases(MOVE_INCINERATE_CASES))
            .replace("{incinerate_berry}", MOVE_INCINERATE_BERRY)
            .replace("{recycle_items}", ruby_names(MOVE_RECYCLE_ITEMS))
            .replace("{multi_hit}", MOVE_MULTI_HIT)
            .replace("{gravity_moves}", ruby_names(MOVE_GRAVITY_MOVES))
            .replace("{gravity_cases}", flag_cases(MOVE_GRAVITY_CASES))
            .replace(
                "{grassy_two_turns}",
                "["
                + ", ".join(
                    "nil" if name is None else f'"{name}"' for name in MOVE_GRASSY_TWO_TURNS
                )
                + "]",
            )
            .replace("{misty_cases}", flag_cases(MOVE_MISTY_CASES))
            .replace("{psychic_cases}", flag_cases(MOVE_PSYCHIC_CASES))
            .replace("{pledges}", ruby_names(MOVE_PLEDGES))
            .replace("{pledge_cases}", flag_cases(MOVE_PLEDGE_CASES))
            .replace("{pledge_typed}", pledge_typed())
            .replace("{pledge_own}", pledge_own())
            .replace("{pledge_up}", str(MOVE_PLEDGE_UP))
            .replace("{pledge_turns}", str(MOVE_PLEDGE_TURNS))
            .replace("{sea_cases}", flag_cases(MOVE_SEA_OF_FIRE_CASES))
            .replace("{primal_weather}", MOVE_SEA_OF_FIRE_PRIMAL[0])
            .replace("{primal_holder}", MOVE_SEA_OF_FIRE_PRIMAL[1])
            .replace("{swamp_speed}", str(MOVE_SWAMP_SPEED))
            .replace("{swamp_cases}", flag_cases(MOVE_SWAMP_CASES))
            .replace("{rainbow_cases}", rainbow_cases())
            .replace("{rainbow_fang}", MOVE_RAINBOW_FANG)
            .replace("{rainbow_fang_cases}", rainbow_fang_cases())
            .replace("{veil_use_cases}", flag_cases(MOVE_VEIL_USE_CASES))
            .replace("{veil_damage_cases}", veil_damage_cases())
            .replace("{veil_up}", str(MOVE_VEIL_UP))
            .replace("{veil_screen}", str(MOVE_VEIL_SCREEN))
            .replace("{veil_turns}", str(MOVE_VEIL_TURNS))
            .replace("{veil_rounds}", "[" + ", ".join(str(n) for n in MOVE_VEIL_ROUNDS) + "]")
            .replace(
                "{veil_breakers}", ruby_names(official_symbol(name) for name in MOVE_VEIL_BREAKERS)
            )
            .replace("{screen_damage_cases}", screen_damage_cases())
            .replace("{final_tie_cases}", final_tie_cases())
            .replace("{final_tie_top}", str(MOVE_FINAL_TIE_TOP_STAT))
            .replace("{final_tie_guard}", str(MOVE_FINAL_TIE_GUARD_STAT))
            .replace("{power_cases}", power_cases())
            .replace("{weakened_cases}", weakened_cases())
            .replace("{semi_doubling_cases}", semi_doubling_cases())
            .replace("{semi_partner_speed}", str(MOVE_SEMI_PARTNER_SPEED))
            .replace("{final_item_cases}", final_item_cases())
            .replace("{power_item_cases}", power_item_cases())
            .replace("{power_attack}", str(MOVE_POWER_STATS[0]))
            .replace("{power_defense}", str(MOVE_POWER_STATS[1]))
            .replace("{power_span}", str(MOVE_POWER_SPAN))
            .replace("{stat_cases}", stat_cases())
            .replace("{stat_held_cases}", stat_held_cases())
            .replace("{bond_case}", bond_case())
            .replace("{damage_step_cases}", damage_step_cases())
            .replace("{stat_power}", str(ABILITY_STAT_POWER))
            .replace("{screen_breaks}", screen_breaks())
            .replace("{source_cases}", source_cases())
            .replace("{venom_cases}", flag_cases(MOVE_VENOM_CASES))
            .replace("{parting_cases}", ruby_names(MOVE_PARTING_SETUPS))
            .replace("{chart_types}", ruby_names(ground_chart_types()))
            .replace(
                "{ground_moves}", ruby_names(official_symbol(name) for name in MOVE_GROUND_MOVES)
            )
            .replace("{ground_setups}", ruby_names(MOVE_GROUND_SETUPS))
            .replace("{arrows_types}", flag_cases(MOVE_ARROWS_TYPES))
            .replace("{arrows_states}", ruby_names(MOVE_ARROWS_STATES))
            .replace("{thousand_arrows}", official_symbol("thousand-arrows"))
            .replace("{press_types}", flag_cases(MOVE_PRESS_TYPES))
            .replace("{press_damage_types}", ruby_names(MOVE_PRESS_DAMAGE_TYPES))
            .replace("{telekinesis_cases}", telekinesis_cases())
            .replace("{telekinesis_stone}", MOVE_TELEKINESIS_STONE)
            .replace("{telekinesis_mega}", MOVE_TELEKINESIS_MEGA[0])
            .replace("{redirect_moves}", ruby_names(MOVE_REDIRECT_MOVES))
            .replace("{redirect_setups}", ruby_names(MOVE_REDIRECT_SETUPS))
            .replace("{drain_moves}", ruby_names(drain_moves()))
            .replace("{drain_hps}", "[" + ", ".join(str(hp) for hp in MOVE_DRAIN_HPS) + "]")
            .replace("{drain_user_hp}", str(MOVE_DRAIN_USER_HP))
            .replace("{drain_substitute}", str(MOVE_DRAIN_SUBSTITUTE))
            .replace("{drain_fainted_hp}", str(MOVE_DRAIN_FAINTED_HP))
            .replace("{stockpile}", official_symbol("stockpile"))
            .replace("{spit_up}", official_symbol("spit-up"))
            .replace("{swallow}", official_symbol("swallow"))
            .replace("{spit_up_setups}", ruby_names(MOVE_SPIT_UP_SETUPS))
            .replace("{stockpile_layers}", str(MOVE_STOCKPILE_LAYERS))
            .replace("{swallow_layers}", str(len(MOVE_SWALLOW_HEALS)))
            .replace("{swallow_totals}", ruby_range(MOVE_SWALLOW_TOTALS))
            .replace(
                "{future_moves}", ruby_names(official_symbol(name) for name in MOVE_FUTURE_MOVES)
            )
            .replace(
                "{sucker_cases}",
                flag_cases((label, official_symbol(move)) for label, move in MOVE_SUCKER_CASES),
            )
            .replace("{sucker_punch}", official_symbol("sucker-punch"))
            .replace(
                "{order_moves}", ruby_names(official_symbol(name) for name in MOVE_ORDER_MOVES)
            )
            .replace("{quash_speeds}", flag_cases([MOVE_QUASH_SPEEDS])[1:-1])
            .replace("{quash_uses}", flag_cases(MOVE_QUASH_USES))
            .replace("{quash}", official_symbol("quash"))
            .replace("{last_resort}", official_symbol("last-resort"))
            .replace(
                "{type_add_cases}",
                flag_cases(
                    (official_symbol(move), species, held, seeded)
                    for move, species, held, seeded in MOVE_TYPE_ADD_CASES
                ),
            )
            .replace(
                "{protect_cases}", ruby_names(official_symbol(name) for name in MOVE_PROTECT_CASES)
            )
            .replace(
                "{reflect_cases}", ruby_names(official_symbol(name) for name in MOVE_REFLECT_CASES)
            )
            .replace(
                "{snatch_cases}", ruby_names(official_symbol(name) for name in MOVE_SNATCH_CASES)
            )
            .replace(
                "{mirror_cases}", ruby_names(official_symbol(name) for name in MOVE_MIRROR_CASES)
            )
            .replace(
                "{powder_cases}",
                flag_cases((official_symbol(move), setup) for move, setup in MOVE_POWDER_CASES),
            )
            .replace("{power_flags}", flag_cases(MOVE_POWER_FLAGS))
            .replace(
                "{boost_cases}",
                flag_cases(
                    (official_symbol(move), held, flag) for move, held, flag in MOVE_BOOST_CASES
                ),
            )
            .replace(
                "{bullet_cases}", ruby_names(official_symbol(name) for name in MOVE_BULLET_CASES)
            )
            .replace(
                "{critical_cases}",
                ruby_names(official_symbol(name) for name in MOVE_CRITICAL_CASES),
            )
            .replace(
                "{kings_rock_cases}",
                flag_cases((official_symbol(move), held) for move, held in MOVE_KINGS_ROCK_CASES),
            )
            .replace("{kings_rock_odds}", str(MOVE_KINGS_ROCK_ODDS))
            .replace(
                "{target_cases}",
                flag_cases(
                    (official_symbol(move), chosen, setup)
                    for move, chosen, setup, _ in MOVE_TARGET_CASES
                ),
            )
            .replace("{charge_texts}", ruby_names(MOVE_TARGET_CHARGE))
            .replace("{triple_kick_cases}", flag_cases(MOVE_TRIPLE_KICK_CASES))
            .replace("{secret_power_cases}", flag_cases(MOVE_SECRET_POWER_CASES))
            .replace("{secret_power_environment}", MOVE_SECRET_POWER_ENVIRONMENT)
            .replace("{secret_power_stage}", str(MOVE_SECRET_POWER_STAGE))
            .replace("{secret_power_stages}", ruby_names(MOVE_SECRET_POWER_STAGES))
            .replace("{recoil_moves}", ruby_names(MOVE_RECOIL))
            .replace("{recoil_damages}", ruby_range(MOVE_RECOIL_DAMAGES))
            .replace("{heal_totals}", ruby_range(MOVE_HEAL_TOTALS))
            .replace("{weather_heals}", ruby_names(MOVE_WEATHER_HEALS))
            .replace("{weather_heal_holders}", flag_cases(MOVE_WEATHER_HEAL_HOLDERS))
            .replace(
                "{weather_heal_weathers}",
                "["
                + ", ".join(
                    "nil" if name is None else f'"{name}"' for name in MOVE_WEATHER_HEAL_WEATHERS
                )
                + "]",
            )
            .replace("{sheer_cold_accuracy}", str(MOVE_SHEER_COLD_ACCURACY))
            .replace("{round_hps}", "[" + ", ".join(str(hp) for hp in ROUND_LOSS_HPS) + "]")
            .replace("{toxic_rounds}", "[" + ", ".join(str(n) for n in TOXIC_ROUNDS) + "]")
            .replace("{roll_cases}", roll_cases())
            .replace("{download_cases}", ruby_cases(ABILITY_DOWNLOAD))
            .replace("{imposter_cases}", ruby_cases(ABILITY_IMPOSTER))
            .replace("{imposter_focus}", str(ABILITY_IMPOSTER_FOCUS))
            .replace("{imposter_added}", ABILITY_IMPOSTER_ADDED)
            .replace("{forecast_cases}", forecast_cases())
            .replace("{pressure_cases}", pressure_cases())
            .replace("{side_order_cases}", side_order_cases())
            .replace("{protean_cases}", protean_cases())
            .replace("{protean_pledge_cases}", protean_pledge_cases())
            .replace(
                "{wonder_future_cases}",
                flag_cases((official_symbol(move), types) for move, types in WONDER_GUARD_FUTURE),
            )
        )
        read.update(eval_json(session, ABILITIES_POINTS_SOURCE % source))
    rolled_source = ABILITIES_PRELUDE + ABILITIES_ROLLED_SOURCE.replace(
        "{uses}", str(ABILITY_FLINCH_BATCH)
    )
    rolled = [
        eval_json(session, ABILITIES_POINTS_SOURCE % rolled_source)
        for _ in range(ABILITY_FLINCH_USES // ABILITY_FLINCH_BATCH)
    ]
    function, effect, *_, kings_rock = rolled[0]
    read["rolled"] = [
        function,
        effect,
        *(sum(batch[index] for batch in rolled) for index in (2, 3, 4)),
        kings_rock,
    ]
    check_ability_registry(result, read)
    check_ability_effects(result, read)
    check_ability_damage(result, read)
    check_ability_battle(result, read)
    check_ability_dreams(result, read)
    check_ability_absorbing(result, read)
    check_ability_accuracy(result, read)
    check_ability_critical(result, read)
    check_ability_knockout(result, read)
    check_ability_contact(result, read)
    check_ability_after(result, read)
    check_ability_flags(result, read)
    check_ability_forms(result, read)
    check_ability_flinch(result, read)
    check_ability_rolls(result, read)
    check_ability_switch_in(result, read)
    check_ability_priority(result, read)
    check_ability_aiming(result, read)
    check_ability_klutz(result, read)
    check_ability_statuses(result, read)
    check_ability_uproar(result, read)
    check_ability_water_bubble(result, read)
    check_ability_early_bird(result, read)
    check_ability_flower_veil_own(result, read)
    check_ability_infiltrator(result, read)
    check_ability_soundproof_sleep(result, read)
    check_ability_synchronize(result, read)
    check_ability_weather_heals(result, read)
    check_ability_heatproof(result, read)
    check_ability_liquid_ooze(result, read)
    check_ability_multitype(result, read)
    check_ability_pickup(result, read)
    check_ability_contrary(result, read)
    check_ability_harvest(result, read)
    check_ability_wonder_guard(result, read)
    check_ability_shed_skin(result, read)
    check_ability_truant(result, read)
    check_freeze(result, read)
    check_hail(result, read)
    check_poison(result, read)
    check_move_fangs(result, read)
    check_move_spirit_shackle(result, read)
    check_move_pollen_puff(result, read)
    check_move_nuzzle(result, read)
    check_move_minimize(result, read)
    check_move_thaw(result, read)
    check_move_dark_void(result, read)
    check_ability_spread_bounce(result, read)
    check_ability_bounce_held(result, read)
    check_move_relic_song(result, read)
    check_move_corrosion(result, read)
    check_move_v_create(result, read)
    check_move_ohko(result, read)
    check_move_earthquake(result, read)
    check_move_gust(result, read)
    check_move_semi_doubling(result, read)
    check_move_final_items(result, read)
    check_move_terrain_weakened(result, read)
    check_move_power_rounding(result, read)
    check_move_power_items(result, read)
    check_ability_stat_rounding(result, read)
    check_ability_stat_held(result, read)
    check_damage_steps(result, read)
    check_move_pursuit(result, read)
    check_move_rage(result, read)
    check_move_defog(result, read)
    check_move_cures(result, read)
    check_move_fusion(result, read)
    check_move_doubled(result, read)
    check_move_shell_smash(result, read)
    check_move_belly_drum(result, read)
    check_move_copied(result, read)
    check_move_mimic(result, read)
    check_move_type_changes(result, read)
    check_move_round(result, read)
    check_move_payback(result, read)
    check_move_weather_ball(result, read)
    check_move_speed_powers(result, read)
    check_move_crush_grip(result, read)
    check_move_fury_cutter(result, read)
    check_move_present(result, read)
    check_move_magnitude(result, read)
    check_move_hidden_power(result, read)
    check_move_stall(result, read)
    check_move_break_protect(result, read)
    check_move_shields(result, read)
    check_move_destiny_bond(result, read)
    check_move_locks(result, read)
    check_move_encore(result, read)
    check_move_sleep_talk(result, read)
    check_move_called_past(result, read)
    check_move_taunt_choosable(result, read)
    check_move_assist(result, read)
    check_move_lock_on(result, read)
    check_move_lock_lifetime(result, read)
    check_move_identify(result, read)
    check_move_helping_hand(result, read)
    check_move_helping_hand_stack(result, read)
    check_move_substitute(result, read)
    check_move_natural_gift(result, read)
    check_move_knock_off(result, read)
    check_move_steal_eat(result, read)
    check_move_incinerate(result, read)
    check_move_recycle(result, read)
    check_move_multi_hit(result, read)
    check_move_triple_kick(result, read)
    check_move_secret_power(result, read)
    check_move_recoil(result, read)
    check_move_heals(result, read)
    check_move_gravity(result, read)
    check_move_terrains(result, read)
    check_move_pledges(result, read)
    check_move_aurora_veil(result, read)
    check_move_screens(result, read)
    check_move_stat_source(result, read)
    check_move_ground(result, read)
    check_move_stockpile(result, read)
    check_move_waiting(result, read)
    check_move_flags(result, read)
    check_move_flag_choosable(result, read)
    check_move_round_heal_block(result, read)
    check_move_power_flags(result, read)
    check_move_kings_rock(result, read)
    check_move_targets(result, read)


ITEMS_LINE = "package official items given their Gen 7 effect"
ITEM_STATS = (101, 51)
ITEM_STAB = 6144
ITEM_DOUBLE = 8192
ITEM_SOUL_DEW = 4915
ITEM_ASSAULT_VEST = 6144
ITEM_CLEAR_AMULET = 4506
ITEM_OWN_VEST = 5734
ITEM_GEM = 5325
ITEM_EVASIVE = 3686
ITEM_DAMAGE_CASES = (
    (
        "light_ball_physical",
        "PIKACHU",
        "LIGHTBALL",
        "SNORLAX",
        None,
        "BODYSLAM",
        85,
        ITEM_DOUBLE,
        None,
        None,
    ),
    (
        "light_ball_special",
        "PIKACHU",
        "LIGHTBALL",
        "SNORLAX",
        None,
        "PSYCHIC",
        90,
        ITEM_DOUBLE,
        None,
        None,
    ),
    ("light_ball_raichu", "RAICHU", "LIGHTBALL", "SNORLAX", None, "BODYSLAM", 85, None, None, None),
    (
        "lagging_tail_marowak",
        "MAROWAK",
        "LAGGINGTAIL",
        "SNORLAX",
        None,
        "BODYSLAM",
        85,
        None,
        None,
        None,
    ),
    (
        "lagging_tail_marolier",
        "MAROLIER",
        "LAGGINGTAIL",
        "SNORLAX",
        None,
        "BODYSLAM",
        85,
        None,
        None,
        None,
    ),
    (
        "thick_club_cubone",
        "CUBONE",
        "THICKCLUB",
        "SNORLAX",
        None,
        "BODYSLAM",
        85,
        ITEM_DOUBLE,
        None,
        None,
    ),
    (
        "thick_club_marowak",
        "MAROWAK",
        "THICKCLUB",
        "SNORLAX",
        None,
        "BODYSLAM",
        85,
        ITEM_DOUBLE,
        None,
        None,
    ),
    (
        "thick_club_special",
        "MAROWAK",
        "THICKCLUB",
        "SNORLAX",
        None,
        "PSYCHIC",
        90,
        None,
        None,
        None,
    ),
    (
        "thick_club_marolier",
        "MAROLIER",
        "THICKCLUB",
        "SNORLAX",
        None,
        "BODYSLAM",
        85,
        None,
        None,
        None,
    ),
    ("iron_ball_defense", "PIKACHU", None, "SNORLAX", "IRONBALL", "BODYSLAM", 85, None, None, None),
    (
        "metal_powder_physical",
        "PIKACHU",
        None,
        "DITTO",
        "METALPOWDER",
        "BODYSLAM",
        85,
        None,
        ITEM_DOUBLE,
        None,
    ),
    (
        "metal_powder_special",
        "PIKACHU",
        None,
        "DITTO",
        "METALPOWDER",
        "PSYCHIC",
        90,
        None,
        None,
        None,
    ),
    (
        "deep_sea_scale_special",
        "PIKACHU",
        None,
        "CLAMPERL",
        "DEEPSEASCALE",
        "PSYCHIC",
        90,
        None,
        ITEM_DOUBLE,
        None,
    ),
    (
        "deep_sea_scale_physical",
        "PIKACHU",
        None,
        "CLAMPERL",
        "DEEPSEASCALE",
        "BODYSLAM",
        85,
        None,
        None,
        None,
    ),
    (
        "deep_sea_tooth",
        "CLAMPERL",
        "DEEPSEATOOTH",
        "SNORLAX",
        None,
        "PSYCHIC",
        90,
        ITEM_DOUBLE,
        None,
        None,
    ),
    (
        "soul_dew_psychic",
        "LATIAS",
        "SOULDEW",
        "SNORLAX",
        None,
        "PSYCHIC",
        90,
        None,
        None,
        ITEM_SOUL_DEW,
    ),
    (
        "soul_dew_dragon",
        "LATIOS",
        "SOULDEW",
        "SNORLAX",
        None,
        "DRAGONPULSE",
        85,
        None,
        None,
        ITEM_SOUL_DEW,
    ),
    (
        "soul_dew_other_type",
        "LATIAS",
        "SOULDEW",
        "SNORLAX",
        None,
        "SLUDGEBOMB",
        90,
        None,
        None,
        None,
    ),
    ("soul_dew_defense", "PIKACHU", None, "LATIAS", "SOULDEW", "SLUDGEBOMB", 90, None, None, None),
    (
        "assault_vest_kept",
        "PIKACHU",
        None,
        "SNORLAX",
        "ASSAULTVEST",
        "PSYCHIC",
        90,
        None,
        ITEM_ASSAULT_VEST,
        None,
    ),
    (
        "clear_amulet_later",
        "PIKACHU",
        None,
        "SNORLAX",
        "CLEARAMULET",
        "BODYSLAM",
        85,
        None,
        ITEM_CLEAR_AMULET,
        None,
    ),
    (
        "corazasalto_own",
        "PIKACHU",
        None,
        "SNORLAX",
        "CORAZAASALTO",
        "PSYCHIC",
        90,
        None,
        ITEM_OWN_VEST,
        None,
    ),
)
ITEM_STAB_CASES = ("soul_dew_psychic", "soul_dew_dragon")
ITEM_SPEED = 101
ITEM_SPEED_CASES = (
    ("FLOATSTONE", "SNORLAX", None),
    ("CHOICESCARF", "SNORLAX", 6144),
    ("IRONBALL", "SNORLAX", 2048),
    ("QUICKPOWDER", "DITTO", 8192),
    ("TABLAESQUI", "BIBAREL", 6144),
)
ITEM_ACCURACIES = (("BRIGHTPOWDER", "TACKLE", 100), ("LAXINCENSE", "PLAYROUGH", 90))
ITEM_FLAVORED = ("FIGYBERRY", "WIKIBERRY", "MAGOBERRY", "AGUAVBERRY", "IAPAPABERRY")
ITEM_FIELD_HEALS = {
    "POTION": 20,
    "SUPERPOTION": 60,
    "HYPERPOTION": 120,
    "SWEETHEART": 20,
    "FRESHWATER": 30,
    "SODAPOP": 50,
    "LEMONADE": 70,
    "MOOMOOMILK": 100,
    "ENERGYPOWDER": 60,
    "ENERGYROOT": 120,
    "BERRYJUICE": 20,
}
ITEM_STATUS_HEALS = ("RAGECANDYBAR", "CREPE", "FULLHEAL")
ITEM_STAGED = (
    ("XATTACK", "ATTACK", 2),
    ("XDEFEND", "DEFENSE", 2),
    ("XSPECIAL", "SPATK", 2),
    ("XSPDEF", "SPDEF", 2),
    ("XSPEED", "SPEED", 2),
    ("XACCURACY", "ACCURACY", 2),
    ("XATTACK3", "ATTACK", 3),
)
ITEM_TRAINER_HEALS = {"POTION": 20, "SUPERPOTION": 60, "HYPERPOTION": 120}
ITEM_ROUGH_CASES = (
    ("light_ball", "PIKACHU", "LIGHTBALL", "SNORLAX", None, "BODYSLAM", 2.0),
    ("light_ball_raichu", "RAICHU", "LIGHTBALL", "SNORLAX", None, "BODYSLAM", 1.0),
    ("lagging_tail", "MAROWAK", "LAGGINGTAIL", "SNORLAX", None, "BODYSLAM", 1.0),
    ("thick_club", "MAROWAK", "THICKCLUB", "SNORLAX", None, "BODYSLAM", 2.0),
    ("soul_dew", "LATIAS", "SOULDEW", "SNORLAX", None, "PSYCHIC", 1.2),
    ("soul_dew_other_type", "LATIAS", "SOULDEW", "SNORLAX", None, "SLUDGEBOMB", 1.0),
    ("soul_dew_defense", "PIKACHU", None, "LATIAS", "SOULDEW", "SLUDGEBOMB", 1.0),
    ("deep_sea_scale", "PIKACHU", None, "CLAMPERL", "DEEPSEASCALE", "PSYCHIC", 0.5),
)
ITEM_ROUGH_MARGIN = 0.03
ITEM_TEXTS = {
    "SUPERPOTION": "60 PS",
    "HYPERPOTION": "120 PS",
    "SWEETHEART": "20 PS",
    "FRESHWATER": "30 PS",
    "SODAPOP": "50 PS",
    "LEMONADE": "70 PS",
    "ENERGYPOWDER": "60 PS",
    "ENERGYROOT": "120 PS",
    "RAGECANDYBAR": "todos los problemas de estado",
    "XATTACK": "Aumenta mucho el Ataque en",
    "XDEFEND": "Aumenta mucho la Defensa en",
    "XSPECIAL": "Aumenta mucho el Ataque Especial",
    "XSPDEF": "Aumenta mucho la Defensa Especial",
    "XSPEED": "Aumenta mucho la Velocidad",
    "XACCURACY": "Aumenta mucho la Precisión",
    "SHELLBELL": "recupera algunos PS",
    "FLOATSTONE": "reduce el peso del Pokémon que la lleve.",
    "IRONBALL": "Reduce la Velocidad. Los",
    "LIGHTBALL": "debe llevar Pikachu",
    "LAGGINGTAIL": "más lento de lo normal.",
    "THICKCLUB": "de Cubone y Marowak",
    "SOULDEW": "Psíquico y Dragón",
    "DEEPSEASCALE": "Sube la Defensa Especial",
    "CORAZAASALTO": None,
    "CLEARAMULET": None,
    "XATTACK3": None,
}

ITEMS_SOURCE = """
def scene.pbDisplay(msg)
  $z_check_log.push(msg.to_s)
  nil
end
stat = lambda { |name| getConst(PBStats, name.to_sym) }
hold = lambda { |made, index, name| made.battlers[index].item = name ? item.call(name.to_sym) : 0 }
fixed = lambda do |made, roll|
  made.instance_variable_set(:@z_check_fixed, roll)
  def made.pbRandom(x)
    [@z_check_fixed, x - 1].min
  end
  made
end
results["DAMAGE"] = {damage_cases}.map do |name, user, user_item, foe, foe_item, move|
  made = steady.call([user.to_sym, foe.to_sym, :SNORLAX, :SNORLAX], level)
  hold.call(made, 0, user_item)
  hold.call(made, 1, foe_item)
  made.battlers[0].attack = made.battlers[0].spatk = {attack}
  made.battlers[1].defense = made.battlers[1].spdef = {defense}
  [name, damage.call(made, 0, move.to_sym, 1)]
end
made = steady.call([:PIKACHU, :DITTO, :SNORLAX, :SNORLAX], level)
hold.call(made, 1, :METALPOWDER)
made.battlers[1].effects[PBEffects::Transform] = true
made.battlers[0].attack = {attack}
made.battlers[1].defense = {defense}
results["TRANSFORMED"] = damage.call(made, 0, :BODYSLAM, 1)
results["SPEED"] = {speed_cases}.map do |name, species|
  made = battle.call([species.to_sym, :SNORLAX, :SNORLAX, :SNORLAX], level)
  hold.call(made, 0, name)
  made.battlers[0].speed = {speed}
  [name, made.battlers[0].pbSpeed]
end
made = battle.call(snorlax, level)
before = made.battlers[0].weight
hold.call(made, 0, :FLOATSTONE)
results["WEIGHT"] = [before, made.battlers[0].weight]
made = battle.call([:SNORLAX, :CHARIZARD, :SNORLAX, :SNORLAX], level)
ground = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, :EARTHQUAKE)))
modifier = lambda do |type|
  kind = getConst(PBTypes, type)
  [ground.pbTypeModifier(kind, made.battlers[0], made.battlers[1]), made.pbTypeModifier(kind, made.battlers[0], made.battlers[1])]
end
hold.call(made, 1, :IRONBALL)
results["GROUND"] = [modifier.call(:GROUND), modifier.call(:ELECTRIC)]
made.battlers[1].effects[PBEffects::Ingrain] = true
results["GROUND"].push(modifier.call(:GROUND)[0])
made.battlers[1].effects[PBEffects::Ingrain] = false
made.battlers[1].effects[PBEffects::Roost] = true
results["GROUND"].push(modifier.call(:GROUND)[0])
results["SHELLBELL"] = [:BODYSLAM, :TACKLE].map do |move|
  made = steady.call([:SNORLAX, :BLISSEY, :SNORLAX, :SNORLAX], [50, 100, 50, 50])
  hold.call(made, 0, :SHELLBELL)
  made.battlers[0].hp = 1
  use.call(made, 0, move, 1)
  [lost.call(made, 1), made.battlers[0].hp - 1, $z_check_log.select { |line| line.include?("Cascabel") }.size]
end
results["SPREAD_BELL"] = [:EARTHQUAKE, :ROCKSLIDE].map do |move|
  made = steady.call([:SNORLAX, :BLISSEY, :SNORLAX, :SNORLAX], [50, 100, 50, 50])
  hold.call(made, 0, :SHELLBELL)
  made.battlers[0].hp = 1
  use.call(made, 0, move, 1)
  [move.to_s, [1, 2, 3].map { |index| lost.call(made, index) }, made.battlers[0].hp - 1]
end
results["FOCUSBAND"] = [[5, 0], [5, 1], [nil, 0], [nil, 1]].map do |hp, roll|
  made = fixed.call(battle.call([:MACHAMP, :PICHU, :SNORLAX, :SNORLAX], [100, 5, 50, 50]), roll)
  hold.call(made, 1, :FOCUSBAND)
  made.battlers[1].hp = hp if hp
  use.call(made, 0, :TACKLE, 1)
  [hp, roll, made.battlers[1].hp, $z_check_log.any? { |line| line.include?("Cinta Focus") }]
end
results["ACCURACY"] = {accuracies}.map do |name, move|
  [name, nil].map do |held|
    made = battle.call(snorlax, level)
    hold.call(made, 1, held)
    chosen = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move.to_sym)))
    (0...100).select { |roll| fixed.call(made, roll); chosen.pbAccuracyCheck(made.battlers[0], made.battlers[1]) }.size
  end
end
eaten = lambda do |name, numerator, denominator, setup|
  made = fixed.call(battle.call([:BLISSEY, :SNORLAX, :SNORLAX, :SNORLAX], [100, 50, 50, 50]), 1)
  holder = made.battlers[0]
  holder.pokemon.setNature(0)
  hold.call(made, 0, name)
  case setup
  when "gluttony" then holder.ability = ability.call(:GLUTTONY)
  when "healblock" then holder.effects[PBEffects::HealBlock] = 5
  when "unnerve" then made.battlers[1].ability = ability.call(:UNNERVE)
  when "nature" then holder.pokemon.setNature(5)
  end
  holder.hp = holder.totalhp * numerator / denominator
  before = holder.hp
  holder.pbBerryCureCheck
  [name.to_s, setup, holder.totalhp, before, holder.hp - before, holder.item == 0, holder.effects[PBEffects::Confusion] > 0]
end
results["FLAVORED"] = {flavored}.map { |name| [eaten.call(name, 1, 4, nil), eaten.call(name, 2, 5, nil), eaten.call(name, 2, 5, "gluttony")] }
results["NATURE"] = [eaten.call(:FIGYBERRY, 1, 4, "nature"), eaten.call(:WIKIBERRY, 1, 4, "nature")]
results["HEALING"] = [[:ORANBERRY, nil], [:SITRUSBERRY, nil], [:BERRYJUICE, nil], [:SITRUSBERRY, "healblock"], [:BERRYJUICE, "healblock"],
                      [:FIGYBERRY, "healblock"], [:SITRUSBERRY, "unnerve"]].map { |name, setup| eaten.call(name, 1, 5, setup) }
made = steady.call([:SNORLAX, :SNORLAX, :SNORLAX, :SNORLAX], level)
hold.call(made, 1, :SITRUSBERRY)
made.battlers[1].hp = made.battlers[1].totalhp / 2 + 5
use.call(made, 0, :TACKLE, 1)
results["AFTER_HIT"] = [made.battlers[1].item == 0, $z_check_log.any? { |line| line.include?("Zidra") }]
results["ROUND_HEALING"] = [[:LEFTOVERS, :SNORLAX], [:BLACKSLUDGE, :GENGAR], [:BLACKSLUDGE, :SNORLAX]].map do |name, species|
  made = steady.call([:SNORLAX, species, :SNORLAX, :SNORLAX], level)
  hold.call(made, 1, name)
  foe = made.battlers[1]
  foe.hp = foe.totalhp / 2
  before = foe.hp
  4.times { foe.pbBerryCureCheck }
  use.call(made, 0, :WATERGUN, 1)
  after = foe.hp
  hit = foe.damagestate.hplost
  made.pbEndOfRoundPhase
  [name.to_s, species.to_s, foe.totalhp, before - hit - after, foe.hp - after]
end
results["HIT_BERRIES"] = [[:JABOCABERRY, :TACKLE], [:ROWAPBERRY, :WATERGUN], [:ENIGMABERRY, :BRICKBREAK]].map do |name, move|
  [name.to_s].concat([false, true].map do |unnerved|
    made = steady.call([:PIKACHU, :SNORLAX, :SNORLAX, :SNORLAX], level)
    made.battlers[0].ability = ability.call(:UNNERVE) if unnerved
    hold.call(made, 1, name)
    use.call(made, 0, move, 1)
    made.battlers[1].item == 0
  end)
end
results["BERSERK"] = [:BERSERK, nil].map do |name|
  made = steady.call([:MACHAMP, :SNORLAX, :SNORLAX, :SNORLAX], level)
  foe = made.battlers[1]
  foe.ability = ability.call(name) if name
  hold.call(made, 1, :SITRUSBERRY)
  foe.hp = foe.totalhp / 2 + 5
  use.call(made, 0, :DOUBLEHIT, 1)
  lines = $z_check_log.map { |line| line.include?("Zidra") ? "berry" : (line.include?("veces") ? "count" : nil) }.compact
  [foe.item == 0, foe.stages[PBStats::SPATK], lines]
end
made = steady.call(snorlax, level)
hold.call(made, 1, :SITRUSBERRY)
made.battlers[1].hp = made.battlers[1].totalhp / 2
made.pbEndOfRoundPhase
results["ROUND_END"] = made.battlers[1].item == 0
results["WEAKENING"] = [nil, "held", "substitute", "unnerve"].map do |setup|
  made = steady.call([:PIKACHU, :SNORLAX, :SNORLAX, :SNORLAX], level)
  hold.call(made, 1, setup && :CHILANBERRY)
  made.battlers[1].effects[PBEffects::Substitute] = 50 if setup == "substitute"
  made.battlers[0].ability = ability.call(:UNNERVE) if setup == "unnerve"
  made.battlers[0].attack = {attack}
  made.battlers[1].defense = {defense}
  damage.call(made, 0, :BODYSLAM, 1)
end
results["GEM"] = [nil, :NORMALGEM].map do |held|
  made = steady.call([:MACHAMP, :BLISSEY, :SNORLAX, :SNORLAX], [50, 100, 50, 50])
  hold.call(made, 0, held)
  made.battlers[0].attack = {attack}
  made.battlers[1].defense = {defense}
  use.call(made, 0, :DOUBLEHIT, 1)
  first = lost.call(made, 1)
  made.instance_variable_set(:@turncount, made.turncount + 1)
  made.battlers[1].hp = made.battlers[1].totalhp
  use.call(made, 0, :DOUBLEHIT, 1)
  [first, lost.call(made, 1), made.battlers[0].item]
end
made = steady.call(snorlax, level)
hold.call(made, 1, :AIRBALLOON)
made.battlers[1].effects[PBEffects::Substitute] = 50
use.call(made, 0, :TACKLE, 1)
results["BALLOON"] = [made.battlers[1].item, made.battlers[1].hp == made.battlers[1].totalhp]
made = battle.call(snorlax, level)
hold.call(made, 0, :ASSAULTVEST)
[:MEFIRST, :GROWL, :TACKLE].each_with_index do |move, index|
  made.battlers[0].moves[index] = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move)))
end
results["VEST_CHOICE"] = [0, 1, 2].map { |index| !!made.pbCanChooseMove?(0, index, false) }
heroic = $game_switches[666]
$game_switches[666] = false
begin
  results["HEALS"] = {heals}.map do |name|
    id = item.call(name.to_sym)
    field = make.call(:BLISSEY, 100)
    field.hp = 1
    used = ItemHandlers::UseOnPokemon[id].call(id, field, scene)
    made = battle.call([:BLISSEY, :SNORLAX, :SNORLAX, :SNORLAX], [100, 50, 50, 50])
    made.battlers[0].hp = 1
    fought = ItemHandlers::BattleUseOnPokemon[id].call(id, made.battlers[0].pokemon, made.battlers[0], scene)
    [name, used, field.hp - 1, fought, made.battlers[0].hp - 1]
  end
  results["STATUS_HEALS"] = {status_heals}.map do |name|
    id = item.call(name.to_sym)
    field = make.call(:BLISSEY, 100)
    field.hp = 1
    field.status = PBStatuses::BURN
    used = ItemHandlers::UseOnPokemon[id].call(id, field, scene)
    made = battle.call(snorlax, level)
    made.battlers[0].hp = 1
    made.battlers[0].status = PBStatuses::PARALYSIS
    made.battlers[0].effects[PBEffects::Confusion] = 3
    fought = ItemHandlers::BattleUseOnPokemon[id].call(id, made.battlers[0].pokemon, made.battlers[0], scene)
    [name, used, field.status, field.hp, fought, made.battlers[0].status, made.battlers[0].effects[PBEffects::Confusion], made.battlers[0].hp]
  end
  $game_switches[666] = true
  made = battle.call(snorlax, level)
  made.battlers[0].hp = 1
  id = item.call(:SUPERPOTION)
  results["HEROIC"] = [!!ItemHandlers::BattleUseOnPokemon[id].call(id, made.battlers[0].pokemon, made.battlers[0], scene), made.battlers[0].hp]
ensure
  $game_switches[666] = heroic
end
trigger = lambda do |made, name|
  id = item.call(name.to_sym)
  !!ItemHandlers::BattleUseOnBattler[id].call(id, made.battlers[0], scene)
end
results["STAGED"] = {staged}.map do |name, raised|
  made = battle.call(snorlax, level)
  used = trigger.call(made, name)
  stages_after = made.battlers[0].stages[stat.call(raised)]
  made.battlers[0].stages[stat.call(raised)] = 6
  [name, used, stages_after, trigger.call(made, name)]
end
made = battle.call(snorlax, level)
results["DIREHIT"] = [trigger.call(made, :DIREHIT), made.battlers[0].effects[PBEffects::FocusEnergy], trigger.call(made, :DIREHIT)]
made = battle.call(snorlax, level)
results["GUARDSPEC"] = [trigger.call(made, :GUARDSPEC), made.battlers[0].pbOwnSide.effects[PBEffects::Mist], trigger.call(made, :GUARDSPEC)]
made = battle.call(snorlax, level)
made.battlers[0].effects[PBEffects::Attract] = 1
made.battlers[0].effects[PBEffects::Confusion] = 3
results["FLUTES"] = [ItemHandlers.hasBattleUseOnBattler(item.call(:REDFLUTE)), ItemHandlers.hasBattleUseOnBattler(item.call(:YELLOWFLUTE)),
                     trigger.call(made, :REDFLUTE), trigger.call(made, :YELLOWFLUTE),
                     made.battlers[0].effects[PBEffects::Attract], made.battlers[0].effects[PBEffects::Confusion],
                     trigger.call(made, :REDFLUTE), trigger.call(made, :YELLOWFLUTE)]
trainer = lambda do |name|
  made = battle.call([:SNORLAX, :BLISSEY, :SNORLAX, :SNORLAX], [50, 100, 50, 50])
  made.internalbattle = true
  made.items = [item.call(name.to_sym)]
  made.battlers[1].hp = 1
  made.pbEnemyUseItem(item.call(name.to_sym), made.battlers[1])
  made
end
results["TRAINER_HEALS"] = {trainer_heals}.map { |name| [name, trainer.call(name).battlers[1].hp - 1] }
results["TRAINER_STAGED"] = {trainer_staged}.map { |name, raised| [name, trainer.call(name).battlers[1].stages[stat.call(raised)]] }
results["ROUGH"] = {rough_cases}.map do |name, user, user_item, foe, foe_item, move|
  made = steady.call([user.to_sym, foe.to_sym, :SNORLAX, :SNORLAX], [100, 50, 50, 50])
  read = [true, false].map do |held|
    hold.call(made, 0, held ? user_item : nil)
    hold.call(made, 1, held ? foe_item : nil)
    chosen = PokeBattle_Move.pbFromPBMove(made, PBMove.new(getConst(PBMoves, move.to_sym)))
    made.pbRoughDamage(chosen, made.battlers[0], made.battlers[1], 100, 90)
  end
  [name].concat(read)
end
shipped = readItemList("Data/items.dat")
results["TEXTS"] = {texts}.map do |name|
  id = item.call(name.to_sym)
  data = $ItemData[id]
  kept = [ITEMPOCKET, ITEMPRICE, ITEMUSE, ITEMBATTLEUSE, ITEMTYPE].all? { |field| data[field] == shipped[id][field] }
  [name, pbGetMessage(MessageTypes::ItemDescriptions, id), shipped[id][ITEMDESC], kept, pbIsKeyItem?(id)]
end
results
"""


def item_damage(
    name: str, power: int, attack: int | None, defense: int | None, base: int | None
) -> int:
    dealt = stat_damage(
        power if base is None else modified(power, base),
        ITEM_STATS[0] if attack is None else modified(ITEM_STATS[0], attack),
        ITEM_STATS[1] if defense is None else modified(ITEM_STATS[1], defense),
    )
    return modified(dealt, ITEM_STAB) if name in ITEM_STAB_CASES else dealt


def check_items_held(result: CheckResult, read: dict[str, Any]) -> None:
    for (name, dealt), case in zip(read["DAMAGE"], ITEM_DAMAGE_CASES, strict=True):
        _, user, own, foe, held, move, power, attack, defense, base = case
        wanted = item_damage(name, power, attack, defense, base)
        plain = item_damage(name, power, None, None, None)
        result.expect(
            dealt == wanted,
            f"{name}: {user} with {own} dealt {dealt} with {move} to {foe} with {held}, "
            f"expected {wanted} ({plain} with no item)",
        )
    plain = item_damage("", 85, None, None, None)
    result.expect(
        read["TRANSFORMED"] == plain,
        f"metal_powder_transformed: dealt {read['TRANSFORMED']}, expected {plain}",
    )
    for (name, speed), (_, species, modifier) in zip(read["SPEED"], ITEM_SPEED_CASES, strict=True):
        wanted = ITEM_SPEED if modifier is None else modified(ITEM_SPEED, modifier)
        result.expect(
            speed == wanted, f"speed {name}: {species}'s {ITEM_SPEED} is {speed}, expected {wanted}"
        )
    before, after = read["WEIGHT"]
    result.expect(after * 2 == before, f"Float Stone: weight {before} to {after}, expected half")
    grounded, electric, rooted, roosting = read["GROUND"]
    result.expect(
        grounded == [8, 8] and electric == [16, 16] and rooted == roosting == 16,
        f"Iron Ball on Charizard: Ground {grounded}, Electric {electric}, Ground while rooted {rooted} "
        f"and roosting {roosting} (damage and AI, in eighths); expected [8, 8], [16, 16], 16 and 16",
    )
    for dealt, gained, messages in read["SHELLBELL"]:
        result.expect(
            gained == max(dealt // 8, 1) != dealt // 5 and messages == 1,
            f"Shell Bell: dealt {dealt}, healed {gained} with {messages} message, "
            f"expected {max(dealt // 8, 1)} (a fifth is {dealt // 5})",
        )
    for move, dealt, gained in read["SPREAD_BELL"]:
        result.expect(
            gained == sum(dealt) // 8 and sum(1 for loss in dealt if loss) > 1,
            f"Shell Bell: {move} dealt {dealt}, healed {gained}, expected {sum(dealt) // 8}",
        )
    for hp, roll, left, told in read["FOCUSBAND"]:
        held = roll == 0
        result.expect(
            left == int(held) and told == held,
            f"Focus Band at {'full' if hp is None else hp} HP, roll {roll} of 10: left at {left} HP, "
            f"message {told}; expected {int(held)}",
        )
    for (name, move, accuracy), (held, plain) in zip(
        ITEM_ACCURACIES, read["ACCURACY"], strict=True
    ):
        wanted = modified(accuracy, ITEM_EVASIVE)
        result.expect(
            held == wanted and plain == accuracy,
            f"{name}: {move} hits on {held} of 100 rolls, expected {wanted} ({plain} without it)",
        )


def check_items_berries(result: CheckResult, read: dict[str, Any]) -> None:
    for low, half, gluttony in read["FLAVORED"]:
        eaten, starved = low[2] // 2, gluttony[2] // 2
        result.expect(
            low[4:] == [eaten, True, False]
            and half[4:6] == [0, False]
            and gluttony[4:6] == [starved, True],
            f"{low[0]}: at {low[3]} of {low[2]} HP healed {low[4]}, at {half[3]} of {half[2]} {half[4]}, "
            f"at {gluttony[3]} of {gluttony[2]} with Gluttony {gluttony[4]}; expected {eaten}, 0 and {starved}",
        )
    disliked, liked = read["NATURE"]
    result.expect(
        disliked[6] and not liked[6],
        f"a Bold holder confused by the Figy Berry {disliked[6]}, by the Wiki Berry {liked[6]}; expected True, False",
    )
    wanted = {"ORANBERRY": 10, "BERRYJUICE": 20}
    for name, setup, total, before, gained, gone, _ in read["HEALING"]:
        amount = 0 if setup else wanted.get(name, total // 4)
        result.expect(
            gained == amount and gone == (not setup),
            f"{name} at {before} of {total} HP{f' under {setup}' if setup else ''}: healed {gained}, "
            f"eaten {gone}; expected {amount}",
        )
    result.expect(
        read["AFTER_HIT"] == [True, True],
        f"Sitrus Berry eaten right after the hit: {read['AFTER_HIT']}",
    )
    for name, species, total, between, ticked in read["ROUND_HEALING"]:
        wanted = -(total // 8) if (name, species) == ("BLACKSLUDGE", "SNORLAX") else total // 16
        result.expect(
            between == 0 and ticked == wanted,
            f"{name} on {species}: {between} HP apart from the hit before the round ends, {ticked} when it "
            f"ends; expected 0 and {wanted}",
        )
    for name, plain, unnerved in read["HIT_BERRIES"]:
        result.expect(
            plain and not unnerved,
            f"{name} eaten when hit {plain}, against Unnerve {unnerved}; expected True, False",
        )
    result.see(f"a Sitrus Berry in a two-hit move, with Berserk and without: {read['BERSERK']}")
    result.expect(
        all(eaten for eaten, *_ in read["BERSERK"]) and read["BERSERK"][0][1] == 1,
        "the Berserk holder rose once and ate its berry",
    )
    result.expect(
        read["ROUND_END"] is True, f"Sitrus Berry eaten as the round ends: {read['ROUND_END']}"
    )
    plain, held, substitute, unnerve = read["WEAKENING"]
    result.expect(
        held == modified(plain, 2048) and substitute == unnerve == plain,
        f"Chilan Berry: {plain} without it, {held} with it, {substitute} behind a Substitute, {unnerve} "
        f"against Unnerve; expected {modified(plain, 2048)}, {plain} and {plain}",
    )
    plain, boosted = (2 * stat_damage(power, *ITEM_STATS) for power in (35, modified(35, ITEM_GEM)))
    result.expect(
        read["GEM"] == [[plain, plain, 0], [boosted, plain, 0]],
        f"Normal Gem on Double Hit, then again next turn: {read['GEM']}; expected {plain} and {plain} "
        f"without it, {boosted} and {plain} with it",
    )
    result.expect(
        read["BALLOON"] == [0, True],
        f"Air Balloon popped by a hit on its holder's Substitute: {read['BALLOON']}",
    )
    result.expect(
        read["VEST_CHOICE"] == [True, False, True],
        f"Assault Vest lets Me First, Growl and Tackle be chosen: {read['VEST_CHOICE']}; expected True, False, True",
    )


def check_items_used(result: CheckResult, read: dict[str, Any]) -> None:
    for name, used, healed, fought, recovered in read["HEALS"]:
        wanted = ITEM_FIELD_HEALS[name]
        result.expect(
            [used, healed, fought, recovered] == [True, wanted, True, wanted],
            f"{name}: healed {healed} from the bag and {recovered} in battle, expected {wanted}",
        )
    for name, *state in read["STATUS_HEALS"]:
        result.expect(
            state == [True, 0, 1, True, 0, 0, 1],
            f"{name}: used, status and HP from the bag, then used, status, confusion and HP in battle: "
            f"{state}; expected [True, 0, 1, True, 0, 0, 1]",
        )
    result.expect(
        read["HEROIC"] == [False, 1],
        f"a Super Potion in Heroic mode: {read['HEROIC']}, expected refused",
    )
    for (name, used, stages, again), (_, raised, wanted) in zip(
        read["STAGED"], ITEM_STAGED, strict=True
    ):
        result.expect(
            used and stages == wanted and not again,
            f"{name}: {raised} {stages:+d}, used again at the top {again}; expected {wanted:+d}, False",
        )
    result.expect(
        read["DIREHIT"] == [True, 2, False],
        f"Dire Hit: {read['DIREHIT']}, expected two stages and no second use",
    )
    result.expect(
        read["GUARDSPEC"] == [True, 5, False],
        f"Guard Spec.: {read['GUARDSPEC']}, expected five turns, once",
    )
    result.expect(
        read["FLUTES"] == [True, True, True, True, -1, 0, False, False],
        f"Red and Yellow Flute: {read['FLUTES']}, expected usable, infatuation and confusion gone, then refused",
    )
    for name, healed in read["TRAINER_HEALS"]:
        wanted = ITEM_TRAINER_HEALS[name]
        result.expect(healed == wanted, f"a trainer's {name} healed {healed}, expected {wanted}")
    for name, stages in read["TRAINER_STAGED"]:
        result.expect(stages == 2, f"a trainer's {name} raised {stages} stages, expected 2")


def check_items(session: Session, result: CheckResult) -> None:
    count = len(log_lines(session, ITEMS_LINE))
    result.expect(count == 1, f"{count} '{ITEMS_LINE}' log lines")
    if eval_json(session, "!!$PokemonGlobal") is not True:
        raise CheckError("no game is loaded")
    source = (
        (ABILITIES_PRELUDE + ITEMS_SOURCE)
        .replace("{damage_cases}", flag_cases(case[:6] for case in ITEM_DAMAGE_CASES))
        .replace("{attack}", str(ITEM_STATS[0]))
        .replace("{defense}", str(ITEM_STATS[1]))
        .replace("{speed_cases}", flag_cases(case[:2] for case in ITEM_SPEED_CASES))
        .replace("{speed}", str(ITEM_SPEED))
        .replace("{accuracies}", flag_cases(case[:2] for case in ITEM_ACCURACIES))
        .replace("{flavored}", ruby_names(ITEM_FLAVORED))
        .replace("{heals}", ruby_names(ITEM_FIELD_HEALS))
        .replace("{status_heals}", ruby_names(ITEM_STATUS_HEALS))
        .replace("{staged}", flag_cases(case[:2] for case in ITEM_STAGED))
        .replace("{trainer_heals}", ruby_names(ITEM_TRAINER_HEALS))
        .replace("{trainer_staged}", flag_cases(case[:2] for case in ITEM_STAGED if case[2] == 2))
        .replace("{rough_cases}", flag_cases(case[:6] for case in ITEM_ROUGH_CASES))
        .replace("{texts}", ruby_names(ITEM_TEXTS))
    )
    read = eval_json(session, source)
    check_items_held(result, read)
    check_items_berries(result, read)
    check_items_used(result, read)
    for (name, held, plain), case in zip(read["ROUGH"], ITEM_ROUGH_CASES, strict=True):
        ratio = held / plain
        result.expect(
            abs(ratio - case[6]) <= ITEM_ROUGH_MARGIN * case[6],
            f"the AI's estimate, {name}: {held} against {plain}, x{ratio:.2f}, expected x{case[6]}",
        )
    for name, text, shipped, kept, key in read["TEXTS"]:
        wanted = ITEM_TEXTS[name]
        result.expect(
            kept and not key and (text == shipped if wanted is None else wanted in text),
            f"{name}: pocket, price, uses and type as shipped {kept}, key item {key}, text '{text}'",
        )


NUZLOCKE_SOURCE = """
$z_check_said = []
r = {}
scene = Object.new
def scene.pbDisplay(msg)
  $z_check_said.push(msg.to_s)
end
def scene.pbRefresh
end
item = lambda { |name| getConst(PBItems, name) }
item_name = lambda { |id| id.is_a?(Integer) ? getConstantName(PBItems, id) : id.to_s }
paused = $PokemonGlobal.pause_random_species
make = lambda do |species, level|
  pause_random_species
  begin
    PokeBattle_Pokemon.new(getConst(PBSpecies, species), level)
  ensure
    paused ? pause_random_species : resume_random_species
  end
end
kernel = class << Kernel; self; end
revives = {revives}.map { |name| item.call(name) }
is_revive = lambda { |id| revives.include?(id.is_a?(Integer) ? id : getID(PBItems, id)) }
r["ids"] = revives
r["excluded"] = revives.map { |id| RandomizedChallenge.excluded_item?(id) }
r["z_excluded"] = revives.map { |id| RandomizedChallenge.z_random_excluded_item?(id) }
drawn = Array.new({draws}) { RandomizedChallenge.random_item }
held = Array.new({held}) { RandomizedChallenge.held_item }
r["drawn"] = [drawn.size, drawn.select { |id| is_revive.call(id) }.size]
r["held"] = [held.size, held.select { |id| is_revive.call(id) }.size]
r["balls"] = revives.map do |id|
  given = Array.new({balls}) { RandomizedChallenge.determine_random_item(id) }
  [given.size, given.select { |got| is_revive.call(got) }.size]
end
r["mining"] = MiningGameScene::ITEMS.map { |entry| entry[0].to_s }.select { |name| {revives}.include?(name) }
r["crafting"] = ItemCraft_Screen.new(nil, [[:REVIVALHERB, [:MUSGOAROMATICO, 1]], [:POKEBALLCASERA, [:GUIJARRO, 1]]]).instance_variable_get(:@stock).map { |entry| entry[0].to_s }
marted = nil
Object.send(:alias_method, :z_check_pokemon_mart, :z_nuzlocke_pokemon_mart)
Object.send(:define_method, :z_nuzlocke_pokemon_mart) { |stock, *rest| marted = stock.map { |id| item_name.call(id) } }
begin
  send(:pbPokemonMart, {mart}.map { |name| name.to_sym })
ensure
  Object.send(:alias_method, :z_nuzlocke_pokemon_mart, :z_check_pokemon_mart)
  Object.send(:private, :z_nuzlocke_pokemon_mart)
end
r["mart"] = marted
received = []
kernel.send(:alias_method, :z_check_receive_item, :z_nuzlocke_receive_item)
kernel.send(:define_method, :z_nuzlocke_receive_item) { |id, *rest| received.push(item_name.call(id)); true }
begin
  [:REVIVE, :MAXREVIVE, :POTION].each { |name| Kernel.pbReceiveItem(name) }
ensure
  kernel.send(:alias_method, :z_nuzlocke_receive_item, :z_check_receive_item)
end
r["received"] = received
picker = make.call(:MEOWTH, 50)
picker.instance_variable_set(:@z_check_ability, getConst(PBAbilities, :PICKUP))
def picker.ability
  @z_check_ability
end
r["pickup"] = [:pbPickup, :z_nuzlocke_pickup].map do |method|
  got = []
  {pickups}.times do
    picker.setItem(0)
    Kernel.send(method, picker)
    got.push(picker.item) if picker.item != 0
  end
  [got.size, got.select { |id| is_revive.call(id) }.size]
end
party_before = $Trainer.party
members_before = party_before.dup
party = []
deaths_before = $PokemonGlobal.z_deaths
prison_before = $PokemonGlobal.z_prison
credits_before = $PokemonGlobal.z_credits
v172 = $game_variables[172]
dead = make.call(:PIKACHU, 20)
prisoner = make.call(:BULBASAUR, 20)
fighter = make.call(:CHARMANDER, 20)
foe = make.call(:RATTATA, 20)
added = [dead, prisoner, fighter]
r["party_before"] = party_before.size
begin
  $Trainer.party = party
  $PokemonGlobal.z_credits = false
  added.each { |mon| party.push(mon) }
  $PokemonGlobal.z_prison = false
  base = ZNuzlocke.deaths
  steps = []
  state = lambda { |label, mon| steps.push([label, mon.z_dead == true, ZNuzlocke.deaths - base, mon.hp]) }
  foe.hp = 0
  state.call("a Pokémon outside the party fainted", foe)
  dead.hp = 0
  state.call("fainted", dead)
  dead.hp = 0
  state.call("fainted again", dead)
  dead.hp = dead.totalhp
  state.call("HP set to full", dead)
  dead.healHP
  state.call("healHP", dead)
  dead.heal
  state.call("heal", dead)
  pbHealAll
  state.call("pbHealAll", dead)
  dead.level = dead.level + 5
  dead.calcStats
  state.call("five levels and calcStats", dead)
  r["steps"] = steps
  r["field"] = {field}.map do |name|
    $z_check_said = []
    used = ItemHandlers.triggerUseOnPokemon(item.call(name), dead, scene)
    said = $z_check_said.dup
    handler = begin
      ItemHandlers::UseOnPokemon.trigger(item.call(name), dead, scene)
    rescue Exception => error
      error.message
    end
    [name, used, said, handler, dead.hp]
  end
  r["battle"] = {battle}.map do |name|
    $z_check_said = []
    used = ItemHandlers.triggerBattleUseOnPokemon(item.call(name), dead, nil, scene)
    said = $z_check_said.dup
    handler = begin
      ItemHandlers::BattleUseOnPokemon.trigger(item.call(name), dead, nil, scene)
    rescue Exception => error
      error.message
    end
    [name, used, said, handler, dead.hp]
  end
  kernel.send(:alias_method, :z_check_message, :pbMessage)
  kernel.send(:define_method, :pbMessage) { |message, *rest| $z_check_said.push(message.to_s); 0 }
  begin
    $z_check_said = []
    if ZNuzlocke.revivable_in_party?
      r["sacred_ash"] = nil
    else
      r["sacred_ash"] = [ItemHandlers.triggerUseFromBag(item.call(:SACREDASH)), $z_check_said.dup, dead.hp]
    end
  ensure
    kernel.send(:alias_method, :pbMessage, :z_check_message)
  end
  $PokemonGlobal.z_prison = true
  prisoner.hp = 0
  jailed = [prisoner.z_dead == true, ZNuzlocke.deaths - base]
  prisoner.heal
  jailed.push(prisoner.hp == prisoner.totalhp)
  prisoner.hp = 0
  $z_check_said = []
  jailed.push(ItemHandlers.triggerUseOnPokemon(item.call(:REVIVE), prisoner, scene), prisoner.hp)
  $PokemonGlobal.z_prison = false
  r["prison_faint"] = jailed
  bscene = PokeBattle_DebugSceneNoGraphics.new
  [:pbDisplayMessage, :pbDisplayPausedMessage, :pbHPChanged, :pbDamageAnimation, :pbAnimation, :pbCommonAnimation, :pbFainted, :pbRefresh].each do |quiet|
    bscene.instance_eval { (class << self; self; end).send(:define_method, quiet) { |*args| nil } }
  end
  opponent = make.call(:RATTATA, 20)
  made = PokeBattle_Battle.new(bscene, [fighter], [opponent], PokeBattle_Trainer.new("A", 1), PokeBattle_Trainer.new("B", 1))
  made.internalbattle = false
  bscene.pbStartBattle(made)
  made.battlers[0].pbInitialize(fighter, 0, false)
  made.battlers[1].pbInitialize(opponent, 0, false)
  at = ZNuzlocke.deaths
  made.battlers[1].pbReduceHP(made.battlers[1].hp)
  foe_fainted = [opponent.hp, opponent.z_dead == true, ZNuzlocke.deaths - at]
  made.battlers[0].pbReduceHP(made.battlers[0].hp)
  r["battle_faint"] = foe_fainted + [fighter.hp, fighter.z_dead == true, ZNuzlocke.deaths - at]
  r["changer"] = nil
  if v172 == 0
    map = $game_map
    rows = []
    begin
      {prison_maps}.each do |map_id|
        map.instance_variable_set(:@z_check_map_id, map_id)
        def map.map_id
          @z_check_map_id
        end
        size = $Trainer.party.size
        send(:pbPartyChanger)
        taken = [$Trainer.party.size, $PokemonGlobal.z_prison == true]
        send(:pbPartyChanger)
        rows.push([map_id, size] + taken + [$Trainer.party.size, $PokemonGlobal.z_prison == true, $game_variables[172]])
      end
    ensure
      class << map
        remove_method :map_id
      end
      map.instance_variable_set(:@z_check_map_id, nil)
    end
    r["changer"] = rows
  end
  r["deaths"] = ZNuzlocke.deaths - base
  saved = pbSave
  objects = []
  File.open(RTP.getSaveFileName("Game.rxdata"), "rb") { |io| objects << Marshal.load(io) until io.eof? }
  trainer = objects.find { |o| o.is_a?(PokeBattle_Trainer) }
  global = objects.find { |o| o.is_a?(PokemonGlobalMetadata) }
  r["saved"] = [saved, global && global.z_deaths, trainer && trainer.party.map { |mon| [mon.hp, mon.z_dead == true] }[-3, 3]]
  spare = make.call(:SQUIRTLE, 20)
  box = (0...$PokemonStorage.maxBoxes).find { |b| $PokemonStorage.pbFirstFreePos(b) >= 0 }
  slot = $PokemonStorage.pbFirstFreePos(box)
  opened = []
  saved_party = $Trainer.party
  $PokemonStorage[box, slot] = spare
  PokemonStorageScreen.send(:alias_method, :z_check_start_screen, :pbStartScreen)
  PokemonStorageScreen.send(:define_method, :pbStartScreen) do |command|
    opened.push(command)
    $Trainer.party.push(make.call(:SQUIRTLE, 20)) if opened.size == 2
  end
  Object.send(:alias_method, :z_check_fade_out_in, :pbFadeOutIn)
  Object.send(:define_method, :pbFadeOutIn) { |*args, &block| block.call }
  kernel.send(:alias_method, :z_check_message, :pbMessage)
  kernel.send(:define_method, :pbMessage) { |message, *rest| $z_check_said.push(message.to_s); 0 }
  begin
    wipes = []
    [true, false].each do |jailed|
      $PokemonGlobal.z_prison = jailed
      $Trainer.party = [dead]
      opened.clear
      $z_check_said = []
      idle = ZNuzlocke.map_idle?
      living = ZNuzlocke.living_in_storage
      ZNuzlocke.after_wipe
      wipes.push([jailed, idle, living, opened.dup, $z_check_said.dup, $Trainer.party.map { |mon| mon.hp > 0 }])
    end
    r["wipe"] = wipes
    wiped_before = $PokemonGlobal.z_wiped_out
    due_before = ZAutosave.due.include?(ZAutosave::WIPE)
    calls = []
    ZNuzlocke::HELD_BATTLES.each do |name, inner, refused|
      Object.send(:alias_method, "z_check_#{inner}".to_sym, inner)
      Object.send(:define_method, inner) { |*args| calls.push(name.to_s); "fought" }
    end
    storage = class << ZNuzlocke; self; end
    storage.send(:alias_method, :z_check_living_in_storage, :living_in_storage)
    storage.send(:define_method, :living_in_storage) { $z_check_living }
    battles = lambda do
      ZNuzlocke::HELD_BATTLES.map do |name, inner, refused|
        calls.clear
        [name.to_s, send(name, 1, 2), calls.dup]
      end
    end
    begin
      out = {}
      $Trainer.party = [dead]
      $PokemonGlobal.z_wiped_out = false
      ZNuzlocke.instance_variable_set(:@told, nil)
      ZAutosave.due.delete(ZAutosave::WIPE)
      $z_check_living = 0
      $PokemonGlobal.z_prison = true
      $z_check_said = []
      opened.clear
      ZNuzlocke.after_wipe
      out["prison"] = [ZNuzlocke.wiped_out?, $z_check_said.dup, opened.dup]
      $PokemonGlobal.z_prison = false
      ZNuzlocke.after_wipe
      out["wiped"] = [ZNuzlocke.map_idle?, ZNuzlocke.wiped_out?, $z_check_said.dup, opened.dup, ZAutosave.due.include?(ZAutosave::WIPE)]
      $z_check_said = []
      ZNuzlocke.after_wipe
      out["again"] = [ZNuzlocke.wiped_out?, $z_check_said.dup]
      out["held"] = battles.call
      $Trainer.party = [dead, make.call(:SQUIRTLE, 20)]
      out["living"] = battles.call
      ZNuzlocke.after_wipe
      out["living_after"] = ZNuzlocke.wiped_out?
      $Trainer.party = [dead]
      $PokemonGlobal.z_wiped_out = true
      $z_check_living = 1
      $z_check_said = []
      opened.clear
      ZNuzlocke.after_wipe
      out["pc"] = [ZNuzlocke.wiped_out?, opened.dup, $z_check_said.dup, $Trainer.party.map { |mon| mon.hp > 0 }]
      r["total_wipe"] = out
    ensure
      ZNuzlocke::HELD_BATTLES.each do |name, inner, refused|
        Object.send(:alias_method, inner, "z_check_#{inner}".to_sym)
        Object.send(:private, inner)
      end
      storage.send(:alias_method, :living_in_storage, :z_check_living_in_storage)
      $PokemonGlobal.z_wiped_out = wiped_before
      ZNuzlocke.instance_variable_set(:@told, nil)
      ZAutosave.due.delete(ZAutosave::WIPE) unless due_before
    end
  ensure
    $Trainer.party = saved_party
    $PokemonStorage[box, slot] = nil
    PokemonStorageScreen.send(:alias_method, :pbStartScreen, :z_check_start_screen)
    Object.send(:alias_method, :pbFadeOutIn, :z_check_fade_out_in)
    Object.send(:private, :pbFadeOutIn)
    kernel.send(:alias_method, :pbMessage, :z_check_message)
  end
ensure
  $Trainer.party = party_before
  $PokemonGlobal.z_deaths = deaths_before
  $PokemonGlobal.z_prison = prison_before
  $PokemonGlobal.z_credits = credits_before
  $game_variables[172] = v172
end
r["party_after"] = $Trainer.party.size
r["party_same"] = $Trainer.party.equal?(party_before) && $Trainer.party == members_before && $PokemonGlobal.z_credits == credits_before
r["cleaned_save"] = pbSave
r
"""


def nuzlocke_source() -> str:
    replacements = {
        "{revives}": ruby_list(list(NUZLOCKE_REVIVES)),
        "{draws}": str(NUZLOCKE_RANDOM_DRAWS),
        "{held}": str(NUZLOCKE_HELD_DRAWS),
        "{balls}": str(NUZLOCKE_BALL_DRAWS),
        "{mart}": ruby_list(list(NUZLOCKE_MART)),
        "{pickups}": str(NUZLOCKE_PICKUPS),
        "{field}": ruby_list(list(NUZLOCKE_FIELD_REVIVES)),
        "{battle}": ruby_list(list(NUZLOCKE_BATTLE_REVIVES)),
        "{prison_maps}": repr(list(NUZLOCKE_PRISON_MAPS)),
    }
    source = NUZLOCKE_SOURCE
    for key, value in replacements.items():
        source = source.replace(key, value)
    return source


def check_nuzlocke_items(result: CheckResult, read: dict[str, Any]) -> None:
    missing = [name for name, id in zip(NUZLOCKE_REVIVES, read["ids"], strict=True) if id is None]
    result.expect(not missing, f"{len(NUZLOCKE_REVIVES)} revive items in game; missing {missing}")
    let_in = [
        n for n, out in zip(NUZLOCKE_REVIVES, read["excluded"], strict=True) if out is not True
    ]
    z_let_in = [n for n, out in zip(NUZLOCKE_REVIVES, read["z_excluded"], strict=True) if not out]
    result.expect(
        not let_in,
        f"{len(NUZLOCKE_REVIVES)} revive items kept out of the random item pool, "
        f"{len(z_let_in)} of them let in by Z's own list ({', '.join(z_let_in)})",
    )
    for label, (count, revives) in (
        ("random items", read["drawn"]),
        ("random held items", read["held"]),
    ):
        result.expect(revives == 0, f"{count} {label}, {revives} revive items")
    for name, (count, revives) in zip(NUZLOCKE_REVIVES, read["balls"], strict=True):
        result.expect(
            revives == 0, f"{count} item balls holding {name}: {revives} gave a revive item"
        )
    result.expect(not read["mining"], f"no revive item buried in the mining game: {read['mining']}")
    result.expect(
        read["crafting"] == ["POKEBALLCASERA"],
        f"crafting list of Hierba Revivir and Poké Ball Casera keeps {read['crafting']}",
    )
    result.expect(
        read["mart"] == ["POKEBALL"],
        f"a mart stocked with {', '.join(NUZLOCKE_MART)} sells {read['mart']}",
    )
    received = read["received"]
    result.expect(
        len(received) == 3
        and received[2] == "POTION"
        and not any(name in NUZLOCKE_REVIVES for name in received),
        f"pbReceiveItem of REVIVE, MAXREVIVE and POTION gives {received}",
    )
    (found, revives), (z_found, z_revives) = read["pickup"]
    result.expect(
        revives == 0 and z_revives > 0,
        f"Pickup at level 50, {NUZLOCKE_PICKUPS} tries: {found} items, {revives} revive items; "
        f"Z's own Pickup: {z_found} items, {z_revives} revive items",
    )


def check_nuzlocke_deaths(result: CheckResult, read: dict[str, Any]) -> None:
    expected_steps = {
        "a Pokémon outside the party fainted": (False, 0),
        "fainted": (True, 1),
    }
    for label, dead, deaths, hp in read["steps"]:
        wanted_dead, wanted_deaths = expected_steps.get(label, (True, 1))
        result.expect(
            dead == wanted_dead and deaths == wanted_deaths and hp == 0,
            f"{label}: dead {dead}, deaths +{deaths}, HP {hp}",
        )
    for kind, rows in (("field", read["field"]), ("battle", read["battle"])):
        for name, used, said, handler, hp in rows:
            result.expect(
                used is False and said == [NUZLOCKE_NO_EFFECT] and hp == 0,
                f"{name} in the {kind} on the dead: used {used}, said {said}; "
                f"Z's own handler answered {handler!r} and left HP {hp}",
            )
    ash = read["sacred_ash"]
    if ash is None:
        result.see(
            "Cenizas Sagradas from the bag not tried: a fainted Pokémon not dead is in the party"
        )
    else:
        used, said, hp = ash
        result.expect(
            used == 0 and said == [NUZLOCKE_NO_EFFECT] and hp == 0,
            f"SACREDASH from the bag: answered {used}, said {said}, HP {hp}",
        )
    dead, deaths, healed, revived, hp = read["prison_faint"]
    result.expect(
        not dead and deaths == 1 and healed and revived is True and hp > 0,
        f"a faint in the prison: dead {dead}, deaths +{deaths}, healed {healed}, "
        f"a Revivir used {revived}, HP {hp}",
    )
    foe_hp, foe_dead, foe_deaths, own_hp, own_dead, own_deaths = read["battle_faint"]
    result.expect(
        foe_hp == 0 and not foe_dead and foe_deaths == 0,
        f"a foe knocked out in battle: HP {foe_hp}, dead {foe_dead}, deaths +{foe_deaths}",
    )
    result.expect(
        own_hp == 0 and own_dead and own_deaths == 1,
        f"the player's Pokémon knocked out in battle: HP {own_hp}, dead {own_dead}, deaths +{own_deaths}",
    )
    result.expect(read["deaths"] == 2, f"{read['deaths']} deaths counted in all")
    saved, saved_deaths, saved_party = read["saved"]
    result.expect(
        saved is True and saved_party == [[0, True], [read["prison_faint"][4], False], [0, True]],
        f"pbSave answered {saved}; the saved party's three test Pokémon (HP, dead): {saved_party}, "
        f"deaths {saved_deaths}",
    )


def check_nuzlocke_prison(result: CheckResult, read: dict[str, Any]) -> None:
    rows = read["changer"]
    if rows is None:
        result.see("pbPartyChanger not tried: V172 holds a party")
        return
    (
        (start, size, taken, inside, back, after, v172),
        (end, size2, taken2, left, back2, after2, v172b),
    ) = rows
    result.expect(
        taken == 0 and back == size and inside and after,
        f"pbPartyChanger twice on map {start}: party {size} → {taken} → {back}, prison {inside}, {after}",
    )
    result.expect(
        taken2 == 0 and back2 == size2 and not left and not after2 and v172 == 0 and v172b == 0,
        f"pbPartyChanger twice on map {end}: party {size2} → {taken2} → {back2}, prison {left}, {after2}",
    )


def check_nuzlocke_wipe(result: CheckResult, read: dict[str, Any]) -> None:
    (jailed, _, _, jail_opened, jail_said, _), (_, idle, living, opened, said, party) = read["wipe"]
    result.expect(
        jailed and not jail_opened and not jail_said,
        f"a wiped party in the prison: storage opened {jail_opened}, said {jail_said}",
    )
    result.expect(
        idle and living > 0 and opened == [2, 2] and len(said) == 2 and party == [False, True],
        f"a wiped party with {living} living in the PC on an idle map ({idle}): storage opened in "
        f"Organise mode {len(opened)} times, until a living Pokémon was taken ({party}), "
        f"each after {said[:1]}",
    )


def check_nuzlocke_total_wipe(result: CheckResult, read: dict[str, Any], logged: list[str]) -> None:
    out = read["total_wipe"]
    wiped_out, said, opened = out["prison"]
    result.expect(
        not wiped_out and not said and not opened,
        f"party and PC wiped in the prison: held {wiped_out}, said {said}, storage opened {opened}",
    )
    idle, wiped_out, said, opened, due = out["wiped"]
    result.expect(
        idle and wiped_out and said == [NUZLOCKE_WIPED_OUT] and not opened and due,
        f"party and PC wiped on an idle map ({idle}): held {wiped_out}, said {said}, "
        f"storage opened {opened}, autosave due {due}",
    )
    wiped_out, said = out["again"]
    result.expect(
        wiped_out and not said, f"the next idle frame still held ({wiped_out}), said {said}"
    )
    for name, answered, called in out["held"]:
        refused = 2 if name == "customTrainerBattle" else False
        result.expect(
            answered == refused and not called,
            f"{name} while every Pokémon has fallen: answered {answered!r}, battle reached {called}",
        )
    for name, answered, called in out["living"]:
        result.expect(
            answered == "fought" and called == [name],
            f"{name} with a living Pokémon in the party: answered {answered!r}, battle reached {called}",
        )
    result.expect(
        out["living_after"] is False,
        f"a living Pokémon in the party lifts the hold: held {out['living_after']}",
    )
    wiped_out, opened, said, party = out["pc"]
    result.expect(
        not wiped_out and opened == [2, 2] and party == [False, True],
        f"a living Pokémon back in the PC lifts the hold ({wiped_out}) and opens storage {opened} "
        f"until one is taken ({party}), after {said[:1]}",
    )
    counts = [
        sum(1 for line in logged if NUZLOCKE_TOTAL_WIPE_LINE in line),
        sum(1 for line in logged if NUZLOCKE_HELD_LINE in line),
        sum(1 for line in logged if NUZLOCKE_LIVING_LINE in line),
    ]
    result.expect(
        counts == [1, len(out["held"]), 2],
        f"'{NUZLOCKE_TOTAL_WIPE_LINE}', '{NUZLOCKE_HELD_LINE}' and '{NUZLOCKE_LIVING_LINE}' "
        f"log lines: {counts}",
    )


def check_nuzlocke(session: Session, result: CheckResult) -> None:
    count = len(log_lines(session, NUZLOCKE_LINE))
    result.expect(count == 1, f"{count} '{NUZLOCKE_LINE}' log lines")
    if eval_json(session, "ZPackage.applied? && random_items_enabled?") is not True:
        raise CheckError("no game set up by the package with random items on is loaded")
    deaths_before = eval_json(session, "$PokemonGlobal.z_deaths")
    logged = len(log_lines(session, "package death "))
    wipe_logged = len(log_lines(session, "package "))
    read = eval_json(session, nuzlocke_source())
    check_nuzlocke_items(result, read)
    check_nuzlocke_deaths(result, read)
    check_nuzlocke_prison(result, read)
    check_nuzlocke_wipe(result, read)
    check_nuzlocke_total_wipe(result, read, log_lines(session, "package ")[wipe_logged:])
    deaths_after = eval_json(session, "$PokemonGlobal.z_deaths")
    result.expect(
        read["party_same"] and deaths_after == deaths_before,
        f"party {read['party_before']} → {read['party_after']} and deaths {deaths_before} → "
        f"{deaths_after} put back, and saved again ({read['cleaned_save']})",
    )
    lines = log_lines(session, "package death ")[logged:]
    named = [m.group(2) for line in lines if (m := NUZLOCKE_DEATH_LINE.search(line))]
    result.expect(named == ["PIKACHU", "CHARMANDER"], f"'package death' log lines name {named}")


CAPTURES_CALLS_SOURCE = """
calls = []
load_data("Data/MapInfos.rxdata").keys.sort.each do |map|
  data = load_data(sprintf("Data/Map%03d.rxdata", map))
  data.events.keys.sort.each do |event|
    data.events[event].pages.each_with_index do |page, index|
      off = false
      page.list.each do |command|
        params = command.parameters
        off = true if command.code == 121 && params[0] <= 409 && 409 <= params[1] && params[2] == 1
        script = command.code == 111 && params[0] == 12 ? params[1] : ([355, 655].include?(command.code) ? params[0] : nil)
        next unless script.is_a?(String) && script.include?("WildBattle(")
        calls.push([map, event, index, script, off])
      end
    end
  end
end
calls
"""

CAPTURES_SOURCE = """
r = {}
name = lambda { |species| species.is_a?(Integer) && species > 0 ? getConstantName(PBSpecies, species) : species.to_s }
r["legendaries"] = ZCaptures.legendaries.keys.map { |species| name.call(species) }
map = $game_map.map_id
r["map"] = map
$PokemonGlobal.z_encounters ||= {}
used_before = $PokemonGlobal.z_encounters.clone
wild_before = ($PokemonGlobal.z_draw_wild || {})[map]
wild_before = wild_before.clone if wild_before
owned_before = $Trainer.owned.clone
seen_before = $Trainer.seen.clone
balls_switch = $game_switches[215]
started_before = $PokemonGlobal.z_captures_started
ended_before = $PokemonGlobal.z_credits
party_before = $Trainer.party
members_before = party_before.dup
paused = $PokemonGlobal.pause_random_species
said = []
make = lambda do |species, level|
  pause_random_species
  begin
    PokeBattle_Pokemon.new(getConst(PBSpecies, species), level)
  ensure
    paused ? pause_random_species : resume_random_species
  end
end
family = lambda { |species| ZCaptures.family(getConst(PBSpecies, species)) }
bscene = PokeBattle_DebugSceneNoGraphics.new
[:pbDisplayMessage, :pbDisplayPausedMessage, :pbHPChanged, :pbDamageAnimation, :pbAnimation, :pbCommonAnimation, :pbFainted, :pbRefresh].each do |quiet|
  bscene.instance_eval { (class << self; self; end).send(:define_method, quiet) { |*args| nil } }
end
mine = make.call({mine}, 20)
battle_for = lambda do |foe, trainer|
  made = PokeBattle_Battle.new(bscene, [mine], [foe].flatten, $Trainer, trainer ? PokeBattle_Trainer.new("B", 1) : nil)
  made.internalbattle = true
  (class << made; self; end).send(:define_method, :pbDisplay) { |msg| said.push(msg.to_s) }
  made
end
decision = 0
caught = nil
kernel = class << Kernel; self; end
PokeBattle_Battle.send(:alias_method, :z_check_start_battle, :z_captures_start_battle)
PokeBattle_Battle.send(:define_method, :z_captures_start_battle) do |*args|
  if decision == 4
    $Trainer.setOwned(caught.species)
    BallHandlers.onCatch(getConst(PBItems, :POKEBALL), self, caught)
  end
  @decision = decision
end
Object.send(:alias_method, :z_check_interpreter_running, :pbMapInterpreterRunning?)
running = false
Object.send(:define_method, :pbMapInterpreterRunning?) { running }
kernel.send(:alias_method, :z_check_message, :pbMessage)
kernel.send(:define_method, :pbMessage) { |message, *rest| said.push(message.to_s); 0 }
Object.send(:alias_method, :z_check_enter_name, :z_nicknames_enter_pokemon_name)
Object.send(:define_method, :z_nicknames_enter_pokemon_name) { |*args| "Regalo" }
begin
  $Trainer.party = []
  $PokemonGlobal.z_credits = false
  $Trainer.owned = Array.new(owned_before.size, false)
  $game_switches[215] = false
  fight = lambda do |label, foe, trainer, ending, *others|
    $PokemonGlobal.z_encounters.delete(map)
    decision = ending
    caught = foe
    kind = ZCaptures.kind(foe)
    owned = $Trainer.owned.clone
    returned = battle_for.call(others + [foe], trainer).pbStartBattle(false)
    $Trainer.owned = owned
    [label, name.call(foe.species), kind, returned, $PokemonGlobal.z_encounters.has_key?(map), $PokemonGlobal.z_encounters[map] ? name.call($PokemonGlobal.z_encounters[map]) : nil]
  end
  generate = lambda do |species, in_event|
    running = in_event
    begin
      send(:pbGenerateWildPokemon, getConst(PBSpecies, species), 30)
    ensure
      running = false
    end
  end
  rows = []
  $PokemonGlobal.z_captures_started = false
  rows.push(fight.call("plain before the first Poké Ball, fled", make.call({plain}, 5), false, 3))
  $PokemonBag.pbStoreItem(:POKEBALL, 1)
  r["start"] = $PokemonGlobal.z_captures_started == true
  $PokemonBag.pbDeleteItem(getConst(PBItems, :POKEBALL), 1)
  shiny = make.call({plain}, 5)
  shiny.makeShiny
  rows.push(fight.call("shiny, fled", shiny, false, 3))
  family.call({owned}).each { |member| $Trainer.owned[member] = false }
  $Trainer.owned[family.call({owned}).last] = true
  rows.push(fight.call("duplicate, fled", make.call({owned}, 5), false, 3))
  rows.push(fight.call("duplicate, knocked out", make.call({owned}, 5), false, 1))
  rows.push(fight.call("duplicate, lost to", make.call({owned}, 5), false, 2))
  rows.push(fight.call("duplicate, caught", make.call({owned}, 5), false, 4))
  shiny = make.call({owned}, 5)
  shiny.makeShiny
  rows.push(fight.call("shiny of an owned family, caught", shiny, false, 4))
  rows.push(fight.call("shiny beside a duplicate, caught", shiny, false, 4, make.call({owned}, 5)))
  rows.push(fight.call("duplicate beside a shiny, caught", make.call({owned}, 5), false, 4, shiny))
  rows.push(fight.call("fixed legendary beside a duplicate, caught", generate.call({legendary}, true), false, 4, make.call({owned}, 5)))
  $Trainer.owned[family.call({owned}).last] = false
  fixed = generate.call({legendary}, true)
  rows.push(fight.call("fixed legendary, caught", fixed, false, 4))
  $game_switches[215] = true
  rows.push(fight.call("fight whose Poké Balls deflect (S215), won", make.call({plain}, 5), false, 1))
  $game_switches[215] = false
  rows.push(fight.call("trainer, won", make.call({plain}, 5), true, 1))
  rows.push(fight.call("plain, fled", make.call({plain}, 5), false, 3))
  rows.push(fight.call("plain, knocked out", make.call({plain}, 5), false, 1))
  rows.push(fight.call("plain, caught", make.call({plain}, 5), false, 4))
  decision = 3
  kept = $PokemonGlobal.z_encounters[map]
  battle_for.call(make.call({owned}, 5), false).pbStartBattle(false)
  rows.push(["second plain on the used map, fled", name.call(getConst(PBSpecies, {owned})), ZCaptures::COUNTS, 3, true, $PokemonGlobal.z_encounters[map] == kept ? name.call(kept) : "changed"])
  r["fights"] = rows
  r["kinds"] = [
    ["legendary from an event", ZCaptures.kind(generate.call({legendary}, true))],
    ["legendary off an event", ZCaptures.kind(generate.call({legendary}, false))],
    ["plain from an event", ZCaptures.kind(generate.call({plain}, true))],
  ]
  ZCaptures.instance_variable_get(:@fixed).clear
  ball = getConst(PBItems, :POKEBALL)
  throw = lambda do |label, foe, trainer, used|
    $PokemonGlobal.z_encounters.delete(map) unless used == "kept"
    $PokemonGlobal.z_encounters[map] = getConst(PBSpecies, {plain}) if used == true
    made = battle_for.call(foe, trainer)
    made.battlers[0].pbInitialize(mine, 0, false)
    made.battlers[1].pbInitialize(foe, 0, false)
    said.clear
    allowed = ItemHandlers.triggerBattleUseOnBattler(ball, made.battlers[0], made)
    [label, used, allowed, said.dup]
  end
  throws = []
  throws.push(throw.call("plain on an unused map", make.call({plain}, 5), false, false))
  throws.push(throw.call("plain on a used map", make.call({plain}, 5), false, true))
  shiny = make.call({plain}, 5)
  shiny.makeShiny
  throws.push(throw.call("shiny on a used map", shiny, false, true))
  $Trainer.owned[family.call({owned}).last] = true
  throws.push(throw.call("duplicate on a used map", make.call({owned}, 5), false, true))
  throws.push(throw.call("duplicate on an unused map", make.call({owned}, 5), false, false))
  fight.call("duplicate, fled", make.call({owned}, 5), false, 3)
  throws.push(throw.call("plain where a duplicate was fled", make.call({plain}, 5), false, "kept"))
  fight.call("duplicate, caught", make.call({owned}, 5), false, 4)
  throws.push(throw.call("plain where a duplicate was caught", make.call({plain}, 5), false, "kept"))
  throws.push(throw.call("duplicate where a duplicate was caught", make.call({owned}, 5), false, "kept"))
  $Trainer.owned[family.call({owned}).last] = false
  throws.push(throw.call("fixed legendary on a used map", generate.call({legendary}, true), false, true))
  ZCaptures.instance_variable_get(:@fixed).clear
  $game_switches[215] = true
  throws.push(throw.call("fight whose Poké Balls deflect (S215), used map", make.call({plain}, 5), false, true))
  $game_switches[215] = false
  r["throws"] = throws
  credits_before = $PokemonGlobal.z_credits
  setting_before = ZPackage.settings["noCapturesAfterCredits"]
  ended = []
  begin
    $PokemonGlobal.z_credits = true
    ZPackage.settings["noCapturesAfterCredits"] = true
    ended.push(throw.call("plain on an unused map", make.call({plain}, 5), false, false))
    ended.push(throw.call("plain on a used map", make.call({plain}, 5), false, true))
    shiny = make.call({plain}, 5)
    shiny.makeShiny
    ended.push(throw.call("shiny on an unused map", shiny, false, false))
    ended.push(throw.call("fixed legendary on an unused map", generate.call({legendary}, true), false, false))
    ZCaptures.instance_variable_get(:@fixed).clear
    $PokemonGlobal.z_encounters.delete(map)
    made = battle_for.call(make.call({plain}, 5), false)
    made.battlers[0].pbInitialize(mine, 0, false)
    made.battlers[1].pbInitialize(made.party2[0], 0, false)
    menu = PokeBattle_Scene.allocate
    menu.instance_variable_set(:@battle, made)
    menu.instance_variable_set(:@lastcmd, [ZCaptures::QUICK_BALL, 0, 0, 0])
    PokeBattle_Scene.send(:alias_method, :z_check_ended_menu, :z_captures_command_menu)
    asked = [ZCaptures::QUICK_BALL, 0]
    PokeBattle_Scene.send(:define_method, :z_captures_command_menu) { |index| asked.shift }
    begin
      said.clear
      r["ended_quick"] = [menu.pbCommandMenu(0), said.dup, asked.size]
    ensure
      PokeBattle_Scene.send(:alias_method, :z_captures_command_menu, :z_check_ended_menu)
    end
    ZPackage.settings["noCapturesAfterCredits"] = false
    ended.push(throw.call("plain on an unused map, the setting off", make.call({plain}, 5), false, false))
    ended.push(throw.call("plain on a used map, the setting off", make.call({plain}, 5), false, true))
  ensure
    ZPackage.settings["noCapturesAfterCredits"] = setting_before
    $PokemonGlobal.z_credits = credits_before
  end
  r["ended"] = ended
  commands = []
  PokeBattle_Scene.send(:alias_method, :z_check_command_menu, :z_captures_command_menu)
  PokeBattle_Scene.send(:define_method, :z_captures_command_menu) { |index| commands.shift }
  quick = []
  begin
    shiny = make.call({plain}, 5)
    shiny.makeShiny
    [["plain on a used map", make.call({plain}, 5)], ["shiny on a used map", shiny]].each do |label, foe|
      $PokemonGlobal.z_encounters[map] = getConst(PBSpecies, {plain})
      made = battle_for.call(foe, false)
      made.battlers[0].pbInitialize(mine, 0, false)
      made.battlers[1].pbInitialize(foe, 0, false)
      scene = PokeBattle_Scene.allocate
      scene.instance_variable_set(:@battle, made)
      scene.instance_variable_set(:@lastcmd, [ZCaptures::QUICK_BALL, 0, 0, 0])
      commands.replace([ZCaptures::QUICK_BALL, 0])
      said.clear
      chosen = scene.pbCommandMenu(0)
      quick.push([label, chosen, said.dup, commands.size, scene.instance_variable_get(:@lastcmd)[0]])
    end
  ensure
    PokeBattle_Scene.send(:alias_method, :z_captures_command_menu, :z_check_command_menu)
  end
  r["quick"] = quick
  $PokemonGlobal.z_encounters[map] = getConst(PBSpecies, {plain})
  foe = make.call({plain}, 5)
  made = battle_for.call(foe, false)
  made.battlers[0].pbInitialize(mine, 0, false)
  made.battlers[1].pbInitialize(foe, 0, false)
  $PokemonBag.pbStoreItem(ball, 1)
  before = $PokemonBag.pbQuantity(ball)
  $PokemonBag.pbDeleteItem(ball, 1)
  registered = made.pbRegisterItem(0, ball)
  r["register"] = [registered, before, $PokemonBag.pbQuantity(ball), made.choices[0][0]]
  $PokemonBag.pbDeleteItem(ball, 1)
  $PokemonGlobal.z_encounters.delete(map)
  gift = make.call({gift}, 5)
  given = send(:pbAddPokemon, gift)
  egg = make.call({gift}, 1)
  hatching = send(:pbGenerateEgg, egg)
  r["gifts"] = [given, hatching, $PokemonGlobal.z_encounters.has_key?(map), gift.name, egg.isEgg?]
  $PokemonGlobal.z_encounters[map] = getConst(PBSpecies, {plain})
  r["state_used"] = [ZSync.state["used"], $PokemonGlobal.z_encounters.keys.sort]
  saved = pbSave
  objects = []
  File.open(RTP.getSaveFileName("Game.rxdata"), "rb") { |io| objects << Marshal.load(io) until io.eof? }
  global = objects.find { |o| o.is_a?(PokemonGlobalMetadata) }
  r["saved"] = [saved, global && global.z_encounters && global.z_encounters[map] ? name.call(global.z_encounters[map]) : nil]
ensure
  PokeBattle_Battle.send(:alias_method, :z_captures_start_battle, :z_check_start_battle)
  Object.send(:alias_method, :pbMapInterpreterRunning?, :z_check_interpreter_running)
  Object.send(:alias_method, :z_nicknames_enter_pokemon_name, :z_check_enter_name)
  Object.send(:private, :z_nicknames_enter_pokemon_name)
  kernel.send(:alias_method, :pbMessage, :z_check_message)
  ZCaptures.instance_variable_get(:@fixed).clear
  $PokemonGlobal.z_encounters = used_before
  $PokemonGlobal.z_draw_wild[map] = wild_before if $PokemonGlobal.z_draw_wild
  $PokemonGlobal.z_draw_wild.delete(map) if $PokemonGlobal.z_draw_wild && wild_before.nil?
  $Trainer.owned = owned_before
  $Trainer.seen = seen_before
  $game_switches[215] = balls_switch
  $PokemonGlobal.z_captures_started = started_before
  $PokemonGlobal.z_credits = ended_before
  $Trainer.party = party_before
end
r["party"] = [$Trainer.party.equal?(party_before) && $Trainer.party == members_before, $Trainer.party.size,
              $PokemonGlobal.z_credits == ended_before]
r["cleaned_save"] = pbSave
r
"""

NICKNAMES_SOURCE = """
r = {}
said = []
asked = []
answers = []
entered = []
shown = []
kernel = class << Kernel; self; end
paused = $PokemonGlobal.pause_random_species
make = lambda do |species, level|
  pause_random_species
  begin
    PokeBattle_Pokemon.new(getConst(PBSpecies, species), level)
  ensure
    paused ? pause_random_species : resume_random_species
  end
end
party_before = $Trainer.party
members_before = party_before.dup
party = []
prison_before = $PokemonGlobal.z_prison
owned_before = $Trainer.owned.clone
seen_before = $Trainer.seen.clone
Object.send(:alias_method, :z_check_enter_name, :z_nicknames_enter_pokemon_name)
Object.send(:define_method, :z_nicknames_enter_pokemon_name) { |helptext, *rest| entered.push(helptext.to_s); answers.shift.to_s }
kernel.send(:alias_method, :z_check_message, :pbMessage)
kernel.send(:define_method, :pbMessage) { |message, *rest| said.push(message.to_s); 0 }
kernel.send(:alias_method, :z_check_confirm, :pbConfirmMessage)
kernel.send(:define_method, :pbConfirmMessage) { |message, *rest| asked.push(message.to_s); false }
kernel.send(:alias_method, :z_check_message_display, :z_nicknames_message_display)
kernel.send(:define_method, :z_nicknames_message_display) { |*args| shown.push(args[1].to_s); nil }
kernel.send(:alias_method, :z_check_show_commands, :z_nicknames_show_commands)
kernel.send(:define_method, :z_nicknames_show_commands) { |*args| shown.push((args[1] || []).join("/")); 1 }
PokeBattle_Battle.send(:alias_method, :z_check_display_confirm, :z_nicknames_display_confirm)
PokeBattle_Battle.send(:define_method, :z_nicknames_display_confirm) { |msg| asked.push(msg.to_s); false }
step = lambda do |label, pokemon, given, action|
  said.clear
  asked.clear
  entered.clear
  answers.replace(given)
  out = action.call
  [label, out.to_s, pokemon ? pokemon.name : nil, entered.dup, said.dup, asked.dup, answers.dup]
end
begin
  $Trainer.party = party
  rows = []
  mon = make.call({species}, 10)
  own = PBSpecies.getName(mon.species)
  rows.push(step.call("name screen", mon, ["", "   ", own.downcase, " " + own.upcase + " ", "Chispa"], lambda { send(:pbEnterPokemonName, "Apodo", 0, 10, "", mon) }))
  rows.push(step.call("name screen with no Pokémon", nil, [""], lambda { send(:pbEnterPokemonName, "Nombre", 0, 10, "", nil) }))
  egg = make.call({species}, 1)
  egg.eggsteps = 100
  rows.push(step.call("name screen for an egg", nil, [""], lambda { send(:pbEnterPokemonName, "Huevo", 0, 10, "", egg) }))
  gift = make.call({species}, 10)
  rows.push(step.call("gift", gift, [PBSpecies.getName(gift.species), "Regalo"], lambda { send(:pbNickname, gift) }))
  $PokemonGlobal.z_prison = true
  lent = make.call({species}, 10)
  rows.push(step.call("gift in the prison", lent, [], lambda { send(:pbNickname, lent) }))
  $PokemonGlobal.z_prison = prison_before
  bscene = PokeBattle_DebugSceneNoGraphics.new
  [:pbDisplayMessage, :pbDisplayPausedMessage, :pbHPChanged, :pbDamageAnimation, :pbAnimation, :pbCommonAnimation, :pbFainted, :pbRefresh].each do |quiet|
    bscene.instance_eval { (class << self; self; end).send(:define_method, quiet) { |*args| nil } }
  end
  (class << bscene; self; end).send(:define_method, :pbNameEntry) { |helptext, pokemon| pbEnterPokemonName(helptext, 0, 10, "", pokemon) }
  caught = make.call({species}, 10)
  made = PokeBattle_Battle.new(bscene, [make.call({species}, 20)], [caught], $Trainer, nil)
  made.internalbattle = true
  rows.push(step.call("catch", caught, ["", "Atrapado"], lambda { made.pbStorePokemon(caught); party.any? { |member| member.equal?(caught) } }))
  rows.push(step.call("battle question after the catch", nil, [], lambda { made.pbDisplayConfirm("¿Otra pregunta?") }))
  r["steps"] = rows
  hatched = make.call({species}, 1)
  question = _INTL(ZNicknames::HATCH_QUESTION, hatched.name)
  yes_no = [_INTL("Sí"), _INTL("No")]
  hatch = []
  shown.clear
  ZNicknames.hatching(hatched) do
    Kernel.pbMessageDisplay(nil, question)
    hatch.push(Kernel.pbShowCommands(nil, yes_no, 1, 0))
    Kernel.pbMessageDisplay(nil, "otro mensaje")
    hatch.push(Kernel.pbShowCommands(nil, yes_no, 1, 0))
  end
  hatch.push(shown.dup)
  shown.clear
  Kernel.pbMessageDisplay(nil, question)
  hatch.push(Kernel.pbShowCommands(nil, yes_no, 1, 0))
  hatch.push(shown.dup)
  r["hatch"] = hatch
  r["hatch_scene"] = [PokemonEggHatchScene.method_defined?(:z_nicknames_main), PokemonEggHatchScene.ancestors.map { |a| a.to_s }.include?("EBS_EggHatching")]
ensure
  Object.send(:alias_method, :z_nicknames_enter_pokemon_name, :z_check_enter_name)
  Object.send(:private, :z_nicknames_enter_pokemon_name)
  kernel.send(:alias_method, :pbMessage, :z_check_message)
  kernel.send(:alias_method, :pbConfirmMessage, :z_check_confirm)
  kernel.send(:alias_method, :z_nicknames_message_display, :z_check_message_display)
  kernel.send(:alias_method, :z_nicknames_show_commands, :z_check_show_commands)
  PokeBattle_Battle.send(:alias_method, :z_nicknames_display_confirm, :z_check_display_confirm)
  $Trainer.party = party_before
  $PokemonGlobal.z_prison = prison_before
  $Trainer.owned = owned_before
  $Trainer.seen = seen_before
end
r["party"] = [$Trainer.party.equal?(party_before) && $Trainer.party == members_before, $Trainer.party.size]
r
"""


def captures_source() -> str:
    replacements = {
        "{mine}": f":{CAPTURES_MINE}",
        "{plain}": f":{CAPTURES_PLAIN}",
        "{owned}": f":{CAPTURES_OWNED}",
        "{legendary}": f":{CAPTURES_LEGENDARY}",
        "{gift}": f":{CAPTURES_GIFT}",
    }
    source = CAPTURES_SOURCE
    for key, value in replacements.items():
        source = source.replace(key, value)
    return source


def wild_call_species(script: str) -> list[str]:
    return [m.group(1) for m in WILD_CALL.finditer(script)]


def check_capture_calls(session: Session, result: CheckResult, legendaries: set[str]) -> None:
    calls = eval_json(session, CAPTURES_CALLS_SOURCE)
    unread = [f"{m}/{e}: {s}" for m, e, _, s, _ in calls if not wild_call_species(s)]
    result.expect(not unread, f"{len(calls)} wild battle calls in the map data; unread {unread}")
    off = [f"{m}/{e}" for m, e, _, _, s409_off in calls if s409_off]
    result.expect(
        not off, f"no page with a wild battle call turns the randomizer (S409) off: {off}"
    )
    fixed: dict[str, list[str]] = {}
    others: dict[str, int] = {}
    for map_id, event, _, script, _ in calls:
        for species in wild_call_species(script):
            if species in legendaries:
                fixed.setdefault(species, []).append(f"{map_id}/{event}")
            else:
                others[species] = others.get(species, 0) + 1
    places = sum(len(where) for where in fixed.values())
    result.see(
        f"{places} calls name {len(fixed)} legendary species, each a fixed legendary encounter: "
        + ", ".join(f"{species} {' '.join(where)}" for species, where in sorted(fixed.items()))
    )
    result.see(
        f"{sum(others.values())} calls name {len(others)} other species, each an encounter like "
        "any other: " + ", ".join(f"{s} ×{n}" for s, n in sorted(others.items()))
    )


def check_captures(session: Session, result: CheckResult) -> None:
    count = len(log_lines(session, CAPTURES_LINE))
    result.expect(count == 1, f"{count} '{CAPTURES_LINE}' log lines")
    if eval_json(session, "ZPackage.applied? && ZDraw.on?") is not True:
        raise CheckError("no game set up by the package with the randomizer on is loaded")
    legendaries = set(official_data()["legendaries"])
    read = eval_json(session, captures_source())
    result.expect(
        set(read["legendaries"]) == legendaries,
        f"{len(read['legendaries'])} legendary species in game, as the data file's "
        f"{len(legendaries)}",
    )
    check_capture_calls(session, result, legendaries)
    result.expect(
        read["start"] is True, f"a Poké Ball stored in the bag starts the rule: {read['start']}"
    )
    expected_fights = {
        "plain before the first Poké Ball, fled": ("counts", False),
        "shiny, fled": ("shiny", False),
        "duplicate, fled": ("duplicate", False),
        "duplicate, knocked out": ("duplicate", False),
        "duplicate, lost to": ("duplicate", False),
        "duplicate, caught": ("duplicate", True),
        "shiny of an owned family, caught": ("shiny", False),
        "shiny beside a duplicate, caught": ("shiny", False),
        "duplicate beside a shiny, caught": ("duplicate", True),
        "fixed legendary beside a duplicate, caught": ("fixed legendary", False),
        "fixed legendary, caught": ("fixed legendary", False),
        "fight whose Poké Balls deflect (S215), won": ("counts", False),
        "trainer, won": ("counts", False),
        "plain, fled": ("counts", True),
        "plain, knocked out": ("counts", True),
        "plain, caught": ("counts", True),
        "second plain on the used map, fled": ("counts", True),
    }
    map_id = read["map"]
    for label, species, kind, decision, used, holder in read["fights"]:
        want_kind, want_used = expected_fights[label]
        want_holder = CAPTURES_OWNED if want_kind == "duplicate" else CAPTURES_PLAIN
        result.expect(
            kind == want_kind and used == want_used and (not used or holder == want_holder),
            f"map {map_id}, {label}: {species} judged {kind}, decision {decision}, map "
            f"{'used by ' + str(holder) if used else 'left unused'}",
        )
    expected_kinds = {
        "legendary from an event": "fixed legendary",
        "legendary off an event": "counts",
        "plain from an event": "counts",
    }
    for label, kind in read["kinds"]:
        result.expect(kind == expected_kinds[label], f"{label} judged {kind}")
    expected_throws = {
        "plain on an unused map": True,
        "plain on a used map": False,
        "shiny on a used map": True,
        "duplicate on a used map": False,
        "duplicate on an unused map": True,
        "plain where a duplicate was fled": True,
        "plain where a duplicate was caught": False,
        "duplicate where a duplicate was caught": False,
        "fixed legendary on a used map": True,
        "fight whose Poké Balls deflect (S215), used map": True,
    }
    for label, _, allowed, said in read["throws"]:
        want = expected_throws[label]
        result.expect(
            allowed is want and (said == [CAPTURES_REFUSED] if not want else not said),
            f"Poké Ball, {label}: {'thrown' if allowed else 'refused'}"
            + (f", said {said}" if said else ""),
        )
    expected_ended = {
        "plain on an unused map": [CAPTURES_ENDED],
        "plain on a used map": [CAPTURES_ENDED],
        "shiny on an unused map": [CAPTURES_ENDED],
        "fixed legendary on an unused map": [CAPTURES_ENDED],
        "plain on an unused map, the setting off": [],
        "plain on a used map, the setting off": [CAPTURES_REFUSED],
    }
    for label, _, allowed, said in read["ended"]:
        want = expected_ended[label]
        result.expect(
            allowed is (not want) and said == want,
            f"after the credits, Poké Ball, {label}: {'thrown' if allowed else 'refused'}"
            + (f", said {said}" if said else ""),
        )
    chosen, said, left = read["ended_quick"]
    result.expect(
        chosen == 0 and said == [CAPTURES_ENDED] and left == 0,
        f"after the credits, the quick Poké Ball (Y) on an unused map: command {chosen},"
        f" said {said}",
    )
    for label, chosen, said, left, cursor in read["quick"]:
        refused = label.startswith("plain")
        result.expect(
            (chosen == 0 and said == [CAPTURES_REFUSED] and left == 0 and cursor == 0)
            if refused
            else (chosen == CAPTURES_QUICK_BALL and not said and left == 1),
            f"the command menu's quick Poké Ball (Y), {label}: "
            + (
                f"refused and the menu shown again with the cursor on command {cursor}"
                if chosen == 0
                else f"command {chosen} kept"
            )
            + (f", said {said}" if said else ""),
        )
    registered, before, after, choice = read["register"]
    result.expect(
        registered is False and after == before and choice != CAPTURES_ITEM_CHOICE,
        f"pbRegisterItem of a Poké Ball on a used map answers {registered}, the bag holds "
        f"{after} as before ({before}), no item chosen",
    )
    given, hatching, used, gift_name, is_egg = read["gifts"]
    result.expect(
        given is True and hatching is True and is_egg and not used,
        f"a gift ({gift_name}) and an egg added on an unused map leave it unused",
    )
    sent, used_maps = read["state_used"]
    result.expect(
        sent == used_maps and map_id in sent,
        f"the synced state's used maps are the save's by map id, map {map_id} among them: "
        f"{len(sent)} sent, {len(used_maps)} in the save",
    )
    saved, kept = read["saved"]
    result.expect(
        saved is True and kept == CAPTURES_PLAIN,
        f"pbSave, the save keeps map {map_id} used by {kept}",
    )
    same_party, size, same_credits = read["party"]
    result.expect(
        same_party and same_credits and read["cleaned_save"] is True,
        f"the party of {size} put back ({same_party}), the credits, encounters, owned flags and "
        f"wild table put back and saved again ({read['cleaned_save']})",
    )


def nicknames_source() -> str:
    return NICKNAMES_SOURCE.replace("{species}", f":{NICKNAMES_SPECIES}")


def check_nicknames(session: Session, result: CheckResult) -> None:
    count = len(log_lines(session, NICKNAMES_LINE))
    result.expect(count == 1, f"{count} '{NICKNAMES_LINE}' log lines")
    if eval_json(session, "ZPackage.applied?") is not True:
        raise CheckError("no game set up by the package is loaded")
    read = eval_json(session, nicknames_source())
    steps = {row[0]: row[1:] for row in read["steps"]}
    out, name, entered, said, asked, left = steps["name screen"]
    result.expect(
        out == "Chispa" and len(entered) == 5 and said == [NICKNAMES_REQUIRED] * 4 and not left,
        f"name screen: blank, spaces and the species name in two cases refused "
        f"({len(said)} times '{said[0] if said else ''}'), then '{out}' kept",
    )
    for label in ("name screen with no Pokémon", "name screen for an egg"):
        out, _, entered, said, _, _ = steps[label]
        result.expect(
            out == "" and len(entered) == 1 and not said, f"{label}: a blank name kept, not forced"
        )
    out, name, entered, said, asked, left = steps["gift"]
    result.expect(
        name == "Regalo" and not asked and entered and said == [NICKNAMES_REQUIRED],
        f"gift: no question asked {asked}, the name screen '{entered[0] if entered else ''}' "
        f"refused the species name, then named '{name}'",
    )
    out, name, entered, said, asked, left = steps["gift in the prison"]
    result.expect(
        len(asked) == 1 and not entered and name != "Regalo",
        f"gift in the prison: Z's own question asked ({asked}), answered no, kept '{name}'",
    )
    out, name, entered, said, asked, left = steps["catch"]
    result.expect(
        out == "true" and name == "Atrapado" and not asked and said == [NICKNAMES_REQUIRED],
        f"catch: no question asked {asked}, a blank name refused, named '{name}', stored ({out})",
    )
    out, _, _, _, asked, _ = steps["battle question after the catch"]
    result.expect(
        asked == ["¿Otra pregunta?"], f"the battle's next question is asked as before: {asked}"
    )
    first, second, shown, outside, shown_outside = read["hatch"]
    result.expect(
        first == 0 and second == 1 and shown == ["otro mensaje", "Sí/No"],
        f"hatching: the nickname question skipped and answered Sí ({first}), the next message "
        f"and choice shown as before ({second}): {shown}",
    )
    result.expect(
        outside == 1 and len(shown_outside) == 2,
        f"not hatching: the same question and choice shown as before: {shown_outside}",
    )
    hooked, ebs = read["hatch_scene"]
    result.expect(
        hooked and ebs, f"the hatch scene's pbMain wrapped ({hooked}), the EBS one ({ebs})"
    )
    same_party, size = read["party"]
    result.expect(same_party, f"the party of {size} put back ({same_party})")


AUTOSAVE_SETUP_SOURCE = """
paused = $PokemonGlobal.pause_random_species
make = lambda do |species, level|
  pause_random_species
  begin
    PokeBattle_Pokemon.new(getConst(PBSpecies, species), level)
  ensure
    paused ? pause_random_species : resume_random_species
  end
end
scene = PokeBattle_DebugSceneNoGraphics.new
PokeBattle_Battle.send(:alias_method, :z_check_autosave_battle, :z_autosave_start_battle)
PokeBattle_Battle.send(:define_method, :z_autosave_start_battle) { |*args| @decision = $z_check_decision }
victim = make.call(:PIKACHU, 5)
victim.name = "Autoguardado"
living = make.call(:PIKACHU, 5)
living.name = "Acompañante"
[victim, living].each { |mon| mon.makeNotShiny }
$z_check_autosave = {
  "victim" => victim,
  "party" => $Trainer.party,
  "members" => $Trainer.party.dup,
  "deaths" => $PokemonGlobal.z_deaths,
  "badges" => $Trainer.badges.clone,
  "rewards" => ($PokemonGlobal.z_gym_rewards || {}).clone,
  "fight" => lambda do |trainer, ending, shiny|
    foe = make.call(:RATTATA, 5)
    foe.makeShiny if shiny
    made = PokeBattle_Battle.new(scene, [make.call(:PIKACHU, 5)], [foe], $Trainer,
                                 trainer ? PokeBattle_Trainer.new("B", 1) : nil)
    $z_check_decision = ending
    made.pbStartBattle(false)
  end
}
$Trainer.party = [victim, living]
held = $Trainer.badges.clone
held[$Trainer.badges.rindex(true)] = false if held.all? { |badge| badge }
$Trainer.badges = held
[ZAutosave.saves, ZAutosave.due.dup, $z_check_autosave["badges"].select { |badge| badge }.size, $Trainer.numbadges]
"""

AUTOSAVE_READ_SOURCE = """
path = ZAutosave.save_file
objects = []
File.open(path, "rb") { |io| objects << Marshal.load(io) until io.eof? }
trainer = objects.find { |o| o.is_a?(PokeBattle_Trainer) }
system = objects.find { |o| o.is_a?(Game_System) }
global = objects.find { |o| o.is_a?(PokemonGlobalMetadata) }
victim = $z_check_autosave["victim"]
kept = trainer.party.find { |mon| mon.personalID == victim.personalID && mon.name == victim.name }
{
  "path" => path,
  "saved_count" => system.save_count,
  "live_count" => $game_system.save_count,
  "saved_deaths" => global.z_deaths,
  "live_deaths" => $PokemonGlobal.z_deaths,
  "saved_badges" => trainer.numbadges,
  "live_badges" => $Trainer.numbadges,
  "victim" => kept ? [kept.hp, kept.z_dead == true] : nil,
  "last_save" => File.open("LastSave.dat", "rb") { |io| io.read }.split("\n", -1)
}
"""

AUTOSAVE_CLEANUP_SOURCE = """
state = $z_check_autosave
if state
  $Trainer.party = state["party"]
  $PokemonGlobal.z_deaths = state["deaths"]
  $Trainer.badges = state["badges"]
  $PokemonGlobal.z_gym_rewards = state["rewards"]
  ZAutosave.instance_variable_set(:@badges, $Trainer.numbadges)
end
if PokeBattle_Battle.method_defined?(:z_check_autosave_battle)
  PokeBattle_Battle.send(:alias_method, :z_autosave_start_battle, :z_check_autosave_battle)
  PokeBattle_Battle.send(:remove_method, :z_check_autosave_battle)
end
interpreter = $game_system.map_interpreter
if interpreter.singleton_methods.include?("running?")
  (class << interpreter; self; end).send(:remove_method, :running?)
end
$z_check_autosave = nil
ZAutosave.due.clear
[pbSave, state ? $Trainer.party == state["members"] : true, $Trainer.party.size, $Trainer.numbadges,
 $PokemonGlobal.z_deaths, ($PokemonGlobal.z_gym_rewards || {}).size]
"""

AUTOSAVE_BLOCK_SOURCE = """
interpreter = $game_system.map_interpreter
(class << interpreter; self; end).send(:define_method, :running?) { true }
$z_check_autosave["fight"].call(false, 3, false)
ZAutosave.due.dup
"""

AUTOSAVE_UNBLOCK_SOURCE = """
interpreter = $game_system.map_interpreter
(class << interpreter; self; end).send(:remove_method, :running?)
ZAutosave.due.dup
"""

AUTOSAVE_GYM_SOURCE = """
index = $Trainer.badges.index { |badge| !badge }
ZRewards.given[$Trainer.numbadges + 1] = ["check"]
$Trainer.badges[index] = true
[index, ZAutosave.due.dup]
"""

AUTOSAVE_STEPS: tuple[tuple[str, str, list[str] | None], ...] = (
    ("a party Pokémon faints", '$z_check_autosave["victim"].hp = 0', ["death"]),
    ("a wild battle, fled", '$z_check_autosave["fight"].call(false, 3, false)', ["wild battle"]),
    (
        "a wild Pokémon caught",
        '$z_check_autosave["fight"].call(false, 4, false)',
        ["wild battle", "capture"],
    ),
    (
        "a shiny met, fled",
        '$z_check_autosave["fight"].call(false, 3, true)',
        ["wild battle", "shiny"],
    ),
    ("a trainer beaten", '$z_check_autosave["fight"].call(true, 1, false)', ["trainer beaten"]),
    ("a trainer lost to", '$z_check_autosave["fight"].call(true, 2, false)', ["blackout"]),
    ("a badge won", AUTOSAVE_GYM_SOURCE, None),
)


def autosave_count(session: Session) -> int:
    return eval_json(session, "ZAutosave.saves")


def wait_for_autosave(session: Session, before: int, seconds: float) -> int:
    deadline = time.monotonic() + seconds
    while True:
        count = autosave_count(session)
        if count != before or time.monotonic() >= deadline:
            return count
        time.sleep(AUTOSAVE_POLL_SECONDS)


def autosave_lines(session: Session, since: int) -> list[tuple[str, str, str]]:
    lines = log_lines(session, "package autosave ")[since:]
    return [
        (m.group(1), m.group(2), m.group(3))
        for line in lines
        if (m := AUTOSAVE_SAVED_LINE.search(line))
    ]


def check_autosave_saved(
    session: Session,
    result: CheckResult,
    label: str,
    before: int,
    kinds: list[str],
    since: int,
) -> int:
    after = wait_for_autosave(session, before, AUTOSAVE_WAIT_SECONDS)
    saved = autosave_lines(session, since)
    read = eval_json(session, AUTOSAVE_READ_SOURCE)
    joined = ", ".join(kinds)
    result.expect(
        after == before + 1 and [kind for _, _, kind in saved] == [joined],
        f"{label}: one autosave ({before} → {after}) logged after {[k for _, _, k in saved]}",
    )
    result.expect(
        read["saved_count"] == read["live_count"]
        and read["saved_deaths"] == read["live_deaths"]
        and read["saved_badges"] == read["live_badges"],
        f"{label}: {read['path']} holds the live game (save count {read['saved_count']}/"
        f"{read['live_count']}, deaths {read['saved_deaths']}/{read['live_deaths']}, badges "
        f"{read['saved_badges']}/{read['live_badges']})",
    )
    result.expect(
        read["last_save"][1:] in ([], [""]),
        f"{label}: LastSave.dat {read['last_save']} points Continuar at the slot, not an autosave",
    )
    return after


def check_autosave(session: Session, result: CheckResult) -> None:
    count = len(log_lines(session, AUTOSAVE_LINE))
    result.expect(count == 1, f"{count} '{AUTOSAVE_LINE}' log lines")
    ready = eval_json(
        session,
        "[ZPackage.applied?, $scene.is_a?(Scene_Map), ZNuzlocke.map_idle?]",
    )
    if ready != [True, True, True]:
        raise CheckError(f"no game set up by the package idle on a map: {ready}")
    start = autosave_count(session)
    settled = wait_for_autosave(session, start, AUTOSAVE_QUIET_SECONDS)
    if settled != start:
        result.see(f"an autosave already due was taken first ({start} → {settled})")
    try:
        before, due, held, left = eval_json(session, AUTOSAVE_SETUP_SOURCE)
        result.expect(due == [], f"nothing due after adding a Pokémon to the party: {due}")
        result.see(f"{held} badges held, {left} for the check, which wins one more")
        quiet = wait_for_autosave(session, before, AUTOSAVE_QUIET_SECONDS)
        result.expect(
            quiet == before,
            f"no event, no autosave in {AUTOSAVE_QUIET_SECONDS:.0f} s ({before} → {quiet})",
        )
        for label, source, kinds in AUTOSAVE_STEPS:
            since = len(log_lines(session, "package autosave "))
            answer = eval_json(session, f"{source}\nZAutosave.due.dup")
            if kinds is None:
                kinds = ["gym"]
            else:
                result.expect(answer == kinds, f"{label}: due {answer}")
            before = check_autosave_saved(session, result, label, before, kinds, since)
        read = eval_json(session, AUTOSAVE_READ_SOURCE)
        result.expect(
            read["victim"] == [0, True],
            f"the fainted Pokémon is saved dead: HP and mark {read['victim']}",
        )
        since = len(log_lines(session, "package autosave "))
        due = eval_json(session, AUTOSAVE_BLOCK_SOURCE)
        held = wait_for_autosave(session, before, AUTOSAVE_QUIET_SECONDS)
        result.expect(
            due == ["wild battle"] and held == before,
            f"a wild battle while an event runs: due {due}, no autosave until it ends "
            f"({before} → {held})",
        )
        eval_json(session, AUTOSAVE_UNBLOCK_SOURCE)
        check_autosave_saved(session, result, "the event ended", before, ["wild battle"], since)
    finally:
        cleaned, same_party, size, badges, deaths, rewards = eval_json(
            session, AUTOSAVE_CLEANUP_SOURCE
        )
        result.expect(
            cleaned is True and same_party,
            f"party of {size}, {badges} badges, {deaths} deaths and {rewards} gyms' rewards put "
            f"back and saved again ({cleaned})",
        )


SYNC_SETUP_SOURCE = """
paused = $PokemonGlobal.pause_random_species
obtained = ($PokemonGlobal.z_stones_obtained ||= [])
kept = obtained.dup
stone = getConst(PBItems, :%s)
obtained.push(stone) unless obtained.include?(stone)
given = %s.map do |name|
  item = getConst(PBItems, name)
  count = $PokemonBag.pbQuantity(item)
  $PokemonBag.pbStoreItem(item, 1)
  [item, count]
end
scene = PokeBattle_DebugSceneNoGraphics.new
(class << scene; self; end).send(:define_method, :pbNameEntry) { |*args| $z_check_sync["name"] }
$z_check_sync = {
  "name" => nil,
  "given" => given,
  "obtained" => kept,
  "made" => [],
  "deaths" => $PokemonGlobal.z_deaths,
  "trainers" => ($PokemonGlobal.z_draw_trainers || {}).dup,
  "beat" => lambda do |type, name, party|
    pause_random_species
    begin
      own = PokeBattle_Pokemon.new(getConst(PBSpecies, :PIKACHU), 7)
    ensure
      paused ? pause_random_species : resume_random_species
    end
    loaded = pbLoadTrainer(getConst(PBTrainers, type), name, party)
    made = PokeBattle_Battle.new(scene, [own], loaded[2], $Trainer, loaded[0])
    PokeBattle_Battle.send(:alias_method, :z_check_sync_battle, :z_autosave_start_battle)
    PokeBattle_Battle.send(:define_method, :z_autosave_start_battle) { |*args| @decision = 1 }
    begin
      decision = made.pbStartBattle(false)
    ensure
      PokeBattle_Battle.send(:alias_method, :z_autosave_start_battle, :z_check_sync_battle)
    end
    [decision, ZAutosave.due.dup, ZSync.pending.map { |entry| [entry["id"], entry["kind"], entry["at"], entry["data"]] }]
  end,
  "catch" => lambda do |name|
    pause_random_species
    begin
      pokemon = PokeBattle_Pokemon.new(getConst(PBSpecies, :PIKACHU), 7)
    ensure
      paused ? pause_random_species : resume_random_species
    end
    $z_check_sync["name"] = name
    $z_check_sync["made"].push(pokemon)
    PokeBattle_Battle.new(scene, [pokemon], [pokemon], $Trainer, nil).pbStorePokemon(pokemon)
    ZAutosave.event(ZAutosave::CAPTURE)
    ZSync.pending.map { |entry| [entry["id"], entry["kind"], entry["at"], entry["data"]] }
  end
}
[ZSync.uploads, ZSync.failures, random_enabled? && random_tm_compat_on?]
"""

SYNC_ROLLS_SOURCE = """
objects = []
File.open(ZAutosave.save_file, "rb") { |io| objects << Marshal.load(io) until io.eof? }
global = objects.find { |o| o.is_a?(PokemonGlobalMetadata) }
saved = (global && global.tm_compatibility_random) || {}
live = $PokemonGlobal.tm_compatibility_random || {}
machines = []
$PokemonBag.pockets.each_with_index do |pocket, index|
  next unless pocket.is_a?(Array) && index > 0
  pocket.each do |item, quantity|
    move = quantity > 0 ? ZSync.machine_move(item) : nil
    machines.push(move) if move && !machines.include?(move)
  end
end
ZSync.all_pokemon.select { |pokemon| MultipleForms.call("getMoveCompatibility", pokemon).nil? }.map do |pokemon|
  pairs = saved[pokemon.species] || []
  counts = machines.map { |move| pairs.select { |pair| pair[0] == move }.size }
  compatible = machines.select { |move| pairs.any? { |pair| pair[0] == move && pair[1] } }
  [pokemon.personalID, ZSync.move_ids(machines), ZSync.move_ids(compatible), counts.min || 0,
   counts.max || 0, pairs.size == (live[pokemon.species] || []).size]
end
"""

SYNC_STATUS_SOURCE = """
{
  "uploads" => ZSync.uploads,
  "failures" => ZSync.failures,
  "busy" => !ZSync.upload.nil?,
  "due" => ZSync.due,
  "outbox" => ZSync.outbox.map { |entry| entry["id"] },
  "pending" => ZSync.pending.size,
  "saves" => ZAutosave.saves,
  "party" => ZSync.living_team.size,
  "answer" => ZSync.answers.last
}
"""

SYNC_TIMING_SOURCE = """
paused = $PokemonGlobal.pause_random_species
pause_random_species
begin
  one = PokeBattle_Pokemon.new(getConst(PBSpecies, :PIKACHU), 50)
ensure
  paused ? pause_random_species : resume_random_species
end
started = Time.now
text = ZPackageJSON.encode(Array.new(%d) { ZSync.sheet_pokemon(one) })
built = Time.now
digest = ZSync.hmac_hex("key", text)
signed = Time.now
most = "x" * %d
limit = Time.now
ZSync.hmac_hex("key", most)
[text.size, ((built - started) * 1000).round, ((signed - built) * 1000).round, digest.size,
 most.size, ((Time.now - limit) * 1000).round]
"""

SYNC_STONE_SOURCE = """
state = $z_check_sync
table = $PokemonGlobal.z_placed_stones
placed = ZStones.placed.find { |item| !ZStones.on? || table[item] }
given = ZStones.on? ? table[placed] : placed
obtained = ($PokemonGlobal.z_stones_obtained ||= [])
state["stone"] = [given, $PokemonBag.pbQuantity(given)]
state["outfit"] = $Trainer.outfit
obtained.delete(given)
kernel = class << Kernel; self; end
kernel.send(:alias_method, :z_check_sync_message, :pbMessage)
kernel.send(:define_method, :pbMessage) { |*args| 0 }
begin
  picked = Kernel.pbItemBall(placed)
ensure
  kernel.send(:alias_method, :pbMessage, :z_check_sync_message)
  $Trainer.outfit = state["outfit"]
end
[picked, getConstantName(PBItems, placed), getConstantName(PBItems, given), ZAutosave.due.dup,
 ZSync.pending.map { |entry| [entry["id"], entry["kind"], entry["at"], entry["data"]] }]
"""

SYNC_CLEANUP_SOURCE = """
state = $z_check_sync
if state
  state["given"].each do |item, count|
    extra = $PokemonBag.pbQuantity(item) - count
    $PokemonBag.pbDeleteItem(item, extra) if extra > 0
  end
  if state["stone"]
    stone, count = state["stone"]
    extra = $PokemonBag.pbQuantity(stone) - count
    $PokemonBag.pbDeleteItem(stone, extra) if extra > 0
  end
  $PokemonGlobal.z_stones_obtained = state["obtained"]
  storage = $PokemonStorage
  state["made"].each do |made|
    $Trainer.party.delete_if { |mon| mon.equal?(made) }
    storage.maxBoxes.times do |box|
      storage.maxPokemon(box).times { |slot| storage[box, slot] = nil if storage[box, slot].equal?(made) }
    end
  end
  $PokemonGlobal.z_deaths = state["deaths"]
  $PokemonGlobal.z_draw_trainers = state["trainers"]
end
$z_check_sync = nil
ZSync.client = nil
ZAutosave.due.clear
ZSync.drop_pending
pbSave
$Trainer.party.size
"""


SITE_SETTINGS_STAND_IN = """
$z_check_notices ||= []
meta = class << ZSettings; self; end
meta.send(:alias_method, :z_check_announce, :announce) unless meta.method_defined?(:z_check_announce)
meta.send(:define_method, :announce) { |text| $z_check_notices.push(text) }
true
"""

SITE_SETTINGS_PUT_BACK = """
ZSettings.forget
meta = class << ZSettings; self; end
if meta.method_defined?(:z_check_announce)
  meta.send(:alias_method, :announce, :z_check_announce)
  meta.send(:remove_method, :z_check_announce)
end
$z_check_notices = nil
ZPackage.settings_version
"""


SYNC_HELD_SERIES: list[sqlite3.Row] = []


def run_sync_series() -> None:
    if SYNC_HELD_SERIES or not SYNC_DB.is_file():
        return
    rows = site_rows(
        "select number, state, finished_at from series where state = 'running' or number = ?",
        SYNC_SERIES,
    )
    if any(row["number"] == SYNC_SERIES and row["state"] == "running" for row in rows):
        return
    SYNC_HELD_SERIES.extend(rows)
    for row in rows:
        if row["number"] != SYNC_SERIES:
            site_write("update series set state = 'finished' where number = ?", row["number"])
    site_write(
        "update series set state = 'running', finished_at = null where number = ?", SYNC_SERIES
    )


def put_back_sync_series() -> None:
    held = sorted(SYNC_HELD_SERIES, key=lambda row: row["state"] == "running")
    SYNC_HELD_SERIES.clear()
    for row in held:
        site_write(
            "update series set state = ?, finished_at = ? where number = ?",
            row["state"],
            row["finished_at"],
            row["number"],
        )


def sync_player_file(session: Session, site: str | None) -> None:
    path = game_dir(session.settings) / PLAYER_FILE
    if site is None:
        path.unlink(missing_ok=True)
        put_back_sync_series()
    else:
        run_sync_series()
        eval_json(session, SITE_SETTINGS_STAND_IN)
        player = {"site": site, "series": SYNC_SERIES, "id": SYNC_KEY_ID, "key": SYNC_KEY}
        path.write_text(json.dumps(player))
    eval_json(session, "ZSync.read_player\nZSync.player.nil?")
    if site is None:
        eval_json(session, SITE_SETTINGS_PUT_BACK)


def sync_status(session: Session) -> dict[str, Any]:
    return eval_json(session, SYNC_STATUS_SOURCE)


def wait_for_sync(
    session: Session, done: Callable[[dict[str, Any]], bool], seconds: float
) -> dict[str, Any]:
    deadline = time.monotonic() + seconds
    while True:
        status = sync_status(session)
        if done(status) or time.monotonic() >= deadline:
            return status
        time.sleep(AUTOSAVE_POLL_SECONDS)


def site_rows(sql: str, *args: Any) -> list[sqlite3.Row]:
    with sqlite3.connect(f"file:{SYNC_DB}?mode=ro", uri=True) as db:
        db.row_factory = sqlite3.Row
        return db.execute(sql, args).fetchall()


def site_events(ids: list[str]) -> dict[str, sqlite3.Row]:
    rows = site_rows(
        "select e.id, e.kind, e.at, e.data from series_event e join series s on s.id = e.series_id"
        ' join "user" u on u.id = e.user_id where s.number = ? and u.name = ?',
        SYNC_SERIES,
        SYNC_PLAYER,
    )
    return {row["id"].rsplit(".", 1)[1]: row for row in rows if row["id"].rsplit(".", 1)[1] in ids}


def site_state() -> sqlite3.Row | None:
    rows = site_rows(
        "select p.state, p.state_at, p.last_event, p.synced_at from player_state p"
        ' join series s on s.id = p.series_id join "user" u on u.id = p.user_id'
        " where s.number = ? and u.name = ?",
        SYNC_SERIES,
        SYNC_PLAYER,
    )
    return rows[0] if rows else None


def sync_upload_lines(session: Session, since: int) -> list[str]:
    return log_lines(session, "package sync upload ")[since:]


def check_sync_ready(session: Session, result: CheckResult) -> dict[str, Any]:
    count = len(log_lines(session, SYNC_LINE))
    result.expect(count == 1, f"{count} '{SYNC_LINE}' log lines")
    ready = eval_json(
        session,
        "[ZPackage.applied?, $scene.is_a?(Scene_Map), ZNuzlocke.map_idle?, $Trainer.party.size]",
    )
    if ready[0] is not True or ready[1] is not True or ready[2] is not True:
        raise CheckError(f"no game set up by the package idle on a map: {ready[:3]}")
    if ready[3] > SYNC_PARTY_ROOM:
        raise CheckError(f"the party holds more than {SYNC_PARTY_ROOM}: the check adds 2")
    if not SYNC_DB.is_file() or site_state() is None:
        raise CheckError(
            f"no local site database with the seed's Series {SYNC_SERIES} at {SYNC_DB}:"
            " run the site and `npm run seed`"
        )
    sync_player_file(session, SYNC_SITE)
    status = wait_for_sync(
        session, lambda s: not s["busy"] and not s["due"] and not s["outbox"], SYNC_WAIT_SECONDS
    )
    if status["busy"] or status["due"] or status["outbox"]:
        raise CheckError(f"an earlier upload is still waiting: {status}")
    return status


def check_sync_signing(session: Session, result: CheckResult) -> None:
    key, data, want = SYNC_HMAC_VECTOR
    got = eval_json(session, f"ZSync.hmac_hex({json.dumps(key)}, {json.dumps(data)})")
    result.expect(got == want, f"HMAC-SHA256 of RFC 4231's case 2 through CNG: {got}")
    size, built, signed, length, most, limit = eval_json(
        session, SYNC_TIMING_SOURCE % (SYNC_FULL_PC, SYNC_MOST_BYTES)
    )
    result.expect(
        length == 64,
        f"{SYNC_FULL_PC} Pokémon of state ({size} bytes) built in {built} ms and signed in"
        f" {signed} ms; {most} bytes, the route's limit, signed in {limit} ms",
    )


def check_sync_stored(
    result: CheckResult, events: list[list[Any]], label: str, started: float
) -> None:
    stored = site_events([event[0] for event in events])
    for event_id, kind, at, data in events:
        row = stored.get(event_id)
        result.expect(
            row is not None
            and row["kind"] == kind
            and row["at"] == at * 1000
            and json.loads(row["data"]) == data,
            f"{label}: the site holds {kind} {event_id} at {at} with {data}: "
            f"{dict(row) if row else None}",
        )
    state = site_state()
    held = json.loads(state["state"]) if state else {}
    result.expect(
        state is not None and state["synced_at"] >= started * 1000,
        f"{label}: the player's state synced at {state['synced_at'] if state else None}",
    )
    result.see(
        f"{label}: the state holds {len(held.get('pokemon', []))} Pokémon, party "
        f"{held.get('party')}, {len(held.get('fainted', []))} fainted, last event "
        f"{state['last_event'] if state else None}"
    )


def check_sync_sheet(result: CheckResult, held: dict[str, Any]) -> None:
    caught = next((p for p in held.get("pokemon", []) if p.get("nickname") == "Sincro"), {})
    moves = caught.get("moves") or {}
    abilities = caught.get("abilities") or {}
    named = [
        *moves.get("current", []),
        *moves.get("relearner", []),
        *moves.get("tms", []),
        *abilities.get("base", []),
        *abilities.get("hidden", []),
        caught.get("ability") or "",
    ]
    result.expect(
        bool(moves.get("relearner"))
        and bool(moves.get("levels"))
        and set(moves["levels"]) <= set(moves["relearner"])
        and bool(abilities.get("base"))
        and all(SHOWDOWN_ID.match(name) for name in named),
        f"the capture's learnset {moves.get('relearner')} at {moves.get('levels')}, TM moves"
        f" {moves.get('tms')}, abilities {abilities or None}, current {caught.get('ability')}",
    )
    items = {entry["item"]: entry["showdown"] for entry in held.get("items", [])}
    tms = {entry["item"]: entry["move"] for entry in held.get("tms", [])}
    for item, showdown in SYNC_ITEMS:
        if showdown is None:
            result.expect(
                item in tms and bool(SHOWDOWN_ID.match(tms[item] or "")),
                f"the bag's {item} under tms teaching {tms.get(item)}",
            )
        else:
            result.expect(
                items.get(item) == showdown,
                f"the bag's {item} with Showdown id {items.get(item)}",
            )
    want = {row["stone"]: row["showdown"] for row in official_data()["mega_stones"]}
    stone = next((e for e in held.get("items", []) if e["item"] == SYNC_BAG_STONE), {})
    result.expect(
        bool(want.get(SYNC_BAG_STONE))
        and stone.get("showdown") == want[SYNC_BAG_STONE]
        and stone.get("pocket") == SYNC_STONE_POCKET,
        f"the bag's {SYNC_BAG_STONE} in pocket {stone.get('pocket')} with Showdown id"
        f" {stone.get('showdown')}, the data file's {want.get(SYNC_BAG_STONE)}",
    )


def check_sync_rolls(session: Session, result: CheckResult, held: dict[str, Any]) -> None:
    sent = {p.get("personalId"): p for p in [*held.get("pokemon", []), *held.get("fainted", [])]}
    rows = eval_json(session, SYNC_ROLLS_SOURCE)
    wrong = []
    for personal, machines, compatible, fewest, most, kept in rows:
        mon = sent.get(personal)
        moves = (mon or {}).get("moves") or {}
        relearner = set(moves.get("relearner", []))
        current = set(moves.get("current", []))
        want = {m for m in machines if m not in relearner and (m in current or m in compatible)}
        if mon is None or set(moves.get("tms", [])) != want or fewest != 1 or most != 1 or not kept:
            wrong.append([personal, sorted(want), moves.get("tms"), fewest, most, kept])
    result.expect(
        bool(rows) and not wrong,
        f"{len(rows)} Pokémon's sent TM moves are the rolls the save on disk holds, each bag TM"
        f" rolled once before the save and none since"
        + (f": {wrong[:SHOWN_MISMATCHES]}" if wrong else ""),
    )


def check_sync(session: Session, result: CheckResult) -> None:
    status = check_sync_ready(session, result)
    check_sync_signing(session, result)
    try:
        _, _, random_tms = eval_json(
            session,
            SYNC_SETUP_SOURCE
            % (SYNC_BAG_STONE, ruby_list([*(name for name, _ in SYNC_ITEMS), SYNC_BAG_STONE])),
        )
        result.expect(random_tms is True, f"random TM compatibility on: {random_tms}")
        started = time.time()
        since = len(log_lines(session, "package sync upload "))
        decision, due, caught = eval_json(
            session,
            f'$z_check_sync["catch"].call("{SYNC_NICKNAMES[0]}")\n'
            f'$z_check_sync["beat"].call("{SYNC_TRAINER[0]}", "{SYNC_TRAINER[1]}", {SYNC_TRAINER[2]})',
        )
        result.expect(
            len(caught) == 2 and caught[0][1] == "capture" and caught[0][3]["nickname"] == "Sincro",
            f"one capture event held until the autosave: {caught[:1]}",
        )
        trainer = caught[1][3] if len(caught) == 2 else {}
        result.expect(
            decision == 1
            and "trainer beaten" in due
            and len(caught) == 2
            and caught[1][1] == "trainer"
            and [trainer.get("type"), trainer.get("name"), trainer.get("party")]
            == list(SYNC_TRAINER)
            and bool(trainer.get("map")),
            f"{SYNC_TRAINER[1]} ({SYNC_TRAINER[0]}, party {SYNC_TRAINER[2]}) loaded and beaten:"
            f" decision {decision}, autosave due {due}, held {caught[1:]}",
        )
        done = wait_for_sync(
            session,
            lambda s: (
                s["uploads"] > status["uploads"]
                and not s["outbox"]
                and not s["busy"]
                and not s["due"]
            ),
            SYNC_WAIT_SECONDS,
        )
        lines = sync_upload_lines(session, since)
        result.expect(
            done["uploads"] == status["uploads"] + 1
            and not done["outbox"]
            and any(" by curl:" in line for line in lines),
            f"online: one upload by curl.exe answered {done['answer']}, outbox {done['outbox']}",
        )
        check_sync_stored(result, caught, "online", started)
        state = site_state()
        held = json.loads(state["state"]) if state else {}
        result.expect(
            held.get("party") == done["party"]
            and any(p.get("nickname") == "Sincro" for p in held.get("pokemon", [])),
            f"online: the state's party {held.get('party')} is the live {done['party']}, the"
            " capture in it",
        )
        check_sync_sheet(result, held)
        check_sync_rolls(session, result, held)
        sync_player_file(session, SYNC_OFFLINE_SITE)
        since = len(log_lines(session, "package sync upload "))
        before = sync_status(session)
        died = eval_json(
            session,
            '$z_check_sync["made"][0].hp = 0\n'
            "ZSync.pending.map { |e| [e['id'], e['kind'], e['at'], e['data']] }",
        )
        wait_for_sync(
            session,
            lambda s: s["failures"] > before["failures"] and not s["busy"],
            SYNC_WAIT_SECONDS,
        )
        late = eval_json(session, f'$z_check_sync["catch"].call("{SYNC_NICKNAMES[1]}")')
        wait_for_sync(session, lambda s: s["saves"] >= before["saves"] + 2, AUTOSAVE_WAIT_SECONDS)
        picked, placed, given, due, stone = eval_json(session, SYNC_STONE_SOURCE)
        result.expect(
            picked is True
            and due == ["mega stone"]
            and len(stone) == 1
            and stone[0][1] == "mega"
            and stone[0][3]["stone"] == given,
            f"the placed {placed} picked up as {given}: autosave due {due}, held {stone}",
        )
        wait_for_sync(session, lambda s: s["saves"] >= before["saves"] + 3, AUTOSAVE_WAIT_SECONDS)
        backlog = died + late + stone
        offline = sync_status(session)
        result.expect(
            offline["uploads"] == before["uploads"]
            and offline["outbox"] == [event[0] for event in backlog]
            and offline["failures"] > before["failures"],
            f"offline: {offline['failures']} failed uploads, the outbox holds"
            f" {offline['outbox']} ({[event[1] for event in backlog]})",
        )
        result.expect(
            not site_events([event[0] for event in backlog]),
            "offline: the site holds none of the backlog",
        )
        eval_json(session, "ZSync.client = :winhttp")
        started = time.time()
        sync_player_file(session, SYNC_SITE)
        done = wait_for_sync(
            session,
            lambda s: s["uploads"] > offline["uploads"] and not s["outbox"] and not s["busy"],
            SYNC_WAIT_SECONDS,
        )
        lines = sync_upload_lines(session, since)
        result.expect(
            not done["outbox"] and any(" by winhttp:" in line for line in lines),
            f"back online: the backlog sent through the WinHTTP fallback, answered"
            f" {done['answer']}, outbox {done['outbox']}",
        )
        check_sync_stored(result, backlog, "back online", started)
    finally:
        party = eval_json(session, SYNC_CLEANUP_SOURCE)
        sync_player_file(session, None)
        result.see(
            f"Pokémon, deaths, the stone, the obtained stones and {PLAYER_FILE} put back and saved"
            f" again (party {party}), the package's settings back in use"
        )


SITE_SETTINGS_STATUS_SOURCE = """
{
  "version" => ZPackage.settings_version,
  "deathThreshold" => ZPackage.settings["deathThreshold"],
  "window" => ZDraw.window(ZDraw.badges),
  "badges" => ZDraw.badges,
  "offered" => ZSettings.offered,
  "pending" => ZSettings.pending ? ZSettings.pending["version"] : nil,
  "fetches" => ZSettings.fetches,
  "applied" => ZSettings.applied,
  "refused" => ZSettings.refused.size,
  "notices" => ($z_check_notices || []).dup,
  "stored" => File.exist?(ZSettings.stored_file),
  "busy" => !ZSync.upload.nil?,
  "due" => ZAutosave.due.dup
}
"""

SITE_SETTINGS_REFUSALS_SOURCE = f"""
path = ZSettings.stored_file
text = File.open(path, "rb") {{ |io| io.read }}
match = ZSettings::STORED.match(text)
body = text[match[0].size...-1]
signature = match[1]
forged = body.sub(/"deathThreshold":\\d+/, '"deathThreshold":{SITE_SETTINGS_FORGED}')
refused = ZSettings.refused.size
r = {{}}
r["good"] = !ZSettings.accept("check", body, signature).nil?
r["forged"] = ZSettings.accept("check", forged, signature).nil?
r["wrong"] = ZSettings.accept("check", body, "0" * 64).nil?
r["unsigned"] = ZSettings.fetched(body, "HTTP/1.1 200 OK\\r\\n") == false
r["refused"] = ZSettings.refused.size - refused
held = ZPackage.settings_version
begin
  ZSync.write(path, text.sub(body, forged))
  ZPackage.use_settings(ZSettings.instance_variable_get(:@base))
  ZSettings.read_stored
  r["stored_forged"] = [ZPackage.settings_version, ZPackage.settings["deathThreshold"]]
ensure
  ZSync.write(path, text)
  ZSettings.read_stored
end
r["stored_good"] = ZPackage.settings_version
r["held"] = held
r
"""

SITE_SETTINGS_TRAINERS_SOURCE = """
$z_check_trainers ||= ($PokemonGlobal.z_draw_trainers || {}).dup
totals = {}
ZDraw.draws.each { |species, form, total, _last| totals[[species, form]] = total }
data = load_data("Data/trainers.dat").select { |t| t[3].none? { |poke| ZDraw.mega_stone?(poke[TPITEM]) } }
trainer = data[%d]
key = [ZDraw::TRAINER, trainer[0], trainer[1].to_s, trainer[4], ZDraw.badges]
($PokemonGlobal.z_draw_trainers ||= {}).delete(key) if %s
loaded = pbLoadTrainer(trainer[0], trainer[1], trainer[4])
[[getConstantName(PBTrainers, trainer[0]), trainer[1], trainer[4]],
 loaded[2].map { |poke| [getConstantName(PBSpecies, poke.species), poke.form, totals[[poke.species, poke.form]]] },
 $PokemonGlobal.z_draw_trainers[key]]
"""

SITE_SETTINGS_TRAINERS_PUT_BACK = """
$PokemonGlobal.z_draw_trainers = $z_check_trainers if $z_check_trainers
$z_check_trainers = nil
$game_temp.in_battle = false
ZSync.client = nil
true
"""


def site_settings_status(session: Session) -> dict[str, Any]:
    return eval_json(session, SITE_SETTINGS_STATUS_SOURCE)


def wait_for_settings(
    session: Session, done: Callable[[dict[str, Any]], bool], seconds: float
) -> dict[str, Any]:
    deadline = time.monotonic() + seconds
    while True:
        status = site_settings_status(session)
        if done(status) or time.monotonic() >= deadline:
            return status
        time.sleep(AUTOSAVE_POLL_SECONDS)


def site_settings_held() -> tuple[str, int, dict[str, Any]]:
    rows = site_rows(
        "select ss.series_id, ss.version, ss.settings from series_settings ss"
        " join series s on s.id = ss.series_id where s.number = ? order by ss.version desc limit 1",
        SYNC_SERIES,
    )
    if not rows:
        raise CheckError(
            f"the local site's Series {SYNC_SERIES} holds no settings: run `npm run seed`"
        )
    return rows[0]["series_id"], rows[0]["version"], json.loads(rows[0]["settings"])


def site_write(sql: str, *args: Any) -> None:
    db = sqlite3.connect(SYNC_DB, timeout=10)
    try:
        with db:
            db.execute(sql, args)
    finally:
        db.close()


def changed_windows(
    windows: list[dict[str, Any]], badges: int
) -> tuple[list[dict[str, Any]], tuple[int, int]]:
    rows = sorted(windows, key=lambda row: row["badges"])
    index = max([0, *(i for i, row in enumerate(rows) if row["badges"] <= badges)])
    low, high = (
        SITE_SETTINGS_HIGH_WINDOW
        if rows[index]["max"] < SITE_SETTINGS_HIGH_WINDOW[0]
        else SITE_SETTINGS_LOW_WINDOW
    )
    rows[index] = {**rows[index], "min": low, "max": high}
    return rows, (low, high)


def check_site_settings_refusals(session: Session, result: CheckResult) -> None:
    r = eval_json(session, SITE_SETTINGS_REFUSALS_SOURCE)
    result.expect(
        r["good"] is True
        and r["forged"] is True
        and r["wrong"] is True
        and r["unsigned"] is True
        and r["refused"] == 3,
        f"the stored copy's own bytes and signature accepted; the same signature over a death threshold"
        f" of {SITE_SETTINGS_FORGED}, a wrong signature and an answer with none refused: {r}",
    )
    result.expect(
        r["stored_forged"][0] != r["held"]
        and r["stored_forged"][1] != SITE_SETTINGS_FORGED
        and r["stored_good"] == r["held"],
        f"a forged stored copy is not read (version {r['stored_forged'][0]}, death threshold"
        f" {r['stored_forged'][1]}); the real one is again (version {r['stored_good']})",
    )


def check_site_settings(session: Session, result: CheckResult) -> None:
    check_sync_ready(session, result)
    added = None
    try:
        series_id, version, settings = site_settings_held()
        eval_json(session, f'ZAutosave.event("{SITE_SETTINGS_SAVE}")')
        first = wait_for_settings(
            session, lambda s: s["version"] == version and not s["busy"], SYNC_WAIT_SECONDS
        )
        result.expect(
            first["version"] == version and first["stored"] and len(first["notices"]) <= 1,
            f"the first answer's version {first['offered']} fetched and applied: version"
            f" {first['version']}, stored {first['stored']}, notices {first['notices']}",
        )
        if first["version"] != version:
            raise CheckError(f"the site's version {version} never reached the game: {first}")
        check_site_settings_refusals(session, result)
        name, met, pinned = eval_json(session, SITE_SETTINGS_TRAINERS_SOURCE % (0, "true"))
        result.see(f"{name} met at window {pinned}: {[m[0] for m in met]}")
        windows, window = changed_windows(settings["windows"], first["badges"])
        deaths = settings["deathThreshold"] + SITE_SETTINGS_DEATHS_STEP
        added = version + 1
        site_write(
            "insert into series_settings (series_id, version, settings) values (?, ?, ?)",
            series_id,
            added,
            json.dumps({**settings, "deathThreshold": deaths, "windows": windows}),
        )
        since = len(bridge_log(session))
        eval_json(
            session,
            "$game_temp.in_battle = true\nZSync.client = :winhttp\nZSync.instance_variable_set(:@due, true)",
        )
        held = wait_for_settings(
            session,
            lambda s: s["pending"] == added and not s["busy"],
            SITE_SETTINGS_FETCH_SECONDS,
        )
        time.sleep(SITE_SETTINGS_HOLD_SECONDS)
        still = site_settings_status(session)
        fetched = [
            line
            for line in bridge_log(session)[since:]
            if f"package sync settings fetch {held['fetches']} by " in line
        ]
        result.expect(
            len(fetched) == 1 and fetched[0].endswith(" by winhttp"),
            f"the fetch through the WinHTTP fallback: {fetched}",
        )
        result.expect(
            held["offered"] == added
            and held["pending"] == added
            and still["version"] == version
            and still["deathThreshold"] == settings["deathThreshold"],
            f"death threshold {deaths} at version {added}: offered {held['offered']}, fetched and"
            f" pending {held['pending']}, while in a battle still version {still['version']} at"
            f" death threshold {still['deathThreshold']}",
        )
        due = eval_json(
            session,
            'ZAutosave.due.push("check")\n$game_temp.in_battle = false\nZSettings.update\n'
            'kept = ZPackage.settings_version\nZAutosave.due.delete("check")\nkept',
        )
        result.expect(due == version, f"with an autosave due, still version {due}")
        done = wait_for_settings(session, lambda s: s["version"] == added, SYNC_WAIT_SECONDS)
        lines = [
            line
            for line in bridge_log(session)[since:]
            if f"package settings version {added} applied over {version}" in line
        ]
        result.expect(
            done["version"] == added
            and done["deathThreshold"] == deaths
            and done["window"] == list(window)
            and len(lines) == 1
            and "deathThreshold" in lines[0]
            and "windows" in lines[0],
            f"the running game at version {done['version']}: death threshold {done['deathThreshold']},"
            f" window {done['window']} at {done['badges']} badges; {lines}",
        )
        result.expect(
            any(str(added) in notice for notice in done["notices"]),
            f"the notice shown: {done['notices'][-1:]}",
        )
        stored = eval_json(
            session,
            'text = File.open(ZSettings.stored_file, "rb") { |io| io.read }\n'
            'ZPackageJSON.decode(text)["file"]["version"]',
        )
        result.expect(stored == added, f"the copy beside the save holds version {stored}")
        _, again, kept = eval_json(session, SITE_SETTINGS_TRAINERS_SOURCE % (0, "false"))
        result.expect(
            again == met and kept == pinned,
            f"{name}, met before, keeps its team and its window {kept}: {[m[0] for m in again]}",
        )
        other, fresh, fresh_window = eval_json(session, SITE_SETTINGS_TRAINERS_SOURCE % (1, "true"))
        result.expect(
            fresh_window == list(window)
            and all(m[2] is not None and window[0] <= m[2] <= window[1] for m in fresh),
            f"{other}, met afterwards, drawn in window {fresh_window}: {fresh}",
        )
    finally:
        if added is not None:
            site_write(
                "delete from series_settings where version = ? and series_id ="
                " (select id from series where number = ?)",
                added,
                SYNC_SERIES,
            )
        eval_json(session, SITE_SETTINGS_TRAINERS_PUT_BACK)
        sync_player_file(session, None)
        result.see(
            f"the site's version {added} deleted, the met trainers, {PLAYER_FILE} and the"
            " package's settings put back"
        )


OLD_SETTINGS_UPLOAD = "ZSync.instance_variable_set(:@due, true)\nZSync.uploads"


def site_versions() -> sqlite3.Row:
    rows = site_rows(
        "select p.settings_version, p.answered_version, p.old_settings_at, p.synced_at"
        ' from player_state p join series s on s.id = p.series_id join "user" u on u.id = p.user_id'
        " where s.number = ? and u.name = ?",
        SYNC_SERIES,
        SYNC_PLAYER,
    )
    if not rows:
        raise CheckError(f"no state of {SYNC_PLAYER} in the local site's Series {SYNC_SERIES}")
    return rows[0]


def old_settings_upload(session: Session) -> dict[str, Any]:
    uploads = eval_json(session, OLD_SETTINGS_UPLOAD)
    return wait_for_sync(
        session, lambda s: s["uploads"] > uploads and not s["busy"], SYNC_WAIT_SECONDS
    )


def versions_text(row: sqlite3.Row) -> str:
    return (
        f"running {row['settings_version']}, answered {row['answered_version']},"
        f" flagged since {row['old_settings_at']}"
    )


def check_old_settings(session: Session, result: CheckResult) -> None:
    before = site_versions()
    check_sync_ready(session, result)
    added = None
    try:
        series_id, version, settings = site_settings_held()
        eval_json(session, f'ZAutosave.event("{SITE_SETTINGS_SAVE}")')
        first = wait_for_settings(
            session, lambda s: s["version"] == version and not s["busy"], SYNC_WAIT_SECONDS
        )
        if first["version"] != version:
            raise CheckError(f"the site's version {version} never reached the game: {first}")
        old_settings_upload(session)
        level = site_versions()
        result.expect(
            level["settings_version"] == version
            and level["answered_version"] == version
            and level["old_settings_at"] is None,
            f"on the site's version {version}: {versions_text(level)}",
        )
        added = version + 1
        site_write(
            "insert into series_settings (series_id, version, settings) values (?, ?, ?)",
            series_id,
            added,
            json.dumps(settings),
        )
        eval_json(session, "$game_temp.in_battle = true")
        told = old_settings_upload(session)
        row = site_versions()
        result.expect(
            (told["answer"] or {}).get("settings") == added
            and row["settings_version"] == version
            and row["answered_version"] == added
            and row["old_settings_at"] is None,
            f"version {added} written, an upload on {version} before any answer named it is not"
            f" flagged: answered {told['answer']}, {versions_text(row)}",
        )
        held = wait_for_settings(
            session, lambda s: s["pending"] == added and not s["busy"], SITE_SETTINGS_FETCH_SECONDS
        )
        result.see(f"held in a battle: version {held['version']} in use, {held['pending']} pending")
        pushed = old_settings_upload(session)
        flagged = site_versions()
        result.expect(
            pushed["uploads"] == told["uploads"] + 1
            and pushed["failures"] == told["failures"]
            and (pushed["answer"] or {}).get("settings") == added
            and flagged["synced_at"] > row["synced_at"]
            and flagged["settings_version"] == version
            and flagged["old_settings_at"] is not None,
            f"an upload on {version} after the answer named {added} is accepted (answered"
            f" {pushed['answer']}, synced at {flagged['synced_at']}) and flags the player:"
            f" {versions_text(flagged)}",
        )
        eval_json(session, "$game_temp.in_battle = false")
        done = wait_for_settings(session, lambda s: s["version"] == added, SYNC_WAIT_SECONDS)
        old_settings_upload(session)
        cleared = site_versions()
        result.expect(
            done["version"] == added
            and cleared["settings_version"] == added
            and cleared["old_settings_at"] is None,
            f"version {added} applied in game ({done['version']}), the next upload clears the flag:"
            f" {versions_text(cleared)}",
        )
    finally:
        if added is not None:
            site_write(
                "delete from series_settings where version = ? and series_id ="
                " (select id from series where number = ?)",
                added,
                SYNC_SERIES,
            )
        site_write(
            "update player_state set settings_version = ?, answered_version = ?,"
            " old_settings_at = ? where series_id = (select id from series where number = ?)"
            ' and user_id = (select id from "user" where name = ?)',
            before["settings_version"],
            before["answered_version"],
            before["old_settings_at"],
            SYNC_SERIES,
            SYNC_PLAYER,
        )
        eval_json(session, SITE_SETTINGS_TRAINERS_PUT_BACK)
        sync_player_file(session, None)
        result.see(
            f"the site's version {added} deleted, {SYNC_PLAYER}'s versions and flag put back,"
            f" the battle flag, {PLAYER_FILE} and the package's settings put back"
        )


STRONG_SOURCE = """
r = { "events" => [] }
said = []
asked = []
kernel = class << Kernel; self; end
paused = $PokemonGlobal.pause_random_species
made = []
make = lambda do |species, level|
  pause_random_species
  begin
    mon = PokeBattle_Pokemon.new(getConst(PBSpecies, species), level)
  ensure
    paused ? pause_random_species : resume_random_species
  end
  mon.name = "Mon#{made.size}"
  made.push(mon)
  mon
end
storage = $PokemonStorage
saved_party = $Trainer.party
box_before = storage.currentBox
settings = ZPackage.settings
settings_before = settings.dup
prison_before = $PokemonGlobal.z_prison
credits_before = $PokemonGlobal.z_credits
owned_before = $Trainer.owned.clone
seen_before = $Trainer.seen.clone
pending_before = ZStrong.pending.dup
sync_before = [:@player, :@pending, :@pending_game].map { |name| [name, ZSync.instance_variable_get(name)] }
events_before = $PokemonGlobal.z_sync_events
shiny_fields = [:z_shinies, :z_shiny_badges, :z_egg_drought, :z_shiny_eggs_owed, :z_shiny_eggs_given]
shinies_before = shiny_fields.map { |name| $PokemonGlobal.send(name) }
due_before = ZAutosave.due.dup
strong = {strong}
weak = :{weak}
pre, evolved = {evolution}
mega_species, mega_stone = {mega}
banned = :{banned}
banned_pre, banned_evolved = {banned_evolution}
wiped_before = $PokemonGlobal.z_wiped_out
in_party = lambda { |mon| $Trainer.party.any? { |member| member.equal?(mon) } }
in_pc = lambda do |mon|
  found = nil
  storage.maxBoxes.times { |b| storage.maxPokemon(b).times { |i| found = [b, i] if storage[b, i].equal?(mon) } }
  found
end
row = lambda do |label, mon, out|
  slot = in_pc.call(mon)
  r["events"].push([label, ZSync.pending.map { |entry| [entry["kind"], entry["data"]["nickname"], entry["data"]["pc"], ZSync.all_pokemon.size] }])
  ZSync.drop_pending
  [label, out.to_s, mon.name, in_party.call(mon), slot ? storage[slot[0]].name : nil, said.dup, asked.dup, $Trainer.party.size]
end
bscene = PokeBattle_DebugSceneNoGraphics.new
[:pbDisplayMessage, :pbHPChanged, :pbDamageAnimation, :pbAnimation, :pbCommonAnimation, :pbFainted, :pbRefresh].each do |quiet|
  bscene.instance_eval { (class << self; self; end).send(:define_method, quiet) { |*args| nil } }
end
(class << bscene; self; end).send(:define_method, :pbDisplayPausedMessage) { |message| said.push(message.to_s) }
(class << bscene; self; end).send(:define_method, :pbNameEntry) { |helptext, pokemon| "{nickname}" }
pc_scene = Object.new
(class << pc_scene; self; end).send(:define_method, :pbDisplay) { |message| said.push(message.to_s) }
(class << pc_scene; self; end).send(:define_method, :pbShowCommands) { |message, commands| asked.push(message.to_s); 0 }
(class << pc_scene; self; end).send(:define_method, :pbWithdraw) { |*args| nil }
(class << pc_scene; self; end).send(:define_method, :pbRefresh) { nil }
[:pbPlace, :pbSwap, :pbHold].each { |quiet| (class << pc_scene; self; end).send(:define_method, quiet) { |*args| nil } }
scenes = []
opened = []
Object.send(:alias_method, :z_check_enter_name, :z_nicknames_enter_pokemon_name)
Object.send(:define_method, :z_nicknames_enter_pokemon_name) { |*args| "Regalo" }
Object.send(:alias_method, :z_check_hatch_animation, :pbHatchAnimation)
Object.send(:define_method, :pbHatchAnimation) { |*args| true }
Object.send(:alias_method, :z_check_evolution_check, :z_strong_evolution_check)
Object.send(:define_method, :z_strong_evolution_check) { |levels| scenes.each { |scene| scene.pbEvolution } }
Object.send(:alias_method, :z_check_fade_out_in, :pbFadeOutIn)
Object.send(:define_method, :pbFadeOutIn) { |*args, &block| block.call }
kernel.send(:alias_method, :z_check_message, :pbMessage)
kernel.send(:define_method, :pbMessage) { |message, *rest| said.push(message.to_s); 0 }
kernel.send(:alias_method, :z_check_confirm, :pbConfirmMessage)
kernel.send(:define_method, :pbConfirmMessage) { |message, *rest| asked.push(message.to_s); false }
PokemonEvolutionScene.send(:alias_method, :z_check_evolution, :z_strong_evolution)
PokemonEvolutionScene.send(:define_method, :z_strong_evolution) do |*args|
  into = instance_variable_get(:@z_check_into)
  if into
    @pokemon.species = getConst(PBSpecies, into)
    @pokemon.calcStats
  end
end
ZSync.instance_variable_set(:@player, { "site" => "", "series" => 0, "id" => "", "key" => "" })
ZSync.drop_pending
begin
  $PokemonGlobal.z_credits = false
  catch = lambda do |label, members, mon|
    $Trainer.party = members
    said.clear
    asked.clear
    battle = PokeBattle_Battle.new(bscene, [make.call(weak, 20)], [mon], $Trainer, nil)
    battle.internalbattle = true
    battle.pbStorePokemon(mon)
    row.call(label, mon, "")
  end
  gift = lambda do |label, members, mon|
    $Trainer.party = members
    said.clear
    asked.clear
    out = send(:pbAddToParty, mon)
    row.call(label, mon, out)
  end
  evolve = lambda do |label, members, mons, into|
    $Trainer.party = members
    said.clear
    asked.clear
    scenes.clear
    mons.each do |mon|
      scene = PokemonEvolutionScene.allocate
      scene.instance_variable_set(:@pokemon, mon)
      scene.instance_variable_set(:@z_check_into, into)
      scenes.push(scene)
    end
    send(:pbEvolutionCheck, [])
    mons.map { |mon| row.call(label, mon, getConstantName(PBSpecies, mon.species)) }
  end
  s = lambda { strong.map { |species| make.call(species, 50) } }
  rows = []
  a, b, c = s.call
  rows.push(catch.call("catch a third", [a, b, make.call(weak, 10)], c))
  a, b, c = s.call
  full = [a, b]
  4.times { full.push(make.call(weak, 10)) }
  rows.push(catch.call("catch a third into a full party", full, c))
  a, b, c = s.call
  c.makeShiny
  rows.push(catch.call("catch a shiny third", [a, b], c))
  a, b, c = s.call
  rows.push(catch.call("catch a second", [a, make.call(weak, 10)], b))
  a, b, c = s.call
  rows.push(catch.call("catch a weak one with two", [a, b], make.call(weak, 10)))
  a, b, c = s.call
  pidgeot = make.call(mega_species, 50)
  pidgeot.setItem(getConst(PBItems, mega_stone))
  pidgeot.form = MultipleForms.call("getMegaForm", pidgeot)
  r["mega"] = [pidgeot.isMega?, pidgeot.baseStats.inject(0) { |sum, stat| sum + stat }, ZStrong.total(pidgeot)]
  rows.push(catch.call("catch beside a Mega", [a, pidgeot], b))
  a, b, c = s.call
  rows.push(gift.call("gift a third", [a, b], c))
  a, b, c = s.call
  rows.push(gift.call("gift a second", [a], b))
  a, b, c = s.call
  egg = make.call(strong[2], 1)
  egg.eggsteps = 1
  $Trainer.party = [a, b, egg]
  said.clear
  asked.clear
  egg.eggsteps = 0
  send(:pbHatch, egg)
  r["hatch_pending"] = [ZStrong.pending.any? { |mon| mon.equal?(egg) }, in_party.call(egg)]
  ZStrong.send_pending
  rows.push(row.call("hatch a third", egg, ""))
  a, b, c = s.call
  baby = make.call(pre, 40)
  rows.concat(evolve.call("evolve into a third", [a, b, baby], [baby], evolved))
  a, b, c = s.call
  baby = make.call(pre, 40)
  rows.concat(evolve.call("evolve into a second", [a, baby], [baby], evolved))
  a, b, c = s.call
  baby = make.call(pre, 40)
  rows.concat(evolve.call("evolution cancelled", [a, b, baby], [baby], nil))
  a, b, c = s.call
  first = make.call(pre, 40)
  second = make.call(pre, 40)
  rows.concat(evolve.call("two evolve at once", [a, first, second], [first, second], evolved))
  a, b, c = s.call
  settings["strongPerTeam"] = 1
  rows.push(catch.call("catch a second with strongPerTeam 1", [a, make.call(weak, 10)], b))
  settings.replace(settings_before)
  a, b, c = s.call
  settings["strongFrom"] = ZStrong.total(a) + 1
  rows.push(catch.call("catch a third with strongFrom above the first", [a, b], c))
  settings.replace(settings_before)
  a, b, c = s.call
  $PokemonGlobal.z_prison = true
  rows.push(catch.call("catch a third in the prison", [a, b], c))
  $PokemonGlobal.z_prison = prison_before
  r["steps"] = rows
  pc = lambda do |label, members, command, action|
    $Trainer.party = members
    said.clear
    asked.clear
    screen = PokemonStorageScreen.new(pc_scene, storage)
    out = nil
    (class << screen; self; end).send(:define_method, :z_strong_start_screen) { |given| out = action.call(self) }
    screen.pbStartScreen(command)
    [label, out, said.dup, asked.dup, $Trainer.party.size]
  end
  leave = lambda { |screen| [screen.pbConfirm(_INTL(ZStrong::LEAVE)), screen.pbConfirm(_INTL(ZStrong::MORE_CHANGES))] }
  pcs = []
  a, b, c = s.call
  pcs.push(pc.call("organise with a third", [a, b, c], 2, leave))
  pcs.push(pc.call("organise with two", [a, b], 2, leave))
  pcs.push(pc.call("withdraw with a third", [a, b, c], 0, leave))
  storage.pbStoreCaught(c)
  slot = in_pc.call(c)
  pcs.push(pc.call("withdraw a third", [a, b], 0, lambda { |screen| [screen.pbWithdraw(slot, nil), !in_pc.call(c).nil?] }))
  pcs.push(pc.call("withdraw a second", [a, make.call(weak, 10)], 0, lambda { |screen| [screen.pbWithdraw(slot, nil), in_party.call(c)] }))
  storage.pbStoreCaught(c)
  slot = in_pc.call(c)
  pcs.push(pc.call("organise: withdraw a third, then leave", [a, b], 2, lambda { |screen| [screen.pbWithdraw(slot, nil), screen.pbConfirm(_INTL(ZStrong::LEAVE))] }))
  r["pc"] = pcs
  PokemonStorageScreen.send(:alias_method, :z_check_start_screen, :pbStartScreen)
  PokemonStorageScreen.send(:define_method, :pbStartScreen) do |command|
    opened.push(command)
    $Trainer.party.pop if opened.size == 2
  end
  begin
    nets = []
    [true, false].each do |jailed|
      $PokemonGlobal.z_prison = jailed
      a, b, c = s.call
      $Trainer.party = [a, b, c]
      opened.clear
      said.clear
      idle = ZNuzlocke.map_idle?
      ZStrong.after_map
      nets.push([jailed, idle, opened.dup, said.dup, $Trainer.party.size])
    end
    r["net"] = nets
    bans = {}
    PokemonStorageScreen.send(:define_method, :pbStartScreen) { |command| opened.push(command) }
    a, b, c = s.call
    big = make.call(banned, 50)
    bans["gift"] = gift.call("gift a banned one", [a], big)
    baby = make.call(banned_pre, 50)
    other = make.call(weak, 10)
    bans["evolution"] = evolve.call("evolve into a banned one", [other, baby], [baby], banned_evolved)[0]
    big = make.call(banned, 50)
    other = make.call(weak, 10)
    $Trainer.party = [a, b, other, big]
    said.clear
    opened.clear
    ZStrong.after_map
    bans["sweep"] = row.call("a banned one put in the party", big, opened.size)
    settings["catchMax"] = ZStrong.total(a) - 1
    $Trainer.party = [other, a]
    said.clear
    ZStrong.after_map
    bans["lowered"] = row.call("one above a lowered catchMax", a, settings["catchMax"])
    settings.replace(settings_before)
    egg = make.call(banned, 1)
    egg.eggsteps = 10
    $Trainer.party = [other, egg]
    said.clear
    ZStrong.after_map
    bans["egg"] = [in_party.call(egg), said.dup]
    big = make.call(banned, 50)
    $Trainer.party = [other, big]
    said.clear
    $PokemonGlobal.z_prison = true
    ZStrong.after_map
    $PokemonGlobal.z_prison = prison_before
    bans["prison"] = [in_party.call(big), said.dup]
    lent_before = $game_variables[ZSync::PARTY_VARIABLE]
    $game_variables[ZSync::PARTY_VARIABLE] = [other]
    ZStrong.after_map
    bans["lent"] = [in_party.call(big), said.dup]
    $game_variables[ZSync::PARTY_VARIABLE] = lent_before
    big = make.call(banned, 50)
    storage.pbStoreCaught(big)
    slot = in_pc.call(big)
    fresh = lambda do
      said.clear
      PokemonStorageScreen.new(pc_scene, storage)
    end
    $Trainer.party = [other]
    [0, 2].each do |command|
      screen = fresh.call
      screen.instance_variable_set(:@z_strong_command, command)
      out = screen.pbWithdraw(slot, nil)
      bans["withdraw #{command}"] = [big.name, out, in_party.call(big), said.dup]
    end
    $PokemonGlobal.z_prison = true
    out = fresh.call.pbWithdraw(slot, nil)
    bans["withdraw in the prison"] = [big.name, out, in_party.call(big), said.dup]
    $PokemonGlobal.z_prison = prison_before
    screen = fresh.call
    screen.pbHold(slot)
    out = screen.pbPlace([-1, 1])
    bans["place"] = [big.name, out, in_party.call(big), said.dup]
    said.clear
    out = screen.pbSwap([-1, 0])
    bans["swap"] = [big.name, out, in_party.call(big), said.dup]
    said.clear
    screen.pbPlace(slot)
    bans["put back"] = [big.name, in_pc.call(big) == slot, screen.pbHeldPokemon.nil?, said.dup]
    storage_meta = class << storage; self; end
    storage_meta.send(:define_method, :full?) { opened.empty? }
    begin
      big = make.call(banned, 50)
      $Trainer.party = [other, big]
      said.clear
      opened.clear
      ZStrong.after_map
      bans["full"] = row.call("a banned one with the PC full", big, opened.dup.inspect)
      opened.clear
      gifts = class << ZGifts; self; end
      gifts.send(:alias_method, :z_check_built, :built)
      gifts.send(:define_method, :built) { |action| big }
      $Trainer.party = [other]
      bans["gift with the PC full"] = ZGifts.give_pokemon({ "id" => "check" })
    ensure
      gifts.send(:alias_method, :built, :z_check_built) if gifts
      storage_meta.send(:remove_method, :full?)
    end
    living = class << ZNuzlocke; self; end
    living.send(:alias_method, :z_check_living, :living_in_storage)
    big = make.call(banned, 50)
    count = ZNuzlocke.living_in_storage
    storage.pbStoreCaught(big)
    bans["living"] = [count, ZNuzlocke.living_in_storage]
    bans["only"] = [0, 1].map do |left|
      living.send(:define_method, :living_in_storage) { left }
      $PokemonGlobal.z_wiped_out = nil
      ZSync.drop_pending
      big = make.call(banned, 50)
      $Trainer.party = [big]
      said.clear
      opened.clear
      ZStrong.after_map
      alone = [$Trainer.party.size, ZNuzlocke.wiped?]
      PokemonStorageScreen.send(:define_method, :pbStartScreen) do |command|
        opened.push(command)
        $Trainer.party.push(other) if opened.size == 2
      end
      ZNuzlocke.after_wipe
      held = ZNuzlocke.battles_held?
      $Trainer.party = [big, other]
      ZStrong.after_map
      ZNuzlocke.after_wipe
      [big.name, alone, said.dup, opened.dup, held, ZNuzlocke.battles_held?, in_party.call(big), ZSync.pending.map { |entry| entry["kind"] }]
    end
    $Trainer.party = []
    bans["no party yet"] = ZNuzlocke.wiped?
    living.send(:alias_method, :living_in_storage, :z_check_living)
    r["bans"] = bans
  ensure
    PokemonStorageScreen.send(:alias_method, :pbStartScreen, :z_check_start_screen)
  end
ensure
  Object.send(:alias_method, :z_nicknames_enter_pokemon_name, :z_check_enter_name)
  Object.send(:alias_method, :pbHatchAnimation, :z_check_hatch_animation)
  Object.send(:alias_method, :z_strong_evolution_check, :z_check_evolution_check)
  Object.send(:alias_method, :pbFadeOutIn, :z_check_fade_out_in)
  Object.send(:private, :z_nicknames_enter_pokemon_name, :pbHatchAnimation, :z_strong_evolution_check, :pbFadeOutIn)
  kernel.send(:alias_method, :pbMessage, :z_check_message)
  kernel.send(:alias_method, :pbConfirmMessage, :z_check_confirm)
  PokemonEvolutionScene.send(:alias_method, :z_strong_evolution, :z_check_evolution)
  $Trainer.party = saved_party
  storage.maxBoxes.times do |b|
    storage.maxPokemon(b).times { |i| storage[b, i] = nil if made.any? { |mon| mon.equal?(storage[b, i]) } }
  end
  storage.currentBox = box_before
  settings.replace(settings_before)
  $PokemonGlobal.z_prison = prison_before
  $PokemonGlobal.z_wiped_out = wiped_before
  $PokemonGlobal.z_credits = credits_before
  $Trainer.owned = owned_before
  $Trainer.seen = seen_before
  ZStrong.pending.replace(pending_before)
  sync_before.each { |name, value| ZSync.instance_variable_set(name, value) }
  $PokemonGlobal.z_sync_events = events_before
  shiny_fields.each_with_index { |name, index| $PokemonGlobal.send("#{name}=", shinies_before[index]) }
  ZAutosave.due.replace(due_before)
end
r["party"] = [saved_party.size, $Trainer.party.size]
r["credits"] = $PokemonGlobal.z_credits == credits_before
r["left"] = made.count { |mon| $Trainer.party.any? { |member| member.equal?(mon) } }
r
"""


def strong_picks() -> dict[str, Any]:
    data = official_data()
    settings = default_settings()["settings"]
    low, high = settings["strongFrom"], settings["catchMax"]
    species = data["species"]
    totals = {(e["species"], e["form"]): sum(e["stats"]) for e in species}
    plain = [e for e in species if e["form"] == 0 and not e["mega"] and not e["battle_only"]]
    strong = [e["species"] for e in plain if low <= sum(e["stats"]) <= high][:3]
    weak = next(e["species"] for e in plain if sum(e["stats"]) < low and not e["evolves_from"])
    evolution = next(
        (e["evolves_from"], e["species"])
        for e in plain
        if low <= sum(e["stats"]) <= high
        and e["evolves_from"]
        and totals[(e["evolves_from"], 0)] < low
    )
    stones = {(s["species"], s["form"]): s["stone"] for s in data["mega_stones"]}
    mega = next(
        (
            e["species"],
            stones[(e["species"], e["form"])],
            sum(e["stats"]),
            totals[(e["species"], 0)],
        )
        for e in species
        if e["mega"]
        and (e["species"], e["form"]) in stones
        and low <= sum(e["stats"]) <= high
        and totals[(e["species"], 0)] < low
    )
    banned = next(e["species"] for e in plain if sum(e["stats"]) > high)
    banned_evolution = next(
        (e["evolves_from"], e["species"])
        for e in plain
        if sum(e["stats"]) > high and e["evolves_from"] and totals[(e["evolves_from"], 0)] < low
    )
    return {
        "banned": banned,
        "banned_evolution": banned_evolution,
        "low": low,
        "high": high,
        "limit": settings["strongPerTeam"],
        "strong": strong,
        "totals": [totals[(name, 0)] for name in strong],
        "weak": weak,
        "evolution": evolution,
        "mega": mega,
    }


def strong_source(picks: dict[str, Any]) -> str:
    pre, evolved = picks["evolution"]
    mega_species, stone = picks["mega"][:2]
    return (
        STRONG_SOURCE.replace(
            "{strong}", "[" + ", ".join(f":{name}" for name in picks["strong"]) + "]"
        )
        .replace("{weak}", picks["weak"])
        .replace("{banned}", picks["banned"])
        .replace("{banned_evolution}", ", ".join(f":{x}" for x in picks["banned_evolution"]))
        .replace("{nickname}", STRONG_NICKNAME)
        .replace("{evolution}", f":{pre}, :{evolved}")
        .replace("{mega}", f":{mega_species}, :{stone}")
    )


def strong_text(template: str, *values: Any) -> str:
    for index, value in enumerate(values, start=1):
        template = template.replace(f"{{{index}}}", str(value))
    return template


def check_banned_party(result: CheckResult, bans: dict[str, Any], high: int) -> None:
    def sent(name: str, box: str | None) -> str:
        return strong_text(STRONG_BANNED_SENT, name, box, high)

    for label in ("gift", "evolution", "sweep", "full"):
        case, out, name, in_party, box, said, asked, size = bans[label]
        wanted = [sent(name, box)]
        if label == "gift":
            said = said[-1:]
        if label == "full":
            wanted.insert(0, strong_text(STRONG_BANNED_FULL, name, high))
        result.expect(
            not in_party and box is not None and said == wanted and not asked,
            f"{case}: {name} sent to box {box!r}, {size} left in the party, opened {out}: {said}",
        )
    case, lowered, name, in_party, box, said, _, _ = bans["lowered"]
    result.expect(
        not in_party and said == [strong_text(STRONG_BANNED_SENT, name, box, lowered)],
        f"{case} ({lowered}): {said}",
    )
    result.expect(bans["full"][1] == "[2]", "with the PC full it opens once, until it has room")
    for label in ("egg", "prison", "lent"):
        stays, said = bans[label]
        result.expect(stays and not said, f"{label}: a banned one is left where it is")
    for label in ("withdraw 0", "withdraw 2", "withdraw in the prison", "place", "swap"):
        name, out, in_party, said = bans[label]
        result.expect(
            out is False
            and not in_party
            and said == [strong_text(STRONG_BANNED_REFUSED, name, high)],
            f"PC, {label}: refused, {said}",
        )
    name, back, free, said = bans["put back"]
    result.expect(back and free and not said, f"PC: {name} held can be put back in its box")
    result.expect(
        bans["gift with the PC full"] == "no room in the PC, where one above the line goes",
        f"a gift with the PC full: {bans['gift with the PC full']}",
    )
    before, after = bans["living"]
    result.expect(before == after, f"one in the PC is not counted to play on: {before}, {after}")
    for living, row in enumerate(bans["only"]):
        name, (size, wiped), said, opened, held, again, stays, kinds = row
        alone = strong_text(STRONG_BANNED_ALONE, name, high)
        if living:
            fine = opened == [2, 2] and said[:2] == [alone] * 2 and not held and not kinds
        else:
            fine = opened == [] and held and kinds == ["wipe"]
        result.expect(
            size == 1 and wiped and fine and not again and not stays,
            f"the party's only one, {living} living in the PC: said {said}, PC opened {opened},"
            f" battles held {held} and {again} once one is back, events {kinds}",
        )
    result.expect(bans["no party yet"] is False, "an empty party before the starter is not a wipe")


def check_strong_party(session: Session, result: CheckResult) -> None:
    count = len(log_lines(session, STRONG_LINE))
    result.expect(count == 1, f"{count} '{STRONG_LINE}' log lines")
    if eval_json(session, "ZPackage.applied?") is not True:
        raise CheckError("no game set up by the package is loaded")
    picks = strong_picks()
    low, high, limit = picks["low"], picks["high"], picks["limit"]
    line = eval_json(session, "ZStrong.line")
    result.expect(
        line == [low, high, limit],
        f"the line read from the settings: strongFrom, catchMax, strongPerTeam {line}",
    )
    result.see(
        f"strong {picks['strong']} ({picks['totals']}), weak {picks['weak']}, "
        f"evolution {' → '.join(picks['evolution'])}, Mega {picks['mega'][0]} with {picks['mega'][1]}"
    )
    sent_before = len([x for x in bridge_log(session) if STRONG_SENT_LINE.search(x)])
    read = eval_json(session, strong_source(picks))

    def sent(name: str, box: str | None, cap: int = limit) -> str:
        return strong_text(STRONG_SENT, name, box, cap, low, high)

    rows: dict[str, list[list[Any]]] = {}
    for row in read["steps"]:
        rows.setdefault(row[0], []).append(row[1:])

    def placed(label: str, index: int, party: bool, cap: int = limit) -> None:
        out, name, in_party, box, said, asked, _ = rows[label][index]
        if party:
            result.expect(
                in_party
                and box is None
                and not any(x.startswith(f"{name} fue enviado") for x in said),
                f"{label}: {name} stays in the party ({out})",
            )
        else:
            result.expect(
                not in_party and box is not None and sent(name, box, cap) in said and not asked,
                f"{label}: {name} sent to box {box!r} with the message, no question asked {asked}",
            )

    placed("catch a third", 0, False)
    placed("catch a third into a full party", 0, False)
    placed("catch a shiny third", 0, False)
    placed("catch a second", 0, True)
    placed("catch a weak one with two", 0, True)
    is_mega, mega_total, counted = read["mega"]
    result.expect(
        is_mega and mega_total == picks["mega"][2] and counted == picks["mega"][3],
        f"a Mega {picks['mega'][0]} ({mega_total}) counts by its base form: {counted}",
    )
    placed("catch beside a Mega", 0, True)
    placed("gift a third", 0, False)
    placed("gift a second", 0, True)
    pending, waiting = read["hatch_pending"]
    result.expect(pending and waiting, "a hatch waits in the party until the map is idle")
    placed("hatch a third", 0, False)
    pre, evolved = picks["evolution"]
    for label, index, party, species in (
        ("evolve into a third", 0, False, evolved),
        ("evolve into a second", 0, True, evolved),
        ("evolution cancelled", 0, True, pre),
        ("two evolve at once", 0, True, evolved),
        ("two evolve at once", 1, False, evolved),
    ):
        result.expect(rows[label][index][0] == species, f"{label}: species {rows[label][index][0]}")
        placed(label, index, party)
    placed("catch a second with strongPerTeam 1", 0, False, 1)
    raised = picks["totals"][0] + 1
    counted = sum(1 for total in picks["totals"][:2] if raised <= total <= high)
    joins = not (raised <= picks["totals"][2] <= high and counted >= limit)
    placed("catch a third with strongFrom above the first", 0, joins)
    placed("catch a third in the prison", 0, True)
    for label, events in read["events"]:
        captures = [entry[1:] for entry in events if entry[0] == "capture"]
        if label.startswith("catch"):
            name = rows[label][0][1]
            result.expect(
                len(captures) == 1
                and captures[0][0] == name == STRONG_NICKNAME
                and captures[0][1] == captures[0][2],
                f"{label}: one capture event, nickname and PC size {captures}",
            )
        else:
            result.expect(not captures, f"{label}: no capture event {captures}")
        if label == "catch a shiny third":
            shinies = [entry for entry in events if entry[0] == "shiny"]
            result.expect(len(shinies) == 1, f"{label}: {len(shinies)} shiny event beside it")
    leave, more = STRONG_LEAVE, STRONG_MORE_CHANGES
    exit_refused = strong_text(STRONG_EXIT_REFUSED, limit, low, high)
    withdraw_refused = strong_text(STRONG_WITHDRAW_REFUSED, limit, low, high)
    expected_pc = {
        "organise with a third": ([False, True], [exit_refused] * 2, []),
        "organise with two": ([True, True], [], [leave, more]),
        "withdraw with a third": ([True, True], [], [leave, more]),
        "withdraw a third": ([False, True], [withdraw_refused], []),
        "withdraw a second": ([True, True], [], []),
        "organise: withdraw a third, then leave": ([True, False], [exit_refused], []),
    }
    for label, out, said, asked, size in read["pc"]:
        want = expected_pc[label]
        result.expect(
            (out, said, asked) == want,
            f"PC, {label}: answers {out}, said {said}, asked {asked} (party {size})",
        )
    over = strong_text(STRONG_OVER, limit, low, high)
    for jailed, idle, opened, said, size in read["net"]:
        if jailed:
            result.expect(
                not opened and not said, f"a third in the party in the prison: nothing ({opened})"
            )
        else:
            result.expect(
                idle and opened == [2, 2] and said == [over] * 2 and size == limit,
                f"a third in the party on the idle map ({idle}): the message and the PC in Organise mode "
                f"{opened}, until the party holds {size}",
            )
    check_banned_party(result, read["bans"], high)
    lines = [x for x in bridge_log(session) if STRONG_SENT_LINE.search(x)][sent_before:]
    hows = [match.group(3) for x in lines if (match := STRONG_SENT_LINE.search(x))]
    want_hows = ["catch", "catch", "catch", "gift", *["evolution or hatch"] * 3, "catch"]
    result.expect(hows == want_hows, f"{len(hows)} 'sent to box' log lines: {hows}")
    before_party, after_party = read["party"]
    result.expect(
        before_party == after_party and read["credits"] and read["left"] == 0,
        f"party {before_party} → {after_party} put back, the check's Pokémon gone from party and PC",
    )


LEVEL_CAPS_SOURCE = """
r = {}
said = []
kernel = class << Kernel; self; end
paused = $PokemonGlobal.pause_random_species
make = lambda do |species, level|
  pause_random_species
  begin
    PokeBattle_Pokemon.new(getConst(PBSpecies, species), level)
  ensure
    paused ? pause_random_species : resume_random_species
  end
end
settings = ZPackage.settings
caps_before = settings["levelCaps"].dup
badges_before = $Trainer.badges.dup
daycare_before = $PokemonGlobal.daycare.map { |slot| slot.dup }
candy = getConst(PBItems, :RARECANDY)
candies_before = $PokemonBag.pbQuantity(candy)
party_before = $Trainer.party
due_before = ZAutosave.due.dup
shiny_fields = [:z_shinies, :z_shiny_badges, :z_egg_drought, :z_shiny_eggs_owed, :z_shiny_eggs_given]
shinies_before = shiny_fields.map { |name| $PokemonGlobal.send(name) }
gym_levels = ZLevelCaps::GYM_LEVELS.map { |name| Object.const_get(name) }
start = lambda { |mon, level| PBExperience.pbGetStartExperience(level, mon.growthrate) }
badges = lambda { |count| $Trainer.instance_variable_set(:@badges, Array.new(count, true)) }
bscene = PokeBattle_DebugSceneNoGraphics.new
[:pbDisplayMessage, :pbHPChanged, :pbDamageAnimation, :pbAnimation, :pbCommonAnimation, :pbFainted, :pbRefresh,
 :pbEXPBar, :pbLevelUp].each do |quiet|
  bscene.instance_eval { (class << self; self; end).send(:define_method, quiet) { |*args| nil } }
end
(class << bscene; self; end).send(:define_method, :pbDisplayPausedMessage) { |message| said.push(message.to_s) }
scene = Object.new
(class << scene; self; end).send(:define_method, :pbDisplay) { |message| said.push(message.to_s) }
[:pbRefresh, :pbHardRefresh, :pbClearAnnotations].each do |quiet|
  (class << scene; self; end).send(:define_method, quiet) { |*args| nil }
end
chosen = []
chooser_public = Object.public_method_defined?(:pbChooseNumber)
Object.send(:alias_method, :z_check_choose_number, :pbChooseNumber)
Object.send(:define_method, :pbChooseNumber) { |window, params| chosen.push(params.maxNumber); params.maxNumber }
Object.send(:public, :pbChooseNumber)
Object.send(:alias_method, :z_check_top_right_window, :pbTopRightWindow)
Object.send(:define_method, :pbTopRightWindow) { |*args| nil }
Object.send(:alias_method, :z_check_check_evolution, :pbCheckEvolution)
evolving = false
Object.send(:define_method, :pbCheckEvolution) { |*args| evolving ? z_check_check_evolution(*args) : 0 }
Object.send(:alias_method, :z_check_fade_with_music, :pbFadeOutInWithMusic)
Object.send(:define_method, :pbFadeOutInWithMusic) { |*args, &block| block.call }
scenes = []
cancelled = false
PokemonEvolutionScene.send(:alias_method, :z_check_start_screen, :pbStartScreen)
PokemonEvolutionScene.send(:alias_method, :z_check_end_screen, :pbEndScreen)
PokemonEvolutionScene.send(:alias_method, :z_check_evolution, :z_strong_evolution)
PokemonEvolutionScene.send(:define_method, :pbStartScreen) do |pokemon, species|
  @pokemon = pokemon
  @newspecies = species
  scenes.push(getConstantName(PBSpecies, species))
end
PokemonEvolutionScene.send(:define_method, :pbEndScreen) { scenes.push("end") }
PokemonEvolutionScene.send(:define_method, :z_strong_evolution) do |*args|
  unless cancelled
    @pokemon.species = @newspecies
    @pokemon.calcStats
  end
end
storage = $PokemonStorage
box_before = storage.currentBox
pending_before = ZStrong.pending.dup
owned_before = $Trainer.owned.clone
seen_before = $Trainer.seen.clone
made = []
Object.send(:alias_method, :z_check_learn_move, :pbLearnMove)
Object.send(:define_method, :pbLearnMove) { |*args| true }
kernel.send(:alias_method, :z_check_message, :pbMessage)
kernel.send(:define_method, :pbMessage) { |message, *rest| said.push(message.to_s); 0 }
begin
  r["leaders"] = ZLevelCaps.leaders
  r["gym_levels"] = gym_levels
  r["per_badges"] = (0..settings["levelCaps"].size).map { |count| badges.call(count); ZLevelCaps.cap }
  settings["levelCaps"] = Array.new(caps_before.size, nil)
  r["unset"] = (0..settings["levelCaps"].size).map { |count| badges.call(count); ZLevelCaps.cap }
  settings["levelCaps"] = caps_before.dup
  badges.call(0)
  cap = ZLevelCaps.cap
  r["cap"] = cap
  fight = lambda do |label, mon, recapture|
    foe = make.call(:{foe}, {foe_level})
    battle = PokeBattle_Battle.new(bscene, [mon], [foe], $Trainer, nil)
    (class << battle; self; end).send(:define_method, :pbLearnMove) { |*args| nil }
    bscene.pbStartBattle(battle)
    battle.battlers[0].pbInitialize(mon, 0, false)
    battle.battlers[1].pbInitialize(foe, 0, false)
    battle.battlers[1].participants = [0]
    said.clear
    before = [mon.level, mon.exp]
    recapture ? battle.pbGainExpOneR(0, battle.battlers[1], 1, 0, false) : battle.pbGainExpOne(0, battle.battlers[1], 1, 0, false)
    [label, before, [mon.level, mon.exp], said.dup]
  end
  rows = []
  mon = make.call(:{species}, cap)
  mon.exp = start.call(mon, cap) + 5
  rows.push(fight.call("at the cap", mon, false) + [start.call(mon, cap)])
  mon = make.call(:{species}, cap - 1)
  mon.exp = start.call(mon, cap) - 1
  rows.push(fight.call("one point below the cap", mon, false) + [start.call(mon, cap)])
  mon = make.call(:{species}, cap - 5)
  rows.push(fight.call("five levels below the cap", mon, false) + [start.call(mon, cap)])
  mon = make.call(:{species}, cap)
  rows.push(fight.call("at the cap, a capture's experience", mon, true) + [start.call(mon, cap)])
  raised = gym_levels[0] + {room}
  settings["levelCaps"][0] = raised
  mon = make.call(:{species}, gym_levels[0])
  rows.push(fight.call("at Z's own cap with the setting above it", mon, false) + [start.call(mon, raised)])
  r["raised"] = [raised, ZLevelCaps.cap]
  settings["levelCaps"][0] = nil
  mon = make.call(:{species}, r["leaders"][0])
  rows.push(fight.call("at an unset cap", mon, false) + [start.call(mon, r["leaders"][0])])
  settings["levelCaps"] = caps_before.dup
  r["fights"] = rows
  r["gym_levels_after"] = ZLevelCaps::GYM_LEVELS.map { |name| Object.const_get(name) }
  candies = []
  use = lambda do |label, mon, count|
    $PokemonBag.pbDeleteItem(candy, $PokemonBag.pbQuantity(candy)) if $PokemonBag.pbQuantity(candy) > 0
    $PokemonBag.pbStoreItem(candy, count)
    said.clear
    chosen.clear
    before = mon.level
    $Trainer.party = [mon]
    out = pbUseItemOnPokemon(candy, mon, scene)
    $Trainer.party = party_before
    [label, out, before, mon.level, $PokemonBag.pbQuantity(candy), chosen.dup, said.dup]
  end
  candies.push(use.call("{room} levels below the cap", make.call(:{species}, cap - {room}), {candies}))
  settings["levelCaps"][0] = raised
  candies.push(use.call("at Z's own cap with the setting above it", make.call(:{species}, gym_levels[0]), {candies}))
  settings["levelCaps"] = caps_before.dup
  r["candies"] = candies
  evolving = true
  held = {candies}
  at_cap = lambda do |label, species, level, change, members|
    mon = make.call(species, level)
    mon.exp = start.call(mon, level) + 5
    change.call(mon) if change
    made.push(mon)
    $PokemonBag.pbDeleteItem(candy, $PokemonBag.pbQuantity(candy)) if $PokemonBag.pbQuantity(candy) > 0
    $PokemonBag.pbStoreItem(candy, held)
    said.clear
    chosen.clear
    scenes.clear
    before = [mon.level, mon.exp]
    $Trainer.party = members + [mon]
    out = pbUseItemOnPokemon(candy, mon, scene)
    $Trainer.party = party_before if members.empty?
    [label, out, before, [mon.level, mon.exp], getConstantName(PBSpecies, mon.species), $PokemonBag.pbQuantity(candy), chosen.dup, scenes.dup, said.dup]
  end
  rows = []
  rows.push(at_cap.call("evolves at the cap", :{evolves}, cap, nil, []))
  rows.push(at_cap.call("evolves above the cap", :{evolves}, cap + 2, nil, []))
  rows.push(at_cap.call("evolves by friendship", :{friendly}, cap, lambda { |mon| mon.happiness = 255 }, []))
  cancelled = true
  rows.push(at_cap.call("evolution cancelled", :{evolves}, cap, nil, []))
  cancelled = false
  rows.push(at_cap.call("no evolution", :{no_evolution}, cap, nil, []))
  rows.push(at_cap.call("no evolution above the cap", :{no_evolution}, cap + 2, nil, []))
  rows.push(at_cap.call("evolves at a higher level", :{too_young}, cap, nil, []))
  rows.push(at_cap.call("too little friendship", :{friendly}, cap, lambda { |mon| mon.happiness = 0 }, []))
  rows.push(at_cap.call("holds an Everstone", :{evolves}, cap, lambda { |mon| mon.setItem(getConst(PBItems, :EVERSTONE)) }, []))
  settings["levelCaps"][0] = {high}
  ZStrong.pending.clear
  strong = {strong}.map { |species| make.call(species, 50) }
  rows.push(at_cap.call("evolves into a third strong one", :{strong_pre}, {high}, nil, strong))
  third = made.last
  waiting = [$Trainer.party.any? { |member| member.equal?(third) }, ZStrong.pending.any? { |member| member.equal?(third) }]
  said.clear
  ZStrong.send_pending
  box = nil
  storage.maxBoxes.times { |b| storage.maxPokemon(b).times { |i| box = storage[b].name if storage[b, i].equal?(third) } }
  r["third"] = [waiting, $Trainer.party.any? { |member| member.equal?(third) }, box, third.name, said.dup, [third.level, third.exp]]
  $Trainer.party = party_before
  settings["levelCaps"] = caps_before.dup
  r["at_cap"] = rows
  held = 1
  r["last"] = at_cap.call("the last candy", :{evolves}, cap, nil, [])
  r["growth"] = []
  (1..PBSpecies.maxValue).each do |id|
    pbGetEvolvedFormData(id).each do |evolution|
      next unless ZEvolution.official?(id, 0) && ZEvolution.official?(evolution[2], 0)
      rates = [id, evolution[2]].map do |species|
        dexdata = pbOpenDexData
        pbDexDataOffset(dexdata, species, 20)
        rate = dexdata.fgetb
        dexdata.close
        rate
      end
      r["growth"].push([getConstantName(PBSpecies, id), getConstantName(PBSpecies, evolution[2])] + rates)
    end
  end
  r["quantity_after"] = $PokemonBag.pbQuantity(candy) == $PokemonBag.z_level_caps_quantity(candy) && ZLevelCaps.quantity(candy, {candies}) == {candies}
  care = make.call(:{species}, cap - 1)
  care.exp = start.call(care, cap) - 1
  $PokemonGlobal.daycare[0] = [care, care.level]
  steps = []
  3.times { care.exp += 1; steps.push([care.level, care.exp]) }
  outside = make.call(:{species}, cap)
  outside.exp = start.call(outside, cap + 5)
  r["daycare"] = [start.call(care, cap), steps, [outside.level, outside.exp == start.call(outside, cap + 5)]]
  drawn = []
  menu = lambda do |label|
    drawn.clear
    inside = nil
    opened = lambda { inside = ZLevelCaps.gym_levels }
    DP_PauseMenu.send(:define_method, :z_level_caps_main) { opened.call; dispose }
    DP_PauseMenu.new
    [label, ZLevelCaps.cap, drawn.select { |text| text.index("Nivel M") == 0 }, inside == gym_levels,
     ["Medallas: #{$Trainer.numbadges}", "$#{$Trainer.money}"].all? { |text| drawn.include?(text) }]
  end
  menu_index_before = $PokemonGlobal.last_menu_index
  mark_before = $PokemonGlobal.instance_variable_get(:@z_package_version)
  drawing_public = Object.public_method_defined?(:pbDrawTextPositions)
  Object.send(:alias_method, :z_check_draw_positions, :pbDrawTextPositions)
  Object.send(:define_method, :pbDrawTextPositions) do |bitmap, rows|
    rows.each { |row| drawn.push(row[0].to_s) }
    z_check_draw_positions(bitmap, rows)
  end
  DP_PauseMenu.send(:alias_method, :z_check_menu_main, :z_level_caps_main)
  begin
    menus = (0..caps_before.size).map { |count| badges.call(count); menu.call("#{count} badges") }
    badges.call(0)
    settings["levelCaps"][0] = raised
    menus.push(menu.call("a setting of #{raised}"))
    settings["levelCaps"][0] = nil
    menus.push(menu.call("an unset cap"))
    settings["levelCaps"] = caps_before.dup
    $PokemonGlobal.instance_variable_set(:@z_package_version, nil)
    r["own_menu"] = menu.call("no package mark")
  ensure
    $PokemonGlobal.instance_variable_set(:@z_package_version, mark_before)
    DP_PauseMenu.send(:alias_method, :z_level_caps_main, :z_check_menu_main)
    Object.send(:alias_method, :pbDrawTextPositions, :z_check_draw_positions)
    Object.send(drawing_public ? :public : :private, :pbDrawTextPositions)
    $PokemonGlobal.last_menu_index = menu_index_before
  end
  r["menus"] = menus
  type = getConst(PBTrainers, "{trainer}")
  raw = load_data("Data/trainers.dat").find { |trainer| trainer[0] == type }
  loaded = pbLoadTrainer(type, raw[1], raw[4])
  r["trainer"] = [raw[1], raw[3].map { |poke| poke[TPLEVEL] }, loaded[2].map { |poke| poke.level }]
ensure
  Object.send(:alias_method, :pbChooseNumber, :z_check_choose_number)
  Object.send(chooser_public ? :public : :private, :pbChooseNumber)
  Object.send(:alias_method, :pbTopRightWindow, :z_check_top_right_window)
  Object.send(:alias_method, :pbCheckEvolution, :z_check_check_evolution)
  Object.send(:alias_method, :pbLearnMove, :z_check_learn_move)
  Object.send(:alias_method, :pbFadeOutInWithMusic, :z_check_fade_with_music)
  Object.send(:private, :pbTopRightWindow, :pbCheckEvolution, :pbLearnMove, :pbFadeOutInWithMusic)
  PokemonEvolutionScene.send(:alias_method, :pbStartScreen, :z_check_start_screen)
  PokemonEvolutionScene.send(:alias_method, :pbEndScreen, :z_check_end_screen)
  PokemonEvolutionScene.send(:alias_method, :z_strong_evolution, :z_check_evolution)
  storage.maxBoxes.times do |b|
    storage.maxPokemon(b).times { |i| storage[b, i] = nil if made.any? { |mon| mon.equal?(storage[b, i]) } }
  end
  storage.currentBox = box_before
  ZStrong.pending.replace(pending_before)
  $Trainer.owned = owned_before
  $Trainer.seen = seen_before
  kernel.send(:alias_method, :pbMessage, :z_check_message)
  settings["levelCaps"] = caps_before
  $Trainer.party = party_before
  $Trainer.instance_variable_set(:@badges, badges_before)
  $PokemonGlobal.daycare = daycare_before
  shiny_fields.each_with_index { |name, index| $PokemonGlobal.send("#{name}=", shinies_before[index]) }
  ZAutosave.due.replace(due_before)
  now = $PokemonBag.pbQuantity(candy)
  $PokemonBag.pbDeleteItem(candy, now) if now > 0
  $PokemonBag.pbStoreItem(candy, candies_before) if candies_before > 0
end
r["restored"] = [settings["levelCaps"] == caps_before, $Trainer.numbadges, $PokemonBag.pbQuantity(candy) == candies_before,
                 ZLevelCaps::GYM_LEVELS.map { |name| Object.const_get(name) } == gym_levels,
                 made.none? { |mon| ZStrong.pending.any? { |other| other.equal?(mon) } || $Trainer.party.any? { |other| other.equal?(mon) } },
                 made.none? { |mon| (0...storage.maxBoxes).any? { |b| (0...storage.maxPokemon(b)).any? { |i| storage[b, i].equal?(mon) } } },
                 storage.currentBox == box_before && $Trainer.owned == owned_before && $Trainer.seen == seen_before,
                 shiny_fields.map { |name| $PokemonGlobal.send(name) } == shinies_before && ZAutosave.due == due_before]
r
"""


def level_caps_source(picks: dict[str, Any]) -> str:
    foe, foe_level = LEVEL_CAPS_FOE
    strong = picks["strong"][: picks["limit"]]
    return (
        LEVEL_CAPS_SOURCE.replace("{species}", LEVEL_CAPS_SPECIES)
        .replace("{foe}", foe)
        .replace("{foe_level}", str(foe_level))
        .replace("{trainer}", LEVEL_CAPS_TRAINER)
        .replace("{candies}", str(LEVEL_CAPS_CANDIES))
        .replace("{room}", str(LEVEL_CAPS_ROOM))
        .replace("{evolves}", LEVEL_CAPS_EVOLVES[0])
        .replace("{friendly}", LEVEL_CAPS_FRIENDLY[0])
        .replace("{no_evolution}", LEVEL_CAPS_NO_EVOLUTION)
        .replace("{too_young}", LEVEL_CAPS_TOO_YOUNG)
        .replace("{high}", str(LEVEL_CAPS_HIGH))
        .replace("{strong}", "[" + ", ".join(f":{name}" for name in strong) + "]")
        .replace("{strong_pre}", picks["evolution"][0])
    )


def check_candy_at_cap(read: dict[str, Any], picks: dict[str, Any], result: CheckResult) -> None:
    pre, evolved = picks["evolution"]
    expected = {
        "evolves at the cap": (LEVEL_CAPS_EVOLVES[1], True),
        "evolves above the cap": (LEVEL_CAPS_EVOLVES[1], True),
        "evolves by friendship": (LEVEL_CAPS_FRIENDLY[1], True),
        "evolution cancelled": (LEVEL_CAPS_EVOLVES[0], True),
        "no evolution": (LEVEL_CAPS_NO_EVOLUTION, False),
        "no evolution above the cap": (LEVEL_CAPS_NO_EVOLUTION, False),
        "evolves at a higher level": (LEVEL_CAPS_TOO_YOUNG, False),
        "too little friendship": (LEVEL_CAPS_FRIENDLY[0], False),
        "holds an Everstone": (LEVEL_CAPS_EVOLVES[0], False),
        "evolves into a third strong one": (evolved, True),
    }
    rows = read["at_cap"]
    result.expect([row[0] for row in rows] == list(expected), f"{len(rows)} candies at the cap")
    for label, out, before, after, species, left, chosen, scenes, said in rows:
        want, spent = expected[label]
        result.expect(
            out is spent
            and before == after
            and species == want
            and left == LEVEL_CAPS_CANDIES - spent
            and not chosen
            and len(scenes) == (2 if spent else 0)
            and said == ([] if spent else [LEVEL_CAPS_NO_EFFECT]),
            f"Rare Candy at the cap, {label}: {species}, Lv and EXP {before} → {after}, {left} of "
            f"{LEVEL_CAPS_CANDIES} candies left, scene {scenes}, chooser {chosen}, said {said}",
        )
    (waited, marked), stayed, box, name, said, after = read["third"]
    sent = strong_text(STRONG_SENT, name, box, picks["limit"], picks["low"], picks["high"])
    result.expect(
        waited and marked and not stayed and box is not None and said == [sent],
        f"{pre} evolved into {evolved} beside {picks['limit']} strong ones waits in the party, then "
        f"goes to box {box!r} at Lv {after[0]} with {said}",
    )
    _, out, before, after, species, left, _, _, said = read["last"]
    result.expect(
        out is True
        and species == LEVEL_CAPS_EVOLVES[1]
        and before == after
        and left == 0
        and said == [LEVEL_CAPS_LAST],
        f"the last candy at the cap: {species}, {left} left, said {said}",
    )
    uneven = [row for row in read["growth"] if row[2] != row[3]]
    result.expect(
        len(read["growth"]) > 0 and not uneven,
        f"{len(read['growth'])} official evolutions keep the growth rate, so the same experience is "
        f"the same level: {uneven} differ",
    )


def check_menu_cap(read: dict[str, Any], caps: int, result: CheckResult) -> None:
    menus = read["menus"]
    result.expect(len(menus) == caps + 3, f"the pause menu opened {len(menus)} times")
    for label, cap, lines, own, others in menus:
        want = LEVEL_CAPS_MENU.format(LEVEL_CAPS_MOST if cap is None else cap)
        result.expect(
            lines == [want] and own and others,
            f"pause menu, {label}: {lines}, the cap {cap}; Z's own caps back once drawn {own}, "
            f"medals and money there {others}",
        )
    _, _, lines, own, others = read["own_menu"]
    z_own = read["gym_levels"][0]
    result.expect(
        lines == [LEVEL_CAPS_MENU.format(z_own)] and own and others,
        f"pause menu of a game the package did not set up: {lines}, Z's own {z_own}",
    )


def check_level_caps(session: Session, result: CheckResult) -> None:
    count = len(log_lines(session, LEVEL_CAPS_LINE))
    result.expect(count == 1, f"{count} '{LEVEL_CAPS_LINE}' log lines")
    if eval_json(session, "ZPackage.applied?") is not True:
        raise CheckError("no game set up by the package is loaded")
    caps = default_settings()["settings"]["levelCaps"]
    badges_before = eval_json(session, "$Trainer.numbadges")
    picks = strong_picks()
    candy_lines = len([x for x in bridge_log(session) if LEVEL_CAPS_CANDY_LINE.search(x)])
    read = eval_json(session, level_caps_source(picks))
    leaders = read["leaders"]
    result.expect(
        leaders == list(LEADER_LEVELS),
        f"each leader's highest level in Data/trainers.dat {leaders} is the site's {LEADER_LEVELS}",
    )
    result.expect(all(cap is None for cap in caps), f"the default caps follow the leaders: {caps}")
    want = [*(cap if cap is not None else leaders[n] for n, cap in enumerate(caps)), None]
    result.expect(
        read["per_badges"] == want, f"cap at 0 to {len(caps)} badges: {read['per_badges']}"
    )
    result.expect(
        read["unset"] == [*leaders, None],
        f"every cap unset: the leader's highest level at each badge count {read['unset']}",
    )
    cap = read["cap"]
    gym_levels = read["gym_levels"]
    result.see(f"Z's own caps (LEVELGYM0-12) {gym_levels}")
    for label, before, after, said, top in read["fights"]:
        level, exp = after
        if label in ("at the cap", "at the cap, a capture's experience", "at an unset cap"):
            ok = after == before and not said
            line = f"{label}: Lv {before[0]}, EXP {before[1]} → {exp}, no message {said}"
        elif label == "one point below the cap":
            ok = level == cap and exp == top and any("Puntos de Experiencia" in x for x in said)
            line = f"{label}: Lv {before[0]} → {level}, EXP clipped at {exp} (cap's start {top}) {said}"
        else:
            target = read["raised"][0] if label.startswith("at Z's") else cap
            ok = level == target and exp == top
            line = f"{label}: Lv {before[0]} → {level}, EXP {exp} (Lv {target} starts at {top})"
        result.expect(ok, line)
    raised, read_raised = read["raised"]
    result.expect(
        raised == read_raised and raised > gym_levels[0],
        f"a live setting of {raised}, above Z's own {gym_levels[0]}, is the cap: {read_raised}",
    )
    result.expect(
        read["gym_levels_after"] == gym_levels, "Z's own caps are as they were after each gain"
    )
    candies = {row[0]: row[1:] for row in read["candies"]}
    out, before, after, left, chosen, said = candies[f"{LEVEL_CAPS_ROOM} levels below the cap"]
    result.expect(
        out is True
        and after == cap
        and chosen == [LEVEL_CAPS_ROOM]
        and left == LEVEL_CAPS_CANDIES - LEVEL_CAPS_ROOM,
        f"Rare Candy {LEVEL_CAPS_ROOM} below the cap: at most {chosen} offered, Lv {before} → {after}, "
        f"{left} candies left",
    )
    out, before, after, left, chosen, said = candies["at Z's own cap with the setting above it"]
    result.expect(
        out is True and after == raised and chosen == [LEVEL_CAPS_ROOM],
        f"Rare Candy at Z's own cap {before} with the setting at {raised}: Lv {after}, offered {chosen}",
    )
    check_candy_at_cap(read, picks, result)
    check_menu_cap(read, len(caps), result)
    lines = [x for x in bridge_log(session) if LEVEL_CAPS_CANDY_LINE.search(x)][candy_lines:]
    ends = [line.rsplit(" ", 1)[1] for line in lines]
    done, refused = ends.count("done"), sum(" refused at " in line for line in lines)
    result.expect(
        (done, ends.count("cancelled"), refused, len(lines)) == (5, 1, 5, 11),
        f"{len(lines)} candies at the cap logged: {done} evolved, {ends.count('cancelled')} cancelled, "
        f"{refused} refused",
    )
    result.expect(read["quantity_after"], "the bag counts candies as before once the candy is used")
    top, steps, outside = read["daycare"]
    result.expect(
        steps == [[cap, top]] * 3,
        f"Day Care steps from one point below the cap: {steps} (Lv {cap} starts at {top})",
    )
    result.expect(
        outside == [cap + 5, True], f"EXP set outside the Day Care passes the cap: Lv {outside[0]}"
    )
    name, raw, loaded = read["trainer"]
    result.expect(
        raw == loaded and max(raw) > cap,
        f"{LEVEL_CAPS_TRAINER} {name} loads at {loaded}, above the cap {cap}, as in the data {raw}",
    )
    restored = read["restored"]
    result.expect(
        restored == [True, badges_before, *[True] * 6],
        f"settings, badges ({restored[1]}), candies, Z's own caps, the party, the PC, the Pokédex flags, "
        "the shiny counts and the autosaves due put back",
    )


DAY_CARE_SOURCE = """
r = {}
world = $PokemonGlobal
paused = world.pause_random_species
make = lambda do |gender|
  pause_random_species
  begin
    pokemon = PokeBattle_Pokemon.new(getConst(PBSpecies, :{species}), 5)
    gender == 0 ? pokemon.makeMale : pokemon.makeFemale
    pokemon
  ensure
    paused ? pause_random_species : resume_random_species
  end
end
raw = lambda { |name| world.instance_variable_get(name) }
names = [:@daycareEgg, :@daycareEggSteps, :@z_package_version]
kept = names.map { |name| raw.call(name) }
daycare_before = world.daycare
party_before = $Trainer.party
callbacks = Events.onStepTaken.instance_variable_get(:@callbacks)
found = callbacks.select { |callback| callback.inspect.include?("PField_DayCare") }
r["handlers"] = [found.size, callbacks.size]
walk = lambda { |steps| steps.times { found[0].call(nil, []) } }
begin
  world.daycare = [[nil, 0], [nil, 0]]
  pair = [make.call(0), make.call(1)]
  third = make.call(0)
  $Trainer.party = [third, pair[0], pair[1]]
  2.times { pbDayCareDeposit(1) }
  r["pair"] = [pbDayCareDeposited, pbDayCareGetCompat, $Trainer.party.size]
  eggs = 0
  rolls = 0
  {rolls}.times do
    walk.call({roll_steps} - 1)
    last = raw.call(:@daycareEggSteps)
    walk.call(1)
    rolls += 1 if last == {roll_steps} - 1 && raw.call(:@daycareEggSteps) == 0
    eggs += 1 if raw.call(:@daycareEgg) != 0 || world.daycareEgg != 0 || pbEggGenerated?
  end
  r["walked"] = [rolls, eggs]
  cap = ZLevelCaps.cap
  r["levels"] = [cap, pair.map { |mon| mon.level }]
  world.instance_variable_set(:@daycareEgg, 1)
  r["waiting"] = [pbEggGenerated?, raw.call(:@daycareEgg)]
  send(:pbDayCareGenerateEgg)
  r["given"] = [$Trainer.party.size, $Trainer.party.any? { |mon| mon.isEgg? }]
  pbDayCareWithdraw(0)
  pbDayCareWithdraw(1)
  r["back"] = [$Trainer.party.size, $Trainer.party[1].equal?(pair[0]), $Trainer.party[2].equal?(pair[1]), pbDayCareDeposited]
  2.times { pbDayCareDeposit(1) }
  world.instance_variable_set(:@z_package_version, nil)
  own = 0
  while own < {rolls} && !pbEggGenerated?
    walk.call({roll_steps})
    own += 1
  end
  r["own"] = [own, pbEggGenerated?]
  world.instance_variable_set(:@z_package_version, kept[2])
  r["own_marked"] = [pbEggGenerated?, raw.call(:@daycareEgg)]
ensure
  $Trainer.party = party_before
  world.daycare = daycare_before
  names.each_with_index { |name, index| world.instance_variable_set(name, kept[index]) }
end
r["restored"] = [names.map { |name| raw.call(name) } == kept, world.daycare.equal?(daycare_before), $Trainer.party.equal?(party_before)]
r
"""


def day_care_source() -> str:
    return (
        DAY_CARE_SOURCE.replace("{species}", DAY_CARE_SPECIES)
        .replace("{rolls}", str(DAY_CARE_ROLLS))
        .replace("{roll_steps}", str(DAY_CARE_ROLL_STEPS))
    )


def check_day_care(session: Session, result: CheckResult) -> None:
    count = len(log_lines(session, DAY_CARE_LINE))
    result.expect(count == 1, f"{count} '{DAY_CARE_LINE}' log lines")
    if eval_json(session, "ZPackage.applied?") is not True:
        raise CheckError("no game set up by the package is loaded")
    read = eval_json(session, day_care_source())
    handlers, every = read["handlers"]
    result.expect(
        handlers == 1, f"{handlers} of {every} step handlers is the Day Care's, run on its own"
    )
    left, compat, party = read["pair"]
    result.expect(
        left == 2 and compat > 0 and party == 1,
        f"{left} {DAY_CARE_SPECIES} left through the Day Care, compatibility {compat}",
    )
    rolls, eggs = read["walked"]
    result.expect(
        rolls == DAY_CARE_ROLLS and eggs == 0,
        f"{rolls} rolls for an egg in {DAY_CARE_ROLLS * DAY_CARE_ROLL_STEPS} steps: {eggs} eggs",
    )
    cap, levels = read["levels"]
    result.expect(
        all(5 < level and (cap is None or level <= cap) for level in levels),
        f"both gained experience up to the cap {cap}: Lv {levels}",
    )
    generated, flag = read["waiting"]
    result.expect(
        generated is False and flag == 0,
        f"an egg already waiting: there {generated}, the flag back to {flag}",
    )
    size, egg = read["given"]
    result.expect(size == 1 and egg is False, f"the egg's giving gives none: party of {size}")
    size, first, second, left = read["back"]
    result.expect(
        size == 3 and first and second and left == 0,
        f"both taken back, the same two: party of {size}, {left} left there",
    )
    tries, generated = read["own"]
    result.expect(
        generated is True,
        f"the same pair on a save the package did not set up: an egg after {tries} rolls",
    )
    generated, flag = read["own_marked"]
    result.expect(
        generated is False and flag == 0, f"that egg on a save the package set up: {generated}"
    )
    result.expect(
        read["restored"] == [True] * 3, "the mark, the Day Care, its egg and the party put back"
    )


SHOPS_SOURCE = """
r = {}
name = lambda { |id| id.is_a?(Integer) ? getConstantName(PBItems, id) : id.to_s }
settings = ZPackage.settings
saved_marts = settings["martBans"]
saved_crafting = settings["craftingBans"]
saved_league = settings["leagueStone"]
r["kinds"] = {}
ZShops.mart_kinds.each { |kind, items| r["kinds"]["mart " + kind] = items.keys.map { |id| name.call(id) }.sort }
ZShops.crafting_kinds.each { |kind, items| r["kinds"]["crafting " + kind] = items.keys.map { |id| name.call(id) }.sort }
r["revives"] = ZNuzlocke.revives.keys.map { |id| name.call(id) }.sort
r["captures_started"] = $PokemonGlobal.z_captures_started == true
lists = {}
load_data("Data/MapInfos.rxdata").keys.sort.each do |map|
  data = load_data(sprintf("Data/Map%03d.rxdata", map)) rescue next
  data.events.keys.sort.each do |id|
    data.events[id].pages.each_with_index { |page, number| lists[[map, id, number]] = page.list }
  end
end
marts = []
lists.keys.sort.each do |key|
  text = nil
  lists[key].each do |command|
    if command.code == 355
      text = command.parameters[0].to_s
    elsif command.code == 655 && text
      text += command.parameters[0].to_s
    else
      marts.push([key[0], key[1], key[2], text]) if text && text.include?("pbPokemonMart")
      text = nil
    end
  end
end
marted = nil
mart = lambda do |stock|
  marted = nil
  send(:pbPokemonMart, stock.dup)
  marted
end
Object.send(:alias_method, :z_check_pokemon_mart, :z_nuzlocke_pokemon_mart)
Object.send(:define_method, :z_nuzlocke_pokemon_mart) { |stock, *rest| marted = stock.map { |id| name.call(id) } }
sold_before = $PokemonGlobal.z_bought
begin
  $PokemonGlobal.z_bought = {}
  r["marts"] = marts.map do |map, id, page, text|
    stock = text.scan(/:(\\w+)/).map { |m| m[0] }.select { |n| getID(PBItems, n) rescue false }
    [map, id, page, stock, mart.call(stock.map { |n| n.to_sym })]
  end
  sample = {sample}.map { |n| n.to_sym }
  r["mart_sample"] = mart.call(sample)
  r["mart_off"] = {}
  saved_marts.each do |kind|
    settings["martBans"] = saved_marts.reject { |other| other == kind }
    r["mart_off"][kind] = mart.call(sample)
  end
  settings["martBans"] = []
  r["mart_none"] = mart.call(sample)
ensure
  $PokemonGlobal.z_bought = sold_before
  settings["martBans"] = saved_marts
  Object.send(:alias_method, :z_nuzlocke_pokemon_mart, :z_check_pokemon_mart)
  Object.send(:private, :z_nuzlocke_pokemon_mart)
end
crafted = nil
recipes = $game_variables[926]
ItemCraft_Screen.send(:alias_method, :z_check_start_screen, :pbStartScreen)
ItemCraft_Screen.send(:define_method, :pbStartScreen) { crafted = @stock.map { |entry| name.call(entry[0]) } }
Object.send(:alias_method, :z_check_fade_out_in, :pbFadeOutIn)
Object.send(:define_method, :pbFadeOutIn) { |*args, &block| block.call }
craft = lambda do
  crafted = nil
  pbItemCrafter
  crafted
end
begin
  $game_variables[926] = {recipes}
  r["crafting"] = craft.call
  r["crafting_off"] = {}
  saved_crafting.each do |kind|
    settings["craftingBans"] = saved_crafting.reject { |other| other == kind }
    r["crafting_off"][kind] = craft.call
  end
  settings["craftingBans"] = []
  r["crafting_none"] = craft.call
ensure
  settings["craftingBans"] = saved_crafting
  $game_variables[926] = recipes
  ItemCraft_Screen.send(:alias_method, :pbStartScreen, :z_check_start_screen)
  Object.send(:alias_method, :pbFadeOutIn, :z_check_fade_out_in)
  Object.send(:private, :pbFadeOutIn)
end
at_map = nil
class << ZShops
  alias_method :z_check_map_id, :map_id
end
ZShops.instance_variable_set(:@z_check_at, nil)
def ZShops.map_id
  @z_check_at || z_check_map_id
end
shown = lambda do |list|
  choice = list.find { |command| command.code == 102 }
  return nil if choice.nil?
  whens = list.select { |command| command.code == 402 && command.indent == choice.indent }
  [choice.parameters[0], choice.parameters[1], whens.map { |command| [command.parameters[0], command.parameters[1]] },
   list.select { |command| command.code == 355 }.map { |command| command.parameters[0] }]
end
seen = lambda do |map, id, page|
  ZShops.instance_variable_set(:@z_check_at, map)
  list = lists[[map, id, page]]
  got = ZShops.event_list(list, id)
  [got.equal?(list), got.size, shown.call(got)]
end
begin
  r["prizes"] = {prizes}.map { |map, id| [map, id] + seen.call(map, id, 0) }
  settings["craftingBans"] = []
  r["prizes_none"] = {prizes}.map { |map, id| [map, id] + seen.call(map, id, 0) }
  r["tile_none"] = seen.call({tile_map}, {tile_event}, 0)
  settings["craftingBans"] = saved_crafting
  r["tile"] = seen.call({tile_map}, {tile_event}, 0)
  r["tile_other_pages"] = [1, 2].map { |page| seen.call({tile_map}, {tile_event}, page)[0] }
  bought_before = $PokemonGlobal.z_league_stone
  $PokemonGlobal.z_league_stone = nil
  r["league"] = seen.call({league_map}, {league_event}, 0)
  settings["leagueStone"] = false
  r["league_off"] = seen.call({league_map}, {league_event}, 0)[0]
  settings["leagueStone"] = saved_league
  $PokemonGlobal.z_league_stone = bought_before
ensure
  settings["craftingBans"] = saved_crafting
  settings["leagueStone"] = saved_league
  class << ZShops
    alias_method :map_id, :z_check_map_id
  end
end
r["league_pool"] = ZShops.league_stones.map { |id| name.call(id) }
r["stone_pool"] = ZStones.pool.map { |id| name.call(id) }.sort
kernel = class << Kernel; self; end
said = []
answers = []
kernel.send(:alias_method, :z_check_message, :pbMessage)
kernel.send(:define_method, :pbMessage) do |message, *rest|
  said.push(message.to_s)
  commands = rest[0]
  commands ? [answers.shift || 0, commands.size].min : 0
end
kernel.send(:alias_method, :z_check_confirm, :pbConfirmMessage)
kernel.send(:define_method, :pbConfirmMessage) { |message, *rest| said.push(message.to_s); true }
money = $Trainer.money
bought_before = $PokemonGlobal.z_league_stone
stone = ZShops.league_stones[{stone_index}]
cost = $ItemData[stone][ITEMPRICE]
held = $PokemonBag.pbQuantity(stone)
obtained_before = ($PokemonGlobal.z_stones_obtained || []).dup
due_before = ZAutosave.due.dup
begin
  $PokemonGlobal.z_league_stone = nil
  rows = []
  $Trainer.money = cost - 1
  said = []
  answers = [{stone_index}]
  ZShops.buy_league_stone
  rows.push(["short", said.dup, $Trainer.money, $PokemonBag.pbQuantity(stone) - held, name.call($PokemonGlobal.z_league_stone)])
  $Trainer.money = cost + 5
  said = []
  answers = [ZShops.league_stones.size]
  ZShops.buy_league_stone
  rows.push(["nothing", said.dup, $Trainer.money, $PokemonBag.pbQuantity(stone) - held, name.call($PokemonGlobal.z_league_stone)])
  said = []
  answers = [{stone_index}]
  ZShops.buy_league_stone
  rows.push(["bought", said.dup, $Trainer.money, $PokemonBag.pbQuantity(stone) - held, name.call($PokemonGlobal.z_league_stone)])
  said = []
  answers = [{stone_index}]
  ZShops.buy_league_stone
  rows.push(["again", said.dup, $Trainer.money, $PokemonBag.pbQuantity(stone) - held, name.call($PokemonGlobal.z_league_stone)])
  ZShops.instance_variable_set(:@z_check_at, nil)
  rows.push(["after", ZShops.league_stone_open?])
  r["league_buy"] = [name.call(stone), cost, rows]
  received = []
  kernel.send(:alias_method, :z_check_receive_item, :z_shops_receive_item)
  kernel.send(:define_method, :z_shops_receive_item) { |id, *rest| received.push(name.call(id)); true }
  begin
    {gifts}.each { |gift| Kernel.pbReceiveItem(gift.to_sym) }
    r["gifts"] = received.dup
    received.clear
    settings["craftingBans"] = []
    {gifts}.each { |gift| Kernel.pbReceiveItem(gift.to_sym) }
    r["gifts_none"] = received.dup
  ensure
    settings["craftingBans"] = saved_crafting
    kernel.send(:alias_method, :z_shops_receive_item, :z_check_receive_item)
  end
ensure
  $PokemonBag.pbDeleteItem(stone, $PokemonBag.pbQuantity(stone) - held) if $PokemonBag.pbQuantity(stone) > held
  $Trainer.money = money
  $PokemonGlobal.z_league_stone = bought_before
  $PokemonGlobal.z_stones_obtained = obtained_before
  ZAutosave.due.replace(due_before)
  kernel.send(:alias_method, :pbMessage, :z_check_message)
  kernel.send(:alias_method, :pbConfirmMessage, :z_check_confirm)
end
r
"""


def shops_source() -> str:
    replacements = {
        "{sample}": ruby_list(list(SHOPS_SAMPLE)),
        "{recipes}": str(SHOPS_RECIPES),
        "{prizes}": repr([list(place) for place in SHOPS_PRIZES]),
        "{tile_map}": str(SHOPS_TILE[0]),
        "{tile_event}": str(SHOPS_TILE[1]),
        "{league_map}": str(SHOPS_LEAGUE[0]),
        "{league_event}": str(SHOPS_LEAGUE[1]),
        "{stone_index}": str(SHOPS_STONE_INDEX),
        "{gifts}": ruby_list(list(SHOPS_GIFTS)),
    }
    source = SHOPS_SOURCE
    for key, value in replacements.items():
        source = source.replace(key, value)
    return source


def shop_kept(stock: list[str], banned: set[str]) -> list[str]:
    return [item for item in stock if item not in banned]


def check_shop_kinds(result: CheckResult, read: dict[str, Any]) -> None:
    kinds = read["kinds"]
    for kind, members in SHOPS_KIND_MEMBERS.items():
        missing = [item for item in members if item not in kinds.get(kind, [])]
        result.expect(not missing, f"{kind} covers {', '.join(members)}; missing {missing}")
    for kind, outside in SHOPS_KIND_OUTSIDE.items():
        inside = [item for item in outside if item in kinds.get(kind, [])]
        result.expect(not inside, f"{kind} leaves out {', '.join(outside)}; holds {inside}")
    vitamins = set(kinds.get("mart vitamins", []))
    result.expect(
        vitamins == set(BANNED_ITEMS),
        f"mart vitamins is the {len(BANNED_ITEMS)} items random-items keeps out; "
        f"missing {sorted(set(BANNED_ITEMS) - vitamins)}, extra {sorted(vitamins - set(BANNED_ITEMS))}",
    )
    stones = len(kinds.get("mart megaStones", []))
    result.expect(
        stones == SHOPS_STONES, f"megaStones covers {stones} items, {SHOPS_STONES} expected"
    )
    result.see(
        "kinds: " + ", ".join(f"{kind} {len(items)}" for kind, items in sorted(kinds.items()))
    )


def check_shop_marts(result: CheckResult, read: dict[str, Any]) -> None:
    kinds = read["kinds"]
    revives = set(read["revives"])
    mart_kinds = [kind for kind in kinds if kind.startswith("mart ")]
    banned = revives | {item for kind in mart_kinds for item in kinds[kind]}
    marts = read["marts"]
    wrong = [
        (map_id, event, page, kept)
        for map_id, event, page, stock, kept in marts
        if kept != shop_kept(stock, banned)
    ]
    sold = sum(len(stock) for *_, stock, _ in marts)
    left = sum(len(kept) for *_, kept in marts)
    result.expect(
        bool(marts) and not wrong,
        f"{len(marts)} marts of every map, {sold} items listed, {left} sold under the default "
        f"settings; marts selling a banned item or missing an allowed one: {wrong}",
    )
    pool_banned = set(BANNED_ITEMS)
    listing = sorted({item for *_, stock, _ in marts for item in stock if item in pool_banned})
    selling = [
        (map_id, event, page, [item for item in kept if item in pool_banned])
        for map_id, event, page, _, kept in marts
        if any(item in pool_banned for item in kept)
    ]
    result.expect(
        bool(listing) and not selling,
        f"marts list {len(listing)} items random-items keeps out ({', '.join(listing)}); "
        f"marts selling one: {selling}",
    )
    by_place = {(map_id, event, page): kept for map_id, event, page, _, kept in marts}
    for place in SHOPS_EMPTIED:
        result.expect(by_place.get(place) == [], f"mart {place} sells {by_place.get(place)}")
    center = by_place.get(SHOPS_CENTER, [])
    result.expect(
        "POKEBALL" in center and "POTION" not in center,
        f"the Pokémon Center mart {SHOPS_CENTER} sells {center}",
    )
    result.see(
        f"before the first Poké Ball: {not read['captures_started']}; the filter does not wait "
        "for it, so the visit that starts the challenge is filtered too"
    )
    sample = list(SHOPS_SAMPLE)
    bans = [kind.removeprefix("mart ") for kind in mart_kinds]
    result.expect(
        read["mart_sample"] == shop_kept(sample, banned),
        f"a mart of {', '.join(sample)} sells {read['mart_sample']}",
    )
    for kind, kept in read["mart_off"].items():
        others = revives | {i for k in bans if k != kind for i in kinds[f"mart {k}"]}
        back = [item for item in kept if item not in read["mart_sample"]]
        result.expect(
            kept == shop_kept(sample, others),
            f"with {kind} off the mart sells {kept}: back {back}",
        )
    result.expect(
        read["mart_none"] == shop_kept(sample, revives),
        f"with martBans empty the mart sells {read['mart_none']}",
    )


def check_shop_crafting(result: CheckResult, read: dict[str, Any]) -> None:
    every = read["crafting_none"]
    removed = sorted(set(every) - set(read["crafting"]))
    result.expect(
        removed == sorted(SHOPS_CRAFTING_REMOVED),
        f"{len(every)} recipes at V926 {SHOPS_RECIPES} with craftingBans empty, "
        f"{len(read['crafting'])} under the default settings; removed {removed}",
    )
    kinds = read["kinds"]
    for kind, kept in read["crafting_off"].items():
        back = sorted(set(kept) - set(read["crafting"]))
        wanted = sorted(set(SHOPS_CRAFTING_REMOVED) & set(kinds[f"crafting {kind}"]))
        result.expect(back == wanted, f"with {kind} off crafting gets back {back}")


def check_shop_prizes(result: CheckResult, read: dict[str, Any]) -> None:
    for (map_id, event, same, size, shown), wanted in zip(
        read["prizes"], SHOPS_PRIZE_CHOICES, strict=True
    ):
        choices, cancel, whens, _ = shown
        numbers = [number for number, text in whens if number >= 0]
        dropped = [text for number, text in whens if number < 0]
        result.expect(
            not same
            and choices == wanted
            and cancel == len(choices)
            and numbers == list(range(len(choices)))
            and [text for number, text in whens if number >= 0] == choices,
            f"Battle Points exchange map {map_id} event {event}: offers {choices}, "
            f"cancel {cancel}, branches {whens}; dropped {dropped}",
        )
    unchanged = [row[:2] for row in read["prizes_none"] if row[2] is not True]
    result.expect(
        not unchanged, f"with craftingBans empty every exchange is left as is: {unchanged}"
    )


def check_shop_tile(result: CheckResult, read: dict[str, Any]) -> None:
    same, size, shown = read["tile"]
    result.expect(
        not same and size == 1 and shown is None,
        f"Torre Oscura's tile, page 0: {size} command left",
    )
    result.expect(read["tile_none"][0] is True, "with shinyPotion off the tile is left as is")
    result.expect(
        read["tile_other_pages"] == [True, True],
        f"its pages 1 and 2 left as they are: {read['tile_other_pages']}",
    )


def check_shop_league(result: CheckResult, read: dict[str, Any]) -> None:
    same, _, shown = read["league"]
    choices, cancel, whens, scripts = shown
    result.expect(
        not same
        and choices == list(SHOPS_LEAGUE_CHOICES)
        and cancel == SHOPS_LEAGUE_CANCEL
        and [len(SHOPS_LEAGUE_CHOICES) - 2, SHOPS_LEAGUE_CHOICES[-2]] in whens
        and [len(SHOPS_LEAGUE_CHOICES) - 1, SHOPS_LEAGUE_CHOICES[-1]] in whens
        and SHOPS_LEAGUE_SCRIPT in scripts,
        f"Floette at the League offers {choices}, cancel {cancel}, branches {whens}",
    )
    result.expect(read["league_off"] is True, "with leagueStone off Floette is left as is")
    pool = read["league_pool"]
    result.expect(
        bool(pool) and sorted(pool) == read["stone_pool"],
        f"the League sells the {len(pool)} stones of the placed stones' pool",
    )
    stone, cost, rows = read["league_buy"]
    short, nothing, bought, again, after = rows
    result.expect(
        SHOPS_NO_MONEY in short[1] and short[2:] == [cost - 1, 0, ""],
        f"with {cost - 1} money for {stone} at {cost}: {short[1][-1:]}, money {short[2]}, "
        f"{short[3]} bought",
    )
    result.expect(
        nothing[2:] == [cost + 5, 0, ""], f"choosing Nada buys nothing: money {nothing[2]}"
    )
    result.expect(
        bought[2:] == [5, 1, stone] and SHOPS_BOUGHT in bought[1],
        f"buying {stone}: money {bought[2]}, {bought[3]} in the bag, kept as {bought[4]!r}",
    )
    result.expect(
        again[1:] == [[], 5, 1, stone] and after == ["after", False],
        f"a second purchase is not offered: {again[1]}, money {again[2]}, open {after[1]}",
    )


def check_shop_gifts(result: CheckResult, read: dict[str, Any]) -> None:
    kinds = read["kinds"]
    banned = {item for kind in SHOPS_GIFT_KINDS for item in kinds[f"crafting {kind}"]}
    gifts = list(SHOPS_GIFTS)
    given = read["gifts"]
    swapped = [g for g, got in zip(gifts, given, strict=True) if g in banned]
    wrong = [
        (g, got)
        for g, got in zip(gifts, given, strict=True)
        if (got in banned) or (g not in banned and got != g)
    ]
    result.expect(
        not wrong and len(given) == len(gifts),
        f"pbReceiveItem of {', '.join(gifts)} gives {given}: {', '.join(swapped)} swapped",
    )
    result.expect(
        read["gifts_none"] == gifts,
        f"with craftingBans empty the gifts are {read['gifts_none']}",
    )


def check_shops(session: Session, result: CheckResult) -> None:
    count = len(log_lines(session, SHOPS_LINE))
    result.expect(count == 1, f"{count} '{SHOPS_LINE}' log lines")
    if eval_json(session, "ZPackage.applied? && random_items_enabled?") is not True:
        raise CheckError("no game set up by the package with random items on is loaded")
    read = eval_json(session, shops_source())
    check_shop_kinds(result, read)
    check_shop_marts(result, read)
    check_shop_crafting(result, read)
    check_shop_prizes(result, read)
    check_shop_tile(result, read)
    check_shop_league(result, read)
    check_shop_gifts(result, read)


COMPETITIVE_SOURCE = """
r = {}
name = lambda { |id| id.is_a?(Integer) ? getConstantName(PBItems, id) : id.to_s }
item = lambda { |n| getID(PBItems, n) }
settings = ZPackage.settings
saved_one = settings["oneCompetitiveEach"]
r["setting"] = saved_one
r["competitive"] = ZShops.competitive.keys.map { |id| name.call(id) }.sort
r["held"] = {listed}.select { |n| (getID(PBItems, n) rescue 0).to_i > 0 }
sold = {}
load_data("Data/MapInfos.rxdata").keys.sort.each do |map|
  data = load_data(sprintf("Data/Map%03d.rxdata", map)) rescue next
  data.events.keys.sort.each do |id|
    data.events[id].pages.each do |page|
      text = nil
      page.list.each do |command|
        if command.code == 355
          text = command.parameters[0].to_s
        elsif command.code == 655 && text
          text += command.parameters[0].to_s
        else
          text.scan(/:(\\w+)/).each { |m| sold[m[0]] = true } if text && text.include?("pbPokemonMart")
          text = nil
        end
      end
    end
  end
end
r["sold"] = sold.keys.select { |n| (getID(PBItems, n) rescue 0).to_i > 0 }.sort
sample = {sample}
tracked = sample.map { |n| item.call(n) }
counts = lambda { sample.map { |n| ZShops.bought[item.call(n)].to_i } }
bag_before = tracked.map { |id| $PokemonBag.pbQuantity(id) }
bag = lambda { (0...tracked.size).map { |index| $PokemonBag.pbQuantity(tracked[index]) - bag_before[index] } }
bought_before = $PokemonGlobal.z_bought
money = $Trainer.money
marted = nil
mart = lambda do
  marted = nil
  send(:pbPokemonMart, sample.map { |n| n.to_sym })
  marted
end
picks = []
wanted = {wanted}
seen = []
said = []
visit = lambda do |choices|
  picks = choices.dup
  seen = []
  said = []
  stock = mart.call.map { |n| item.call(n) }
  scene = PokemonMartScene.new
  eigen = class << scene; self; end
  eigen.send(:define_method, :pbStartBuyScene) { |shown, adapter| @stock = shown; @adapter = adapter; @buying = true }
  eigen.send(:define_method, :pbEndBuyScene) { nil }
  eigen.send(:define_method, :z_shops_choose_buy_item) do
    seen.push(["stock", @stock.map { |id| name.call(id) }])
    pick = picks.shift
    pick.nil? ? 0 : item.call(pick)
  end
  eigen.send(:define_method, :z_shops_choose_number) do |help, id, most|
    seen.push(["most", name.call(id), most])
    [wanted, most].min
  end
  eigen.send(:define_method, :pbDisplayPaused) { |message| said.push(message.to_s) }
  eigen.send(:define_method, :pbDisplay) { |message, *rest| said.push(message.to_s) }
  eigen.send(:define_method, :pbConfirm) { |message| true }
  PokemonMartScreen.new(scene, stock).pbBuyScreen
  [seen.dup, said.dup]
end
stores = 0
full_after = nil
Object.send(:alias_method, :z_check_pokemon_mart, :z_nuzlocke_pokemon_mart)
Object.send(:define_method, :z_nuzlocke_pokemon_mart) { |stock, *rest| marted = stock.map { |id| name.call(id) } }
PokemonBag.send(:alias_method, :z_check_store_item, :pbStoreItem)
PokemonBag.send(:define_method, :pbStoreItem) do |*args|
  stores += 1
  full_after && stores > full_after ? false : z_check_store_item(*args)
end
rows = []
begin
  $PokemonGlobal.z_bought = nil
  $Trainer.money = 999999
  settings["oneCompetitiveEach"] = true
  rows.push(["fresh", mart.call, counts.call, bag.call])
  rows.push(["visit", visit.call(["FOCUSSASH", "POKEBALL", nil]), counts.call, bag.call])
  rows.push(["next visit", mart.call, counts.call, bag.call])
  PokemonMartAdapter.new.removeItem(item.call("FOCUSSASH"))
  rows.push(["taken out of the bag", mart.call, counts.call, bag.call])
  stores = 0
  full_after = {full_after}
  rows.push(["bag full", visit.call(["POKEBALL", "LEFTOVERS", nil]), counts.call, bag.call])
  full_after = nil
  settings["oneCompetitiveEach"] = false
  rows.push(["off", visit.call(["FOCUSSASH", nil]), counts.call, bag.call])
  settings["oneCompetitiveEach"] = true
  rows.push(["on again", mart.call, counts.call, bag.call])
ensure
  settings["oneCompetitiveEach"] = saved_one
  $PokemonGlobal.z_bought = bought_before
  $Trainer.money = money
  PokemonBag.send(:alias_method, :pbStoreItem, :z_check_store_item)
  Object.send(:alias_method, :z_nuzlocke_pokemon_mart, :z_check_pokemon_mart)
  Object.send(:private, :z_nuzlocke_pokemon_mart)
  tracked.each_with_index do |id, index|
    change = $PokemonBag.pbQuantity(id) - bag_before[index]
    $PokemonBag.pbDeleteItem(id, change) if change > 0
    $PokemonBag.pbStoreItem(id, -change) if change < 0
  end
end
r["rows"] = rows
r["bag_back"] = bag.call
r["bought_back"] = $PokemonGlobal.z_bought.equal?(bought_before)
r
"""


def competitive_source() -> str:
    replacements = {
        "{listed}": ruby_list(list(COMPETITIVE_ITEMS)),
        "{sample}": ruby_list(list(COMPETITIVE_SOLD)),
        "{wanted}": str(COMPETITIVE_WANTED),
        "{full_after}": str(COMPETITIVE_FULL_AFTER),
    }
    source = COMPETITIVE_SOURCE
    for key, value in replacements.items():
        source = source.replace(key, value)
    return source


def competitive_counts(**bought: int) -> list[int]:
    return [bought.get(item, 0) for item in COMPETITIVE_SOLD]


def check_competitive(session: Session, result: CheckResult) -> None:
    count = len(log_lines(session, SHOPS_LINE))
    result.expect(count == 1, f"{count} '{SHOPS_LINE}' log lines")
    if eval_json(session, "ZPackage.applied?") is not True:
        raise CheckError("no game set up by the package is loaded")
    before = len(bridge_log(session))
    read = eval_json(session, competitive_source())
    listed = sorted(COMPETITIVE_ITEMS)
    result.expect(read["setting"] is True, f"oneCompetitiveEach reads {read['setting']}")
    result.expect(
        read["competitive"] == listed,
        f"the package names {len(read['competitive'])} competitive items, the check "
        f"{len(listed)}; missing {sorted(set(listed) - set(read['competitive']))}, "
        f"extra {sorted(set(read['competitive']) - set(listed))}",
    )
    result.expect(
        len(read["held"]) == len(listed),
        f"{len(read['held'])} of the {len(listed)} held by the game",
    )
    sold = set(read["sold"])
    unsold = [item for item in COMPETITIVE_ITEMS if item not in sold]
    result.expect(
        not unsold,
        f"every competitive item is sold by a mart of some map; not sold: {unsold}",
    )
    result.see(
        f"marts list {len(sold)} items; {len(sold - set(listed))} are not competitive: "
        + ", ".join(sorted(sold - set(listed)))
    )
    rows = {row[0]: row[1:] for row in read["rows"]}
    sample = list(COMPETITIVE_SOLD)
    after_sash = [item for item in sample if item != "FOCUSSASH"]
    nothing = competitive_counts()
    fresh = rows["fresh"]
    result.expect(
        fresh == [sample, nothing, nothing],
        f"with nothing bought a mart of {', '.join(sample)} sells {fresh[0]}, counts {fresh[1]}",
    )
    (seen, said), counts, bag = rows["visit"]
    most_balls = seen[3][2] if len(seen) > 3 else None
    result.expect(
        seen[:3] == [["stock", sample], ["most", "FOCUSSASH", 1], ["stock", after_sash]]
        and isinstance(most_balls, int)
        and most_balls >= COMPETITIVE_WANTED
        and seen[4:] == [["stock", after_sash]],
        f"buying {COMPETITIVE_WANTED} Focus Sashes then {COMPETITIVE_WANTED} Poké Balls: {seen}",
    )
    one_sash = competitive_counts(FOCUSSASH=1, POKEBALL=COMPETITIVE_WANTED)
    result.expect(
        counts == one_sash and bag == one_sash,
        f"after that visit the counts are {counts} and the bag gained {bag}; said {said}",
    )
    stock, counts, bag = rows["next visit"]
    result.expect(
        stock == after_sash and counts == one_sash,
        f"on the next visit the mart sells {stock}",
    )
    stock, counts, bag = rows["taken out of the bag"]
    result.expect(
        stock == after_sash
        and counts == one_sash
        and bag == competitive_counts(POKEBALL=COMPETITIVE_WANTED),
        f"with the Focus Sash taken out of the bag outside a buy, counts {counts}, mart {stock}",
    )
    (seen, said), counts, bag = rows["bag full"]
    full = "No tienes espacio en la Mochila."
    result.expect(
        [step for step in seen if step[0] == "most"][1:] == [["most", "LEFTOVERS", 1]]
        and said.count(full) == 2
        and counts == one_sash
        and bag == competitive_counts(POKEBALL=COMPETITIVE_WANTED),
        f"with the bag full after {COMPETITIVE_FULL_AFTER} items: {seen}, said {said}, "
        f"counts {counts}, bag {bag}",
    )
    (seen, said), counts, bag = rows["off"]
    most_sashes = seen[1][2] if len(seen) > 1 else None
    two_sash = competitive_counts(FOCUSSASH=1 + COMPETITIVE_WANTED, POKEBALL=COMPETITIVE_WANTED)
    result.expect(
        seen[:1] == [["stock", sample]]
        and isinstance(most_sashes, int)
        and most_sashes >= COMPETITIVE_WANTED
        and counts == two_sash,
        f"with oneCompetitiveEach off: {seen}, counts {counts}",
    )
    stock, counts, bag = rows["on again"]
    result.expect(stock == after_sash, f"with it on again the mart sells {stock}")
    result.expect(
        read["bag_back"] == nothing and read["bought_back"] is True,
        f"bag and purchases put back: {read['bag_back']}, {read['bought_back']}",
    )
    logged = bridge_log(session)[before:]
    lines = [line for line in logged if "package bought " in line or "package sold out" in line]
    result.expect(
        any("package bought FOCUSSASH: 1 in all" in line for line in lines)
        and any("package sold out for this save: FOCUSSASH" in line for line in lines)
        and not any("package bought POKEBALL" in line for line in lines),
        f"log: {[line.split('package ', 1)[-1] for line in lines]}",
    )


MEGAS_SOURCE = """
r = {}
settings = ZPackage.settings
saved = settings["megaEvolution"]
had = settings.has_key?("megaEvolution")
r["setting"] = saved
switch_before = $game_switches[{switch}]
ring = PokeBattle_Battle::MEGARINGS.map { |n| hasConst?(PBItems, n) ? getConst(PBItems, n) : nil }.compact[0]
ring_before = $PokemonBag.pbQuantity(ring)
paused = $PokemonGlobal.pause_random_species
make = lambda do |species, held|
  pause_random_species
  begin
    made = PokeBattle_Pokemon.new(getConst(PBSpecies, species), {level})
  ensure
    paused ? pause_random_species : resume_random_species
  end
  made.setItem(getConst(PBItems, held))
  made
end
scene = PokeBattle_DebugSceneNoGraphics.new
[:pbDisplayMessage, :pbDisplayPausedMessage, :pbRefresh, :pbAnimation, :pbCommonAnimation,
 :pbChangePokemon, :pbHPChanged].each do |quiet|
  scene.instance_eval { (class << self; self; end).send(:define_method, quiet) { |*args| nil } }
end
mine = make.call(:{mine}, :{mine_stone})
foe = make.call(:{foe}, :{foe_stone})
battle = PokeBattle_Battle.new(scene, [mine], [foe], PokeBattle_Trainer.new("A", 1), PokeBattle_Trainer.new("B", 1))
battle.internalbattle = true
scene.pbStartBattle(battle)
battle.battlers[0].pbInitialize(mine, 0, false)
battle.battlers[1].pbInitialize(foe, 0, false)
read = lambda { [battle.pbCanMegaEvolve?(0), battle.pbCanMegaEvolve?(1), battle.pbEnemyShouldMegaEvolve?(1)] }
begin
  $game_switches[{switch}] = false
  $PokemonBag.pbStoreItem(ring) if ring_before == 0
  settings["megaEvolution"] = true
  r["on"] = read.call
  settings["megaEvolution"] = false
  r["off"] = read.call
  settings.delete("megaEvolution")
  r["unset"] = read.call
  settings["megaEvolution"] = true
  $game_switches[{switch}] = true
  r["switch"] = read.call
  $game_switches[{switch}] = false
  $PokemonBag.pbDeleteItem(ring, $PokemonBag.pbQuantity(ring))
  r["no_ring"] = read.call
  $PokemonBag.pbStoreItem(ring)
  settings["megaEvolution"] = true
  battle.pbRegisterMegaEvolution(0)
  battle.pbMegaEvolve(0)
  r["evolved"] = [battle.battlers[0].isMega?, battle.battlers[0].form]
ensure
  if had
    settings["megaEvolution"] = saved
  else
    settings.delete("megaEvolution")
  end
  $game_switches[{switch}] = switch_before
  held = $PokemonBag.pbQuantity(ring)
  $PokemonBag.pbDeleteItem(ring, held - ring_before) if held > ring_before
  $PokemonBag.pbStoreItem(ring, ring_before - held) if held < ring_before
end
r["ring"] = getConstantName(PBItems, ring)
r["ring_back"] = $PokemonBag.pbQuantity(ring) == ring_before
r["back"] = settings["megaEvolution"] == saved && $game_switches[{switch}] == switch_before
r
"""


def megas_source() -> str:
    replacements = {
        "{switch}": str(MEGAS_SWITCH),
        "{level}": str(MEGAS_LEVEL),
        "{mine}": MEGAS_PLAYER[0],
        "{mine_stone}": MEGAS_PLAYER[1],
        "{foe}": MEGAS_FOE[0],
        "{foe_stone}": MEGAS_FOE[1],
    }
    source = MEGAS_SOURCE
    for key, value in replacements.items():
        source = source.replace(key, value)
    return source


def check_megas(session: Session, result: CheckResult) -> None:
    if eval_json(session, "ZPackage.applied?") is not True:
        raise CheckError("no game set up by the package is loaded")
    read = eval_json(session, megas_source())
    mine = f"the player's {MEGAS_PLAYER[0]} with {MEGAS_PLAYER[1]}"
    foe = f"a trainer's {MEGAS_FOE[0]} with {MEGAS_FOE[1]}"
    result.see(f"in a trainer battle built in memory: {mine} and {read['ring']} in the bag, {foe}")
    result.expect(read["setting"] is True, f"megaEvolution reads {read['setting']}")
    cases = (
        ("on", [True, True, True], "with megaEvolution on both can Mega Evolve"),
        ("off", [False, False, False], "with megaEvolution off neither can, nor does the AI"),
        ("unset", [True, True, True], "with megaEvolution unset, Z's own check decides"),
        (
            "switch",
            [False, False, False],
            f"with S{MEGAS_SWITCH} on, Z's own switch still stops both",
        ),
        ("no_ring", [False, True, True], f"with no {read['ring']} only the trainer can"),
    )
    for key, wanted, line in cases:
        result.expect(read[key] == wanted, f"{line}: player, trainer, AI {read[key]}")
    result.expect(
        read["evolved"][0] is True,
        f"with megaEvolution on the player's Mega Evolves: Mega {read['evolved'][0]}, "
        f"form {read['evolved'][1]}",
    )
    result.expect(
        read["back"] is True and read["ring_back"] is True,
        f"setting, S{MEGAS_SWITCH} and the ring put back: {read['back']}, {read['ring_back']}",
    )


REWARDS_SOURCE = r"""
r = {}
said = []
asked = []
answers = []
confirms = []
kernel = class << Kernel; self; end
species_name = lambda { |id| getConstantName(PBSpecies, id) }
item_name = lambda { |id| getConstantName(PBItems, id) }
move_name = lambda { |id| id.is_a?(Integer) && id > 0 ? getConstantName(PBMoves, id) : id }
shown_part = lambda do |part|
  case part[0]
  when "egg" then [part[0], species_name.call(part[1]), part[2]]
  when "megaStone", "mint" then part[1] ? [part[0], item_name.call(part[1])] : [part[0]]
  when "tm" then part[2] ? [part[0], item_name.call(part[1]), move_name.call(part[2])] : [part[0], item_name.call(part[1])]
  when "item" then [part[0], item_name.call(part[1]), part[2]]
  else [part[0]]
  end
end
shown = lambda { |option| option.map { |part| part.is_a?(Array) ? shown_part.call(part) : part } }
kinds = lambda { |options| options.map { |option| option.map { |part| part[0] } } }
settings = ZPackage.settings
saved_rewards = settings["gymRewards"]
stone_row = lambda do |from, upto|
  saved_rewards.map do |row|
    stone = row["parts"].length == 1 && row["parts"][0]["draw"] == "megaStone"
    stone ? { "parts" => row["parts"], "from" => from, "until" => upto } : row
  end
end
badges_before = $Trainer.badges.clone
party_before = $Trainer.party
record_before = $PokemonGlobal.z_gym_rewards
shiny_fields = [:z_shinies, :z_shiny_badges, :z_egg_drought, :z_shiny_eggs_owed, :z_shiny_eggs_given]
shinies_before = shiny_fields.map { |name| $PokemonGlobal.send(name) }
owned_before = $Trainer.owned.clone
seen_before = $Trainer.seen.clone
due_before = ZAutosave.due.clone
seta = getConst(PBItems, :TINYMUSHROOM)
tracked = [seta]
ZRewards.mints.each { |item| tracked.push(item) }
ZStones.pool.each { |item| tracked.push(item) }
ZRewards.machines.keys.sort.each { |item| tracked.push(item) }
obtained_before = $PokemonGlobal.z_stones_obtained
machines_before = ZRewards.machines.keys.map { |item| [item, $ItemData[item][ITEMMACHINE]] }
tm_moves_before = $PokemonGlobal.tm_moves
tm_moves_saved = tm_moves_before ? tm_moves_before.clone : nil
given_moves_before = $PokemonGlobal.given_tm_moves
given_moves_saved = given_moves_before ? given_moves_before.clone : nil
listed_tm = getConst(PBItems, :{tm_item})
badges = lambda { |count| $Trainer.instance_variable_set(:@badges, Array.new(count, true)) }
record = lambda { |upto| table = {}; (1..upto).each { |gym| table[gym] = ["check"] }; $PokemonGlobal.z_gym_rewards = table }
paused = $PokemonGlobal.pause_random_species
make = lambda do |species, level|
  pause_random_species
  begin
    PokeBattle_Pokemon.new(getConst(PBSpecies, species), level)
  ensure
    paused ? pause_random_species : resume_random_species
  end
end
living = lambda do
  found = []
  ZRewards.each_own { |mon| found.push(species_name.call(mon.species)) unless mon.isEgg? || ZNuzlocke.dead?(mon) }
  found.uniq.sort
end
kernel.send(:alias_method, :z_check_message, :pbMessage)
kernel.send(:define_method, :pbMessage) do |message, *rest|
  said.push([message.to_s, rest[0].is_a?(Array) ? rest[0].map { |c| c.to_s } : nil, rest[1]])
  rest[0].is_a?(Array) ? (answers.shift || 0) : 0
end
kernel.send(:alias_method, :z_check_confirm, :pbConfirmMessage)
kernel.send(:define_method, :pbConfirmMessage) do |message, *rest|
  asked.push(message.to_s)
  confirms.empty? ? true : confirms.shift
end
Object.send(:alias_method, :z_check_hatch_animation, :pbHatchAnimation)
Object.send(:define_method, :pbHatchAnimation) { |*args| true }
run = lambda do |answer_list, confirm_list|
  said.clear
  asked.clear
  answers.replace(answer_list)
  confirms.replace(confirm_list)
  ZAutosave.due.clear
  ZRewards.map_update
  [said.map { |entry| entry.dup }, asked.dup, ZAutosave.due.dup]
end
begin
  r["idle"] = [ZNuzlocke.map_idle?, ZNuzlocke.in_prison?, $game_temp.in_battle]
  r["windows"] = (0..12).map { |count| ZDraw.window(count) }
  r["egg_ranges"] = (1..12).map { |gym| ZDraw.egg_range(gym) }
  put_aside.call
  $PokemonGlobal.z_stones_obtained = []
  $Trainer.party = []
  badges.call(2)
  record.call(1)
  r["next_2"] = ZRewards.next_gym
  first = ZRewards.options(2)
  r["options_2"] = first.map { |option| shown.call(option) }
  r["labels_2"] = first.map { |option| ZRewards.label(option) }
  r["again_2"] = ZRewards.options(2) == first
  egg_option = first.find { |option| option[0][0] == "egg" }
  egg = egg_option && egg_option[0]
  if egg
    $Trainer.owned[egg[1]] = true
    other = ZRewards.egg_pick(2)
    r["owned_2"] = [shown_part.call(egg), shown_part.call(other), $Trainer.owned[other[1]] == true]
    $Trainer.owned.replace(owned_before.clone)
  end
  r["owned_list_2"] = ZDraw.draws.select { |s, f, t, l| $Trainer.owned[s] }.map { |s, f, t, l| species_name.call(s) }.uniq.sort
  said_2, asked_2, due_2 = run.call([0], [])
  made = $Trainer.party.last
  r["offer_2"] = [said_2, asked_2, due_2, $PokemonGlobal.z_gym_rewards[2] ? shown.call($PokemonGlobal.z_gym_rewards[2]) : nil,
                  made ? [made.isEgg?, species_name.call(made.species), made.form, made.eggsteps, made.obtainText] : nil,
                  ZRewards.next_gym]
  if made && made.isEgg?
    ZAutosave.due.clear
    made.eggsteps = 0
    send(:pbHatch, made)
    r["hatch_2"] = [made.isEgg?, species_name.call(made.species), made.form, ZAutosave.due.dup]
  end
  $Trainer.owned.replace(owned_before.clone)
  $Trainer.seen.replace(seen_before.clone)
  $Trainer.party = []
  badges.call(8)
  record.call(7)
  stone_mon = make.call(:{stone_species}, 30)
  $Trainer.party = [stone_mon]
  r["living_8"] = living.call
  r["stone_species"] = ZStones.stones.map { |stone, species, form| [item_name.call(stone), species_name.call(species)] }
  eight = ZRewards.options(8)
  r["options_8"] = eight.map { |option| shown.call(option) }
  r["labels_8"] = eight.map { |option| ZRewards.label(option) }
  r["again_8"] = ZRewards.options(8) == eight
  r["candidates_8"] = ZRewards.stone_candidates.map { |stone| item_name.call(stone) }
  stone_mon.z_dead = true
  r["dead_8"] = [living.call, ZRewards.stone_candidates.map { |stone| item_name.call(stone) }]
  stone_mon.z_dead = false
  stone_option = eight.find { |option| option[0][0] == "megaStone" }
  stone = stone_option && stone_option[0]
  if stone
    r["stone_names_8"] = [PBItems.getName(stone[1])] +
                         ZStones.stones.select { |item, species, form| item == stone[1] }.map { |item, species, form| PBSpecies.getName(species) }.uniq
    $PokemonBag.pbStoreItem(stone[1])
    r["in_bag_8"] = ZRewards.stone_candidates.map { |item| item_name.call(item) }
    $PokemonBag.pbDeleteItem(stone[1])
    stone_mon.setItem(stone[1])
    r["held_8"] = ZRewards.stone_candidates.map { |item| item_name.call(item) }
    stone_mon.setItem(0)
  end
  settings["gymRewards"] = stone_row.call(9, 12)
  r["from_9"] = kinds.call(ZRewards.options(8))
  settings["gymRewards"] = stone_row.call(1, 7)
  r["until_7"] = kinds.call(ZRewards.options(8))
  settings["gymRewards"] = saved_rewards.reverse
  r["reversed"] = kinds.call(ZRewards.options(8))
  settings["gymRewards"] = saved_rewards.select { |row| row["parts"].any? { |part| part["draw"] == "mint" } }
  r["only_seta"] = kinds.call(ZRewards.options(8))
  settings["gymRewards"] = [
    { "parts" => [{ "item" => "NOSUCHITEM", "count" => 1 }, { "item" => "RARECANDY", "count" => 3 }], "from" => 1, "until" => 12 },
    { "parts" => [{ "item" => "NOSUCHITEM", "count" => 1 }], "from" => 1, "until" => 12 }
  ]
  candy = ZRewards.options(8)
  r["candy"] = [candy.map { |option| shown.call(option) }, candy.map { |option| ZRewards.label(option) }]
  settings["gymRewards"] = []
  said_none, asked_none, due_none = run.call([], [])
  r["none_8"] = [said_none, due_none, $PokemonGlobal.z_gym_rewards[8], ZRewards.next_gym]
  settings["gymRewards"] = saved_rewards
  record.call(7)
  heads = eight.map { |option| option[-1][0] }
  seta_at = heads.index("mint")
  stone_at = heads.index("megaStone")
  mint_back = ZRewards.mints.size
  before = tracked.map { |item| $PokemonBag.pbQuantity(item) }
  said_back, asked_back, due_back = run.call([seta_at, seta_at, mint_back, stone_at || seta_at, {mint}], [false, true, true])
  after = tracked.map { |item| $PokemonBag.pbQuantity(item) }
  gained = []
  tracked.each_with_index { |item, index| gained.push([item_name.call(item), after[index] - before[index]]) if after[index] != before[index] }
  r["offer_8"] = [said_back, asked_back, due_back, shown.call($PokemonGlobal.z_gym_rewards[8]), gained]
  record.call(7)
  before = tracked.map { |item| $PokemonBag.pbQuantity(item) }
  seta_now = ZRewards.options(8).map { |option| option[-1][0] }.index("mint")
  said_seta, asked_seta, due_seta = run.call([seta_now, {mint}], [])
  after = tracked.map { |item| $PokemonBag.pbQuantity(item) }
  gained = []
  tracked.each_with_index { |item, index| gained.push([item_name.call(item), after[index] - before[index]]) if after[index] != before[index] }
  r["seta_8"] = [said_seta, asked_seta, due_seta, shown.call($PokemonGlobal.z_gym_rewards[8]), gained,
                 item_name.call(ZRewards.mints[{mint}])]
  settings["gymRewards"] = [
    { "parts" => [{ "draw" => "tm" }], "from" => 1, "until" => 12 },
    { "parts" => [{ "item" => "{tm_item}", "count" => 1 }], "from" => 1, "until" => 12 }
  ]
  candidates = ZRewards.tm_candidates
  r["tm_pool"] = [ZRewards.machines.size, candidates.size,
                  candidates.reject { |item| item_name.call(item) =~ /\ATM\d+\z/ }.map { |item| item_name.call(item) },
                  candidates.select { |item| RandomizedChallenge::UNRANDOMIZABLE_TMS.include?(item) }.size,
                  candidates.select { |item| $PokemonBag.pbQuantity(item) > 0 }.size,
                  move_name.call(ZRewards.listed_move(listed_tm))]
  record.call(7)
  tm_offered = ZRewards.options(8)
  r["tm_options"] = [tm_offered.map { |option| shown.call(option) }, tm_offered.map { |option| ZRewards.label(option) },
                     ZRewards.options(8) == tm_offered]
  drawn_part = tm_offered.map { |option| option[0] }.find { |part| part[0] == "tm" }
  if drawn_part
    drawn = drawn_part[1]
    held_before = $PokemonBag.pbQuantity(drawn)
    given_count = ($PokemonGlobal.given_tm_moves || []).size
    said_tm, asked_tm, due_tm = run.call([tm_offered.index { |option| option[0][0] == "tm" }], [])
    taught = $ItemData[drawn][ITEMMACHINE]
    r["tm_draw"] = [shown.call($PokemonGlobal.z_gym_rewards[8]), item_name.call(drawn), held_before,
                    $PokemonBag.pbQuantity(drawn), move_name.call(taught),
                    move_name.call(($PokemonGlobal.tm_moves || {})[drawn]),
                    ($PokemonGlobal.given_tm_moves || []).size > given_count &&
                      $PokemonGlobal.given_tm_moves.include?(taught),
                    due_tm]
  end
  rolled = getConst(PBMoves, :SPLASH)
  $PokemonGlobal.tm_moves ||= {}
  $PokemonGlobal.tm_moves[listed_tm] = rolled
  $ItemData[listed_tm][ITEMMACHINE] = rolled
  record.call(7)
  listed_before = $PokemonBag.pbQuantity(listed_tm)
  listed_at = ZRewards.options(8).index { |option| option[0][0] == "item" }
  said_listed, asked_listed, due_listed = run.call([listed_at || 0], [])
  r["tm_listed"] = [shown.call($PokemonGlobal.z_gym_rewards[8]), move_name.call(rolled),
                    $PokemonBag.pbQuantity(listed_tm) - listed_before,
                    move_name.call($ItemData[listed_tm][ITEMMACHINE]),
                    move_name.call($PokemonGlobal.tm_moves[listed_tm]), due_listed]
  candidates.each { |item| $PokemonBag.pbStoreItem(item) if $PokemonBag.pbQuantity(item) == 0 }
  r["tm_none"] = [ZRewards.tm_candidates.size, kinds.call(ZRewards.options(8))]
ensure
  kernel.send(:alias_method, :pbMessage, :z_check_message)
  kernel.send(:alias_method, :pbConfirmMessage, :z_check_confirm)
  Object.send(:alias_method, :pbHatchAnimation, :z_check_hatch_animation)
  Object.send(:private, :pbHatchAnimation)
  settings["gymRewards"] = saved_rewards
  $Trainer.party = party_before
  $Trainer.instance_variable_set(:@badges, badges_before)
  $PokemonGlobal.z_gym_rewards = record_before
  $Trainer.owned.replace(owned_before)
  $Trainer.seen.replace(seen_before)
  put_back.call
  $PokemonGlobal.z_stones_obtained = obtained_before
  ZAutosave.due.replace(due_before)
  machines_before.each { |item, move| $ItemData[item][ITEMMACHINE] = move }
  shiny_fields.each_with_index { |name, index| $PokemonGlobal.send("#{name}=", shinies_before[index]) }
  tm_moves_before.replace(tm_moves_saved) if tm_moves_before
  $PokemonGlobal.tm_moves = tm_moves_before
  given_moves_before.replace(given_moves_saved) if given_moves_before
  $PokemonGlobal.given_tm_moves = given_moves_before
end
r["restored"] = [settings["gymRewards"].equal?(saved_rewards),
                 $Trainer.numbadges, $Trainer.party.equal?(party_before),
                 $PokemonGlobal.z_gym_rewards.equal?(record_before),
                 own_kept.call && $PokemonGlobal.z_stones_obtained.equal?(obtained_before),
                 ZAutosave.due == due_before,
                 machines_before.all? { |item, move| $ItemData[item][ITEMMACHINE] == move } &&
                   $PokemonGlobal.tm_moves == tm_moves_saved && $PokemonGlobal.given_tm_moves == given_moves_saved,
                 shiny_fields.map { |name| $PokemonGlobal.send(name) } == shinies_before]
r
"""


def rewards_source() -> str:
    return (
        (OWN_ASIDE_SOURCE + REWARDS_SOURCE)
        .replace("{stone_species}", REWARDS_STONE_SPECIES)
        .replace("{mint}", str(REWARDS_MINT))
        .replace("{tm_item}", REWARDS_TM[0])
    )


def expected_egg_range(gym: int) -> tuple[int, int]:
    return 0, draw_window(default_settings()["settings"]["windows"], gym)[1]


def stone_from() -> int:
    rows = default_settings()["settings"]["gymRewards"]
    return next(row["from"] for row in rows if row["parts"] == [{"draw": "megaStone"}])


def check_reward_egg(
    result: CheckResult, label: str, option: list[Any], window: tuple[int, int], owned: set[str]
) -> None:
    kind, species, form = option
    pool = expected_forms(*window, True)
    result.expect(
        (species, form) in pool and species not in owned,
        f"{label}: {kind} {species} form {form}, in the {len(pool)} catchable species-forms of "
        f"{window[0]}–{window[1]}, not owned",
    )


def check_rewards_gym_2(result: CheckResult, read: dict[str, Any]) -> None:
    window = expected_egg_range(2)
    owned = set(read["owned_list_2"])
    options = read["options_2"]
    kinds = [[part[0] for part in option] for option in options]
    result.expect(
        read["next_2"] == 2
        and kinds == [["egg"], ["item", "mint"]]
        and read["labels_2"] == ["Un huevo", "Mini Seta y una menta"]
        and read["again_2"],
        f"gym 2 offers {read['labels_2']} ({kinds}), the same twice, no Mega Stone before gym "
        f"{stone_from()}",
    )
    check_reward_egg(result, "gym 2's egg", options[0][0], window, owned)
    if "owned_2" in read:
        first, other, other_owned = read["owned_2"]
        result.expect(
            other[1] != first[1] and not other_owned,
            f"with {first[1]} owned the egg draws {other[1]}, not owned",
        )
    said, asked, due, granted, made, after = read["offer_2"]
    result.expect(
        granted == options[0] and made is not None and made[0] and made[1:3] == options[0][0][1:3],
        f"chosen through the menu {said[0][:2] if said else None}, confirmed {asked}: an egg of "
        f"{made[1:3] if made else None} with {made[3] if made else None} steps, recorded {granted}",
    )
    result.expect(
        due == ["reward"] and after is None,
        f"after the reward the autosave is due {due}, no gym left to reward ({after})",
    )
    hatched = read.get("hatch_2")
    result.expect(
        hatched is not None and not hatched[0] and hatched[1:3] == options[0][0][1:3],
        f"the egg hatches {hatched[1:3] if hatched else None}, as drawn at the choice",
    )
    result.expect(
        hatched is not None and hatched[3] == ["hatch"],
        f"after the hatch the autosave is due {hatched[3] if hatched else None}",
    )


def check_reward_stone_hidden(
    result: CheckResult, read: dict[str, Any], said: list[Any], asked: list[str]
) -> None:
    names = read.get("stone_names_8", [])
    menus = [entry for entry in said if entry[1] and entry[0].startswith(REWARDS_MENU_START)]
    shown = [text for entry in menus for text in [entry[0], *entry[1]]] + asked
    leaked = sorted({name for name in names for text in shown if name.lower() in text.lower()})
    result.expect(
        bool(names) and bool(menus) and bool(asked) and not leaked,
        f"no text of the {len(menus)} menus and {len(asked)} confirmations names {names}: "
        f"{leaked or 'none'}; the choices read {menus[-1][1] if menus else None}",
    )
    last_menu = max((index for index, entry in enumerate(said) if entry in menus), default=-1)
    after = [entry[0] for entry in said[last_menu + 1 :]]
    result.expect(
        bool(names) and any(names[0] in text for text in after),
        f"the stone is named once given: {after}",
    )


def check_rewards_gym_8(result: CheckResult, read: dict[str, Any]) -> None:
    window = expected_egg_range(8)
    options = read["options_8"]
    kinds = [[part[0] for part in option] for option in options]
    result.expect(
        kinds == [["egg"], ["megaStone"], ["item", "mint"]]
        and read["labels_8"] == ["Un huevo", "Una megapiedra", "Mini Seta y una menta"]
        and read["again_8"],
        f"gym 8 offers {read['labels_8']} ({kinds}), the same twice",
    )
    check_reward_egg(result, "gym 8's egg", options[0][0], window, set(read["owned_list_2"]))
    stones = dict(read["stone_species"])
    pool = expected_stone_pool()
    living = read["living_8"]
    candidates = read["candidates_8"]
    result.expect(
        bool(candidates)
        and all(stone in pool and stones[stone] in living for stone in candidates)
        and options[1][0][1] in candidates,
        f"the Mega Stone {options[1][0][1]} drawn from {candidates}, each in the pool for a living "
        f"species {living}",
    )
    dead_living, dead_candidates = read["dead_8"]
    result.expect(
        REWARDS_STONE_SPECIES not in dead_living
        and all(stones[stone] != REWARDS_STONE_SPECIES for stone in dead_candidates),
        f"with the {REWARDS_STONE_SPECIES} dead, no stone for it: {dead_candidates}",
    )
    stone = options[1][0][1]
    for key, where in (("in_bag_8", "in the bag"), ("held_8", "held")):
        result.expect(
            stone not in read.get(key, [stone]), f"{stone} {where}: not offered {read.get(key)}"
        )
    result.expect(
        read["from_9"] == [["egg"], ["item", "mint"]],
        f"the Mega Stone from gym 9: gym 8 offers {read['from_9']}",
    )
    result.expect(
        read["until_7"] == [["egg"], ["item", "mint"]],
        f"the Mega Stone until gym 7: gym 8 offers {read['until_7']}",
    )
    result.expect(
        read["reversed"] == [["item", "mint"], ["megaStone"], ["egg"]],
        f"the list reversed: gym 8 offers in its order {read['reversed']}",
    )
    result.expect(
        read["only_seta"] == [["item", "mint"]],
        f"gymRewards only the Mini Seta and mint: {read['only_seta']}",
    )
    candy, candy_labels = read["candy"]
    result.expect(
        candy == [[["item", "RARECANDY", 3]]] and candy_labels == ["Caramelo Raro ×3"],
        f"an unknown item skipped, a bundle of it alone not offered: {candy} {candy_labels}",
    )
    said, due, granted, after = read["none_8"]
    result.expect(
        not said and granted == ["nothing"] and after is None and due == [],
        f"gymRewards empty: no menu {said}, recorded {granted}, nothing due {due}",
    )
    said, asked, due, granted, gained = read["offer_8"]
    result.expect(
        granted == options[1] and gained == [[stone, 1]] and due == ["reward"],
        f"refused once, the mints' Volver back to the menu, then the stone: recorded {granted}, "
        f"bag {gained}, due {due}; asked {asked}",
    )
    check_reward_stone_hidden(result, read, said, asked)
    said, asked, due, granted, gained, mint = read["seta_8"]
    result.expect(
        granted == [["item", "TINYMUSHROOM", 1], ["mint", mint]]
        and sorted(gained) == sorted([["TINYMUSHROOM", 1], [mint, 1]])
        and due == ["reward"],
        f"the Mini Seta and {mint}: recorded {granted}, bag {gained}, due {due}",
    )
    menus = [entry[1] for entry in said if entry[1]]
    result.expect(
        len(menus) == 2 and len(menus[1]) == len(MINTS) + 1,
        f"the mint menu lists {len(menus[1]) - 1 if len(menus) > 1 else None} mints and Volver",
    )


def check_rewards_tm(result: CheckResult, read: dict[str, Any]) -> None:
    item, listed, label = REWARDS_TM
    machines, candidates, not_tms, unrandomizable, held, listed_read = read["tm_pool"]
    result.expect(
        machines > 0
        and 0 < candidates <= machines
        and not not_tms
        and not unrandomizable
        and not held,
        f"{candidates} of the {machines} TMs listed in items.dat drawable: none an HM or other "
        f"{not_tms}, none unrandomizable ({unrandomizable}), none held ({held})",
    )
    result.expect(listed_read == listed, f"{item} lists {listed_read} in items.dat")
    options, labels, again = read["tm_options"]
    kinds = [[part[0] for part in option] for option in options]
    result.expect(
        kinds == [["tm"], ["item"]] and labels == ["Una MT", label] and again,
        f"a tm draw and {item}: offered {labels} ({kinds}), the same twice",
    )
    drawn = read.get("tm_draw")
    if drawn is None:
        result.expect(False, "no TM drawn")
        return
    granted, name, held_before, held_after, taught, stored, given, due = drawn
    result.expect(
        granted == [["tm", name, taught]]
        and name == options[0][0][1]
        and held_before == 0
        and held_after == 1
        and due == ["reward"],
        f"the tm draw gives {name}, held {held_before} before and {held_after} after: recorded "
        f"{granted}, due {due}",
    )
    result.expect(
        isinstance(taught, str) and taught == stored and given,
        f"{name} teaches {taught} through teach_machine: in tm_moves {stored}, among the given "
        f"TM moves {given}",
    )
    granted, rolled, gained, machine, stored, due = read["tm_listed"]
    result.expect(
        granted == [["item", item, 1]] and gained == 1 and due == ["reward"],
        f"{item} chosen: recorded {granted}, bag +{gained}, due {due}",
    )
    result.expect(
        rolled == REWARDS_TM_ROLLED and machine == listed and stored == listed,
        f"{item} rolled to {rolled} before, teaches {machine} once given, tm_moves {stored}",
    )
    left, kinds_none = read["tm_none"]
    result.expect(
        left == 0 and kinds_none == [["item"]],
        f"every TM in the bag: {left} candidates, the tm draw not offered {kinds_none}",
    )


def check_gym_rewards(session: Session, result: CheckResult) -> None:
    count = len(log_lines(session, REWARDS_LINE))
    result.expect(count == 1, f"{count} '{REWARDS_LINE}' log lines")
    ready = eval_json(session, "[ZPackage.applied?, $scene.is_a?(Scene_Map), ZNuzlocke.map_idle?]")
    if ready != [True, True, True]:
        raise CheckError(f"no game set up by the package idle on a map: {ready}")
    badges_before = eval_json(session, "$Trainer.numbadges")
    read = eval_json(session, rewards_source())
    windows = [tuple(window) for window in read["windows"]]
    settings = default_settings()["settings"]
    result.expect(
        windows == [draw_window(settings["windows"], count) for count in range(13)],
        "the windows read in game are the settings'",
    )
    ranges = [tuple(entry) for entry in read["egg_ranges"]]
    result.expect(
        ranges == [expected_egg_range(gym) for gym in range(1, 13)],
        f"each gym's egg range, 0 to its window's highest: {ranges}",
    )
    check_rewards_gym_2(result, read)
    check_rewards_gym_8(result, read)
    check_rewards_tm(result, read)
    restored = read["restored"]
    result.expect(
        restored == [True, badges_before, *[True] * 6],
        f"settings, badges ({restored[1]}), party, record, bag, due, TM moves and shiny counts put back: "
        f"{restored}",
    )


LEAGUE_PAID_SOURCE = """
$z_check_league = [$PokemonGlobal.z_league_beaten, $PokemonGlobal.z_league_rewards, $PokemonGlobal.z_credits, $PokemonGlobal.z_arma]
$PokemonGlobal.z_credits = false
paid = {}
(1..8).each { |fight| paid[fight] = ["check"] }
$PokemonGlobal.z_league_rewards = paid
true
"""

LEAGUE_PUT_BACK_SOURCE = """
held = $z_check_league
if held
  $PokemonGlobal.z_league_beaten = held[0]
  $PokemonGlobal.z_league_rewards = held[1]
  $PokemonGlobal.z_credits = held[2]
  $PokemonGlobal.z_arma = held[3]
end
$z_check_league = nil
true
"""

LEAGUE_HELPERS_SOURCE = """
species_name = lambda { |id| getConstantName(PBSpecies, id) }
item_name = lambda { |id| getConstantName(PBItems, id) }
shown = lambda do |parts|
  parts && parts.map do |part|
    next part unless part.is_a?(Array)
    part[0] == "egg" ? [part[0], species_name.call(part[1]), part[2]] : [part[0], item_name.call(part[1])]
  end
end
record = lambda do
  given = $PokemonGlobal.z_league_rewards || {}
  given.keys.sort.map { |fight| [fight, shown.call(given[fight])] }
end
eggs_in = lambda do |list|
  list.compact.select { |mon| mon.isEgg? && mon.obtainText.to_s =~ /El Arma Definitiva/ }.map do |mon|
    [species_name.call(mon.species), mon.form, mon.obtainText]
  end
end
stored = lambda do
  found = []
  $PokemonStorage.maxBoxes.times do |box|
    $PokemonStorage.maxPokemon(box).times { |slot| found.push($PokemonStorage[box, slot]) if $PokemonStorage[box, slot] }
  end
  found
end
said = []
kernel = class << Kernel; self; end
kernel.send(:alias_method, :z_check_message, :pbMessage)
kernel.send(:define_method, :pbMessage) do |message, *rest|
  said.push([message.to_s, rest[0].is_a?(Array) ? rest[0].size : nil, rest[1]])
  rest[0].is_a?(Array) ? {mint} : 0
end
kernel.send(:alias_method, :z_check_confirm, :pbConfirmMessage)
kernel.send(:define_method, :pbConfirmMessage) { |message, *rest| said.push([message.to_s, nil, nil]); false }
rewards = class << ZRewards; self; end
rewards.send(:alias_method, :z_check_room, :room_for_egg?)
room = nil
rewards.send(:define_method, :room_for_egg?) { room.nil? ? z_check_room : ZRewards.league_given.size < room }
$z_check_unstub = lambda do
  kernel.send(:alias_method, :pbMessage, :z_check_message)
  kernel.send(:alias_method, :pbConfirmMessage, :z_check_confirm)
  rewards.send(:alias_method, :room_for_egg?, :z_check_room)
end
all_gyms = {}
(1..12).each { |gym| all_gyms[gym] = ["check"] }
fight = lambda { |type, name, outcome| $z_check_finale["fight"].call(type, name, 0, outcome) }
""".replace("{mint}", str(LEAGUE_MINT))

LEAGUE_SOURCE = """
r = {}
%s
settings = ZPackage.settings
fields = [:z_league_beaten, :z_league_rewards, :z_gym_rewards, :z_draw_trainers, :tm_moves, :given_tm_moves]
fields_before = fields.map { |name| $PokemonGlobal.send(name) }
copies = fields_before.map { |value| value.is_a?(Integer) || value.nil? ? value : value.dup }
rewards_before = settings["leagueRewards"]
gym_rewards_before = settings["gymRewards"]
lent_before = $game_variables[ZSync::PARTY_VARIABLE]
party_before = $Trainer.party
badges_before = $Trainer.badges.clone
owned_before = $Trainer.owned.clone
seen_before = $Trainer.seen.clone
due_before = ZAutosave.due.clone
beaten_before = $game_switches[800]
credits_before = $PokemonGlobal.z_credits
machines_before = ZRewards.machines.keys.map { |item| [item, $ItemData[item][ITEMMACHINE]] }
switches = $game_switches.instance_variable_get(:@data)
held_before = [ZRewards.instance_variable_get(:@held), ZRewards.instance_variable_get(:@told)]
paused = $PokemonGlobal.pause_random_species
make = lambda do |species|
  pause_random_species
  begin
    PokeBattle_Pokemon.new(getConst(PBSpecies, species), 50)
  ensure
    paused ? pause_random_species : resume_random_species
  end
end
bag = class << $PokemonBag; self; end
clear = lambda do
  ZRewards.instance_variable_set(:@held, nil)
  ZRewards.instance_variable_set(:@told, nil)
end
start = lambda do |party|
  $PokemonGlobal.z_credits = false
  $PokemonGlobal.z_league_beaten = 0
  $PokemonGlobal.z_league_rewards = {}
  $Trainer.party = Array.new(party) { make.call(:PIKACHU) }
  clear.call
  empty_pc.call
end
pay = lambda do
  said.clear
  ZAutosave.due.clear
  ZRewards.map_update
  { "said" => said.dup, "due" => ZAutosave.due.dup, "record" => record.call,
    "party" => eggs_in.call($Trainer.party), "pc" => eggs_in.call(stored.call), "size" => $Trainer.party.size }
end
credits = lambda { switches[800] = false; $game_switches[800] = true }
begin
  put_aside.call
  r["sync_off"] = ZSync.player.nil?
  $Trainer.instance_variable_set(:@badges, Array.new(12, true))
  $PokemonGlobal.z_gym_rewards = all_gyms.dup
  start.call(6)
  fights = {fights}
  fights[0, 3].each { |type, name| fight.call(type, name, 1) }
  fight.call(fights[3][0], fights[3][1], 2)
  r["lost_4"] = pay.call
  $game_variables[ZSync::PARTY_VARIABLE] = [make.call(:PIKACHU)]
  fights[0, 5].each { |type, name| fight.call(type, name, 1) }
  r["lent"] = pay.call
  $game_variables[ZSync::PARTY_VARIABLE] = 0
  $PokemonGlobal.z_gym_rewards.delete(12)
  settings["gymRewards"] = [{ "parts" => [{ "item" => "RARECANDY", "count" => 1 }], "from" => 12, "until" => 12 }]
  said.clear
  kernel.send(:define_method, :pbConfirmMessage) { |message, *rest| true }
  kernel.send(:alias_method, :z_check_stand_in, :pbMessage)
  kernel.send(:define_method, :pbMessage) { |message, *rest| z_check_stand_in(message, *rest); 0 }
  ZRewards.map_update
  r["gym_first"] = [$PokemonGlobal.z_gym_rewards.has_key?(12), record.call]
  kernel.send(:alias_method, :pbMessage, :z_check_stand_in)
  kernel.send(:define_method, :pbConfirmMessage) { |message, *rest| said.push([message.to_s, nil, nil]); false }
  settings["gymRewards"] = gym_rewards_before
  r["won_5"] = pay.call
  r["again_5"] = pay.call
  fights[0, 5].each { |type, name| fight.call(type, name, 1) }
  r["rewon_5"] = pay.call
  fight.call(fights[5][0], fights[5][1], 1)
  fight.call(fights[6][0], fights[6][1], 2)
  r["lost_7"] = pay.call
  $Trainer.party = Array.new(4) { make.call(:PIKACHU) }
  credits.call
  r["credits"] = pay.call
  credits.call
  r["again_credits"] = pay.call
  first = record.call
  start.call(6)
  credits.call
  r["redrawn"] = pay.call["record"] == first
  start.call(6)
  fights[0, 5].each { |type, name| fight.call(type, name, 1) }
  room = 4
  r["room_4"] = pay.call
  r["no_room_at_once"] = pay.call
  ZRewards.instance_variable_get(:@held)[1] -= 5 * Graphics.frame_rate
  r["no_room_later"] = pay.call
  room = nil
  r["room_at_once"] = pay.call["record"].size
  ZRewards.instance_variable_get(:@held)[1] -= 5 * Graphics.frame_rate
  r["room_back"] = pay.call
  start.call(0)
  settings["leagueRewards"] = ZPackageJSON.decode({changed})
  fights[0, 5].each { |type, name| fight.call(type, name, 1) }
  full = true
  bag.send(:define_method, :pbCanStore?) { |item, *rest| full ? getConstantName(PBItems, item) != "RARECANDY" : super(item, *rest) }
  candy = getConst(PBItems, :RARECANDY)
  mint = ZRewards.mints[{mint}]
  counts = lambda { [candy, mint].map { |item| $PokemonBag.pbQuantity(item) } }
  before = counts.call
  r["bag_full"] = pay.call
  full = false
  ZRewards.instance_variable_get(:@held)[1] -= 5 * Graphics.frame_rate
  r["changed"] = pay.call
  after = counts.call
  r["gained"] = [after[0] - before[0], after[1] - before[1], item_name.call(mint)]
  credits.call
  r["changed_credits"] = pay.call
ensure
  $z_check_unstub.call
  bag.send(:remove_method, :pbCanStore?) if bag.instance_methods(false).map { |name| name.to_s }.include?("pbCanStore?")
  settings["leagueRewards"] = rewards_before
  settings["gymRewards"] = gym_rewards_before
  $game_variables[ZSync::PARTY_VARIABLE] = lent_before
  switches[800] = beaten_before
  $PokemonGlobal.z_credits = credits_before
  fields.each_with_index { |name, index| $PokemonGlobal.send("#{name}=", copies[index]) }
  machines_before.each { |item, move| $ItemData[item][ITEMMACHINE] = move }
  $Trainer.party = party_before
  $Trainer.instance_variable_set(:@badges, badges_before)
  $Trainer.owned.replace(owned_before)
  $Trainer.seen.replace(seen_before)
  put_back.call
  ZRewards.instance_variable_set(:@held, held_before[0])
  ZRewards.instance_variable_set(:@told, held_before[1])
  ZAutosave.due.replace(due_before)
  $z_check_finale = nil
  $z_check_unstub = nil
end
r["restored"] = [fields.map { |name| $PokemonGlobal.send(name) } == copies, $Trainer.party.equal?(party_before),
                 own_kept.call,
                 $game_switches[800] == beaten_before, $PokemonGlobal.z_credits == credits_before,
                 settings["leagueRewards"].equal?(rewards_before)]
r
"""

LEAGUE_SAVE_SOURCE = """
%s
begin
  $PokemonGlobal.z_gym_rewards ||= {}
  trainers = ($PokemonGlobal.z_draw_trainers || {}).dup
  fights = {fights}
  fights.each { |type, name| fight.call(type, name, 1) }
  $PokemonGlobal.z_draw_trainers = trainers
  room = 4
  ZRewards.map_update
  next_egg = ZRewards.egg_pick(12, ZRewards.league_key(5), ZRewards.league_species)
  ZAutosave.due.clear
  saved = pbSave
  result = { "saved" => saved ? true : false, "beaten" => ZRewards.league_beaten, "record" => record.call,
             "owed" => ZRewards.league_owed, "next" => shown.call([next_egg])[0],
             "eggs" => eggs_in.call($Trainer.party).size + eggs_in.call(stored.call).size, "seed" => $PokemonGlobal.z_draw_seed }
  $PokemonGlobal.z_league_beaten = 0
  ZAutosave.due.clear
ensure
  $z_check_unstub.call
  $z_check_unstub = nil
  $z_check_finale = nil
end
result
"""

LEAGUE_RELOAD_SOURCE = """
%s
$z_check_unstub.call
$z_check_unstub = nil
{ "beaten" => ZRewards.league_beaten, "record" => record.call, "owed" => ZRewards.league_owed,
  "eggs" => eggs_in.call($Trainer.party).size + eggs_in.call(stored.call).size,
  "seed" => $PokemonGlobal.z_draw_seed, "saves" => ZAutosave.saves, "idle" => ZNuzlocke.map_idle? }
"""


def league_source(template: str) -> str:
    return (
        (template % LEAGUE_HELPERS_SOURCE)
        .replace("{fights}", json.dumps(LEAGUE_FIGHTS[:5], ensure_ascii=False))
        .replace("{changed}", json.dumps(json.dumps(LEAGUE_CHANGED)))
        .replace("{mint}", str(LEAGUE_MINT))
    )


def league_kinds(record: list[Any]) -> list[tuple[int, list[str]]]:
    return [
        (fight, [part[0] if isinstance(part, list) else part for part in parts])
        for fight, parts in record
    ]


def league_texts(paid: dict[str, Any]) -> list[str]:
    return [text for text, _, _ in paid["said"]]


def check_league_eggs(
    result: CheckResult, label: str, paid: dict[str, Any], fights: range, where: str, block: int
) -> None:
    found = {fight: parts[0] for fight, parts in paid["record"] if fight in fights}
    eggs = [egg for egg in paid[where] if egg[2] in {LEAGUE_EGG_TEXT.format(n) for n in fights}]
    result.expect(
        sorted(found) == list(fights)
        and [[part[1], part[2]] for _, part in sorted(found.items())]
        == [egg[:2] for egg in sorted(eggs, key=lambda egg: egg[2])],
        f"{label}: an egg for each of fights {fights.start} to {fights.stop - 1} in the"
        f" {where}: {eggs}",
    )
    pool = expected_forms(*expected_egg_range(LEAGUE_BADGES), True)
    result.expect(
        bool(eggs) and all((species, form) in pool for species, form, _ in eggs),
        f"{label}: each from the window of {LEAGUE_BADGES} badges ({len(pool)} species-forms)",
    )
    texts = league_texts(paid)
    result.expect(
        texts.count(LEAGUE_BLOCK_TEXTS[block]) == 1
        and not any(LEAGUE_BLOCK_TEXTS[1 - block] == text for text in texts)
        and not any(size for _, size, _ in paid["said"])
        and paid["due"] == ["reward"],
        f"{label}: said {sorted(set(texts))}, no menu, autosave due {paid['due']}",
    )


def check_league_held(result: CheckResult, read: dict[str, Any]) -> None:
    four = read["room_4"]
    result.expect(
        [fight for fight, _ in four["record"]] == [1, 2, 3, 4]
        and sum(text.startswith(LEAGUE_HELD_START) for text in league_texts(four)) == 1,
        f"no room for the fifth egg: {len(four['record'])} paid, told {league_texts(four)[-1]!r}",
    )
    for key, when in (("no_room_at_once", "the next update"), ("no_room_later", "5 s later")):
        held = read[key]
        result.expect(
            held["record"] == four["record"] and not held["said"] and not held["due"],
            f"still no room at {when}: nothing given, nothing said",
        )
    back = read["room_back"]
    result.expect(
        read["room_at_once"] == 4
        and back["record"][:4] == four["record"]
        and back["record"] == read["won_5"]["record"],
        f"room again: the fifth given on the next try, the egg drawn before: {back['record'][4:]}",
    )


def check_league_changed(result: CheckResult, read: dict[str, Any]) -> None:
    full = read["bag_full"]
    result.expect(
        [fight for fight, _ in full["record"]] == [2, 3, 4, 5]
        and sum(text.startswith(LEAGUE_HELD_START) for text in league_texts(full)) == 1,
        f"the bag holding no more Caramelos Raros: fights"
        f" {[fight for fight, _ in full['record']]} paid, fight 1 owed",
    )
    changed = read["changed"]
    kinds = league_kinds(changed["record"])
    result.expect(
        kinds
        == [(1, ["item"]), (2, ["mint"]), (3, ["nothing"]), (4, ["nothing"]), (5, ["tm", "egg"])],
        f"leagueRewards changed: given {changed['record']}; an unknown item, a Mega Stone with"
        " no living species for it and an empty fight give nothing",
    )
    candies, mints, mint = read["gained"]
    menus = [(size, cancel) for _, size, cancel in full["said"] if size]
    result.expect(
        candies == 3
        and mints == 1
        and changed["record"][1][1] == [["mint", mint]]
        and menus == [(len(MINTS), 0)],
        f"3 candies and the {mint} picked in the bag ({candies}, {mints}); the one menu lists the"
        f" mints alone, with no way back: {menus}",
    )
    last = read["changed_credits"]
    result.expect(
        league_kinds(last["record"][5:]) == [(6, ["egg"]), (7, ["nothing"]), (8, ["item"])],
        f"and at the credits: {last['record'][5:]}",
    )


def check_league_rewards(session: Session, result: CheckResult) -> None:
    ready = eval_json(session, "[ZPackage.applied?, $scene.is_a?(Scene_Map), ZNuzlocke.map_idle?]")
    if ready != [True, True, True]:
        raise CheckError(f"no game set up by the package idle on a map: {ready}")
    eval_json(session, FINALE_SETUP_SOURCE % ((FINALE_BEATEN,) * 5))
    read = eval_json(
        session,
        OWN_ASIDE_SOURCE
        + league_source(LEAGUE_SOURCE).replace(
            json.dumps(LEAGUE_FIGHTS[:5], ensure_ascii=False),
            json.dumps(LEAGUE_FIGHTS, ensure_ascii=False),
        ),
    )
    result.expect(read["sync_off"] is True, "the sync off, with no player's key: wins still mark")
    lost = read["lost_4"]
    result.expect(
        not lost["record"] and not lost["said"] and not lost["party"] and not lost["pc"],
        f"a loss at fight 4 gives nothing: {lost['record']}",
    )
    lent = read["lent"]
    result.expect(
        not lent["record"] and not lent["said"],
        "fight 5 won with the party lent away (V172): nothing given until it is back",
    )
    result.expect(
        read["gym_first"] == [True, []],
        f"a gym's reward still to choose goes first: {read['gym_first']}",
    )
    won = read["won_5"]
    check_league_eggs(result, "fight 5 won, a full party", won, range(1, 6), "pc", 0)
    result.expect(won["size"] == 6 and not won["party"], "the full party is left as it was")
    for key, label in (
        ("again_5", "the next update"),
        ("rewon_5", "the five won again"),
        ("lost_7", "a loss at fight 7"),
    ):
        paid = read[key]
        result.expect(
            paid["record"] == won["record"] and not paid["said"] and paid["pc"] == won["pc"],
            f"{label}: nothing more given",
        )
    ended = read["credits"]
    result.expect(len(ended["party"]) == 2, "at the credits, two places in the party filled first")
    ended = {**ended, "pc": ended["party"] + ended["pc"]}
    check_league_eggs(result, "the credits", ended, range(6, 9), "pc", 1)
    species = [parts[0][1] for _, parts in ended["record"]]
    result.expect(len(set(species)) == 8, f"eight different species: {species}")
    result.expect(
        read["again_credits"]["record"] == ended["record"] and not read["again_credits"]["said"],
        "the credits again: nothing more given",
    )
    result.expect(read["redrawn"] is True, "owed again from the start, the same eight are drawn")
    check_league_held(result, read)
    check_league_changed(result, read)
    result.expect(read["restored"] == [True] * 6, f"everything put back: {read['restored']}")


def check_league_rewards_save(session: Session, result: CheckResult) -> None:
    ready = eval_json(
        session,
        "[ZPackage.applied?, $scene.is_a?(Scene_Map), ZNuzlocke.map_idle?, ZRewards.league_beaten,"
        " ZRewards.next_gym]",
    )
    if ready != [True, True, True, 0, None]:
        raise CheckError(f"no fresh game idle on a map with no reward owed: {ready}")
    eval_json(session, FINALE_SETUP_SOURCE % ((FINALE_BEATEN,) * 5))
    read = eval_json(session, league_source(LEAGUE_SAVE_SOURCE))
    result.expect(
        read["saved"]
        and read["beaten"] == 1
        and [fight for fight, _ in read["record"]] == [1, 2, 3, 4]
        and read["owed"] == [5]
        and read["eggs"] == 4,
        f"saved with four fights paid {read['record']}, fight 5 owed and its egg to be"
        f" {read['next']}",
    )
    path = session.settings.data / LEAGUE_RECORD
    path.write_text(json.dumps(read, ensure_ascii=False), encoding="utf-8")
    result.see(f"recorded in {path}; now stop, run the same save, Continuar and read the messages")


def check_league_rewards_reload(session: Session, result: CheckResult) -> None:
    path = session.settings.data / LEAGUE_RECORD
    if not path.is_file():
        raise CheckError(f"no {path.name}: run `z check league-rewards-save`, then reload the save")
    record = json.loads(path.read_text(encoding="utf-8"))
    read = eval_json(session, league_source(LEAGUE_RELOAD_SOURCE))
    if read["seed"] != record["seed"]:
        raise CheckError(f"another save: seed {read['seed']}, recorded {record['seed']}")
    result.expect(read["idle"], "the game idle on the map, its messages read")
    result.expect(
        read["record"] == [*record["record"], [5, [record["next"]]]],
        f"the four paid before the reload stay as they were and the fifth, owed, is paid:"
        f" {read['record']}",
    )
    result.expect(
        read["eggs"] == 5 and not read["owed"], f"{read['eggs']} eggs in all, {read['owed']} owed"
    )
    result.see(f"autosaves since this launch: {read['saves']}")


SHINIES_SOURCE = """
r = {}
said = []
asked = []
kernel = class << Kernel; self; end
species_name = lambda { |id| getConstantName(PBSpecies, id) }
settings = ZPackage.settings
keys = ["wildShinyBase", "wildShinyRiseOn", "wildShinyRise", "wildShinyMax", "eggShinyBase",
        "eggShinyRiseOn", "eggShinyRise", "eggShinyMax", "shinyEggChain", "shinyCap"]
saved = {}
keys.each { |key| saved[key] = settings[key] }
fields = [:z_shinies, :z_shiny_badges, :z_egg_drought, :z_shiny_eggs_owed, :z_shiny_eggs_given]
fields_before = fields.map { |name| $PokemonGlobal.send(name) }
party_before = $Trainer.party
owned_before = $Trainer.owned.clone
seen_before = $Trainer.seen.clone
due_before = ZAutosave.due.clone
map = $game_map.map_id
wild_before = ($PokemonGlobal.z_draw_wild || {})[map]
wild_before = wild_before.clone if wild_before
paused = $PokemonGlobal.pause_random_species
make = lambda do |species, level|
  pause_random_species
  begin
    PokeBattle_Pokemon.new(getConst(PBSpecies, species), level, $Trainer)
  ensure
    paused ? pause_random_species : resume_random_species
  end
end
at_value = lambda do |pokemon, value|
  pokemon.personalID = pokemon.trainerID ^ value
  pokemon
end
state = lambda do
  [ZShinies.count, $PokemonGlobal.z_shiny_badges, ZShinies.drought("wild"), ZShinies.drought("egg"),
   ZShinies.owed, ZShinies.given, ZAutosave.due.dup]
end
kernel.send(:alias_method, :z_check_message, :pbMessage)
kernel.send(:define_method, :pbMessage) { |message, *rest| said.push(message.to_s); 0 }
kernel.send(:alias_method, :z_check_confirm, :pbConfirmMessage)
kernel.send(:define_method, :pbConfirmMessage) { |message, *rest| asked.push(message.to_s); false }
Object.send(:alias_method, :z_check_hatch_animation, :pbHatchAnimation)
Object.send(:define_method, :pbHatchAnimation) { |*args| true }
hatch = lambda do |egg_base|
  settings["eggShinyBase"] = egg_base
  settings["eggShinyRiseOn"] = false
  egg = ZRewards.make_egg(getConst(PBSpecies, :{egg_species}), 0)
  egg.eggsteps = 1
  $Trainer.party.push(egg)
  egg.eggsteps = 0
  ZAutosave.due.clear
  send(:pbHatch, egg)
  settings["eggShinyBase"] = saved["eggShinyBase"]
  settings["eggShinyRiseOn"] = saved["eggShinyRiseOn"]
  [egg.isEgg?, egg.isShiny?, egg.z_shiny_counted == true] + state.call
end
begin
  r["idle"] = [ZNuzlocke.map_idle?, ZNuzlocke.in_prison?, $game_temp.in_battle]
  r["badges"] = $Trainer.numbadges
  $Trainer.party = []
  $PokemonGlobal.z_shinies = 0
  $PokemonGlobal.z_egg_drought = 0
  $PokemonGlobal.z_shiny_eggs_owed = 0
  $PokemonGlobal.z_shiny_eggs_given = 0
  ZAutosave.due.clear
  r["wild_thresholds"] = (0..4).map do |dry|
    $PokemonGlobal.z_shiny_badges = $Trainer.numbadges - dry
    [ZShinies.drought("wild"), ZShinies.threshold("wild")]
  end
  r["egg_thresholds"] = (0..4).map do |dry|
    $PokemonGlobal.z_egg_drought = dry
    [ZShinies.drought("egg"), ZShinies.threshold("egg")]
  end
  settings["wildShinyRiseOn"] = false
  settings["eggShinyRiseOn"] = false
  r["rise_off"] = [ZShinies.threshold("wild"), ZShinies.threshold("egg")]
  settings["wildShinyRiseOn"] = saved["wildShinyRiseOn"]
  settings["eggShinyRiseOn"] = saved["eggShinyRiseOn"]
  $PokemonGlobal.z_shiny_badges = $Trainer.numbadges
  settings["wildShinyBase"] = 1000
  settings["wildShinyMax"] = 1100
  r["changed"] = ZShinies.threshold("wild")
  settings["wildShinyBase"] = saved["wildShinyBase"]
  settings["wildShinyMax"] = saved["wildShinyMax"]
  $PokemonGlobal.z_egg_drought = 0
  probe = make.call(:{species}, 5)
  r["boundaries"] = ["wild", "egg"].map do |kind|
    limit = ZShinies.threshold(kind)
    below = ZShinies.roll(at_value.call(probe, limit - 1), kind)
    value_below = ZShinies.value(probe)
    at = ZShinies.roll(at_value.call(probe, limit), kind)
    [kind, limit, value_below, below, ZShinies.value(probe), at]
  end
  settings["wildShinyRiseOn"] = false
  settings["wildShinyBase"] = 65536
  shiny = make.call(:{species}, 5)
  wild_shiny = pbGenerateWildPokemon(getConst(PBSpecies, :{species}), 5)
  type = getConst(PBTrainers, "{trainer}")
  raw = load_data("Data/trainers.dat").find { |trainer| trainer[0] == type }
  trainer_high = pbLoadTrainer(type, raw[1], raw[4])[2].map { |poke| poke.shinyflag }
  settings["wildShinyBase"] = 0
  plain = make.call(:{species}, 5)
  wild_plain = pbGenerateWildPokemon(getConst(PBSpecies, :{species}), 5)
  trainer_low = pbLoadTrainer(type, raw[1], raw[4])[2].map { |poke| poke.shinyflag }
  r["created"] = [shiny.shinyflag, plain.shinyflag, wild_shiny.shinyflag, wild_plain.shinyflag,
                  trainer_high == trainer_low, trainer_high.size]
  r["pinned"] = [shiny.isShiny?, plain.isShiny?]
  settings["wildShinyBase"] = 65536
  r["pinned_back"] = [shiny.isShiny?, plain.isShiny?]
  r["met"] = state.call
  $PokemonGlobal.z_shiny_badges = $Trainer.numbadges - 2
  $PokemonGlobal.z_egg_drought = 2
  gift = make.call(:{species}, 5)
  pbAddToPartySilent(gift)
  ZShinies.party_update
  r["gift"] = [gift.isShiny?, gift.z_shiny_counted == true] + state.call + [ZShinies.threshold("egg")]
  ZShinies.party_update
  r["gift_again"] = ZShinies.count
  stored = make.call(:{species}, 5)
  ZAutosave.due.clear
  box = $PokemonStorage.pbStoreCaught(stored)
  r["stored"] = [box, stored.isShiny?] + state.call
  $PokemonStorage.pbDelete(box, $PokemonStorage[box].pokemon.index { |mon| mon.equal?(stored) }) if box >= 0
  settings["wildShinyBase"] = saved["wildShinyBase"]
  settings["wildShinyRiseOn"] = saved["wildShinyRiseOn"]
  $Trainer.party = []
  $PokemonGlobal.z_egg_drought = 0
  r["plain_hatch"] = hatch.call(0)
  r["plain_hatch_2"] = hatch.call(0)
  $Trainer.party = []
  $PokemonGlobal.z_shinies = 0
  r["shiny_hatch"] = hatch.call(65536)
  r["pick_again"] = ZShinies.egg_pick(ZShinies.given) == ZShinies.egg_pick(ZShinies.given)
  said.clear
  asked.clear
  ZAutosave.due.clear
  size = $Trainer.party.size
  ZShinies.map_update
  bonus = $Trainer.party.size > size ? $Trainer.party.last : nil
  window = ZDraw.egg_range(ZDraw.badges)
  r["window"] = window
  r["bonus"] = [said.dup, asked.dup, state.call,
                bonus ? [bonus.isEgg?, species_name.call(bonus.species), bonus.form, bonus.obtainText,
                         $Trainer.owned[bonus.species] == true] : nil]
  ZShinies.map_update
  r["bonus_again"] = [$Trainer.party.size, ZShinies.owed]
  $Trainer.party = []
  settings["shinyEggChain"] = false
  r["chain_off"] = hatch.call(65536)
  settings["shinyEggChain"] = saved["shinyEggChain"]
  $Trainer.party = []
  $PokemonGlobal.z_shiny_eggs_owed = 0
  $PokemonGlobal.z_shinies = saved["shinyCap"] - 1
  r["below_cap"] = hatch.call(65536)
  $PokemonGlobal.z_shiny_eggs_owed = 0
  $Trainer.party = []
  r["at_cap"] = hatch.call(65536)
  $PokemonGlobal.z_shiny_eggs_owed = 0
  $Trainer.party = []
  switches_before = [$game_switches[{potion}], $game_switches[{ursaring}]]
  capped = lambda do
    out = {}
    out["capped"] = ZShinies.capped?
    out["roll"] = ["wild", "egg"].map { |kind| ZShinies.roll(at_value.call(probe, 0), kind) }
    settings["wildShinyRiseOn"] = false
    settings["wildShinyBase"] = 65536
    out["made"] = make.call(:{species}, 5).isShiny?
    out["wild"] = pbGenerateWildPokemon(getConst(PBSpecies, :{species}), 5).isShiny?
    settings["wildShinyBase"] = 0
    $game_switches[{potion}] = true
    potion = make.call(:{species}, 5)
    Events.onWildPokemonCreate.trigger(nil, potion)
    out["potion"] = potion.isShiny?
    $game_switches[{potion}] = switches_before[0]
    $game_switches[{ursaring}] = true
    bear = make.call(:{forced}, 5)
    Events.onWildPokemonCreate.trigger(nil, bear)
    out["ursaring"] = bear.isShiny?
    $game_switches[{ursaring}] = switches_before[1]
    settings["wildShinyBase"] = saved["wildShinyBase"]
    settings["wildShinyRiseOn"] = saved["wildShinyRiseOn"]
    out["hatch"] = hatch.call(65536)
    $PokemonGlobal.z_shiny_eggs_owed = 0
    $Trainer.party = []
    out
  end
  begin
    $PokemonGlobal.z_shinies = saved["shinyCap"] - 1
    r["cap_less_one"] = capped.call
    $PokemonGlobal.z_shinies = saved["shinyCap"]
    r["cap_held"] = capped.call
    $PokemonGlobal.z_shinies = saved["shinyCap"]
    settings["shinyCap"] = saved["shinyCap"] + 1
    r["cap_raised"] = capped.call
    settings["shinyCap"] = saved["shinyCap"]
  ensure
    $game_switches[{potion}] = switches_before[0]
    $game_switches[{ursaring}] = switches_before[1]
  end
  r["cap_switches"] = [$game_switches[{potion}], $game_switches[{ursaring}]] == switches_before
  $PokemonGlobal.z_shinies = 0
  shown = []
  questions = []
  scene = Object.new
  (class << scene; self; end).send(:define_method, :pbDisplay) { |message| shown.push(message.to_s) }
  (class << scene; self; end).send(:define_method, :pbShowCommands) { |message, commands, *rest| questions.push(message.to_s); 0 }
  (class << scene; self; end).send(:define_method, :pbRelease) { |*args| nil }
  (class << scene; self; end).send(:define_method, :pbRefresh) { nil }
  screen = PokemonStorageScreen.new(scene, $PokemonStorage)
  settings["wildShinyRiseOn"] = false
  settings["wildShinyBase"] = 65536
  kept = make.call(:{species}, 5)
  settings["wildShinyBase"] = 0
  loose = make.call(:{species}, 5)
  answer = screen.pbRelease([0, 0], kept)
  r["release_shiny"] = [answer, shown.dup, questions.dup]
  shown.clear
  questions.clear
  screen.pbRelease([0, 0], loose)
  r["release_plain"] = [shown.dup, questions.dup]
ensure
  kernel.send(:alias_method, :pbMessage, :z_check_message)
  kernel.send(:alias_method, :pbConfirmMessage, :z_check_confirm)
  Object.send(:alias_method, :pbHatchAnimation, :z_check_hatch_animation)
  Object.send(:private, :pbHatchAnimation)
  keys.each { |key| settings[key] = saved[key] }
  fields.each_with_index { |name, index| $PokemonGlobal.send("#{name}=", fields_before[index]) }
  $Trainer.party = party_before
  $Trainer.owned.replace(owned_before)
  $Trainer.seen.replace(seen_before)
  $PokemonGlobal.z_draw_wild[map] = wild_before if $PokemonGlobal.z_draw_wild
  $PokemonGlobal.z_draw_wild.delete(map) if $PokemonGlobal.z_draw_wild && wild_before.nil?
  ZAutosave.due.replace(due_before)
end
r["restored"] = [keys.all? { |key| settings[key] == saved[key] },
                 fields.map { |name| $PokemonGlobal.send(name) } == fields_before,
                 $Trainer.party.equal?(party_before), ZAutosave.due == due_before,
                 ($PokemonGlobal.z_draw_wild || {})[map] == wild_before]
r
"""

SHINIES_AUTOSAVE_SOURCE = """
settings = ZPackage.settings
$z_check_shinies = [settings["wildShinyBase"], settings["wildShinyRiseOn"], $PokemonGlobal.z_shinies,
                    $PokemonGlobal.z_shiny_badges, $PokemonGlobal.z_egg_drought, $Trainer.party]
$PokemonGlobal.z_shinies = 0
$Trainer.party = []
settings["wildShinyRiseOn"] = false
settings["wildShinyBase"] = 65536
paused = $PokemonGlobal.pause_random_species
pause_random_species
begin
  gift = PokeBattle_Pokemon.new(getConst(PBSpecies, :{species}), 5, $Trainer)
ensure
  paused ? pause_random_species : resume_random_species
end
settings["wildShinyBase"] = $z_check_shinies[0]
settings["wildShinyRiseOn"] = $z_check_shinies[1]
$Trainer.party.push(gift)
[ZAutosave.saves, gift.isShiny?]
"""

SHINIES_AUTOSAVE_CLEANUP_SOURCE = """
state = $z_check_shinies
if state
  $Trainer.party = state[5]
  $PokemonGlobal.z_shinies = state[2]
  $PokemonGlobal.z_shiny_badges = state[3]
  $PokemonGlobal.z_egg_drought = state[4]
  ZPackage.settings["wildShinyBase"] = state[0]
  ZPackage.settings["wildShinyRiseOn"] = state[1]
end
$z_check_shinies = nil
ZAutosave.due.clear
pbSave
"""


def shinies_source() -> str:
    return (
        SHINIES_SOURCE.replace("{species}", SHINIES_SPECIES)
        .replace("{egg_species}", SHINIES_EGG_SPECIES)
        .replace("{trainer}", SHINIES_TRAINER)
        .replace("{forced}", SHINIES_FORCED_SPECIES)
        .replace("{potion}", str(SHINIES_POTION_SWITCH))
        .replace("{ursaring}", str(SHINIES_URSARING_SWITCH))
    )


def expected_threshold(settings: dict[str, Any], kind: str, dry: int) -> int:
    base = settings[f"{kind}ShinyBase"]
    if settings[f"{kind}ShinyRiseOn"] is not True:
        return base
    return min(base + settings[f"{kind}ShinyRise"] * dry, max(settings[f"{kind}ShinyMax"], base))


def check_shiny_odds(result: CheckResult, read: dict[str, Any], settings: dict[str, Any]) -> None:
    for kind in ("wild", "egg"):
        got = [tuple(pair) for pair in read[f"{kind}_thresholds"]]
        wanted = [(dry, expected_threshold(settings, kind, dry)) for dry in range(5)]
        result.expect(got == wanted, f"{kind} odds at droughts 0–4: {got}")
    off = read["rise_off"]
    result.expect(
        off == [settings["wildShinyBase"], settings["eggShinyBase"]],
        f"the rise switched off: wild {off[0]}, egg {off[1]}, the bases",
    )
    result.expect(
        read["changed"] == 1000, f"the wild base changed in memory to 1000: {read['changed']}"
    )
    for kind, limit, below_value, below, at_value, at in read["boundaries"]:
        result.expect(
            below_value == limit - 1 and below is True and at_value == limit and at is False,
            f"{kind} roll at {limit}: value {below_value} shiny {below}, value {at_value} shiny {at}",
        )
    shiny, plain, wild_shiny, wild_plain, trainers_same, trainer_size = read["created"]
    result.expect(
        [shiny, plain, wild_shiny, wild_plain] == [True, False, True, False],
        f"made for the player and wild at the odds 65,536 and 0: {[shiny, plain, wild_shiny, wild_plain]}",
    )
    result.expect(
        trainers_same and trainer_size > 0,
        f"{SHINIES_TRAINER}'s {trainer_size} Pokémon unchanged by the odds: {trainers_same}",
    )
    result.expect(
        read["pinned"] == [True, False] and read["pinned_back"] == [True, False],
        f"the roll kept when the odds change: {read['pinned']}, {read['pinned_back']}",
    )


def check_shiny_gifts(result: CheckResult, read: dict[str, Any], settings: dict[str, Any]) -> None:
    badges = read["badges"]
    count, due = read["met"][0], read["met"][6]
    result.expect(
        count == 0 and due == [],
        f"a shiny made and met, not got: {count} shinies, due {due}",
    )
    shiny, counted, count, last, wild_dry, egg_dry, _owed, _given, due, egg_odds = read["gift"]
    result.expect(
        shiny and counted and count == 1 and last == badges and wild_dry == 0 and egg_dry == 0,
        f"a shiny gift in the party, droughts 2 and 2: got ({counted}), {count} shiny, "
        f"droughts {wild_dry} and {egg_dry}",
    )
    result.expect(
        egg_odds == settings["eggShinyBase"] and due == ["shiny"],
        f"the egg odds back at {egg_odds}, autosave due {due}",
    )
    result.expect(read["gift_again"] == 1, f"seen again in the party, still {read['gift_again']}")
    box, shiny, count, *_rest, due = read["stored"]
    result.expect(
        box >= 0 and shiny and count == 2 and due == ["shiny"],
        f"a shiny stored in the PC (box {box}): {count} shinies, due {due}",
    )


def check_shiny_hatches(
    result: CheckResult, read: dict[str, Any], settings: dict[str, Any]
) -> None:
    cap = settings["shinyCap"]
    for label, wanted_dry in (("plain_hatch", 1), ("plain_hatch_2", 2)):
        egg, shiny, counted, count, _last, _wild, egg_dry, owed, _given, due = read[label]
        result.expect(
            not egg and not shiny and egg_dry == wanted_dry and owed == 0 and due == ["hatch"],
            f"a hatch at the odds 0: shiny {shiny}, egg drought {egg_dry}, owed {owed}, due {due}",
        )
    egg, shiny, counted, count, _last, _wild, egg_dry, owed, _given, due = read["shiny_hatch"]
    result.expect(
        not egg and shiny and counted and count == 1 and egg_dry == 0 and owed == 1,
        f"a shiny hatch: got ({counted}), {count} shiny, egg drought {egg_dry}, {owed} egg owed",
    )
    result.expect(sorted(due) == ["hatch", "shiny"], f"the shiny hatch's autosave due {due}")
    result.expect(read["pick_again"] is True, "the owed egg's draw the same twice")
    said, asked, state, bonus = read["bonus"]
    low, high = read["window"]
    pool = expected_forms(low, high, True)
    result.expect(
        low == 0
        and bonus is not None
        and bonus[0] is True
        and (bonus[1], bonus[2]) in pool
        and bonus[4] is False
        and bonus[3] == "Huevo de un Pokémon shiny.",
        f"the owed egg given: {bonus}, in the {len(pool)} catchable species-forms of {low}–{high}, "
        f"not owned",
    )
    result.expect(
        state[4] == 0 and state[5] == 1 and state[6] == ["egg"] and len(said) == 1,
        f"owed {state[4]}, given {state[5]}, due {state[6]}, said {said}, asked {asked}",
    )
    result.expect(
        read["bonus_again"] == [2, 0],
        f"nothing more given: the hatched one and the egg in the party, owed {read['bonus_again']}",
    )
    for label, wanted_shiny, wanted_owed, case in (
        ("chain_off", True, 0, "chain off"),
        ("below_cap", True, 1, f"{cap - 1} shinies held"),
        ("at_cap", False, 0, f"{cap} shinies held"),
    ):
        _egg, shiny, _counted, count, *_rest = read[label]
        owed = read[label][7]
        result.expect(
            shiny is wanted_shiny and owed == wanted_owed,
            f"a hatch at the odds 65,536 with {case}: shiny {shiny}, {count} shinies, {owed} egg owed",
        )


def check_shiny_cap(result: CheckResult, read: dict[str, Any], settings: dict[str, Any]) -> None:
    cap = settings["shinyCap"]
    for label, held, wanted, case in (
        ("cap_less_one", cap - 1, True, f"{cap - 1} shinies held, the cap {cap}"),
        ("cap_held", cap, False, f"{cap} shinies held, the cap {cap}"),
        ("cap_raised", cap, True, f"{cap} shinies held, the cap raised in memory to {cap + 1}"),
    ):
        out = read[label]
        got = [
            *out["roll"],
            out["made"],
            out["wild"],
            out["potion"],
            out["ursaring"],
            out["hatch"][1],
        ]
        count, owed = out["hatch"][3], out["hatch"][7]
        result.expect(
            out["capped"] is (not wanted) and got == [wanted] * len(got),
            f"with {case}: capped {out['capped']}; wild and egg roll at value 0, made for the player "
            f"and wild at the odds 65,536, wild under S{SHINIES_POTION_SWITCH}, a wild "
            f"{SHINIES_FORCED_SPECIES} under S{SHINIES_URSARING_SWITCH} and a hatch at the odds "
            f"65,536 shiny {got}",
        )
        wanted_count = held + 1 if wanted else held
        result.expect(
            count == wanted_count,
            f"with {case}: {count} shinies after the hatch, {owed} egg owed",
        )
    result.expect(read["cap_switches"] is True, "S457 and S482 put back")


def check_shiny_release(result: CheckResult, read: dict[str, Any]) -> None:
    answer, shown, questions = read["release_shiny"]
    result.expect(
        answer is False and shown == [SHINIES_RELEASE_REFUSED] and questions == [],
        f"releasing a shiny refused: {answer}, said {shown}, asked {questions}",
    )
    shown, questions = read["release_plain"]
    result.expect(
        questions == [SHINIES_RELEASE_QUESTION] and shown == [],
        f"releasing a plain one asked as Z does: asked {questions}, said {shown}",
    )


def check_shiny_autosave(session: Session, result: CheckResult) -> None:
    start = autosave_count(session)
    settled = wait_for_autosave(session, start, AUTOSAVE_QUIET_SECONDS)
    if settled != start:
        result.see(f"an autosave already due was taken first ({start} → {settled})")
    since = len(log_lines(session, "package autosave "))
    try:
        before, shiny = eval_json(
            session, SHINIES_AUTOSAVE_SOURCE.replace("{species}", SHINIES_SPECIES)
        )
        after = wait_for_autosave(session, before, AUTOSAVE_WAIT_SECONDS)
        kinds = [kind for _, _, kind in autosave_lines(session, since)]
        result.expect(
            shiny is True and after == before + 1 and kinds == ["shiny"],
            f"a shiny joining the party: one autosave ({before} → {after}) logged after {kinds}",
        )
    finally:
        eval_json(session, SHINIES_AUTOSAVE_CLEANUP_SOURCE)
        result.see("party and shiny counts put back and saved again")


def check_shinies(session: Session, result: CheckResult) -> None:
    count = len(log_lines(session, SHINIES_LINE))
    result.expect(count == 1, f"{count} '{SHINIES_LINE}' log lines")
    ready = eval_json(session, "[ZPackage.applied?, $scene.is_a?(Scene_Map), ZNuzlocke.map_idle?]")
    if ready != [True, True, True]:
        raise CheckError(f"no game set up by the package idle on a map: {ready}")
    settings = default_settings()["settings"]
    read = eval_json(session, shinies_source())
    check_shiny_odds(result, read, settings)
    check_shiny_gifts(result, read, settings)
    check_shiny_hatches(result, read, settings)
    check_shiny_cap(result, read, settings)
    check_shiny_release(result, read)
    result.expect(
        read["restored"] == [True] * 5,
        f"settings, counts, party, due and the map's wild table put back: {read['restored']}",
    )
    check_shiny_autosave(session, result)


SPRITES_SOURCE = f"""
{list(CORE_FORMS)!r}.map do |form|
  [false, true].map do |shiny|
    [false, true].map do |back|
      pbCheckPokemonBitmapFiles([{MINIOR}, back, false, shiny, form, false])
    end
  end
end
"""


def sprite_file(resolved: Any) -> str | None:
    if not isinstance(resolved, str):
        return None
    name = resolved.replace("\\", "/")
    return name if name.lower().endswith(".png") else f"{name}.png"


def check_sprites(session: Session, result: CheckResult) -> None:
    target = game_dir(session.settings)
    meteor = (target / BATTLERS / f"{MINIOR}.png").read_bytes()
    meteor_back = (target / BATTLERS / f"{MINIOR}b.png").read_bytes()
    read = eval_json(session, SPRITES_SOURCE)
    for form, ((front, back), (shiny_front, shiny_back)) in zip(CORE_FORMS, read, strict=True):
        for resolved, expected, plain_meteor, side in (
            (front, front_name(form), meteor, "front"),
            (back, back_name(form), meteor_back, "back"),
        ):
            drawn = sprite_file(resolved)
            path = target / drawn if drawn else None
            own = path is not None and path.is_file() and path.read_bytes() != plain_meteor
            result.expect(
                drawn == expected and own,
                f"plain Minior form {form} {side}: draws {drawn}, a file of its own: {own}",
            )
        result.expect(
            sprite_file(shiny_front) == shipped_front(form),
            f"shiny Minior form {form} front: draws {sprite_file(shiny_front)}",
        )
        has_back = (target / shipped_back(form)).is_file()
        wanted = shipped_back(form) if has_back else back_name(form)
        result.expect(
            sprite_file(shiny_back) == wanted,
            f"shiny Minior form {form} back: draws {sprite_file(shiny_back)}",
        )


REVIVE_SETUP_SOURCE = """
$z_check_notices ||= []
meta = class << ZActions; self; end
meta.send(:alias_method, :z_check_announce, :announce) unless meta.method_defined?(:z_check_announce)
meta.send(:define_method, :announce) { |text| $z_check_notices.push(text) }
paused = $PokemonGlobal.pause_random_species
pause_random_species
begin
  mon = PokeBattle_Pokemon.new(getConst(PBSpecies, :PIKACHU), 9)
ensure
  paused ? pause_random_species : resume_random_species
end
mon.name = "%s"
$z_check_revive = { "mon" => mon, "deaths" => $PokemonGlobal.z_deaths,
                    "done" => ($PokemonGlobal.z_actions_done || []).dup }
$Trainer.party.push(mon)
mon.hp = 0
[mon.personalID, ZNuzlocke.dead?(mon), mon.hp]
"""

REVIVE_STATUS_SOURCE = """
mon = $z_check_revive["mon"]
{
  "dead" => ZNuzlocke.dead?(mon),
  "hp" => mon.hp,
  "total" => mon.totalhp,
  "offered" => ZActions.offered,
  "pending" => ZActions.pending.map { |action| action["id"] },
  "fetches" => ZActions.fetches,
  "applied" => ZActions.applied.dup,
  "refused" => ZActions.refused.size,
  "done" => ($PokemonGlobal.z_actions_done || []).dup,
  "notices" => ($z_check_notices || []).dup,
  "uploads" => ZSync.uploads,
  "failures" => ZSync.failures,
  "busy" => !ZSync.upload.nil?,
  "outbox" => ZSync.outbox.map { |entry| entry["id"] },
  "pending_events" => ZSync.pending.size,
  "due" => ZAutosave.due.dup
}
"""

REVIVE_REPLAY_SOURCE = """
text = File.open(ZSync.fetch_answer_file("actions"), "rb") { |io| io.read }
headers = File.open(ZSync.fetch_headers_file("actions"), "rb") { |io| io.read }
signature = ZSettings::SIGNATURE.match(headers)[1]
before = ZActions.refused.size
fetches = ZActions.fetches
r = {}
r["replayed"] = ZActions.fetched(text, headers)
r["pending"] = ZActions.pending.size
ZActions.offer(%s)
r["fetch_due"] = ZActions.fetch_due?
r["forged"] = ZActions.fetched(text.sub(/"personalId":-?\\d+/, '"personalId":1'), headers)
r["wrong"] = ZActions.fetched(text, headers.sub(signature, "0" * 64))
r["unsigned"] = ZActions.fetched(text, "HTTP/1.1 200 OK\\r\\n")
r["refused"] = ZActions.refused.size - before
r["fetches"] = ZActions.fetches - fetches
r["body"] = text
r
"""

REVIVE_CLEANUP_SOURCE = """
state = $z_check_revive
if state
  $Trainer.party.delete_if { |mon| mon.equal?(state["mon"]) }
  $PokemonGlobal.z_deaths = state["deaths"]
  $PokemonGlobal.z_actions_done = state["done"]
end
meta = class << ZActions; self; end
if meta.method_defined?(:z_check_announce)
  meta.send(:alias_method, :announce, :z_check_announce)
  meta.send(:remove_method, :z_check_announce)
end
$z_check_revive = nil
$game_temp.in_battle = false
ZActions.forget
ZSync.client = nil
ZAutosave.due.clear
ZSync.drop_pending
pbSave
$Trainer.party.size
"""


def revive_status(session: Session) -> dict[str, Any]:
    return eval_json(session, REVIVE_STATUS_SOURCE)


def wait_for_revive(
    session: Session, done: Callable[[dict[str, Any]], bool], seconds: float
) -> dict[str, Any]:
    deadline = time.monotonic() + seconds
    while True:
        status = revive_status(session)
        if done(status) or time.monotonic() >= deadline:
            return status
        time.sleep(AUTOSAVE_POLL_SECONDS)


def revive_upload(session: Session) -> dict[str, Any]:
    uploads = eval_json(session, OLD_SETTINGS_UPLOAD)
    return wait_for_revive(
        session,
        lambda s: s["uploads"] > uploads and not s["busy"] and not s["outbox"],
        REVIVE_WAIT_SECONDS,
    )


def site_actors() -> tuple[str, str, str]:
    rows = site_rows(
        'select sp.series_id, sp.user_id, (select id from "user" where name = ?) as admin'
        ' from series_player sp join series s on s.id = sp.series_id join "user" u'
        " on u.id = sp.user_id where s.number = ? and u.name = ?",
        REVIVE_ADMIN,
        SYNC_SERIES,
        SYNC_PLAYER,
    )
    if not rows or rows[0]["admin"] is None:
        raise CheckError(
            f"no {SYNC_PLAYER} in Series {SYNC_SERIES} or no {REVIVE_ADMIN} on the site"
        )
    return rows[0]["series_id"], rows[0]["user_id"], rows[0]["admin"]


def queue_revive(personal_id: int, label: str) -> str:
    series, player, admin = site_actors()
    action = f"check-{label}-{int(time.time())}"
    site_write(
        "insert into game_action (id, series_id, user_id, kind, personal_id, pokemon, queued_by)"
        " values (?, ?, ?, 'revive', ?, ?, ?)",
        action,
        series,
        player,
        personal_id,
        json.dumps({"species": "pikachu", "nickname": REVIVE_NICKNAME, "level": 9}),
        admin,
    )
    return action


def site_event_ids() -> set[str]:
    return {row["id"] for row in site_rows("select id from series_event")}


def site_action(action: str) -> dict[str, Any]:
    rows = site_rows("select * from game_action where id = ?", action)
    return dict(rows[0]) if rows else {}


def check_admin_revive(session: Session, result: CheckResult) -> None:
    check_sync_ready(session, result)
    actions: list[str] = []
    try:
        personal_id, dead, hp = eval_json(session, REVIVE_SETUP_SOURCE % REVIVE_NICKNAME)
        result.expect(dead is True and hp == 0, f"{REVIVE_NICKNAME} dead at {hp} HP: {dead}")
        synced = wait_for_revive(
            session,
            lambda s: (
                not s["outbox"] and not s["busy"] and not s["due"] and not s["pending_events"]
            ),
            REVIVE_WAIT_SECONDS,
        )
        state = site_state()
        held = json.loads(state["state"]) if state else {}
        result.expect(
            any(mon.get("personalId") == personal_id for mon in held.get("fainted", [])),
            f"the death uploaded: the site's state holds {REVIVE_NICKNAME} ({personal_id}) among"
            f" {len(held.get('fainted', []))} fainted; outbox {synced['outbox']}",
        )
        sync_player_file(session, SYNC_OFFLINE_SITE)
        before = revive_status(session)
        action = queue_revive(personal_id, "revive")
        actions.append(action)
        eval_json(session, OLD_SETTINGS_UPLOAD)
        offline = wait_for_revive(
            session,
            lambda s: s["failures"] > before["failures"] and not s["busy"],
            REVIVE_WAIT_SECONDS,
        )
        result.expect(
            offline["dead"] is True
            and offline["fetches"] == before["fetches"]
            and not offline["pending"],
            f"queued as {action} while offline: {offline['failures']} failed uploads, no fetch,"
            f" {REVIVE_NICKNAME} still dead",
        )
        eval_json(session, "$game_temp.in_battle = true\nZSync.client = :winhttp\nZSync.retry_now")
        sync_player_file(session, SYNC_SITE)
        eval_json(session, OLD_SETTINGS_UPLOAD)
        since = len(bridge_log(session))
        fetched = wait_for_revive(
            session, lambda s: action in s["pending"] and not s["busy"], REVIVE_WAIT_SECONDS
        )
        time.sleep(REVIVE_HOLD_SECONDS)
        held_back = revive_status(session)
        result.expect(
            action in fetched["offered"]
            and fetched["pending"] == [action]
            and held_back["dead"] is True
            and action not in held_back["applied"],
            f"back online the answer offers {fetched['offered']}, the fetch takes {fetched['pending']};"
            f" in a battle {REVIVE_NICKNAME} stays dead",
        )
        due = eval_json(
            session,
            'ZAutosave.due.push("check")\n$game_temp.in_battle = false\nZActions.update\n'
            'kept = ZNuzlocke.dead?($z_check_revive["mon"])\nZAutosave.due.delete("check")\nkept',
        )
        result.expect(due is True, f"with an autosave due, still dead: {due}")
        applied = wait_for_revive(
            session,
            lambda s: action in s["applied"] and not s["outbox"] and not s["busy"] and not s["due"],
            REVIVE_WAIT_SECONDS,
        )
        row = site_action(action)
        events = site_rows("select kind, data from series_event where id = ?", row.get("event_id"))
        result.expect(
            applied["dead"] is False
            and applied["hp"] == applied["total"]
            and REVIVE_NOTICE in applied["notices"]
            and action in applied["done"],
            f"applied: {REVIVE_NICKNAME} alive at {applied['hp']}/{applied['total']} HP, notices"
            f" {applied['notices']}, kept done in the save's data",
        )
        result.expect(
            row.get("outcome") == "applied"
            and len(events) == 1
            and events[0]["kind"] == "revive"
            and json.loads(events[0]["data"]).get("action") == action,
            f"the site marks {action} {row.get('outcome')} by event {row.get('event_id')}:"
            f" {[dict(e) for e in events]}",
        )
        fetch_lines = [
            line for line in bridge_log(session)[since:] if "package sync actions fetch " in line
        ]
        result.see(f"fetches: {fetch_lines}")
        again = revive_upload(session)
        result.expect(
            action not in again["offered"],
            f"the next answer no longer offers it: {again['offered']}",
        )
        replay = eval_json(session, REVIVE_REPLAY_SOURCE % json.dumps([action]))
        result.expect(
            replay["replayed"] is True and replay["pending"] == 0 and replay["fetch_due"] is False,
            f"the same signed body replayed takes nothing, and offering {action} again fetches"
            f" nothing: {[replay[k] for k in ('replayed', 'pending', 'fetch_due')]}",
        )
        result.expect(
            replay["forged"] is False
            and replay["wrong"] is False
            and replay["unsigned"] is False
            and replay["refused"] == 3,
            f"a forged body, a wrong signature and an answer with none refused: {replay['refused']}",
        )
        time.sleep(REVIVE_HOLD_SECONDS)
        once = revive_status(session)
        lines = [
            line
            for line in bridge_log(session)[since:]
            if f"package admin action {action}: " in line
        ]
        result.expect(
            once["applied"].count(action) == 1 and len(lines) == 1,
            f"applied once: {lines}",
        )
        alive = queue_revive(personal_id, "alive")
        actions.append(alive)
        revive_upload(session)
        dropped = wait_for_revive(
            session,
            lambda s: alive in s["done"] and not s["outbox"] and not s["busy"] and not s["due"],
            REVIVE_WAIT_SECONDS,
        )
        row = site_action(alive)
        result.expect(
            alive in dropped["done"]
            and alive not in dropped["applied"]
            and row.get("outcome") == "unapplied"
            and row.get("reason") == "not fallen",
            f"a revive of a living Pokémon is not applied and leaves the queue: {row.get('outcome')},"
            f" {row.get('reason')}",
        )
    finally:
        party = eval_json(session, REVIVE_CLEANUP_SOURCE)
        for action in actions:
            event = site_action(action).get("event_id")
            site_write("delete from game_action where id = ?", action)
            if event:
                site_write("delete from series_event where id = ?", event)
        sync_player_file(session, None)
        result.see(
            f"{REVIVE_NICKNAME}, the deaths, the done actions, the site's actions {actions} and"
            f" their revive event and {PLAYER_FILE} put back and saved again (party {party})"
        )


GIFT_NAME = "Regalo"
GIFT_HOLD_SECONDS = 2.0
GIFT_ITEMS = (("SHINYZADOR", "Poción Brillante", 2), ("REVIVE", "Revivir", 1))
GIFT_STRONG = "METAGROSS"
GIFT_PICKED = {
    "species": "RAICHU",
    "form": 1,
    "level": 33,
    "nature": "TIMID",
    "ability": "WONDERGUARD",
    "moves": ["THUNDERBOLT", "SPLASH"],
    "shiny": True,
}

GIFT_SETUP_SOURCE = """
$z_check_notices ||= []
meta = class << ZActions; self; end
meta.send(:alias_method, :z_check_announce, :announce) unless meta.method_defined?(:z_check_announce)
meta.send(:define_method, :announce) { |text| $z_check_notices.push(text) }
Object.send(:alias_method, :z_check_enter_name, :z_nicknames_enter_pokemon_name)
Object.send(:define_method, :z_nicknames_enter_pokemon_name) { |*args| "%s" }
global = $PokemonGlobal
$z_check_gifts = {
  "party" => $Trainer.party.dup, "done" => (global.z_actions_done || []).dup,
  "owned" => $Trainer.owned.dup, "seen" => $Trainer.seen.dup, "credits" => global.z_credits,
  "prison" => global.z_prison, "shinies" => [global.z_shinies, global.z_shiny_badges, global.z_egg_drought],
  "stored" => ZSync.all_pokemon.map { |mon| mon.personalID }, "bag" => {}
}
ZAutosave.event(ZAutosave::ADMIN)
$Trainer.party.size
"""

GIFT_STATUS_SOURCE = """
{
  "party" => $Trainer.party.size,
  "pending" => ZActions.pending.map { |action| action["id"] },
  "applied" => ZActions.applied.dup,
  "done" => ($PokemonGlobal.z_actions_done || []).dup,
  "notices" => ($z_check_notices || []).dup,
  "uploads" => ZSync.uploads,
  "busy" => !ZSync.upload.nil?,
  "outbox" => ZSync.outbox.map { |entry| entry["id"] },
  "pending_events" => ZSync.pending.size,
  "due" => ZAutosave.due.dup
}
"""

GIFT_BAG_SOURCE = """
held = {}
%s.each do |name|
  item = getConst(PBItems, name)
  held[name] = $PokemonBag.pbQuantity(item)
  $z_check_gifts["bag"][item] ||= held[name]
end
held
"""

GIFT_MADE_SOURCE = """
known = $z_check_gifts["stored"]
made = ZSync.all_pokemon.reject { |mon| known.include?(mon.personalID) }
made.map do |mon|
  {
    "species" => getConstantName(PBSpecies, mon.species), "form" => mon.form, "level" => mon.level,
    "name" => mon.name, "nature" => getConstantName(PBNatures, mon.nature),
    "ability" => getConstantName(PBAbilities, mon.ability),
    "moves" => mon.moves.select { |move| move.id > 0 }.map { |move| getConstantName(PBMoves, move.id) },
    "shiny" => mon.isShiny? ? true : false, "hp" => [mon.hp, mon.totalhp], "item" => mon.item,
    "own" => mon.getAbilityList.map { |ability, slot| [getConstantName(PBAbilities, ability), slot] },
    "owned" => $Trainer.owned[mon.species] == true, "trainer" => mon.trainerID == $Trainer.id,
    "total" => ZStrong.total(mon), "party" => $Trainer.party.any? { |member| member.equal?(mon) },
    "id" => mon.personalID
  }
end
"""

GIFT_FILL_SOURCE = """
paused = $PokemonGlobal.pause_random_species
pause_random_species
begin
  %s.each do |name|
    mon = PokeBattle_Pokemon.new(getConst(PBSpecies, name), 9, $Trainer)
    mon.name = "Relleno"
    mon.shinyflag = false
    $z_check_gifts["stored"].push(mon.personalID)
    ($z_check_gifts["filler"] ||= []).push(mon.personalID)
    $Trainer.party.push(mon)
  end
ensure
  paused ? pause_random_species : resume_random_species
end
[$Trainer.party.size, ZStrong.count]
"""

GIFT_EMPTY_SOURCE = """
state = $z_check_gifts
$Trainer.party.delete_if { |mon| !state["party"].any? { |kept| kept.equal?(mon) } }
$Trainer.party.size
"""

GIFT_ABILITY_SOURCE = """
known = $z_check_gifts["stored"]
mon = ZSync.all_pokemon.find { |one| !known.include?(one.personalID) && one.z_ability }
slots = mon.getAbilityList
slot = mon.abilityIndex
mon.setAbility(slots[0][1])
changed = getConstantName(PBAbilities, mon.ability)
mon.setAbility(slot)
copy = Marshal.load(Marshal.dump(mon))
[changed, getConstantName(PBAbilities, slots[0][0]), getConstantName(PBAbilities, copy.ability),
 ($PokemonGlobal.random_abs_pokemon[mon.species] || {}).values.any? { |list| list.any? { |entry| entry[1] == ZGifts::GIVEN_SLOT } }]
"""

GIFT_CLEANUP_SOURCE = """
state = $z_check_gifts
if state
  known = state["stored"].reject { |id| (state["filler"] || []).include?(id) }
  $Trainer.party = state["party"]
  storage = $PokemonStorage
  storage.maxBoxes.times do |box|
    storage.maxPokemon(box).times do |slot|
      mon = storage[box, slot]
      storage[box, slot] = nil if mon && !known.include?(mon.personalID)
    end
  end
  state["bag"].each do |item, count|
    extra = $PokemonBag.pbQuantity(item) - count
    $PokemonBag.pbDeleteItem(item, extra) if extra > 0
  end
  $Trainer.owned = state["owned"]
  $Trainer.seen = state["seen"]
  global = $PokemonGlobal
  global.z_actions_done = state["done"]
  global.z_credits = state["credits"]
  global.z_prison = state["prison"]
  global.z_shinies, global.z_shiny_badges, global.z_egg_drought = state["shinies"]
end
if Object.private_method_defined?(:z_check_enter_name) || Object.method_defined?(:z_check_enter_name)
  Object.send(:alias_method, :z_nicknames_enter_pokemon_name, :z_check_enter_name)
  Object.send(:remove_method, :z_check_enter_name)
  Object.send(:private, :z_nicknames_enter_pokemon_name)
end
meta = class << ZActions; self; end
if meta.method_defined?(:z_check_announce)
  meta.send(:alias_method, :announce, :z_check_announce)
  meta.send(:remove_method, :z_check_announce)
end
$z_check_gifts = nil
ZActions.forget
ZAutosave.due.clear
ZSync.drop_pending
pbSave
$Trainer.party.size
"""


def gift_status(session: Session) -> dict[str, Any]:
    return eval_json(session, GIFT_STATUS_SOURCE)


def wait_for_gift(
    session: Session, done: Callable[[dict[str, Any]], bool], seconds: float
) -> dict[str, Any]:
    deadline = time.monotonic() + seconds
    while True:
        status = gift_status(session)
        if done(status) or time.monotonic() >= deadline:
            return status
        time.sleep(AUTOSAVE_POLL_SECONDS)


def item_gift(item: str, name: str, count: int) -> dict[str, Any]:
    return {"kind": "giftItem", "item": {"item": item, "name": name, "pocket": 1}, "count": count}


def pokemon_gift(species: str, picked: dict[str, Any] | None = None) -> dict[str, Any]:
    picked = picked or {}
    ability = picked.get("ability")
    return {
        "kind": "giftPokemon",
        "species": {"id": species, "name": species.capitalize()},
        "form": {"form": picked.get("form", 0), "name": None, "showdown": None},
        "level": picked.get("level", 20),
        "nature": picked.get("nature"),
        "ability": {"id": ability, "name": ability} if ability else None,
        "moves": [{"id": move, "name": move} for move in picked.get("moves", [])],
        "shiny": picked.get("shiny"),
    }


def queue_gift(gift: dict[str, Any], label: str) -> str:
    series, player, admin = site_actors()
    action = f"check-{label}-{int(time.time())}"
    site_write(
        "insert into game_action (id, series_id, user_id, kind, gift, queued_by)"
        " values (?, ?, ?, ?, ?, ?)",
        action,
        series,
        player,
        gift["kind"],
        json.dumps(gift),
        admin,
    )
    return action


def give(session: Session, gift: dict[str, Any], label: str, actions: list[str]) -> dict[str, Any]:
    action = queue_gift(gift, label)
    actions.append(action)
    eval_json(session, OLD_SETTINGS_UPLOAD)
    status = wait_for_gift(
        session,
        lambda s: (
            action in s["done"]
            and not s["outbox"]
            and not s["busy"]
            and not s["due"]
            and not s["pending_events"]
        ),
        REVIVE_WAIT_SECONDS,
    )
    if action not in status["done"]:
        raise CheckError(f"{action} never reached the game: {status}")
    row = site_action(action)
    events = site_rows("select kind, data from series_event where id = ?", row.get("event_id"))
    data = [json.loads(event["data"]) for event in events if event["kind"] == gift["kind"]]
    return {
        "action": action,
        "status": status,
        "row": row,
        "data": data[0] if data else {},
        "reported": row.get("outcome") == "applied"
        and len(data) == 1
        and data[0].get("action") == action
        and status["applied"].count(action) == 1,
    }


def made_by_gift(session: Session, species: str) -> dict[str, Any]:
    made = [mon for mon in eval_json(session, GIFT_MADE_SOURCE) if mon["species"] == species]
    return made[0] if len(made) == 1 else {}


def check_gift_items(session: Session, result: CheckResult, actions: list[str]) -> None:
    names = [name for name, _, _ in GIFT_ITEMS]
    for item, name, count in GIFT_ITEMS:
        before = eval_json(session, GIFT_BAG_SOURCE % json.dumps(names))
        given = give(session, item_gift(item, name, count), f"item-{item.lower()}", actions)
        after = eval_json(session, GIFT_BAG_SOURCE % json.dumps(names))
        changed = {key: after[key] - before[key] for key in names if after[key] != before[key]}
        notices = [line for line in given["status"]["notices"] if "te ha dado" in line]
        result.expect(
            given["reported"]
            and changed == {item: count}
            and notices[-1].startswith("Un admin te ha dado: ")
            and given["data"].get("item") == item
            and given["data"].get("count") == count,
            f"{count} {item}, which no random item can be, given as it is: the Bag gains {changed},"
            f" {notices[-1:]}, the site's event {given['data']}",
        )


def check_gift_picked(session: Session, result: CheckResult, actions: list[str]) -> None:
    given = give(
        session,
        pokemon_gift("RAICHU", GIFT_PICKED),
        "picked",
        actions,
    )
    mon = made_by_gift(session, "RAICHU")
    result.expect(
        given["reported"]
        and all(mon.get(key) == value for key, value in GIFT_PICKED.items())
        and mon["party"]
        and mon["name"] == GIFT_NAME
        and mon["hp"][0] == mon["hp"][1]
        and mon["item"] == 0
        and mon["owned"]
        and mon["trainer"],
        f"a Pokémon as picked, in the party, nicknamed, owned and healed: {mon}",
    )
    result.expect(
        given["data"].get("species") == "Raichu-Alola"
        and given["data"].get("nickname") == GIFT_NAME
        and given["data"].get("shiny") is True
        and given["data"].get("pc") is False,
        f"the site's event: {given['data']}",
    )
    state = site_state()
    held = json.loads(state["state"])["pokemon"] if state else []
    sheet = next((one for one in held if one.get("personalId") == mon.get("id")), {})
    result.expect(
        sheet.get("ability") == "wonderguard"
        and sheet.get("nature") == "timid"
        and sheet.get("moves", {}).get("current") == ["thunderbolt", "splash"],
        f"the site's state holds it: {sheet.get('species')}, {sheet.get('ability')},"
        f" {sheet.get('nature')}, {sheet.get('moves', {}).get('current')}",
    )
    changed, first, copied, leaked = eval_json(session, GIFT_ABILITY_SOURCE)
    result.expect(
        changed == first and copied == "WONDERGUARD" and leaked is False,
        f"its own abilities stay open to it ({changed}), the given one is kept by a save ({copied})"
        f" and is not in the species' list: {leaked}",
    )


def check_gift_blank(session: Session, result: CheckResult, actions: list[str]) -> None:
    given = give(session, pokemon_gift("MEWTWO", {"level": 100}), "blank", actions)
    mon = made_by_gift(session, "MEWTWO")
    result.expect(
        given["reported"]
        and mon.get("total", 0) > 600
        and mon["level"] == 100
        and mon["party"] is False
        and given["data"].get("pc") is True
        and f"más de {default_settings()['settings']['catchMax']}" in given["status"]["notices"][-1]
        and len(mon["moves"]) > 0
        and mon["ability"] in [name for name, _ in mon["own"]],
        f"one above the 600 line and the level cap given all the same, the rest left to the game,"
        f" and sent to the PC: {mon}, {given['status']['notices'][-1:]}",
    )


def check_gift_room(session: Session, result: CheckResult, actions: list[str]) -> None:
    size = eval_json(session, GIFT_EMPTY_SOURCE)
    size, _ = eval_json(session, GIFT_FILL_SOURCE % json.dumps(["CATERPIE"] * (6 - size)))
    given = give(session, pokemon_gift("EEVEE"), "full", actions)
    mon = made_by_gift(session, "EEVEE")
    notices = given["status"]["notices"]
    result.expect(
        size == 6
        and given["status"]["party"] == 6
        and given["reported"]
        and mon.get("party") is False
        and mon["name"] == GIFT_NAME
        and given["data"].get("pc") is True
        and "te espera en el Rancho" in notices[-1],
        f"with a party of {size} it goes to the PC: {mon.get('name')}, {notices[-2:]},"
        f" the site's event {given['data']}",
    )
    kept = eval_json(session, GIFT_EMPTY_SOURCE)
    size, strong = eval_json(session, GIFT_FILL_SOURCE % json.dumps([GIFT_STRONG] * 2))
    given = give(session, pokemon_gift("DRAGONITE"), "strong", actions)
    mon = made_by_gift(session, "DRAGONITE")
    result.expect(
        strong >= 2
        and given["status"]["party"] == size < 6
        and given["reported"]
        and mon.get("party") is False
        and given["data"].get("pc") is True
        and "fue enviado al Rancho" in given["status"]["notices"][-1],
        f"a strong one over the limit ({strong} held, party {kept} + 2) goes to the PC:"
        f" {given['status']['notices'][-1:]}",
    )
    eval_json(session, GIFT_EMPTY_SOURCE)


def check_gift_forms(session: Session, result: CheckResult, actions: list[str]) -> None:
    for species, item, move in (
        ("HOOPA", 0, None),
        ("GIRATINA", "GRISEOUSORB", None),
        ("KELDEO", 0, "SECRETSWORD"),
    ):
        given = give(session, pokemon_gift(species, {"form": 1}), species.lower(), actions)
        mon = made_by_gift(session, species)
        wanted = eval_json(session, f"getConst(PBItems, :{item})") if item else 0
        result.expect(
            given["reported"]
            and mon.get("form") == 1
            and mon["item"] == wanted
            and (move is None or move in mon["moves"]),
            f"{species} kept in its form 1: item {mon.get('item')}, {mon.get('moves')}",
        )
        eval_json(session, GIFT_EMPTY_SOURCE)


def check_gift_refused(session: Session, result: CheckResult, actions: list[str]) -> None:
    for label, gift, reason in (
        ("no-item", item_gift("NOSUCHITEM", "Nada", 1), "the game has no such item"),
        ("no-form", pokemon_gift("ARCEUS", {"form": 9}), "the game does not keep that form"),
    ):
        refused = give(session, gift, label, actions)
        row = refused["row"]
        result.expect(
            row.get("outcome") == "unapplied"
            and row.get("reason") == reason
            and refused["action"] not in refused["status"]["applied"],
            f"{label}: {row.get('outcome')}, {row.get('reason')}",
        )


def check_gift_prison(session: Session, result: CheckResult, actions: list[str]) -> None:
    eval_json(session, "$PokemonGlobal.z_prison = true")
    waiting = queue_gift(pokemon_gift("EEVEE"), "prison")
    actions.append(waiting)
    item = give(session, item_gift("POTION", "Poción", 1), "prison-item", actions)
    time.sleep(GIFT_HOLD_SECONDS)
    held = gift_status(session)
    result.expect(
        item["reported"] and held["pending"] == [waiting] and waiting not in held["done"],
        f"with the party lent the Pokémon waits ({held['pending']}) and an item goes through",
    )
    eval_json(session, "$PokemonGlobal.z_prison = $z_check_gifts['prison']")
    freed = wait_for_gift(
        session,
        lambda s: waiting in s["done"] and not s["outbox"] and not s["busy"] and not s["due"],
        REVIVE_WAIT_SECONDS,
    )
    result.expect(
        freed["applied"].count(waiting) == 1 and site_action(waiting).get("outcome") == "applied",
        f"once it is back, the Pokémon is given: {site_action(waiting).get('outcome')}",
    )


def check_gift_credits(session: Session, result: CheckResult, actions: list[str]) -> None:
    before = site_state()
    eval_json(session, "$PokemonGlobal.z_credits = true")
    for label, gift in (
        ("credits-item", item_gift("POTION", "Poción", 1)),
        ("credits-pokemon", pokemon_gift("EEVEE")),
    ):
        action = queue_gift(gift, label)
        actions.append(action)
        eval_json(session, "ZActions.ask\ntrue")
        wait_for_gift(
            session,
            lambda s, action=action: (
                action in s["done"] and not s["outbox"] and not s["busy"] and not s["due"]
            ),
            REVIVE_WAIT_SECONDS,
        )
        row = site_action(action)
        result.expect(
            row.get("outcome") == "applied" and row.get("event_id") is not None,
            f"past the credits, {gift['kind']} given and reported back: {row.get('outcome')} by"
            f" {row.get('event_id')}",
        )
    after = site_state()
    result.expect(
        before is not None and after is not None and before["state"] == after["state"],
        "the state the site holds is the one from before the credits",
    )
    eval_json(session, "$PokemonGlobal.z_credits = $z_check_gifts['credits']")


def check_admin_gifts(session: Session, result: CheckResult) -> None:
    check_sync_ready(session, result)
    actions: list[str] = []
    events = site_event_ids()
    try:
        eval_json(session, GIFT_SETUP_SOURCE % GIFT_NAME)
        eval_json(session, GIFT_BAG_SOURCE % json.dumps(["POTION"]))
        check_gift_items(session, result, actions)
        check_gift_picked(session, result, actions)
        check_gift_blank(session, result, actions)
        check_gift_room(session, result, actions)
        check_gift_forms(session, result, actions)
        check_gift_refused(session, result, actions)
        check_gift_prison(session, result, actions)
        check_gift_credits(session, result, actions)
    finally:
        party = eval_json(session, GIFT_CLEANUP_SOURCE)
        for action in actions:
            site_write("delete from game_action where id = ?", action)
        for event in site_event_ids() - events:
            site_write("delete from series_event where id = ?", event)
        sync_player_file(session, None)
        result.see(
            f"the gifts, the Bag, the party, the PC, the site's {len(actions)} actions and their"
            f" events and {PLAYER_FILE} put back and saved again (party {party})"
        )


OUTDATED_SAVE = "outdated check"
OUTDATED_WHERE = "Comprobación"
OUTDATED_HOLD_SECONDS = 3.0
OUTDATED_HOLD_OFF = (290, 300)

OUTDATED_SETUP_SOURCE = """
$z_check_notices = []
meta = class << ZSync; self; end
meta.send(:alias_method, :z_check_announce, :announce) unless meta.method_defined?(:z_check_announce)
meta.send(:define_method, :announce) { |text| $z_check_notices.push(text) }
ZPackage::VERSION
"""

OUTDATED_STATUS_SOURCE = """
{
  "uploads" => ZSync.uploads,
  "refusals" => ZSync.refusals,
  "outdated" => ZSync.outdated,
  "failures" => ZSync.failures,
  "busy" => !ZSync.upload.nil?,
  "due" => ZSync.due,
  "outbox" => ZSync.outbox.map { |entry| entry["id"] },
  "pending" => ZSync.pending.size,
  "autosave_due" => ZAutosave.due.dup,
  "hold" => (ZSync.instance_variable_get(:@retry_frame) - Graphics.frame_count) / Graphics.frame_rate,
  "notices" => ($z_check_notices || []).dup,
  "answer" => ZSync.answers.last
}
"""

OUTDATED_EVENT_SOURCE = f"""
ZSync.event("blackout", "where" => "{OUTDATED_WHERE}", "party" => [])
ZAutosave.event("{OUTDATED_SAVE}")
ZSync.pending.size
"""

OUTDATED_AGAIN = "ZSync.instance_variable_set(:@due, true)\nZSync.retry_now\nZSync.refusals"

OUTDATED_CLEANUP_SOURCE = """
meta = class << ZSync; self; end
if meta.method_defined?(:z_check_announce)
  meta.send(:alias_method, :announce, :z_check_announce)
  meta.send(:remove_method, :z_check_announce)
end
$z_check_notices = nil
ZSync.retry_now
ZSync.refusals
"""


def outdated_status(session: Session) -> dict[str, Any]:
    return eval_json(session, OUTDATED_STATUS_SOURCE)


def wait_for_outdated(
    session: Session, done: Callable[[dict[str, Any]], bool], seconds: float
) -> dict[str, Any]:
    deadline = time.monotonic() + seconds
    while True:
        status = outdated_status(session)
        if done(status) or time.monotonic() >= deadline:
            return status
        time.sleep(AUTOSAVE_POLL_SECONDS)


def site_package() -> sqlite3.Row:
    rows = site_rows(
        "select s.min_package_version, p.package_version, p.state_at, p.synced_at, p.last_event"
        ' from player_state p join series s on s.id = p.series_id join "user" u on u.id = p.user_id'
        " where s.number = ? and u.name = ?",
        SYNC_SERIES,
        SYNC_PLAYER,
    )
    if not rows:
        raise CheckError(f"no state of {SYNC_PLAYER} in the local site's Series {SYNC_SERIES}")
    return rows[0]


def set_site_minimum(minimum: int | None) -> None:
    site_write("update series set min_package_version = ? where number = ?", minimum, SYNC_SERIES)


def check_outdated_package(session: Session, result: CheckResult) -> None:
    before = site_package()
    check_sync_ready(session, result)
    events: list[str] = []
    try:
        version = eval_json(session, OUTDATED_SETUP_SOURCE)
        minimum = version + 1
        set_site_minimum(minimum)
        held = site_package()
        start = outdated_status(session)
        since = len(bridge_log(session))
        eval_json(session, OUTDATED_EVENT_SOURCE)
        refused = wait_for_outdated(
            session,
            lambda s: s["refusals"] > start["refusals"] and not s["busy"],
            SYNC_WAIT_SECONDS,
        )
        events = [event for event in refused["outbox"] if event not in start["outbox"]]
        after = site_package()
        result.expect(
            refused["refusals"] == start["refusals"] + 1
            and refused["outdated"] == minimum
            and (refused["answer"] or {}).get("outdated") == minimum
            and (refused["answer"] or {}).get("last") is None
            and refused["uploads"] == start["uploads"]
            and refused["failures"] == start["failures"],
            f"package v{version} against the site's minimum v{minimum}: refused with"
            f" {refused['answer']}, {refused['uploads'] - start['uploads']} uploads answered,"
            f" {refused['failures'] - start['failures']} failures counted",
        )
        result.expect(
            len(events) == 1 and refused["due"] is True,
            f"its event kept in the outbox for later: {events}, outbox {refused['outbox']}",
        )
        result.expect(
            not site_events(events)
            and after["state_at"] == held["state_at"]
            and after["synced_at"] == held["synced_at"]
            and after["last_event"] == held["last_event"]
            and after["package_version"] == held["package_version"],
            f"the site stored nothing: no event, state at {after['state_at']}, synced at"
            f" {after['synced_at']}, package v{after['package_version']} as before",
        )
        result.expect(
            OUTDATED_HOLD_OFF[0] <= refused["hold"] <= OUTDATED_HOLD_OFF[1],
            f"the next upload held off {refused['hold']} s",
        )
        noticed = wait_for_outdated(
            session, lambda s: bool(s["notices"]) and not s["autosave_due"], SYNC_WAIT_SECONDS
        )
        result.expect(
            len(noticed["notices"]) == 1
            and f"v{version}" in noticed["notices"][0]
            and f"v{minimum}" in noticed["notices"][0]
            and "Reinicia el juego" in noticed["notices"][0],
            f"the notice shown on the map: {noticed['notices']}",
        )
        time.sleep(OUTDATED_HOLD_SECONDS)
        held_off = outdated_status(session)
        result.expect(
            held_off["refusals"] == refused["refusals"]
            and held_off["uploads"] == refused["uploads"]
            and not held_off["busy"],
            f"{OUTDATED_HOLD_SECONDS} s later no upload went: {held_off['refusals']} refusals",
        )
        count = eval_json(session, OUTDATED_AGAIN)
        again = wait_for_outdated(
            session, lambda s: s["refusals"] > count and not s["busy"], SYNC_WAIT_SECONDS
        )
        time.sleep(OUTDATED_HOLD_SECONDS)
        once = outdated_status(session)
        result.expect(
            again["refusals"] == count + 1
            and again["failures"] == start["failures"]
            and events[0] in again["outbox"]
            and len(once["notices"]) == 1,
            f"refused again with the hold-off cut short: the event still kept, the notice"
            f" not shown again ({len(once['notices'])})",
        )
        lines = [
            line
            for line in bridge_log(session)[since:]
            if "package sync upload refused: " in line or "package sync outdated notice" in line
        ]
        result.see(f"log: {lines}")
        set_site_minimum(version)
        eval_json(session, OUTDATED_AGAIN)
        taken = wait_for_outdated(
            session,
            lambda s: s["uploads"] > again["uploads"] and not s["busy"] and not s["outbox"],
            SYNC_WAIT_SECONDS,
        )
        stored = site_events(events)
        updated = site_package()
        result.expect(
            taken["outdated"] is None
            and (taken["answer"] or {}).get("outdated") is None
            and not taken["outbox"]
            and set(stored) == set(events)
            and updated["package_version"] == version,
            f"with the minimum at v{version} the next upload is taken: answered"
            f" {taken['answer']}, event stored {sorted(stored)}, the site records package"
            f" v{updated['package_version']}",
        )
    finally:
        eval_json(session, OUTDATED_CLEANUP_SOURCE)
        set_site_minimum(before["min_package_version"])
        site_write(
            "update player_state set package_version = ? where series_id ="
            " (select id from series where number = ?)"
            ' and user_id = (select id from "user" where name = ?)',
            before["package_version"],
            SYNC_SERIES,
            SYNC_PLAYER,
        )
        for row in site_events(events).values():
            site_write("delete from series_event where id = ?", row["id"])
        sync_player_file(session, None)
        result.see(
            f"the site's minimum ({before['min_package_version'] or 'none'}), Red's package version, the"
            f" events {events}, ZSync's notice and {PLAYER_FILE} put back"
        )


FINISHED_SAVE = "finished check"
FINISHED_WHERE = "Comprobación"
FINISHED_QUIET_SECONDS = 5.0

FINISHED_STATUS_SOURCE = """
{
  "uploads" => ZSync.uploads,
  "refusals" => ZSync.refusals,
  "failures" => ZSync.failures,
  "finished" => ZSync.finished,
  "busy" => !ZSync.upload.nil?,
  "due" => ZSync.due,
  "outbox" => ZSync.outbox.map { |entry| entry["id"] },
  "pending" => ZSync.pending.size,
  "autosave_due" => ZAutosave.due.dup,
  "answers" => ZSync.answers.size,
  "answer" => ZSync.answers.last
}
"""

FINISHED_EVENT_SOURCE = f"""
ZSync.event("blackout", "where" => "{FINISHED_WHERE}", "party" => [])
ZAutosave.event("{FINISHED_SAVE}")
ZSync.pending.map {{ |entry| entry["id"] }}
"""


def finished_status(session: Session) -> dict[str, Any]:
    return eval_json(session, FINISHED_STATUS_SOURCE)


def wait_for_finished(
    session: Session, done: Callable[[dict[str, Any]], bool], seconds: float
) -> dict[str, Any]:
    deadline = time.monotonic() + seconds
    while True:
        status = finished_status(session)
        if done(status) or time.monotonic() >= deadline:
            return status
        time.sleep(AUTOSAVE_POLL_SECONDS)


def site_series_state() -> sqlite3.Row:
    rows = site_rows("select state, finished_at from series where number = ?", SYNC_SERIES)
    if not rows:
        raise CheckError(f"no Series {SYNC_SERIES} in the local site")
    return rows[0]


def set_site_series_state(state: str, finished_at: int | None) -> None:
    site_write(
        "update series set state = ?, finished_at = ? where number = ?",
        state,
        finished_at,
        SYNC_SERIES,
    )


def check_series_finished(session: Session, result: CheckResult) -> None:
    check_sync_ready(session, result)
    events: list[str] = []
    try:
        before = site_series_state()
        if before["state"] != "running":
            raise CheckError(f"the local site's Series {SYNC_SERIES} is {before['state']}")
        held = site_package()
        set_site_series_state("finished", int(time.time() * 1000))
        start = finished_status(session)
        since = len(bridge_log(session))
        events += eval_json(session, FINISHED_EVENT_SOURCE)
        answered = wait_for_finished(
            session,
            lambda s: s["answers"] > start["answers"] and not s["busy"],
            SYNC_WAIT_SECONDS,
        )
        after = site_package()
        result.expect(
            answered["finished"] is True
            and (answered["answer"] or {}).get("finished") is True
            and (answered["answer"] or {}).get("last") is None
            and answered["uploads"] == start["uploads"]
            and answered["refusals"] == start["refusals"]
            and answered["failures"] == start["failures"],
            f"Series {SYNC_SERIES} finished: answered {answered['answer']},"
            f" {answered['uploads'] - start['uploads']} uploads confirmed,"
            f" {answered['failures'] - start['failures']} failures counted",
        )
        result.expect(
            not answered["outbox"] and answered["due"] is False and answered["pending"] == 0,
            f"its event {events} dropped: outbox {answered['outbox']}, due {answered['due']}",
        )
        result.expect(
            not site_events(events)
            and after["state_at"] == held["state_at"]
            and after["synced_at"] == held["synced_at"]
            and after["last_event"] == held["last_event"],
            f"the site stored nothing: no event, state at {after['state_at']}, synced at"
            f" {after['synced_at']}, last event {after['last_event']} as before",
        )
        events += eval_json(session, FINISHED_EVENT_SOURCE)
        saved = wait_for_finished(
            session, lambda s: not s["autosave_due"] and s["pending"] == 0, SYNC_WAIT_SECONDS
        )
        time.sleep(FINISHED_QUIET_SECONDS)
        quiet = finished_status(session)
        result.expect(
            not saved["autosave_due"]
            and not quiet["outbox"]
            and quiet["pending"] == 0
            and not quiet["busy"]
            and quiet["answers"] == answered["answers"]
            and quiet["failures"] == start["failures"],
            f"a later event and autosave: nothing kept or sent {FINISHED_QUIET_SECONDS} s later"
            f" (outbox {quiet['outbox']}, {quiet['answers'] - answered['answers']} more answers)",
        )
        lines = [line for line in bridge_log(session)[since:] if "package sync upload " in line]
        result.see(f"log: {lines}")
    finally:
        set_site_series_state("running", None)
        for row in site_events(events).values():
            site_write("delete from series_event where id = ?", row["id"])
        sync_player_file(session, None)
        result.see(
            f"Series {SYNC_SERIES} running again, the events {events}, {PLAYER_FILE} and the"
            " seed's series states put back"
        )


UPDATE_STAND_IN = """
$z_check_restarts = 0
$z_check_title = true
$z_check_body = nil
meta = class << ZUpdate; self; end
unless meta.method_defined?(:z_check_restart)
  meta.send(:alias_method, :z_check_restart, :restart)
  meta.send(:alias_method, :z_check_title, :title?)
  meta.send(:alias_method, :z_check_read, :read)
end
meta.send(:define_method, :restart) do
  @restart_due = false
  $z_check_restarts += 1
end
meta.send(:define_method, :title?) { $z_check_title }
meta.send(:define_method, :read) do |path|
  data = z_check_read(path)
  next data unless $z_check_body && path == file(ZUpdate::BODY_FILE)
  if $z_check_body == "flip"
    data = data.dup
    data[0] = (data[0] ^ 1).chr
    data
  else
    data[0, data.size - 1]
  end
end
true
"""

UPDATE_PUT_BACK = """
ZUpdate.reset
meta = class << ZUpdate; self; end
if meta.method_defined?(:z_check_restart)
  meta.send(:alias_method, :restart, :z_check_restart)
  meta.send(:alias_method, :title?, :z_check_title)
  meta.send(:alias_method, :read, :z_check_read)
  meta.send(:remove_method, :z_check_restart)
  meta.send(:remove_method, :z_check_title)
  meta.send(:remove_method, :z_check_read)
end
$z_check_restarts = nil
$z_check_title = nil
$z_check_body = nil
ZSync.client = nil
true
"""

UPDATE_START_SOURCE = """
ZUpdate.reset
$z_check_restarts = 0
$z_check_title = %s
$z_check_body = %s
ZSync.client = %s
ZUpdate.start
true
"""

UPDATE_STATUS_SOURCE = """
{ "outcome" => ZUpdate.outcome, "reason" => ZUpdate.reason, "busy" => !ZUpdate.step.nil?,
  "written" => ZUpdate.written, "client" => ZUpdate.client.to_s, "rounds" => ZUpdate.rounds,
  "restarts" => $z_check_restarts, "version" => ZPackage::VERSION }
"""

UPDATE_REFUSALS_SOURCE = """
good = [%s]
base = { "build" => "b", "packageVersion" => 9, "commit" => "c",
         "files" => [{ "path" => "z_release.json", "sha256" => "0" * 64, "size" => 1 }] }
unsafe = good.map do |path|
  files = [{ "path" => path, "sha256" => "0" * 64, "size" => 1 }, base["files"][0]]
  ZUpdate.manifest_problem(base.merge("files" => files))
end
text = ZPackageJSON.encode(base)
right = ZSync.hmac_hex(ZSync.player["key"], text)
{ "base" => ZUpdate.manifest_problem(base),
  "unsafe" => unsafe,
  "no_release" => ZUpdate.manifest_problem(base.merge("files" => [])),
  "bad_hash" => ZUpdate.manifest_problem(base.merge("files" => [base["files"][0].merge("sha256" => "x")])),
  "signed" => ZUpdate.signed(text, "X-Z-Signature: " + right + "\\r\\n"),
  "forged" => ZUpdate.signed(text + " ", "X-Z-Signature: " + right + "\\r\\n"),
  "unsigned" => ZUpdate.signed(text, "Content-Type: application/json\\r\\n") }
"""


def update_status(session: Session) -> dict[str, Any]:
    return eval_json(session, UPDATE_STATUS_SOURCE)


def run_update(
    session: Session, *, title: bool, body: str | None = None, winhttp: bool = False
) -> tuple[dict[str, Any], list[str]]:
    since = len(bridge_log(session))
    eval_json(
        session,
        UPDATE_START_SOURCE
        % (
            "true" if title else "false",
            json.dumps(body) if body else "nil",
            ":winhttp" if winhttp else "nil",
        ),
    )
    deadline = time.monotonic() + UPDATE_WAIT_SECONDS
    while True:
        status = update_status(session)
        if (status["outcome"] and not status["busy"]) or time.monotonic() >= deadline:
            break
        time.sleep(AUTOSAVE_POLL_SECONDS)
    lines = [line for line in bridge_log(session)[since:] if "package update " in line]
    return status, lines


def s3_request(method: str, key: str, body: bytes = b"") -> bytes:
    path = urllib.parse.quote(f"/{UPDATE_S3_BUCKET}/{key}", safe="/-_.~")
    stamp = datetime.now(UTC).strftime("%Y%m%dT%H%M%SZ")
    payload = hashlib.sha256(body).hexdigest()
    headers = {
        "host": urllib.parse.urlparse(UPDATE_S3).netloc,
        "x-amz-content-sha256": payload,
        "x-amz-date": stamp,
    }
    names = ";".join(sorted(headers))
    canonical = "\n".join(
        [method, path, "", *(f"{name}:{headers[name]}" for name in sorted(headers)), "", names]
        + [payload]
    )
    scope = f"{stamp[:8]}/{UPDATE_S3_REGION}/s3/aws4_request"
    text = f"AWS4-HMAC-SHA256\n{stamp}\n{scope}\n{hashlib.sha256(canonical.encode()).hexdigest()}"
    access, secret = UPDATE_S3_KEYS
    signing = f"AWS4{secret}".encode()
    for part in (stamp[:8], UPDATE_S3_REGION, "s3", "aws4_request"):
        signing = hmac.new(signing, part.encode(), hashlib.sha256).digest()
    signature = hmac.new(signing, text.encode(), hashlib.sha256).hexdigest()
    request = urllib.request.Request(
        f"{UPDATE_S3}{path}",
        data=body if method == "PUT" else None,
        method=method,
        headers={
            "x-amz-content-sha256": payload,
            "x-amz-date": stamp,
            "Authorization": f"AWS4-HMAC-SHA256 Credential={access}/{scope},"
            f" SignedHeaders={names}, Signature={signature}",
        },
    )
    with urllib.request.urlopen(request, timeout=SYNC_WAIT_SECONDS) as answer:
        return answer.read()


def red_extra_key() -> str:
    rows = site_rows(
        'select s.id as series, u.id as player from series s, "user" u'
        " where s.number = ? and u.name = ?",
        SYNC_SERIES,
        SYNC_PLAYER,
    )
    if not rows:
        raise CheckError(f"no {SYNC_PLAYER} or Series {SYNC_SERIES} in the local site")
    return f"extras/{rows[0]['series']}/{rows[0]['player']}/{UPDATE_EXTRA}"


def site_release_manifest() -> tuple[dict[str, Any], bytes]:
    signature = hmac.new(SYNC_KEY.encode(), UPDATE_PATH.encode(), hashlib.sha256).hexdigest()
    request = urllib.request.Request(
        f"{SYNC_SITE}{UPDATE_PATH}",
        headers={"X-Z-Key": SYNC_KEY_ID, "X-Z-Signature": signature},
    )
    with urllib.request.urlopen(request, timeout=SYNC_WAIT_SECONDS) as answer:
        text = answer.read()
    return json.loads(text), text


def game_release_row() -> tuple[str, str]:
    rows = site_rows(
        "select g.id, g.release_manifest from game g join series s on s.game_id = g.id"
        " where s.number = ?",
        SYNC_SERIES,
    )
    if not rows or rows[0]["release_manifest"] is None:
        raise CheckError(
            f"the local site's Series {SYNC_SERIES} has no game with a package release:"
            " run `npm run seed`"
        )
    return rows[0]["id"], rows[0]["release_manifest"]


def files_held(target: Path, paths: list[str]) -> dict[str, bytes | None]:
    return {
        path: (target / path).read_bytes() if (target / path).is_file() else None for path in paths
    }


def put_files_back(target: Path, held: dict[str, bytes | None]) -> None:
    for path, data in held.items():
        if data is None:
            (target / path).unlink(missing_ok=True)
        elif not (target / path).is_file() or (target / path).read_bytes() != data:
            (target / path).write_bytes(data)


def files_matching(target: Path, manifest: dict[str, Any]) -> list[str]:
    wrong = []
    for entry in manifest["files"]:
        path = target / entry["path"]
        data = path.read_bytes() if path.is_file() else None
        if (
            data is None
            or len(data) != entry["size"]
            or hashlib.sha256(data).hexdigest() != entry["sha256"]
        ):
            wrong.append(entry["path"])
    return wrong


def check_update_written(
    result: CheckResult,
    target: Path,
    manifest: dict[str, Any],
    status: dict[str, Any],
    label: str,
) -> None:
    written = status["written"]
    order_ok = (
        len(written) == len(manifest["files"])
        and written[-1] == UPDATE_RELEASE_FILE
        and (UPDATE_MKXP_FILE not in written or written[-2] == UPDATE_MKXP_FILE)
    )
    wrong = files_matching(target, manifest)
    result.expect(
        status["outcome"] == "written" and order_ok and not wrong,
        f"{label}: {status['outcome']} ({status['reason']}); written in order {written};"
        f" files on disk not matching the manifest's hashes: {wrong}",
    )


def check_update_refusals(session: Session, result: CheckResult) -> None:
    r = eval_json(
        session, UPDATE_REFUSALS_SOURCE % ", ".join(json.dumps(p) for p in UPDATE_UNSAFE_PATHS)
    )
    result.expect(
        r["base"] is None and all(isinstance(reason, str) for reason in r["unsafe"]),
        f"a manifest naming {', '.join(UPDATE_UNSAFE_PATHS)} refused: {r['unsafe']}",
    )
    result.expect(
        isinstance(r["no_release"], str) and isinstance(r["bad_hash"], str),
        f"one without {UPDATE_RELEASE_FILE} and one with a malformed hash refused:"
        f" {r['no_release']}; {r['bad_hash']}",
    )
    result.expect(
        r["signed"] is None and isinstance(r["forged"], str) and isinstance(r["unsigned"], str),
        f"the key's signature taken; changed bytes and no signature refused:"
        f" {r['forged']}; {r['unsigned']}",
    )


def check_package_update(session: Session, result: CheckResult) -> None:
    check_sync_ready(session, result)
    target = game_dir(session.settings)
    player = (target / PLAYER_FILE).read_bytes()
    game_id, original = game_release_row()
    extra = red_extra_key()
    held: dict[str, bytes | None] = {}
    folder_made = not (target / UPDATE_EXTRA_FOLDER).exists()
    eval_json(session, UPDATE_STAND_IN)
    try:
        check_update_refusals(session, result)
        served, _ = site_release_manifest()
        running = eval_json(session, "ZPackage::VERSION")
        status, lines = run_update(session, title=True)
        result.expect(
            status["outcome"] == "current" and status["rounds"] == 1 and status["restarts"] == 0,
            f"the site's v{served['packageVersion']} against the running v{running}:"
            f" {status['outcome']} ({status['reason']}), no body fetched",
        )
        newer = {**json.loads(original), "packageVersion": running + 1}
        site_write("update game set release_manifest = ? where id = ?", json.dumps(newer), game_id)
        s3_request("PUT", extra, UPDATE_EXTRA_BYTES)
        manifest, text = site_release_manifest()
        paths = [entry["path"] for entry in manifest["files"]]
        held = files_held(target, paths)
        result.expect(
            UPDATE_EXTRA in paths,
            f"Red's extra {UPDATE_EXTRA}, {len(UPDATE_EXTRA_BYTES)} bytes of every value from 0"
            f" to 255, in the manifest",
        )
        result.see(
            f"stand-in release v{manifest['packageVersion']}: {len(paths)} files,"
            f" {sum(entry['size'] for entry in manifest['files'])} bytes ({', '.join(paths)});"
            f" manifest {hashlib.sha256(text).hexdigest()[:12]}"
        )
        for body in ("flip", "short"):
            status, lines = run_update(session, title=True, body=body)
            untouched = files_held(target, paths) == held
            result.expect(
                status["outcome"] == "refused"
                and not status["written"]
                and status["restarts"] == 0
                and untouched,
                f"a body {'with one byte changed' if body == 'flip' else 'one byte short'}:"
                f" {status['outcome']} ({status['reason']}), nothing written ({untouched}),"
                " no restart",
            )
        status, lines = run_update(session, title=True, winhttp=True)
        check_update_written(result, target, manifest, status, "at the title, by WinHTTP")
        fetched = [line for line in lines if "fetched by" in line]
        result.expect(
            status["client"] == "winhttp"
            and len(fetched) == 2
            and all("by winhttp" in line for line in fetched)
            and status["restarts"] == 1,
            f"manifest and body through the WinHTTP fallback, every byte matching, and the"
            f" restart reached {status['restarts']} time: {fetched}",
        )
        status, lines = run_update(session, title=True)
        result.expect(
            status["outcome"] == "installed" and status["restarts"] == 0,
            f"started again with v{manifest['packageVersion']} written:"
            f" {status['outcome']} ({status['reason']}), no body fetched, no restart",
        )
        put_files_back(target, held)
        status, lines = run_update(session, title=False)
        check_update_written(result, target, manifest, status, "with a game loaded, by curl")
        result.expect(
            status["client"] == "curl" and status["restarts"] == 0,
            f"by {status['client']}, and no restart with a game loaded: {status['reason']}",
        )
        kept = (target / PLAYER_FILE).read_bytes() == player
        result.expect(kept, f"{PLAYER_FILE} left as it was: {kept}")
    finally:
        try:
            eval_json(session, UPDATE_PUT_BACK)
        finally:
            site_write("update game set release_manifest = ? where id = ?", original, game_id)
            s3_request("DELETE", extra)
            put_files_back(target, held)
            if folder_made and (target / UPDATE_EXTRA_FOLDER).is_dir():
                (target / UPDATE_EXTRA_FOLDER).rmdir()
        sync_player_file(session, None)
        result.see(
            f"the site's release manifest and {UPDATE_EXTRA}, the {len(held)} files written,"
            f" {PLAYER_FILE} and ZUpdate put back"
        )


FINALE_WON = ("ALTOMANDOF1", "Tornasola", 0, 1, 1)
FINALE_LOST = ("ALCAFINAL3", "Alca", 0, 8, 2)
FINALE_OTHER = ("CRISANTO2", "Crisanto", 1)
FINALE_GUARD = (486, 6)
FINALE_DOOR = (486, 10)
FINALE_BEATEN = 800

FINALE_SETUP_SOURCE = """
paused = $PokemonGlobal.pause_random_species
scene = PokeBattle_DebugSceneNoGraphics.new
switches = $game_switches.instance_variable_get(:@data)
$z_check_finale = {
  "trainers" => ($PokemonGlobal.z_draw_trainers || {}).dup,
  "beaten" => switches[%d],
  "held" => lambda { ZSync.pending.map { |entry| [entry["id"], entry["kind"], entry["at"], entry["data"]] } },
  "fight" => lambda do |type, name, party, outcome|
    pause_random_species
    begin
      own = PokeBattle_Pokemon.new(getConst(PBSpecies, :PIKACHU), 7)
    ensure
      paused ? pause_random_species : resume_random_species
    end
    loaded = pbLoadTrainer(getConst(PBTrainers, type), name, party)
    made = PokeBattle_Battle.new(scene, [own], loaded[2], $Trainer, loaded[0])
    PokeBattle_Battle.send(:alias_method, :z_check_finale_battle, :z_autosave_start_battle)
    PokeBattle_Battle.send(:define_method, :z_autosave_start_battle) { |*args| @decision = outcome }
    before = ZSync.pending.size
    begin
      decision = made.pbStartBattle(false)
    ensure
      PokeBattle_Battle.send(:alias_method, :z_autosave_start_battle, :z_check_finale_battle)
    end
    [decision, ZAutosave.due.dup, $z_check_finale["held"].call[before..-1]]
  end,
  "transfer" => lambda do |map, event|
    list = load_data(sprintf("Data/Map%%03d.rxdata", map)).events[event].pages.find { |page| page.list.any? { |command| command.code == 201 } }.list
    index = list.index { |command| command.code == 201 }
    interpreter = Interpreter.new
    interpreter.setup(list, event, map)
    interpreter.instance_variable_set(:@index, index)
    interpreter.instance_variable_set(:@parameters, list[index].parameters)
    before = ZSync.pending.size
    interpreter.send(:command_201)
    moved = [$game_temp.player_new_map_id, interpreter.instance_variable_get(:@index) == index + 1]
    $game_temp.player_transferring = false
    [moved, ZAutosave.due.dup, $z_check_finale["held"].call[before..-1]]
  end,
  "beat_game" => lambda do
    before = ZSync.pending.size
    switches[%d] = false
    $game_switches[%d] = true
    $game_switches[%d] = true
    [$game_switches[%d], ZAutosave.due.dup, $z_check_finale["held"].call[before..-1]]
  end
}
[$game_map.map_id, $z_check_finale["beaten"]]
"""

FINALE_CLEANUP_SOURCE = """
state = $z_check_finale
if state
  $game_switches.instance_variable_get(:@data)[%d] = state["beaten"]
  $PokemonGlobal.z_draw_trainers = state["trainers"]
end
$z_check_finale = nil
$game_temp.player_transferring = false
ZSync.client = nil
ZAutosave.due.clear
ZSync.drop_pending
pbSave
[$game_switches[%d], $Trainer.party.size]
"""


def check_finale(session: Session, result: CheckResult) -> None:
    status = check_sync_ready(session, result)
    sent: list[list[Any]] = []
    kept = {row["id"] for row in site_snapshots().values()}
    try:
        eval_json(session, LEAGUE_PAID_SOURCE)
        map_id, beaten = eval_json(session, FINALE_SETUP_SOURCE % ((FINALE_BEATEN,) * 5))
        result.see(f"on map {map_id}, the game beaten switch S{FINALE_BEATEN} at {beaten}")
        started = time.time()
        since = len(log_lines(session, "package sync upload "))
        won_type, won_name, won_party, won_fight, won_block = FINALE_WON
        decision, due, held = eval_json(
            session,
            f'$z_check_finale["fight"].call("{won_type}", "{won_name}", {won_party}, 1)',
        )
        result.expect(
            decision == 1
            and "trainer beaten" in due
            and [event[1] for event in held] == ["league", "trainer"]
            and {k: v for k, v in held[0][3].items() if k != "map"}
            == {"fight": won_fight, "block": won_block, "won": True}
            and bool(held[0][3].get("map"))
            and held[1][3].get("type") == won_type,
            f"{won_name} ({won_type}) won: autosave due {due}, held {[e[1:] for e in held]}",
        )
        sent += held
        lost_type, lost_name, lost_party, lost_fight, lost_block = FINALE_LOST
        decision, due, held = eval_json(
            session,
            f'$z_check_finale["fight"].call("{lost_type}", "{lost_name}", {lost_party}, 2)',
        )
        result.expect(
            decision == 2
            and "blackout" in due
            and [event[1] for event in held] == ["league", "blackout"]
            and {k: v for k, v in held[0][3].items() if k != "map"}
            == {"fight": lost_fight, "block": lost_block, "won": False}
            and held[1][3].get("league") is True,
            f"{lost_name} ({lost_type}) lost: autosave due {due}, held {[e[1:] for e in held]}",
        )
        sent += held
        other_type, other_name, other_party = FINALE_OTHER
        decision, due, held = eval_json(
            session,
            f'$z_check_finale["fight"].call("{other_type}", "{other_name}", {other_party}, 2)',
        )
        result.expect(
            decision == 2
            and [event[1] for event in held] == ["blackout"]
            and "league" not in held[0][3],
            f"{other_name} ({other_type}), outside the League, lost: held {[e[1:] for e in held]}",
        )
        sent += held
        moved, due, held = eval_json(
            session, f'$z_check_finale["transfer"].call({FINALE_DOOR[0]}, {FINALE_DOOR[1]})'
        )
        result.expect(
            moved == [488, True] and not held,
            f"map {FINALE_DOOR[0]} event {FINALE_DOOR[1]}'s door to map 488 (after S805):"
            f" moved {moved}, held {held}",
        )
        moved, due, held = eval_json(
            session, f'$z_check_finale["transfer"].call({FINALE_GUARD[0]}, {FINALE_GUARD[1]})'
        )
        result.expect(
            moved == [488, True]
            and "league entered" in due
            and [event[1] for event in held] == ["arma"]
            and bool(held[0][3].get("team")),
            f"the guard's Sí (map {FINALE_GUARD[0]} event {FINALE_GUARD[1]}) into map 488:"
            f" autosave due {due}, held {[e[1:] for e in held]}",
        )
        sent += held
        switch, due, held = eval_json(session, '$z_check_finale["beat_game"].call')
        result.expect(
            switch is True
            and "credits" in due
            and [event[1] for event in held] == ["credits"]
            and bool(held[0][3].get("team")),
            f"S{FINALE_BEATEN} set on, then on again: autosave due {due}, held"
            f" {[e[1:] for e in held]}",
        )
        sent += held
        done = wait_for_sync(
            session,
            lambda s: (
                s["uploads"] > status["uploads"]
                and not s["outbox"]
                and not s["busy"]
                and not s["due"]
            ),
            SYNC_WAIT_SECONDS,
        )
        result.expect(
            done["uploads"] > status["uploads"] and not done["outbox"],
            f"uploaded after the autosave, answered {done['answer']}, outbox {done['outbox']}",
        )
        check_sync_stored(result, sent, "online", started)
        result.see(f"upload lines: {sync_upload_lines(session, since)}")
    finally:
        eval_json(session, LEAGUE_PUT_BACK_SOURCE)
        switch, party = eval_json(session, FINALE_CLEANUP_SOURCE % (FINALE_BEATEN, FINALE_BEATEN))
        wait_for_milestones(session, 0, 0)
        result.expect(
            "Epílogo" not in site_snapshots(),
            f"the credits leave no snapshot at Epílogo: {sorted(site_snapshots())}",
        )
        dropped = drop_site_snapshots(kept)
        for row in site_events([event[0] for event in sent]).values():
            site_write("delete from series_event where id = ?", row["id"])
        sync_player_file(session, None)
        result.see(
            f"S{FINALE_BEATEN} back at {switch}, the drawn trainers, the site's"
            f" {len(sent)} events, its snapshots at {dropped} with their saves and"
            f" {PLAYER_FILE} put back and saved again (party {party})"
        )


MILESTONE_STATUS_SOURCE = """
{
  "milestones" => ZSync.milestones.dup,
  "answers" => ZSync.milestone_answers.dup,
  "busy" => !ZSync.upload.nil?,
  "outbox" => ZSync.outbox.map { |entry| entry["id"] },
  "saves" => ZAutosave.saves,
  "save" => File.exist?(ZAutosave.save_file) ? ZSync.digest_hex(File.open(ZAutosave.save_file, "rb") { |io| io.read }) : nil
}
"""

MILESTONE_RAISE_SOURCE = """
before = ZSync.pending.size
%s
ZSync.pending[before..-1].map { |entry| [entry["id"], entry["kind"], entry["at"], entry["data"]] }
"""

MILESTONE_GYM = "ZSync.gym(%d, [ZRewards::NOTHING])\nZAutosave.event(ZAutosave::GYM)"
MILESTONE_ARMA = "ZSync.entered_league"
MILESTONE_CREDITS = "ZSync.game_beaten"
MILESTONE_LATE = "Tardío"
MILESTONE_CHECKPOINT = ("CINTIA", "Cintia", 0, "Cámaras de Reflexión")
MILESTONE_EPILOGUE = "Epílogo"
MILESTONE_FIGHT_SOURCE = '$z_check_finale["fight"].call("%s", "%s", %d, 1)'
MILESTONE_PRISON_SOURCE = """
$z_check_prison = [$PokemonGlobal.z_prison, $game_variables[ZSync::PARTY_VARIABLE]]
$PokemonGlobal.z_prison = true
before = ZSync.pending.size
decision = $z_check_finale["fight"].call("%s", "%s", %d, 1)[0]
$game_variables[ZSync::PARTY_VARIABLE] = $Trainer.party
$Trainer.party = []
held = ZSync.pending[before..-1].map { |entry| [entry["id"], entry["kind"], entry["at"], entry["data"]] }
living = $game_variables[ZSync::PARTY_VARIABLE].compact.reject { |pokemon| pokemon.isEgg? || ZNuzlocke.dead?(pokemon) }
[decision, ZAutosave.due.dup, held, living.map { |pokemon| pokemon.personalID }]
"""
MILESTONE_FREED_SOURCE = """
held = $z_check_prison
if held
  party = $game_variables[ZSync::PARTY_VARIABLE]
  $Trainer.party = party if party.is_a?(Array)
  $game_variables[ZSync::PARTY_VARIABLE] = held[1]
  $PokemonGlobal.z_prison = held[0]
end
$z_check_prison = nil
$z_check_finale = nil
[$PokemonGlobal.z_prison == true, $Trainer.party.size]
"""
MILESTONE_STRAY = "0-check"
MILESTONE_STRAY_SOURCE = f"""
ZSync.keep_milestone({{ "id" => "{MILESTONE_STRAY}", "kind" => "gym" }}, ZPackageJSON.encode(ZSync.state))
[ZSync.milestones.dup, ZSync.uploads]
"""


def milestone_status(session: Session) -> dict[str, Any]:
    return eval_json(session, MILESTONE_STATUS_SOURCE)


def wait_for_milestones(session: Session, answers: int, saves: int) -> dict[str, Any]:
    deadline = time.monotonic() + SYNC_WAIT_SECONDS
    while True:
        status = milestone_status(session)
        if (
            len(status["answers"]) >= answers
            and status["saves"] >= saves
            and not status["milestones"]
            and not status["outbox"]
            and not status["busy"]
        ) or time.monotonic() >= deadline:
            return status
        time.sleep(AUTOSAVE_POLL_SECONDS)


def site_snapshots() -> dict[str, sqlite3.Row]:
    rows = site_rows(
        "select m.name as milestone, n.id, json(n.data) as data, n.file_key, n.file_name,"
        " n.file_size, n.slot, n.rolled_key, n.pokemon, n.fainted, n.taken_at, n.uploaded_by,"
        " u.id as player from snapshot n join save v on v.id = n.save_id"
        " join milestone m on m.id = n.milestone_id join series s on s.id = v.series_id"
        ' join "user" u on u.id = v.user_id where s.number = ? and u.name = ?',
        SYNC_SERIES,
        SYNC_PLAYER,
    )
    return {row["milestone"]: row for row in rows}


def drop_site_snapshots(keep: set[str]) -> list[str]:
    dropped = []
    for name, row in site_snapshots().items():
        if row["id"] in keep:
            continue
        site_write("delete from snapshot where id = ?", row["id"])
        try:
            s3_request("DELETE", row["file_key"])
        except OSError:
            pass
        dropped.append(name)
    return dropped


def check_milestone_taken(
    result: CheckResult, label: str, name: str, event: list[Any], save: str, pokemon: list[Any]
) -> None:
    row = site_snapshots().get(name)
    if row is None:
        result.expect(False, f"{label}: a snapshot at {name}")
        return
    data = json.loads(row["data"])
    held = s3_request("GET", row["file_key"])
    result.expect(
        row["file_name"] == "Game.rxdata"
        and row["file_key"].endswith(".rxdata")
        and row["slot"] is None
        and row["rolled_key"] is None
        and row["file_size"] == len(held)
        and hashlib.sha256(held).hexdigest() == save
        and row["taken_at"] == event[2] * 1000
        and row["uploaded_by"] == row["player"],
        f"{label}: the snapshot at {name} keeps the save written at the {event[1]} event"
        f" ({row['file_size']} bytes at {row['file_key']}, sha256 {save[:12]}), taken at the"
        f" event's {event[2]}",
    )
    result.expect(
        [p.get("personalId") for p in data.get("pokemon", [])]
        == [p.get("personalId") for p in pokemon]
        and row["pokemon"] == len(pokemon),
        f"{label}: its {row['pokemon']} Pokémon are the state's at the {event[1]} event:"
        f" {[p.get('nickname') or p.get('species') for p in data.get('pokemon', [])]}",
    )


def check_milestones(session: Session, result: CheckResult) -> None:
    check_sync_ready(session, result)
    events: list[list[Any]] = []
    kept = {row["id"] for row in site_snapshots().values()}
    try:
        if kept:
            raise CheckError(f"Red already holds snapshots in Series {SYNC_SERIES}: {sorted(kept)}")
        eval_json(session, LEAGUE_PAID_SOURCE)
        eval_json(
            session,
            SYNC_SETUP_SOURCE
            % (SYNC_BAG_STONE, ruby_list([*(name for name, _ in SYNC_ITEMS), SYNC_BAG_STONE])),
        )
        start = milestone_status(session)
        events += eval_json(session, f'$z_check_sync["catch"].call("{SYNC_NICKNAMES[0]}")')
        gym = eval_json(session, MILESTONE_RAISE_SOURCE % (MILESTONE_GYM % 1))
        events += gym
        done = wait_for_milestones(session, len(start["answers"]) + 1, start["saves"] + 1)
        state = site_state()
        live = json.loads(state["state"]) if state else {}
        result.expect(
            [e[1] for e in gym] == ["gym"]
            and any(p.get("nickname") == SYNC_NICKNAMES[0] for p in live.get("pokemon", []))
            and done["answers"][len(start["answers"]) :]
            == [{"milestone": "Gym 1", "kept": True, "finished": False}]
            and bool(log_lines(session, f"package sync milestone {gym[0][0]} gym: state ")),
            f"online: the gym's event {gym[0][0] if gym else None} kept its state and save and"
            f" uploaded them: answered {done['answers'][len(start['answers']) :]}",
        )
        check_milestone_taken(
            result, "online", "Gym 1", gym[0], done["save"], live.get("pokemon", [])
        )
        sync_player_file(session, SYNC_OFFLINE_SITE)
        offline = milestone_status(session)
        gym = eval_json(session, MILESTONE_RAISE_SOURCE % (MILESTONE_GYM % 2))
        events += gym
        wait_for_sync(session, lambda s: s["saves"] >= offline["saves"] + 1, AUTOSAVE_WAIT_SECONDS)
        at_gym = milestone_status(session)
        gym_state = eval_json(session, "ZSync.state")
        late = eval_json(session, f'$z_check_sync["catch"].call("{MILESTONE_LATE}")')
        events += late
        wait_for_sync(session, lambda s: s["saves"] >= offline["saves"] + 2, AUTOSAVE_WAIT_SECONDS)
        held = milestone_status(session)
        result.expect(
            held["milestones"] == [gym[0][0]] and not site_snapshots().get("Gym 2"),
            f"offline: the gym's milestone {held['milestones']} waits, then a capture is saved",
        )
        sync_player_file(session, SYNC_SITE)
        done = wait_for_milestones(session, len(offline["answers"]) + 1, held["saves"])
        state = site_state()
        live = json.loads(state["state"]) if state else {}
        result.expect(
            done["answers"][len(offline["answers"]) :]
            == [{"milestone": "Gym 2", "kept": True, "finished": False}]
            and any(p.get("nickname") == MILESTONE_LATE for p in live.get("pokemon", [])),
            f"back online: the backlog and then the milestone sent, answered"
            f" {done['answers'][len(offline['answers']) :]}; the live state holds {MILESTONE_LATE}",
        )
        check_milestone_taken(
            result, "back online", "Gym 2", gym[0], at_gym["save"], gym_state["pokemon"]
        )
        held_answers = done["answers"]
        sync_player_file(session, SYNC_OFFLINE_SITE)
        before = sync_status(session)
        stray, uploads = eval_json(session, MILESTONE_STRAY_SOURCE)
        deadline = time.monotonic() + SYNC_WAIT_SECONDS
        while not log_lines(session, f"sync milestone {MILESTONE_STRAY} failed (") and (
            time.monotonic() < deadline
        ):
            time.sleep(AUTOSAVE_POLL_SECONDS)
        time.sleep(AUTOSAVE_POLL_SECONDS * 4)
        failing = sync_status(session)
        failures = log_lines(session, f"sync milestone {MILESTONE_STRAY} failed (")
        result.expect(
            stray == [MILESTONE_STRAY]
            and len(failures) == 1
            and "1 in a row, retry in 15 s" in failures[0]
            and failing["uploads"] == uploads
            and failing["failures"] == before["failures"]
            and not failing["due"]
            and not failing["busy"],
            f"offline, a milestone whose event the site never got fails once and waits 15 s,"
            f" sending nothing else: {failures}, due {failing['due']}, failed uploads"
            f" {failing['failures'] - before['failures']}",
        )
        sync_player_file(session, SYNC_SITE)
        done = wait_for_milestones(session, len(held_answers) + 1, 0)
        result.expect(
            done["answers"][len(held_answers) :]
            == [{"milestone": None, "kept": False, "finished": False}],
            f"back online, it is answered with no milestone and dropped:"
            f" {done['answers'][len(held_answers) :]}, waiting {done['milestones']}",
        )
        eval_json(session, FINALE_SETUP_SOURCE % ((FINALE_BEATEN,) * 5))
        other_type, other_name, other_party = FINALE_OTHER
        start = milestone_status(session)
        decision, due, other = eval_json(
            session, MILESTONE_FIGHT_SOURCE % (other_type, other_name, other_party)
        )
        events += other
        done = wait_for_milestones(session, len(start["answers"]), start["saves"] + 1)
        result.expect(
            decision == 1
            and "trainer beaten" in due
            and [e[1] for e in other] == ["trainer"]
            and done["answers"] == start["answers"]
            and not log_lines(session, f"package sync milestone {other[0][0]} "),
            f"{other_name} ({other_type}) beaten: held {[e[1:] for e in other]}, saved and"
            f" uploaded with no milestone kept, answers {done['answers'][len(start['answers']) :]}",
        )
        cintia_type, cintia_name, cintia_party, checkpoint = MILESTONE_CHECKPOINT
        start = milestone_status(session)
        decision, due, cintia, held_party = eval_json(
            session, MILESTONE_PRISON_SOURCE % (cintia_type, cintia_name, cintia_party)
        )
        events += cintia
        done = wait_for_milestones(session, len(start["answers"]) + 1, start["saves"] + 1)
        prison_state = eval_json(session, "ZSync.state")
        freed = eval_json(session, MILESTONE_FREED_SOURCE)
        result.expect(
            decision == 1
            and "trainer beaten" in due
            and [e[1] for e in cintia] == ["trainer"]
            and cintia[0][3].get("type") == cintia_type
            and done["answers"][len(start["answers"]) :]
            == [{"milestone": checkpoint, "kept": True, "finished": False}]
            and bool(log_lines(session, f"package sync milestone {cintia[0][0]} trainer: state ")),
            f"{cintia_name} ({cintia_type}) beaten in the prison, the party then held in"
            f" V172: answered {done['answers'][len(start['answers']) :]}",
        )
        result.expect(
            bool(held_party)
            and prison_state["party"] == len(held_party)
            and [p.get("personalId") for p in prison_state["pokemon"][: len(held_party)]]
            == held_party,
            f"the prison's state reads the held party as the party: party"
            f" {prison_state['party']}, held {held_party}",
        )
        check_milestone_taken(
            result, "the checkpoint", checkpoint, cintia[0], done["save"], prison_state["pokemon"]
        )
        result.see(f"the party given back: prison {freed[0]}, party of {freed[1]}")
        start = milestone_status(session)
        arma = eval_json(session, MILESTONE_RAISE_SOURCE % MILESTONE_ARMA)
        events += arma
        first = wait_for_milestones(session, len(start["answers"]) + 1, start["saves"] + 1)
        again = eval_json(session, MILESTONE_RAISE_SOURCE % MILESTONE_ARMA)
        events += again
        second = wait_for_milestones(session, len(start["answers"]) + 2, start["saves"] + 2)
        credits = eval_json(session, MILESTONE_RAISE_SOURCE % MILESTONE_CREDITS)
        events += credits
        third = wait_for_milestones(session, len(start["answers"]) + 2, start["saves"] + 3)
        result.expect(
            [e[1] for e in arma + again + credits] == ["arma", "arma", "credits"]
            and third["answers"][len(start["answers"]) :]
            == [
                {"milestone": "El Arma Definitiva", "kept": True, "finished": False},
                {"milestone": "El Arma Definitiva", "kept": False, "finished": False},
            ]
            and credits[0][0] in site_events([credits[0][0]])
            and MILESTONE_EPILOGUE not in site_snapshots(),
            "El Arma Definitiva entered twice, then the credits, stored with no milestone:"
            f" answered {third['answers'][len(start['answers']) :]}",
        )
        snapshots = site_snapshots()
        arma_row = snapshots.get("El Arma Definitiva")
        result.expect(
            arma_row is not None and arma_row["taken_at"] == arma[0][2] * 1000,
            f"El Arma Definitiva keeps the first entry's snapshot, taken at {arma[0][2]}:"
            f" {arma_row['taken_at'] if arma_row else None}",
        )
        result.see(
            f"the first arma's save {first['save'][:12]}, the second's {second['save'][:12]}"
        )
    finally:
        eval_json(session, MILESTONE_FREED_SOURCE)
        eval_json(session, LEAGUE_PUT_BACK_SOURCE)
        eval_json(session, SYNC_CLEANUP_SOURCE)
        dropped = drop_site_snapshots(kept)
        for row in site_events([event[0] for event in events]).values():
            site_write("delete from series_event where id = ?", row["id"])
        sync_player_file(session, None)
        result.see(
            f"the capture, the items, the site's snapshots at {dropped} with their saves, its"
            f" {len(events)} events and {PLAYER_FILE} put back and saved again"
        )


SUBMIT_OPTION = "¡A la copa!"
SUBMIT_QUIET_SECONDS = 6.0
SUBMIT_PARTY_ROOM = 2
SUBMIT_STAND_INS = """
meta = class << ZSubmit; self; end
unless meta.method_defined?(:z_check_say)
  meta.send(:alias_method, :z_check_say, :say)
  meta.send(:alias_method, :z_check_confirm, :confirm?)
end
meta.send(:define_method, :say) { |text| $z_check_submit["said"].push(text) }
meta.send(:define_method, :confirm?) { |text| $z_check_submit["said"].push(text); true }
actions = class << ZActions; self; end
actions.send(:alias_method, :z_check_announce, :announce) unless actions.method_defined?(:z_check_announce)
actions.send(:define_method, :announce) { |text| nil }
unless $z_check_submit_hook
  $z_check_submit_hook = true
  Events.onMapUpdate += proc do |_sender, _e|
    state = $z_check_submit
    if state && state["run"]
      state["run"] = false
      state["result"] = ZSubmit.run.to_s
    end
  end
end
"""
SUBMIT_SETUP_SOURCE = (
    """
paused = $PokemonGlobal.pause_random_species
make = lambda do |name|
  pause_random_species
  begin
    mon = PokeBattle_Pokemon.new(getConst(PBSpecies, :PIKACHU), 9)
  ensure
    paused ? pause_random_species : resume_random_species
  end
  mon.name = name
  mon
end
egg = make.call("Huevo")
egg.eggsteps = 500
team = [make.call("Firme"), make.call("Finalista"), make.call("Entreacto"), egg]
team.each { |mon| $Trainer.party.push(mon) }
$z_check_submit = {
  "team" => team, "deaths" => $PokemonGlobal.z_deaths, "said" => [], "result" => nil, "run" => false,
  "done" => ($PokemonGlobal.z_actions_done || []).dup, "held" => $PokemonGlobal.z_credits
}
"""
    + SUBMIT_STAND_INS
    + """
before = ZSubmit.option
trainer = pbLoadTrainer(getConst(PBTrainers, :ALTOMANDOF1), "Tornasola", 0)
battle = PokeBattle_Battle.new(PokeBattle_DebugSceneNoGraphics.new, [team[1]], trainer[2], $Trainer, trainer[0])
ZSync.battling(battle) { team[1].hp = 0 }
team[2].hp = 0
[before, team.map { |mon| [mon.personalID, mon.name, mon.z_dead == true, mon.z_fight] }, $PokemonGlobal.z_deaths]
"""
)
SUBMIT_STATUS_SOURCE = """
state = $z_check_submit
{
  "option" => ZSubmit.option,
  "team" => state["team"].map { |mon| [mon.name, mon.isEgg?, mon.z_dead == true, mon.z_fight, mon.hp] },
  "deaths" => $PokemonGlobal.z_deaths,
  "said" => state["said"].dup,
  "result" => state["result"],
  "uploads" => ZSync.uploads,
  "busy" => !ZSync.upload.nil?,
  "outbox" => ZSync.outbox.map { |entry| [entry["kind"], entry["id"]] },
  "pending" => ZSync.pending.map { |entry| entry["kind"] },
  "milestones" => ZSync.milestones.dup,
  "saves" => ZAutosave.saves,
  "fetches" => [ZSettings.fetches, ZActions.fetches],
  "applied" => ZActions.applied.dup,
  "left" => File.exist?(ZSync.submit_file),
  "save" => ZSync.digest_hex(File.open(ZAutosave.save_file, "rb") { |io| io.read })
}
"""
SUBMIT_RUN_SOURCE = """
$z_check_submit["said"] = []
$z_check_submit["result"] = nil
$z_check_submit["run"] = true
"""
SUBMIT_LATE_SOURCE = """
egg = $z_check_submit["team"][3]
egg.eggsteps = 0
egg.name = "Nacido"
ZAutosave.event(ZAutosave::HATCH)
$z_check_submit["team"][0].hp = 0
ZAutosave.due.dup
"""
SUBMIT_CLEANUP_SOURCE = """
state = $z_check_submit
if state
  $Trainer.party.delete_if { |mon| state["team"].any? { |made| made.equal?(mon) } }
  $PokemonGlobal.z_deaths = state["deaths"]
  $PokemonGlobal.z_actions_done = state["done"]
end
[[ZSubmit, :say, :z_check_say], [ZSubmit, :confirm?, :z_check_confirm], [ZActions, :announce, :z_check_announce]].each do |mod, name, kept|
  meta = class << mod; self; end
  if meta.method_defined?(kept)
    meta.send(:alias_method, name, kept)
    meta.send(:remove_method, kept)
  end
end
$z_check_submit = nil
ZActions.forget
ZAutosave.due.clear
ZSync.drop_pending
pbSave
$Trainer.party.size
"""


def submit_status(session: Session) -> dict[str, Any]:
    return eval_json(session, SUBMIT_STATUS_SOURCE)


def wait_for_submit(
    session: Session, done: Callable[[dict[str, Any]], bool], seconds: float = SYNC_WAIT_SECONDS
) -> dict[str, Any]:
    deadline = time.monotonic() + seconds
    while True:
        status = submit_status(session)
        if done(status) or time.monotonic() >= deadline:
            return status
        time.sleep(AUTOSAVE_POLL_SECONDS)


def submit_pc(session: Session) -> dict[str, Any]:
    eval_json(session, f"{SUBMIT_RUN_SOURCE}\ntrue")
    return wait_for_submit(session, lambda s: s["result"] is not None)


def nicknames_of(pokemon: list[Any]) -> list[str]:
    return [mon.get("nickname") for mon in pokemon]


def submitted_names(row: sqlite3.Row | None) -> tuple[list[str], list[str]]:
    if row is None:
        return [], []
    data = json.loads(row["data"])
    return nicknames_of(data["pokemon"]), nicknames_of(data["fainted"])


def check_submit(session: Session, result: CheckResult) -> None:
    check_sync_ready(session, result)
    kept = {row["id"] for row in site_snapshots().values()}
    events: list[list[Any]] = []
    actions: list[str] = []
    try:
        if kept:
            raise CheckError(f"Red already holds snapshots in Series {SYNC_SERIES}: {sorted(kept)}")
        if eval_json(session, "$Trainer.party.size") > SUBMIT_PARTY_ROOM:
            raise CheckError(f"the party holds more than {SUBMIT_PARTY_ROOM}: the check adds 4")
        eval_json(session, LEAGUE_PAID_SOURCE)
        eval_json(session, FINALE_SETUP_SOURCE % ((FINALE_BEATEN,) * 5))
        start = sync_status(session)
        before, team, deaths = eval_json(session, SUBMIT_SETUP_SOURCE)
        result.expect(before is None, f"the option before the credits: {before}")
        result.expect(
            [mon[2:] for mon in team] == [[False, None], [True, 1], [True, None], [False, None]],
            f"dead in Tornasola's fight marked with it, dead outside unmarked: {team}",
        )
        wait_for_sync(
            session,
            lambda s: s["uploads"] > start["uploads"] and not s["busy"] and not s["outbox"],
            SYNC_WAIT_SECONDS,
        )
        state = site_state()
        held = json.loads(state["state"]) if state else {}
        marks = {mon["nickname"]: mon.get("fight") for mon in held.get("fainted", [])}
        result.expect(
            marks.get("Finalista") == 1 and "Entreacto" in marks and marks["Entreacto"] is None,
            f"the site's state holds the fight each fell in: {marks}",
        )
        uploads = sync_status(session)["uploads"]
        _, _, credits = eval_json(session, '$z_check_finale["beat_game"].call')
        events += credits
        done = wait_for_submit(
            session,
            lambda s: s["uploads"] > uploads and not s["busy"] and not s["outbox"],
        )
        result.expect(
            done["option"] == SUBMIT_OPTION
            and [event[1] for event in credits] == ["credits"]
            and credits[0][0] in site_events([credits[0][0]])
            and not done["milestones"]
            and MILESTONE_EPILOGUE not in site_snapshots(),
            f"the credits: option {done['option']}, event stored, milestones waiting"
            f" {done['milestones']}, snapshots {sorted(site_snapshots())}",
        )
        wait_for_submit(session, lambda s: not s["busy"])
        state = site_state()
        quiet = submit_status(session)
        due = eval_json(session, SUBMIT_LATE_SOURCE)
        wait_for_submit(session, lambda s: s["saves"] > quiet["saves"])
        time.sleep(SUBMIT_QUIET_SECONDS)
        late = submit_status(session)
        now = site_state()
        result.expect(
            "death" in due
            and late["saves"] > quiet["saves"]
            and late["uploads"] == quiet["uploads"]
            and not late["pending"]
            and not late["outbox"]
            and late["team"][0][2:4] == [True, None]
            and state is not None
            and now is not None
            and now["synced_at"] == state["synced_at"]
            and now["last_event"] == state["last_event"],
            f"an egg hatched and a death after the credits: autosave {due} saved, nothing held"
            f" {late['pending']} nor sent ({quiet['uploads']} → {late['uploads']} uploads)",
        )
        sync_player_file(session, SYNC_OFFLINE_SITE)
        offline = submit_pc(session)
        time.sleep(AUTOSAVE_POLL_SECONDS)
        after = submit_status(session)
        result.expect(
            offline["result"] == "failed"
            and "no ha confirmado" in offline["said"][-1]
            and not after["outbox"]
            and not after["milestones"]
            and not after["left"]
            and MILESTONE_EPILOGUE not in site_snapshots(),
            f"offline the submit answers {offline['result']}, said {offline['said'][-1]!r},"
            f" nothing kept to send",
        )
        sync_player_file(session, SYNC_SITE)
        time.sleep(SUBMIT_QUIET_SECONDS)
        result.expect(
            MILESTONE_EPILOGUE not in site_snapshots()
            and submit_status(session)["uploads"] == after["uploads"],
            "back online, nothing goes by itself",
        )
        first = submit_pc(session)
        result.see(f"said: {first['said']}")
        row = site_snapshots().get(MILESTONE_EPILOGUE)
        living, fallen = submitted_names(row)
        saved = s3_request("GET", row["file_key"]) if row else b""
        result.expect(
            first["result"] == "kept"
            and {"Finalista", "Nacido"} <= set(living)
            and {"Entreacto", "Firme"} <= set(fallen)
            and not {"Finalista", "Nacido"} & set(fallen),
            f"the submit answers {first['result']}: Epílogo holds {living} living, {fallen} fallen",
        )
        result.expect(
            row is not None
            and hashlib.sha256(saved).hexdigest() == first["save"]
            and first["team"][1][2:4] == [False, None]
            and first["team"][1][4] > 0
            and first["team"][2][2] is True
            and first["deaths"] == deaths + 1
            and not first["pending"]
            and not first["outbox"],
            f"its save is the one written ({len(saved)} bytes); Finalista revived, Entreacto not,"
            f" {first['deaths']} deaths still counted ({deaths} and the one after the credits),"
            f" no event raised {first['pending']}",
        )
        state = site_state()
        names = nicknames_of(json.loads(state["state"])["pokemon"]) if state else []
        result.expect(names == living, f"the live PC is the one submitted: {names}")
        eval_json(session, '$z_check_submit["team"][3].name = "Segundo"')
        time.sleep(1.1)
        second = submit_pc(session)
        again = site_snapshots().get(MILESTONE_EPILOGUE)
        living, _ = submitted_names(again)
        gone = False
        try:
            s3_request("GET", row["file_key"] if row else "")
        except urllib.error.HTTPError as error:
            gone = error.code == 404
        result.expect(
            second["result"] == "kept"
            and row is not None
            and again is not None
            and again["id"] != row["id"]
            and again["taken_at"] > row["taken_at"]
            and again["file_key"] != row["file_key"]
            and "Segundo" in living
            and "Nacido" not in living
            and gone,
            f"a second submit answers {second['result']} and replaces it: {living}, the first"
            f" save gone from the bucket {gone}",
        )
        state = site_state()
        action = queue_revive(team[2][0], "submit")
        actions.append(action)
        eval_json(session, "ZSync.instance_variable_set(:@listened, nil)\ntrue")
        wait_for_submit(
            session,
            lambda s: action in s["applied"] and not s["busy"] and not s["outbox"],
            REVIVE_WAIT_SECONDS,
        )
        held = site_action(action)
        now = site_state()
        unchanged = site_snapshots().get(MILESTONE_EPILOGUE)
        result.expect(
            held.get("outcome") == "applied"
            and state is not None
            and now is not None
            and now["state"] == state["state"]
            and now["state_at"] == state["state_at"]
            and unchanged is not None
            and again is not None
            and unchanged["file_key"] == again["file_key"],
            f"an admin's revive after the credits: {held.get('outcome')} by"
            f" {held.get('event_id')}, the site's PC and Epílogo as submitted",
        )
        cup = f"check-cup-{int(time.time())}"
        site_write(
            "insert into league_cup (id, series_id, mode, state)"
            " select ?, id, 'open', 'started' from series where number = ?",
            cup,
            SYNC_SERIES,
        )
        try:
            closed = submit_pc(session)
        finally:
            site_write("delete from league_cup where id = ?", cup)
        shut = site_snapshots().get(MILESTONE_EPILOGUE)
        now = site_state()
        result.expect(
            closed["result"] == "closed"
            and "ya ha empezado" in closed["said"][-1]
            and shut is not None
            and again is not None
            and shut["file_key"] == again["file_key"]
            and state is not None
            and now is not None
            and now["state_at"] == state["state_at"],
            f"once the cup starts: {closed['result']}, said {closed['said'][-1]!r}, Epílogo and"
            " the live PC unchanged",
        )
        minimum = site_package()["min_package_version"]
        set_site_minimum(VERSION + 1)
        try:
            outdated = submit_pc(session)
        finally:
            set_site_minimum(minimum)
        result.expect(
            outdated["result"] == "outdated" and f"v{VERSION + 1}" in outdated["said"][-1],
            f"below the minimum: {outdated['result']}, said {outdated['said'][-1]!r}",
        )
        series = site_series_state()
        set_site_series_state("finished", int(time.time() * 1000))
        try:
            over = submit_pc(session)
        finally:
            set_site_series_state(series["state"], series["finished_at"])
        result.expect(
            over["result"] == "finished",
            f"a finished series: {over['result']}, said {over['said'][-1]!r}",
        )
    finally:
        eval_json(session, LEAGUE_PUT_BACK_SOURCE)
        eval_json(session, SUBMIT_CLEANUP_SOURCE)
        eval_json(session, FINALE_CLEANUP_SOURCE % (FINALE_BEATEN, FINALE_BEATEN))
        dropped = drop_site_snapshots(kept)
        for action in actions:
            held = site_action(action)
            site_write("delete from game_action where id = ?", action)
            if held.get("event_id"):
                site_write("delete from series_event where id = ?", held["event_id"])
        for row in site_events([event[0] for event in events]).values():
            site_write("delete from series_event where id = ?", row["id"])
        sync_player_file(session, None)
        result.see(
            f"the team, the credits, the site's snapshots at {dropped} with their saves, its"
            f" events, actions and {PLAYER_FILE} put back and saved again"
        )


ROUND_PC_OPTION = "Enviar PC para la jornada"
ROUND_PC_GYM = 6
ROUND_PC_MILESTONE = "Jornada 1"
ROUND_PC_SETUP_SOURCE = (
    """
paused = $PokemonGlobal.pause_random_species
make = lambda do |name|
  pause_random_species
  begin
    mon = PokeBattle_Pokemon.new(getConst(PBSpecies, :PIKACHU), 9)
  ensure
    paused ? pause_random_species : resume_random_species
  end
  mon.name = name
  mon
end
egg = make.call("Huevo")
egg.eggsteps = 500
team = [make.call("Firme"), make.call("Caído"), egg]
team.each { |mon| $Trainer.party.push(mon) }
$z_check_submit = {
  "team" => team, "deaths" => $PokemonGlobal.z_deaths, "said" => [], "result" => nil, "run" => false,
  "done" => ($PokemonGlobal.z_actions_done || []).dup, "held" => $PokemonGlobal.z_credits
}
$z_check_round = {
  "badges" => $Trainer.badges.dup, "given" => ZRewards.given.dup, "arma" => $PokemonGlobal.z_arma,
  "rounds" => $PokemonGlobal.z_rounds, "setting" => ZPackage.settings["submitRounds"],
  "credits" => $PokemonGlobal.z_credits
}
(1..12).each { |gym| ZRewards.given[gym] = ["check"] }
$PokemonGlobal.z_arma = nil
$PokemonGlobal.z_rounds = nil
$PokemonGlobal.z_credits = nil
ZPackage.settings["submitRounds"] = true
"""
    + SUBMIT_STAND_INS
    + """
$Trainer.party.size
"""
)
ROUND_PC_BADGES_SOURCE = """
(0...12).each { |index| $Trainer.badges[index] = index < %d }
[ZSubmit.option, ZSync.rounds]
"""
ROUND_PC_SETTING_SOURCE = """
ZPackage.settings["submitRounds"] = %s
ZSubmit.option
"""
ROUND_PC_LAST_SOURCE = """
rounds = $PokemonGlobal.z_rounds
$PokemonGlobal.z_rounds = [12]
(0...12).each { |index| $Trainer.badges[index] = index < 12 }
before = [ZSubmit.option, ZSubmit.round_text("kept", 12)]
pending = ZSync.pending.dup
due = ZAutosave.due.dup
ZSync.entered_league
after = ZSubmit.option
ZSync.pending.replace(pending)
ZAutosave.due.replace(due)
$PokemonGlobal.z_arma = nil
$PokemonGlobal.z_rounds = rounds
(0...12).each { |index| $Trainer.badges[index] = index < 6 }
[before, after, ZSubmit.option]
"""
ROUND_PC_HATCH_SOURCE = """
egg = $z_check_submit["team"][2]
egg.eggsteps = 0
egg.name = "Nacido"
ZAutosave.event(ZAutosave::HATCH)
$z_check_submit["team"][1].hp = 0
$z_check_submit["team"][1].z_dead == true
"""
ROUND_PC_PUT_BACK_SOURCE = """
held = $z_check_round
if held
  $Trainer.badges.replace(held["badges"])
  ZRewards.given.replace(held["given"])
  $PokemonGlobal.z_arma = held["arma"]
  $PokemonGlobal.z_rounds = held["rounds"]
  $PokemonGlobal.z_credits = held["credits"]
  ZPackage.settings["submitRounds"] = held["setting"]
end
$z_check_round = nil
$Trainer.numbadges
"""


def put_round_gym() -> str:
    series = site_rows("select id from series where number = ?", SYNC_SERIES)[0]["id"]
    if site_rows("select 1 from milestone where series_id = ? and mark = 'round'", series):
        raise CheckError(f"Series {SYNC_SERIES} already has a round: the check adds its own")
    site_write(
        "insert into milestone (id, series_id, position, name, mark)"
        " select 'check-round-gym', series_id, max(position) + 1, ?, 'round' from milestone"
        " where series_id = ?",
        f"Gym {ROUND_PC_GYM}",
        series,
    )
    return series


def drop_round_gym() -> None:
    site_write("delete from milestone where round_gym_id = 'check-round-gym'")
    site_write("delete from milestone where id = 'check-round-gym'")


def lock_round_team(series: str, snapshot: str) -> None:
    players = site_rows(
        'select p.user_id as id, u.name from series_player p join "user" u on u.id = p.user_id'
        " where p.series_id = ? order by u.name = ? desc",
        series,
        SYNC_PLAYER,
    )
    site_write(
        "insert into league_round (id, series_id, milestone_id, mode)"
        " values ('check-round', ?, 'check-round-gym', 'open')",
        series,
    )
    site_write(
        "insert into league_match (id, round_id, position, player_a, player_b)"
        " values ('check-match', 'check-round', 0, ?, ?)",
        players[0]["id"],
        players[1]["id"],
    )
    site_write(
        "insert into team (id, owner_id, name, size, slots, match_id, locked_at)"
        " values ('check-team', ?, 'Check', 6, '[null,null,null,null,null,null]', 'check-match', ?)",
        players[0]["id"],
        int(time.time() * 1000),
    )
    site_write(
        "insert into team_source (team_id, snapshot_id, position) values ('check-team', ?, 0)",
        snapshot,
    )


def unlock_round_team() -> None:
    site_write("delete from team_source where team_id = 'check-team'")
    site_write("delete from team where match_id = 'check-match'")
    site_write("delete from league_match where id = 'check-match'")
    site_write("delete from league_round where id = 'check-round'")


def whole_snapshot(name: str) -> tuple[dict[str, Any], bytes] | None:
    row = site_snapshots().get(name)
    return None if row is None else (dict(row), s3_request("GET", row["file_key"]))


def check_submit_round(session: Session, result: CheckResult) -> None:
    check_sync_ready(session, result)
    kept = {row["id"] for row in site_snapshots().values()}
    events: list[list[Any]] = []
    gym_name = f"Gym {ROUND_PC_GYM}"
    try:
        if kept:
            raise CheckError(f"Red already holds snapshots in Series {SYNC_SERIES}: {sorted(kept)}")
        if eval_json(session, "$Trainer.party.size") > SUBMIT_PARTY_ROOM:
            raise CheckError(f"the party holds more than {SUBMIT_PARTY_ROOM}: the check adds 3")
        series = put_round_gym()
        eval_json(session, ROUND_PC_SETUP_SOURCE)
        eval_json(session, ROUND_PC_BADGES_SOURCE % (ROUND_PC_GYM - 1))
        start = milestone_status(session)
        events += eval_json(session, MILESTONE_RAISE_SOURCE % (MILESTONE_GYM % (ROUND_PC_GYM - 1)))
        wait_for_milestones(session, len(start["answers"]) + 1, start["saves"] + 1)
        option, rounds = eval_json(session, ROUND_PC_BADGES_SOURCE % (ROUND_PC_GYM - 1))
        result.expect(
            option is None and rounds == [ROUND_PC_GYM],
            f"after gym {ROUND_PC_GYM - 1}, the site named the rounds {rounds}: option {option}",
        )
        option, _ = eval_json(session, ROUND_PC_BADGES_SOURCE % ROUND_PC_GYM)
        start = milestone_status(session)
        events += eval_json(session, MILESTONE_RAISE_SOURCE % (MILESTONE_GYM % ROUND_PC_GYM))
        wait_for_milestones(session, len(start["answers"]) + 1, start["saves"] + 1)
        at_gym = whole_snapshot(gym_name)
        living, _ = submitted_names(site_snapshots().get(gym_name))
        result.expect(
            option == ROUND_PC_OPTION
            and at_gym is not None
            and "Firme" in living
            and "Huevo" not in living,
            f"after gym {ROUND_PC_GYM}: option {option!r}, the gym's snapshot holds {living},"
            " its egg left out",
        )
        off = eval_json(session, ROUND_PC_SETTING_SOURCE % "false")
        on = eval_json(session, ROUND_PC_SETTING_SOURCE % "true")
        result.expect(
            off is None and on == ROUND_PC_OPTION,
            f"with the setting off: option {off}; on again: {on!r}",
        )
        last, entered, back = eval_json(session, ROUND_PC_LAST_SOURCE)
        result.expect(
            last[0] == ROUND_PC_OPTION
            and "entres en El Arma Definitiva" in last[1]
            and entered is None
            and back == ROUND_PC_OPTION,
            f"after gym 12, a round: option {last[0]!r} until El Arma Definitiva, then {entered}",
        )
        sync_player_file(session, SYNC_OFFLINE_SITE)
        offline = submit_pc(session)
        result.expect(
            offline["result"] == "failed"
            and "no ha confirmado" in offline["said"][-1]
            and not offline["left"]
            and ROUND_PC_MILESTONE not in site_snapshots(),
            f"offline the submit answers {offline['result']}, said {offline['said'][-1]!r}",
        )
        sync_player_file(session, SYNC_SITE)
        dead = eval_json(session, ROUND_PC_HATCH_SOURCE)
        first = submit_pc(session)
        result.see(f"said: {first['said']}")
        row = site_snapshots().get(ROUND_PC_MILESTONE)
        living, fallen = submitted_names(row)
        saved = s3_request("GET", row["file_key"]) if row else b""
        result.expect(
            first["result"] == "kept"
            and dead is True
            and "Nacido" in living
            and "Caído" in fallen
            and first["team"][1][2] is True
            and hashlib.sha256(saved).hexdigest() == first["save"],
            f"the submit answers {first['result']}: {ROUND_PC_MILESTONE} holds {living} living,"
            f" the hatched one among them, {fallen} fallen and not revived, with the save written",
        )
        state = site_state()
        names = nicknames_of(json.loads(state["state"])["pokemon"]) if state else []
        result.expect(names == living, f"the live PC is the one submitted: {names}")
        places = site_rows(
            "select name, mark, round_gym_id from milestone where series_id = ? order by position",
            series,
        )
        names = [place["name"] for place in places]
        result.expect(
            names.index(ROUND_PC_MILESTONE) == names.index(gym_name) + 1
            and [p["round_gym_id"] for p in places if p["name"] == ROUND_PC_MILESTONE]
            == ["check-round-gym"],
            f"the milestones: {names}",
        )
        result.expect(
            whole_snapshot(gym_name) == at_gym,
            f"{gym_name}'s snapshot and save are unchanged, byte for byte",
        )
        eval_json(session, '$z_check_submit["team"][2].name = "Segundo"')
        time.sleep(1.1)
        second = submit_pc(session)
        again = site_snapshots().get(ROUND_PC_MILESTONE)
        living, _ = submitted_names(again)
        gone = False
        try:
            s3_request("GET", row["file_key"] if row else "")
        except urllib.error.HTTPError as error:
            gone = error.code == 404
        result.expect(
            second["result"] == "kept"
            and "Segundo" in living
            and "Nacido" not in living
            and gone
            and whole_snapshot(gym_name) == at_gym,
            f"a second submit answers {second['result']} and replaces only it: {living}, the"
            f" first save gone from the bucket {gone}",
        )
        held = whole_snapshot(ROUND_PC_MILESTONE)
        lock_round_team(series, again["id"] if again else "")
        try:
            closed = submit_pc(session)
        finally:
            unlock_round_team()
        result.expect(
            closed["result"] == "closed"
            and "bloqueado" in closed["said"][-1]
            and whole_snapshot(ROUND_PC_MILESTONE) == held,
            f"with the round's team locked: {closed['result']}, said {closed['said'][-1]!r},"
            " the snapshot unchanged",
        )
        option, _ = eval_json(session, ROUND_PC_BADGES_SOURCE % (ROUND_PC_GYM + 1))
        result.expect(option is None, f"after gym {ROUND_PC_GYM + 1}: option {option}")
    finally:
        eval_json(session, ROUND_PC_PUT_BACK_SOURCE)
        eval_json(session, SUBMIT_CLEANUP_SOURCE)
        wait_for_sync(
            session,
            lambda s: not s["busy"] and not s["due"] and not s["outbox"],
            SYNC_WAIT_SECONDS,
        )
        dropped = drop_site_snapshots(kept)
        drop_round_gym()
        for entry in site_events([event[0] for event in events]).values():
            site_write("delete from series_event where id = ?", entry["id"])
        sync_player_file(session, None)
        result.see(
            f"the team, the badges, the site's round and its snapshots at {dropped} with their"
            f" saves, its events and {PLAYER_FILE} put back and saved again"
        )


BATTLE_MARK_SOURCE = """
paused = $PokemonGlobal.pause_random_species
make = lambda do |species, level|
  pause_random_species
  begin
    PokeBattle_Pokemon.new(getConst(PBSpecies, species), level)
  ensure
    paused ? pause_random_species : resume_random_species
  end
end
scene = PokeBattle_DebugSceneNoGraphics.new
read = lambda do
  path = ZBattleMark.file
  File.exist?(path) ? ZPackageJSON.decode(File.open(path, "rb") { |io| io.read }) : nil
end
credits = $PokemonGlobal.z_credits
due = ZAutosave.due.dup
pending = ZSync.pending.dup
party = $Trainer.party
$Trainer.party = [make.call(:PIKACHU, 7), make.call(:BULBASAUR, 9)]
$Trainer.party[0].name = "Marcado"
$Trainer.party[0].hp = 3
want = $Trainer.party.map { |mon| [ZSync.species_name(mon), mon.name, mon.level, mon.hp, mon.totalhp] }
$z_check_mark = nil
PokeBattle_Battle.send(:alias_method, :z_check_mark_battle, :z_autosave_start_battle)
PokeBattle_Battle.send(:define_method, :z_autosave_start_battle) do |*args|
  $z_check_mark = [read.call, ZBattleMark.fighting]
  raise SystemExit if $z_check_ending == "closed"
  @decision = $z_check_ending
end
fight = lambda do |label, trainer, ending|
  $z_check_ending = ending
  $z_check_mark = nil
  foe = trainer ? PokeBattle_Trainer.new("Marca", 1) : nil
  made = PokeBattle_Battle.new(scene, $Trainer.party, [make.call(:RATTATA, 5)], $Trainer, foe)
  answered = begin
    made.pbStartBattle(false)
  rescue SystemExit
    "closed"
  end
  [label, answered, $z_check_mark, read.call, foe ? ZSync.text(foe.fullname) : "Rattata"]
end
r = { "map" => ZSync.map_name, "party" => want, "before" => read.call, "saves" => $game_system.save_count }
begin
  r["fights"] = [
    fight.call("a wild battle won", false, 1),
    fight.call("a wild battle lost", false, 2),
    fight.call("a wild battle fled", false, 3),
    fight.call("a wild Pokémon caught", false, 4),
    fight.call("a trainer beaten", true, 1),
    fight.call("a trainer lost to", true, 2)
  ]
  $PokemonGlobal.z_credits = true
  r["credits"] = fight.call("after the credits", false, 1)
  $PokemonGlobal.z_credits = credits
  r["closed"] = fight.call("the game closed", true, "closed")
  ZBattleMark.update
  r["carried_on"] = read.call
  fight.call("the game closed", true, "closed")
  mark = read.call
  mark["saves"] = $game_system.save_count - 1
  ZSync.write(ZBattleMark.file, ZPackageJSON.encode(mark))
  ZBattleMark.instance_variable_set(:@game, nil)
  ZBattleMark.update
  r["saved_after"] = [read.call, ZSync.outbox.map { |entry| entry["id"] }]
  fight.call("the game closed", true, "closed")
  mark = read.call
  ZBattleMark.instance_variable_set(:@game, nil)
  $PokemonGlobal.z_credits = true
  ZBattleMark.update
  r["loaded_past_credits"] = [read.call, ZSync.outbox.map { |entry| entry["id"] }]
  $PokemonGlobal.z_credits = credits
  2.times do
    ZSync.write(ZBattleMark.file, ZPackageJSON.encode(mark))
    ZBattleMark.instance_variable_set(:@game, nil)
    ZBattleMark.update
  end
  r["loaded"] = [read.call, ZSync.outbox.dup, mark["event"]]
ensure
  PokeBattle_Battle.send(:alias_method, :z_autosave_start_battle, :z_check_mark_battle)
  PokeBattle_Battle.send(:remove_method, :z_check_mark_battle)
  $PokemonGlobal.z_credits = credits
  $Trainer.party = party
  ZAutosave.due.replace(due)
  ZSync.pending.replace(pending)
end
r
"""
BATTLE_MARK_RESEND_SOURCE = """
mark = ZPackageJSON.decode(%s)
ZSync.write(ZBattleMark.file, ZPackageJSON.encode(mark))
ZBattleMark.instance_variable_set(:@game, nil)
true
"""
BATTLE_MARK_START_SOURCE = """
script = "pbWildBattle(PBSpecies::RATTATA, 5)"
$game_system.map_interpreter.setup([RPG::EventCommand.new(355, 0, [script]), RPG::EventCommand.new(0, 0, [])], 0)
ZBattleMark.file
"""
BATTLE_MARK_STATE_SOURCE = "ZAutosave.save unless File.exist?(ZSync.state_file)"
BATTLE_MARK_READ_SOURCE = """
path = ZBattleMark.file
{
  "seed" => $PokemonGlobal.z_draw_seed,
  "fighting" => ZBattleMark.fighting,
  "mark" => File.exist?(path) ? ZPackageJSON.decode(File.open(path, "rb") { |io| io.read }) : nil
}
"""


def mark_party(mark: dict[str, Any] | None) -> list[list[Any]]:
    party = (mark or {}).get("event", {}).get("data", {}).get("party", [])
    return [[m["species"], m["nickname"], m["level"], m["hp"], m["most"]] for m in party]


def check_battle_mark(session: Session, result: CheckResult) -> None:
    count = len(log_lines(session, BATTLE_MARK_LINE))
    result.expect(count == 1, f"{count} '{BATTLE_MARK_LINE}' log lines")
    check_sync_ready(session, result)
    sent: list[str] = []
    try:
        if eval_json(session, BATTLE_MARK_STATE_SOURCE) is True:
            result.see("saved once first: the sync had no state of this save to send yet")
        since = len(log_lines(session, BATTLE_MARK_WRITTEN))
        read = eval_json(session, BATTLE_MARK_SOURCE)
        event = read["loaded"][2]["id"]
        sent.append(event)
        for label, answered, during, after, foe in read["fights"]:
            mark, fighting = during
            data = (mark or {}).get("event", {}).get("data", {})
            result.expect(
                fighting is True
                and data.get("foes") == [foe]
                and data.get("battle") == ("trainer" if "trainer" in label else "wild")
                and data.get("map") == read["map"]
                and mark_party(mark) == read["party"]
                and mark["saves"] == read["saves"],
                f"{label}: the mark on disk during it names {data.get('battle')}"
                f" {data.get('foes')} on {data.get('map')}, party {mark_party(mark)}",
            )
            result.expect(after is None, f"{label}: decision {answered}, no mark left: {after}")
        written = [
            int(found.group(1))
            for line in log_lines(session, BATTLE_MARK_WRITTEN)[since:]
            if (found := BATTLE_MARK_MS.search(line))
        ]
        result.expect(
            bool(written) and max(written) < BATTLE_MARK_MOST_MS,
            f"{len(written)} marks written in {min(written, default=0)} to"
            f" {max(written, default=0)} ms each",
        )
        during = read["credits"][2]
        result.expect(
            during[0] is None and read["credits"][3] is None,
            f"a battle after the credits leaves no mark, during it or after: {during[0]}",
        )
        _, answered, during, after, _ = read["closed"]
        result.expect(
            answered == "closed" and after is not None and after == during[0],
            "a battle the game's own exit breaks off (SystemExit) keeps its mark",
        )
        result.expect(
            read["carried_on"] is None,
            "a game that plays on after a battle broken off clears the mark on the map",
        )
        for key, label in (
            ("saved_after", "a mark older than the loaded save"),
            ("loaded_past_credits", "a mark found by a save past the credits"),
        ):
            after, outbox = read[key]
            result.expect(
                after is None and not outbox, f"{label}: cleared, nothing sent: {after}, {outbox}"
            )
        after, outbox, made = read["loaded"]
        result.expect(
            after is None and outbox == [made] and made["kind"] == BATTLE_MARK_KIND,
            f"a load with the mark there, twice: the mark cleared and one event in the outbox:"
            f" {outbox}",
        )
        before = sync_status(session)
        wait_for_sync(session, lambda s: not s["outbox"] and not s["busy"], SYNC_WAIT_SECONDS)
        row = site_events([event]).get(event)
        result.expect(
            row is not None
            and row["kind"] == BATTLE_MARK_KIND
            and row["at"] == made["at"] * 1000
            and json.loads(row["data"]) == made["data"],
            f"the site holds it: {dict(row) if row else None}",
        )
        held = json.dumps(json.dumps({"saves": read["saves"], "event": made}, ensure_ascii=False))
        eval_json(session, BATTLE_MARK_RESEND_SOURCE % held)
        after = wait_for_sync(
            session,
            lambda s: s["uploads"] > before["uploads"] + 1 and not s["outbox"] and not s["busy"],
            SYNC_WAIT_SECONDS,
        )
        total = [i for i in site_event_ids() if i.endswith(f".{event}")]
        result.expect(
            len(total) == 1 and after["uploads"] > before["uploads"] + 1,
            f"the same mark sent again: the site still holds {len(total)}",
        )
    finally:
        for entry in site_events(sent).values():
            site_write("delete from series_event where id = ?", entry["id"])
        sync_player_file(session, None)
        result.see(
            f"the party, the site's event and {PLAYER_FILE} put back, the battles saving nothing"
        )


def check_battle_mark_leave(session: Session, result: CheckResult) -> None:
    check_sync_ready(session, result)
    try:
        eval_json(session, BATTLE_MARK_STATE_SOURCE)
        eval_json(session, BATTLE_MARK_START_SOURCE)
        deadline = time.monotonic() + SYNC_WAIT_SECONDS
        read = eval_json(session, BATTLE_MARK_READ_SOURCE)
        while read["mark"] is None and time.monotonic() < deadline:
            time.sleep(AUTOSAVE_POLL_SECONDS)
            read = eval_json(session, BATTLE_MARK_READ_SOURCE)
        result.expect(
            read["mark"] is not None and read["fighting"] is True,
            f"a wild battle started on the map, its mark on disk: {read['mark']}",
        )
        path = session.settings.data / BATTLE_MARK_RECORD
        path.write_text(json.dumps({**read, "reloads": 0}, ensure_ascii=False), encoding="utf-8")
        result.see(
            f"recorded in {path}; now stop the game mid-battle, run the same save, Continuar and"
            " run `z check battle-mark-reload`, twice"
        )
    finally:
        sync_player_file(session, None)


def check_battle_mark_reload(session: Session, result: CheckResult) -> None:
    path = session.settings.data / BATTLE_MARK_RECORD
    if not path.is_file():
        raise CheckError(f"no {path.name}: run `z check battle-mark-leave`, then reload the save")
    record = json.loads(path.read_text(encoding="utf-8"))
    read = eval_json(session, BATTLE_MARK_READ_SOURCE)
    if read["seed"] != record["seed"]:
        raise CheckError(f"another save: seed {read['seed']}, recorded {record['seed']}")
    first = record["reloads"] == 0
    event = record["mark"]["event"]
    result.expect(
        read["mark"] == (record["mark"] if first else None),
        f"load {record['reloads'] + 1}: the mark on disk before the sync is on: {read['mark']}",
    )
    try:
        check_sync_ready(session, result)
        time.sleep(AUTOSAVE_QUIET_SECONDS)
        read = eval_json(session, BATTLE_MARK_READ_SOURCE)
        status = sync_status(session)
        rows = site_events([event["id"]])
        row = rows.get(event["id"])
        lines = log_lines(session, BATTLE_MARK_FOUND)
        result.expect(
            read["mark"] is None and not status["outbox"] and len(lines) == (1 if first else 0),
            f"the mark gone, the outbox empty, {len(lines)} '{BATTLE_MARK_FOUND}' log lines",
        )
        result.expect(
            row is not None
            and row["kind"] == BATTLE_MARK_KIND
            and json.loads(row["data"]) == event["data"],
            f"the site holds the one event: {dict(row) if row else None}",
        )
        marks = site_rows("select id from series_event where kind = ?", BATTLE_MARK_KIND)
        mine = [entry["id"] for entry in marks if entry["id"].endswith(f".{event['id']}")]
        result.expect(len(mine) == 1, f"and no second one: {mine}")
        if first:
            record["reloads"] = 1
            path.write_text(json.dumps(record, ensure_ascii=False), encoding="utf-8")
            result.see("now stop, run the same save again, Continuar and run this check once more")
        else:
            site_write("delete from series_event where id = ?", mine[0] if mine else "")
            path.unlink()
            result.see(f"the site's event and {path.name} deleted")
    finally:
        sync_player_file(session, None)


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
    "random-pools": check_random_pools,
    "random-items": check_random_items,
    "advanced-dex": check_advanced_dex,
    "nests": check_nests,
    "abilities": check_abilities,
    "items": check_items,
    "placed-stones": check_placed_stones,
    "nuzlocke": check_nuzlocke,
    "captures": check_captures,
    "nicknames": check_nicknames,
    "autosave": check_autosave,
    "strong-party": check_strong_party,
    "level-caps": check_level_caps,
    "day-care": check_day_care,
    "shops": check_shops,
    "competitive": check_competitive,
    "megas": check_megas,
    "gym-rewards": check_gym_rewards,
    "league-rewards": check_league_rewards,
    "league-rewards-save": check_league_rewards_save,
    "league-rewards-reload": check_league_rewards_reload,
    "shinies": check_shinies,
    "sprites": check_sprites,
    "sync": check_sync,
    "site-settings": check_site_settings,
    "old-settings": check_old_settings,
    "admin-revive": check_admin_revive,
    "admin-gifts": check_admin_gifts,
    "outdated-package": check_outdated_package,
    "series-finished": check_series_finished,
    "package-update": check_package_update,
    "finale": check_finale,
    "milestones": check_milestones,
    "submit": check_submit,
    "submit-round": check_submit_round,
    "battle-mark": check_battle_mark,
    "battle-mark-leave": check_battle_mark_leave,
    "battle-mark-reload": check_battle_mark_reload,
}


SENDING_CHECKS = frozenset(
    {
        "nuzlocke",
        "captures",
        "nicknames",
        "autosave",
        "strong-party",
        "level-caps",
        "shops",
        "gym-rewards",
        "league-rewards",
        "league-rewards-save",
        "shinies",
    }
)


def refuse_player_key(session: Session) -> None:
    held = (game_dir(session.settings) / PLAYER_FILE).is_file()
    if held or not eval_json(session, "ZSync.player.nil?"):
        raise CheckError(
            f"{PLAYER_FILE} is in the working copy: what the check makes up would be sent"
        )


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
            if name in SENDING_CHECKS:
                refuse_player_key(session)
            CHECKS[name](session, result)
        except CheckError as error:
            result.expect(False, str(error))
        results.append(result)
    return results
