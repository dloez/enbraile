import logging
import os
import queue
import signal
import sys
import threading
import time
from collections.abc import Callable, Generator
from contextlib import contextmanager
from dataclasses import dataclass
from functools import partial
from pathlib import Path

from z.harness.check import CheckResult, read_abilities, run_checks
from z.harness.investigate import InvestigateError, Session, attach
from z.harness.launch import LaunchError, stop
from z.harness.lock import read_lock
from z.harness.rounds import (
    BEFORE_RELOAD,
    RELOAD_CHECK,
    SPLIT_CHECK,
    CheckOutcome,
    Job,
    JobOutcome,
    write_answer,
)
from z.harness.session_log import LOG_FORMAT
from z.harness.starts import bring_up, parse_start
from z.install.builds import BUILDS, DEFAULT_BUILD
from z.install.deploy import deploy, game_dir
from z.install.game_files import GamePaths
from z.package.sources import PLAYER_FILE
from z.settings import Settings

REPLY_SECONDS = 120.0

log = logging.getLogger("harness.round_worker")


@dataclass
class Ending:
    asked: bool = False
    held: bool = False

    def ask(self, signum: int, frame: object) -> None:
        if self.asked:
            return
        self.asked = True
        if not self.held:
            raise SystemExit(1)

    @contextmanager
    def hold(self) -> Generator[None]:
        self.held = True
        try:
            yield
        finally:
            self.held = False
        if self.asked:
            raise SystemExit(1)


def main() -> None:
    logging.basicConfig(level=logging.INFO, format=LOG_FORMAT, stream=sys.stderr)
    answers = sys.stdout
    sys.stdout = sys.stderr
    ending = Ending()
    signal.signal(signal.SIGTERM, ending.ask)
    source = Settings(data=Path(sys.argv[1]))
    copy = Settings()
    jobs: queue.Queue[Job] = queue.Queue()
    threading.Thread(target=read_jobs, args=(jobs,), daemon=True).start()
    write_answer(answers, timed(partial(install, copy)))
    while True:
        job = jobs.get()
        write_answer(answers, timed(partial(run_job, job, source, copy, ending)))


def read_jobs(jobs: queue.Queue[Job]) -> None:
    for line in sys.stdin:
        jobs.put(Job.model_validate_json(line))
    os.kill(os.getpid(), signal.SIGTERM)


def timed(action: Callable[[], JobOutcome]) -> JobOutcome:
    started = time.monotonic()
    try:
        outcome = action()
    except Exception as error:
        log.exception("stopped")
        outcome = JobOutcome(error=f"{type(error).__name__}: {error}")
    outcome.seconds = time.monotonic() - started
    return outcome


def install(copy: Settings) -> JobOutcome:
    build = BUILDS[DEFAULT_BUILD]
    paths = GamePaths.for_build(build)
    deploy(build, paths, copy, full=False, harness=True, plain=False, report=log.info)
    (game_dir(copy) / PLAYER_FILE).unlink(missing_ok=True)
    return JobOutcome()


def run_job(job: Job, source: Settings, copy: Settings, ending: Ending) -> JobOutcome:
    outcome = JobOutcome()

    def before_reload(session: Session) -> None:
        if RELOAD_CHECK in job.checks:
            outcome.outcomes.append(run_one(session, job, BEFORE_RELOAD, outcome))

    try:
        bring_up(parse_start(job.start), source, copy, job.seed, before_reload, ending.hold)
        with attach(copy, "z rounds") as session:
            session.client.wait_up_to(REPLY_SECONDS)
            for name in job.checks:
                outcome.outcomes.append(run_one(session, job, name, outcome))
    except Exception as error:
        log.exception("%s stopped", job.start)
        outcome.error = f"{type(error).__name__}: {error}"
    finally:
        end_game(copy)
    return outcome


def run_one(session: Session, job: Job, name: str, outcome: JobOutcome) -> CheckOutcome:
    started = time.monotonic()
    try:
        if name == SPLIT_CHECK and job.shares > 1:
            result = CheckResult(name)
            outcome.abilities = read_abilities(session, result, job.share, job.shares)
        else:
            result = run_checks(session, [name])[0]
    except InvestigateError as error:
        result = CheckResult(name)
        result.expect(False, str(error))
    return CheckOutcome(
        name=name,
        lines=result.lines,
        failures=result.failures,
        seconds=time.monotonic() - started,
    )


def end_game(copy: Settings) -> None:
    lock = read_lock(copy.lock_file)
    if lock is None or lock.harness_pid != os.getpid():
        return
    try:
        stop(copy)
    except LaunchError:
        log.exception("the game was not stopped")


if __name__ == "__main__":
    main()
