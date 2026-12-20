import hashlib
import json
import zipfile
from pathlib import Path

from z.install.builds import Build
from z.install.deploy import DeployError, overlay_files, package_layer, project_commit
from z.install.game_files import (
    GAME_ROOT,
    GamePaths,
    Reporter,
    archive_is_valid,
    copy_archive,
)
from z.package.sources import VERSION as PACKAGE_VERSION

MANIFEST_FILE = "z_release.json"
ENTRY_TIME = (1980, 1, 1, 0, 0, 0)


def release_name(build: Build) -> str:
    return f"{build.name}-package-v{PACKAGE_VERSION}.zip"


def default_release_path(build: Build) -> Path:
    return GAME_ROOT / "releases" / release_name(build)


def manifest_bytes(build: Build, files: dict[str, bytes]) -> bytes:
    manifest = {
        "build": build.name,
        "packageVersion": PACKAGE_VERSION,
        "commit": project_commit(),
        "files": [
            {
                "path": name,
                "sha256": hashlib.sha256(files[name]).hexdigest(),
                "size": len(files[name]),
            }
            for name in sorted(files)
        ],
    }
    return (json.dumps(manifest, indent=2) + "\n").encode()


def top_folder(members: list[zipfile.ZipInfo]) -> str:
    tops = {member.filename.split("/", 1)[0] for member in members}
    if len(tops) != 1:
        raise DeployError(f"expected one top-level folder in the base archive, got {tops}")
    return tops.pop()


def copy_base(source: zipfile.ZipFile, out: zipfile.ZipFile, replaced: set[str]) -> int:
    copied = 0
    for member in source.infolist():
        relative = member.filename.split("/", 1)[1] if "/" in member.filename else ""
        if relative in replaced:
            continue
        info = zipfile.ZipInfo(member.filename, member.date_time)
        info.compress_type = member.compress_type
        info.create_system = member.create_system
        info.external_attr = member.external_attr
        out.writestr(info, b"" if member.is_dir() else source.read(member))
        copied += 1
    return copied


def build_release(build: Build, paths: GamePaths, out: Path, report: Reporter) -> Path:
    if not archive_is_valid(build, paths.archive, report):
        copy_archive(build, paths.archive, report)
    files = overlay_files(paths.base, [package_layer(paths.base, report)], frame_sync_off=False)
    manifest = manifest_bytes(build, files)
    out.parent.mkdir(parents=True, exist_ok=True)
    partial = out.with_name(f".{out.name}.partial")
    with (
        zipfile.ZipFile(paths.archive) as source,
        zipfile.ZipFile(partial, "w", zipfile.ZIP_DEFLATED) as zipped,
    ):
        top = top_folder(source.infolist())
        copied = copy_base(source, zipped, set(files))
        for name, data in [*sorted(files.items()), (MANIFEST_FILE, manifest)]:
            info = zipfile.ZipInfo(f"{top}/{name}", ENTRY_TIME)
            info.compress_type = zipfile.ZIP_DEFLATED
            zipped.writestr(info, data)
    partial.replace(out)
    report(
        f"release written: {out}, {out.stat().st_size} bytes, build {build.name},"
        f" package v{PACKAGE_VERSION}: {copied} base entries, {len(files)} package files"
        f" and {MANIFEST_FILE} under {top}/"
    )
    return out
