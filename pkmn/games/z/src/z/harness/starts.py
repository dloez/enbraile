import re
import shutil
from collections.abc import Callable
from contextlib import AbstractContextManager
from dataclasses import dataclass
from typing import Any

from z.bridge.protocol import TickInput
from z.harness.context import OVERWORLD, classify
from z.harness.drive import Driver, buttons, keys
from z.harness.investigate import Session, attach
from z.harness.launch import (
    DEFAULT_CLOCK,
    SAVE_NAME,
    LaunchOptions,
    parse_clock,
    run,
    save_dir_for,
    stop,
)
from z.harness.snapshot import read_snapshot, snapshot_dir
from z.install.builds import BUILDS, DEFAULT_BUILD
from z.settings import Settings

START = re.compile(r"(?P<kind>new|save|snapshot)(?::(?P<name>[^+]+))?(?P<reload>\+reload)?")
NEW_GAME = "new"
SAVE = "save"
SNAPSHOT = "snapshot"
SAVE_FILES = "*.rxdata"
ROUND_SAVE = "round"
PLAYER_NAME = "Zeta"
YES = "Sí"
NAME_ENTRY = "in `pbEntry1'"
STEP_TICKS = 8
IDLE_STEPS = 30
STEP_LIMIT = 3000
SILENT = 0
IDLE_SOURCE = (
    "!!($scene.is_a?(Scene_Map) && $Trainer && $PokemonGlobal && $game_map && $game_switches[60]"
    " && !pbMapInterpreterRunning? && !$game_temp.message_window_showing"
    " && !$game_temp.player_transferring && !$game_player.moving?)"
)


class StartError(Exception):
    pass


@dataclass(frozen=True)
class Start:
    kind: str
    name: str | None
    reload: bool

    @property
    def label(self) -> str:
        name = "" if self.name is None else f":{self.name}"
        return f"{self.kind}{name}{'+reload' if self.reload else ''}"


def parse_start(text: str) -> Start:
    match = START.fullmatch(text)
    if match is None or (match["kind"] == NEW_GAME) != (match["name"] is None):
        raise StartError(
            f"{text!r} is no start: write new, save:NAME or snapshot:NAME, each with +reload"
            " after it if the game is to be saved and loaded again before its checks"
        )
    if match["name"] is not None and not SAVE_NAME.fullmatch(match["name"]):
        raise StartError(f"{match['name']!r} may hold only letters, digits, '-' and '_'")
    return Start(match["kind"], match["name"], match["reload"] is not None)


def bring_up(
    start: Start,
    source: Settings,
    copy: Settings,
    seed: int,
    before_reload: Callable[[Session], None],
    hold: Callable[[], AbstractContextManager[None]],
) -> None:
    shutil.rmtree(copy.saves, ignore_errors=True)
    shutil.rmtree(copy.snapshots, ignore_errors=True)
    folder = save_dir_for(copy, ROUND_SAVE)
    folder.mkdir(parents=True)
    snapshot = None
    if start.kind == SAVE and start.name is not None:
        files = sorted(save_dir_for(source, start.name).glob(SAVE_FILES))
        if not files:
            raise StartError(f"no save named {start.name} in {source.saves}")
        for path in files:
            shutil.copy2(path, folder)
    elif start.kind == SNAPSHOT and start.name is not None:
        read_snapshot(source, start.name)
        shutil.copytree(snapshot_dir(source, start.name), snapshot_dir(copy, start.name))
        snapshot = start.name
    launch(copy, seed, hold, snapshot)
    if snapshot is not None:
        save_and_continue(copy, seed, hold)
    if start.reload:
        with attach(copy, "z rounds") as session:
            before_reload(session)
        save_and_continue(copy, seed, hold)


def launch(
    copy: Settings,
    seed: int,
    hold: Callable[[], AbstractContextManager[None]],
    snapshot: str | None = None,
) -> None:
    options = LaunchOptions(
        save=ROUND_SAVE,
        clock=parse_clock(DEFAULT_CLOCK),
        seed=seed,
        snapshot=snapshot,
        music=SILENT,
        sound=SILENT,
    )
    with hold():
        run(BUILDS[DEFAULT_BUILD], copy, options)
    with attach(copy, "z rounds", "driver") as session:
        drive_to_map(Driver(session))


def save_and_continue(
    copy: Settings, seed: int, hold: Callable[[], AbstractContextManager[None]]
) -> None:
    with attach(copy, "z rounds") as session:
        saved = session.eval("pbSave").value.inspect
    if saved != "true":
        raise StartError(f"the game did not save before its reload: pbSave answered {saved}")
    stop(copy)
    launch(copy, seed, hold)


def drive_to_map(driver: Driver) -> None:
    session = driver.session
    idle = 0
    typed = False
    waits_in: str | None = None
    for step in range(STEP_LIMIT):
        stack = session.stack()
        frames = stack.value.frames
        context = classify(frames, stack.payloads, False)
        waits_in = context.frame
        if context.name == OVERWORLD and session.eval(IDLE_SOURCE).value.inspect == "true":
            idle += 1
            if idle == IDLE_STEPS:
                return
            driver.advance_driven(STEP_TICKS, [])
            continue
        idle = 0
        if any(NAME_ENTRY in frame for frame in frames):
            if not typed:
                driver.type_text(PLAYER_NAME)
                typed = True
                driver.advance_driven(STEP_TICKS, [])
            press(driver, keys("RETURN"))
        elif away_from_yes(stack.payloads):
            press(driver, buttons("DOWN"))
        elif step % 2:
            press(driver, buttons("C"))
        else:
            driver.advance_driven(STEP_TICKS, [])
    raise StartError(
        f"the game stood idle on no map after {STEP_LIMIT} steps; it waits in {waits_in}"
    )


def press(driver: Driver, held: TickInput) -> None:
    driver.advance_driven(STEP_TICKS, [held] * STEP_TICKS)


def away_from_yes(payloads: list[dict[str, Any]]) -> bool:
    choices = [payload for payload in payloads if payload.get("kind") == "choice"]
    if not choices:
        return False
    options, cursor = choices[-1]["options"], choices[-1]["cursor"]
    return YES in options and options[cursor] != YES
