import fcntl
import json
import logging
import os
import secrets
import signal
import subprocess
import sys
import threading
import time
from collections import deque
from collections.abc import Callable, Generator, Sequence
from contextlib import contextmanager
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path
from typing import IO, Any

from pydantic import BaseModel

from z.harness.check import CheckResult, expand, judge_abilities
from z.harness.launch import SEED_LIMIT, LaunchError, kill_games_under, stop
from z.harness.lock import live_lock, read_lock, release
from z.harness.starts import Start
from z.install.builds import BUILDS, DEFAULT_BUILD
from z.install.deploy import game_dir
from z.install.game_files import fetch
from z.install.windows import InteropError, user_profile
from z.settings import DEFAULT_DATA, DEFAULT_GAME_SUBDIR, Settings

COPIES_ROOT = DEFAULT_DATA / "copies"
COPY_SUFFIX = "-check-"
COPY_PORT = 24760
MOST_COPIES = 8
MOST_SHARES = 4
WORKER_LOG = "worker.log"
WORKER_MODULE = "z.harness.round_worker"
STOP_SECONDS = 90.0
WATCH_SECONDS = 0.2
SPLIT_CHECK = "abilities"
RELOAD_CHECK = "draw-reload"
BEFORE_RELOAD = "draw"
STEPPED_CHECKS = frozenset(
    {
        "league-rewards-save",
        "league-rewards-reload",
        "battle-mark-leave",
        "battle-mark-lost",
        "battle-mark-reload",
    }
)
CHECK_SECONDS = {
    "abilities": 145,
    "random-pools": 47,
    "shops": 27,
    "captures": 19,
    "placed-stones": 19,
    "competitive": 18,
    "screens": 18,
    "draw": 8,
    "autosave": 8,
}
OTHER_SECONDS = 1

log = logging.getLogger("harness.rounds")


class RoundsError(Exception):
    pass


class Job(BaseModel):
    start: str
    checks: list[str]
    share: int
    shares: int
    seed: int


class CheckOutcome(BaseModel):
    name: str
    lines: list[str]
    failures: list[str]
    seconds: float


class JobOutcome(BaseModel):
    outcomes: list[CheckOutcome] = []
    abilities: dict[int, Any] = {}
    error: str | None = None
    seconds: float = 0.0


@dataclass
class StartResult:
    label: str
    results: list[CheckResult]
    errors: list[str]
    seconds: float

    @property
    def failed(self) -> list[str]:
        return [result.name for result in self.results if not result.passed]

    @property
    def passed(self) -> bool:
        return not self.errors and not self.failed


@dataclass
class Rounds:
    results: list[StartResult]
    folder: Path
    seed: int
    copies: int
    seconds: float


@dataclass
class Copy:
    number: int
    settings: Settings
    log_path: Path
    worker: subprocess.Popen[str] | None = None


@dataclass
class Queue:
    jobs: deque[int]
    outcomes: dict[int, JobOutcome] = field(default_factory=dict)
    stopping: bool = False
    guard: threading.Lock = field(default_factory=threading.Lock)

    def take(self) -> int | None:
        with self.guard:
            return None if self.stopping or not self.jobs else self.jobs.popleft()


def copy_settings(number: int) -> Settings:
    working_copy = user_profile() / f"{DEFAULT_GAME_SUBDIR}{COPY_SUFFIX}{number}"
    return Settings(
        data=COPIES_ROOT / str(number),
        game_dir=str(working_copy),
        bridge_port=COPY_PORT + number,
    )


def checks_for(start: Start, names: tuple[str, ...]) -> list[str]:
    wanted = expand(names)
    stepped = sorted(STEPPED_CHECKS & set(wanted))
    if stepped:
        raise RoundsError(f"{', '.join(stepped)}: a check in steps of its own; run it by hand")
    if not start.reload and RELOAD_CHECK in wanted:
        raise RoundsError(f"{RELOAD_CHECK} needs a start with +reload, which {start.label} lacks")
    if start.reload and not names:
        return [RELOAD_CHECK, *wanted]
    return wanted


def deal(start: Start, checks: list[str], shares: int, seed: int) -> list[Job]:
    if shares == 1:
        return [Job(start=start.label, checks=checks, share=0, shares=1, seed=seed)]
    split = SPLIT_CHECK in checks
    load = [CHECK_SECONDS[SPLIT_CHECK] / shares if split else 0.0] * shares
    hands: list[set[str]] = [{SPLIT_CHECK} if split else set() for _ in range(shares)]
    for check in sorted(checks, key=seconds_of, reverse=True):
        if check == SPLIT_CHECK:
            continue
        lightest = load.index(min(load))
        hands[lightest].add(check)
        load[lightest] += seconds_of(check)
    dealt = [hand for hand in hands if hand]
    return [
        Job(
            start=start.label,
            checks=[check for check in checks if check in hand],
            share=share,
            shares=len(dealt),
            seed=seed,
        )
        for share, hand in enumerate(dealt)
    ]


def seconds_of(check: str) -> int:
    return CHECK_SECONDS.get(check, OTHER_SECONDS)


def run_rounds(
    starts: Sequence[Start],
    names: tuple[str, ...],
    copies: int,
    seed: int | None,
    report: Callable[[str], None],
) -> Rounds:
    labels = [start.label for start in starts]
    if len(set(labels)) != len(labels):
        raise RoundsError("the same start is given twice")
    seed = secrets.randbelow(SEED_LIMIT) if seed is None else seed
    checks = [checks_for(start, names) for start in starts]
    wanted = min(copies, len(deal_all(starts, checks, copies, seed)))
    source = Settings()
    started = time.monotonic()
    with interruptible(), copies_held(wanted, report) as held:
        jobs = deal_all(starts, checks, len(held), seed)
        let_go(held, len(jobs))
        used = [
            Copy(number, copy_settings(number), COPIES_ROOT / str(number) / WORKER_LOG)
            for number in sorted(held)
        ]
        fetch(BUILDS[DEFAULT_BUILD], no_cache=False, report=log.info)
        outcomes = run_jobs(jobs, used, source, report)
    results = [
        gather(
            start,
            [(job, outcomes[index]) for index, job in enumerate(jobs) if job.start == start.label],
        )
        for start in starts
    ]
    folder = new_folder(source.rounds)
    for result in results:
        (folder / f"{result.label.replace(':', '-')}.txt").write_text(
            "\n".join(result_lines(result)) + "\n", encoding="utf-8"
        )
    return Rounds(results, folder, seed, len(used), time.monotonic() - started)


def deal_all(starts: Sequence[Start], checks: list[list[str]], copies: int, seed: int) -> list[Job]:
    shares = min(MOST_SHARES, max(1, copies // len(starts)))
    return [
        job
        for start, wanted in zip(starts, checks, strict=True)
        for job in deal(start, wanted, shares, seed)
    ]


def new_folder(root: Path) -> Path:
    stamp = datetime.now().astimezone().strftime("%Y%m%d-%H%M%S")
    root.mkdir(parents=True, exist_ok=True)
    folder = root / stamp
    attempt = 1
    while True:
        try:
            folder.mkdir()
        except FileExistsError:
            attempt += 1
            folder = root / f"{stamp}-{attempt}"
            continue
        return folder


@contextmanager
def interruptible() -> Generator[None]:
    def interrupt(signum: int, frame: object) -> None:
        raise KeyboardInterrupt

    previous = {each: signal.signal(each, interrupt) for each in (signal.SIGTERM, signal.SIGHUP)}
    try:
        yield
    finally:
        for each, handler in previous.items():
            signal.signal(each, handler)


@contextmanager
def copies_held(wanted: int, report: Callable[[str], None]) -> Generator[dict[int, int]]:
    held: dict[int, int] = {}
    busy: list[str] = []
    try:
        for number in range(1, MOST_COPIES + 1):
            if len(held) == wanted:
                break
            handle = take_copy(number, busy)
            if handle is not None:
                held[number] = handle
        if not held:
            raise RoundsError("no copy is free: " + "; ".join(busy))
        if len(held) < wanted:
            report(f"{len(held)} of {wanted} copies free: " + "; ".join(busy))
        yield held
    finally:
        for handle in held.values():
            os.close(handle)


def take_copy(number: int, busy: list[str]) -> int | None:
    folder = COPIES_ROOT / str(number)
    folder.mkdir(parents=True, exist_ok=True)
    handle = os.open(folder, os.O_RDONLY)
    try:
        fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        os.close(handle)
        busy.append(f"copy {number} is another `z rounds`'s")
        return None
    running = live_lock(Settings(data=folder).lock_file)
    if running is None:
        return handle
    os.close(handle)
    busy.append(
        f"copy {number} runs a game (session {running.session}); stop it with"
        f" `Z_DATA={folder} uv run z stop`"
    )
    return None


def let_go(held: dict[int, int], keep: int) -> None:
    for number in sorted(held)[keep:]:
        os.close(held.pop(number))


def run_jobs(
    jobs: list[Job], copies: list[Copy], source: Settings, report: Callable[[str], None]
) -> list[JobOutcome]:
    queue = Queue(deque(range(len(jobs))))
    servers = [
        threading.Thread(target=serve, args=(copy, jobs, queue, source, report), daemon=True)
        for copy in copies
    ]
    try:
        for server in servers:
            server.start()
        while any(server.is_alive() for server in servers):
            time.sleep(WATCH_SECONDS)
    finally:
        with signals_ignored():
            queue.stopping = True
            for copy in copies:
                close_worker(copy)
            for copy in copies:
                clear_copy(copy)
    unreached = JobOutcome(error="not run: no copy was left to run it")
    return [queue.outcomes.get(index, unreached) for index in range(len(jobs))]


@contextmanager
def signals_ignored() -> Generator[None]:
    held = (signal.SIGINT, signal.SIGTERM, signal.SIGHUP)
    previous = {each: signal.signal(each, signal.SIG_IGN) for each in held}
    try:
        yield
    finally:
        for each, handler in previous.items():
            signal.signal(each, handler)


def serve(
    copy: Copy,
    jobs: list[Job],
    queue: Queue,
    source: Settings,
    report: Callable[[str], None],
) -> None:
    copy.settings.data.mkdir(parents=True, exist_ok=True)
    with copy.log_path.open("w", encoding="utf-8") as worker_log:
        with queue.guard:
            if queue.stopping:
                return
            copy.worker = start_worker(copy, source, worker_log)
        worker = copy.worker
        ready = answer_of(worker)
        if ready is None or ready.error is not None:
            report(f"copy {copy.number}: not ready: {reason(copy, ready)}")
            return
        report(f"copy {copy.number}: installed in {ready.seconds:.0f} s")
        while (index := queue.take()) is not None:
            job = jobs[index]
            part = "" if job.shares == 1 else f" {job.share + 1}/{job.shares}"
            report(f"copy {copy.number}: {job.start}{part} begins")
            outcome = ask_worker(worker, job)
            if queue.stopping:
                return
            queue.outcomes[index] = outcome or JobOutcome(error=reason(copy, outcome))
            spent = "" if outcome is None else f" in {outcome.seconds:.0f} s"
            report(f"copy {copy.number}: {job.start}{part} ended{spent}")
            if outcome is None:
                return


def reason(copy: Copy, outcome: JobOutcome | None) -> str:
    if outcome is not None and outcome.error is not None:
        return outcome.error
    return f"its process ended; see {copy.log_path}"


def start_worker(copy: Copy, source: Settings, worker_log: IO[str]) -> subprocess.Popen[str]:
    return subprocess.Popen(
        [sys.executable, "-m", WORKER_MODULE, str(source.data)],
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=worker_log,
        text=True,
        encoding="utf-8",
        start_new_session=True,
        env={
            **os.environ,
            "Z_DATA": str(copy.settings.data),
            "Z_GAME_DIR": str(copy.settings.game_dir),
            "Z_BRIDGE_PORT": str(copy.settings.bridge_port),
        },
    )


def ask_worker(worker: subprocess.Popen[str], job: Job) -> JobOutcome | None:
    assert worker.stdin is not None
    try:
        worker.stdin.write(job.model_dump_json() + "\n")
        worker.stdin.flush()
    except (OSError, ValueError):
        return None
    return answer_of(worker)


def answer_of(worker: subprocess.Popen[str]) -> JobOutcome | None:
    assert worker.stdout is not None
    line = worker.stdout.readline()
    return JobOutcome.model_validate_json(line) if line.endswith("\n") else None


def close_worker(copy: Copy) -> None:
    if copy.worker is not None and copy.worker.stdin is not None:
        try:
            copy.worker.stdin.close()
        except OSError as error:
            log.info("copy %s: its process had closed already: %s", copy.number, error)


def clear_copy(copy: Copy) -> None:
    if copy.worker is None:
        return
    try:
        copy.worker.wait(STOP_SECONDS)
    except subprocess.TimeoutExpired:
        copy.worker.kill()
        copy.worker.wait()
    lock = read_lock(copy.settings.lock_file)
    if lock is None or lock.harness_pid != copy.worker.pid:
        return
    try:
        if lock.game_pid is None:
            kill_games_under(game_dir(copy.settings))
            release(copy.settings.lock_file)
        else:
            stop(copy.settings)
    except (InteropError, LaunchError) as error:
        log.error("copy %s: its game may still run: %s", copy.number, error)


def gather(start: Start, parts: list[tuple[Job, JobOutcome]]) -> StartResult:
    merged: dict[str, CheckResult] = {}
    answers: dict[int, Any] = {}
    for _, outcome in parts:
        answers.update(outcome.abilities)
        for each in outcome.outcomes:
            result = merged.setdefault(each.name, CheckResult(each.name))
            result.lines.extend(each.lines)
            result.failures.extend(each.failures)
    dealt = [job for job, _ in parts if job.shares > 1 and SPLIT_CHECK in job.checks]
    errors = [outcome.error for _, outcome in parts if outcome.error is not None]
    if dealt and errors:
        merged.setdefault(SPLIT_CHECK, CheckResult(SPLIT_CHECK)).expect(
            False, "not judged: a part of it did not finish"
        )
    elif dealt and merged[SPLIT_CHECK].passed:
        judge_abilities(merged[SPLIT_CHECK], answers)
    order = [BEFORE_RELOAD, *expand(()), *merged] if start.reload else [*expand(()), *merged]
    names = [name for name in dict.fromkeys(order) if name in merged]
    return StartResult(
        start.label,
        [merged[name] for name in names],
        errors,
        max((outcome.seconds for _, outcome in parts), default=0.0),
    )


def result_lines(result: StartResult) -> list[str]:
    lines = [f"stopped: {error}" for error in result.errors]
    for check in result.results:
        lines.append(f"{check.name}: {'passed' if check.passed else 'FAILED'}")
        lines.extend(f"  {line}" for line in check.lines)
    return lines


def summary_lines(result: StartResult) -> list[str]:
    checks = len(result.results)
    verdict = "passed" if result.passed else "FAILED"
    lines = [f"{result.label}: {verdict}, {checks} checks, {result.seconds:.0f} s"]
    lines.extend(f"  stopped: {error}" for error in result.errors)
    for check in result.results:
        lines.extend(f"  {check.name}: {failure}" for failure in check.failures)
    return lines


def write_answer(stream: IO[str], outcome: JobOutcome) -> None:
    stream.write(json.dumps(outcome.model_dump(), ensure_ascii=False) + "\n")
    stream.flush()
