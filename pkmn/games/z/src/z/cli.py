import logging
import sys
from collections.abc import Callable
from pathlib import Path

import click

from z.bridge.client import BridgeError
from z.bridge.protocol import AdvanceResult, Role, SpeedPreset, TickInput
from z.harness.check import CheckError, expand, run_checks
from z.harness.drive import DriveError, control, drive, set_speed
from z.harness.investigate import Answer, InvestigateError, Session, attach
from z.harness.launch import (
    DEFAULT_CLOCK,
    DEFAULT_MUSIC_VOLUME,
    DEFAULT_SOUND_VOLUME,
    REAL_CLOCK,
    SEED_LIMIT,
    LaunchError,
    LaunchOptions,
    parse_clock,
    run,
    stop,
)
from z.harness.lock import LockError
from z.harness.rounds import MOST_COPIES, RoundsError, run_rounds, summary_lines
from z.harness.session_log import LOG_FORMAT
from z.harness.snapshot import SnapshotError, SnapshotInfo, list_snapshots
from z.harness.snapshot import restore as restore_snapshot
from z.harness.snapshot import save as save_snapshot
from z.harness.starts import StartError, parse_start
from z.harness.state import GameState, StateError, read_state
from z.install.builds import BUILDS, DEFAULT_BUILD
from z.install.deploy import DeployError, deploy
from z.install.game_files import GameFilesError, fetch
from z.install.release import build_release, default_release_path
from z.install.windows import InteropError
from z.settings import Settings
from z.state_text import state_lines

INVESTIGATION_ERRORS = (
    InvestigateError,
    BridgeError,
    LockError,
    InteropError,
    OSError,
    StateError,
    DriveError,
    SnapshotError,
)

DEFAULT_SAVE = "main"
DEFAULT_COPIES = 8
STATE_EVENTS = 10
PRESS_TICKS = 1
SETTLE_TICKS = 30

SPEED_PRESETS: dict[str, SpeedPreset] = {"1x": "1x", "2x": "2x", "max": "max"}

BUILD_OPTION = click.option(
    "--build", "build_name", type=click.Choice(sorted(BUILDS)), default=DEFAULT_BUILD
)


@click.group()
def z() -> None:
    logging.basicConfig(level=logging.INFO, format=LOG_FORMAT, stream=sys.stderr)


@z.command("install")
@BUILD_OPTION
@click.option("--no-cache", is_flag=True, help="Ignore local copies and copy the archive afresh.")
@click.option("--full", is_flag=True, help="Copy the base again even if it is already deployed.")
@click.option("--harness", is_flag=True, help="Add the bridge, so `z run` can launch the game.")
@click.option("--plain", is_flag=True, help="Leave the package out: the game as shipped.")
def install(build_name: str, no_cache: bool, full: bool, harness: bool, plain: bool) -> None:
    build = BUILDS[build_name]
    try:
        paths = fetch(build, no_cache=no_cache, report=click.echo)
        deploy(build, paths, Settings(), full=full, harness=harness, plain=plain, report=click.echo)
    except (GameFilesError, DeployError, InteropError, LockError) as error:
        raise click.ClickException(str(error)) from error


@z.command("release")
@BUILD_OPTION
@click.option(
    "--out",
    type=click.Path(dir_okay=False, path_type=Path),
    help="Where to write the zip [default: game/releases/<build>-package-v<version>.zip].",
)
def release_command(build_name: str, out: Path | None) -> None:
    build = BUILDS[build_name]
    try:
        paths = fetch(build, no_cache=False, report=click.echo)
        build_release(build, paths, out or default_release_path(build), click.echo)
    except (GameFilesError, DeployError, InteropError) as error:
        raise click.ClickException(str(error)) from error


@z.command("run")
@BUILD_OPTION
@click.option(
    "--save",
    "save_name",
    default=DEFAULT_SAVE,
    show_default=True,
    help="Save folder name under the data root.",
)
@click.option(
    "--clock",
    help=(
        "Pinned game time as YYYY-MM-DDTHH:MM[:SS], or "
        f"'{REAL_CLOCK}' for the wall clock [default: {DEFAULT_CLOCK}, or the snapshot's]."
    ),
)
@click.option(
    "--seed",
    type=click.IntRange(0, SEED_LIMIT - 1),
    help="RNG seed; the snapshot's, or a random one, is used and recorded when omitted.",
)
@click.option("--snapshot", "snapshot", help="Boot into this snapshot.")
@click.option("--hidden", is_flag=True, help="Keep the game window hidden.")
@click.option(
    "--music",
    type=click.IntRange(0, 100),
    default=DEFAULT_MUSIC_VOLUME,
    show_default=True,
    help="Music volume in percent, over the game's own setting.",
)
@click.option(
    "--sound",
    type=click.IntRange(0, 100),
    default=DEFAULT_SOUND_VOLUME,
    show_default=True,
    help="Sound effect volume in percent, over the game's own setting.",
)
def run_command(
    build_name: str,
    save_name: str,
    clock: str | None,
    seed: int | None,
    snapshot: str | None,
    hidden: bool,
    music: int,
    sound: int,
) -> None:
    if snapshot is not None and clock is not None:
        raise click.UsageError("--clock cannot be used with --snapshot, which sets its own clock")
    try:
        options = LaunchOptions(
            save=save_name,
            clock=parse_clock(clock or DEFAULT_CLOCK),
            seed=seed,
            snapshot=snapshot,
            hidden=hidden,
            music=music,
            sound=sound,
        )
        running = run(BUILDS[build_name], Settings(), options)
    except (LaunchError, LockError, InteropError) as error:
        raise click.ClickException(str(error)) from error
    handshake = running.handshake
    click.echo(f"session {handshake.session}: game pid {handshake.pid}, build {handshake.build}")
    click.echo(f"bridge {handshake.bridge_hash}, protocol {handshake.protocol}")
    click.echo(f"save {running.save_dir}, clock {running.clock or REAL_CLOCK}, seed {running.seed}")
    click.echo(f"music {music}%, sound {sound}%")
    if running.snapshot is not None:
        click.echo(f"booted into snapshot {running.snapshot} at tick {handshake.tick}")
    click.echo("held until a driver attaches or `z control take` hands the game over")
    window = running.window
    if window is None:
        click.echo("could not place or show the game window; see the log")
    else:
        where = window.monitor or "the only monitor"
        click.echo(f"window {'shown' if window.visible else 'hidden'} on {where}")
    click.echo(f"logs: {running.session_dir}")


@z.command("stop")
def stop_command() -> None:
    try:
        click.echo(stop(Settings()))
    except (LaunchError, InteropError) as error:
        raise click.ClickException(str(error)) from error


def ask[T](name: str, action: Callable[[Session], T], role: Role | None = None) -> T:
    try:
        with attach(Settings(), name, role) as session:
            return action(session)
    except INVESTIGATION_ERRORS as error:
        raise click.ClickException(str(error)) from error


@z.command("eval")
@click.argument("source")
def eval_command(source: str) -> None:
    answer = ask("z eval", lambda session: session.eval(source))
    click.echo(f"tick {answer.tick}: {answer.value.class_name}")
    click.echo(answer.value.inspect)


@z.command("stack")
def stack_command() -> None:
    answer = ask("z stack", Session.stack)
    click.echo(f"tick {answer.tick}:")
    for frame in answer.value.frames:
        click.echo(f"  {frame}")


@z.command("shot")
def shot_command() -> None:
    answer = ask("z shot", Session.shot)
    click.echo(f"tick {answer.tick}: {answer.value}")


@z.command("rng")
def rng_command() -> None:
    answer = ask("z rng", Session.rng)
    click.echo(f"tick {answer.tick}: {answer.value.calls} rng calls")


@z.command("control")
@click.argument("action", type=click.Choice(["take", "release"]))
def control_command(action: str) -> None:
    try:
        answer = control(Settings(), "take" if action == "take" else "release")
    except INVESTIGATION_ERRORS as error:
        raise click.ClickException(str(error)) from error
    holder = (
        "the owner"
        if answer.value.owner
        else "the driver"
        if answer.value.driver
        else "the owner (no driver)"
    )
    click.echo(f"tick {answer.tick}: {holder} controls the game")


@z.command("speed")
@click.argument("preset", required=False, type=click.Choice(list(SPEED_PRESETS)))
def speed_command(preset: str | None) -> None:
    try:
        if preset is None:
            with attach(Settings(), "z speed") as session:
                answer = session.speed()
        else:
            answer = set_speed(Settings(), SPEED_PRESETS[preset])
    except INVESTIGATION_ERRORS as error:
        raise click.ClickException(str(error)) from error
    click.echo(
        f"tick {answer.tick}: speed {answer.value.speed}, {answer.value.renders} frames rendered"
    )


def advance_line(step: Answer[AdvanceResult]) -> str:
    where = (
        "no map" if step.value.position is None else "map {} ({}, {})".format(*step.value.position)
    )
    return (
        f"tick {step.tick}: ran {step.value.ticks} ticks, stopped on {step.value.stopped}, {where}"
    )


@z.command("advance")
@click.argument("ticks", type=click.IntRange(1))
@click.option("--hold", "held", multiple=True, help="Input button held on every tick, e.g. DOWN.")
@click.option("--text", default="", help="Text typed on the first tick.")
@click.option("--key", "keys", multiple=True, help="Key held on every tick, e.g. RETURN.")
def advance_command(ticks: int, held: tuple[str, ...], text: str, keys: tuple[str, ...]) -> None:
    first = TickInput(buttons=list(held), keys=list(keys), text=text)
    rest = [TickInput(buttons=list(held), keys=list(keys))] * (ticks - 1) if held or keys else []
    inputs = [first, *rest]
    try:
        with drive(Settings(), "z advance") as driver:
            step = driver.advance_driven(ticks, inputs)
    except INVESTIGATION_ERRORS as error:
        raise click.ClickException(str(error)) from error
    click.echo(advance_line(step))


@z.command("press")
@click.argument("buttons", nargs=-1, required=True)
@click.option(
    "--settle",
    type=click.IntRange(0),
    default=SETTLE_TICKS,
    show_default=True,
    help="Empty ticks after each press.",
)
@click.option("--key", is_flag=True, help="The names are keyboard keys (RETURN), not buttons.")
def press_command(buttons: tuple[str, ...], settle: int, key: bool) -> None:
    try:
        with drive(Settings(), "z press") as driver:
            for name in buttons:
                press = TickInput(keys=[name]) if key else TickInput(buttons=[name])
                step = driver.advance_driven(PRESS_TICKS + settle, [press])
                click.echo(f"{name}: {advance_line(step)}")
    except INVESTIGATION_ERRORS as error:
        raise click.ClickException(str(error)) from error


@z.command("state")
@click.option("--switch", "switches", type=int, multiple=True, help="Game switch ID to show.")
@click.option("--variable", "variables", type=int, multiple=True, help="Game variable ID to show.")
@click.option(
    "--events",
    "event_count",
    type=click.IntRange(0),
    default=STATE_EVENTS,
    show_default=True,
    help="How many of the most recent events to show.",
)
@click.option("--json", "as_json", is_flag=True, help="Print the typed state as JSON.")
def state_command(
    switches: tuple[int, ...], variables: tuple[int, ...], event_count: int, as_json: bool
) -> None:
    def read(session: Session) -> GameState:
        if event_count:
            session.follow_events(max(0, session.event_seq - event_count))
        return read_state(session, switches=list(switches), variables=list(variables))

    state = ask("z state", read)
    state.events = state.events[-event_count:] if event_count else []
    if as_json:
        click.echo(state.model_dump_json(indent=2))
        return
    for line in state_lines(state):
        click.echo(line)


@z.group()
def snapshot() -> None:
    pass


SEED_OPTION = click.option(
    "--seed", type=click.IntRange(0, SEED_LIMIT - 1), help="RNG seed for the restore."
)


@snapshot.command("save")
@click.argument("name")
@SEED_OPTION
def snapshot_save(name: str, seed: int | None) -> None:
    taken = ask("z snapshot", lambda session: save_snapshot(session, name, seed), "control")
    click.echo(
        f"tick {taken.tick}: saved and restored snapshot {taken.value.name} "
        f"(tick {taken.value.tick}, seed {taken.value.seed}, hash {taken.value.hash})"
    )


@snapshot.command("restore")
@click.argument("name")
@SEED_OPTION
def snapshot_restore(name: str, seed: int | None) -> None:
    restored = ask("z snapshot", lambda session: restore_snapshot(session, name, seed), "control")
    click.echo(
        f"tick {restored.tick}: restored snapshot {restored.value.name} "
        f"(seed {restored.value.seed}, hash {restored.value.hash})"
    )


@snapshot.command("list")
def snapshot_list() -> None:
    for entry in list_snapshots(Settings()):
        click.echo(snapshot_line(entry))


def snapshot_line(entry: SnapshotInfo | SnapshotError) -> str:
    if isinstance(entry, SnapshotError):
        return f"unusable: {entry}"
    where = "?" if entry.position is None else "map {} ({}, {})".format(*entry.position)
    clock = "{:04}-{:02}-{:02}T{:02}:{:02}:{:02}".format(*entry.clock)
    return (
        f"{entry.name}: {where}, tick {entry.tick}, seed {entry.seed}, clock {clock}, "
        f"taken {entry.taken} in session {entry.session}"
    )


@z.command("check")
@click.argument("names", nargs=-1)
def check_command(names: tuple[str, ...]) -> None:
    try:
        wanted = expand(names)
    except CheckError as error:
        raise click.UsageError(str(error)) from error
    results = ask("z check", lambda session: run_checks(session, wanted))
    for result in results:
        click.echo(f"{result.name}: {'passed' if result.passed else 'FAILED'}")
        for line in result.lines:
            click.echo(f"  {line}")
    failed = [result.name for result in results if not result.passed]
    if failed:
        raise click.ClickException(f"failed: {', '.join(failed)}")


@z.command("rounds")
@click.argument("names", nargs=-1)
@click.option(
    "--start",
    "starts",
    multiple=True,
    required=True,
    help="A game to check: new, save:NAME or snapshot:NAME, with +reload after it to save and "
    "load it again first. Give one per start.",
)
@click.option(
    "--copies",
    type=click.IntRange(1, MOST_COPIES),
    default=DEFAULT_COPIES,
    show_default=True,
    help="How many games run at once, each on its own working copy.",
)
@click.option(
    "--seed",
    type=click.IntRange(0, SEED_LIMIT - 1),
    help="RNG seed of every start; a random one is used and printed when omitted.",
)
def rounds_command(
    names: tuple[str, ...], starts: tuple[str, ...], copies: int, seed: int | None
) -> None:
    logging.getLogger().setLevel(logging.WARNING)
    try:
        wanted = [parse_start(start) for start in starts]
        rounds = run_rounds(wanted, names, copies, seed, click.echo)
    except (StartError, CheckError, RoundsError) as error:
        raise click.UsageError(str(error)) from error
    except (GameFilesError, InteropError, OSError) as error:
        raise click.ClickException(str(error)) from error
    for result in rounds.results:
        for line in summary_lines(result):
            click.echo(line)
    click.echo(f"{rounds.copies} copies, {rounds.seconds:.0f} s, seed {rounds.seed}")
    click.echo(f"every line read: {rounds.folder}")
    failed = [result.label for result in rounds.results if not result.passed]
    if failed:
        raise click.ClickException(f"failed: {', '.join(failed)}")
