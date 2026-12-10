from dataclasses import dataclass
from pathlib import PureWindowsPath


@dataclass(frozen=True)
class Build:
    name: str
    language: str
    local_archive: PureWindowsPath
    archive_sha256: str
    scripts_sha256: str


BUILDS: dict[str, Build] = {
    build.name: build
    for build in (
        Build(
            name="es-v2.19",
            language="es",
            local_archive=PureWindowsPath("Downloads", "POKEMON Z V2.19.zip"),
            archive_sha256="c0724f52dfd04eeef6e0d72220ecf911bc314ca29f22b88d14143cbe15b3b514",
            scripts_sha256="0d2fb0bc24bb5a69d6df8d8d7fc787a6dc804ceaff94209171394e5e0cc6abec",
        ),
    )
}

DEFAULT_BUILD = "es-v2.19"
