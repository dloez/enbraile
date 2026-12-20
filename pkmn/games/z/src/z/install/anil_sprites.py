import shutil
import zipfile
from pathlib import Path, PureWindowsPath

from z.install.game_files import CHUNK, GAME_ROOT, PROJECT_ROOT, Reporter, remove_tree, sha256_of
from z.install.windows import to_linux, user_profile
from z.package.sprites import anil_members

ANIL_BUILD = "es-v4.14"
ANIL_ARCHIVE_SHA256 = "eb4474a0a2111737add1ad76cfd035393696a3dec978a1ffd3f475c264557bb8"
ANIL_LOCAL_ARCHIVE = PureWindowsPath("Downloads", "POKEMON ANIL v4.14.zip")
ANIL_CACHED_ARCHIVE = PROJECT_ROOT.parent / "anil" / "game" / "archives" / f"{ANIL_BUILD}.zip"
ANIL_SPRITES = GAME_ROOT / "anil" / ANIL_BUILD
COMPLETE_MARK = "_complete"


class AnilSpritesError(Exception):
    pass


def anil_sprites(report: Reporter) -> Path:
    members = anil_members()
    if (ANIL_SPRITES / COMPLETE_MARK).is_file() and all(
        (ANIL_SPRITES / member).is_file() for member in members
    ):
        return ANIL_SPRITES
    extract(find_archive(report), members, report)
    return ANIL_SPRITES


def find_archive(report: Reporter) -> Path:
    candidates = [ANIL_CACHED_ARCHIVE, to_linux(user_profile() / ANIL_LOCAL_ARCHIVE)]
    for archive in candidates:
        if not archive.is_file():
            continue
        if sha256_of(archive) == ANIL_ARCHIVE_SHA256:
            report(f"Añil archive {archive} matches its hash")
            return archive
        report(f"Añil archive {archive} fails its hash, skipped")
    raise AnilSpritesError(
        f"Añil {ANIL_BUILD}'s archive is at none of {', '.join(str(path) for path in candidates)}"
    )


def extract(archive: Path, members: list[str], report: Reporter) -> None:
    staging = ANIL_SPRITES.with_name(f".{ANIL_SPRITES.name}.extracting")
    remove_tree(staging)
    with zipfile.ZipFile(archive) as zipped:
        top_levels = {name.split("/", 1)[0] for name in zipped.namelist()}
        if len(top_levels) != 1:
            raise AnilSpritesError(f"expected one top-level folder in {archive}, got {top_levels}")
        top = top_levels.pop()
        held = set(zipped.namelist())
        missing = [member for member in members if f"{top}/{member}" not in held]
        if missing:
            raise AnilSpritesError(f"{archive} lacks {', '.join(missing)}")
        for member in members:
            target = staging / member
            target.parent.mkdir(parents=True, exist_ok=True)
            with zipped.open(f"{top}/{member}") as source, target.open("wb") as out:
                shutil.copyfileobj(source, out, CHUNK)
    (staging / COMPLETE_MARK).write_text(f"{ANIL_BUILD} {ANIL_ARCHIVE_SHA256}\n")
    remove_tree(ANIL_SPRITES)
    ANIL_SPRITES.parent.mkdir(parents=True, exist_ok=True)
    staging.replace(ANIL_SPRITES)
    report(f"extracted {len(members)} Añil sprites into {ANIL_SPRITES}")
