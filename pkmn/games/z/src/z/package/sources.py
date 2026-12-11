import json
from importlib.resources import files
from typing import Any

VERSION = 1
PRELOAD_ORDER = ("z_package_json.rb", "z_package.rb")
VERSION_FILE = "z_package_version.rb"
SETTINGS_FILE = "z_settings.json"
DEFAULT_SETTINGS = "default_settings.json"


def version_source() -> bytes:
    return (
        f'module ZPackageVersion\n  VERSION = {VERSION}\n  SETTINGS_FILE = "{SETTINGS_FILE}"\nend\n'
    ).encode()


def default_settings_bytes() -> bytes:
    return (files("z.package") / DEFAULT_SETTINGS).read_bytes()


def default_settings() -> dict[str, Any]:
    return json.loads(default_settings_bytes())


def package_files() -> dict[str, bytes]:
    package = files("z.package") / "ruby"
    sources = {name: (package / name).read_bytes() for name in PRELOAD_ORDER}
    return {
        VERSION_FILE: version_source(),
        **sources,
        SETTINGS_FILE: default_settings_bytes(),
    }


def preload_scripts() -> list[str]:
    return [VERSION_FILE, *PRELOAD_ORDER]
