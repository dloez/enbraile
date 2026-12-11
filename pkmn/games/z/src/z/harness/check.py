import json
from collections.abc import Callable
from dataclasses import dataclass, field
from typing import Any

from z.harness.investigate import Session
from z.harness.lock import read_lock
from z.install.deploy import game_dir, read_stamp
from z.install.windows import window_title
from z.package.sources import SETTINGS_FILE, default_settings, default_settings_bytes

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

GROUPS = {"newgame": ("package", "settings", "modes", "save-mark")}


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


CHECKS: dict[str, Callable[[Session, CheckResult], None]] = {
    "package": check_package,
    "settings": check_settings,
    "modes": check_modes,
    "save-mark": check_save_mark,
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
