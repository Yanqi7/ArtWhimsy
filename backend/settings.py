from dataclasses import dataclass
from pathlib import Path
import os

BASE_DIR = Path(__file__).resolve().parent
ENV_FILE = BASE_DIR / '.env'


def load_env_file(env_path: Path) -> None:
    if not env_path.exists():
        return
    for raw_line in env_path.read_text(encoding='utf-8').splitlines():
        line = raw_line.strip()
        if not line or line.startswith('#') or '=' not in line:
            continue
        key, value = line.split('=', 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        os.environ.setdefault(key, value)


load_env_file(ENV_FILE)


def _bool(name: str, default: bool) -> bool:
    return os.getenv(name, str(default)).lower() in {'1', 'true', 'yes', 'on'}


@dataclass(frozen=True)
class Settings:
    app_name: str = os.getenv('ARTWHIMSY_APP_NAME', 'ArtWhimsy Backend')
    app_host: str = os.getenv('ARTWHIMSY_APP_HOST', '0.0.0.0')
    app_port: int = int(os.getenv('ARTWHIMSY_APP_PORT', '8000'))
    app_reload: bool = _bool('ARTWHIMSY_APP_RELOAD', True)

    cors_origins_raw: str = os.getenv('ARTWHIMSY_CORS_ORIGINS', '*')

    db_host: str = os.getenv('ARTWHIMSY_DB_HOST', '127.0.0.1')
    db_port: int = int(os.getenv('ARTWHIMSY_DB_PORT', '3306'))
    db_name: str = os.getenv('ARTWHIMSY_DB_NAME', 'artwhimsy')
    db_user: str = os.getenv('ARTWHIMSY_DB_USER', '')
    db_password: str = os.getenv('ARTWHIMSY_DB_PASSWORD', '')

    session_days: int = int(os.getenv('ARTWHIMSY_SESSION_DAYS', '14'))

    @property
    def cors_origins(self) -> list[str]:
        raw = self.cors_origins_raw.strip()
        if not raw or raw == '*':
            return ['*']
        return [item.strip() for item in raw.split(',') if item.strip()]

    def validate(self) -> None:
        if not self.db_user or not self.db_password:
            raise RuntimeError('缺少数据库配置：请在 backend/.env 中设置 ARTWHIMSY_DB_USER 和 ARTWHIMSY_DB_PASSWORD')


settings = Settings()
