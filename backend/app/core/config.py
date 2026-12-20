from urllib.parse import quote_plus
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "AI Kathputli — Jaipur Heritage Edition"
    postgres_host: str = "127.0.0.1"
    postgres_port: int = 5432
    postgres_user: str = "postgres"
    postgres_password: str = "postgres"
    postgres_db: str = "aikatputli"
    database_url: str = ""

    ollama_base_url: str = "http://localhost:11434"
    default_ai_display_name: str = "Hardik"
    default_ollama_model: str = "llama3.2"
    default_temperature: float = 0.7

    jwt_secret_key: str = "jaipur-kathputli-heritage-secret-change-in-prod"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 720

    default_admin_email: str = "director@aikathputli.in"
    default_admin_password: str = "Hardik@Jaipur2026"

    cors_origins: str = "http://localhost:4200,http://127.0.0.1:4200"

    @property
    def effective_database_url(self) -> str:
        if self.database_url and self.database_url.strip():
            return self.database_url.strip()
        user = quote_plus(self.postgres_user)
        password = quote_plus(self.postgres_password)
        return (
            f"postgresql+asyncpg://{user}:{password}"
            f"@{self.postgres_host}:{self.postgres_port}/{self.postgres_db}"
        )

    @property
    def effective_postgres_port(self) -> int:
        url = self.effective_database_url
        try:
            after_at = url.split("@", 1)[1]
            host_port = after_at.split("/", 1)[0]
            if ":" in host_port:
                return int(host_port.rsplit(":", 1)[1])
        except Exception:
            pass
        return self.postgres_port

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
