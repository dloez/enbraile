from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

DEFAULT_DATA = Path.home() / ".local" / "share" / "enbraile" / "z"
DEFAULT_GAME_SUBDIR = r"Documents\Pokemon\Pokemon Z-enbraile"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="Z_")

    data: Path = DEFAULT_DATA
    game_dir: str | None = None
    bridge_port: int = 24741

    @property
    def sessions(self) -> Path:
        return self.data / "sessions"

    @property
    def saves(self) -> Path:
        return self.data / "saves"

    @property
    def rounds(self) -> Path:
        return self.data / "rounds"

    @property
    def snapshots(self) -> Path:
        return self.data / "snapshots"

    @property
    def lock_file(self) -> Path:
        return self.data / "game.lock"
