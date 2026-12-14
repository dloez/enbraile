import hashlib
import json
import zipfile
from pathlib import Path

from z.install.builds import Build
from z.install.deploy import overlay_files, package_layer, project_commit
from z.install.game_files import GAME_ROOT, Reporter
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


def build_release(build: Build, base: Path, out: Path, report: Reporter) -> Path:
    files = overlay_files(base, [package_layer(base)], frame_sync_off=False)
    entries = {**files, MANIFEST_FILE: manifest_bytes(build, files)}
    out.parent.mkdir(parents=True, exist_ok=True)
    partial = out.with_name(f".{out.name}.partial")
    with zipfile.ZipFile(partial, "w", zipfile.ZIP_DEFLATED) as zipped:
        for name in sorted(entries):
            info = zipfile.ZipInfo(name, ENTRY_TIME)
            info.compress_type = zipfile.ZIP_DEFLATED
            zipped.writestr(info, entries[name])
    partial.replace(out)
    report(
        f"release written: {out}, build {build.name}, package v{PACKAGE_VERSION}, "
        f"{len(files)} game files and {MANIFEST_FILE}"
    )
    return out
