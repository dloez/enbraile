import hashlib
import json
import re
import shutil
import subprocess
import time
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path, PureWindowsPath

from pydantic import BaseModel

from z.bridge.sources import bridge_hash, preload_scripts, ruby_sources, version_source
from z.harness.lock import live_lock
from z.install.anil_sprites import AnilSpritesError, anil_sprites
from z.install.builds import Build
from z.install.game_files import PROJECT_ROOT, GamePaths, Reporter, remove_tree
from z.install.windows import to_linux, user_profile
from z.package.sources import VERSION as PACKAGE_VERSION
from z.package.sources import package_files
from z.package.sources import preload_scripts as package_preload_scripts
from z.package.sprites import SpriteError, minior_core_sprites, official_looks_sprites
from z.settings import DEFAULT_GAME_SUBDIR, Settings

STAMP_FILE = "z_stamp.json"
MKXP_CONFIG = "mkxp.json"
PRELOAD_KEY = "preloadScript"
RESET_KEY = "enableReset"
PACKAGE_LAYER = "package"
FRAME_SYNC_KEYS = ("vsync", "syncToRefreshrate")
LINE_COMMENT = re.compile(r"^\s*//.*$", re.MULTILINE)
TRAILING_COMMA = re.compile(r",(\s*[}\]])")


class DeployError(Exception):
    pass


@dataclass(frozen=True)
class OverlayLayer:
    name: str
    files: dict[str, bytes]
    preload: list[str]


class DeployStamp(BaseModel):
    build: str
    base_complete: bool
    commit: str | None = None
    bridge_hash: str | None = None
    package_version: int | None = None
    overlay: dict[str, str] = {}
    deployed_at: str | None = None


def game_dir(settings: Settings) -> Path:
    if settings.game_dir:
        return to_linux(PureWindowsPath(settings.game_dir))
    return to_linux(user_profile() / DEFAULT_GAME_SUBDIR)


def read_stamp(target: Path) -> DeployStamp | None:
    stamp = target / STAMP_FILE
    if not stamp.is_file():
        return None
    return DeployStamp.model_validate_json(stamp.read_text())


def write_stamp(target: Path, stamp: DeployStamp) -> None:
    (target / STAMP_FILE).write_text(stamp.model_dump_json(indent=2) + "\n")


def project_commit() -> str:
    head = subprocess.run(
        ["git", "-C", str(PROJECT_ROOT), "rev-parse", "HEAD"],
        capture_output=True,
        text=True,
        check=True,
    ).stdout.strip()
    dirty = subprocess.run(
        ["git", "-C", str(PROJECT_ROOT), "status", "--porcelain", "--", "."],
        capture_output=True,
        text=True,
        check=True,
    ).stdout.strip()
    return f"{head}+dirty" if dirty else head


def deploy(
    build: Build,
    paths: GamePaths,
    settings: Settings,
    *,
    full: bool,
    harness: bool,
    plain: bool,
    report: Reporter,
) -> DeployStamp:
    running = live_lock(settings.lock_file)
    if running is not None:
        raise DeployError(
            f"a game is running (session {running.session}); stop it with `z stop` first"
        )
    target = game_dir(settings)
    stamp = read_stamp(target)
    if full or stamp is None or stamp.build != build.name or not stamp.base_complete:
        copy_base(build, paths.base, target, stamp, report)
    else:
        report(f"base for {build.name} already in {target}")
    overlay = write_overlay(build, paths.base, target, harness=harness, plain=plain, report=report)
    remove_stale(paths.base, target, stamp, overlay, report)
    stamp = DeployStamp(
        build=build.name,
        base_complete=True,
        commit=project_commit(),
        bridge_hash=bridge_hash() if harness else None,
        package_version=None if plain else PACKAGE_VERSION,
        overlay=overlay,
        deployed_at=datetime.now(UTC).isoformat(timespec="seconds"),
    )
    write_stamp(target, stamp)
    bridge = f", bridge {stamp.bridge_hash}" if harness else ", no bridge"
    package = ", no package" if plain else f", package v{PACKAGE_VERSION}"
    report(f"stamp written: build {stamp.build}, commit {stamp.commit}{bridge}{package}")
    return stamp


def copy_base(
    build: Build, base: Path, target: Path, stamp: DeployStamp | None, report: Reporter
) -> None:
    if target.exists() and stamp is None and any(target.iterdir()):
        raise DeployError(
            f"{target} exists, is not empty and has no {STAMP_FILE}; "
            "it is not a z working copy, so it is left alone"
        )
    started = time.monotonic()
    if target.exists():
        report(f"removing the previous working copy {target}")
        remove_tree(target)
    target.mkdir(parents=True)
    write_stamp(target, DeployStamp(build=build.name, base_complete=False))
    report(f"copying {base} into {target}")
    shutil.copytree(base, target, dirs_exist_ok=True)
    report(f"base copied in {time.monotonic() - started:.0f} s")


def package_layer(base: Path, report: Reporter) -> OverlayLayer:
    try:
        sprites = minior_core_sprites(base)
    except SpriteError as error:
        raise DeployError(f"the package's Minior sprites cannot be made: {error}") from error
    try:
        looks = official_looks_sprites(anil_sprites(report))
    except (AnilSpritesError, SpriteError) as error:
        raise DeployError(f"the package's official looks cannot be made: {error}") from error
    return OverlayLayer(
        PACKAGE_LAYER, {**package_files(), **sprites, **looks}, package_preload_scripts()
    )


def bridge_layer(build: Build) -> OverlayLayer:
    sources = ruby_sources()
    bridge_files = {source.name: source.content for source in sources}
    version = version_source(build.name, sources)
    bridge_files[version.name] = version.content
    return OverlayLayer("bridge", bridge_files, preload_scripts())


def shipped_names(base: Path, names: dict[str, bytes]) -> list[str]:
    held: dict[Path, set[str]] = {}
    for name in names:
        folder = (base / name).parent
        if folder not in held:
            held[folder] = (
                {entry.name.lower() for entry in folder.iterdir()} if folder.is_dir() else set()
            )
    return sorted(
        name for name in names if (base / name).name.lower() in held[(base / name).parent]
    )


def overlay_files(
    base: Path, layers: list[OverlayLayer], *, frame_sync_off: bool
) -> dict[str, bytes]:
    if not layers:
        return {MKXP_CONFIG: (base / MKXP_CONFIG).read_bytes()}
    files: dict[str, bytes] = {}
    preload: list[str] = []
    for layer in layers:
        clashes = sorted(set(layer.files) & (set(files) | {MKXP_CONFIG}))
        if clashes:
            raise DeployError(f"overlay layer {layer.name} rewrites {', '.join(clashes)}")
        shipped = shipped_names(base, layer.files)
        if shipped:
            raise DeployError(f"overlay layer {layer.name} overwrites shipped {', '.join(shipped)}")
        files.update(layer.files)
        preload.extend(layer.preload)
    files[MKXP_CONFIG] = mkxp_config(
        base / MKXP_CONFIG,
        preload,
        frame_sync_off=frame_sync_off,
        reset_off=any(layer.name == PACKAGE_LAYER for layer in layers),
    )
    return files


def write_overlay(
    build: Build, base: Path, target: Path, *, harness: bool, plain: bool, report: Reporter
) -> dict[str, str]:
    layers = [] if plain else [package_layer(base, report)]
    if harness:
        layers.append(bridge_layer(build))
    files = overlay_files(base, layers, frame_sync_off=harness)
    written = 0
    for name, content in files.items():
        path = target / name
        if path.is_file() and path.read_bytes() == content:
            continue
        path.write_bytes(content)
        report(f"overlay {name} written")
        written += 1
    report(f"overlay: {written} written, {len(files) - written} unchanged")
    return {name: hashlib.sha256(content).hexdigest() for name, content in files.items()}


def remove_stale(
    base: Path,
    target: Path,
    stamp: DeployStamp | None,
    overlay: dict[str, str],
    report: Reporter,
) -> None:
    previous = set() if stamp is None else set(stamp.overlay)
    for name in sorted(previous - set(overlay)):
        path = target / name
        if (base / name).exists() or not path.is_file():
            continue
        path.unlink()
        report(f"overlay {name} removed")


def mkxp_config(
    shipped: Path, preload: list[str], *, frame_sync_off: bool, reset_off: bool
) -> bytes:
    text = TRAILING_COMMA.sub(r"\1", LINE_COMMENT.sub("", shipped.read_text(encoding="utf-8")))
    try:
        config = json.loads(text)
    except json.JSONDecodeError as error:
        raise DeployError(f"{shipped} does not parse once comments are removed: {error}") from error
    if not isinstance(config, dict):
        raise DeployError(f"{shipped} is not an object")
    config[PRELOAD_KEY] = [*config.get(PRELOAD_KEY, []), *preload]
    if frame_sync_off:
        for key in FRAME_SYNC_KEYS:
            config[key] = False
    if reset_off:
        config[RESET_KEY] = False
    return (json.dumps(config, ensure_ascii=False, indent=4) + "\n").encode()
