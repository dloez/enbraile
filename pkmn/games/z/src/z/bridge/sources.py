import hashlib
from dataclasses import dataclass
from importlib.resources import files

PRELOAD_ORDER = (
    "z_json.rb",
    "z_read.rb",
    "z_context.rb",
    "z_drive.rb",
    "z_speed.rb",
    "z_record.rb",
    "z_events.rb",
    "z_snapshot.rb",
    "z_audio.rb",
    "z_bridge.rb",
)
VERSION_FILE = "z_version.rb"
LAUNCH_FILE = "z_launch.json"


@dataclass(frozen=True)
class RubySource:
    name: str
    content: bytes


def ruby_sources() -> list[RubySource]:
    package = files("z.bridge") / "ruby"
    return [RubySource(name, (package / name).read_bytes()) for name in PRELOAD_ORDER]


def bridge_hash(sources: list[RubySource] | None = None) -> str:
    digest = hashlib.sha256()
    for source in sources if sources is not None else ruby_sources():
        digest.update(source.name.encode())
        digest.update(b"\0")
        digest.update(hashlib.sha256(source.content).digest())
    return digest.hexdigest()


def version_source(build: str, sources: list[RubySource] | None = None) -> RubySource:
    content = (
        f'module ZVersion\n  BRIDGE_HASH = "{bridge_hash(sources)}"\n  BUILD = "{build}"\nend\n'
    )
    return RubySource(VERSION_FILE, content.encode())


def preload_scripts() -> list[str]:
    return [VERSION_FILE, *PRELOAD_ORDER]
